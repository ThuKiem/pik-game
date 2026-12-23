# Đợt 06 · G3, G4, G5, G7, G8

| Mã | Trước | Sau |
|---|---|---|
| G3, G4 | 568×320: Cài đặt và Thử thách phải cuộn mới thấy Hướng dẫn, Xong, Chơi ngay, Đóng | Chia hai cột, mọi nút và số phiên bản thấy ngay. Danh sách cài đặt cuộn riêng |
| G3 | Hộp giải thích lỗi có thể đẩy nút Đã hiểu xuống dưới màn | Nút ghim ở đáy hộp |
| G5 | Tên "Vợt gỗ Classic" bị cắt, chữ 7,5–9,5 px, ô trống không nhãn | Tên đủ hai dòng, chữ 11 px, ô trống có chữ "Chọn" |
| G7 | "Lượt giao" 8 px, tên 10 px, nhãn cú đánh 9,5 px | Từ 11 px. Tên dài xuống hai dòng |
| G8 | Mô tả thiết lập 9–10 px; màn 568×320 cắt mất câu | 11 px, đọc đủ câu, nút Vào sân vẫn trong màn |

Sửa cùng lúc các chỗ bộ QA báo ở Sảnh, Chọn nhân vật, Giải đấu, Học viện, World Tour, Cửa hàng, Tạm dừng và Kết quả. Phần chỉnh theo cỡ màn nằm ở `site/man-hinh.css`.

Màn 568×320, trên là trước, dưới là sau:

![Màn ngang](anh/dot-06-ngang.webp)

**Kết quả đo:** từ 252 ngoại lệ còn 11.

- 7 là liên kết giấy phép CC BY-SA ở Cài đặt, vùng chạm thấp hơn 40 px (tính riêng theo yêu cầu M4).
- 4 là tên 14 chữ trên bảng điểm ở 320×640 và 568×320, vẫn bị cắt ở từ cuối.

**Đã xem thêm:** đánh đôi, 3 nút, mở từng nhóm cài đặt.

**Chưa kiểm:** điện thoại thật, bàn phím ảo, vùng khuyết màn hình.

**Quay lui:** revert PR.
