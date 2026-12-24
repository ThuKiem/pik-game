-- PIK! · Giải nhóm tự tạo (Đợt 3 bước 5)
-- Chạy một lần trong Supabase > SQL Editor. Chạy lại được (tạo mới hoặc thay hàm).
--
-- Chưa có tài khoản: mỗi người giữ một "vé" (chuỗi ngẫu nhiên) trong máy. Bảng chỉ lưu mã băm của vé.
-- Bảng bật RLS và KHÔNG có chính sách nào cho anon: trang web không đọc/ghi bảng trực tiếp,
-- mọi việc đi qua các hàm gt_* bên dưới (security definer), hàm tự kiểm tra vé.
-- Sau này có tài khoản: điền cột user_id của gt_player, vé vẫn dùng được.
-- Lịch đấu, bảng xếp hạng, ai vào vòng sau đều tính ở máy từ "draw" (bốc thăm) và kết quả các trận,
-- nên máy chủ chỉ cần giữ: giải, người chơi, kết quả trận.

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

-- toàn bộ giải (không có mã băm vé)
create or replace function public.gt_get(p_code text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'code',t.code,'name',t.name,'cfg',t.cfg,'state',t.state,'draw',t.draw,'champ',t.champ,'ver',t.ver,
    'created',t.created_at,'updated',t.updated_at,
    'players',coalesce((select jsonb_agg(jsonb_build_object('slot',p.slot,'name',p.name,'ch',p.ch,'bot',p.bot,'here',case when p.here_at>now()-interval '40 seconds' then p.here_m end) order by p.slot) from gt_player p where p.tour_id=t.id),'[]'::jsonb),
    'matches',coalesce((select jsonb_agg(jsonb_build_object('k',m.mkey,'a',m.a,'b',m.b,'sa',m.sa,'sb',m.sb,'by',m.by)) from gt_match m where m.tour_id=t.id),'[]'::jsonb))
  from gt_tour t where t.code=upper(p_code) $$;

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

create or replace function public.gt_join(p_code text,p_pname text,p_ch text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare t gt_tour; pk text; s int; n int;
begin
  select * into t from gt_tour where code=upper(p_code) for update;
  if not found then raise exception 'không có giải'; end if;
  if t.state<>'lobby' then raise exception 'giải đã bắt đầu'; end if;
  if coalesce(length(trim(p_pname)),0)=0 then raise exception 'thiếu tên'; end if;
  select count(*),coalesce(max(slot),-1)+1 into n,s from gt_player where tour_id=t.id;
  if n>=coalesce((t.cfg->>'max')::int,8) then raise exception 'giải đã đủ người'; end if;
  pk:=gt_key();
  insert into gt_player(tour_id,slot,name,ch,key_hash) values(t.id,s,left(trim(p_pname),14),left(p_ch,16),gt_h(pk));
  update gt_tour set updated_at=now(),ver=ver+1 where id=t.id;
  return jsonb_build_object('code',t.code,'key',pk,'slot',s);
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

-- rời giải (người chơi, khi còn ở sảnh) hoặc chủ giải mời ra
create or replace function public.gt_leave(p_code text,p_key text,p_slot int) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare t gt_tour;
begin
  select * into t from gt_tour where code=upper(p_code) for update;
  if not found or t.state<>'lobby' or p_slot=0 then raise exception 'không rời được'; end if;
  delete from gt_player where tour_id=t.id and slot=p_slot and (key_hash=gt_h(p_key) or t.owner_hash=gt_h(p_key));
  if not found then raise exception 'không rời được'; end if;
  update gt_tour set updated_at=now(),ver=ver+1 where id=t.id;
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
  update gt_tour set state='play',draw=p_draw,updated_at=now(),ver=ver+1 where id=t.id;
  return public.gt_get(t.code);
end $$;

-- ghi kết quả một trận. Ai được ghi: một trong hai người của trận; người trong giải nếu cả hai là máy;
-- chủ giải (xử thắng, nhập tay, sửa). Trận đã có kết quả thì chỉ chủ giải sửa được.
-- p_champ: ghế vô địch khi đây là trận cuối (máy tính sẵn), để giải chuyển sang "Đã xong".
create or replace function public.gt_report(p_code text,p_key text,p_mkey text,p_a int,p_b int,p_sa int,p_sb int,p_by text,p_champ int) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare t gt_tour; me gt_player; own boolean; abot boolean; bbot boolean; old gt_match;
begin
  select * into t from gt_tour where code=upper(p_code) for update;
  if not found or t.state<>'play' then raise exception 'giải không đang đánh'; end if;
  own:=t.owner_hash=gt_h(p_key);
  select * into me from gt_player where tour_id=t.id and key_hash=gt_h(p_key);
  if not own and me.slot is null then raise exception 'không có vé'; end if;
  if p_sa<0 or p_sb<0 or p_sa>99 or p_sb>99 or p_sa=p_sb or p_a=p_b then raise exception 'tỷ số sai'; end if;
  if length(p_mkey)>12 then raise exception 'mã trận sai'; end if;
  select bot into abot from gt_player where tour_id=t.id and slot=p_a;
  select bot into bbot from gt_player where tour_id=t.id and slot=p_b;
  if abot is null or bbot is null then raise exception 'ghế sai'; end if;
  if not own and not (coalesce(me.slot in (p_a,p_b),false) or (abot and bbot)) then raise exception 'không phải trận của bạn'; end if;
  select * into old from gt_match where tour_id=t.id and mkey=p_mkey;
  if found and not own then return public.gt_get(t.code); end if; -- đã có người ghi trước, giữ kết quả cũ
  insert into gt_match(tour_id,mkey,a,b,sa,sb,by) values(t.id,p_mkey,p_a,p_b,p_sa,p_sb,
     case when own and p_by in('owner','forfeit') then p_by when abot and bbot then 'sim' else 'play' end)
   on conflict(tour_id,mkey) do update set a=excluded.a,b=excluded.b,sa=excluded.sa,sb=excluded.sb,by=excluded.by,updated_at=now();
  update gt_tour set updated_at=now(),ver=ver+1,
    state=case when p_champ is not null then 'done' else state end,champ=coalesce(p_champ,champ) where id=t.id;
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
grant execute on function public.gt_get(text),public.gt_list(text[]),public.gt_create(text,jsonb,text,text),
  public.gt_join(text,text,text),public.gt_me(text,text,text,text),public.gt_leave(text,text,int),
  public.gt_start(text,text,jsonb,jsonb),public.gt_report(text,text,text,int,int,int,int,text,int),
  public.gt_cancel(text,text),public.gt_here(text,text,text) to anon,authenticated;
