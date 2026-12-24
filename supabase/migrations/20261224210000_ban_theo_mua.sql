-- PIK! · Đồ theo mùa: bán theo mùa và món tặng cho người thắng đủ trận trong mùa (Trung duyệt 24/12/2026)
--
-- - Một dòng pik_event là một mùa. Món bán trong mùa là dòng pik_shop_catalog có season_id trỏ tới mùa đó, ord để trống
--   nên nằm ngoài vòng ưu đãi ngày. ends_at để trống là bán mãi: Giáng Sinh và Năm Mới giữ luôn trên Cửa hàng (Trung 24/12/2026).
--   Mùa có ngày đóng thì ngoài thời gian đó không báo giá, không thuê, không mua đứt.
-- - Hết mùa: ai đã sở hữu thì giữ, đang thuê thì dùng tới hết hạn, tiền thuê đã trả nằm nguyên ở rent_paid cho lần bán lại.
-- - Món tặng: thắng đủ target trận có Sao (đấu với máy, gặp bot, xếp hạng) trong mùa. Máy chủ tự đếm từ sổ cái Sao.
--   Nhận được tới 7 ngày sau khi mùa đóng. Một người nhận một lần, bấm lại hay gửi trùng không cấp thêm.
-- - Tên, giá, ngày giống hệt site/do-mua.mjs (kiểm bằng supabase/test/ban-theo-mua.test.mjs).
--
-- Chỉ thêm: không đổi ví, sổ cái, giá 50 món cũ hay đồ đã có. Bản game cũ bỏ qua khóa 'seasons' nên vẫn chạy như trước.
-- Chạy sau 20261224150000_gia_trang_bi.sql, cùng lúc phát hành bản game có đồ theo mùa. Chạy lại được. Quay lui: cuối tệp.

create table if not exists public.pik_event(
  id        text primary key check (id ~ '^[a-z0-9-]+$'),
  name      text not null,
  starts_at timestamptz not null,
  ends_at   timestamptz,                                    -- để trống: không đóng
  target    int  not null default 5 check (target > 0),      -- số trận thắng để nhận món tặng
  gift_item text not null references public.pik_reward_catalog(item_id),
  check (ends_at > starts_at)
);
create table if not exists public.pik_event_claim(
  user_id    uuid not null references auth.users(id) on delete cascade,
  event_id   text not null references public.pik_event(id),
  item_id    text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, event_id)
);

insert into public.pik_reward_catalog(item_id, name, grp, source_hint) values
  ('vo-tuan-loc', 'Vớ Tuần Lộc', 'Vớ', 'event'),
  ('vet-hoa-giay', 'Vệt Hoa Giấy', 'Vệt bóng', 'event')
on conflict (item_id) do update set name = excluded.name, grp = excluded.grp, source_hint = excluded.source_hint;

insert into public.pik_event(id, name, starts_at, ends_at, target, gift_item) values
  ('giang-sinh-2026', 'Giáng Sinh', '2026-12-24 00:00+07', null, 5, 'vo-tuan-loc'),
  ('nam-moi-2027', 'Năm Mới', '2026-12-24 00:00+07', null, 5, 'vet-hoa-giay')
on conflict (id) do update set name = excluded.name, starts_at = excluded.starts_at, ends_at = excluded.ends_at,
  target = excluded.target, gift_item = excluded.gift_item;

insert into public.pik_shop_catalog(item_id, name, grp, tab, ord, price_7d, price_30d, price_buy, season_id, is_limited) values
  ('bo-giang-sinh', 'Bộ Giáng Sinh', 'Trang phục', 0, null, 525, 1500, 4500, 'giang-sinh-2026', false),
  ('vot-keo-gay', 'Vợt Kẹo Gậy', 'Vợt', 0, null, 375, 1050, 3150, 'giang-sinh-2026', false),
  ('bo-nam-moi', 'Bộ Năm Mới', 'Trang phục', 0, null, 525, 1500, 4500, 'nam-moi-2027', false),
  ('vot-dem-nguoc', 'Vợt Đếm Ngược', 'Vợt', 0, null, 375, 1050, 3150, 'nam-moi-2027', false)
