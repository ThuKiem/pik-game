# Đợt 04 · M4

`scripts/qa/chup.mjs` mở game thật trong Chrome rồi đo từng màn ở 7 cỡ: 320×640, 390×844, 430×932, 768×1024, 568×320, 844×390, 1366×768.

- 12 màn × 7 cỡ = 84 lượt.
- 5 trạng thái trận (giao bóng, giữa pha, tạm dừng, kết quả, Học chơi) và 6 bài Dink, thêm 77 lượt.
- Báo lỗi khi: tràn ngang, chữ bị cắt hoặc tràn khung, chữ dưới 11 px, chữ đè nhau hoặc bị che, nút khuất, vùng chạm dưới 40 px.
- Mạng ngoài bị chặn nên luôn thử với phông có sẵn trong gói. Ngày và đối thủ cố định để các lần chạy giống nhau.

**CI** (`kiem-giao-dien.yml`) chạy khi PR đụng `site/`. Lỗi đã có nằm ở `docs/qa/ngoai-le-qa.json`; chỉ lỗi mới làm CI đỏ, kèm ảnh ở mục Artifacts. Đợt 05–07 sửa tới đâu xóa ngoại lệ tới đó.

## Số lỗi đã có trên bản này

| Màn | Chữ nhỏ | Chữ cắt, tràn | Đè, bị che | Vùng chạm nhỏ | Tổng |
|---|---|---|---|---|---|
| Sảnh | 19 | 4 | 0 | 0 | 23 |
| Chọn nhân vật | 0 | 4 | 0 | 0 | 4 |
| Thiết lập trận | 30 | 1 | 0 | 0 | 31 |
| Cài đặt | 14 | 0 | 0 | 7 | 21 |
| Tủ đồ | 82 | 3 | 3 | 0 | 88 |
| Cửa hàng | 2 | 0 | 0 | 0 | 2 |
| Giải đấu | 0 | 2 | 0 | 7 | 9 |
| Học viện | 10 | 0 | 0 | 0 | 10 |
| World Tour | 5 | 9 | 6 | 0 | 20 |
| Trận, giao bóng | 18 | 6 | 0 | 0 | 24 |
| Trận, giữa pha | 18 | 6 | 0 | 0 | 24 |
| Tạm dừng | 0 | 0 | 0 | 2 | 2 |
| Kết quả | 2 | 0 | 0 | 0 | 2 |
| Học chơi | 7 | 0 | 0 | 0 | 7 |

Tổng 267, đếm theo từng cỡ. Thử thách, Online, Tài khoản và 6 bài Dink không có lỗi.

Chữ dưới 11 px chiếm phần lớn, nhiều nhất ở Tủ đồ.

Liên kết CC BY-SA nhỏ ở Cài đặt tính riêng: ngoại lệ được giữ nếu G4 không đổi bố cục đó.

Máy CI vẽ chữ rộng hơn máy tôi khoảng 2 px, nên CI thấy thêm 7 chỗ sát mép ở Sảnh và Tủ đồ. Mã game ở nhánh này không đổi, đây là lỗi có từ trước, đã ghi thêm vào ngoại lệ và sẽ sửa ở đợt 06.

## Chạy lại

```sh
npm i --no-save playwright && npx playwright install chromium
node scripts/qa/chup.mjs                              # tất cả, khoảng 13 phút
node scripts/qa/chup.mjs --man=worldtour --co=568x320 --anh
```

**Chưa kiểm:** vùng khuyết màn hình (tai thỏ) và điện thoại thật. Phép đo chỉ thấy phần tử giao diện, không thấy người và bóng vẽ trong sân 3D, nên G13 phải xem ảnh.

**Quay lui:** revert PR. Không đổi mã game.
