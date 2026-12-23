# Xem World Tour ở nhiều cỡ màn

Dùng khi máy đang làm không có Chromium hay WebGL. Trang dựng từ mã thật trong `site/`, tiến trình giả chỉ nằm trong bộ nhớ.

```sh
python3 scripts/world-tour/xem/dung.py <mã-commit-cũ>   # tạo site/xem-wt (mã commit cũ là tùy chọn, để so trước và sau)
python3 scripts/tu-do/xem-dam-may/dung.py                # chỉ cần cho trang tran (luồng thật trong game)
```

Đẩy nhánh, đợi Cloudflare dựng bản xem trước, rồi mở:

- `/xem-wt/?o=ban-do-dang~cu-932x430:tai,ban-do-dang-932x430:tai` xem trước và sau. `~cu` là bản cũ, `:tai` giả tai thỏ, `&z=.5` thu nhỏ.
- `/xem-wt/?chido&man=*&co=568x320,932x430:tai,1366x768` đo cả 22 trạng thái: khối đè khối, chữ cắt, nút khuất, khối lọt vào vùng tai thỏ, độ dài phải cuộn. Thêm `&dai` để dùng số và tên dài nhất, nên luôn đo cả lượt này. Chỉ in lượt có lỗi. Lượt báo "Failed to fetch" hay lệch hàng trăm px là khung nạp thiếu tệp, đo lại riêng lượt đó. Khoảng 240 lượt mỗi phút.
- `/xem-wt/tran?co=844x390,390x844` chạy luồng thật: sảnh, chọn chặng, vào trận, kết quả, nút Quay lại của máy, vô địch, về sảnh.

Tên các trạng thái nằm ở `MAN` trong `khung.mjs`. **Xóa `site/xem-wt` và `site/xem` trước khi mở PR**, rồi chạy `node scripts/tai-nguyen.mjs`.
