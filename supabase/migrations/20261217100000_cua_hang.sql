-- PIK! · Cửa hàng Sao trên máy chủ (Ngày 4)
--
-- Master Plan v2.2 mục 5.2, 5.4, 5.4a, 5.4b, 5.5, 6.4, 6.5 và docs/cua-hang.md.
-- - 30 món thời trang, mã và giá giống hệt site/shop-catalog.mjs (kiểm bằng supabase/test/cua-hang.test.mjs).
-- - Thuê 7 ngày, 30 ngày, gia hạn cộng dồn (tối đa 60 ngày tính từ bây giờ), mua đứt.
-- - Sao thực trả được cộng dồn vào rent_paid; đủ giá mua đứt thì món thành vĩnh viễn. Hết hạn vẫn giữ rent_paid.
-- - Ưu đãi ngày: 5 món đổi lúc 0 giờ Việt Nam, giảm 20%, thay cho giảm 10% khi gia hạn đúng lúc (không cộng dồn).
--   Mua đứt giảm giá trước khi khấu trừ tiền thuê. Cùng công thức với quote() và dailyIds() của shop-catalog.mjs.
-- - Quà tặng và phần thưởng là vĩnh viễn; trùng món đang thuê thì chuyển vĩnh viễn, không hoàn Sao.
-- - Đồ thời trang không có cột chỉ số; mua đồ không đụng hồ sơ, MMR hay chỉ số.
-- - Đồ v.82 (pik_star_shop, pik_star_spend, owned của pik_wallet_open) giữ nguyên, không đổi hàm cũ.
--
-- Mọi giá, thời hạn, số dư và quyền sở hữu do máy chủ quyết định. Một lần mua chạy trong một hàm:
-- khóa dòng ví, khóa dòng món, tính giá, trừ Sao qua pik_star_apply, ghi món, ghi đơn. Khóa đơn (p_key) chống mua trùng.
-- Thứ tự khóa luôn là ví rồi món, cho cả mua và nhận thưởng, nên các lệnh chạy cùng lúc không kẹt lẫn nhau.
--
-- Chạy sau 20261216100000_mua_xep_hang_sao.sql. Chạy lại được. Quay lui: xem cuối tệp.

