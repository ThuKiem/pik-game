# Đo dáng người và đâm xuyên trong trận

Dùng khi thêm nhân vật, đổi thân, đổi động tác hoặc sửa `site/dang-nguoi.mjs`. Công cụ cho máy đánh tự động, đọc từng khung hình rồi đo:
thân nghiêng, đầu cúi hay ngoẹo, cổ và cổ tay vặn, bàn chân hở hay lún mặt sân, tay, khuỷu, vợt, tóc chìm vào người, và độ giật giữa hai khung hình.

| Tệp | Việc |
|---|---|
| `moc.sh <site> <bản đo>` | Chép `site/` ra chỗ khác và gắn móc đo. Không sửa bản gốc. |
| `do.mjs <cổng> <ra.json> <số bước> <cặp,...>` | Chạy trận và đo. Cặp viết `moon:kens`. `DBL=1` là đánh đôi. |
| `bang.py <json>` | Bảng theo nhân vật, kèm tỷ lệ khung hình chìm quá 2 cm và quá 4 cm. |
| `theo.py <json> <chỉ số,...>` | Bảng theo động tác. Góc có dấu: phân vị 1 / 50 / 99. Chỉ số khác: phân vị 50 / 95 / 99,5. |
| `xau.mjs <cổng> <json> <ra.jpg> <chỉ số,...>` | Vẽ các khung hình xấu nhất. |
| `phim.mjs <cổng> <tiền tố> <nhân vật> <đối thủ> [động tác,...]` | Dải ảnh từng động tác, nhìn trước và nhìn ngang. |
| `chup.mjs`, `ghep.py` | Ảnh trước và sau ở cùng động tác, cùng thời điểm (`so-sanh.jpg`). |

Cần `puppeteer-core` và Chrome (biến `CHROME`), và một máy chủ tĩnh cho bản đo.

Ngưỡng đang giữ (PR v.258, chín nhân vật, 9.000 bước mỗi cặp): thân nghiêng sang bên tối đa 13 độ; tay trái chìm quá 2 cm dưới 2% khung hình;
vợt chìm quá 2 cm dưới 1%; sai số vợt tới bóng trung bình dưới 0,1 m, không cú nào quá 0,3 m.
