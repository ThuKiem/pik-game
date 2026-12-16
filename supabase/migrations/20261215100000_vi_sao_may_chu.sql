-- PIK! · Ví Sao trên máy chủ (v.83, 15/12)
--
-- Trung 15/12: mỗi tài khoản có một ví trên máy chủ, bắt đầu từ 0 Sao, tạo một lần.
-- Đồ, trang bị và tiến độ của v.82 vẫn nằm trong pik_profile.data như cũ.
-- Sau khi ví có Sao, đăng nhập lại hay đồng bộ từ máy cũ không được ghi đè số dư.
--
-- Cách làm (Master Plan v2.2 mục 5.7 và 6.4):
-- - Số Sao chỉ nằm ở bảng pik_wallet. Máy khách đọc được ví của mình, không ghi được.
-- - Mọi thay đổi số dư đi qua một hàm duy nhất pik_star_apply: khóa dòng ví, chống ghi trùng
--   theo khóa, không cho âm, ghi sổ cái pik_star_ledger cùng lúc. Chỉ máy chủ (service_role) gọi thẳng được.
-- - Máy khách gọi pik_wallet_open, pik_star_earn, pik_star_spend. Các hàm này không nhận số Sao từ máy khách:
--   số thưởng và giá đồ do máy chủ tính theo bảng của v.82, có khóa chống nhận trùng và trần trận mỗi ngày.
-- - pik_wallet trong pik_profile.data (máy cũ vẫn gửi lên) không còn tác dụng tới ví.
--
-- Chạy sau supabase/tai-khoan.sql. Chạy lại được nhiều lần (tạo mới hoặc thay hàm, không xóa dữ liệu).
-- Quay lui: xem cuối tệp.