-- ---------- danh mục bán ----------
create table if not exists public.pik_shop_catalog(
  item_id    text primary key check (item_id ~ '^[a-z0-9-]+$'),
  name       text not null,
  grp        text not null,                 -- nhóm: Trang phục, Vợt, Giày, Phụ kiện, Hiệu ứng, Động tác, Sticker
  tab        int  not null check (tab in (0, 1)),
  ord        int  unique,                   -- thứ tự trong shop-catalog.mjs, dùng cho ưu đãi xoay vòng; null = ngoài vòng xoay
  price_7d   int  not null check (price_7d > 0),
  price_30d  int  not null check (price_30d > 0),
  price_buy  int  not null check (price_buy > 0),
  season_id  text,
  is_limited boolean not null default false,
  active     boolean not null default true
);
insert into public.pik_shop_catalog(item_id, name, grp, tab, ord, price_7d, price_30d, price_buy) values
  ('bo-san-co-co-dien', 'Bộ Sân cỏ cổ điển', 'Trang phục', 0, 0, 350, 1000, 3000),
  ('bo-neon-dem', 'Bộ Neon đêm', 'Trang phục', 0, 1, 350, 1000, 3000),
  ('bo-pho-den-long', 'Bộ Phố đèn lồng', 'Trang phục', 0, 2, 350, 1000, 3000),
  ('bo-cipu', 'Bộ Cipu', 'Trang phục', 0, 3, 350, 1000, 3000),
  ('bo-retro-80', 'Bộ Retro 80', 'Trang phục', 0, 4, 350, 1000, 3000),
  ('bo-mua-nhiet-doi', 'Bộ Mưa nhiệt đới', 'Trang phục', 0, 5, 350, 1000, 3000),
  ('vot-gach-bong', 'Vợt Gạch bông', 'Vợt', 0, 6, 250, 700, 2100),
  ('vot-den-long', 'Vợt Đèn lồng', 'Vợt', 0, 7, 250, 700, 2100),
  ('vot-la-dua', 'Vợt Lá dừa', 'Vợt', 0, 8, 250, 700, 2100),
  ('vot-guong-bac', 'Vợt Gương bạc', 'Vợt', 0, 9, 250, 700, 2100),
  ('vot-song-dien', 'Vợt Sóng điện', 'Vợt', 0, 10, 250, 700, 2100),
  ('vot-dai-ngan-ha', 'Vợt Dải ngân hà', 'Vợt', 0, 11, 250, 700, 2100),
  ('giay-trang-tinh', 'Giày Trắng tinh', 'Giày', 0, 12, 200, 600, 1800),
  ('giay-de-neon', 'Giày Đế neon', 'Giày', 0, 13, 200, 600, 1800),
  ('giay-gach-bong', 'Giày Gạch bông', 'Giày', 0, 14, 200, 600, 1800),
  ('giay-may-trang', 'Giày Mây trắng', 'Giày', 0, 15, 200, 600, 1800),
  ('mu-luoi-trai', 'Mũ lưỡi trai', 'Phụ kiện', 0, 16, 120, 350, 1050),
  ('kinh-the-thao', 'Kính thể thao', 'Phụ kiện', 0, 17, 120, 350, 1050),
  ('bang-do-soc', 'Băng đô sọc', 'Phụ kiện', 0, 18, 120, 350, 1050),
  ('mu-bucket', 'Mũ bucket', 'Phụ kiện', 0, 19, 120, 350, 1050),
  ('vet-sao-bang', 'Vệt Sao băng', 'Hiệu ứng', 1, 20, 200, 600, 1800),
  ('vet-lua', 'Vệt Lửa', 'Hiệu ứng', 1, 21, 200, 600, 1800),
  ('vet-phao-hoa', 'Vệt Pháo hoa', 'Hiệu ứng', 1, 22, 200, 600, 1800),
  ('pock', 'Pock!', 'Hiệu ứng', 1, 23, 200, 600, 1800),
  ('an-mung-xoay-vot', 'Ăn mừng Xoay vợt', 'Động tác', 1, 24, 150, 450, 1350),
  ('an-mung-nhay-cang', 'Ăn mừng Nhảy cẫng', 'Động tác', 1, 25, 150, 450, 1350),
  ('giao-bong-tung-cao', 'Giao bóng Tung cao', 'Động tác', 1, 26, 150, 450, 1350),
  ('intro-buoc-ra-san', 'Intro Bước ra sân', 'Động tác', 1, 27, 150, 450, 1350),
  ('sticker-bieu-cam-6-nhan-vat', 'Sticker Biểu cảm 6 nhân vật', 'Sticker', 1, 28, 80, 250, 750),
  ('sticker-cau-cua-mieng-san-pickleball', 'Sticker Câu cửa miệng sân pickleball', 'Sticker', 1, 29, 80, 250, 750)
on conflict (item_id) do update set name = excluded.name, grp = excluded.grp, tab = excluded.tab, ord = excluded.ord,
  price_7d = excluded.price_7d, price_30d = excluded.price_30d, price_buy = excluded.price_buy;

-- Đồ thưởng là mẫu riêng, không bán (Master Plan 5.2, 6.4). Nhiệm vụ, Pass, quà tân thủ thêm dòng ở các migration sau.
create table if not exists public.pik_reward_catalog(
  item_id     text primary key check (item_id ~ '^[a-z0-9-]+$'),
  name        text not null,
  grp         text not null,
  source_hint text not null check (source_hint in ('pass','season','achievement','starter','event','compensation','quest'))
);

