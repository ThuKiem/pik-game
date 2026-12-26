# Đồ theo mùa

Trung duyệt ngày 24/12/2026 (đợt 1 của kế hoạch vật phẩm đặc biệt và trang phục sự kiện). Cửa hàng có thêm mục **Theo mùa**, đứng đầu, chỉ hiện khi có mùa đang mở. Bộ Giáng Sinh, Năm Mới không có ngày đóng nên mục này luôn hiện.

## Món đợt 1

Mở bán từ 24/12/2026 và giữ luôn trên Cửa hàng, không có ngày đóng (Trung quyết định khi gộp, 24/12/2026).

| Mùa | Món | Loại | Chỉ số | 7 ngày | 30 ngày | Mua đứt |
|---|---|---|---|---|---|---|
| Giáng Sinh | Bộ Giáng Sinh | Trang phục | không | 525 | 1.500 | 4.500 |
| Giáng Sinh | Vợt Kẹo Gậy | Vợt | Lực +1%, Tầm với +1% | 375 | 1.050 | 3.150 |
| Giáng Sinh | Vớ Tuần Lộc | Vớ, tặng | Tốc độ +1% | | | |
| Năm Mới | Bộ Năm Mới | Trang phục | không | 525 | 1.500 | 4.500 |
| Năm Mới | Vợt Đếm Ngược | Vợt | Khoảng Chuẩn +1%, Phản xạ vô lê +1% | 375 | 1.050 | 3.150 |
| Năm Mới | Vệt Hoa Giấy | Vệt bóng, tặng | Khoảng Chuẩn +1% | | | |

## Món đợt 3: Mùa Đông và Tết

Bán luôn như đợt 1, mỗi mùa chỉ hiện trên Cửa hàng từ ngày mở. Mùa mới nhất đứng đầu mục.

| Mùa | Mở (0 giờ, giờ Việt Nam) | Món | Loại | Chỉ số |
|---|---|---|---|---|
| Mùa Đông | 26/12/2026 (mở sớm, trước là 11/1/2027) | Bộ Sương Núi | Trang phục | không |
| Mùa Đông | | Vợt Sương Núi | Vợt | Khoảng Chuẩn +1%, Tầm với +1% |
| Mùa Đông | | Vệt Băng Tuyết | Vệt bóng, tặng | Khoảng Chuẩn +1% |
| Tết | 27/12/2026 (mở sớm, trước là 23/1/2027) | Bộ Cánh Mai | Trang phục | không |
| Tết | | Vợt Cánh Mai (mã `vot-li-xi`) | Vợt | Lực +1%, Phản xạ vô lê +1% |
| Tết | | Giày Cánh Mai | Giày | Lực +1%, Khoảng Chuẩn +1% |
| Tết | | Băng tay, Vớ, Kính Cánh Mai | Phụ kiện | +1% mỗi món |
| Tết | | Vệt Hoa Đào | Vệt bóng, tặng | Khoảng Chuẩn +1% |

Phong cách do Trung chốt 24–25/12/2026: phá cách nhưng hài hòa. Mỗi bộ chỉ hai hoặc ba màu trầm cùng tông, một họa tiết lớn đặt lệch, nhiều khoảng trống, vải lì. Không sọc, không kim tuyến, không nhân vật hoạt hình.

## Món đợt 5: Xuân, Hè, Trung Thu, Halloween

Bán luôn như các mùa trước, mỗi mùa chỉ hiện trên Cửa hàng từ ngày mở.

| Mùa | Mở (0 giờ, giờ Việt Nam) | Món | Loại | Chỉ số | Họa tiết |
|---|---|---|---|---|---|
| Xuân | 1/3/2027 | Bộ Cúc Dại | Trang phục | không | một bông cúc lớn mọc từ gấu áo |
| Xuân | | Vợt Cánh Bướm | Vợt | Khoảng Chuẩn +1%, Phản xạ vô lê +1% | một cánh bướm cắt ở viền |
| Xuân | | Vớ Hoa Cúc | Vớ, tặng | Tốc độ +1% | |
| Hè | 1/6/2027 | Bộ Cá Đuối | Trang phục | không | một con cá đuối lớn loang màu nước |
| Hè | | Vợt Dưa Hấu | Vợt | Lực +1%, Tầm với +1% | một miếng dưa cắt ở viền |
| Hè | | Bóng Dưa Hấu | Bóng, tặng | Khoảng Chuẩn +1% | |
| Trung Thu | 1/9/2027 | Bộ Trăng Rằm | Trang phục | không | trăng soi mặt nước, một búp sen |
| Trung Thu | | Vợt Đèn Ông Sao | Vợt | Khoảng Chuẩn +1%, Tầm với +1% | đèn ông sao giấy ngà |
| Trung Thu | | Băng tay Thỏ Ngọc | Băng tay, tặng | Phản xạ vô lê +1% | |
| Halloween | 15/10/2027 | Bộ Mèo Đêm | Trang phục | không | mèo đen nhìn từ sau lưng, vầng trăng |
| Halloween | | Vợt Bí Ngô | Vợt | Lực +1%, Phản xạ vô lê +1% | mạng nhện ở một góc |
| Halloween | | Vớ Phù Thủy | Vớ, tặng | Tốc độ +1% | |

SQL: `supabase/migrations/20261225120000_bon_mua_2027.sql`, chỉ thêm dòng. Bóng Dưa Hấu trong trận sáng màu hơn hình món để nhìn rõ trên mặt sân.

