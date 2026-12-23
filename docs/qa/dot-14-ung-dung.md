# Đợt 14 · D1–D4, D6–D8: ứng dụng

Hồ sơ đầy đủ: [`docs/phat-hanh/ho-so-phat-hanh.md`](../phat-hanh/ho-so-phat-hanh.md). Bản nháp quyền riêng tư: [`docs/phat-hanh/quyen-rieng-tu.md`](../phat-hanh/quyen-rieng-tu.md).

## Android, máy ảo trên GitHub (`scripts/thu-apk.mjs`)

Hai APK cùng khóa thử: mã bản 1 và mã bản hiện tại.

| Ca | Android 14, WebView 113 | Android 11, WebView 83 |
|---|---|---|
| Cài mới | đạt | đạt |
| Mở lần đầu khi không có mạng | đạt, tới Sảnh sau 5 đến 8 giây | hiện lời nhắn cập nhật WebView |
| Chạm "Đấu với máy" thì vào trận | đạt | |
| Xoay ngang, dọc trong trận | đạt | |
| Xuống nền: trận tạm dừng, quay lại còn nguyên | đạt | |
| Quay lại: trong trận, màn con, Sảnh (nhắc rồi thu nhỏ) | đạt | |
| Nâng cấp đè bản cũ, giữ tiến độ | đạt | cài đè đạt |
| Cài lùi bản cũ hơn bị chặn | đạt | đạt |
| Gỡ rồi cài lại | đạt | |
| Không sập, không lỗi trang | đạt | không sập |

## iPhone, máy giả lập trên GitHub

Dựng không ký bằng Xcode 26.6 thành công. Trên iPhone Air, iOS 26.2, game vào tới Sảnh, cầu nối ứng dụng chạy, không báo lỗi. Chưa thử chạm và vào trận, vì máy giả lập này không cho bấm tự động.

## Đã đổi

| Mã | Việc |
|---|---|
| D1, D2 | Mã bản lấy theo số `PIK! v.N` nên bản mới luôn cài đè được. Trước đây mọi bản đều là mã 1. Gói ghi kèm commit |
| D3 | Máy quá cũ thấy lời nhắn cần làm gì, thay vì đứng ở "Đang tải…". Áp dụng cho web, Android, iOS |
| D4 | Ứng dụng không hiện nút Google vì bấm vào sẽ sang trình duyệt và không quay về được. Thay bằng cách đặt mật khẩu |
| D6 | Màn Tài khoản ghi rõ World Tour chỉ lưu trên máy. Có bảng dữ liệu nào theo tài khoản |
| D7 | Bảng link giữa ứng dụng và web. Link phòng không gửi `localhost` |
| D8 | Bản nháp quyền riêng tư, bảng khai dữ liệu, yêu cầu cửa hàng xem ngày 23/12/2026 |

## Chưa kiểm

Điện thoại thật; rung, âm thanh, đa chạm, nóng, pin; iOS 16.4 và 15; đăng nhập, đặt lại mật khẩu, xóa tài khoản với tài khoản thật; chơi với bạn giữa ứng dụng và web.

## Trung cần chọn

1. iOS tối thiểu: nâng lên 16.4 (đề xuất) hay làm thêm gói cho iOS 15.
2. Mã ứng dụng `dev.pages.pikgame`: giữ hay đổi trước khi lên cửa hàng.
3. Có đưa tiến độ World Tour lên tài khoản không.
4. Email liên hệ và độ tuổi cho trang quyền riêng tư.
