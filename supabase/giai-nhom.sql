-- PIK! · Giải nhóm tự tạo (Đợt 3 bước 5)
-- Chạy một lần trong Supabase > SQL Editor. Chạy lại được (tạo mới hoặc thay hàm).
--
-- Chưa có tài khoản: mỗi người giữ một "vé" (chuỗi ngẫu nhiên) trong máy. Bảng chỉ lưu mã băm của vé.
-- Bảng bật RLS và KHÔNG có chính sách nào cho anon: trang web không đọc/ghi bảng trực tiếp,
-- mọi việc đi qua các hàm gt_* bên dưới (security definer), hàm tự kiểm tra vé.
-- Sau này có tài khoản: điền cột user_id của gt_player, vé vẫn dùng được.
-- Từ Đợt 1 của Giải đấu 2.0: máy chủ tự tính lịch, người vào vòng sau và nhà vô địch từ "draw" (bốc thăm) và kết quả các trận.
-- Trang web tính cùng quy tắc (gnModel trong site/index.html) để vẽ màn hình; hai bên được so bằng bộ mô phỏng.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.gt_tour(
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  cfg jsonb not null default '{}'::jsonb,       -- {fmt:'rr'|'ko'|'gko', max, to, court, bots}
  state text not null default 'lobby',          -- lobby | play | done | cancel
  draw jsonb,                                   -- thứ tự bốc thăm (mảng số ghế) do chủ giải gửi lúc bắt đầu
  champ int,                                    -- ghế vô địch
  owner_hash text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  ver int not null default 1
);
create table if not exists public.gt_player(
  tour_id uuid not null references public.gt_tour(id) on delete cascade,
  slot int not null,
  name text not null,
  ch text not null,
  bot boolean not null default false,
  key_hash text,
  user_id uuid,                                 -- để dành cho tài khoản (bước 2)
  joined_at timestamptz not null default now(),
  here_m text, here_at timestamptz,             -- đang chờ ở phòng đấu của trận nào (báo mỗi 15 giây)
  primary key(tour_id,slot)
);
alter table public.gt_player add column if not exists here_m text;
alter table public.gt_player add column if not exists here_at timestamptz;
create table if not exists public.gt_match(
  tour_id uuid not null references public.gt_tour(id) on delete cascade,
  mkey text not null,                           -- ví dụ 'r2-1' (vòng tròn lượt 2 cặp 1), 'k1-0' (loại trực tiếp)
  a int not null, b int not null,               -- ghế hai người
  sa int not null, sb int not null,
  by text not null default 'play',              -- play | owner | forfeit | sim
  updated_at timestamptz not null default now(),
  primary key(tour_id,mkey)
);
alter table public.gt_tour enable row level security;
alter table public.gt_player enable row level security;
alter table public.gt_match enable row level security;
revoke all on public.gt_tour,public.gt_player,public.gt_match from anon,authenticated;

create or replace function public.gt_h(k text) returns text language sql immutable
set search_path = public, extensions as $$ select encode(extensions.digest(coalesce(k,''),'sha256'),'hex') $$;

create or replace function public.gt_key() returns text language sql volatile
set search_path = public, extensions as $$ select encode(extensions.gen_random_bytes(18),'hex') $$;

-- ===== Đợt 1: cùng nội dung với giai-nhom-dot-1.sql =====
alter table public.gt_tour add column if not exists ghe int not null default 0;  -- số ghế nhỏ nhất chưa từng cấp, để người mới không nhận ghế của người đã rời
alter table public.gt_player add column if not exists av text;                   -- mã hình đại diện (site/avatar.js), null: dùng hình nhân vật
alter table public.gt_match add column if not exists ly_do text;                 -- lý do chủ giải phân xử hoặc sửa

-- Mọi báo cáo kết quả, chỉ thêm, không xóa. Kết quả chính thức nằm ở gt_match.
create table if not exists public.gt_bao(
  id bigint generated always as identity primary key,
  tour_id uuid not null references public.gt_tour(id) on delete cascade,
  mkey text not null,
  slot int not null,                            -- ghế người báo, -1: chủ giải phân xử
  kieu text not null,                           -- play | forfeit | owner | lai (đề nghị đánh lại)
  a int not null, b int not null,
  sa int, sb int,
  ly_do text,
  het boolean not null default false,           -- đã chốt hoặc đã cho đánh lại, không còn chờ
  luc timestamptz not null default now()
);
create index if not exists gt_bao_tran on public.gt_bao(tour_id,mkey);
alter table public.gt_bao enable row level security;
revoke all on public.gt_bao from anon,authenticated;