Trung chọn mẫu ngày 25/12/2026 từ bảng ba phương án: bộ Hè, Trung Thu, Halloween theo phương án 2C, 3C, 4A; các mẫu còn lại giữ bản đầu.

Ảnh nhìn thẳng của bốn bộ nằm ở `mau/theo-mua/bo-*.webp`, mép vải đo tự động (`do_tour.do_moc`), nên thêm bộ mới chỉ cần một ảnh và một dòng trong bảng `TOUR` của `hoa_tiet_mua.py`. Vợt, quà cắt bằng `python3 scripts/tu-do/dung-do-mua.py dot5 <thư mục ảnh>`.

## Luật chung

- Giá cao hơn món thường 50%, mua đứt bằng 3 lần giá 30 ngày. Không vào vòng ưu đãi ngày.
- Chỉ số theo trần chung: mỗi loại tối đa 2%, tổng tối đa 5%, chỉ khi đấu máy.
- Quà mùa: thắng đủ 5 trận có thưởng Sao tính từ ngày mở bán thì nhận vĩnh viễn, mỗi mùa một lần.
- Mùa sau vẫn đặt ngày đóng được (`to` trong `do-mua.mjs`, `ends_at` trong SQL). Khi đó Cửa hàng hiện nhãn ngày bán cuối. Đóng rồi thì không thuê, gia hạn hay mua đứt được nữa, đồ đang thuê dùng tới hết hạn, quà đã đủ trận còn nhận được trong 7 ngày.
- Chưa đăng nhập: xem và thử đồ theo lịch đi kèm bản game, chưa mua hay nhận quà được.

## Nằm ở đâu

- Danh sách, giá, ngày mở phía máy khách: `site/do-mua.mjs`. Máy chủ: `supabase/migrations/20261224210000_ban_theo_mua.sql` (bảng `pik_event`, `pik_event_claim`, cột mùa trong bảng giá, hàm `pik_event_claim`). `supabase/test/ban-theo-mua.test.mjs` so khớp hai bên.
- Máy chủ quyết định mùa đang mở, giá và số trận thắng (đếm trong sổ cái Sao: `ai_win`, `bot_win`, `ranked_win`). Bản game mở trước khi chạy SQL thì mục Theo mùa không hiện cho người đã đăng nhập.
- Hình gốc do Gemini Pro vẽ: `mau/theo-mua/*.png`, đã tách nền. Riêng hai bộ đợt 3 có thêm ảnh phóng to áo và váy ở `mau/theo-mua/vai`. Từ đó dựng ra hình món (`site/items/o`), mặt vợt (`site/items/vot-*.webp`), vớ (`site/items/vo-tuan-loc.webp`, `site/full/deo`).
- Tranh nhân vật mặc hai bộ: `site/full/bo`, chín người, hoa văn theo hình Gemini.
- Trong trận: áo ở `neon-v2.mjs`, vợt ở `cosmetics-3d.mjs`, vệt giấy vụn ở `cosmetics-fx.mjs`, vớ ở hàm `ongVo` trong `site/index.html`.

## Thêm một mùa

1. Thêm mùa và món vào `site/do-mua.mjs`, viết tệp SQL mới thêm dòng vào `pik_event` và bảng giá. Không sửa tệp SQL đã chạy.
2. Tách nền hình mới: `python3 scripts/tu-do/dung-do-mua.py cat <ảnh> <mã> x0 y0 x1 y1`, rồi thêm vợt hoặc vớ vào cuối tệp đó và chạy lại không tham số.
3. Hình món: `python3 scripts/tu-do/dung-hinh-o.py mua`. Bộ quần áo có hình nam và nữ, nguồn ở `mau/trang-phuc`. Bộ quần áo: thêm hàm vào `dung-bo-do.py` rồi chạy với `--bo=<mã>`. Vớ, vệt bóng: thêm dòng vào `dung-do-deo.py` rồi chạy lại.
4. Bộ có tranh lớn (không phải hoa văn lặp): lưu ảnh nhìn thẳng của áo và quần hoặc váy vào `mau/theo-mua/vai/<mã>-ao.webp`, `<mã>-quan.webp`, ghi các mốc mép vải vào bảng `VAI` trong `hoa_tiet_mua.py`, rồi viết hàm gọi `in_tranh` trong `dung-bo-do.py`. Hàm này kéo tranh theo đúng thân áo, tay áo, quần của từng người. `dung-do-mua.py` (không tham số) dựng tấm vải cho trận `site/neon/vai-<mã>.webp`; thêm mã vào `inTranh` trong `neon-v2.mjs` là áo trong trận có tranh.
5. Thêm họa tiết trong trận và chỉ số vợt (`chi-so-do.mjs`).
6. Chạy `node --test src/do-mua.test.mjs`, `supabase/test/ban-theo-mua.test.mjs`, `scripts/tu-do/kiem-do-mua.mjs`, `scripts/tu-do/kiem-mang-do.mjs`, rồi `node scripts/tai-nguyen.mjs`.

## Quay lui

- Chỉ giao diện: gộp PR hoàn tác. Đồ người chơi đã có vẫn nằm trong kho máy chủ, bản cũ bỏ qua mã lạ.
- Dừng bán ngay: đặt `ends_at` của mùa về hiện tại. Không xóa dòng, để người thắng đủ trận vẫn nhận được quà.
- Gỡ cả phần máy chủ: xem cuối tệp SQL.
