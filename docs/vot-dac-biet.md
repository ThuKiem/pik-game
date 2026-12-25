# Năm vợt đặc biệt mới

Phần còn lại của đợt 4 trong kế hoạch vật phẩm đặc biệt (Trung duyệt 24/12/2026). **Đang tắt**, chung một công tắc với Dấu ấn: `DAU_AN_MO = false` trong `site/dau-an.mjs`. Khi tắt, game không đếm, không cấp và không hiện năm vợt này.

| Vợt | Cách có | Dấu ấn | Chỉ số |
|---|---|---|---|
| Vợt LEGEND | Vô địch cả 8 giải World Tour | Quen sân, hoặc mượn của một vợt đặc biệt khác đang có | Lực +1%, Khoảng Chuẩn +1% |
| Vợt Phượng Hoàng | Thắng ngược 5 trận World Tour sau khi bị dẫn từ 5 điểm | Ngược dòng | Lực +1%, Phản xạ vô lê +1% |
| Vợt Thủ Khoa | Tốt nghiệp Học viện | Bài bản | Khoảng Chuẩn +1%, Phản xạ vô lê +1% |
| Vợt Ba Mươi Ngày | Xong Thử thách ngày đủ 30 ngày, không cần liền nhau | Bền pha | Khoảng Chuẩn +1%, Tầm với +1% |
| Vợt Trắng Lưới | Thắng 11–0 một trận với máy ở mức Khó hoặc Pro | Chốt hạ | Tầm với +1%, Phản xạ vô lê +1% |

## Khi mở công tắc

- Năm vợt nằm trong thẻ **World Tour** của Tủ đồ, cùng đồ World Tour, có cách nhận và tiến độ. Tổng số món thành 55 (50 món World Tour và 5 vợt).
- Vợt World Tour không có Dấu ấn (Trung chốt 25/12/2026), cũng như không cộng chỉ số.
- Ai đã vô địch đủ 8 giải, đã thắng ngược 5 trận hay đã tốt nghiệp thì có vợt ngay. Ba Mươi Ngày và Trắng Lưới tính từ ngày mở.
- Vừa đạt thì màn kết quả báo một lần.
- Cầm vợt có Dấu ấn thì thanh dưới nhân vật nói Dấu ấn làm gì. Cầm LEGEND mà đang có thêm vợt đặc biệt khác thì hiện ô **Chọn Dấu ấn**, để trống thì dùng Quen sân.
- Trong trận, nhãn nhỏ hiện khi Dấu ấn đang bật: màn dọc nằm dưới thanh Hứng khởi, màn ngang nằm bên trái bảng điểm. Nhãn không che bóng hay dòng nhắc giao bóng, ẩn ngay khi trận ngã ngũ để khỏi đè chữ báo thắng thua, máy bật giảm chuyển động thì nhãn đứng yên.
- Không bán, không thuê, không hết hạn, không bày ở Cửa hàng.

## Hiệu ứng trong trận

`site/dau-an-fx.mjs`, chỉ tải khi trận có Dấu ấn. Màu lấy từ chính cây vợt, ít hạt, tan trong khoảng một giây rưỡi. Máy bật giảm chuyển động thì chỉ còn viền vợt sáng.

| Lúc | Vợt | Hiệu ứng |
|---|---|---|
| Dấu ấn đang bật | cả sáu, trừ Vợt vàng | viền vợt sáng lên |
| Ghi điểm | Vợt vàng | bụi vàng |
| | Phượng Hoàng | lông vũ |
| | Trắng Lưới | vòng sóng lan dưới chân |
| Thắng trận | LEGEND | tám đốm sáng lần lượt |

Khác kế hoạch: các chi tiết trên mặt vợt (ngôi sao, vạch khắc, dấu tích sáng lần lượt) gộp chung thành viền vợt sáng cho nhẹ và đỡ rối.

## Lưu ở đâu

Không thêm kho lưu mới, không cần SQL.

| Vợt | Đọc từ |
|---|---|
| LEGEND, Phượng Hoàng | lịch sử phần thưởng World Tour (`pik_wtr`: `champs`, `comebacks`) |
| Thủ Khoa | `pik_hoc_vien.tn` |
| Ba Mươi Ngày | `pik_daily.tong`, đủ 30 thì ghi mã vợt vào `pik_items` |
| Trắng Lưới | `pik_items` |
| Dấu ấn LEGEND đang mượn | `pik_equip.muon` |

Các thành tích này do máy người chơi ghi, nên không dùng vợt cho xếp hạng hay trận online có Sao.

## Nằm ở đâu

- `site/vot-dac-biet.mjs`: danh mục, mốc, tiến độ. Không chạm DOM.
- `site/dau-an-fx.mjs`: hiệu ứng. `vienVot` trong `site/cosmetics-3d.mjs`: viền vợt sáng.
- `site/index.html`: `votVao`, `votNhan`, `votMoi`, `dsTour`, `daCau`, `daMuon`, `daBao`.
- Hình: `site/items/<mã>.webp` (mặt vợt), `site/items/o/<mã>.webp` (hình trong ô). Gốc Gemini Pro đã tách nền: `mau/world-tour`. Trung chọn mẫu ngày 25/12/2026: LEGEND là gốm đen vá vàng, Phượng Hoàng là lông đuôi nét mực, Thủ Khoa là cá chép vượt sóng. Dựng lại: `python3 scripts/tu-do/do_tour.py <thư mục ảnh> vot`, rồi `python3 scripts/tu-do/dung-hinh-o.py mua`.
- Kiểm: `node --test src/vot-dac-biet.test.mjs`, `node scripts/tu-do/kiem-vot-dac-biet.mjs <thư mục ảnh>`, `node scripts/tu-do/choi-tay-dau-an.mjs <thư mục ảnh>` (chơi trận bằng nút trên màn hình với Quen sân và Ngược dòng).

## Quay lui

Đặt lại `DAU_AN_MO = false`, hoặc gộp PR hoàn tác. Mã vợt đã ghi trong `pik_items` không ảnh hưởng gì khi tắt.