-- Ưu đãi ngày đặt tay (nếu có) thay cho công thức xoay vòng.
create table if not exists public.pik_shop_rotation(
  day          date primary key,                 -- ngày giờ Việt Nam
  item_ids     text[] not null,
  discount_pct int not null default 20 check (discount_pct between 1 and 90)
);

-- ---------- tủ đồ trên máy chủ ----------
-- Mỗi người một dòng cho mỗi món. expires_at trống = vĩnh viễn. Hết hạn thì dòng vẫn còn, giữ rent_paid.
create table if not exists public.pik_inventory(
  user_id         uuid not null references auth.users(id) on delete cascade,
  item_id         text not null,
  source          text not null check (source in ('purchase','buyout','reward','gift','starter','event','compensation','default')),
  acquired_at     timestamptz not null default now(),
  expires_at      timestamptz,
  rent_paid       int not null default 0 check (rent_paid >= 0),   -- Sao thực trả cho món, tính vào giá mua đứt
  last_renewed_at timestamptz,
  reminded_at     timestamptz,
  updated_at      timestamptz not null default now(),
  primary key (user_id, item_id),
  constraint pik_inventory_expiry check ((source = 'purchase') = (expires_at is not null))
);

-- Số thứ tự tủ đồ, tăng 1 mỗi lần tủ đổi (như rev của số dư). Máy khách bỏ phản hồi có inv_rev cũ hơn số đang giữ.
alter table public.pik_wallet add column if not exists inv_rev bigint not null default 0;

-- Đơn mua thành công, theo khóa của máy khách: gửi lại cùng khóa trả đúng kết quả cũ, không trừ lần hai.
create table if not exists public.pik_shop_order(
  user_id    uuid not null references auth.users(id) on delete cascade,
  key        text not null,
  item_id    text not null,
  term       text not null check (term in ('week','month','buy')),
  cost       int  not null check (cost >= 0),
  discount   int  not null,
  result     jsonb not null,
  created_at timestamptz not null default now(),
  primary key (user_id, key)
);
create index if not exists pik_shop_order_user on public.pik_shop_order(user_id, created_at);

-- Nhật ký cấp quà và thưởng, theo khóa: cấp lại cùng khóa không làm gì.
create table if not exists public.pik_inventory_grant_log(
  user_id    uuid not null references auth.users(id) on delete cascade,
  key        text not null,
  item_id    text not null,
  source     text not null,
  result     jsonb not null,
  created_at timestamptz not null default now(),
  primary key (user_id, key)
);

-- Sổ cái nhận thêm 2 lý do của cửa hàng (danh sách giữ khớp với hai tệp ví Sao và mùa xếp hạng).
alter table public.pik_star_ledger drop constraint if exists pik_star_ledger_reason;
alter table public.pik_star_ledger add constraint pik_star_ledger_reason
  check (reason in ('open','drill','ai_win','tour_champ','daily','daily_streak','buy_item','buy_color','admin',
                    'ranked_win','ranked_loss','bot_win','bot_loss','shop_rent','shop_buy',
                    'quest','first_win','starter','pass'));   -- 4 lý do cuối: 20261217120000_nhiem_vu_pass.sql

-- ---------- hàm phụ ----------
create or replace function public.pik_ms(p timestamptz) returns bigint
language sql immutable as $$ select (extract(epoch from p) * 1000)::bigint $$;

create or replace function public.pik_vn_day(p timestamptz) returns date
language sql stable as $$ select (p at time zone 'Asia/Ho_Chi_Minh')::date $$;

-- Tạo ví nếu chưa có (như pik_wallet_open, không đọc hồ sơ v.82).
create or replace function public.pik_wallet_ensure(p_user uuid) returns void
language plpgsql volatile security definer set search_path = public as $$
begin
  insert into pik_wallet(user_id) values (p_user) on conflict (user_id) do nothing;
  if found then
    insert into pik_star_ledger(user_id, delta, reason, ref_id, balance_after, idem_key) values (p_user, 0, 'open', null, 0, 'open');
  end if;