-- ---------- lịch đấu: cùng quy tắc với gnModel trong site/index.html ----------
-- máy gặp máy: tỷ số cố định theo mã giải + mã trận (gnHash, gnSim)
create or replace function public.gt_sim(p_code text,p_k text,p_to int) returns int[]
language plpgsql immutable set search_path = public as $$
declare h bigint:=2166136261; i int; s text:=p_code||p_k; lo int;
begin
  for i in 1..length(s) loop h:=((h # ascii(substr(s,i,1)))*16777619) & 4294967295; end loop;
  lo:=2+(h % greatest(p_to-3,1))::int;
  return case when (h>>8)&1=1 then array[p_to,lo] else array[lo,p_to] end;
end $$;

-- kết quả đã ghi của trận k, theo đúng chiều a,b. Hai người đã ghi khác cặp đang xếp thì coi như chưa đánh.
create or replace function public.gt_kq(p_kq jsonb,p_k text,p_a int,p_b int) returns jsonb
language sql immutable set search_path = public as $$
  select case when (r->>'a')::int=p_a and (r->>'b')::int=p_b then jsonb_build_object('sa',r->'sa','sb',r->'sb')
              when (r->>'a')::int=p_b and (r->>'b')::int=p_a then jsonb_build_object('sa',r->'sb','sb',r->'sa') end
  from (select p_kq->p_k r) x $$;

-- vòng tròn kiểu xoay vòng (gnRR): p_ds là ghế theo thứ tự bốc thăm
create or replace function public.gt_vong(p_ds int[],p_pre text,p_kq jsonb) returns jsonb
language plpgsql immutable set search_path = public as $$
declare a int[]:=p_ds; n int; r int; i int; x int; y int; k text; ra jsonb:='[]'::jsonb;
begin
  if cardinality(a)%2=1 then a:=a||(-1); end if; n:=cardinality(a);
  for r in 0..n-2 loop
    for i in 0..n/2-1 loop
      x:=a[i+1]; y:=a[n-i]; continue when x<0 or y<0;
      if r%2=1 then x:=a[n-i]; y:=a[i+1]; end if;
      k:=p_pre||(r+1)||'-'||i;
      ra:=ra||jsonb_build_object('k',k,'a',x,'b',y,'r',gt_kq(p_kq,k,x,y));
    end loop;
    a:=a[1:1]||a[n:n]||a[2:n-1];
  end loop;
  return ra;
end $$;

-- thứ hạng một bảng đã đánh xong (gnStand): số trận thắng, đối đầu khi chỉ hai người bằng nhau, hiệu số, tổng điểm, số ghế
create or replace function public.gt_hang(p_ds int[],p_tran jsonb) returns int[]
language sql immutable set search_path = public as $$
  with m as (select (x->>'a')::int a,(x->>'b')::int b,(x->'r'->>'sa')::int sa,(x->'r'->>'sb')::int sb
             from jsonb_array_elements(p_tran) x where jsonb_typeof(x->'r')='object'),
  p as (select a s,b o,sa f,sb c from m union all select b,a,sb,sa from m),
  t as (select s,(select count(*) from p where p.s=g.s and f>c) w,
               coalesce((select sum(f-c) from p where p.s=g.s),0) d,coalesce((select sum(f) from p where p.s=g.s),0) pf from unnest(p_ds) g(s)),
  u as (select t.*,count(*) over(partition by w) bang from t)
  select array_agg(s order by w desc,(bang=2 and exists(select 1 from p join u v on v.s=p.o where p.s=u.s and v.w=u.w and p.f>p.c)) desc,d desc,pf desc,s) from u $$;

-- toàn bộ trận đã biết đủ hai người, kèm kết quả hợp lệ (r) và ghế vô địch: {m:[{k,a,b,r}],champ}
create or replace function public.gt_lich(p_tour uuid) returns jsonb
language plpgsql stable set search_path = public as $$
declare t gt_tour; d int[]; n int; kq jsonb; ms jsonb:='[]'::jsonb; bg jsonb; e int[]; nx int[]; nhom int[]; h int[]; top jsonb:='[]'::jsonb;
  g int; i int; r int; p int; x int; y int; k text; c jsonb; champ int; xong boolean:=true;
begin
  select * into t from gt_tour where id=p_tour;
  select array_agg(v::int order by o) into d from jsonb_array_elements_text(coalesce(t.draw,'[]'::jsonb)) with ordinality z(v,o);
  n:=coalesce(cardinality(d),0); if n<2 then return jsonb_build_object('m',ms,'champ',null); end if;
  select coalesce(jsonb_object_agg(mkey,jsonb_build_object('a',a,'b',b,'sa',sa,'sb',sb)),'{}'::jsonb) into kq from gt_match where tour_id=p_tour;
  if t.cfg->>'fmt'='rr' then
    ms:=gt_vong(d,'r',kq);
    if not exists(select 1 from jsonb_array_elements(ms) q where jsonb_typeof(q->'r')<>'object') then h:=gt_hang(d,ms); champ:=h[1]; end if;
    return jsonb_build_object('m',ms,'champ',champ);
  end if;
  if t.cfg->>'fmt'='ko' then
    p:=2; while p<n loop p:=p*2; end loop;
    e:=array[1]; while cardinality(e)<p loop select array_agg(v order by o,u) into nx from (select s v,o,1 u from unnest(e) with ordinality z(s,o) union all select cardinality(e)*2+1-s,o,2 from unnest(e) with ordinality z(s,o)) q; e:=nx; end loop;
    for i in 1..p loop e[i]:=d[e[i]]; end loop;      -- ngoài danh sách: null, người gặp ô này được miễn đấu
  else
    g:=case when n<=11 then 2 else 4 end;
    for i in 0..g-1 loop
      select array_agg(d[j+1] order by j) into nhom from generate_series(0,n-1) j where case when (j/g)%2=1 then g-1-j%g else j%g end=i;
      bg:=gt_vong(nhom,'g'||i||'-',kq); ms:=ms||bg;
      if exists(select 1 from jsonb_array_elements(bg) q where jsonb_typeof(q->'r')<>'object') then xong:=false; end if;
      h:=gt_hang(nhom,bg); top:=top||jsonb_build_array(jsonb_build_array(h[1],h[2]));
    end loop;
    if not xong then return jsonb_build_object('m',ms,'champ',null); end if;
    select array_agg(coalesce((top->(z.v/2)->>(z.v%2))::int,-1) order by o) into e
      from unnest(case when g=2 then array[0,3,2,1] else array[0,3,4,7,2,1,6,5] end) with ordinality z(v,o);
  end if;
  -- loại trực tiếp: null là ô trống (được miễn đấu), -1 là chưa biết người
  r:=0;
  while cardinality(e)>1 loop
    nx:='{}';
    for i in 0..cardinality(e)/2-1 loop
      x:=e[2*i+1]; y:=e[2*i+2]; k:='k'||r||'-'||i;
      if coalesce(x,0)=-1 or coalesce(y,0)=-1 then nx:=array_append(nx,-1);
      elsif x is null or y is null then nx:=array_append(nx,coalesce(x,y));
      else c:=gt_kq(kq,k,x,y); ms:=ms||jsonb_build_object('k',k,'a',x,'b',y,'r',c);
        nx:=array_append(nx,case when c is null then -1 when (c->>'sa')::int>(c->>'sb')::int then x else y end);
      end if;
    end loop;
    e:=nx; r:=r+1;
  end loop;
  return jsonb_build_object('m',ms,'champ',nullif(e[1],-1));
end $$;

-- ghi các trận máy gặp máy đã đủ người, rồi chốt giải nếu đã đánh xong. Gọi khi đang khóa dòng của giải.
create or replace function public.gt_tien(p_tour uuid) returns void
language plpgsql volatile set search_path = public as $$
declare t gt_tour; l jsonb; n int;
begin
  select * into t from gt_tour where id=p_tour;
  loop
    l:=gt_lich(p_tour);
    insert into gt_match(tour_id,mkey,a,b,sa,sb,by)
      select p_tour,q.k,q.a,q.b,s.v[1],s.v[2],'sim' from jsonb_to_recordset(l->'m') q(k text,a int,b int,r jsonb)
        join gt_player pa on pa.tour_id=p_tour and pa.slot=q.a and pa.bot join gt_player pb on pb.tour_id=p_tour and pb.slot=q.b and pb.bot
        cross join lateral (select gt_sim(t.code,q.k,coalesce((t.cfg->>'to')::int,11)) v) s
       where coalesce(jsonb_typeof(q.r),'null')<>'object'
    on conflict(tour_id,mkey) do update set a=excluded.a,b=excluded.b,sa=excluded.sa,sb=excluded.sb,by='sim',ly_do=null,updated_at=now();
    get diagnostics n=row_count; exit when n=0;
  end loop;
  update gt_tour set updated_at=now(),ver=ver+1,champ=(l->>'champ')::int,
    state=case when l->>'champ' is not null then 'done' else state end where id=p_tour;
end $$;

-- ghi kết quả chính thức của một trận và khép các báo cáo đang chờ
create or replace function public.gt_ghi(p_tour uuid,p_k text,p_a int,p_b int,p_sa int,p_sb int,p_by text,p_ly_do text) returns void
language plpgsql volatile set search_path = public as $$
begin
  insert into gt_match(tour_id,mkey,a,b,sa,sb,by,ly_do) values(p_tour,p_k,p_a,p_b,p_sa,p_sb,p_by,p_ly_do)
   on conflict(tour_id,mkey) do update set a=excluded.a,b=excluded.b,sa=excluded.sa,sb=excluded.sb,by=excluded.by,ly_do=excluded.ly_do,updated_at=now();
  update gt_bao set het=true where tour_id=p_tour and mkey=p_k and not het;
  perform gt_tien(p_tour);
end $$;

-- ---------- các hàm trang web gọi ----------
-- toàn bộ giải (không có mã băm vé). sv: máy chủ có hai máy xác nhận. bao: báo cáo mới nhất của từng người ở các trận chưa chốt
create or replace function public.gt_get(p_code text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'code',t.code,'name',t.name,'cfg',t.cfg,'state',t.state,'draw',t.draw,'champ',t.champ,'ver',t.ver,'sv',1,
    'created',t.created_at,'updated',t.updated_at,
    'players',coalesce((select jsonb_agg(jsonb_build_object('slot',p.slot,'name',p.name,'ch',p.ch,'bot',p.bot,'av',p.av,'here',case when p.here_at>now()-interval '40 seconds' then p.here_m end) order by p.slot) from gt_player p where p.tour_id=t.id),'[]'::jsonb),
    'matches',coalesce((select jsonb_agg(jsonb_build_object('k',m.mkey,'a',m.a,'b',m.b,'sa',m.sa,'sb',m.sb,'by',m.by,'ly',m.ly_do)) from gt_match m where m.tour_id=t.id),'[]'::jsonb),
    'bao',coalesce((select jsonb_agg(jsonb_build_object('k',o.mkey,'s',o.slot,'a',o.a,'b',o.b,'sa',o.sa,'sb',o.sb,'kieu',o.kieu,'luc',o.luc) order by o.id)
      from (select distinct on(mkey,slot) * from gt_bao where tour_id=t.id and not het order by mkey,slot,id desc) o),'[]'::jsonb))
  from gt_tour t where t.code=upper(p_code) $$;

create or replace function public.gt_join(p_code text,p_pname text,p_ch text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare t gt_tour; pk text; s int; n int;
begin
  select * into t from gt_tour where code=upper(p_code) for update;
  if not found then raise exception 'không có giải'; end if;
  if t.state<>'lobby' then raise exception 'giải đã bắt đầu'; end if;
  if coalesce(length(trim(p_pname)),0)=0 then raise exception 'thiếu tên'; end if;
  select count(*),greatest(coalesce(max(slot),-1)+1,t.ghe) into n,s from gt_player where tour_id=t.id;
  if n>=coalesce((t.cfg->>'max')::int,8) then raise exception 'giải đã đủ người'; end if;
  pk:=gt_key();
  insert into gt_player(tour_id,slot,name,ch,key_hash) values(t.id,s,left(trim(p_pname),14),left(p_ch,16),gt_h(pk));
  update gt_tour set updated_at=now(),ver=ver+1 where id=t.id;
  return jsonb_build_object('code',t.code,'key',pk,'slot',s);
end $$;

-- hình đại diện của mình, để các máy khác trong giải cùng thấy
create or replace function public.gt_av(p_code text,p_key text,p_av text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare t gt_tour;
begin
  if p_av is not null and p_av !~ '^v1-[a-z0-9-]{1,60}$' then raise exception 'mã hình đại diện sai'; end if;
  select * into t from gt_tour where code=upper(p_code) for update;
  if not found or not exists(select 1 from gt_player where tour_id=t.id and key_hash=gt_h(p_key)) then raise exception 'không có vé'; end if;
  update gt_player set av=p_av where tour_id=t.id and key_hash=gt_h(p_key) and av is distinct from p_av;
  if found then update gt_tour set updated_at=now(),ver=ver+1 where id=t.id; end if;
  return public.gt_get(t.code);
end $$;

-- rời giải (người chơi, khi còn ở sảnh) hoặc chủ giải mời ra. Ghế đã bỏ không cấp lại cho người vào sau.
create or replace function public.gt_leave(p_code text,p_key text,p_slot int) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare t gt_tour; s int;
begin
  select * into t from gt_tour where code=upper(p_code) for update;
  if not found or t.state<>'lobby' or p_slot=0 then raise exception 'không rời được'; end if;
  select max(slot)+1 into s from gt_player where tour_id=t.id;
  delete from gt_player where tour_id=t.id and slot=p_slot and (key_hash=gt_h(p_key) or t.owner_hash=gt_h(p_key));
  if not found then raise exception 'không rời được'; end if;
  update gt_tour set updated_at=now(),ver=ver+1,ghe=greatest(ghe,s) where id=t.id;
  return public.gt_get(t.code);
end $$;

-- chủ giải bắt đầu: thêm máy vào chỗ trống (p_bots: [{name,ch}]) và lưu thứ tự bốc thăm.
-- Ghế có thể cách quãng khi người ở giữa rời sảnh, nên đếm người thật sự có mặt chứ không suy từ số ghế lớn nhất,
-- và bốc thăm phải gồm đúng các ghế đó, mỗi ghế một lần.
create or replace function public.gt_start(p_code text,p_owner text,p_bots jsonb,p_draw jsonb) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare t gt_tour; b jsonb; s int; n int; ghe jsonb;
begin
  select * into t from gt_tour where code=upper(p_code) for update;
  if not found or t.owner_hash<>gt_h(p_owner) then raise exception 'không phải chủ giải'; end if;
  if t.state<>'lobby' then raise exception 'giải đã bắt đầu'; end if;
  if jsonb_typeof(coalesce(p_bots,'[]'::jsonb))<>'array' or jsonb_array_length(coalesce(p_bots,'[]'::jsonb))>16 then raise exception 'danh sách máy sai'; end if;
  select coalesce(max(slot),-1)+1 into s from gt_player where tour_id=t.id;
  for b in select * from jsonb_array_elements(coalesce(p_bots,'[]'::jsonb)) loop
    insert into gt_player(tour_id,slot,name,ch,bot) values(t.id,s,left(b->>'name',14),left(b->>'ch',16),true); s:=s+1;
  end loop;
  select count(*),jsonb_agg(slot order by slot) into n,ghe from gt_player where tour_id=t.id;
  if n>16 or n<3 then raise exception 'số người không hợp lệ'; end if;
  if p_draw is null or jsonb_typeof(p_draw)<>'array'
     or (select jsonb_agg(d order by d) from jsonb_array_elements(p_draw) d) is distinct from ghe then
    raise exception 'danh sách người chơi vừa thay đổi, tải lại rồi bốc thăm lại'; end if;
  update gt_tour set state='play',draw=p_draw where id=t.id;
  perform gt_tien(t.id);
  return public.gt_get(t.code);
end $$;

-- Báo kết quả một trận. Hai người thật: cần hai báo cáo giống nhau mới thành kết quả chính thức. Gặp máy: báo cáo của người chơi là đủ.
-- Máy gặp máy: máy chủ tự tính, bỏ qua tỷ số gửi lên. Tự nhận bỏ cuộc: ghi ngay.
-- Trang web bản cũ gửi quyết định của chủ giải qua đây (p_by owner/forfeit): chỉ nhận khi chủ giải không đánh trận đó.
-- p_champ của bản cũ được bỏ qua, nhà vô địch do gt_lich tính.
create or replace function public.gt_report(p_code text,p_key text,p_mkey text,p_a int,p_b int,p_sa int,p_sb int,p_by text,p_champ int) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare t gt_tour; g int; m record; sa int; sb int; hi int; lo int; dich int; cu gt_bao; kia gt_bao; abot boolean; bbot boolean; kieu text;
begin
  select * into t from gt_tour where code=upper(p_code) for update;
  if not found then raise exception 'không có giải'; end if;
  if p_by in('owner','forfeit') and t.owner_hash=gt_h(p_key) and 0 not in(p_a,p_b) then
    return public.gt_xu(p_code,p_key,p_mkey,p_a,p_b,p_sa,p_sb,p_by,null); end if;
  select slot into g from gt_player where tour_id=t.id and key_hash=gt_h(p_key);
  if g is null and t.owner_hash=gt_h(p_key) then g:=0; end if;
  if g is null then raise exception 'không có vé'; end if;
  if p_sa is null or p_sb is null or p_sa<0 or p_sb<0 or p_sa>99 or p_sb>99 or p_sa=p_sb then raise exception 'tỷ số sai'; end if;
  -- gửi lại kết quả đã chốt (mạng chập chờn, hoặc giải vừa xong): trả giải hiện tại, không báo lỗi
  if exists(select 1 from gt_match x where x.tour_id=t.id and x.mkey=p_mkey and gt_kq(jsonb_build_object('k',to_jsonb(x)),'k',p_a,p_b)=jsonb_build_object('sa',p_sa,'sb',p_sb)) then return public.gt_get(t.code); end if;
  if t.state<>'play' then raise exception 'giải không đang đánh'; end if;
  select * into m from jsonb_to_recordset(gt_lich(t.id)->'m') q(k text,a int,b int,r jsonb) where q.k=p_mkey;
  if not found or not ((m.a=p_a and m.b=p_b) or (m.a=p_b and m.b=p_a)) then raise exception 'cặp đấu đã thay đổi, tải lại giải'; end if;
  sa:=case when m.a=p_a then p_sa else p_sb end; sb:=case when m.a=p_a then p_sb else p_sa end;
  select bot into abot from gt_player where tour_id=t.id and slot=m.a;
  select bot into bbot from gt_player where tour_id=t.id and slot=m.b;
  if abot and bbot then if m.r is null or jsonb_typeof(m.r)<>'object' then perform gt_tien(t.id); end if; return public.gt_get(t.code); end if;
  if g not in(m.a,m.b) then raise exception 'không phải trận của bạn'; end if;
  if jsonb_typeof(m.r)='object' then return public.gt_get(t.code); end if; -- đã chốt, chỉ chủ giải trung lập sửa được
  if p_by='forfeit' and ((g=m.a and sa<sb) or (g=m.b and sb<sa)) then
    insert into gt_bao(tour_id,mkey,slot,kieu,a,b,sa,sb) values(t.id,p_mkey,g,'forfeit',m.a,m.b,sa,sb);
    perform gt_ghi(t.id,p_mkey,m.a,m.b,sa,sb,'forfeit',null); return public.gt_get(t.code);
  end if;
  hi:=greatest(sa,sb); lo:=least(sa,sb); dich:=coalesce((t.cfg->>'to')::int,11);
  if hi<dich or (hi>dich and hi-lo<>2) then raise exception 'tỷ số không đúng luật chạm %',dich; end if;
  if abot or bbot then
    insert into gt_bao(tour_id,mkey,slot,kieu,a,b,sa,sb) values(t.id,p_mkey,g,'play',m.a,m.b,sa,sb);
    perform gt_ghi(t.id,p_mkey,m.a,m.b,sa,sb,'play',null); return public.gt_get(t.code);
  end if;
  select * into cu from gt_bao x where x.tour_id=t.id and x.mkey=p_mkey and x.slot=g and not x.het order by x.id desc limit 1;
  if cu.id is null or (cu.kieu,cu.a,cu.b,cu.sa,cu.sb) is distinct from ('play',m.a,m.b,sa,sb) then
    if (select count(*) from gt_bao x where x.tour_id=t.id and x.mkey=p_mkey and x.slot=g)>=20 then raise exception 'báo kết quả quá nhiều lần'; end if;
    insert into gt_bao(tour_id,mkey,slot,kieu,a,b,sa,sb) values(t.id,p_mkey,g,'play',m.a,m.b,sa,sb);
    update gt_tour set updated_at=now(),ver=ver+1 where id=t.id;
  end if;
  select * into kia from gt_bao x where x.tour_id=t.id and x.mkey=p_mkey and x.slot=m.a+m.b-g and not x.het order by x.id desc limit 1;
  if (kia.kieu,kia.a,kia.b,kia.sa,kia.sb) is not distinct from ('play',m.a,m.b,sa,sb) then perform gt_ghi(t.id,p_mkey,m.a,m.b,sa,sb,'play',null); end if;
  return public.gt_get(t.code);
end $$;

-- người chơi đề nghị đánh lại trận chưa chốt. Cả hai cùng đề nghị thì bỏ các báo cáo cũ và trận mở lại.
create or replace function public.gt_lai(p_code text,p_key text,p_mkey text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare t gt_tour; g int; m record; cu gt_bao; kia gt_bao;
begin
  select * into t from gt_tour where code=upper(p_code) for update;
  if not found or t.state<>'play' then raise exception 'giải không đang đánh'; end if;
  select slot into g from gt_player where tour_id=t.id and key_hash=gt_h(p_key);
  select * into m from jsonb_to_recordset(gt_lich(t.id)->'m') q(k text,a int,b int,r jsonb) where q.k=p_mkey;
  if not found or g is null or g not in(m.a,m.b) then raise exception 'không phải trận của bạn'; end if;
  if jsonb_typeof(m.r)='object' then raise exception 'trận đã chốt kết quả'; end if;
  select * into kia from gt_bao x where x.tour_id=t.id and x.mkey=p_mkey and x.slot=m.a+m.b-g and x.a=m.a and x.b=m.b and not x.het order by x.id desc limit 1;
  select * into cu from gt_bao x where x.tour_id=t.id and x.mkey=p_mkey and x.slot=g and x.a=m.a and x.b=m.b and not x.het order by x.id desc limit 1;
  if cu.id is null and kia.id is null then return public.gt_get(t.code); end if; -- chưa ai báo gì, cứ vào phòng đấu
  if cu.kieu is distinct from 'lai' then
    if (select count(*) from gt_bao x where x.tour_id=t.id and x.mkey=p_mkey and x.slot=g)>=20 then raise exception 'báo kết quả quá nhiều lần'; end if;
    insert into gt_bao(tour_id,mkey,slot,kieu,a,b) values(t.id,p_mkey,g,'lai',m.a,m.b);
    if kia.kieu='lai' then update gt_bao set het=true where tour_id=t.id and mkey=p_mkey and not het; end if;
    update gt_tour set updated_at=now(),ver=ver+1 where id=t.id;
  end if;
  return public.gt_get(t.code);
end $$;

-- Chỉ một máy báo, quá 60 giây máy kia chưa báo: nếu người báo tự nhận thua thì chốt. Người báo thắng thì vẫn phải chờ xác nhận hoặc chờ chủ giải.
create or replace function public.gt_chot(p_code text,p_key text,p_mkey text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare t gt_tour; m record; o gt_bao; n int;
begin
  select * into t from gt_tour where code=upper(p_code) for update;
  if not found or t.state<>'play' or not (t.owner_hash=gt_h(p_key) or exists(select 1 from gt_player where tour_id=t.id and key_hash=gt_h(p_key))) then raise exception 'không có vé'; end if;
  select * into m from jsonb_to_recordset(gt_lich(t.id)->'m') q(k text,a int,b int,r jsonb) where q.k=p_mkey;
  if found and coalesce(jsonb_typeof(m.r),'null')<>'object' then
    select count(distinct x.slot) into n from gt_bao x where x.tour_id=t.id and x.mkey=p_mkey and x.a=m.a and x.b=m.b and not x.het;
    select * into o from gt_bao x where x.tour_id=t.id and x.mkey=p_mkey and x.a=m.a and x.b=m.b and not x.het order by x.id desc limit 1;
    if n=1 and o.kieu='play' and o.luc<now()-interval '60 seconds' and ((o.slot=o.a and o.sa<o.sb) or (o.slot=o.b and o.sb<o.sa)) then
      perform gt_ghi(t.id,p_mkey,o.a,o.b,o.sa,o.sb,'play',null); end if;
  end if;
  return public.gt_get(t.code);
end $$;

-- Chủ giải phân xử trận mình không đánh: nhập tỷ số (owner), xử bỏ cuộc (forfeit) hoặc cho đánh lại (lai).
-- Trận đã có kết quả hoặc đang có báo cáo thì phải ghi lý do. Mọi lần phân xử đều lưu ở gt_bao.
create or replace function public.gt_xu(p_code text,p_owner text,p_mkey text,p_a int,p_b int,p_sa int,p_sb int,p_by text,p_ly_do text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare t gt_tour; m record; sa int; sb int; ld text:=nullif(left(trim(p_ly_do),80),'');
begin
  select * into t from gt_tour where code=upper(p_code) for update;
  if not found or t.owner_hash<>gt_h(p_owner) then raise exception 'không phải chủ giải'; end if;
  if t.state<>'play' then raise exception 'giải không đang đánh'; end if;
  if coalesce(p_by,'') not in('owner','forfeit','lai') then raise exception 'cách xử sai'; end if;
  select * into m from jsonb_to_recordset(gt_lich(t.id)->'m') q(k text,a int,b int,r jsonb) where q.k=p_mkey;
  if not found or not ((m.a=p_a and m.b=p_b) or (m.a=p_b and m.b=p_a)) then raise exception 'cặp đấu đã thay đổi, tải lại giải'; end if;
  if 0 in(m.a,m.b) then raise exception 'chủ giải không phân xử trận của chính mình'; end if;
  if ld is null and (jsonb_typeof(m.r)='object' or exists(select 1 from gt_bao x where x.tour_id=t.id and x.mkey=p_mkey and x.a=m.a and x.b=m.b and not x.het)) then
    raise exception 'cần ghi lý do khi sửa hoặc phân xử, tải lại trang nếu chưa thấy ô lý do'; end if;
  if p_by='lai' then
    if (select bool_and(bot) from gt_player where tour_id=t.id and slot in(m.a,m.b)) then raise exception 'trận máy gặp máy không đánh lại'; end if;
    insert into gt_bao(tour_id,mkey,slot,kieu,a,b,ly_do,het) values(t.id,p_mkey,-1,'lai',m.a,m.b,ld,true);
    delete from gt_match where tour_id=t.id and mkey=p_mkey;
    update gt_bao set het=true where tour_id=t.id and mkey=p_mkey and not het;
    perform gt_tien(t.id); return public.gt_get(t.code);
  end if;
  if p_sa is null or p_sb is null or p_sa<0 or p_sb<0 or p_sa>99 or p_sb>99 or p_sa=p_sb then raise exception 'tỷ số sai'; end if;
  sa:=case when m.a=p_a then p_sa else p_sb end; sb:=case when m.a=p_a then p_sb else p_sa end;
  insert into gt_bao(tour_id,mkey,slot,kieu,a,b,sa,sb,ly_do,het) values(t.id,p_mkey,-1,p_by,m.a,m.b,sa,sb,ld,true);
  perform gt_ghi(t.id,p_mkey,m.a,m.b,sa,sb,p_by,ld);
  return public.gt_get(t.code);
end $$;

-- ===== hết phần Đợt 1 =====

-- tóm tắt nhiều giải cho màn danh sách
create or replace function public.gt_list(p_codes text[]) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(public.gt_get(c)),'[]'::jsonb) from unnest(p_codes[1:30]) c where exists(select 1 from gt_tour where code=upper(c)) $$;

create or replace function public.gt_create(p_name text,p_cfg jsonb,p_pname text,p_ch text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare c text; ok text; pk text; tid uuid; i int; al text:='ABCDEFGHJKMNPQRSTUVWXYZ23456789'; mx int;
begin
  if coalesce(length(trim(p_name)),0)=0 or coalesce(length(trim(p_pname)),0)=0 then raise exception 'thiếu tên'; end if;
  mx:=coalesce((p_cfg->>'max')::int,8); if mx<3 or mx>16 then raise exception 'số người không hợp lệ'; end if;
  loop
    c:=''; for i in 1..6 loop c:=c||substr(al,1+floor(random()*length(al))::int,1); end loop;
    exit when not exists(select 1 from gt_tour where code=c);
  end loop;
  ok:=gt_key(); pk:=gt_key();
  insert into gt_tour(code,name,cfg,owner_hash) values(c,left(trim(p_name),40),p_cfg,gt_h(ok)) returning id into tid;
  insert into gt_player(tour_id,slot,name,ch,key_hash) values(tid,0,left(trim(p_pname),14),left(p_ch,16),gt_h(pk));
  return jsonb_build_object('code',c,'owner',ok,'key',pk,'slot',0);
end $$;

-- đổi tên/nhân vật của mình (trong sảnh chờ)
create or replace function public.gt_me(p_code text,p_key text,p_pname text,p_ch text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare t gt_tour;
begin
  select * into t from gt_tour where code=upper(p_code) for update;
  if not found then raise exception 'không có giải'; end if;
  update gt_player set name=coalesce(nullif(left(trim(p_pname),14),''),name),ch=coalesce(left(p_ch,16),ch)
   where tour_id=t.id and key_hash=gt_h(p_key) and t.state='lobby';
  if not found then raise exception 'không đổi được'; end if;
  update gt_tour set updated_at=now(),ver=ver+1 where id=t.id;
  return public.gt_get(t.code);
end $$;

-- báo "mình đang chờ ở phòng đấu trận p_mkey" (null: đã rời phòng)
create or replace function public.gt_here(p_code text,p_key text,p_mkey text) returns void
language sql volatile security definer set search_path = public as $$
  update gt_player p set here_m=left(p_mkey,12),here_at=case when p_mkey is null then null else now() end
  from gt_tour t where t.id=p.tour_id and t.code=upper(p_code) and p.key_hash=gt_h(p_key) $$;

create or replace function public.gt_cancel(p_code text,p_owner text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
begin
  update gt_tour set state='cancel',updated_at=now(),ver=ver+1 where code=upper(p_code) and owner_hash=gt_h(p_owner);
  if not found then raise exception 'không phải chủ giải'; end if;
  return public.gt_get(upper(p_code));
end $$;

revoke all on function public.gt_h(text),public.gt_key() from public,anon,authenticated;
revoke all on function public.gt_sim(text,text,int),public.gt_kq(jsonb,text,int,int),public.gt_vong(int[],text,jsonb),public.gt_hang(int[],jsonb),
  public.gt_lich(uuid),public.gt_tien(uuid),public.gt_ghi(uuid,text,int,int,int,int,text,text) from public,anon,authenticated;
grant execute on function public.gt_get(text),public.gt_join(text,text,text),public.gt_av(text,text,text),public.gt_leave(text,text,int),
  public.gt_start(text,text,jsonb,jsonb),public.gt_report(text,text,text,int,int,int,int,text,int),public.gt_lai(text,text,text),
  public.gt_chot(text,text,text),public.gt_xu(text,text,text,int,int,int,int,text,text) to anon,authenticated;
grant execute on function public.gt_list(text[]),public.gt_create(text,jsonb,text,text),public.gt_me(text,text,text,text),
  public.gt_cancel(text,text),public.gt_here(text,text,text) to anon,authenticated;

-- ===== Đợt 2: cùng nội dung với giai-nhom-dot-2.sql =====
-- PIK! · Giải nhóm, Đợt 2: khôi phục mốc điểm, bỏ cuộc, xử vắng có nghĩa vụ, chuyển quyền chủ giải, phân xử thay, báo lượt và hạn (docs/giai-dau-2-dot-2.md).
-- CHƯA chạy trên Supabase thật: cần Trung đồng ý riêng cho tệp này.
-- Chỉ thêm cột, thêm bảng gt_moc / gt_vang / gt_nhat_ky và thêm/thay hàm (giữ nguyên chữ ký các hàm cũ để bản Đợt 1 vẫn gọi được).
-- Chạy lại được (idempotent). Tệp giai-nhom.sql đã gồm phần này.
-- Quay lui: chạy lại supabase/test/giai-nhom-truoc-dot-2.sql. Cột và bảng mới để nguyên, không làm mất dữ liệu giải đang đánh.

-- ---------- cột mới ----------
alter table public.gt_tour add column if not exists owner_slot int not null default 0;
alter table public.gt_tour add column if not exists owner_pend_slot int;
alter table public.gt_tour add column if not exists owner_pend_luc timestamptz;

alter table public.gt_player add column if not exists here_tu timestamptz;
alter table public.gt_player add column if not exists tab_id text;

alter table public.gt_match add column if not exists bo_slot int;
alter table public.gt_match add column if not exists thuc_a int;
alter table public.gt_match add column if not exists thuc_b int;
alter table public.gt_match add column if not exists xu_slot int;
alter table public.gt_match add column if not exists phien int not null default 1;

alter table public.gt_bao add column if not exists phien int not null default 1;

-- ---------- bảng mới ----------
-- Mốc điểm khôi phục: tối đa 1 dòng cho mỗi trận, giữ mốc chung (cả hai máy khớp) và mốc riêng mới nhất của từng bên.
-- Cập nhật mốc điểm không khóa gt_tour và không tăng gt_tour.ver để tránh nghẽn khi nhiều trận đánh song song.
create table if not exists public.gt_moc(
  tour_id uuid not null references public.gt_tour(id) on delete cascade,
  mkey text not null,
  phien int not null default 1,
  a int not null, b int not null,
  chung jsonb,
  a_cuoi jsonb,
  a_truoc jsonb,
  b_cuoi jsonb,
  b_truoc jsonb,
  rot_a int not null default 0,
  rot_b int not null default 0,
  lech_lan int not null default 0,
  updated_at timestamptz not null default now(),
  primary key(tour_id,mkey)
);
alter table public.gt_moc enable row level security;
revoke all on public.gt_moc from anon,authenticated;

-- Theo dõi nghĩa vụ thi đấu, có mặt liên tục và báo vắng cho từng trận.
create table if not exists public.gt_vang(
  tour_id uuid not null references public.gt_tour(id) on delete cascade,
  mkey text not null,
  a int not null, b int not null,
  ss_a timestamptz,
  ss_b timestamptz,
  bat_dau timestamptz,
  a_cuoi timestamptz,
  b_cuoi timestamptz,
  a_tu timestamptz,
  b_tu timestamptz,
  bao_slot int,
  bao_kieu text,
  bao_luc timestamptz,
  han timestamptz,
  huy_lan int not null default 0,
  mo_a boolean not null default false,
  mo_b boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key(tour_id,mkey)
);
alter table public.gt_vang enable row level security;
revoke all on public.gt_vang from anon,authenticated;

-- Nhật ký sự kiện mức trận và chuyển quyền chủ giải (chỉ thêm, không xóa).
create table if not exists public.gt_nhat_ky(
  id bigint generated always as identity primary key,
  tour_id uuid not null references public.gt_tour(id) on delete cascade,
  mkey text,
  phien int,
  slot int,
  loai text not null,
  chi_tiet jsonb not null default '{}'::jsonb,
  luc timestamptz not null default now()
);
create index if not exists gt_nk_tour on public.gt_nhat_ky(tour_id,id desc);
alter table public.gt_nhat_ky enable row level security;
revoke all on public.gt_nhat_ky from anon,authenticated;

-- ---------- hàm nội bộ (cấm anon/authenticated gọi trực tiếp) ----------
-- Toàn bộ mốc thời gian tập trung tại đây (giây). Đợt sau có thể truyền cfg.han hoặc cfg.mode để đổi theo chế độ giải.
create or replace function public.gt_han(p_cfg jsonb) returns jsonb
language sql immutable set search_path = public as $$
  select jsonb_build_object(
    'noi_lai', 60,
    'nhip', 15,
    'gian_doan', 60,
    'cho_vang_truoc', 600,
    'cho_vang_giua', 300,
    'an_han', 900,
    'huy_giay', 20,
    'huy_toi_da', 2,
    'san_sang_hieu_luc', 7200,
    'tu_chot', 30,
    'cho_xac_nhan', 1800,
    'cho_chu_xu', 1800
  ) || coalesce(case when jsonb_typeof(p_cfg->'han')='object' then p_cfg->'han' end, '{}'::jsonb) $$;

create or replace function public.gt_log(p_tour uuid,p_mkey text,p_phien int,p_slot int,p_loai text,p_ct jsonb) returns void
language sql volatile set search_path = public as $$
  insert into gt_nhat_ky(tour_id,mkey,phien,slot,loai,chi_tiet) values(p_tour,p_mkey,p_phien,p_slot,p_loai,coalesce(p_ct,'{}'::jsonb)) $$;

-- Kiểm tra vé p_key có thuộc chủ giải hiện tại không (hỗ trợ cả vé owner ban đầu và vé người chơi sau khi chuyển quyền).
create or replace function public.gt_la_chu(p_t gt_tour,p_key text) returns boolean
language sql stable set search_path = public as $$
  select p_t.owner_hash=gt_h(p_key)
    or exists(select 1 from gt_player p where p.tour_id=p_t.id and p.slot=p_t.owner_slot and not p.bot and p.key_hash=gt_h(p_key)) $$;

-- So khớp hai mốc điểm: trùng bước, tỷ số, bên giao và trạng thái đánh đôi.
create or replace function public.gt_moc_khop(p_x jsonb,p_y jsonb) returns boolean
language sql immutable set search_path = public as $$
  select p_x is not null and p_y is not null
    and (p_x->>'buoc')::int = (p_y->>'buoc')::int
    and (p_x->>'sa')::int = (p_y->>'sa')::int
    and (p_x->>'sb')::int = (p_y->>'sb')::int
    and (p_x->>'giao')::int = (p_y->>'giao')::int
    and coalesce(p_x->'ct'->>'sv','') = coalesce(p_y->'ct'->>'sv','')
    and coalesce(p_x->'ct'->>'dn','') = coalesce(p_y->'ct'->>'dn','')
    and coalesce(p_x->'ct'->>'ra','') = coalesce(p_y->'ct'->>'ra','')
    and coalesce(p_x->'ct'->>'rb','') = coalesce(p_y->'ct'->>'rb','') $$;

-- Sang phiên mới khi trận được phép đánh lại từ 0-0: tăng phien, xóa điểm cũ, giữ nhật ký.
create or replace function public.gt_moc_reset(p_tour uuid,p_k text,p_a int,p_b int) returns int
language plpgsql volatile set search_path = public as $$
declare ph int;
begin
  insert into gt_moc(tour_id,mkey,phien,a,b) values(p_tour,p_k,2,p_a,p_b)
   on conflict(tour_id,mkey) do update set
     phien=gt_moc.phien+1,a=excluded.a,b=excluded.b,
     chung=null,a_cuoi=null,a_truoc=null,b_cuoi=null,b_truoc=null,
     rot_a=0,rot_b=0,lech_lan=0,updated_at=now()
   returning phien into ph;
  update gt_vang set bao_slot=null,bao_kieu=null,bao_luc=null,han=null,mo_a=false,mo_b=false,updated_at=now()
   where tour_id=p_tour and mkey=p_k;
  return ph;
end $$;

-- Ghi kết quả chính thức kèm chi tiết bỏ cuộc và người phân xử, khép báo cáo và báo vắng đang mở.
create or replace function public.gt_ghi_ct(p_tour uuid,p_k text,p_a int,p_b int,p_sa int,p_sb int,p_by text,p_ly_do text,p_bo int,p_ta int,p_tb int,p_xu int,p_phien int) returns void
language plpgsql volatile set search_path = public as $$
begin
  insert into gt_match(tour_id,mkey,a,b,sa,sb,by,ly_do,bo_slot,thuc_a,thuc_b,xu_slot,phien)
    values(p_tour,p_k,p_a,p_b,p_sa,p_sb,p_by,p_ly_do,p_bo,p_ta,p_tb,p_xu,coalesce(p_phien,1))
   on conflict(tour_id,mkey) do update set
     a=excluded.a,b=excluded.b,sa=excluded.sa,sb=excluded.sb,by=excluded.by,ly_do=excluded.ly_do,
     bo_slot=excluded.bo_slot,thuc_a=excluded.thuc_a,thuc_b=excluded.thuc_b,xu_slot=excluded.xu_slot,
     phien=excluded.phien,updated_at=now();
  update gt_bao set het=true where tour_id=p_tour and mkey=p_k and not het;
  update gt_vang set bao_slot=null,bao_kieu=null,bao_luc=null,han=null,mo_a=false,mo_b=false,updated_at=now()
   where tour_id=p_tour and mkey=p_k;
  perform gt_tien(p_tour);
end $$;

-- Giữ nguyên chữ ký 8 tham số của gt_ghi cho các đường gọi cũ và bài kiểm quyền.
create or replace function public.gt_ghi(p_tour uuid,p_k text,p_a int,p_b int,p_sa int,p_sb int,p_by text,p_ly_do text) returns void
language plpgsql volatile set search_path = public as $$
begin
  perform gt_ghi_ct(p_tour,p_k,p_a,p_b,p_sa,p_sb,p_by,p_ly_do,null,null,null,null,1);
end $$;

-- Xử lý lõi cho gt_here và gt_here_v2: cập nhật có mặt liên tục, nghĩa vụ thi đấu và tự hủy báo vắng hợp lệ.
create or replace function public.gt_here_noi(p_code text,p_key text,p_mkey text,p_tab text) returns jsonb
language plpgsql volatile set search_path = public as $$
declare t gt_tour; p gt_player; hn jsonb; mk text; m record; vg gt_vang; gd interval; my_tu timestamptz; kia_cuoi timestamptz; da_huy boolean:=false;
begin
  select * into t from gt_tour where code=upper(p_code);
  if not found then return jsonb_build_object('ok',false); end if;
  select * into p from gt_player where tour_id=t.id and key_hash=gt_h(p_key) for update;
  if not found then return jsonb_build_object('ok',false); end if;
  if p_tab is not null and p.tab_id is not null and p.tab_id<>p_tab then
    raise exception 'trận đang mở ở thiết bị hoặc tab khác'; end if;
  hn:=gt_han(t.cfg); gd:=make_interval(secs=>(hn->>'gian_doan')::int);
  mk:=case when p_mkey is null then null else left(p_mkey,12) end;
  if mk is null then
    update gt_player set here_m=null,here_at=null,here_tu=null where tour_id=t.id and slot=p.slot;
    return jsonb_build_object('ok',true,'huy',false);
  end if;
  my_tu:=case when p.here_m=mk and p.here_at is not null and p.here_at>=now()-gd then coalesce(p.here_tu,now()) else now() end;
  update gt_player set here_m=mk,here_at=now(),here_tu=my_tu,tab_id=coalesce(p.tab_id,p_tab)
   where tour_id=t.id and slot=p.slot;
  if t.state='play' then
    select * into m from jsonb_to_recordset(gt_lich(t.id)->'m') q(k text,a int,b int,r jsonb) where q.k=mk;
    if found and p.slot in(m.a,m.b) and coalesce(jsonb_typeof(m.r),'null')<>'object' then
      insert into gt_vang(tour_id,mkey,a,b) values(t.id,mk,m.a,m.b)
       on conflict(tour_id,mkey) do nothing;
      select * into vg from gt_vang where tour_id=t.id and mkey=mk for update;
      if vg.a<>m.a or vg.b<>m.b then
        update gt_vang set a=m.a,b=m.b,ss_a=null,ss_b=null,bat_dau=null,a_cuoi=null,b_cuoi=null,a_tu=null,b_tu=null,
          bao_slot=null,bao_kieu=null,bao_luc=null,han=null,huy_lan=0,mo_a=false,mo_b=false,updated_at=now()
         where tour_id=t.id and mkey=mk returning * into vg;
      end if;
      if p.slot=m.a then
        my_tu:=case when vg.a_cuoi is not null and vg.a_cuoi>=now()-gd then coalesce(vg.a_tu,now()) else now() end;
        kia_cuoi:=vg.b_cuoi;
        update gt_vang set a_cuoi=now(),a_tu=my_tu,
          bat_dau=case when kia_cuoi is not null and kia_cuoi>=now()-gd then coalesce(bat_dau,now()) else bat_dau end,
          updated_at=now()
         where tour_id=t.id and mkey=mk returning * into vg;
      else
        my_tu:=case when vg.b_cuoi is not null and vg.b_cuoi>=now()-gd then coalesce(vg.b_tu,now()) else now() end;
        kia_cuoi:=vg.a_cuoi;
        update gt_vang set b_cuoi=now(),b_tu=my_tu,
          bat_dau=case when kia_cuoi is not null and kia_cuoi>=now()-gd then coalesce(bat_dau,now()) else bat_dau end,
          updated_at=now()
         where tour_id=t.id and mkey=mk returning * into vg;
      end if;
      -- Đối thủ bị báo vắng quay lại ổn định trong hạn ân hạn (chưa quá 2 lần): tự hủy báo vắng.
      if vg.bao_slot is not null and vg.bao_slot<>p.slot and now()<=vg.han
         and vg.huy_lan<(hn->>'huy_toi_da')::int
         and my_tu<=now()-make_interval(secs=>(hn->>'huy_giay')::int) then
        update gt_vang set bao_slot=null,bao_kieu=null,bao_luc=null,han=null,huy_lan=huy_lan+1,updated_at=now()
         where tour_id=t.id and mkey=mk;
        perform gt_log(t.id,mk,null,p.slot,'huy_vang',jsonb_build_object('lan',vg.huy_lan+1));
        update gt_tour set updated_at=now(),ver=ver+1 where id=t.id;
        da_huy:=true;
      end if;
    end if;
  end if;
  return jsonb_build_object('ok',true,'huy',da_huy);
end $$;

-- Tự chốt một trận đang chờ nếu đủ căn cứ (tự nhận thua hoặc mốc chung khớp đúng tỷ số cuối). Gọi khi đã khóa gt_tour.
create or replace function public.gt_chot_tran(p_t gt_tour,p_mkey text,p_a int,p_b int) returns boolean
language plpgsql volatile set search_path = public as $$
declare hn jsonb:=gt_han(p_t.cfg); o gt_bao; n int; mc gt_moc; dich int:=coalesce((p_t.cfg->>'to')::int,11); hi int; lo int; ok_chung boolean:=false;
begin
  select count(distinct x.slot) into n from gt_bao x where x.tour_id=p_t.id and x.mkey=p_mkey and x.a=p_a and x.b=p_b and not x.het;
  if n<>1 then return false; end if;
  select * into o from gt_bao x where x.tour_id=p_t.id and x.mkey=p_mkey and x.a=p_a and x.b=p_b and not x.het order by x.id desc limit 1;
  if o.kieu<>'play' or o.luc>now()-make_interval(secs=>(hn->>'tu_chot')::int) then return false; end if;
  if exists(select 1 from gt_bao x where x.tour_id=p_t.id and x.mkey=p_mkey and x.a=p_a and x.b=p_b and not x.het and x.kieu='xu') then
    return false; end if;
  hi:=greatest(o.sa,o.sb); lo:=least(o.sa,o.sb);
  if hi<dich or (hi>dich and hi-lo<>2) then return false; end if;
  select * into mc from gt_moc where tour_id=p_t.id and mkey=p_mkey and a=p_a and b=p_b and phien=o.phien;
  if found and mc.chung is not null and (mc.chung->>'sa')::int=o.sa and (mc.chung->>'sb')::int=o.sb then
    ok_chung:=true;
  end if;
  if ok_chung or (o.slot=o.a and o.sa<o.sb) or (o.slot=o.b and o.sb<o.sa) then
    perform gt_ghi_ct(p_t.id,p_mkey,o.a,o.b,o.sa,o.sb,'play',null,null,null,null,null,o.phien);
    perform gt_log(p_t.id,p_mkey,o.phien,o.slot,'chot',jsonb_build_object('kieu',case when ok_chung then 'moc_chung' else 'tu_nhan_thua' end,'sa',o.sa,'sb',o.sb));
    return true;
  end if;
  return false;
end $$;

-- Chốt xử vắng một trận đã hết hạn ân hạn nếu đủ căn cứ. Gọi khi đã khóa gt_tour.
create or replace function public.gt_vang_chot_noi(p_t gt_tour,p_mkey text,p_a int,p_b int) returns boolean
language plpgsql volatile set search_path = public as $$
declare hn jsonb:=gt_han(p_t.cfg); vg gt_vang; mc gt_moc; gd interval:=make_interval(secs=>(hn->>'gian_doan')::int);
  kia int; me_cuoi timestamptz; kia_cuoi timestamptz; dich int:=coalesce((p_t.cfg->>'to')::int,11); sa int; sb int; ta int; tb int; ph int:=1;
begin
  select * into vg from gt_vang where tour_id=p_t.id and mkey=p_mkey and a=p_a and b=p_b;
  if not found or vg.bao_slot is null or now()<vg.han then return false; end if;
  kia:=p_a+p_b-vg.bao_slot;
  me_cuoi:=case when vg.bao_slot=p_a then vg.a_cuoi else vg.b_cuoi end;
  kia_cuoi:=case when kia=p_a then vg.a_cuoi else vg.b_cuoi end;
  -- Không xử thua nếu người báo không có bằng chứng có mặt hợp lệ lúc báo.
  if me_cuoi is null or me_cuoi<vg.bao_luc-gd then return false; end if;
  -- Nếu đối thủ đang trực tuyến đúng lúc hết hạn (chưa quá số lần hủy), không xử oan.
  if kia_cuoi is not null and kia_cuoi>=vg.han-gd and vg.huy_lan<(hn->>'huy_toi_da')::int then return false; end if;
  select * into mc from gt_moc where tour_id=p_t.id and mkey=p_mkey and a=p_a and b=p_b;
  if found then
    ph:=mc.phien;
    if mc.chung is not null then ta:=(mc.chung->>'sa')::int; tb:=(mc.chung->>'sb')::int; end if;
  end if;
  sa:=case when vg.bao_slot=p_a then dich else 0 end;
  sb:=case when vg.bao_slot=p_b then dich else 0 end;
  perform gt_ghi_ct(p_t.id,p_mkey,p_a,p_b,sa,sb,'forfeit','Vắng mặt quá hạn',kia,coalesce(ta,0),coalesce(tb,0),null,ph);
  perform gt_log(p_t.id,p_mkey,ph,vg.bao_slot,'chot_vang',jsonb_build_object('vang',kia,'kieu',vg.bao_kieu,'ta',coalesce(ta,0),'tb',coalesce(tb,0)));
  return true;
end $$;

-- ---------- cập nhật các hàm hiện có (giữ nguyên tham số) ----------
create or replace function public.gt_get(p_code text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'code',t.code,'name',t.name,'cfg',t.cfg,'state',t.state,'draw',t.draw,'champ',t.champ,'ver',t.ver,'sv',2,
    'now',now(),'han',gt_han(t.cfg),'owner_slot',t.owner_slot,'owner_pend',t.owner_pend_slot,
    'created',t.created_at,'updated',t.updated_at,
    'players',coalesce((select jsonb_agg(jsonb_build_object(
      'slot',p.slot,'name',p.name,'ch',p.ch,'bot',p.bot,'av',p.av,
      'here',case when p.here_at>now()-interval '40 seconds' then p.here_m end,
      'here_tu',case when p.here_at>now()-interval '40 seconds' then p.here_tu end) order by p.slot)
      from gt_player p where p.tour_id=t.id),'[]'::jsonb),
    'matches',coalesce((select jsonb_agg(jsonb_build_object(
      'k',m.mkey,'a',m.a,'b',m.b,'sa',m.sa,'sb',m.sb,'by',m.by,'ly',m.ly_do,
      'bo',m.bo_slot,'ta',m.thuc_a,'tb',m.thuc_b,'xu',m.xu_slot,'phien',m.phien,'luc',m.updated_at))
      from gt_match m where m.tour_id=t.id),'[]'::jsonb),
    'bao',coalesce((select jsonb_agg(jsonb_build_object(
      'k',o.mkey,'s',o.slot,'a',o.a,'b',o.b,'sa',o.sa,'sb',o.sb,'kieu',o.kieu,'ly',o.ly_do,'phien',o.phien,'luc',o.luc) order by o.id)
      from (select distinct on(mkey,slot) * from gt_bao where tour_id=t.id and not het order by mkey,slot,id desc) o),'[]'::jsonb),
    'moc',coalesce((select jsonb_agg(jsonb_build_object(
      'k',c.mkey,'phien',c.phien,'a',c.a,'b',c.b,'chung',c.chung,'a_cuoi',c.a_cuoi,'b_cuoi',c.b_cuoi,
      'rot_a',c.rot_a,'rot_b',c.rot_b,'lech_lan',c.lech_lan,'updated',c.updated_at))
      from gt_moc c where c.tour_id=t.id),'[]'::jsonb),
    'vang',coalesce((select jsonb_agg(jsonb_build_object(
      'k',v.mkey,'a',v.a,'b',v.b,'ss_a',v.ss_a,'ss_b',v.ss_b,'bat_dau',v.bat_dau,
      'a_cuoi',v.a_cuoi,'b_cuoi',v.b_cuoi,'a_tu',v.a_tu,'b_tu',v.b_tu,
      'bao_slot',v.bao_slot,'bao_kieu',v.bao_kieu,'bao_luc',v.bao_luc,'han',v.han,'huy_lan',v.huy_lan,
      'mo_a',v.mo_a,'mo_b',v.mo_b))
      from gt_vang v where v.tour_id=t.id),'[]'::jsonb),
    'nhat_ky',coalesce((select jsonb_agg(jsonb_build_object(
      'id',n.id,'k',n.mkey,'phien',n.phien,'s',n.slot,'loai',n.loai,'ct',n.chi_tiet,'luc',n.luc) order by n.id desc)
      from (select * from gt_nhat_ky where tour_id=t.id order by id desc limit 50) n),'[]'::jsonb))
  from gt_tour t where t.code=upper(p_code) $$;

create or replace function public.gt_leave(p_code text,p_key text,p_slot int) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare t gt_tour; s int;
begin
  select * into t from gt_tour where code=upper(p_code) for update;
  if not found or t.state<>'lobby' or p_slot=t.owner_slot then raise exception 'không rời được'; end if;
  select max(slot)+1 into s from gt_player where tour_id=t.id;
  delete from gt_player where tour_id=t.id and slot=p_slot and (key_hash=gt_h(p_key) or gt_la_chu(t,p_key));
  if not found then raise exception 'không rời được'; end if;
  update gt_tour set updated_at=now(),ver=ver+1,ghe=greatest(ghe,s),
    owner_pend_slot=case when owner_pend_slot=p_slot then null else owner_pend_slot end where id=t.id;
  return public.gt_get(t.code);
end $$;

create or replace function public.gt_start(p_code text,p_owner text,p_bots jsonb,p_draw jsonb) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare t gt_tour; b jsonb; s int; n int; ghe jsonb;
begin
  select * into t from gt_tour where code=upper(p_code) for update;
  if not found or not gt_la_chu(t,p_owner) then raise exception 'không phải chủ giải'; end if;
  if t.state<>'lobby' then raise exception 'giải đã bắt đầu'; end if;
  if jsonb_typeof(coalesce(p_bots,'[]'::jsonb))<>'array' or jsonb_array_length(coalesce(p_bots,'[]'::jsonb))>16 then raise exception 'danh sách máy sai'; end if;
  select coalesce(max(slot),-1)+1 into s from gt_player where tour_id=t.id;
  for b in select * from jsonb_array_elements(coalesce(p_bots,'[]'::jsonb)) loop
    insert into gt_player(tour_id,slot,name,ch,bot) values(t.id,s,left(b->>'name',14),left(b->>'ch',16),true); s:=s+1;
  end loop;
  select count(*),jsonb_agg(slot order by slot) into n,ghe from gt_player where tour_id=t.id;
  if n>16 or n<3 then raise exception 'số người không hợp lệ'; end if;
  if p_draw is null or jsonb_typeof(p_draw)<>'array'
     or (select jsonb_agg(d order by d) from jsonb_array_elements(p_draw) d) is distinct from ghe then
    raise exception 'danh sách người chơi vừa thay đổi, tải lại rồi bốc thăm lại'; end if;
  update gt_tour set state='play',draw=p_draw where id=t.id;
  perform gt_tien(t.id);
  return public.gt_get(t.code);
end $$;

create or replace function public.gt_cancel(p_code text,p_owner text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare t gt_tour;
begin
  select * into t from gt_tour where code=upper(p_code) for update;
  if not found or not gt_la_chu(t,p_owner) then raise exception 'không phải chủ giải'; end if;
  update gt_tour set state='cancel',updated_at=now(),ver=ver+1 where id=t.id;
  return public.gt_get(t.code);
end $$;

create or replace function public.gt_here(p_code text,p_key text,p_mkey text) returns void
language plpgsql volatile security definer set search_path = public as $$
begin
  perform gt_here_noi(p_code,p_key,p_mkey,null);
end $$;

create or replace function public.gt_report(p_code text,p_key text,p_mkey text,p_a int,p_b int,p_sa int,p_sb int,p_by text,p_champ int) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare t gt_tour; g int; m record; sa int; sb int; hi int; lo int; dich int; cu gt_bao; kia gt_bao; abot boolean; bbot boolean;
  mc gt_moc; ph int:=1; ta int:=0; tb int:=0;
begin
  select * into t from gt_tour where code=upper(p_code) for update;
  if not found then raise exception 'không có giải'; end if;
  if p_by in('owner','forfeit') and gt_la_chu(t,p_key) and t.owner_slot not in(p_a,p_b) then
    return public.gt_xu(p_code,p_key,p_mkey,p_a,p_b,p_sa,p_sb,p_by,null); end if;
  select slot into g from gt_player where tour_id=t.id and key_hash=gt_h(p_key);
  if g is null and gt_la_chu(t,p_key) then g:=t.owner_slot; end if;
  if g is null then raise exception 'không có vé'; end if;
  if p_sa is null or p_sb is null or p_sa<0 or p_sb<0 or p_sa>99 or p_sb>99 or p_sa=p_sb then raise exception 'tỷ số sai'; end if;
  if exists(select 1 from gt_match x where x.tour_id=t.id and x.mkey=p_mkey and gt_kq(jsonb_build_object('k',to_jsonb(x)),'k',p_a,p_b)=jsonb_build_object('sa',p_sa,'sb',p_sb)) then return public.gt_get(t.code); end if;
  if t.state<>'play' then raise exception 'giải không đang đánh'; end if;
  select * into m from jsonb_to_recordset(gt_lich(t.id)->'m') q(k text,a int,b int,r jsonb) where q.k=p_mkey;
  if not found or not ((m.a=p_a and m.b=p_b) or (m.a=p_b and m.b=p_a)) then raise exception 'cặp đấu đã thay đổi, tải lại giải'; end if;
  sa:=case when m.a=p_a then p_sa else p_sb end; sb:=case when m.a=p_a then p_sb else p_sa end;
  select bot into abot from gt_player where tour_id=t.id and slot=m.a;
  select bot into bbot from gt_player where tour_id=t.id and slot=m.b;
  if abot and bbot then if m.r is null or jsonb_typeof(m.r)<>'object' then perform gt_tien(t.id); end if; return public.gt_get(t.code); end if;
  if g not in(m.a,m.b) then raise exception 'không phải trận của bạn'; end if;
  if jsonb_typeof(m.r)='object' then return public.gt_get(t.code); end if;
  select * into mc from gt_moc where tour_id=t.id and mkey=p_mkey and a=m.a and b=m.b;
  if found then
    ph:=mc.phien;
    if mc.chung is not null then ta:=(mc.chung->>'sa')::int; tb:=(mc.chung->>'sb')::int; end if;
  end if;
  if p_by='forfeit' and ((g=m.a and sa<sb) or (g=m.b and sb<sa)) then
    insert into gt_bao(tour_id,mkey,slot,kieu,a,b,sa,sb,phien) values(t.id,p_mkey,g,'forfeit',m.a,m.b,sa,sb,ph);
    perform gt_ghi_ct(t.id,p_mkey,m.a,m.b,sa,sb,'forfeit',null,g,ta,tb,null,ph);
    perform gt_log(t.id,p_mkey,ph,g,'bo_cuoc',jsonb_build_object('bo',g,'ta',ta,'tb',tb,'sa',sa,'sb',sb));
    return public.gt_get(t.code);
  end if;
  hi:=greatest(sa,sb); lo:=least(sa,sb); dich:=coalesce((t.cfg->>'to')::int,11);
  if hi<dich or (hi>dich and hi-lo<>2) then raise exception 'tỷ số không đúng luật chạm %',dich; end if;
  if abot or bbot then
    insert into gt_bao(tour_id,mkey,slot,kieu,a,b,sa,sb,phien) values(t.id,p_mkey,g,'play',m.a,m.b,sa,sb,ph);
    perform gt_ghi_ct(t.id,p_mkey,m.a,m.b,sa,sb,'play',null,null,null,null,null,ph);
    perform gt_log(t.id,p_mkey,ph,g,'chot',jsonb_build_object('kieu','gap_may','sa',sa,'sb',sb));
    return public.gt_get(t.code);
  end if;
  select * into cu from gt_bao x where x.tour_id=t.id and x.mkey=p_mkey and x.slot=g and not x.het order by x.id desc limit 1;
  if cu.id is null or (cu.kieu,cu.a,cu.b,cu.sa,cu.sb,cu.phien) is distinct from ('play',m.a,m.b,sa,sb,ph) then
    if (select count(*) from gt_bao x where x.tour_id=t.id and x.mkey=p_mkey and x.slot=g)>=20 then raise exception 'báo kết quả quá nhiều lần'; end if;
    insert into gt_bao(tour_id,mkey,slot,kieu,a,b,sa,sb,phien) values(t.id,p_mkey,g,'play',m.a,m.b,sa,sb,ph);
    update gt_tour set updated_at=now(),ver=ver+1 where id=t.id;
  end if;
  select * into kia from gt_bao x where x.tour_id=t.id and x.mkey=p_mkey and x.slot=m.a+m.b-g and not x.het order by x.id desc limit 1;
  if (kia.kieu,kia.a,kia.b,kia.sa,kia.sb,kia.phien) is not distinct from ('play',m.a,m.b,sa,sb,ph) then
    perform gt_ghi_ct(t.id,p_mkey,m.a,m.b,sa,sb,'play',null,null,null,null,null,ph);
    perform gt_log(t.id,p_mkey,ph,g,'chot',jsonb_build_object('kieu','hai_may','sa',sa,'sb',sb));
  end if;
  return public.gt_get(t.code);
end $$;

create or replace function public.gt_lai(p_code text,p_key text,p_mkey text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare t gt_tour; g int; m record; cu gt_bao; kia gt_bao; ph int:=1; ph_moi int;
begin
  select * into t from gt_tour where code=upper(p_code) for update;
  if not found or t.state<>'play' then raise exception 'giải không đang đánh'; end if;
  select slot into g from gt_player where tour_id=t.id and key_hash=gt_h(p_key);
  select * into m from jsonb_to_recordset(gt_lich(t.id)->'m') q(k text,a int,b int,r jsonb) where q.k=p_mkey;
  if not found or g is null or g not in(m.a,m.b) then raise exception 'không phải trận của bạn'; end if;
  if jsonb_typeof(m.r)='object' then raise exception 'trận đã chốt kết quả'; end if;
  ph:=coalesce((select mc.phien from gt_moc mc where mc.tour_id=t.id and mc.mkey=p_mkey and mc.a=m.a and mc.b=m.b),1);
  select * into kia from gt_bao x where x.tour_id=t.id and x.mkey=p_mkey and x.slot=m.a+m.b-g and x.a=m.a and x.b=m.b and not x.het order by x.id desc limit 1;
  select * into cu from gt_bao x where x.tour_id=t.id and x.mkey=p_mkey and x.slot=g and x.a=m.a and x.b=m.b and not x.het order by x.id desc limit 1;
  if cu.id is null and kia.id is null then return public.gt_get(t.code); end if;
  if cu.kieu is distinct from 'lai' then
    if (select count(*) from gt_bao x where x.tour_id=t.id and x.mkey=p_mkey and x.slot=g)>=20 then raise exception 'báo kết quả quá nhiều lần'; end if;
    insert into gt_bao(tour_id,mkey,slot,kieu,a,b,phien) values(t.id,p_mkey,g,'lai',m.a,m.b,ph);
    if kia.kieu='lai' then
      update gt_bao set het=true where tour_id=t.id and mkey=p_mkey and not het;
      ph_moi:=gt_moc_reset(t.id,p_mkey,m.a,m.b);
      perform gt_log(t.id,p_mkey,ph_moi,g,'mo_lai',jsonb_build_object('kieu','dong_thuan_0_0'));
    end if;
    update gt_tour set updated_at=now(),ver=ver+1 where id=t.id;
  end if;
  return public.gt_get(t.code);
end $$;

create or replace function public.gt_chot(p_code text,p_key text,p_mkey text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare t gt_tour; m record;
begin
  select * into t from gt_tour where code=upper(p_code) for update;
  if not found or t.state<>'play' or not (gt_la_chu(t,p_key) or exists(select 1 from gt_player where tour_id=t.id and key_hash=gt_h(p_key))) then raise exception 'không có vé'; end if;
  select * into m from jsonb_to_recordset(gt_lich(t.id)->'m') q(k text,a int,b int,r jsonb) where q.k=p_mkey;
  if found and coalesce(jsonb_typeof(m.r),'null')<>'object' then
    perform gt_chot_tran(t,p_mkey,m.a,m.b);
  end if;
  return public.gt_get(t.code);
end $$;

create or replace function public.gt_xu(p_code text,p_owner text,p_mkey text,p_a int,p_b int,p_sa int,p_sb int,p_by text,p_ly_do text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare t gt_tour; m record; sa int; sb int; ld text:=nullif(left(trim(p_ly_do),80),'');
  mc gt_moc; ph int:=1; ph_moi int; bao_cu jsonb; bo int; ta int; tb int;
begin
  select * into t from gt_tour where code=upper(p_code) for update;
  if not found or not gt_la_chu(t,p_owner) then raise exception 'không phải chủ giải'; end if;
  if t.state<>'play' then raise exception 'giải không đang đánh'; end if;
  if coalesce(p_by,'') not in('owner','forfeit','lai') then raise exception 'cách xử sai'; end if;
  select * into m from jsonb_to_recordset(gt_lich(t.id)->'m') q(k text,a int,b int,r jsonb) where q.k=p_mkey;
  if not found or not ((m.a=p_a and m.b=p_b) or (m.a=p_b and m.b=p_a)) then raise exception 'cặp đấu đã thay đổi, tải lại giải'; end if;
  if t.owner_slot in(m.a,m.b) then raise exception 'chủ giải không phân xử trận của chính mình'; end if;
  if ld is null and (jsonb_typeof(m.r)='object' or exists(select 1 from gt_bao x where x.tour_id=t.id and x.mkey=p_mkey and x.a=m.a and x.b=m.b and not x.het)) then
    raise exception 'cần ghi lý do khi sửa hoặc phân xử, tải lại trang nếu chưa thấy ô lý do'; end if;
  select * into mc from gt_moc where tour_id=t.id and mkey=p_mkey and a=m.a and b=m.b;
  if found then ph:=mc.phien; end if;
  select coalesce(jsonb_agg(jsonb_build_object('s',x.slot,'kieu',x.kieu,'sa',x.sa,'sb',x.sb)),'[]'::jsonb) into bao_cu
    from (select distinct on(slot) * from gt_bao where tour_id=t.id and mkey=p_mkey and not het order by slot,id desc) x;
  if p_by='lai' then
    if (select bool_and(bot) from gt_player where tour_id=t.id and slot in(m.a,m.b)) then raise exception 'trận máy gặp máy không đánh lại'; end if;
    insert into gt_bao(tour_id,mkey,slot,kieu,a,b,ly_do,het,phien) values(t.id,p_mkey,-1,'lai',m.a,m.b,ld,true,ph);
    delete from gt_match where tour_id=t.id and mkey=p_mkey;
    update gt_bao set het=true where tour_id=t.id and mkey=p_mkey and not het;
    ph_moi:=gt_moc_reset(t.id,p_mkey,m.a,m.b);
    perform gt_log(t.id,p_mkey,ph_moi,t.owner_slot,'phan_xu',jsonb_build_object('kieu','lai','ly',ld,'truoc',m.r,'chung',mc.chung,'bao',bao_cu));
    perform gt_tien(t.id); return public.gt_get(t.code);
  end if;
  if p_sa is null or p_sb is null or p_sa<0 or p_sb<0 or p_sa>99 or p_sb>99 or p_sa=p_sb then raise exception 'tỷ số sai'; end if;
  sa:=case when m.a=p_a then p_sa else p_sb end; sb:=case when m.a=p_a then p_sb else p_sa end;
  if p_by='forfeit' then
    bo:=case when sa<sb then m.a else m.b end;
    if mc.chung is not null then ta:=(mc.chung->>'sa')::int; tb:=(mc.chung->>'sb')::int; end if;
  end if;
  insert into gt_bao(tour_id,mkey,slot,kieu,a,b,sa,sb,ly_do,het,phien) values(t.id,p_mkey,-1,p_by,m.a,m.b,sa,sb,ld,true,ph);
  perform gt_ghi_ct(t.id,p_mkey,m.a,m.b,sa,sb,p_by,ld,bo,ta,tb,t.owner_slot,ph);
  perform gt_log(t.id,p_mkey,ph,t.owner_slot,'phan_xu',jsonb_build_object('kieu',p_by,'ly',ld,'truoc',m.r,'sau',jsonb_build_object('sa',sa,'sb',sb),'chung',mc.chung,'bao',bao_cu));
  return public.gt_get(t.code);
end $$;

-- ---------- các hàm RPC mới của Đợt 2 ----------
-- Báo có mặt kèm mã thiết bị/tab để chống mở 2 tab cùng lúc.
create or replace function public.gt_here_v2(p_code text,p_key text,p_mkey text,p_tab text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
begin
  return gt_here_noi(p_code,p_key,p_mkey,nullif(left(trim(p_tab),40),''));
end $$;

-- Vào trận / tiếp quản thiết bị / xác nhận sẵn sàng đánh trận này (tạo nghĩa vụ thi đấu).
create or replace function public.gt_vao_tran(p_code text,p_key text,p_mkey text,p_tab text,p_san_sang boolean) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare t gt_tour; g int; m record; tb text:=nullif(left(trim(p_tab),40),''); vg gt_vang; ph int:=1;
begin
  select * into t from gt_tour where code=upper(p_code) for update;
  if not found or t.state<>'play' then raise exception 'giải không đang đánh'; end if;
  select slot into g from gt_player where tour_id=t.id and key_hash=gt_h(p_key);
  if g is null then raise exception 'không có vé'; end if;
  select * into m from jsonb_to_recordset(gt_lich(t.id)->'m') q(k text,a int,b int,r jsonb) where q.k=p_mkey;
  if not found or g not in(m.a,m.b) then raise exception 'không phải trận của bạn'; end if;
  if jsonb_typeof(m.r)='object' then raise exception 'trận đã chốt kết quả'; end if;
  if tb is not null then
    update gt_player set tab_id=tb where tour_id=t.id and slot=g;
  end if;
  ph:=coalesce((select mc.phien from gt_moc mc where mc.tour_id=t.id and mc.mkey=p_mkey and mc.a=m.a and mc.b=m.b),1);
  if coalesce(p_san_sang,false) then
    insert into gt_vang(tour_id,mkey,a,b) values(t.id,p_mkey,m.a,m.b) on conflict(tour_id,mkey) do nothing;
    select * into vg from gt_vang where tour_id=t.id and mkey=p_mkey for update;
    if vg.a<>m.a or vg.b<>m.b then
      update gt_vang set a=m.a,b=m.b,ss_a=null,ss_b=null,bat_dau=null,a_cuoi=null,b_cuoi=null,a_tu=null,b_tu=null,
        bao_slot=null,bao_kieu=null,bao_luc=null,han=null,huy_lan=0,mo_a=false,mo_b=false,updated_at=now()
       where tour_id=t.id and mkey=p_mkey;
    end if;
    if g=m.a then update gt_vang set ss_a=now(),updated_at=now() where tour_id=t.id and mkey=p_mkey;
    else update gt_vang set ss_b=now(),updated_at=now() where tour_id=t.id and mkey=p_mkey; end if;
    perform gt_log(t.id,p_mkey,ph,g,'san_sang',jsonb_build_object('tab',tb));
    update gt_tour set updated_at=now(),ver=ver+1 where id=t.id;
  end if;
  return public.gt_get(t.code);
end $$;

-- Lưu mốc điểm sau mỗi pha. Không khóa gt_tour để tránh nghẽn; chặn mốc cũ ghi đè mốc mới và chặn sai tab/phiên.
create or replace function public.gt_moc_luu(p_code text,p_key text,p_mkey text,p_phien int,p_buoc int,p_sa int,p_sb int,p_giao int,p_ct jsonb,p_tab text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare t gt_tour; p gt_player; m record; abot boolean; bbot boolean; mc gt_moc; hn jsonb; gd interval;
  tb text:=nullif(left(trim(p_tab),40),''); moi jsonb; kia_c jsonb; kia_t jsonb; my_c jsonb; chung_moi jsonb;
  lech_inc int:=0; rot_a_inc int:=0; rot_b_inc int:=0; rot_flag boolean:=coalesce((p_ct->>'rot')::boolean,false);
  vg gt_vang; my_tu timestamptz;
begin
  select * into t from gt_tour where code=upper(p_code);
  if not found or t.state<>'play' then raise exception 'giải không đang đánh'; end if;
  select * into p from gt_player where tour_id=t.id and key_hash=gt_h(p_key);
  if not found then raise exception 'không có vé'; end if;
  if tb is not null and p.tab_id is not null and p.tab_id<>tb then
    raise exception 'trận đang mở ở thiết bị hoặc tab khác'; end if;
  if tb is not null and p.tab_id is null then
    update gt_player set tab_id=tb where tour_id=t.id and slot=p.slot;
  end if;
  select * into m from jsonb_to_recordset(gt_lich(t.id)->'m') q(k text,a int,b int,r jsonb) where q.k=p_mkey;
  if not found or p.slot not in(m.a,m.b) then raise exception 'không phải trận của bạn'; end if;
  if jsonb_typeof(m.r)='object' then return jsonb_build_object('da_chot',true); end if;
  if p_buoc is null or p_buoc<0 or p_sa is null or p_sb is null or p_sa<0 or p_sb<0 or p_sa>99 or p_sb>99 or p_giao not in(0,1) then
    raise exception 'mốc điểm sai'; end if;
  select bot into abot from gt_player where tour_id=t.id and slot=m.a;
  select bot into bbot from gt_player where tour_id=t.id and slot=m.b;

  insert into gt_moc(tour_id,mkey,phien,a,b) values(t.id,p_mkey,1,m.a,m.b) on conflict(tour_id,mkey) do nothing;
  select * into mc from gt_moc where tour_id=t.id and mkey=p_mkey for update;
  if mc.a<>m.a or mc.b<>m.b then
    update gt_moc set phien=mc.phien+1,a=m.a,b=m.b,chung=null,a_cuoi=null,a_truoc=null,b_cuoi=null,b_truoc=null,rot_a=0,rot_b=0,lech_lan=0,updated_at=now()
     where tour_id=t.id and mkey=p_mkey returning * into mc;
  end if;
  -- Bỏ qua gói tin của phiên cũ.
  if p_phien is not null and p_phien<mc.phien then
    return jsonb_build_object('phien',mc.phien,'chung',mc.chung,'a_cuoi',mc.a_cuoi,'b_cuoi',mc.b_cuoi,'rot_a',mc.rot_a,'rot_b',mc.rot_b,'lech_lan',mc.lech_lan,'cu',true);
  end if;

  my_c:=case when p.slot=m.a then mc.a_cuoi else mc.b_cuoi end;
  -- Không cho mốc cũ ghi đè mốc mới.
  if my_c is not null and (my_c->>'buoc')::int>=p_buoc then
    if rot_flag then
      if p.slot=m.a then update gt_moc set rot_a=rot_a+1,updated_at=now() where tour_id=t.id and mkey=p_mkey returning * into mc;
      else update gt_moc set rot_b=rot_b+1,updated_at=now() where tour_id=t.id and mkey=p_mkey returning * into mc; end if;
      perform gt_log(t.id,p_mkey,mc.phien,p.slot,'rot_mang',jsonb_build_object('buoc',p_buoc,'sa',p_sa,'sb',p_sb));
    end if;
    return jsonb_build_object('phien',mc.phien,'chung',mc.chung,'a_cuoi',mc.a_cuoi,'b_cuoi',mc.b_cuoi,'rot_a',mc.rot_a,'rot_b',mc.rot_b,'lech_lan',mc.lech_lan);
  end if;

  moi:=jsonb_build_object('buoc',p_buoc,'sa',p_sa,'sb',p_sb,'giao',p_giao,'ct',coalesce(p_ct,'{}'::jsonb)-'rot','luc',now());
  chung_moi:=mc.chung;
  if abot or bbot then
    if chung_moi is null or p_buoc>(chung_moi->>'buoc')::int then chung_moi:=moi; end if;
  else
    kia_c:=case when p.slot=m.a then mc.b_cuoi else mc.a_cuoi end;
    kia_t:=case when p.slot=m.a then mc.b_truoc else mc.a_truoc end;
    if gt_moc_khop(moi,kia_c) or gt_moc_khop(moi,kia_t) then
      if chung_moi is null or p_buoc>(chung_moi->>'buoc')::int then chung_moi:=moi; end if;
    elsif kia_c is not null and (kia_c->>'buoc')::int=p_buoc then
      lech_inc:=1;
    end if;
  end if;
  if rot_flag then
    if p.slot=m.a then rot_a_inc:=1; else rot_b_inc:=1; end if;
    perform gt_log(t.id,p_mkey,mc.phien,p.slot,'rot_mang',jsonb_build_object('buoc',p_buoc,'sa',p_sa,'sb',p_sb));
  end if;

  if p.slot=m.a then
    update gt_moc set a_truoc=a_cuoi,a_cuoi=moi,chung=chung_moi,rot_a=rot_a+rot_a_inc,lech_lan=lech_lan+lech_inc,updated_at=now()
     where tour_id=t.id and mkey=p_mkey returning * into mc;
  else
    update gt_moc set b_truoc=b_cuoi,b_cuoi=moi,chung=chung_moi,rot_b=rot_b+rot_b_inc,lech_lan=lech_lan+lech_inc,updated_at=now()
     where tour_id=t.id and mkey=p_mkey returning * into mc;
  end if;

  -- Ghi nhận trận đã bắt đầu và cập nhật thời điểm hoạt động; nếu đang bị báo vắng mà đánh tiếp thì hủy báo vắng ngay.
  if not (abot or bbot) then
    hn:=gt_han(t.cfg); gd:=make_interval(secs=>(hn->>'gian_doan')::int);
    insert into gt_vang(tour_id,mkey,a,b,bat_dau) values(t.id,p_mkey,m.a,m.b,now())
     on conflict(tour_id,mkey) do nothing;
    select * into vg from gt_vang where tour_id=t.id and mkey=p_mkey for update;
    if vg.a<>m.a or vg.b<>m.b then
      update gt_vang set a=m.a,b=m.b,ss_a=null,ss_b=null,bat_dau=now(),a_cuoi=null,b_cuoi=null,a_tu=null,b_tu=null,
        bao_slot=null,bao_kieu=null,bao_luc=null,han=null,huy_lan=0,mo_a=false,mo_b=false,updated_at=now()
       where tour_id=t.id and mkey=p_mkey returning * into vg;
    end if;
    if p.slot=m.a then
      my_tu:=case when vg.a_cuoi is not null and vg.a_cuoi>=now()-gd then coalesce(vg.a_tu,now()) else now() end;
      update gt_vang set bat_dau=coalesce(bat_dau,now()),a_cuoi=now(),a_tu=my_tu,updated_at=now()
       where tour_id=t.id and mkey=p_mkey returning * into vg;
    else
      my_tu:=case when vg.b_cuoi is not null and vg.b_cuoi>=now()-gd then coalesce(vg.b_tu,now()) else now() end;
      update gt_vang set bat_dau=coalesce(bat_dau,now()),b_cuoi=now(),b_tu=my_tu,updated_at=now()
       where tour_id=t.id and mkey=p_mkey returning * into vg;
    end if;
    if vg.bao_slot is not null and vg.bao_slot<>p.slot then
      update gt_vang set bao_slot=null,bao_kieu=null,bao_luc=null,han=null,updated_at=now()
       where tour_id=t.id and mkey=p_mkey;
      perform gt_log(t.id,p_mkey,mc.phien,p.slot,'huy_vang',jsonb_build_object('vi','co_moc_moi','buoc',p_buoc));
      update gt_tour set updated_at=now(),ver=ver+1 where id=t.id;
    end if;
  end if;

  return jsonb_build_object('phien',mc.phien,'chung',mc.chung,'a_cuoi',mc.a_cuoi,'b_cuoi',mc.b_cuoi,'rot_a',mc.rot_a,'rot_b',mc.rot_b,'lech_lan',mc.lech_lan);
end $$;

-- Báo kết quả có kiểm tra mã phiên (phiên cũ gửi muộn tự bỏ qua).
create or replace function public.gt_report_v2(p_code text,p_key text,p_mkey text,p_phien int,p_a int,p_b int,p_sa int,p_sb int) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare t gt_tour; ph int;
begin
  select * into t from gt_tour where code=upper(p_code);
  if not found then raise exception 'không có giải'; end if;
  select mc.phien into ph from gt_moc mc where mc.tour_id=t.id and mc.mkey=p_mkey and ((mc.a=p_a and mc.b=p_b) or (mc.a=p_b and mc.b=p_a));
  if p_phien is not null and ph is not null and p_phien<ph then
    return public.gt_get(t.code);
  end if;
  return public.gt_report(p_code,p_key,p_mkey,p_a,p_b,p_sa,p_sb,'play',null);
end $$;

-- Người chơi chủ động bỏ cuộc: lưu riêng tỷ số thực tế (kể cả khi đang dẫn) và tỷ số tính hạng chạm-0.
create or replace function public.gt_bo(p_code text,p_key text,p_mkey text,p_phien int,p_thuc_a int,p_thuc_b int,p_ly_do text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare t gt_tour; g int; m record; dich int; sa int; sb int; ta int; tb int; mc gt_moc; ph int:=1;
  ld text:=nullif(left(trim(p_ly_do),80),'');
begin
  select * into t from gt_tour where code=upper(p_code) for update;
  if not found or t.state<>'play' then raise exception 'giải không đang đánh'; end if;
  select slot into g from gt_player where tour_id=t.id and key_hash=gt_h(p_key);
  if g is null and gt_la_chu(t,p_key) then g:=t.owner_slot; end if;
  if g is null then raise exception 'không có vé'; end if;
  select * into m from jsonb_to_recordset(gt_lich(t.id)->'m') q(k text,a int,b int,r jsonb) where q.k=p_mkey;
  if not found or g not in(m.a,m.b) then raise exception 'không phải trận của bạn'; end if;
  if jsonb_typeof(m.r)='object' then return public.gt_get(t.code); end if;
  select * into mc from gt_moc where tour_id=t.id and mkey=p_mkey and a=m.a and b=m.b;
  if found then
    ph:=mc.phien;
    if p_phien is not null and p_phien<ph then return public.gt_get(t.code); end if;
  end if;
  ta:=coalesce(p_thuc_a,case when mc.chung is not null then (mc.chung->>'sa')::int else 0 end);
  tb:=coalesce(p_thuc_b,case when mc.chung is not null then (mc.chung->>'sb')::int else 0 end);
  if ta<0 or tb<0 or ta>99 or tb>99 then raise exception 'tỷ số sai'; end if;
  dich:=coalesce((t.cfg->>'to')::int,11);
  sa:=case when g=m.a then 0 else dich end;
  sb:=case when g=m.b then 0 else dich end;
  insert into gt_bao(tour_id,mkey,slot,kieu,a,b,sa,sb,ly_do,het,phien) values(t.id,p_mkey,g,'forfeit',m.a,m.b,sa,sb,ld,true,ph);
  perform gt_ghi_ct(t.id,p_mkey,m.a,m.b,sa,sb,'forfeit',ld,g,ta,tb,null,ph);
  perform gt_log(t.id,p_mkey,ph,g,'bo_cuoc',jsonb_build_object('bo',g,'ta',ta,'tb',tb,'sa',sa,'sb',sb,'ly',ld));
  return public.gt_get(t.code);
end $$;

-- Yêu cầu phân xử khi có bất thường lặp lại (lệch mốc hoặc mất kết nối nhiều lần).
create or replace function public.gt_yeu_cau_xu(p_code text,p_key text,p_mkey text,p_ly_do text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare t gt_tour; g int; m record; mc gt_moc; ld text:=nullif(left(trim(p_ly_do),80),'');
begin
  select * into t from gt_tour where code=upper(p_code) for update;
  if not found or t.state<>'play' then raise exception 'giải không đang đánh'; end if;
  select slot into g from gt_player where tour_id=t.id and key_hash=gt_h(p_key);
  if g is null then raise exception 'không có vé'; end if;
  select * into m from jsonb_to_recordset(gt_lich(t.id)->'m') q(k text,a int,b int,r jsonb) where q.k=p_mkey;
  if not found or g not in(m.a,m.b) then raise exception 'không phải trận của bạn'; end if;
  if jsonb_typeof(m.r)='object' then raise exception 'trận đã chốt kết quả'; end if;
  select * into mc from gt_moc where tour_id=t.id and mkey=p_mkey and a=m.a and b=m.b;
  if not found or (mc.lech_lan<1 and mc.rot_a+mc.rot_b<2) then
    raise exception 'chưa có dấu hiệu bất thường để yêu cầu phân xử'; end if;
  if not exists(select 1 from gt_bao x where x.tour_id=t.id and x.mkey=p_mkey and x.slot=g and x.kieu='xu' and not x.het) then
    insert into gt_bao(tour_id,mkey,slot,kieu,a,b,ly_do,phien) values(t.id,p_mkey,g,'xu',m.a,m.b,coalesce(ld,'Bất thường kết nối / mốc điểm'),mc.phien);
    perform gt_log(t.id,p_mkey,mc.phien,g,'yeu_cau_xu',jsonb_build_object('ly',ld,'lech',mc.lech_lan,'rot_a',mc.rot_a,'rot_b',mc.rot_b,'chung',mc.chung,'a_cuoi',mc.a_cuoi,'b_cuoi',mc.b_cuoi));
    update gt_tour set updated_at=now(),ver=ver+1 where id=t.id;
  end if;
  return public.gt_get(t.code);
end $$;

-- Báo đối thủ vắng mặt: chỉ cho phép khi đã có nghĩa vụ thi đấu (đã bắt đầu hoặc cả hai đã sẵn sàng) và máy chủ có căn cứ chờ liên tục.
create or replace function public.gt_vang_bao(p_code text,p_key text,p_mkey text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare t gt_tour; g int; m record; hn jsonb; vg gt_vang; mc gt_moc;
  gd interval; cho_s int; kieu text; me_cuoi timestamptz; me_tu timestamptz; kia_cuoi timestamptz;
  ss_hl interval; abot boolean; bbot boolean;
begin
  select * into t from gt_tour where code=upper(p_code) for update;
  if not found or t.state<>'play' then raise exception 'giải không đang đánh'; end if;
  select slot into g from gt_player where tour_id=t.id and key_hash=gt_h(p_key);
  if g is null then raise exception 'không có vé'; end if;
  select * into m from jsonb_to_recordset(gt_lich(t.id)->'m') q(k text,a int,b int,r jsonb) where q.k=p_mkey;
  if not found or g not in(m.a,m.b) then raise exception 'không phải trận của bạn'; end if;
  if jsonb_typeof(m.r)='object' then raise exception 'trận đã chốt kết quả'; end if;
  select bot into abot from gt_player where tour_id=t.id and slot=m.a;
  select bot into bbot from gt_player where tour_id=t.id and slot=m.b;
  if abot or bbot then raise exception 'không báo vắng trận gặp máy'; end if;

  hn:=gt_han(t.cfg); gd:=make_interval(secs=>(hn->>'gian_doan')::int);
  ss_hl:=make_interval(secs=>(hn->>'san_sang_hieu_luc')::int);
  select * into vg from gt_vang where tour_id=t.id and mkey=p_mkey and a=m.a and b=m.b for update;
  if not found then raise exception 'chưa có căn cứ có mặt ở phòng đấu'; end if;
  if vg.bao_slot=g then return public.gt_get(t.code); end if;
  if vg.bao_slot is not null then raise exception 'đối thủ đã báo vắng trận này'; end if;

  select * into mc from gt_moc where tour_id=t.id and mkey=p_mkey and a=m.a and b=m.b;
  if vg.bat_dau is not null or (mc.chung is not null or mc.a_cuoi is not null or mc.b_cuoi is not null) then
    kieu:='giua'; cho_s:=(hn->>'cho_vang_giua')::int;
  elsif vg.ss_a is not null and vg.ss_b is not null and vg.ss_a>=now()-ss_hl and vg.ss_b>=now()-ss_hl then
    kieu:='truoc'; cho_s:=(hn->>'cho_vang_truoc')::int;
  else
    raise exception 'trận chưa bắt đầu và hai bên chưa cùng xác nhận sẵn sàng nên chưa thể báo vắng tự động';
  end if;

  me_cuoi:=case when g=m.a then vg.a_cuoi else vg.b_cuoi end;
  me_tu:=case when g=m.a then vg.a_tu else vg.b_tu end;
  kia_cuoi:=case when g=m.a then vg.b_cuoi else vg.a_cuoi end;

  if me_cuoi is null or me_cuoi<now()-gd then
    raise exception 'bạn cần đang có mặt trong phòng đấu để báo vắng'; end if;
  if me_tu is null or me_tu>now()-make_interval(secs=>cho_s) then
    raise exception 'cần chờ liên tục đủ % phút trước khi báo vắng',ceil(cho_s/60.0)::int; end if;
  if kia_cuoi is not null and kia_cuoi>=now()-make_interval(secs=>cho_s) then
    raise exception 'đối thủ vừa có mặt gần đây, chưa đủ căn cứ báo vắng'; end if;

  update gt_vang set bao_slot=g,bao_kieu=kieu,bao_luc=now(),han=now()+make_interval(secs=>(hn->>'an_han')::int),updated_at=now()
   where tour_id=t.id and mkey=p_mkey;
  perform gt_log(t.id,p_mkey,coalesce(mc.phien,1),g,'bao_vang',jsonb_build_object('kieu',kieu,'vang',m.a+m.b-g));
  update gt_tour set updated_at=now(),ver=ver+1 where id=t.id;
  return public.gt_get(t.code);
end $$;

-- Chốt xử vắng khi đã hết hạn ân hạn.
create or replace function public.gt_vang_chot(p_code text,p_key text,p_mkey text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare t gt_tour; m record;
begin
  select * into t from gt_tour where code=upper(p_code) for update;
  if not found or t.state<>'play' or not (gt_la_chu(t,p_key) or exists(select 1 from gt_player where tour_id=t.id and key_hash=gt_h(p_key))) then
    raise exception 'không có vé'; end if;
  select * into m from jsonb_to_recordset(gt_lich(t.id)->'m') q(k text,a int,b int,r jsonb) where q.k=p_mkey;
  if found and coalesce(jsonb_typeof(m.r),'null')<>'object' then
    perform gt_vang_chot_noi(t,p_mkey,m.a,m.b);
  end if;
  return public.gt_get(t.code);
end $$;

-- Mở lại trận:
-- p_kieu='tiep': sau khi quá hạn tranh chấp/xác nhận mà không còn người trung lập -> khép báo cáo lệch để đánh tiếp từ mốc chung (KHÔNG xóa điểm hợp lệ; chỉ về 0-0 nếu chưa có mốc chung).
-- p_kieu='lai': hai bên cùng đồng ý mở lại trận đã xử vắng/bỏ cuộc (chặn nếu vòng sau đã bắt đầu).
create or replace function public.gt_mo_lai(p_code text,p_key text,p_mkey text,p_kieu text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare t gt_tour; g int; m record; hn jsonb; mc gt_moc; vg gt_vang; o gt_bao;
  co_trung_lap boolean; l1 jsonb; l2 jsonb; old_by text; old_ph int; ph_moi int;
begin
  select * into t from gt_tour where code=upper(p_code) for update;
  if not found or t.state<>'play' then raise exception 'giải không đang đánh'; end if;
  select slot into g from gt_player where tour_id=t.id and key_hash=gt_h(p_key);
  if g is null and gt_la_chu(t,p_key) then g:=t.owner_slot; end if;
  if g is null then raise exception 'không có vé'; end if;
  l1:=gt_lich(t.id);
  select * into m from jsonb_to_recordset(l1->'m') q(k text,a int,b int,r jsonb) where q.k=p_mkey;
  if not found or g not in(m.a,m.b) then raise exception 'không phải trận của bạn'; end if;
  hn:=gt_han(t.cfg);

  if p_kieu='tiep' then
    if jsonb_typeof(m.r)='object' then raise exception 'trận đã chốt kết quả'; end if;
    select * into o from gt_bao x where x.tour_id=t.id and x.mkey=p_mkey and x.a=m.a and x.b=m.b and not x.het order by x.id asc limit 1;
    if not found then return public.gt_get(t.code); end if;
    if o.luc>now()-make_interval(secs=>(hn->>'cho_xac_nhan')::int) then
      raise exception 'chưa hết hạn chờ xác nhận hoặc thống nhất tranh chấp'; end if;
    select exists(select 1 from gt_player p where p.tour_id=t.id and not p.bot and p.slot not in(m.a,m.b)) into co_trung_lap;
    if co_trung_lap then
      raise exception 'giải vẫn có người trung lập để phân xử, không tự mở lại một phía'; end if;
    select * into mc from gt_moc where tour_id=t.id and mkey=p_mkey and a=m.a and b=m.b;
    update gt_bao set het=true where tour_id=t.id and mkey=p_mkey and not het;
    if mc.chung is not null then
      -- Có mốc chung hợp lệ: giữ nguyên điểm và phiên để đánh tiếp, bật nghĩa vụ thi đấu.
      insert into gt_vang(tour_id,mkey,a,b,bat_dau) values(t.id,p_mkey,m.a,m.b,now())
       on conflict(tour_id,mkey) do update set bat_dau=coalesce(gt_vang.bat_dau,now()),bao_slot=null,bao_kieu=null,bao_luc=null,han=null,updated_at=now();
      perform gt_log(t.id,p_mkey,mc.phien,g,'mo_lai',jsonb_build_object('kieu','danh_tiep_moc_chung','chung',mc.chung));
    else
      -- Chưa có mốc chung nào: mở lại từ 0-0 với phiên mới.
      ph_moi:=gt_moc_reset(t.id,p_mkey,m.a,m.b);
      perform gt_log(t.id,p_mkey,ph_moi,g,'mo_lai',jsonb_build_object('kieu','khong_co_moc_chung'));
    end if;
    update gt_tour set updated_at=now(),ver=ver+1 where id=t.id;
    return public.gt_get(t.code);
  end if;

  if p_kieu='lai' then
    -- Hai bên cùng đồng ý mở lại trận đã bị xử vắng / bỏ cuộc (khi vòng sau chưa bắt đầu).
    select gm.by,gm.phien into old_by,old_ph from gt_match gm where gm.tour_id=t.id and gm.mkey=p_mkey;
    if not found or old_by<>'forfeit' then
      raise exception 'chỉ hai bên cùng đồng ý mở lại trận bỏ cuộc hoặc xử vắng'; end if;
    insert into gt_vang(tour_id,mkey,a,b) values(t.id,p_mkey,m.a,m.b) on conflict(tour_id,mkey) do nothing;
    select * into vg from gt_vang where tour_id=t.id and mkey=p_mkey for update;
    if g=m.a then update gt_vang set mo_a=true,updated_at=now() where tour_id=t.id and mkey=p_mkey returning * into vg;
    else update gt_vang set mo_b=true,updated_at=now() where tour_id=t.id and mkey=p_mkey returning * into vg; end if;
    if vg.mo_a and vg.mo_b then
      delete from gt_match where tour_id=t.id and mkey=p_mkey;
      l2:=gt_lich(t.id);
      if exists(
        select 1 from jsonb_to_recordset(l1->'m') q1(k text,a int,b int,r jsonb)
        left join jsonb_to_recordset(l2->'m') q2(k text,a int,b int,r jsonb) on q2.k=q1.k
        where q1.k<>p_mkey
          and (q2.k is null or q2.a<>q1.a or q2.b<>q1.b)
          and (jsonb_typeof(q1.r)='object'
               or exists(select 1 from gt_bao b where b.tour_id=t.id and b.mkey=q1.k and not b.het)
               or exists(select 1 from gt_moc c where c.tour_id=t.id and c.mkey=q1.k and c.a=q1.a and c.b=q1.b and (c.chung is not null or c.a_cuoi is not null or c.b_cuoi is not null)))
      ) then
        raise exception 'vòng sau đã bắt đầu, không thể mở lại tự động';
      end if;
      update gt_vang set mo_a=false,mo_b=false,bao_slot=null,bao_kieu=null,bao_luc=null,han=null,updated_at=now()
       where tour_id=t.id and mkey=p_mkey;
      perform gt_log(t.id,p_mkey,old_ph,g,'mo_lai',jsonb_build_object('kieu','dong_thuan_mo_lai_bo_cuoc'));
      perform gt_tien(t.id);
    else
      update gt_tour set updated_at=now(),ver=ver+1 where id=t.id;
    end if;
    return public.gt_get(t.code);
  end if;

  raise exception 'kiểu mở lại sai';
end $$;

-- Chuyển quyền chủ giải bước 1: chủ hiện tại đề nghị chuyển cho một người chơi thật khác (p_to_slot null để hủy đề nghị).
create or replace function public.gt_chuyen_chu(p_code text,p_owner text,p_to_slot int) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare t gt_tour; p gt_player;
begin
  select * into t from gt_tour where code=upper(p_code) for update;
  if not found or not gt_la_chu(t,p_owner) then raise exception 'không phải chủ giải'; end if;
  if t.state not in('lobby','play') then raise exception 'giải đã kết thúc'; end if;
  if p_to_slot is null then
    update gt_tour set owner_pend_slot=null,owner_pend_luc=null,updated_at=now(),ver=ver+1 where id=t.id;
    return public.gt_get(t.code);
  end if;
  if p_to_slot=t.owner_slot then raise exception 'người này đang là chủ giải'; end if;
  select * into p from gt_player where tour_id=t.id and slot=p_to_slot and not bot and key_hash is not null;
  if not found then raise exception 'chỉ chuyển quyền cho người chơi thật trong giải'; end if;
  update gt_tour set owner_pend_slot=p_to_slot,owner_pend_luc=now(),updated_at=now(),ver=ver+1 where id=t.id;
  perform gt_log(t.id,null,null,t.owner_slot,'de_nghi_chu',jsonb_build_object('tu',t.owner_slot,'den',p_to_slot));
  return public.gt_get(t.code);
end $$;

-- Chuyển quyền chủ giải bước 2: người được đề nghị xác nhận nhận quyền (hoặc từ chối). Quyền chủ cũ bị thu hồi ngay.
create or replace function public.gt_nhan_chu(p_code text,p_key text,p_dong_y boolean) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare t gt_tour; p gt_player; cu int;
begin
  select * into t from gt_tour where code=upper(p_code) for update;
  if not found or t.state not in('lobby','play') then raise exception 'giải không đang mở'; end if;
  if t.owner_pend_slot is null then raise exception 'không có đề nghị chuyển quyền chủ giải'; end if;
  select * into p from gt_player where tour_id=t.id and slot=t.owner_pend_slot and not bot and key_hash=gt_h(p_key);
  if not found then raise exception 'bạn không phải người được đề nghị nhận quyền chủ giải'; end if;
  cu:=t.owner_slot;
  if coalesce(p_dong_y,false) then
    update gt_tour set owner_slot=p.slot,owner_hash=p.key_hash,owner_pend_slot=null,owner_pend_luc=null,updated_at=now(),ver=ver+1 where id=t.id;
    perform gt_log(t.id,null,null,p.slot,'chuyen_chu',jsonb_build_object('tu',cu,'den',p.slot));
  else
    update gt_tour set owner_pend_slot=null,owner_pend_luc=null,updated_at=now(),ver=ver+1 where id=t.id;
    perform gt_log(t.id,null,null,p.slot,'tu_choi_chu',jsonb_build_object('tu',cu,'den',p.slot));
  end if;
  return public.gt_get(t.code);
end $$;

-- Người chơi thật trung lập phân xử thay (khi chủ giải đang đánh trận đó, hoặc chủ giải trung lập quá hạn xử).
create or replace function public.gt_xu_thay(p_code text,p_key text,p_mkey text,p_a int,p_b int,p_sa int,p_sb int,p_by text,p_ly_do text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare t gt_tour; g int; m record; hn jsonb; sa int; sb int; ld text:=nullif(left(trim(p_ly_do),80),'');
  n_bao int; bao_luc timestamptz; bao_cuoi timestamptz; co_xu boolean:=false; vg gt_vang; mc gt_moc; bao_cu jsonb;
  du_dk boolean:=false; han_them interval; ph int:=1; ph_moi int; bo int; ta int; tb int;
begin
  select * into t from gt_tour where code=upper(p_code) for update;
  if not found or t.state<>'play' then raise exception 'giải không đang đánh'; end if;
  select slot into g from gt_player where tour_id=t.id and not bot and key_hash=gt_h(p_key);
  if g is null and gt_la_chu(t,p_key) then g:=t.owner_slot; end if;
  if g is null then raise exception 'không có vé'; end if;
  if coalesce(p_by,'') not in('owner','forfeit','lai','tiep') then raise exception 'cách xử sai'; end if;
  if ld is null then raise exception 'cần ghi lý do khi phân xử'; end if;
  select * into m from jsonb_to_recordset(gt_lich(t.id)->'m') q(k text,a int,b int,r jsonb) where q.k=p_mkey;
  if not found or not ((m.a=p_a and m.b=p_b) or (m.a=p_b and m.b=p_a)) then raise exception 'cặp đấu đã thay đổi, tải lại giải'; end if;
  if g in(m.a,m.b) then raise exception 'không thể tự phân xử trận của chính mình'; end if;

  hn:=gt_han(t.cfg);
  select * into mc from gt_moc where tour_id=t.id and mkey=p_mkey and a=m.a and b=m.b;
  if found then ph:=mc.phien; end if;
  select * into vg from gt_vang where tour_id=t.id and mkey=p_mkey and a=m.a and b=m.b;

  if g<>t.owner_slot then
    if jsonb_typeof(m.r)='object' then raise exception 'trận đã được chốt kết quả'; end if;
    han_them:=case when t.owner_slot in(m.a,m.b) then interval '0 seconds' else make_interval(secs=>(hn->>'cho_chu_xu')::int) end;
    select count(distinct x.slot),min(x.luc),max(x.luc),bool_or(x.kieu='xu') into n_bao,bao_luc,bao_cuoi,co_xu
      from gt_bao x where x.tour_id=t.id and x.mkey=p_mkey and x.a=m.a and x.b=m.b and not x.het;
    if (n_bao>=2 or co_xu) and bao_cuoi<=now()-han_them then du_dk:=true;
    elsif n_bao=1 and bao_luc<=now()-make_interval(secs=>(hn->>'cho_xac_nhan')::int)-han_them then du_dk:=true;
    elsif vg.bao_slot is not null and now()>=vg.han+han_them then du_dk:=true;
    end if;
    if not du_dk then
      raise exception 'chưa đủ điều kiện hoặc chưa hết hạn để phân xử thay'; end if;
  end if;

  select coalesce(jsonb_agg(jsonb_build_object('s',x.slot,'kieu',x.kieu,'sa',x.sa,'sb',x.sb)),'[]'::jsonb) into bao_cu
    from (select distinct on(slot) * from gt_bao where tour_id=t.id and mkey=p_mkey and not het order by slot,id desc) x;

  if p_by='tiep' then
    if jsonb_typeof(m.r)='object' then raise exception 'trận đã chốt kết quả'; end if;
    update gt_bao set het=true where tour_id=t.id and mkey=p_mkey and not het;
    insert into gt_vang(tour_id,mkey,a,b,bat_dau) values(t.id,p_mkey,m.a,m.b,now())
     on conflict(tour_id,mkey) do update set bat_dau=coalesce(gt_vang.bat_dau,now()),bao_slot=null,bao_kieu=null,bao_luc=null,han=null,updated_at=now();
    perform gt_log(t.id,p_mkey,ph,g,'phan_xu',jsonb_build_object('kieu','tiep','ly',ld,'chung',mc.chung,'bao',bao_cu));
    update gt_tour set updated_at=now(),ver=ver+1 where id=t.id;
    return public.gt_get(t.code);
  end if;

  if p_by='lai' then
    if (select bool_and(bot) from gt_player where tour_id=t.id and slot in(m.a,m.b)) then raise exception 'trận máy gặp máy không đánh lại'; end if;
    insert into gt_bao(tour_id,mkey,slot,kieu,a,b,ly_do,het,phien) values(t.id,p_mkey,g,'lai',m.a,m.b,ld,true,ph);
    delete from gt_match where tour_id=t.id and mkey=p_mkey;
    update gt_bao set het=true where tour_id=t.id and mkey=p_mkey and not het;
    ph_moi:=gt_moc_reset(t.id,p_mkey,m.a,m.b);
    perform gt_log(t.id,p_mkey,ph_moi,g,'phan_xu',jsonb_build_object('kieu','lai','ly',ld,'truoc',m.r,'chung',mc.chung,'bao',bao_cu));
    perform gt_tien(t.id);
    return public.gt_get(t.code);
  end if;

  if p_sa is null or p_sb is null or p_sa<0 or p_sb<0 or p_sa>99 or p_sb>99 or p_sa=p_sb then raise exception 'tỷ số sai'; end if;
  sa:=case when m.a=p_a then p_sa else p_sb end; sb:=case when m.a=p_a then p_sb else p_sa end;
  if p_by='forfeit' then
    bo:=case when sa<sb then m.a else m.b end;
    if mc.chung is not null then ta:=(mc.chung->>'sa')::int; tb:=(mc.chung->>'sb')::int; end if;
  end if;
  insert into gt_bao(tour_id,mkey,slot,kieu,a,b,sa,sb,ly_do,het,phien) values(t.id,p_mkey,g,p_by,m.a,m.b,sa,sb,ld,true,ph);
  perform gt_ghi_ct(t.id,p_mkey,m.a,m.b,sa,sb,p_by,ld,bo,ta,tb,g,ph);
  perform gt_log(t.id,p_mkey,ph,g,'phan_xu',jsonb_build_object('kieu',p_by,'ly',ld,'truoc',m.r,'sau',jsonb_build_object('sa',sa,'sb',sb),'chung',mc.chung,'bao',bao_cu));
  return public.gt_get(t.code);
end $$;

-- Quét và chốt toàn bộ các trận đủ điều kiện hết hạn trong giải (tự chốt 30s có căn cứ + hết hạn ân hạn vắng mặt).
create or replace function public.gt_quet_han(p_code text,p_key text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare t gt_tour; m record;
begin
  select * into t from gt_tour where code=upper(p_code) for update;
  if not found or t.state<>'play' or not (gt_la_chu(t,p_key) or exists(select 1 from gt_player where tour_id=t.id and key_hash=gt_h(p_key))) then
    raise exception 'không có vé'; end if;
  for m in select * from jsonb_to_recordset(gt_lich(t.id)->'m') q(k text,a int,b int,r jsonb)
    where coalesce(jsonb_typeof(q.r),'null')<>'object' loop
    if not gt_chot_tran(t,m.k,m.a,m.b) then
      perform gt_vang_chot_noi(t,m.k,m.a,m.b);
    end if;
  end loop;
  return public.gt_get(t.code);
end $$;

-- ---------- quyền gọi ----------
revoke all on function
  public.gt_han(jsonb),
  public.gt_log(uuid,text,int,int,text,jsonb),
  public.gt_la_chu(public.gt_tour,text),
  public.gt_moc_khop(jsonb,jsonb),
  public.gt_moc_reset(uuid,text,int,int),
  public.gt_ghi_ct(uuid,text,int,int,int,int,text,text,int,int,int,int,int),
  public.gt_ghi(uuid,text,int,int,int,int,text,text),
  public.gt_here_noi(text,text,text,text),
  public.gt_chot_tran(public.gt_tour,text,int,int),
  public.gt_vang_chot_noi(public.gt_tour,text,int,int)
  from public,anon,authenticated;

grant execute on function
  public.gt_get(text),
  public.gt_leave(text,text,int),
  public.gt_start(text,text,jsonb,jsonb),
  public.gt_cancel(text,text),
  public.gt_here(text,text,text),
  public.gt_here_v2(text,text,text,text),
  public.gt_report(text,text,text,int,int,int,int,text,int),
  public.gt_report_v2(text,text,text,int,int,int,int,int),
  public.gt_lai(text,text,text),
  public.gt_chot(text,text,text),
  public.gt_xu(text,text,text,int,int,int,int,text,text),
  public.gt_vao_tran(text,text,text,text,boolean),
  public.gt_moc_luu(text,text,text,int,int,int,int,int,jsonb,text),
  public.gt_bo(text,text,text,int,int,int,text),
  public.gt_yeu_cau_xu(text,text,text,text),
  public.gt_vang_bao(text,text,text),
  public.gt_vang_chot(text,text,text),
  public.gt_mo_lai(text,text,text,text),
  public.gt_chuyen_chu(text,text,int),
  public.gt_nhan_chu(text,text,boolean),
  public.gt_xu_thay(text,text,text,int,int,int,int,text,text),
  public.gt_quet_han(text,text)
  to anon,authenticated;

-- ===== Đợt 3: cùng nội dung với giai-nhom-dot-3.sql =====
-- PIK! · Giải nhóm, Đợt 3: sẵn sàng phòng chờ và bảng phụ xét hòa vòng tròn cho giải mới (docs/giai-dau-2-dot-3.md).
-- CHƯA chạy trên Supabase thật: cần Trung đồng ý riêng cho tệp này.
-- Chỉ thêm cột ready ở gt_player, thêm hàm gt_ss_sanh và gt_hang_v3 (giải cũ không có cfg.tb='mini' vẫn giữ thứ tự xét hòa cũ).
-- Chạy lại được (idempotent). Tệp giai-nhom.sql đã gồm phần này.
-- Quay lui: chạy lại supabase/test/giai-nhom-truoc-dot-3.sql. Cột ready để nguyên, không ảnh hưởng dữ liệu giải đã có.

alter table public.gt_player add column if not exists ready boolean not null default false;

-- Thứ tự xét hòa vòng tròn / vòng bảng:
-- p_mode = 'mini' (công bố trước giải từ Đợt 3): số trận thắng -> bảng phụ giữa nhóm hòa (trận thắng, hiệu số, tổng điểm trong nhóm hòa) -> hiệu số toàn bảng -> tổng điểm toàn bảng -> số ghế.
-- Khác (giải Đợt 1-2): giữ đúng gt_hang cũ (2 người hòa xét đối đầu, 3+ người xét hiệu số toàn bảng).
create or replace function public.gt_hang_v3(p_ds int[],p_tran jsonb,p_mode text) returns int[]
language sql immutable set search_path = public as $$
  with m as (select (x->>'a')::int a,(x->>'b')::int b,(x->'r'->>'sa')::int sa,(x->'r'->>'sb')::int sb
             from jsonb_array_elements(p_tran) x where jsonb_typeof(x->'r')='object'),
  p as (select a s,b o,sa f,sb c from m union all select b,a,sb,sa from m),
  t as (select s,(select count(*) from p where p.s=g.s and f>c) w,
               coalesce((select sum(f-c) from p where p.s=g.s),0) d,coalesce((select sum(f) from p where p.s=g.s),0) pf from unnest(p_ds) g(s)),
  u as (select t.*,count(*) over(partition by w) bang from t),
  b as (select u.*,
          case when (coalesce(p_mode,'')='mini' and u.bang>=2) or (coalesce(p_mode,'')<>'mini' and u.bang=2) then
            (select count(*) from p join u v on v.s=p.o where p.s=u.s and v.w=u.w and p.f>p.c)
          else 0 end mw,
          case when coalesce(p_mode,'')='mini' and u.bang>=2 then
            coalesce((select sum(p.f-p.c) from p join u v on v.s=p.o where p.s=u.s and v.w=u.w),0)
          else 0 end md,
          case when coalesce(p_mode,'')='mini' and u.bang>=2 then
            coalesce((select sum(p.f) from p join u v on v.s=p.o where p.s=u.s and v.w=u.w),0)
          else 0 end mpf
        from u)
  select array_agg(s order by w desc,mw desc,md desc,mpf desc,d desc,pf desc,s) from b $$;

create or replace function public.gt_lich(p_tour uuid) returns jsonb
language plpgsql stable set search_path = public as $$
declare t gt_tour; d int[]; n int; kq jsonb; ms jsonb:='[]'::jsonb; bg jsonb; e int[]; nx int[]; nhom int[]; h int[]; top jsonb:='[]'::jsonb;
  g int; i int; r int; p int; x int; y int; k text; c jsonb; champ int; xong boolean:=true; tb text;
begin
  select * into t from gt_tour where id=p_tour;
  tb:=t.cfg->>'tb';
  select array_agg(v::int order by o) into d from jsonb_array_elements_text(coalesce(t.draw,'[]'::jsonb)) with ordinality z(v,o);
  n:=coalesce(cardinality(d),0); if n<2 then return jsonb_build_object('m',ms,'champ',null); end if;
  select coalesce(jsonb_object_agg(mkey,jsonb_build_object('a',a,'b',b,'sa',sa,'sb',sb)),'{}'::jsonb) into kq from gt_match where tour_id=p_tour;
  if t.cfg->>'fmt'='rr' then
    ms:=gt_vong(d,'r',kq);
    if not exists(select 1 from jsonb_array_elements(ms) q where jsonb_typeof(q->'r')<>'object') then h:=gt_hang_v3(d,ms,tb); champ:=h[1]; end if;
    return jsonb_build_object('m',ms,'champ',champ);
  end if;
  if t.cfg->>'fmt'='ko' then
    p:=2; while p<n loop p:=p*2; end loop;
    e:=array[1]; while cardinality(e)<p loop select array_agg(v order by o,u) into nx from (select s v,o,1 u from unnest(e) with ordinality z(s,o) union all select cardinality(e)*2+1-s,o,2 from unnest(e) with ordinality z(s,o)) q; e:=nx; end loop;
    for i in 1..p loop e[i]:=d[e[i]]; end loop;
  else
    g:=case when n<=11 then 2 else 4 end;
    for i in 0..g-1 loop
      select array_agg(d[j+1] order by j) into nhom from generate_series(0,n-1) j where case when (j/g)%2=1 then g-1-j%g else j%g end=i;
      bg:=gt_vong(nhom,'g'||i||'-',kq); ms:=ms||bg;
      if exists(select 1 from jsonb_array_elements(bg) q where jsonb_typeof(q->'r')<>'object') then xong:=false; end if;
      h:=gt_hang_v3(nhom,bg,tb); top:=top||jsonb_build_array(jsonb_build_array(h[1],h[2]));
    end loop;
    if not xong then return jsonb_build_object('m',ms,'champ',null); end if;
    select array_agg(coalesce((top->(z.v/2)->>(z.v%2))::int,-1) order by o) into e
      from unnest(case when g=2 then array[0,3,2,1] else array[0,3,4,7,2,1,6,5] end) with ordinality z(v,o);
  end if;
  r:=0;
  while cardinality(e)>1 loop
    nx:='{}';
    for i in 0..cardinality(e)/2-1 loop
      x:=e[2*i+1]; y:=e[2*i+2]; k:='k'||r||'-'||i;
      if coalesce(x,0)=-1 or coalesce(y,0)=-1 then nx:=array_append(nx,-1);
      elsif x is null or y is null then nx:=array_append(nx,coalesce(x,y));
      else c:=gt_kq(kq,k,x,y); ms:=ms||jsonb_build_object('k',k,'a',x,'b',y,'r',c);
        nx:=array_append(nx,case when c is null then -1 when (c->>'sa')::int>(c->>'sb')::int then x else y end);
      end if;
    end loop;
    e:=nx; r:=r+1;
  end loop;
  return jsonb_build_object('m',ms,'champ',nullif(e[1],-1));
end $$;

create or replace function public.gt_create(p_name text,p_cfg jsonb,p_pname text,p_ch text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare c text; ok text; pk text; tid uuid; i int; al text:='ABCDEFGHJKMNPQRSTUVWXYZ23456789'; mx int;
begin
  if coalesce(length(trim(p_name)),0)=0 or coalesce(length(trim(p_pname)),0)=0 then raise exception 'thiếu tên'; end if;
  mx:=coalesce((p_cfg->>'max')::int,8); if mx<3 or mx>16 then raise exception 'số người không hợp lệ'; end if;
  loop
    c:=''; for i in 1..6 loop c:=c||substr(al,1+floor(random()*length(al))::int,1); end loop;
    exit when not exists(select 1 from gt_tour where code=c);
  end loop;
  ok:=gt_key(); pk:=gt_key();
  insert into gt_tour(code,name,cfg,owner_hash) values(c,left(trim(p_name),40),p_cfg,gt_h(ok)) returning id into tid;
  insert into gt_player(tour_id,slot,name,ch,key_hash,ready,here_at) values(tid,0,left(trim(p_pname),14),left(p_ch,16),gt_h(pk),true,now());
  return jsonb_build_object('code',c,'owner',ok,'key',pk,'slot',0);
end $$;

create or replace function public.gt_nhan_chu(p_code text,p_key text,p_dong_y boolean) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare t gt_tour; p gt_player; cu int;
begin
  select * into t from gt_tour where code=upper(p_code) for update;
  if not found or t.state not in('lobby','play') then raise exception 'giải không đang mở'; end if;
  if t.owner_pend_slot is null then raise exception 'không có đề nghị chuyển quyền chủ giải'; end if;
  select * into p from gt_player where tour_id=t.id and slot=t.owner_pend_slot and not bot and key_hash=gt_h(p_key);
  if not found then raise exception 'bạn không phải người được đề nghị nhận quyền chủ giải'; end if;
  cu:=t.owner_slot;
  if coalesce(p_dong_y,false) then
    update gt_tour set owner_slot=p.slot,owner_hash=p.key_hash,owner_pend_slot=null,owner_pend_luc=null,updated_at=now(),ver=ver+1 where id=t.id;
    if t.state='lobby' then update gt_player set ready=true where tour_id=t.id and slot=p.slot; end if;
    perform gt_log(t.id,null,null,p.slot,'chuyen_chu',jsonb_build_object('tu',cu,'den',p.slot));
  else
    update gt_tour set owner_pend_slot=null,owner_pend_luc=null,updated_at=now(),ver=ver+1 where id=t.id;
    perform gt_log(t.id,null,null,p.slot,'tu_choi_chu',jsonb_build_object('tu',cu,'den',p.slot));
  end if;
  return public.gt_get(t.code);
end $$;

create or replace function public.gt_get(p_code text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'code',t.code,'name',t.name,'cfg',t.cfg,'state',t.state,'draw',t.draw,'champ',t.champ,'ver',t.ver,'sv',3,
    'now',now(),'han',gt_han(t.cfg),'owner_slot',t.owner_slot,'owner_pend',t.owner_pend_slot,
    'created',t.created_at,'updated',t.updated_at,
    'players',coalesce((select jsonb_agg(jsonb_build_object(
      'slot',p.slot,'name',p.name,'ch',p.ch,'bot',p.bot,'av',p.av,'ready',p.ready,'seen',p.here_at,
      'here',case when p.here_at>now()-interval '40 seconds' then p.here_m end,
      'here_tu',case when p.here_at>now()-interval '40 seconds' then p.here_tu end) order by p.slot)
      from gt_player p where p.tour_id=t.id),'[]'::jsonb),
    'matches',coalesce((select jsonb_agg(jsonb_build_object(
      'k',m.mkey,'a',m.a,'b',m.b,'sa',m.sa,'sb',m.sb,'by',m.by,'ly',m.ly_do,
      'bo',m.bo_slot,'ta',m.thuc_a,'tb',m.thuc_b,'xu',m.xu_slot,'phien',m.phien,'luc',m.updated_at))
      from gt_match m where m.tour_id=t.id),'[]'::jsonb),
    'bao',coalesce((select jsonb_agg(jsonb_build_object(
      'k',o.mkey,'s',o.slot,'a',o.a,'b',o.b,'sa',o.sa,'sb',o.sb,'kieu',o.kieu,'ly',o.ly_do,'phien',o.phien,'luc',o.luc) order by o.id)
      from (select distinct on(mkey,slot) * from gt_bao where tour_id=t.id and not het order by mkey,slot,id desc) o),'[]'::jsonb),
    'moc',coalesce((select jsonb_agg(jsonb_build_object(
      'k',c.mkey,'phien',c.phien,'a',c.a,'b',c.b,'chung',c.chung,'a_cuoi',c.a_cuoi,'b_cuoi',c.b_cuoi,
      'rot_a',c.rot_a,'rot_b',c.rot_b,'lech_lan',c.lech_lan,'updated',c.updated_at))
      from gt_moc c where c.tour_id=t.id),'[]'::jsonb),
    'vang',coalesce((select jsonb_agg(jsonb_build_object(
      'k',v.mkey,'a',v.a,'b',v.b,'ss_a',v.ss_a,'ss_b',v.ss_b,'bat_dau',v.bat_dau,
      'a_cuoi',v.a_cuoi,'b_cuoi',v.b_cuoi,'a_tu',v.a_tu,'b_tu',v.b_tu,
      'bao_slot',v.bao_slot,'bao_kieu',v.bao_kieu,'bao_luc',v.bao_luc,'han',v.han,'huy_lan',v.huy_lan,
      'mo_a',v.mo_a,'mo_b',v.mo_b))
      from gt_vang v where v.tour_id=t.id),'[]'::jsonb),
    'nhat_ky',coalesce((select jsonb_agg(jsonb_build_object(
      'id',n.id,'k',n.mkey,'phien',n.phien,'s',n.slot,'loai',n.loai,'ct',n.chi_tiet,'luc',n.luc) order by n.id desc)
      from (select * from gt_nhat_ky where tour_id=t.id order by id desc limit 50) n),'[]'::jsonb))
  from gt_tour t where t.code=upper(p_code) $$;

-- Khách hoặc chủ giải đánh dấu sẵn sàng trong phòng chờ (chỉ khi giải ở trạng thái lobby).
create or replace function public.gt_ss_sanh(p_code text,p_key text,p_ss boolean) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare t gt_tour; g int;
begin
  select * into t from gt_tour where code=upper(p_code) for update;
  if not found or t.state<>'lobby' then raise exception 'giải không ở phòng chờ'; end if;
  select slot into g from gt_player where tour_id=t.id and not bot and key_hash=gt_h(p_key);
  if g is null and gt_la_chu(t,p_key) then g:=t.owner_slot; end if;
  if g is null then raise exception 'không có vé'; end if;
  update gt_player set ready=coalesce(p_ss,false),here_at=now()
   where tour_id=t.id and slot=g and (ready is distinct from coalesce(p_ss,false) or here_at is null or here_at<now()-interval '10 seconds');
  if found then update gt_tour set updated_at=now(),ver=ver+1 where id=t.id; end if;
  return public.gt_get(t.code);
end $$;

-- ---------- quyền gọi ----------
revoke all on function
  public.gt_hang_v3(int[],jsonb,text),
  public.gt_lich(uuid)
  from public,anon,authenticated;

grant execute on function
  public.gt_create(text,jsonb,text,text),
  public.gt_nhan_chu(text,text,boolean),
  public.gt_get(text),
  public.gt_ss_sanh(text,text,boolean)
  to anon,authenticated;

-- ===== Đợt 4: cùng nội dung với giai-nhom-dot-4.sql =====
-- PIK! · Giải nhóm, Đợt 4 (bản 2.1): thể thức Phân hạng đầy đủ 8 người (12 trận, 3 vòng) và hai chế độ thời gian giải (nhanh / tự do) (docs/giai-dau-2-dot-4.md).
-- CHƯA chạy trên Supabase thật: cần Trung đồng ý riêng cho tệp này.
-- Chỉ cập nhật hàm gt_han (hỗ trợ cfg.che_do='tu_do'), gt_lich (thêm thể thức fmt='ph' 8 người 12 trận) và nâng gt_get lên sv: 4.
-- Chạy lại được (idempotent). Tệp giai-nhom.sql đã gồm phần này.
-- Quay lui: chạy lại supabase/test/giai-nhom-truoc-dot-4.sql.

-- Mốc thời gian cấu hình tập trung (giây). Hỗ trợ hai chế độ:
-- che_do = 'nhanh' (mặc định, giữ nguyên Đợt 2): đánh trong một buổi.
-- che_do = 'tu_do' (Đợt 4): chơi nhiều ngày, ân hạn 30 phút, hạn xác nhận/tranh chấp 12 giờ.
create or replace function public.gt_han(p_cfg jsonb) returns jsonb
language sql immutable set search_path = public as $$
  select case when coalesce(p_cfg->>'che_do','')='tu_do' then
    jsonb_build_object(
      'ket_noi_lai',60,
      'nhip_mat',15,
      'gian_doan',60,
      'cho_vang_truoc',900,       -- 15 phút chờ sau khi cả hai sẵn sàng
      'cho_vang_giua',600,        -- 10 phút chờ khi trận đang đánh mất mạng
      'an_han',1800,              -- 30 phút ân hạn sau khi báo vắng
      'tu_chot',30,               -- 30 giây tự chốt nếu tự nhận thua hoặc mốc chung khớp tỷ số cuối
      'cho_xac_nhan',43200,       -- 12 giờ chờ xác nhận / thống nhất tranh chấp
      'cho_chu_xu',43200,         -- +12 giờ dành cho chủ giải trung lập trước khi mở phân xử thay
      'huy_toi_da',2,             -- tối đa 2 lần hủy báo vắng mỗi trận
      'huy_giay',20,              -- giữ mặt ổn định >= 20 giây để hủy báo vắng
      'san_sang_hieu_luc',86400   -- xác nhận sẵn sàng có hiệu lực trong 24 giờ
    )
  else
    jsonb_build_object(
      'ket_noi_lai',60,
      'nhip_mat',15,
      'gian_doan',60,
      'cho_vang_truoc',600,       -- 10 phút chờ sau khi cả hai sẵn sàng
      'cho_vang_giua',300,        -- 5 phút chờ khi trận đang đánh mất mạng
      'an_han',900,               -- 15 phút ân hạn sau khi báo vắng
      'tu_chot',30,               -- 30 giây tự chốt nếu tự nhận thua hoặc mốc chung khớp tỷ số cuối
      'cho_xac_nhan',1800,        -- 30 phút chờ xác nhận / thống nhất tranh chấp
      'cho_chu_xu',1800,          -- +30 phút dành cho chủ giải trung lập trước khi mở phân xử thay
      'huy_toi_da',2,             -- tối đa 2 lần hủy báo vắng mỗi trận
      'huy_giay',20,              -- giữ mặt ổn định >= 20 giây để hủy báo vắng
      'san_sang_hieu_luc',7200    -- xác nhận sẵn sàng có hiệu lực trong 2 giờ
    )
  end $$;

-- Lịch đấu, kết quả hợp lệ và nhà vô địch:
-- Hỗ trợ rr (vòng tròn), ko (loại trực tiếp), gko (bảng + loại) và ph (Phân hạng đầy đủ 8 người: 3 vòng, 12 trận, mỗi người 3 trận).
create or replace function public.gt_lich(p_tour uuid) returns jsonb
language plpgsql stable set search_path = public as $$
declare t gt_tour; d int[]; n int; kq jsonb; ms jsonb:='[]'::jsonb; bg jsonb; e int[]; nx int[]; nhom int[]; h int[]; top jsonb:='[]'::jsonb;
  g int; i int; r int; p int; x int; y int; k text; c jsonb; champ int; xong boolean:=true; tb text;
  w0 int[]; l0 int[]; w1 int[]; l1 int[]; r2done boolean:=true;
begin
  select * into t from gt_tour where id=p_tour;
  tb:=t.cfg->>'tb';
  select array_agg(v::int order by o) into d from jsonb_array_elements_text(coalesce(t.draw,'[]'::jsonb)) with ordinality z(v,o);
  n:=coalesce(cardinality(d),0); if n<2 then return jsonb_build_object('m',ms,'champ',null); end if;
  select coalesce(jsonb_object_agg(mkey,jsonb_build_object('a',a,'b',b,'sa',sa,'sb',sb)),'{}'::jsonb) into kq from gt_match where tour_id=p_tour;
  if t.cfg->>'fmt'='rr' then
    ms:=gt_vong(d,'r',kq);
    if not exists(select 1 from jsonb_array_elements(ms) q where jsonb_typeof(q->'r')<>'object') then h:=gt_hang_v3(d,ms,tb); champ:=h[1]; end if;
    return jsonb_build_object('m',ms,'champ',champ);
  end if;
  if t.cfg->>'fmt'='ph' and n=8 then
    -- Phân hạng đầy đủ 8 người: xếp hạt giống [1,8, 4,5, 2,7, 3,6] giống KO 8.
    e:=array[d[1],d[8],d[4],d[5],d[2],d[7],d[3],d[6]];
    w0:=array[-1,-1,-1,-1]; l0:=array[-1,-1,-1,-1];
    for i in 0..3 loop
      x:=e[2*i+1]; y:=e[2*i+2]; k:='p0-'||i; c:=gt_kq(kq,k,x,y);
      ms:=ms||jsonb_build_object('k',k,'a',x,'b',y,'r',c);
      if c is not null then
        if (c->>'sa')::int>(c->>'sb')::int then w0[i+1]:=x; l0[i+1]:=y; else w0[i+1]:=y; l0[i+1]:=x; end if;
      end if;
    end loop;
    w1:=array[-1,-1,-1,-1]; l1:=array[-1,-1,-1,-1];
    -- Vòng 2: p1-0, p1-1 nhánh trên (tranh 1-4); p1-2, p1-3 nhánh dưới (tranh 5-8).
    for i in 0..3 loop
      if i<2 then x:=w0[2*i+1]; y:=w0[2*i+2]; else x:=l0[2*(i-2)+1]; y:=l0[2*(i-2)+2]; end if;
      k:='p1-'||i;
      if x<>-1 and y<>-1 then
        c:=gt_kq(kq,k,x,y); ms:=ms||jsonb_build_object('k',k,'a',x,'b',y,'r',c);
        if c is not null then
          if (c->>'sa')::int>(c->>'sb')::int then w1[i+1]:=x; l1[i+1]:=y; else w1[i+1]:=y; l1[i+1]:=x; end if;
        end if;
      end if;
    end loop;
    -- Vòng 3: p2-0 tranh 1-2 (Chung kết), p2-1 tranh 3-4, p2-2 tranh 5-6, p2-3 tranh 7-8.
    -- Chỉ chốt champ khi đủ cả 4 trận Vòng 3 để không cắt ngang các trận tranh hạng 3, 5, 7.
    for i in 0..3 loop
      if i=0 then x:=w1[1]; y:=w1[2];
      elsif i=1 then x:=l1[1]; y:=l1[2];
      elsif i=2 then x:=w1[3]; y:=w1[4];
      else x:=l1[3]; y:=l1[4]; end if;
      k:='p2-'||i;
      if x<>-1 and y<>-1 then
        c:=gt_kq(kq,k,x,y); ms:=ms||jsonb_build_object('k',k,'a',x,'b',y,'r',c);
        if c is null then r2done:=false;
        elsif i=0 then champ:=case when (c->>'sa')::int>(c->>'sb')::int then x else y end;
        end if;
      else
        r2done:=false;
      end if;
    end loop;
    return jsonb_build_object('m',ms,'champ',case when r2done then champ else null end);
  end if;
  if t.cfg->>'fmt'='ko' or t.cfg->>'fmt'='ph' then
    p:=2; while p<n loop p:=p*2; end loop;
    e:=array[1]; while cardinality(e)<p loop select array_agg(v order by o,u) into nx from (select s v,o,1 u from unnest(e) with ordinality z(s,o) union all select cardinality(e)*2+1-s,o,2 from unnest(e) with ordinality z(s,o)) q; e:=nx; end loop;
    for i in 1..p loop e[i]:=d[e[i]]; end loop;
  else
    g:=case when n<=11 then 2 else 4 end;
    for i in 0..g-1 loop
      select array_agg(d[j+1] order by j) into nhom from generate_series(0,n-1) j where case when (j/g)%2=1 then g-1-j%g else j%g end=i;
      bg:=gt_vong(nhom,'g'||i||'-',kq); ms:=ms||bg;
      if exists(select 1 from jsonb_array_elements(bg) q where jsonb_typeof(q->'r')<>'object') then xong:=false; end if;
      h:=gt_hang_v3(nhom,bg,tb); top:=top||jsonb_build_array(jsonb_build_array(h[1],h[2]));
    end loop;
    if not xong then return jsonb_build_object('m',ms,'champ',null); end if;
    select array_agg(coalesce((top->(z.v/2)->>(z.v%2))::int,-1) order by o) into e
      from unnest(case when g=2 then array[0,3,2,1] else array[0,3,4,7,2,1,6,5] end) with ordinality z(v,o);
  end if;
  r:=0;
  while cardinality(e)>1 loop
    nx:='{}';
    for i in 0..cardinality(e)/2-1 loop
      x:=e[2*i+1]; y:=e[2*i+2]; k:='k'||r||'-'||i;
      if coalesce(x,0)=-1 or coalesce(y,0)=-1 then nx:=array_append(nx,-1);
      elsif x is null or y is null then nx:=array_append(nx,coalesce(x,y));
      else c:=gt_kq(kq,k,x,y); ms:=ms||jsonb_build_object('k',k,'a',x,'b',y,'r',c);
        nx:=array_append(nx,case when c is null then -1 when (c->>'sa')::int>(c->>'sb')::int then x else y end);
      end if;
    end loop;
    e:=nx; r:=r+1;
  end loop;
  return jsonb_build_object('m',ms,'champ',nullif(e[1],-1));
end $$;

create or replace function public.gt_get(p_code text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'code',t.code,'name',t.name,'cfg',t.cfg,'state',t.state,'draw',t.draw,'champ',t.champ,'ver',t.ver,'sv',4,
    'now',now(),'han',gt_han(t.cfg),'owner_slot',t.owner_slot,'owner_pend',t.owner_pend_slot,
    'created',t.created_at,'updated',t.updated_at,
    'players',coalesce((select jsonb_agg(jsonb_build_object(
      'slot',p.slot,'name',p.name,'ch',p.ch,'bot',p.bot,'av',p.av,'ready',p.ready,'seen',p.here_at,
      'here',case when p.here_at>now()-interval '40 seconds' then p.here_m end,
      'here_tu',case when p.here_at>now()-interval '40 seconds' then p.here_tu end) order by p.slot)
      from gt_player p where p.tour_id=t.id),'[]'::jsonb),
    'matches',coalesce((select jsonb_agg(jsonb_build_object(
      'k',m.mkey,'a',m.a,'b',m.b,'sa',m.sa,'sb',m.sb,'by',m.by,'ly',m.ly_do,
      'bo',m.bo_slot,'ta',m.thuc_a,'tb',m.thuc_b,'xu',m.xu_slot,'phien',m.phien,'luc',m.updated_at))
      from gt_match m where m.tour_id=t.id),'[]'::jsonb),
    'bao',coalesce((select jsonb_agg(jsonb_build_object(
      'k',o.mkey,'s',o.slot,'a',o.a,'b',o.b,'sa',o.sa,'sb',o.sb,'kieu',o.kieu,'ly',o.ly_do,'phien',o.phien,'luc',o.luc) order by o.id)
      from (select distinct on(mkey,slot) * from gt_bao where tour_id=t.id and not het order by mkey,slot,id desc) o),'[]'::jsonb),
    'moc',coalesce((select jsonb_agg(jsonb_build_object(
      'k',c.mkey,'phien',c.phien,'a',c.a,'b',c.b,'chung',c.chung,'a_cuoi',c.a_cuoi,'b_cuoi',c.b_cuoi,
      'rot_a',c.rot_a,'rot_b',c.rot_b,'lech_lan',c.lech_lan,'updated',c.updated_at))
      from gt_moc c where c.tour_id=t.id),'[]'::jsonb),
    'vang',coalesce((select jsonb_agg(jsonb_build_object(
      'k',v.mkey,'a',v.a,'b',v.b,'ss_a',v.ss_a,'ss_b',v.ss_b,'bat_dau',v.bat_dau,
      'a_cuoi',v.a_cuoi,'b_cuoi',v.b_cuoi,'a_tu',v.a_tu,'b_tu',v.b_tu,
      'bao_slot',v.bao_slot,'bao_kieu',v.bao_kieu,'bao_luc',v.bao_luc,'han',v.han,'huy_lan',v.huy_lan,
      'mo_a',v.mo_a,'mo_b',v.mo_b))
      from gt_vang v where v.tour_id=t.id),'[]'::jsonb),
    'nhat_ky',coalesce((select jsonb_agg(jsonb_build_object(
      'id',n.id,'k',n.mkey,'phien',n.phien,'s',n.slot,'loai',n.loai,'ct',n.chi_tiet,'luc',n.luc) order by n.id desc)
      from (select * from gt_nhat_ky where tour_id=t.id order by id desc limit 50) n),'[]'::jsonb))
  from gt_tour t where t.code=upper(p_code) $$;

-- ---------- quyền gọi ----------
revoke all on function
  public.gt_han(jsonb),
  public.gt_lich(uuid)
  from public,anon,authenticated;

grant execute on function
  public.gt_get(text)
  to anon,authenticated;
