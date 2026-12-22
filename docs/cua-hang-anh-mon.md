# Ảnh món Cửa hàng: khuôn cho người vẽ

Mỗi tab một tờ `site/shop/mon-<tab>.webp`: rộng 1024 px, 4 cột ô 256 x 256 px, cao 256 x số hàng. Nền trong suốt, món nằm giữa ô, chừa lề khoảng 10%. Thứ tự ô theo bảng dưới (trái sang phải, trên xuống dưới), khớp `site/shop-catalog.mjs`. Kiểm bằng `node --test src/shop.test.mjs`.

Hướng vẽ (Trung 22/12/2026): kiểu 3D dễ thương giống tờ trang phục mon-0 (áo quần không kèm giày, giày là món riêng, không người), màu sáng tươi, thanh lịch, mang tính thời trang, tham khảo đồ pickleball và tennis cao cấp ngoài đời; hợp nam nữ và cả 8 nhân vật; không chữ, không logo hãng thật. Đã vẽ bằng Gemini theo mẫu Trung: mon-0 (12 bộ, không kèm giày) và mon-2 (8 đôi giày). Các tờ mon-1, mon-3, mon-4, mon-5 còn cần vẽ lại.

## mon-0.webp: Trang phục (12 món, 3 hàng)

| Ô | Mã | Tên | Bậc | Mô tả |
|---|---|---|---|---|
| 1 | bo-san-co-co-dien | Bộ Sân cỏ cổ điển | Cao cấp | Áo gile len vặn thừng màu kem viền xanh rêu, quần short xanh rêu. |
| 2 | bo-neon-dem | Bộ Xanh đêm | Cao cấp | Áo cổ đứng khóa chéo xanh navy, viền xanh nhạt, quần short cùng màu. |
| 3 | bo-pho-den-long | Bộ Rồng ngọc | Cao cấp | Sơ mi cổ mở xanh ngọc thêu rồng vàng, quần short màu kem. |
| 4 | bo-cipu | Bộ Cipu | Cao cấp | Áo khoác khóa kéo trắng phối tay xanh coban, chân váy xếp ly xanh. |
| 5 | bo-retro-80 | Bộ Thủy thủ | Cao cấp | Áo cổ thủy thủ màu san hô thắt nơ kem, quần short cùng màu. |
| 6 | bo-mua-nhiet-doi | Bộ Xanh chanh | Cao cấp | Áo thun xanh coban phối chéo xanh chanh, quần short xanh, mũ lưỡi trai bạc hà. |
| 7 | bo-bo-vang | Bộ Bơ vàng | Tuyển chọn | Đầm polo vàng bơ xếp ly, kèm mũ nửa đầu trắng. |
| 8 | bo-tim-oai-huong | Bộ Oải hương | Tuyển chọn | Polo tím oải hương, chân váy tầng trắng, băng đô tím. |
| 9 | bo-bac-ha | Bộ Bạc hà | Tuyển chọn | Polo phối chéo bạc hà và kem, quần short kem, mũ lưỡi trai bạc hà. |
| 10 | bo-do-ruou | Bộ Đỏ rượu | Cao cấp | Polo đỏ rượu viền kem, chân váy xếp ly hồng phấn. |
| 11 | bo-ao-khoac-varsity | Bộ Áo khoác varsity | Cao cấp | Áo khoác varsity cam tay kem, quần short navy viền trắng. |
| 12 | bo-trang-nga | Bộ Trắng ngà | Giới hạn | Trắng ngà may đo, viền be champagne, đường cắt gọn. |

## mon-1.webp: Vợt (12 món, 3 hàng)

