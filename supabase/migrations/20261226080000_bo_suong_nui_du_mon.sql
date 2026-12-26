-- PIK! · Bộ Sương Núi đủ tám món và Mũ Cánh Mai (kế hoạch mũ và bộ đồ, Trung duyệt 26/12/2026)
--
-- Chỉ thêm sáu dòng bán theo mùa. Không tạo hay đổi hàm nào, không đụng ví, đồ đã có, món đang bán.
-- Mùa Đông mở 11/1/2027, Tết mở 23/1/2027: hai mùa đã có sẵn, món chỉ hiện khi mùa mở.
-- Tên, giá giống hệt site/do-mua.mjs (kiểm bằng supabase/test/ban-theo-mua.test.mjs).
-- Chạy sau 20261225090000_dong_va_tet.sql. Chạy lại được.

insert into public.pik_shop_catalog(item_id, name, grp, tab, ord, price_7d, price_30d, price_buy, season_id, is_limited) values
  ('mu-suong-nui', 'Băng đầu Sương Núi', 'Mũ', 0, null, 180, 525, 1575, 'mua-dong-2027', false),
  ('giay-suong-nui', 'Giày Sương Núi', 'Giày', 0, null, 300, 900, 2700, 'mua-dong-2027', false),
  ('bang-suong-nui', 'Băng tay Sương Núi', 'Băng tay', 0, null, 150, 450, 1350, 'mua-dong-2027', false),
  ('vo-suong-nui', 'Vớ Sương Núi', 'Vớ', 0, null, 150, 450, 1350, 'mua-dong-2027', false),
  ('kinh-suong-nui', 'Kính Sương Núi', 'Kính', 0, null, 150, 450, 1350, 'mua-dong-2027', false),
  ('mu-canh-mai', 'Mũ Cánh Mai', 'Mũ', 0, null, 180, 525, 1575, 'tet-2027', false)
on conflict (item_id) do update set name = excluded.name, grp = excluded.grp, tab = excluded.tab, ord = excluded.ord,
  price_7d = excluded.price_7d, price_30d = excluded.price_30d, price_buy = excluded.price_buy,
  season_id = excluded.season_id, is_limited = excluded.is_limited, active = true;

-- Quay lui (đồ đã mua giữ nguyên trong pik_inventory):
--   update public.pik_shop_catalog set active = false where item_id in ('mu-suong-nui', 'giay-suong-nui', 'bang-suong-nui', 'vo-suong-nui', 'kinh-suong-nui', 'mu-canh-mai');