-- ---------- ví ----------
create table if not exists public.pik_wallet(
  user_id     uuid primary key references auth.users(id) on delete cascade,
  stars       bigint not null default 0 check (stars >= 0),
  match_day   date not null default (now() at time zone 'Asia/Ho_Chi_Minh')::date,
  match_today int not null default 0 check (match_today >= 0),   -- Sao từ trận trong ngày (giờ Việt Nam), trần 200
  v82_stars   bigint,                                            -- số Sao máy khách v.82 ghi trong hồ sơ lúc mở ví, chỉ để tra, không cộng
  rev         bigint not null default 0,                         -- tăng 1 mỗi lần số dư đổi; máy khách bỏ phản hồi có rev cũ hơn số đang hiện
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
alter table public.pik_wallet add column if not exists rev bigint not null default 0;

-- ---------- sổ cái ----------
create table if not exists public.pik_star_ledger(
  id            bigserial primary key,
  user_id       uuid not null references auth.users(id) on delete cascade,
  delta         int not null,
  reason        text not null,
  ref_id        text,
  balance_after bigint not null check (balance_after >= 0),
  idem_key      text not null,
  created_at    timestamptz not null default now(),
  unique (user_id, idem_key)
);
create index if not exists pik_star_ledger_user on public.pik_star_ledger(user_id, created_at);
alter table public.pik_star_ledger drop constraint if exists pik_star_ledger_reason;
alter table public.pik_star_ledger add constraint pik_star_ledger_reason
  check (reason in ('open','drill','ai_win','tour_champ','daily','daily_streak','buy_item','buy_color','admin',
                    'ranked_win','ranked_loss','bot_win','bot_loss',    -- trận máy chủ (20261216100000_mua_xep_hang_sao.sql)
                    'shop_rent','shop_buy',                      -- cửa hàng (20261217100000_cua_hang.sql)
                    'quest','first_win','starter','pass'));       -- nhiệm vụ, thắng đầu ngày, tân thủ, Pass (20261217120000_nhiem_vu_pass.sql)

-- ---------- bảng giá đồ (giá v.82, đồ mua là vĩnh viễn như v.82) ----------
create table if not exists public.pik_star_shop(
  kind   text not null check (kind in ('item','color')),
  id     text not null,
  price  int  not null check (price > 0),
  active boolean not null default true,
  primary key (kind, id)
);
insert into public.pik_star_shop(kind,id,price) values
  ('item','vot-song',15),('item','vot-carbon',20),('item','vot-huong',25),('item','vot-sam',30),('item','vot-nham',25),
  ('item','bong-sang',10),('item','giay-bam',15),('item','bang-tran',15),('item','bang-tay',15),('item','ao-doi',20),
  ('color','xla',8),('color','ngoc',8),('color','xdu',8),('color','navy',8),('color','kem',8)
on conflict (kind,id) do update set price=excluded.price, active=true;

-- ---------- quyền: máy khách chỉ đọc ví của mình ----------
alter table public.pik_wallet enable row level security;
alter table public.pik_star_ledger enable row level security;
alter table public.pik_star_shop enable row level security;
revoke all on public.pik_wallet, public.pik_star_ledger, public.pik_star_shop from public, anon, authenticated;
revoke all on sequence public.pik_star_ledger_id_seq from public, anon, authenticated;
drop policy if exists pik_wallet_sel on public.pik_wallet;
create policy pik_wallet_sel on public.pik_wallet for select to authenticated using (user_id = auth.uid());
grant select (user_id, stars, created_at, updated_at) on public.pik_wallet to authenticated;
drop policy if exists pik_star_shop_sel on public.pik_star_shop;
create policy pik_star_shop_sel on public.pik_star_shop for select to anon, authenticated using (active);
grant select on public.pik_star_shop to anon, authenticated;

-- ---------- hàm duy nhất đổi số dư ----------
-- Trả về {stars, rev, delta}; thêm dup=true khi khóa đã dùng (không đổi gì), short=true khi không đủ Sao (không đổi gì).
-- rev là số thứ tự của số dư: phản hồi nào có rev lớn hơn thì mới hơn, dù về máy khách theo thứ tự nào.
create or replace function public.pik_star_apply(p_user uuid, p_delta int, p_reason text, p_ref text, p_key text)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare w pik_wallet;
begin
  if p_user is null or p_delta is null or coalesce(length(p_key),0) = 0 or length(p_key) > 120 then
    raise exception 'thiếu thông tin' using errcode = '22023';
  end if;
  select * into w from pik_wallet where user_id = p_user for update;
  if not found then raise exception 'chưa có ví' using errcode = 'P0002'; end if;
  if exists (select 1 from pik_star_ledger where user_id = p_user and idem_key = p_key) then
    return jsonb_build_object('stars', w.stars, 'rev', w.rev, 'delta', 0, 'dup', true);
  end if;
  if w.stars + p_delta < 0 then
    return jsonb_build_object('stars', w.stars, 'rev', w.rev, 'delta', 0, 'short', true);
  end if;
  update pik_wallet set stars = stars + p_delta, rev = rev + 1, updated_at = now() where user_id = p_user returning * into w;
  insert into pik_star_ledger(user_id, delta, reason, ref_id, balance_after, idem_key)
    values (p_user, p_delta, p_reason, left(p_ref, 80), w.stars, p_key);
  return jsonb_build_object('stars', w.stars, 'rev', w.rev, 'delta', p_delta);
end $$;

-- ---------- mở ví: một lần cho mỗi tài khoản, từ 0 Sao ----------
-- Gọi mỗi lần đăng nhập. Lần đầu tạo ví (new=true); các lần sau chỉ trả số dư, không đổi gì.
-- owned: các món tài khoản đã trả Sao (theo sổ cái), để máy khách thêm lại món còn thiếu khi phản hồi mua bị mất
-- hoặc khi đăng nhập trên máy khác, kể cả khi số dư còn lại thấp hơn giá. Mỗi món chỉ trừ một lần (khóa buy:<loại>:<món>).
create or replace function public.pik_wallet_open() returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare uid uuid := auth.uid(); w pik_wallet; legacy bigint; made boolean := false; own jsonb;
begin
  if uid is null then raise exception 'Chưa đăng nhập' using errcode = '28000'; end if;
  select case when jsonb_typeof(data->'pik_wallet') = 'number' then floor((data->>'pik_wallet')::numeric)::bigint end
    into legacy from pik_profile where user_id = uid;
  insert into pik_wallet(user_id, v82_stars) values (uid, legacy) on conflict (user_id) do nothing returning * into w;
  if found then
    made := true;
    insert into pik_star_ledger(user_id, delta, reason, ref_id, balance_after, idem_key) values (uid, 0, 'open', null, 0, 'open');
  else
    select * into w from pik_wallet where user_id = uid;
  end if;
  select jsonb_build_object(
      'item',  coalesce(jsonb_agg(ref_id order by id) filter (where reason = 'buy_item'),  '[]'::jsonb),
      'color', coalesce(jsonb_agg(ref_id order by id) filter (where reason = 'buy_color'), '[]'::jsonb))
    into own from pik_star_ledger where user_id = uid and reason in ('buy_item','buy_color');
  return jsonb_build_object('stars', w.stars, 'rev', w.rev, 'new', made, 'created', w.created_at, 'owned', own);
end $$;

-- ---------- nhận Sao khi chơi (số Sao do máy chủ tính) ----------
-- p_reason / p_ref:
--   drill       '<bài>:<sao>'  1 Sao cho mỗi sao bài tập đạt lần đầu (12 bài, sao 1 đến 3), cả đời mỗi sao một lần
--   ai_win      easy|mid|hard|pro  thắng máy: 1/2/3/4 Sao
--   tour_champ  easy|mid|hard      vô địch Đánh giải: 5/10/15 Sao
--   daily       (bỏ trống)         Thử thách ngày: 3 Sao, một lần mỗi ngày
--   daily_streak (bỏ trống)        đủ 7 ngày liền mà đã có đủ đồ chuỗi: 10 Sao, một lần mỗi ngày, sau daily
-- p_key: chuỗi ngẫu nhiên của máy khách cho mỗi trận / giải (ai_win, tour_champ), để gửi lại không bị cộng đôi.
-- Sao từ trận (ai_win, tour_champ) có trần 200 mỗi ngày theo giờ Việt Nam (Master Plan 5.3).
-- Trả về {stars, delta}, thêm dup / capped khi không cộng hoặc cộng ít hơn.
create or replace function public.pik_star_earn(p_reason text, p_ref text default null, p_key text default null) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare uid uuid := auth.uid(); w pik_wallet; today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  n int; want int; k text; is_match boolean := false; room int; r jsonb; drill text; lvl text;
begin
  if uid is null then raise exception 'Chưa đăng nhập' using errcode = '28000'; end if;
  insert into pik_wallet(user_id) values (uid) on conflict (user_id) do nothing;
  if found then
    insert into pik_star_ledger(user_id, delta, reason, ref_id, balance_after, idem_key) values (uid, 0, 'open', null, 0, 'open');
  end if;
  if p_reason = 'drill' then
    drill := split_part(coalesce(p_ref,''), ':', 1); lvl := split_part(coalesce(p_ref,''), ':', 2);
    if drill not in ('serve','ret','dink','drop','drive','lob','volley','smash','timing','ddink','dmid','dcall')
       or lvl not in ('1','2','3') or p_ref <> drill || ':' || lvl then
      raise exception 'bài tập không hợp lệ' using errcode = '22023';
    end if;
    n := 1; k := 'drill:' || p_ref;
  elsif p_reason in ('ai_win','tour_champ') then
    if p_key is null or p_key !~ '^[A-Za-z0-9_-]{8,64}$' then raise exception 'thiếu khóa trận' using errcode = '22023'; end if;
    n := case when p_reason = 'ai_win' then case p_ref when 'easy' then 1 when 'mid' then 2 when 'hard' then 3 when 'pro' then 4 end
              else case p_ref when 'easy' then 5 when 'mid' then 10 when 'hard' then 15 end end;
    if n is null then raise exception 'mức không hợp lệ' using errcode = '22023'; end if;
    k := p_reason || ':' || p_key; is_match := true;
  elsif p_reason = 'daily' then
    n := 3; k := 'daily:' || today;
  elsif p_reason = 'daily_streak' then
    if not exists (select 1 from pik_star_ledger where user_id = uid and idem_key = 'daily:' || today) then
      raise exception 'chưa xong thử thách hôm nay' using errcode = '22023';
    end if;
    n := 10; k := 'streak:' || today;
  else
    raise exception 'không có nguồn Sao này' using errcode = '22023';
  end if;

  select * into w from pik_wallet where user_id = uid for update;
  if exists (select 1 from pik_star_ledger where user_id = uid and idem_key = k) then
    return jsonb_build_object('stars', w.stars, 'rev', w.rev, 'delta', 0, 'dup', true);
  end if;
  if is_match then
    if w.match_day <> today then
      update pik_wallet set match_day = today, match_today = 0 where user_id = uid returning * into w;
    end if;
    want := n; room := greatest(0, 200 - w.match_today);
    if room = 0 then return jsonb_build_object('stars', w.stars, 'rev', w.rev, 'delta', 0, 'capped', true); end if;
    if n > room then n := room; end if;
    update pik_wallet set match_today = match_today + n where user_id = uid;
  end if;
  r := pik_star_apply(uid, n, p_reason, p_ref, k);
  if is_match and n < want then r := r || '{"capped":true}'::jsonb; end if;
  return r;
end $$;

-- ---------- đổi Sao lấy đồ (giá do máy chủ giữ) ----------
-- Đồ v.82 mua là vĩnh viễn, nên mỗi món chỉ trừ Sao một lần; gọi lại trả owned=true, không trừ nữa.
-- Trả về {ok, stars, price}; ok=false kèm short=true khi không đủ Sao. Máy khách chỉ thêm đồ vào tủ khi ok=true.
create or replace function public.pik_star_spend(p_kind text, p_id text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare uid uuid := auth.uid(); pr int; r jsonb;
begin
  if uid is null then raise exception 'Chưa đăng nhập' using errcode = '28000'; end if;
  select price into pr from pik_star_shop where kind = p_kind and id = p_id and active;
  if pr is null then raise exception 'không có món này' using errcode = '22023'; end if;
  insert into pik_wallet(user_id) values (uid) on conflict (user_id) do nothing;
  if found then
    insert into pik_star_ledger(user_id, delta, reason, ref_id, balance_after, idem_key) values (uid, 0, 'open', null, 0, 'open');
  end if;
  r := pik_star_apply(uid, -pr, 'buy_' || p_kind, p_id, 'buy:' || p_kind || ':' || p_id);
  return jsonb_build_object('ok', not coalesce((r->>'short')::boolean, false), 'stars', (r->>'stars')::bigint, 'rev', (r->>'rev')::bigint,
    'price', pr, 'owned', coalesce((r->>'dup')::boolean, false), 'short', coalesce((r->>'short')::boolean, false));
end $$;

revoke all on function public.pik_star_apply(uuid,int,text,text,text) from public, anon, authenticated;
grant execute on function public.pik_star_apply(uuid,int,text,text,text) to service_role;
revoke all on function public.pik_wallet_open(), public.pik_star_earn(text,text,text), public.pik_star_spend(text,text) from public, anon;
grant execute on function public.pik_wallet_open(), public.pik_star_earn(text,text,text), public.pik_star_spend(text,text) to authenticated;

-- Quay lui (chỉ khi cần bỏ ví máy chủ; xóa cả số dư và sổ cái):
--   drop function if exists public.pik_star_spend(text,text), public.pik_star_earn(text,text,text),
--     public.pik_wallet_open(), public.pik_star_apply(uuid,int,text,text,text);
--   drop table if exists public.pik_star_ledger, public.pik_star_shop, public.pik_wallet;
-- Bản game v.82 không gọi các hàm này, nên quay lui game về v.82 không cần quay lui cơ sở dữ liệu.
