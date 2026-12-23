# Đợt 04 · M4

`scripts/qa/chup.mjs` mở game thật trong Chrome rồi đo từng màn ở 7 cỡ: 320×640, 390×844, 430×932, 768×1024, 568×320, 844×390, 1366×768.

- 12 màn × 7 cỡ = 84 lượt.
- 5 trạng thái trận (giao bóng, giữa pha, tạm dừng, kết quả, Học chơi) và 6 bài Dink, thêm 77 lượt.
- Báo lỗi khi: tràn ngang, chữ bị cắt hoặc tràn khung, chữ dưới 11 px, chữ đè nhau hoặc bị che, nút khuất, vùng chạm dưới 40 px.
- Mạng ngoài bị chặn nên luôn thử với phông có sẵn trong gói. Ngày và đối thủ cố định để các lần chạy giống nhau.

**CI** (`kiem-giao-dien.yml`) chạy khi PR đụng `site/`. Lỗi đã có nằm ở `docs/qa/ngoai-le-qa.json`; chỉ lỗi mới làm CI đỏ, kèm ảnh ở mục Artifacts. Đợt 05–07 sửa tới đâu xóa ngoại lệ tới đó.

## Số lỗi đã có trên bản này

@BANG@

Chữ dưới 11 px chiếm phần lớn, nhiều nhất ở Tủ đồ.

Liên kết CC BY-SA nhỏ ở Cài đặt tính riêng: ngoại lệ được giữ nếu G4 không đổi bố cục đó.

## Chạy lại

```sh
npm i --no-save playwright && npx playwright install chromium
node scripts/qa/chup.mjs                              # tất cả, khoảng 13 phút
node scripts/qa/chup.mjs --man=worldtour --co=568x320 --anh
```

**Chưa kiểm:** vùng khuyết màn hình (tai thỏ) và điện thoại thật. Phép đo chỉ thấy phần tử giao diện, không thấy người và bóng vẽ trong sân 3D, nên G13 phải xem ảnh.

**Quay lui:** revert PR. Không đổi mã game.
