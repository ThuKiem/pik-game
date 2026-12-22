-- Cửa hàng mở rộng 22/12/2026: 69 món, 6 tab (Trang phục, Vợt, Giày, Phụ kiện, Hiệu ứng, Biểu cảm).
-- Giữ nguyên mã và giá của 30 món cũ; đổi nhóm, tab và một số tên theo hướng thời trang thanh lịch; thêm 39 món.
-- Số món không chia hết cho 7 để ưu đãi ngày (món thứ ((ngày × 5 + i) × 7) mod số món) không trùng trong một ngày.
-- Chạy sau 20261217100000_cua_hang.sql, chạy lại được. Danh mục khớp site/shop-catalog.mjs (kiểm bằng supabase/test/cua-hang.test.mjs).
-- Quay lui: xem cuối tệp.

alter table public.pik_shop_catalog drop constraint if exists pik_shop_catalog_tab_check;
alter table public.pik_shop_catalog add constraint pik_shop_catalog_tab_check check (tab between 0 and 5);

-- Đổi ord của 30 món cũ sang số âm trước, để không vướng ràng buộc unique khi đặt lại thứ tự.
update public.pik_shop_catalog set ord = -1 - ord where ord is not null and ord >= 0;

insert into public.pik_shop_catalog(item_id, name, grp, tab, ord, price_7d, price_30d, price_buy) values
  ('bo-san-co-co-dien', 'Bộ Sân cỏ cổ điển', 'Trang phục', 0, 0, 350, 1000, 3000),
  ('bo-neon-dem', 'Bộ Xanh đêm', 'Trang phục', 0, 1, 350, 1000, 3000),
  ('bo-pho-den-long', 'Bộ Rồng ngọc', 'Trang phục', 0, 2, 350, 1000, 3000),
  ('bo-cipu', 'Bộ Cipu', 'Trang phục', 0, 3, 350, 1000, 3000),
  ('bo-retro-80', 'Bộ Thủy thủ', 'Trang phục', 0, 4, 350, 1000, 3000),
  ('bo-mua-nhiet-doi', 'Bộ Xanh chanh', 'Trang phục', 0, 5, 350, 1000, 3000),
  ('vot-gach-bong', 'Vợt Gạch bông', 'Vợt', 1, 6, 250, 700, 2100),
  ('vot-den-long', 'Vợt Đỏ son', 'Vợt', 1, 7, 250, 700, 2100),
  ('vot-la-dua', 'Vợt Lá dừa', 'Vợt', 1, 8, 250, 700, 2100),
  ('vot-guong-bac', 'Vợt Bạc mờ', 'Vợt', 1, 9, 250, 700, 2100),
  ('vot-song-dien', 'Vợt Xanh khói', 'Vợt', 1, 10, 250, 700, 2100),
  ('vot-dai-ngan-ha', 'Vợt Cẩm thạch', 'Vợt', 1, 11, 250, 700, 2100),
  ('giay-trang-tinh', 'Giày Trắng tinh', 'Giày', 2, 12, 200, 600, 1800),
  ('giay-de-neon', 'Giày Xám đá', 'Giày', 2, 13, 200, 600, 1800),
  ('giay-gach-bong', 'Giày Gạch bông', 'Giày', 2, 14, 200, 600, 1800),
  ('giay-may-trang', 'Giày Xanh sương', 'Giày', 2, 15, 200, 600, 1800),
  ('mu-luoi-trai', 'Mũ lưỡi trai', 'Mũ và kính', 3, 16, 120, 350, 1050),
  ('kinh-the-thao', 'Kính thể thao', 'Mũ và kính', 3, 17, 120, 350, 1050),
  ('bang-do-soc', 'Băng đô sọc', 'Băng và quấn cán', 3, 18, 120, 350, 1050),
  ('mu-bucket', 'Mũ bucket', 'Mũ và kính', 3, 19, 120, 350, 1050),
  ('vet-sao-bang', 'Vệt Lụa trắng', 'Vệt bóng', 4, 20, 200, 600, 1800),
  ('vet-lua', 'Vệt Mực tàu', 'Vệt bóng', 4, 21, 200, 600, 1800),
  ('vet-phao-hoa', 'Vệt Bụi ánh', 'Vệt bóng', 4, 22, 200, 600, 1800),
  ('pock', 'Pock!', 'Vệt bóng', 4, 23, 200, 600, 1800),
  ('an-mung-xoay-vot', 'Ăn mừng Xoay vợt', 'Động tác', 5, 24, 150, 450, 1350),
  ('an-mung-nhay-cang', 'Ăn mừng Nhảy cẫng', 'Động tác', 5, 25, 150, 450, 1350),
  ('giao-bong-tung-cao', 'Giao bóng Tung cao', 'Động tác', 5, 26, 150, 450, 1350),
  ('intro-buoc-ra-san', 'Intro Bước ra sân', 'Động tác', 5, 27, 150, 450, 1350),
  ('sticker-bieu-cam-6-nhan-vat', 'Sticker Biểu cảm 6 nhân vật', 'Sticker', 5, 28, 80, 250, 750),
  ('sticker-cau-cua-mieng-san-pickleball', 'Sticker Câu cửa miệng sân pickleball', 'Sticker', 5, 29, 80, 250, 750),
  ('bo-bo-vang', 'Bộ Bơ vàng', 'Trang phục', 0, 30, 250, 700, 2100),
  ('bo-tim-oai-huong', 'Bộ Oải hương', 'Trang phục', 0, 31, 250, 700, 2100),
  ('bo-bac-ha', 'Bộ Bạc hà', 'Trang phục', 0, 32, 250, 700, 2100),
  ('bo-do-ruou', 'Bộ Đỏ rượu', 'Trang phục', 0, 33, 350, 1000, 3000),
  ('bo-ao-khoac-varsity', 'Bộ Áo khoác varsity', 'Trang phục', 0, 34, 350, 1000, 3000),
  ('bo-trang-nga', 'Bộ Trắng ngà', 'Trang phục', 0, 35, 550, 1600, 4800),
  ('vot-kem-cam', 'Vợt Kem cam', 'Vợt', 1, 36, 150, 400, 1200),
  ('vot-hong-phan', 'Vợt Hồng phấn', 'Vợt', 1, 37, 150, 400, 1200),
  ('vot-carbon-tho', 'Vợt Carbon thô', 'Vợt', 1, 38, 250, 700, 2100),
  ('vot-kevlar-da-lop', 'Vợt Kevlar đa lớp', 'Vợt', 1, 39, 400, 1100, 3300),
  ('vot-terrazzo', 'Vợt Terrazzo', 'Vợt', 1, 40, 400, 1100, 3300),
  ('vot-su-trang', 'Vợt Sứ trắng', 'Vợt', 1, 41, 650, 1800, 5400),
  ('giay-xo-thom', 'Giày Xô thơm', 'Giày', 2, 42, 120, 350, 1050),
  ('giay-hong-dat', 'Giày Hồng đất', 'Giày', 2, 43, 200, 600, 1800),
  ('giay-than-chi', 'Giày Than chì', 'Giày', 2, 44, 320, 900, 2700),
  ('giay-da-nga', 'Giày Da ngà', 'Giày', 2, 45, 520, 1500, 4500),
  ('visor-trang-san', 'Visor Trắng sân', 'Mũ và kính', 3, 46, 120, 350, 1050),
  ('visor-bo-vang', 'Visor Bơ vàng', 'Mũ và kính', 3, 47, 120, 350, 1050),
  ('kinh-gong-manh', 'Kính Gọng mảnh', 'Mũ và kính', 3, 48, 180, 500, 1500),
  ('bang-tay-doi', 'Băng tay đôi', 'Băng và quấn cán', 3, 49, 90, 250, 750),
  ('quan-can-kem', 'Quấn cán Kem', 'Băng và quấn cán', 3, 50, 90, 250, 750),
  ('quan-can-da-lon', 'Quấn cán Da lộn', 'Băng và quấn cán', 3, 51, 180, 500, 1500),
  ('tui-deo-cheo', 'Túi Đeo chéo', 'Túi', 3, 52, 180, 500, 1500),
  ('balo-vot', 'Ba lô Vợt', 'Túi', 3, 53, 180, 500, 1500),
  ('tui-giai-dau', 'Túi Giải đấu', 'Túi', 3, 54, 320, 900, 2700),
  ('bong-chanh', 'Bóng Chanh', 'Bóng', 4, 55, 100, 300, 900),
  ('bong-hong-phan', 'Bóng Hồng phấn', 'Bóng', 4, 56, 100, 300, 900),
  ('bong-kem-sua', 'Bóng Kem sữa', 'Bóng', 4, 57, 200, 600, 1800),
  ('bong-xanh-reu', 'Bóng Xanh rêu', 'Bóng', 4, 58, 200, 600, 1800),
  ('bong-ngoc-trai', 'Bóng Ngọc trai', 'Bóng', 4, 59, 350, 1000, 3000),
  ('vet-phan-mau', 'Vệt Phấn màu', 'Vệt bóng', 4, 60, 200, 600, 1800),
  ('vet-suong-mo', 'Vệt Sương mờ', 'Vệt bóng', 4, 61, 200, 600, 1800),
  ('vet-duong-ke', 'Vệt Đường kẻ', 'Vệt bóng', 4, 62, 350, 1000, 3000),
  ('vet-hoa-dao', 'Vệt Hoa đào', 'Vệt bóng', 4, 63, 350, 1000, 3000),
  ('vet-ngoc-trai', 'Vệt Ngọc trai', 'Vệt bóng', 4, 64, 550, 1600, 4800),
  ('an-mung-cui-chao', 'Ăn mừng Cúi chào', 'Động tác', 5, 65, 100, 300, 900),
  ('an-mung-nang-vot', 'Ăn mừng Nâng vợt', 'Động tác', 5, 66, 320, 900, 2700),
  ('sticker-meo-pickle', 'Sticker Mèo Pickle', 'Sticker', 5, 67, 80, 250, 750),
  ('sticker-tet', 'Sticker Tết', 'Sticker', 5, 68, 150, 450, 1350)
on conflict (item_id) do update set name = excluded.name, grp = excluded.grp, tab = excluded.tab, ord = excluded.ord,
  price_7d = excluded.price_7d, price_30d = excluded.price_30d, price_buy = excluded.price_buy;

-- Quay lui (về 30 món, 2 tab):
--   delete from public.pik_shop_catalog where ord >= 30 and not exists (select 1 from public.pik_inventory i where i.item_id = pik_shop_catalog.item_id);
--   update public.pik_shop_catalog set active = false where ord >= 30;
--   rồi chạy lại phần insert của 20261217100000_cua_hang.sql và đặt lại ràng buộc check (tab in (0, 1)).
