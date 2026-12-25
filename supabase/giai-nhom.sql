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
