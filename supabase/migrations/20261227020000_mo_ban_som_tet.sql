-- PIK! · Mở bán sớm mùa Tết (Trung quyết định 27/12/2026)
--
-- Chỉ đổi ngày mở mùa Tết từ 23/1/2027 thành 27/12/2026 (giờ Việt Nam): bảy món Cánh Mai lên Cửa hàng, quà Vệt Hoa Đào cho người thắng 5 trận tính từ ngày này.
-- Không đổi giá, món bán, ví, đồ đã có, hàm nào. Các mùa khác giữ nguyên lịch.
-- Tên, ngày giống hệt site/do-mua.mjs (kiểm bằng supabase/test/ban-theo-mua.test.mjs).
-- Chạy sau 20261226210000_bo_canh_mai_du_mon.sql. Chạy lại được.

insert into public.pik_event(id, name, starts_at, ends_at, target, gift_item) values
  ('tet-2027', 'Tết', '2026-12-27 00:00+07', null, 5, 'vet-hoa-dao')
on conflict (id) do update set name = excluded.name, starts_at = excluded.starts_at, ends_at = excluded.ends_at,
  target = excluded.target, gift_item = excluded.gift_item;

-- Quay lui (đồ đã mua, đã tặng giữ nguyên trong pik_inventory):
--   update public.pik_event set starts_at = '2027-01-23 00:00+07' where id = 'tet-2027';