on conflict (item_id) do update set name = excluded.name, grp = excluded.grp, tab = excluded.tab, ord = excluded.ord,
  price_7d = excluded.price_7d, price_30d = excluded.price_30d, price_buy = excluded.price_buy,
  season_id = excluded.season_id, is_limited = excluded.is_limited, active = true;

-- Món có đang bán không. Món thường: active. Món theo mùa: thêm điều kiện mùa đang mở (gồm giờ mở, không gồm giờ đóng).
create or replace function public.pik_shop_on_sale(c pik_shop_catalog, p_at timestamptz) returns boolean
language sql stable security definer set search_path = public as $$
  select c.active and (c.season_id is null
    or exists (select 1 from pik_event e where e.id = c.season_id and p_at >= e.starts_at and p_at < coalesce(e.ends_at, 'infinity'))) $$;

-- Số trận thắng có Sao của một người trong mùa, lấy từ sổ cái nên máy khách không tự báo được.
create or replace function public.pik_event_wins(p_user uuid, e pik_event) returns int
language sql stable security definer set search_path = public as $$
  select count(*)::int from pik_star_ledger
   where user_id = p_user and reason in ('ai_win', 'bot_win', 'ranked_win') and created_at >= e.starts_at and created_at < coalesce(e.ends_at, 'infinity') $$;

-- Các mùa đang mở, và mùa đóng chưa quá 7 ngày để kịp nhận món tặng (open = false, không còn món bán).
create or replace function public.pik_event_state(p_user uuid, p_at timestamptz) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', e.id, 'name', e.name, 'startsAt', pik_ms(e.starts_at), 'endsAt', pik_ms(e.ends_at),
      'open', p_at < coalesce(e.ends_at, 'infinity'), 'target', e.target, 'progress', least(e.target, pik_event_wins(p_user, e)),
      'claimed', exists (select 1 from pik_event_claim c where c.user_id = p_user and c.event_id = e.id),
      'gift', jsonb_build_object('id', r.item_id, 'name', r.name, 'group', r.grp),
      'items', case when p_at < coalesce(e.ends_at, 'infinity') then (select coalesce(jsonb_agg(jsonb_build_object('id', c.item_id, 'name', c.name, 'group', c.grp,
          'tab', c.tab, 'week', c.price_7d, 'month', c.price_30d, 'buy', c.price_buy) order by c.price_buy desc, c.item_id), '[]'::jsonb)
        from pik_shop_catalog c where c.season_id = e.id and c.active) else '[]'::jsonb end) order by e.starts_at, e.id), '[]'::jsonb)
    from pik_event e join pik_reward_catalog r on r.item_id = e.gift_item
   where p_at >= e.starts_at and (e.ends_at is null or p_at < e.ends_at + interval '7 days') $$;

-- ---------- máy khách: trạng thái cửa hàng ----------
-- Như 20261224150000_gia_trang_bi.sql, thêm khóa 'seasons'. 'catalog' vẫn 30 món, 'gear' vẫn 20 món.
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
                from pik_shop_catalog where active and ord is not null),
    'gear', (select coalesce(jsonb_agg(jsonb_build_object('id', item_id, 'name', name, 'group', grp, 'tab', tab,
                  'week', price_7d, 'month', price_30d, 'buy', price_buy) order by item_id), '[]'::jsonb)
                from pik_shop_catalog where active and ord is null and season_id is null),
    'seasons', pik_event_state(uid, at),
    'inventory', inv, 'legacy', legacy,
    'wallet', jsonb_build_object('stars', w.stars, 'rev', w.rev), 'inv_rev', w.inv_rev);
end $$;

-- ---------- máy khách: báo giá và mua ----------
-- Như 20261217100000_cua_hang.sql, thêm điều kiện mùa đang mở (mua ngoài mùa: ok=false, reason=season).
create or replace function public.pik_shop_quote(p_item text, p_term text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); c pik_shop_catalog; inv pik_inventory;
begin
  if uid is null then raise exception 'Chưa đăng nhập' using errcode = '28000'; end if;
  select * into c from pik_shop_catalog where item_id = p_item and active;
  if not found then raise exception 'không có món này' using errcode = '22023'; end if;
  if not pik_shop_on_sale(c, now()) then raise exception 'Món này đã hết mùa bán.' using errcode = '22023'; end if;
  select * into inv from pik_inventory where user_id = uid and item_id = p_item;
  return pik_shop_quote_of(c, inv, p_term, now());