end $$;

-- Ưu đãi của một ngày: {ids, pct}. Mặc định giống dailyIds(): món thứ ((ngày × 5 + i) × 7) mod 30, i = 0..4,
-- ngày = số ngày từ 1/1/1970 theo giờ Việt Nam.
create or replace function public.pik_shop_deals(p_day date) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(
    (select jsonb_build_object('ids', to_jsonb(item_ids), 'pct', discount_pct) from pik_shop_rotation where day = p_day),
    (select jsonb_build_object('ids', coalesce(jsonb_agg(c.item_id order by g.i), '[]'::jsonb), 'pct', 20)
       from generate_series(0, 4) g(i)
       join pik_shop_catalog c on c.ord = (((p_day - date '1970-01-01')::bigint * 5 + g.i) * 7)
                                          % (select greatest(count(*), 1) from pik_shop_catalog where ord is not null)))
$$;

-- Báo giá, cùng công thức với quote() của site/shop-catalog.mjs. Không khóa, không ghi.
-- Trả về {item, term, cost, discount, permanent, expiresAt, blocked, left, full, price}
-- hoặc {item, term, owned: true} khi món đã vĩnh viễn.
create or replace function public.pik_shop_quote_of(c pik_shop_catalog, inv pik_inventory, p_term text, p_at timestamptz)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare deals jsonb := pik_shop_deals(pik_vn_day(p_at)); paid int := coalesce(inv.rent_paid, 0);
  remaining numeric; renewal boolean; disc int; full_price int; balance int; cost int; owned boolean; until timestamptz;
  base int;
begin
  if p_term not in ('week','month','buy') then raise exception 'thời hạn không hợp lệ' using errcode = '22023'; end if;
  if (inv.user_id is not null and inv.expires_at is null) or paid >= c.price_buy then
    return jsonb_build_object('item', c.item_id, 'term', p_term, 'owned', true);
  end if;
  remaining := case when inv.expires_at is null then null else extract(epoch from inv.expires_at - p_at) / 86400 end;
  renewal := p_term <> 'buy' and remaining is not null and remaining >= -7 and remaining <= 3;
  disc := case when deals->'ids' ? c.item_id then (deals->>'pct')::int when renewal then 10 else 0 end;
  full_price := round(c.price_buy * (case when p_term = 'buy' then 100 - disc else 100 end) / 100.0);
  balance := greatest(0, full_price - paid);
  base := case p_term when 'week' then c.price_7d when 'month' then c.price_30d end;
  cost := case when p_term = 'buy' then balance else least(balance, round(base * (100 - disc) / 100.0)::int) end;
  owned := cost = balance;
  until := case when owned then null
                else greatest(p_at, coalesce(inv.expires_at, p_at)) + make_interval(days => case p_term when 'week' then 7 else 30 end) end;
  return jsonb_build_object('item', c.item_id, 'term', p_term, 'cost', cost, 'discount', disc, 'permanent', owned,
    'expiresAt', pik_ms(until), 'blocked', until is not null and until > p_at + interval '60 days',
    'left', balance - cost, 'full', full_price, 'price', case when p_term = 'buy' then c.price_buy else base end);
end $$;

-- Một dòng tủ đồ cho máy khách.
create or replace function public.pik_inventory_json(i pik_inventory, c pik_shop_catalog, p_at timestamptz) returns jsonb
language sql stable as $$
  select jsonb_build_object('id', i.item_id, 'source', i.source, 'permanent', i.expires_at is null,
    'expiresAt', pik_ms(i.expires_at), 'active', i.expires_at is null or i.expires_at > p_at,
    'rentPaid', i.rent_paid, 'buy', c.price_buy,
    'left', case when i.expires_at is null or c.item_id is null then 0 else greatest(0, c.price_buy - i.rent_paid) end,
    'acquiredAt', pik_ms(i.acquired_at), 'updatedAt', pik_ms(i.updated_at))
$$;

