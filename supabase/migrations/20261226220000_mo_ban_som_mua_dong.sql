-- PIK! · Mở bán sớm mùa Đông (Trung quyết định 26/12/2026)
--
-- Chỉ đổi ngày mở mùa Đông từ 11/1/2027 thành 26/12/2026 (giờ Việt Nam): bảy món Sương Núi lên Cửa hàng, quà Vệt Băng Tuyết cho người thắng 5 trận tính từ ngày này.
-- Không đổi giá, món bán, ví, đồ đã có, hàm nào. Các mùa khác giữ nguyên lịch.
-- Tên, ngày giống hệt site/do-mua.mjs (kiểm bằng supabase/test/ban-theo-mua.test.mjs).
-- Chạy sau 20261226080000_bo_suong_nui_du_mon.sql. Chạy lại được.

insert into public.pik_event(id, name, starts_at, ends_at, target, gift_item) values
  ('mua-dong-2027', 'Mùa Đông', '2026-12-26 00:00+07', null, 5, 'vet-bang-tuyet')
on conflict (id) do update set name = excluded.name, starts_at = excluded.starts_at, ends_at = excluded.ends_at,
  target = excluded.target, gift_item = excluded.gift_item;

-- Quay lui (đồ đã mua, đã tặng giữ nguyên trong pik_inventory):
--   update public.pik_event set starts_at = '2027-01-11 00:00+07' where id = 'mua-dong-2027';