end $$;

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
  elsif not pik_shop_on_sale(c, at) then fail := 'season';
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

-- ---------- máy khách: nhận món tặng của mùa ----------
-- {ok:true, item, entry, wallet, inv_rev}, nhận rồi thì thêm dup=true.
-- {ok:false, reason: not_done (kèm progress, target) | closed}.
create or replace function public.pik_event_claim(p_event text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare uid uuid := auth.uid(); at timestamptz; e pik_event; w pik_wallet; inv pik_inventory; wins int; v_dup boolean := false;
begin
  if uid is null then raise exception 'Chưa đăng nhập' using errcode = '28000'; end if;
  select * into e from pik_event where id = p_event;
  if not found then raise exception 'không có mùa này' using errcode = '22023'; end if;
  perform pik_wallet_ensure(uid);
  select * into w from pik_wallet where user_id = uid for update;          -- khóa ví trước, cùng thứ tự với pik_shop_buy
  at := clock_timestamp();
  if exists (select 1 from pik_event_claim where user_id = uid and event_id = e.id) then v_dup := true;
  else
    if at < e.starts_at or at >= e.ends_at + interval '7 days' then
      return jsonb_build_object('ok', false, 'reason', 'closed', 'wallet', jsonb_build_object('stars', w.stars, 'rev', w.rev), 'inv_rev', w.inv_rev);
    end if;
    wins := pik_event_wins(uid, e);
    if wins < e.target then
      return jsonb_build_object('ok', false, 'reason', 'not_done', 'progress', wins, 'target', e.target,
        'wallet', jsonb_build_object('stars', w.stars, 'rev', w.rev), 'inv_rev', w.inv_rev);
    end if;
    insert into pik_event_claim(user_id, event_id, item_id) values (uid, e.id, e.gift_item);
    perform pik_inventory_grant(uid, e.gift_item, 'event', 'event:' || e.id);
    select * into w from pik_wallet where user_id = uid;
  end if;
  select * into inv from pik_inventory where user_id = uid and item_id = e.gift_item;
  return jsonb_build_object('ok', true, 'event', e.id, 'item', e.gift_item, 'entry', pik_inventory_json(inv, null::pik_shop_catalog, at),
    'wallet', jsonb_build_object('stars', w.stars, 'rev', w.rev), 'inv_rev', w.inv_rev) || case when v_dup then '{"dup":true}'::jsonb else '{}'::jsonb end;
end $$;

-- ---------- quyền ----------
alter table public.pik_event enable row level security;
alter table public.pik_event_claim enable row level security;
revoke all on public.pik_event, public.pik_event_claim from public, anon, authenticated;
drop policy if exists pik_event_sel on public.pik_event;
create policy pik_event_sel on public.pik_event for select to anon, authenticated using (true);
drop policy if exists pik_event_claim_sel on public.pik_event_claim;
create policy pik_event_claim_sel on public.pik_event_claim for select to authenticated using (user_id = auth.uid());
grant select on public.pik_event to anon, authenticated;
grant select on public.pik_event_claim to authenticated;
revoke all on function public.pik_shop_on_sale(pik_shop_catalog, timestamptz), public.pik_event_wins(uuid, pik_event),
  public.pik_event_state(uuid, timestamptz), public.pik_event_claim(text) from public, anon, authenticated;
grant execute on function public.pik_event_claim(text) to authenticated;

-- Quay lui (đồ đã mua, đã tặng giữ nguyên trong pik_inventory):
--   chạy lại pik_shop_quote, pik_shop_buy trong 20261217100000_cua_hang.sql và pik_shop_state trong 20261224150000_gia_trang_bi.sql;
--   update public.pik_shop_catalog set active = false where season_id is not null;
--   drop function if exists public.pik_event_claim(text), public.pik_event_state(uuid, timestamptz),
--     public.pik_event_wins(uuid, pik_event), public.pik_shop_on_sale(pik_shop_catalog, timestamptz);
--   Giữ hai bảng pik_event, pik_event_claim để không cấp trùng nếu mở lại.
