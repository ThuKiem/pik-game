-- PIK! · Đồ theo mùa đợt 3: Mùa Đông và Tết (kế hoạch vật phẩm đặc biệt và trang phục sự kiện, Trung duyệt 24/12/2026)
--
-- Chỉ thêm dòng: hai mùa, bốn món bán, hai món tặng. Không tạo hay đổi hàm nào, không đụng ví, đồ đã có, món đang bán.
-- Mùa Đông mở 11/1/2027, Tết mở 23/1/2027 (giờ Việt Nam). ends_at để trống: bán luôn như Giáng Sinh và Năm Mới.
-- Tên, giá, ngày giống hệt site/do-mua.mjs (kiểm bằng supabase/test/ban-theo-mua.test.mjs).
-- Chạy sau 20261224210000_ban_theo_mua.sql. Chạy lại được.

insert into public.pik_reward_catalog(item_id, name, grp, source_hint) values
  ('vet-bang-tuyet', 'Vệt Băng Tuyết', 'Vệt bóng', 'event'),
  ('vet-hoa-dao', 'Vệt Hoa Đào', 'Vệt bóng', 'event')
on conflict (item_id) do update set name = excluded.name, grp = excluded.grp, source_hint = excluded.source_hint;

insert into public.pik_event(id, name, starts_at, ends_at, target, gift_item) values
  ('mua-dong-2027', 'Mùa Đông', '2027-01-11 00:00+07', null, 5, 'vet-bang-tuyet'),
  ('tet-2027', 'Tết', '2027-01-23 00:00+07', null, 5, 'vet-hoa-dao')
on conflict (id) do update set name = excluded.name, starts_at = excluded.starts_at, ends_at = excluded.ends_at,
  target = excluded.target, gift_item = excluded.gift_item;

insert into public.pik_shop_catalog(item_id, name, grp, tab, ord, price_7d, price_30d, price_buy, season_id, is_limited) values
  ('bo-mua-dong', 'Bộ Cực Quang', 'Trang phục', 0, null, 525, 1500, 4500, 'mua-dong-2027', false),
  ('vot-pha-le-bang', 'Vợt Pha Lê Băng', 'Vợt', 0, null, 375, 1050, 3150, 'mua-dong-2027', false),
  ('bo-tet', 'Bộ Múa Lân', 'Trang phục', 0, null, 525, 1500, 4500, 'tet-2027', false),
  ('vot-li-xi', 'Vợt Lì Xì', 'Vợt', 0, null, 375, 1050, 3150, 'tet-2027', false)
on conflict (item_id) do update set name = excluded.name, grp = excluded.grp, tab = excluded.tab, ord = excluded.ord,
  price_7d = excluded.price_7d, price_30d = excluded.price_30d, price_buy = excluded.price_buy,
  season_id = excluded.season_id, is_limited = excluded.is_limited, active = true;

-- Quay lui (đồ đã mua, đã tặng giữ nguyên trong pik_inventory):
--   update public.pik_shop_catalog set active = false where season_id in ('mua-dong-2027', 'tet-2027');
--   update public.pik_event set ends_at = greatest(now(), starts_at + interval '1 second') where id in ('mua-dong-2027', 'tet-2027');
