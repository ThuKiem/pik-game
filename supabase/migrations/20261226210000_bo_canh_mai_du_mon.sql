-- PIK! · Bộ Cánh Mai đủ tám món (Trung duyệt mẫu 26/12/2026)
--
-- Thêm bốn dòng bán theo mùa Tết và đổi tên Vợt Lì Xì thành Vợt Cánh Mai (mã vot-li-xi và giá giữ nguyên, ai đã có vợt vẫn còn).
-- Không tạo hay đổi hàm nào, không đụng ví, đồ đã có, giá món đang bán. Mùa Tết mở 23/1/2027, món chỉ hiện khi mùa mở.
-- Tên, giá giống hệt site/do-mua.mjs (kiểm bằng supabase/test/ban-theo-mua.test.mjs).
-- Chạy sau 20261226080000_bo_suong_nui_du_mon.sql. Chạy lại được.

insert into public.pik_shop_catalog(item_id, name, grp, tab, ord, price_7d, price_30d, price_buy, season_id, is_limited) values
  ('vot-li-xi', 'Vợt Cánh Mai', 'Vợt', 0, null, 375, 1050, 3150, 'tet-2027', false),
  ('giay-canh-mai', 'Giày Cánh Mai', 'Giày', 0, null, 300, 900, 2700, 'tet-2027', false),
  ('bang-canh-mai', 'Băng tay Cánh Mai', 'Băng tay', 0, null, 150, 450, 1350, 'tet-2027', false),
  ('vo-canh-mai', 'Vớ Cánh Mai', 'Vớ', 0, null, 150, 450, 1350, 'tet-2027', false),
  ('kinh-canh-mai', 'Kính Cánh Mai', 'Kính', 0, null, 150, 450, 1350, 'tet-2027', false)
on conflict (item_id) do update set name = excluded.name, grp = excluded.grp, tab = excluded.tab, ord = excluded.ord,
  price_7d = excluded.price_7d, price_30d = excluded.price_30d, price_buy = excluded.price_buy,
  season_id = excluded.season_id, is_limited = excluded.is_limited, active = true;

-- Quay lui (đồ đã mua giữ nguyên trong pik_inventory):
--   update public.pik_shop_catalog set active = false where item_id in ('giay-canh-mai', 'bang-canh-mai', 'vo-canh-mai', 'kinh-canh-mai');
--   update public.pik_shop_catalog set name = 'Vợt Lì Xì' where item_id = 'vot-li-xi';