| Ô | Mã | Tên | Bậc | Mô tả |
|---|---|---|---|---|
| 1 | vot-gach-bong | Vợt Gạch bông | Tuyển chọn | Hoa văn gạch bông xanh sương trên nền kem. |
| 2 | vot-den-long | Vợt Đỏ son | Tuyển chọn | Sơn mờ đỏ son, một sọc kem mảnh. |
| 3 | vot-la-dua | Vợt Lá dừa | Tuyển chọn | Bóng lá dừa in chìm trên nền xanh rêu. |
| 4 | vot-guong-bac | Vợt Bạc mờ | Tuyển chọn | Bạc phun cát mờ, viền xám than. |
| 5 | vot-song-dien | Vợt Xanh khói | Tuyển chọn | Chuyển màu xanh khói sang xám sương. |
| 6 | vot-dai-ngan-ha | Vợt Cẩm thạch | Tuyển chọn | Vân đá cẩm thạch trắng xám nhẹ. |
| 7 | vot-kem-cam | Vợt Kem cam | Cơ bản | Cam đất và kem cắt chéo, gọn gàng. |
| 8 | vot-hong-phan | Vợt Hồng phấn | Cơ bản | Hồng phấn với một sọc trắng chéo. |
| 9 | vot-carbon-tho | Vợt Carbon thô | Tuyển chọn | Carbon dệt nhám đen, chỉ xám mảnh, kiểu vợt thi đấu. |
| 10 | vot-kevlar-da-lop | Vợt Kevlar đa lớp | Cao cấp | Lớp carbon và kevlar màu cát đan lộ rõ, tông trung tính. |
| 11 | vot-terrazzo | Vợt Terrazzo | Cao cấp | Đá mài terrazzo nền kem, hạt màu đất nung và xanh rêu. |
| 12 | vot-su-trang | Vợt Sứ trắng | Giới hạn | Trắng sứ bóng nhẹ, viền champagne, cán da màu be. |

## mon-2.webp: Giày (8 món, 2 hàng)

| Ô | Mã | Tên | Bậc | Mô tả |
|---|---|---|---|---|
| 1 | giay-trang-tinh | Giày Trắng tinh | Tuyển chọn | Giày sân da trơn trắng toàn bộ, đế trắng. |
| 2 | giay-de-neon | Giày Xanh rêu | Tuyển chọn | Thân kem phối xanh rêu, đế trắng. |
| 3 | giay-gach-bong | Giày Xanh navy | Tuyển chọn | Thân trắng phối xanh navy, đế trắng. |
| 4 | giay-may-trang | Giày Xanh coban | Tuyển chọn | Thân trắng phối xanh coban, đế trắng. |
| 5 | giay-bac-ha | Giày Bạc hà | Cơ bản | Thân kem phối xanh bạc hà, đế trắng. |
| 6 | giay-san-ho | Giày San hô | Tuyển chọn | Thân trắng phối hồng san hô, đế trắng. |
| 7 | giay-navy-cam | Giày Navy cam | Cao cấp | Thân xanh navy phối cam, đế trắng. |
| 8 | giay-da-nga | Giày Da ngà | Giới hạn | Da trơn màu ngà, chi tiết be champagne, đế cao su màu mật ong. |

## mon-3.webp: Phụ kiện (13 món, 4 hàng)

| Ô | Mã | Tên | Bậc | Mô tả |
|---|---|---|---|---|
| 1 | mu-luoi-trai | Mũ lưỡi trai | Cơ bản | Vải cotton xanh navy, khóa đồng mờ phía sau. |
| 2 | kinh-the-thao | Kính thể thao | Cơ bản | Gọng xám khói, tròng nâu trà. |
| 3 | bang-do-soc | Băng đô sọc | Cơ bản | Vải bông kẻ sọc kem và navy. |
| 4 | mu-bucket | Mũ bucket | Cơ bản | Mũ tai bèo vải canvas màu cát. |
| 5 | visor-trang-san | Visor Trắng sân | Cơ bản | Mũ nửa đầu trắng, vành trong xanh rêu. |
| 6 | visor-bo-vang | Visor Bơ vàng | Cơ bản | Mũ nửa đầu vàng bơ viền trắng. |
| 7 | kinh-gong-manh | Kính Gọng mảnh | Tuyển chọn | Gọng kim loại mảnh màu champagne, tròng xám khói. |
| 8 | bang-tay-doi | Băng tay đôi | Cơ bản | Một đôi băng tay vải bông màu kem và xanh rêu. |
| 9 | quan-can-kem | Quấn cán Kem | Cơ bản | Cuộn quấn cán màu kem có lỗ thoáng. |
| 10 | quan-can-da-lon | Quấn cán Da lộn | Tuyển chọn | Quấn cán da lộn màu nâu mocha. |
| 11 | tui-deo-cheo | Túi Đeo chéo | Tuyển chọn | Canvas màu cát, quai da nâu, có ngăn vợt. |
| 12 | balo-vot | Ba lô Vợt | Tuyển chọn | Vải dù xanh navy, khóa đồng mờ, ngăn vợt bên hông. |
| 13 | tui-giai-dau | Túi Giải đấu | Cao cấp | Túi trống da thuộc màu cognac, chứa nhiều vợt. |