-- ---------- máy khách: trạng thái cửa hàng ----------
-- Gọi khi mở cửa hàng, khi đăng nhập, khi có mạng lại và khi quay lại tab. Chỉ đọc (trừ tạo ví lần đầu).
create or replace function public.pik_shop_state() returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare uid uuid := auth.uid(); at timestamptz := now(); w pik_wallet; day date := pik_vn_day(now());
  inv jsonb; legacy jsonb;
begin
  if uid is null then raise exception 'Chưa đăng nhập' using errcode = '28000'; end if;
  perform pik_wallet_ensure(uid);
  select * into w from pik_wallet where user_id = uid;
  select coalesce(jsonb_agg(pik_inventory_json(i, c, at) order by i.item_id), '[]'::jsonb) into inv
    from pik_inventory i left join pik_shop_catalog c using (item_id) where i.user_id = uid;
  select jsonb_build_object(
      'item',  coalesce(jsonb_agg(ref_id order by id) filter (where reason = 'buy_item'),  '[]'::jsonb),
      'color', coalesce(jsonb_agg(ref_id order by id) filter (where reason = 'buy_color'), '[]'::jsonb))
    into legacy from pik_star_ledger where user_id = uid and reason in ('buy_item','buy_color');
  return jsonb_build_object(
    'now', pik_ms(at), 'day', day,
    'deals', pik_shop_deals(day) || jsonb_build_object('endsAt', pik_ms((day + 1)::timestamp at time zone 'Asia/Ho_Chi_Minh')),
    'renew', jsonb_build_object('pct', 10, 'beforeDays', 3, 'afterDays', 7),
    'maxDays', 60,
    'catalog', (select jsonb_agg(jsonb_build_object('id', item_id, 'name', name, 'group', grp, 'tab', tab,
                  'week', price_7d, 'month', price_30d, 'buy', price_buy) order by ord nulls last, item_id)
                from pik_shop_catalog where active),
    'inventory', inv, 'legacy', legacy,
    'wallet', jsonb_build_object('stars', w.stars, 'rev', w.rev), 'inv_rev', w.inv_rev);
end $$;

-- Báo giá cho một món của người đang đăng nhập. Chỉ đọc.
create or replace function public.pik_shop_quote(p_item text, p_term text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); c pik_shop_catalog; inv pik_inventory;
begin
  if uid is null then raise exception 'Chưa đăng nhập' using errcode = '28000'; end if;
  select * into c from pik_shop_catalog where item_id = p_item and active;
  if not found then raise exception 'không có món này' using errcode = '22023'; end if;
  select * into inv from pik_inventory where user_id = uid and item_id = p_item;
  return pik_shop_quote_of(c, inv, p_term, now());
end $$;

-- ---------- máy khách: mua, thuê, gia hạn, mua đứt ----------
-- p_term: week | month | buy. p_key: chuỗi ngẫu nhiên mỗi lần bấm mua (8 đến 64 ký tự A-Z a-z 0-9 _ -);
-- gửi lại cùng khóa (mất mạng, bấm hai lần) trả đúng kết quả cũ với dup=true, không trừ lần hai.
-- p_max_cost: số Sao máy khách đang hiện; máy chủ tính ra nhiều hơn (qua 0 giờ, hết ưu đãi) thì không trừ, trả price_changed.
-- Thành công: {ok:true, item, term, cost, discount, permanent, expiresAt, rentPaid, left, wallet:{stars,rev}, inv_rev, entry}
-- Không mua: {ok:false, reason: short|owned|too_long|price_changed, quote, wallet, inv_rev}.
create or replace function public.pik_shop_buy(p_item text, p_term text, p_key text, p_max_cost int default null) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare uid uuid := auth.uid(); at timestamptz := now(); w pik_wallet; o pik_shop_order; c pik_shop_catalog;
  inv pik_inventory; q jsonb; cost int; perm boolean; r jsonb; res jsonb; fail text;
