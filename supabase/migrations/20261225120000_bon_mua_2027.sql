-- PIK! · Đồ theo mùa đợt 5: Xuân, Hè, Trung Thu, Halloween 2027 (kế hoạch vật phẩm đặc biệt và trang phục sự kiện, Trung duyệt 24/12/2026)
--
-- Chỉ thêm dòng: bốn mùa, tám món bán, bốn món tặng. Không tạo hay đổi hàm nào, không đụng ví, đồ đã có, món đang bán.
-- Mở bán (giờ Việt Nam): Xuân 1/3, Hè 1/6, Trung Thu 1/9, Halloween 15/10/2027. ends_at để trống: bán luôn như các mùa trước.
-- Tên, giá, ngày giống hệt site/do-mua.mjs (kiểm bằng supabase/test/ban-theo-mua.test.mjs).
-- Chạy sau 20261224210000_ban_theo_mua.sql. Chạy lại được.

insert into public.pik_reward_catalog(item_id, name, grp, source_hint) values
  ('vo-hoa-cuc', 'Vớ Hoa Cúc', 'Vớ', 'event'),
  ('bong-dua-hau', 'Bóng Dưa Hấu', 'Bóng', 'event'),
  ('bang-tho-ngoc', 'Băng tay Thỏ Ngọc', 'Băng tay', 'event'),
  ('vo-phu-thuy', 'Vớ Phù Thủy', 'Vớ', 'event')
on conflict (item_id) do update set name = excluded.name, grp = excluded.grp, source_hint = excluded.source_hint;

insert into public.pik_event(id, name, starts_at, ends_at, target, gift_item) values
  ('mua-xuan-2027', 'Mùa Xuân', '2027-03-01 00:00+07', null, 5, 'vo-hoa-cuc'),
  ('mua-he-2027', 'Mùa Hè', '2027-06-01 00:00+07', null, 5, 'bong-dua-hau'),
  ('trung-thu-2027', 'Trung Thu', '2027-09-01 00:00+07', null, 5, 'bang-tho-ngoc'),
  ('halloween-2027', 'Halloween', '2027-10-15 00:00+07', null, 5, 'vo-phu-thuy')
on conflict (id) do update set name = excluded.name, starts_at = excluded.starts_at, ends_at = excluded.ends_at,
  target = excluded.target, gift_item = excluded.gift_item;

insert into public.pik_shop_catalog(item_id, name, grp, tab, ord, price_7d, price_30d, price_buy, season_id, is_limited) values
  ('bo-mua-xuan', 'Bộ Cúc Dại', 'Trang phục', 0, null, 525, 1500, 4500, 'mua-xuan-2027', false),
  ('vot-canh-buom', 'Vợt Cánh Bướm', 'Vợt', 0, null, 375, 1050, 3150, 'mua-xuan-2027', false),
  ('bo-mua-he', 'Bộ Nắng Biển', 'Trang phục', 0, null, 525, 1500, 4500, 'mua-he-2027', false),
  ('vot-dua-hau', 'Vợt Dưa Hấu', 'Vợt', 0, null, 375, 1050, 3150, 'mua-he-2027', false),
  ('bo-trung-thu', 'Bộ Trăng Rằm', 'Trang phục', 0, null, 525, 1500, 4500, 'trung-thu-2027', false),
  ('vot-den-ong-sao', 'Vợt Đèn Ông Sao', 'Vợt', 0, null, 375, 1050, 3150, 'trung-thu-2027', false),
  ('bo-halloween', 'Bộ Đồng Bí', 'Trang phục', 0, null, 525, 1500, 4500, 'halloween-2027', false),
  ('vot-bi-ngo', 'Vợt Bí Ngô', 'Vợt', 0, null, 375, 1050, 3150, 'halloween-2027', false)
on conflict (item_id) do update set name = excluded.name, grp = excluded.grp, tab = excluded.tab, ord = excluded.ord,
  price_7d = excluded.price_7d, price_30d = excluded.price_30d, price_buy = excluded.price_buy,
  season_id = excluded.season_id, is_limited = excluded.is_limited, active = true;

-- Quay lui (đồ đã mua, đã tặng giữ nguyên trong pik_inventory):
--   update public.pik_shop_catalog set active = false where season_id in ('mua-xuan-2027', 'mua-he-2027', 'trung-thu-2027', 'halloween-2027');
--   update public.pik_event set ends_at = greatest(now(), starts_at + interval '1 second') where id in ('mua-xuan-2027', 'mua-he-2027', 'trung-thu-2027', 'halloween-2027');