## mon-4.webp: Hiệu ứng (14 món, 4 hàng)

| Ô | Mã | Tên | Bậc | Mô tả |
|---|---|---|---|---|
| 1 | vet-sao-bang | Vệt Lụa trắng | Tuyển chọn | Dải lụa trắng mảnh bay theo bóng. |
| 2 | vet-lua | Vệt Mực tàu | Tuyển chọn | Nét cọ mực đen loang nhẹ theo đường bóng. |
| 3 | vet-phao-hoa | Vệt Bụi ánh | Tuyển chọn | Bụi ánh màu champagne li ti, nhạt dần sau bóng. |
| 4 | pock | Pock! | Tuyển chọn | Chữ POCK! nét mảnh màu kem hiện khi chạm bóng. |
| 5 | bong-chanh | Bóng Chanh | Cơ bản | Bóng ngoài trời màu chanh dịu, dễ nhìn. |
| 6 | bong-hong-phan | Bóng Hồng phấn | Cơ bản | Bóng hồng phấn, mặt mờ. |
| 7 | bong-kem-sua | Bóng Kem sữa | Tuyển chọn | Bóng màu kem sữa, lỗ viền be. |
| 8 | bong-xanh-reu | Bóng Xanh rêu | Tuyển chọn | Bóng xanh rêu mờ. |
| 9 | bong-ngoc-trai | Bóng Ngọc trai | Cao cấp | Bóng trắng ánh ngọc trai nhẹ. |
| 10 | vet-phan-mau | Vệt Phấn màu | Tuyển chọn | Vệt phấn pastel xanh sương và hồng phấn. |
| 11 | vet-suong-mo | Vệt Sương mờ | Tuyển chọn | Làn sương trắng mỏng tan dần sau bóng. |
| 12 | vet-duong-ke | Vệt Đường kẻ | Cao cấp | Ba đường kẻ mảnh navy, kem và đỏ rượu bay song song. |
| 13 | vet-hoa-dao | Vệt Hoa đào | Cao cấp | Cánh hoa đào hồng phấn bay nhẹ theo đường bóng. |
| 14 | vet-ngoc-trai | Vệt Ngọc trai | Giới hạn | Dải ánh ngọc trai óng nhẹ, đổi sắc theo góc nhìn. |

## mon-5.webp: Biểu cảm (10 món, 3 hàng)

| Ô | Mã | Tên | Bậc | Mô tả |
|---|---|---|---|---|
| 1 | an-mung-xoay-vot | Ăn mừng Xoay vợt | Tuyển chọn | Xoay vợt nhẹ trên đầu ngón tay sau điểm thắng. |
| 2 | an-mung-nhay-cang | Ăn mừng Nhảy cẫng | Tuyển chọn | Bật nhảy, hai tay giơ cao. |
| 3 | giao-bong-tung-cao | Giao bóng Tung cao | Tuyển chọn | Tung bóng thật cao trước cú giao. |
| 4 | intro-buoc-ra-san | Intro Bước ra sân | Tuyển chọn | Thong thả bước ra sân và vẫy tay chào. |
| 5 | sticker-bieu-cam-6-nhan-vat | Sticker Biểu cảm 6 nhân vật | Cơ bản | Sáu gương mặt nét vẽ tối giản dùng trong trận. |
| 6 | sticker-cau-cua-mieng-san-pickleball | Sticker Câu cửa miệng sân pickleball | Cơ bản | Của tôi! Hay! Đẹp! |
| 7 | an-mung-cui-chao | Ăn mừng Cúi chào | Cơ bản | Cúi chào lịch sự, tay đặt lên ngực. |
| 8 | an-mung-nang-vot | Ăn mừng Nâng vợt | Cao cấp | Nâng vợt chào khán đài, gật đầu nhẹ. |
| 9 | sticker-meo-pickle | Sticker Mèo Pickle | Cơ bản | Chú mèo nét vẽ tối giản cầm vợt nhỏ. |
| 10 | sticker-tet | Sticker Tết | Tuyển chọn | Bao lì xì, cành mai và quả bóng, nét vẽ tối giản. |