begin
  if uid is null then raise exception 'Chưa đăng nhập' using errcode = '28000'; end if;
  if p_term is null or p_term not in ('week','month','buy') then raise exception 'thời hạn không hợp lệ' using errcode = '22023'; end if;
  if p_key is null or p_key !~ '^[A-Za-z0-9_-]{8,64}$' then raise exception 'thiếu khóa đơn' using errcode = '22023'; end if;
  perform pik_wallet_ensure(uid);
  select * into w from pik_wallet where user_id = uid for update;          -- khóa 1: ví
  -- Giờ tính giá và hạn lấy sau khi có khóa, không lấy giờ bắt đầu giao dịch: lệnh bắt đầu trước nhưng chờ khóa
  -- thì tính sau lệnh vừa xong, nên hạn cộng dồn không vượt 60 ngày chỉ vì hai lệnh đến cùng lúc.
  at := clock_timestamp();

  select * into o from pik_shop_order where user_id = uid and key = p_key;
  if found then
    if o.item_id <> p_item or o.term <> p_term then raise exception 'khóa đơn đã dùng cho món khác' using errcode = '22023'; end if;
    -- entry là dòng tủ đồ hiện tại (không phải dòng lúc mua), vì đi kèm inv_rev hiện tại: máy khách áp nó mà không lùi về trạng thái cũ.
    select * into inv from pik_inventory where user_id = uid and item_id = o.item_id;
    select * into c from pik_shop_catalog where item_id = o.item_id;
    return o.result || jsonb_build_object('dup', true, 'wallet', jsonb_build_object('stars', w.stars, 'rev', w.rev), 'inv_rev', w.inv_rev,
      'entry', case when inv.user_id is null then null else pik_inventory_json(inv, c, at) end);
  end if;

  select * into c from pik_shop_catalog where item_id = p_item and active;
  if not found then raise exception 'không có món này' using errcode = '22023'; end if;
  select * into inv from pik_inventory where user_id = uid and item_id = p_item for update;   -- khóa 2: món

  q := pik_shop_quote_of(c, inv, p_term, at);
  if coalesce((q->>'owned')::boolean, false) then fail := 'owned';
  elsif (q->>'blocked')::boolean then fail := 'too_long';
  elsif p_max_cost is not null and (q->>'cost')::int > p_max_cost then fail := 'price_changed';
  elsif w.stars < (q->>'cost')::int then fail := 'short';
  end if;
  if fail is not null then
    return jsonb_build_object('ok', false, 'reason', fail, 'item', p_item, 'term', p_term, 'quote', q,
      'need', case when fail = 'short' then (q->>'cost')::int - w.stars end,
      'wallet', jsonb_build_object('stars', w.stars, 'rev', w.rev), 'inv_rev', w.inv_rev,
      'entry', case when inv.user_id is null then null else pik_inventory_json(inv, c, at) end);
  end if;

  cost := (q->>'cost')::int; perm := (q->>'permanent')::boolean;
  if cost > 0 then
    r := pik_star_apply(uid, -cost, case when p_term = 'buy' then 'shop_buy' else 'shop_rent' end,
                        p_item || ':' || p_term, 'shop:' || p_key);
    if coalesce((r->>'short')::boolean, false) or coalesce((r->>'dup')::boolean, false) then
      raise exception 'ví đổi giữa chừng' using errcode = '40001';
    end if;
  end if;

  insert into pik_inventory as i (user_id, item_id, source, acquired_at, expires_at, rent_paid, last_renewed_at, updated_at)
    values (uid, p_item, case when perm then 'buyout' else 'purchase' end, at,
            case when perm then null else to_timestamp((q->>'expiresAt')::numeric / 1000) end, cost, at, at)
  on conflict (user_id, item_id) do update set
    source = excluded.source, expires_at = excluded.expires_at, rent_paid = i.rent_paid + excluded.rent_paid,
    last_renewed_at = at, reminded_at = null, updated_at = at
  returning * into inv;
  update pik_wallet set inv_rev = inv_rev + 1 where user_id = uid returning * into w;

  res := jsonb_build_object('ok', true, 'item', p_item, 'term', p_term, 'cost', cost, 'discount', (q->>'discount')::int,
    'permanent', perm, 'expiresAt', pik_ms(inv.expires_at), 'rentPaid', inv.rent_paid,
    'left', case when perm then 0 else greatest(0, c.price_buy - inv.rent_paid) end,
    'entry', pik_inventory_json(inv, c, at));
  insert into pik_shop_order(user_id, key, item_id, term, cost, discount, result)
    values (uid, p_key, p_item, p_term, cost, (q->>'discount')::int, res);
  return res || jsonb_build_object('wallet', jsonb_build_object('stars', w.stars, 'rev', w.rev), 'inv_rev', w.inv_rev);
end $$;

-- ---------- máy chủ: cấp quà và phần thưởng (vĩnh viễn) ----------
-- Chỉ service_role (Edge Function, nhiệm vụ, Pass, quà tân thủ). p_item thuộc danh mục bán hoặc danh mục thưởng.
-- Món đang thuê (kể cả đã hết hạn) chuyển vĩnh viễn, giữ rent_paid, không hoàn Sao. Đã vĩnh viễn thì already=true.
-- p_key chống cấp trùng (ví dụ 'starter:3', 'pass:S1:12'); gọi lại cùng khóa trả kết quả cũ với dup=true.
create or replace function public.pik_inventory_grant(p_user uuid, p_item text, p_source text, p_key text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare w pik_wallet; inv pik_inventory; g pik_inventory_grant_log; res jsonb; was text; at timestamptz := now();
begin
  if p_user is null or p_key is null or length(p_key) not between 1 and 120 then raise exception 'thiếu thông tin' using errcode = '22023'; end if;
  if p_source not in ('reward','gift','starter','event','compensation','default') then
    raise exception 'nguồn không hợp lệ' using errcode = '22023';
  end if;
  if not exists (select 1 from pik_shop_catalog where item_id = p_item)
     and not exists (select 1 from pik_reward_catalog where item_id = p_item) then
    raise exception 'không có món này' using errcode = '22023';
  end if;
  perform pik_wallet_ensure(p_user);
  select * into w from pik_wallet where user_id = p_user for update;      -- khóa 1: ví (cùng thứ tự với pik_shop_buy)
  select * into g from pik_inventory_grant_log where user_id = p_user and key = p_key;
  if found then return g.result || jsonb_build_object('dup', true, 'inv_rev', w.inv_rev); end if;

  select * into inv from pik_inventory where user_id = p_user and item_id = p_item for update;
  if found and inv.expires_at is null then
    res := jsonb_build_object('granted', false, 'already', true, 'item', p_item, 'source', inv.source);
  else
    was := case when inv.user_id is null then null when inv.expires_at > at then 'rented' else 'expired' end;
    insert into pik_inventory as i (user_id, item_id, source, acquired_at, expires_at, updated_at)
      values (p_user, p_item, p_source, at, null, at)
    on conflict (user_id, item_id) do update set source = excluded.source, expires_at = null, updated_at = at;
    update pik_wallet set inv_rev = inv_rev + 1 where user_id = p_user returning * into w;
    res := jsonb_build_object('granted', true, 'already', false, 'item', p_item, 'source', p_source, 'was', was);
  end if;
  insert into pik_inventory_grant_log(user_id, key, item_id, source, result) values (p_user, p_key, p_item, p_source, res);
  return res || jsonb_build_object('inv_rev', w.inv_rev);
end $$;

-- Món còn hiệu lực (máy chủ trận và hàm mặc đồ sau này dùng). Hết hạn là hết hiệu lực ngay, không chờ tác vụ hẹn giờ.
create or replace function public.pik_inventory_active(p_user uuid, p_item text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from pik_inventory where user_id = p_user and item_id = p_item
                  and (expires_at is null or expires_at > now()))
$$;

-- ---------- quyền ----------
alter table public.pik_shop_catalog enable row level security;
alter table public.pik_reward_catalog enable row level security;
alter table public.pik_shop_rotation enable row level security;
alter table public.pik_inventory enable row level security;
alter table public.pik_shop_order enable row level security;
alter table public.pik_inventory_grant_log enable row level security;
revoke all on public.pik_shop_catalog, public.pik_reward_catalog, public.pik_shop_rotation, public.pik_inventory,
  public.pik_shop_order, public.pik_inventory_grant_log from public, anon, authenticated;
drop policy if exists pik_shop_catalog_sel on public.pik_shop_catalog;
create policy pik_shop_catalog_sel on public.pik_shop_catalog for select to anon, authenticated using (active);
drop policy if exists pik_reward_catalog_sel on public.pik_reward_catalog;
create policy pik_reward_catalog_sel on public.pik_reward_catalog for select to anon, authenticated using (true);
drop policy if exists pik_shop_rotation_sel on public.pik_shop_rotation;
create policy pik_shop_rotation_sel on public.pik_shop_rotation for select to anon, authenticated using (true);
drop policy if exists pik_inventory_sel on public.pik_inventory;
create policy pik_inventory_sel on public.pik_inventory for select to authenticated using (user_id = auth.uid());
grant select on public.pik_shop_catalog, public.pik_reward_catalog, public.pik_shop_rotation to anon, authenticated;
grant select on public.pik_inventory to authenticated;

revoke all on function public.pik_ms(timestamptz), public.pik_vn_day(timestamptz), public.pik_wallet_ensure(uuid),
  public.pik_shop_deals(date), public.pik_shop_quote_of(pik_shop_catalog, pik_inventory, text, timestamptz),
  public.pik_inventory_json(pik_inventory, pik_shop_catalog, timestamptz), public.pik_shop_state(),
  public.pik_shop_quote(text,text), public.pik_shop_buy(text,text,text,int),
  public.pik_inventory_grant(uuid,text,text,text), public.pik_inventory_active(uuid,text)
  from public, anon, authenticated;
grant execute on function public.pik_shop_deals(date), public.pik_ms(timestamptz), public.pik_vn_day(timestamptz) to anon, authenticated, service_role;
grant execute on function public.pik_shop_state(), public.pik_shop_quote(text,text), public.pik_shop_buy(text,text,text,int) to authenticated;
grant execute on function public.pik_inventory_grant(uuid,text,text,text), public.pik_inventory_active(uuid,text),
  public.pik_wallet_ensure(uuid) to service_role;

-- Quay lui (bỏ cửa hàng mới; ví, đồ v.82 và xếp hạng giữ nguyên):
--   drop function if exists public.pik_shop_buy(text,text,text,int), public.pik_shop_quote(text,text), public.pik_shop_state(),
--     public.pik_inventory_grant(uuid,text,text,text), public.pik_inventory_active(uuid,text),
--     public.pik_inventory_json(pik_inventory, pik_shop_catalog, timestamptz),
--     public.pik_shop_quote_of(pik_shop_catalog, pik_inventory, text, timestamptz), public.pik_shop_deals(date),
--     public.pik_wallet_ensure(uuid), public.pik_vn_day(timestamptz), public.pik_ms(timestamptz);
--   drop table if exists public.pik_inventory_grant_log, public.pik_shop_order, public.pik_inventory,
--     public.pik_shop_rotation, public.pik_reward_catalog, public.pik_shop_catalog;
--   alter table public.pik_wallet drop column if exists inv_rev;
-- Sao đã trả nằm trong sổ cái (shop_rent / shop_buy); muốn hoàn thì cộng lại bằng pik_star_apply theo sổ cái,
-- và giữ ràng buộc lý do của sổ cái như trên cho tới khi xóa các dòng đó.
