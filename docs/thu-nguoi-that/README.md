# Thử người thật (Master Plan §9.4)

Các tệp CSV ở đây chỉ có tiêu đề cột, **chưa có số liệu nào**. Mở bằng Excel hoặc Google Sheets, mỗi lượt một dòng. Không ghi tên thật, số điện thoại hay email. Đặt mã N01, N02…

Làm lần lượt. Bước trước đạt mới sang bước sau.

| Bước | Tệp | Cần | Đạt khi |
|---|---|---|---|
| 1. Máy thật | `01-may-that.csv` | 2 Android tầm trung, 1 iPhone | Từ 50 FPS, không sập sau 15 phút, không lỗi chặn |
| 2. Mười người | `02-muoi-nguoi.csv` | 10 người, mỗi người ít nhất 3 trận với máy | 6 người muốn chơi tiếp |
| 3. Ba mươi trận hạng | `03-tran-hang.csv` | Máy chủ Online thử, 4G hoặc 5G | Tối đa 1 trận có pha sai |
| 4. Đôi bốn người | `04-doi-bon-nguoi.csv` | 4 người, 4 máy | Mọi ca trong bảng dưới chạy đúng |
| 5. Beta 50 người | `05-beta-50.csv` | 14 ngày; dùng luôn cho yêu cầu thử kín của Google Play | D1 từ 30%, D7 từ 10%, mua từ 30%, gia hạn từ 30% |
| 6. Web 300 người | `06-web-300.csv` | Beta đạt | D7 từ 10%, chờ trung bình dưới 30 giây |

## Bước 1: máy thật, khoảng 40 phút mỗi máy

1. Cài mới, mở khi tắt mạng, vào được Sảnh.
2. Mở bản web với `?do=1`, đánh 15 phút, chép số đo hiện trên màn hình.
3. Bấm hai ngón cùng lúc: di chuyển và đánh.
4. Xoay ngang, dọc trong trận. Nhận cuộc gọi hoặc về màn hình chính rồi quay lại: trận phải tạm dừng.
5. Android: nút Quay lại ở trong trận, ở màn con và ở Sảnh.
6. Kiểm rung, âm thanh, tai nghe, chế độ im lặng.
7. Đăng ký, đăng nhập, đăng nhập sang máy khác, xóa tài khoản thử.
8. Gửi link phòng từ ứng dụng sang web và ngược lại.
9. Cài đè bản mới hơn: tiến độ còn nguyên.

## Bước 2: hỏi mười người

Để họ tự chơi 10 phút, không chỉ dẫn. Ghi chỗ họ dừng lại hoặc bấm nhầm. Hỏi sau khi chơi:

1. Bạn có muốn chơi tiếp không? (có / không)
2. Đánh bóng có thấy đúng ý không? (1 đến 5)
3. Điều khiển dễ dùng không? (1 đến 5)
4. Khi nào bạn chọn Dink, khi nào chọn Drive?
5. Một điều muốn sửa nhất?

## Bước 3: thế nào là pha sai

Bóng xuyên vợt, tính điểm khác điều mắt thấy, bóng nhảy chỗ, bấm đánh mà không ăn dù đúng lúc. Quay màn hình để xem lại. Trận gặp bot không tính vào 30 trận.

## Bước 4: ca phải thử

Ghép ngẫu nhiên; lập đội bằng mã; phòng riêng; gọi bóng; một người tắt mạng 5 giây rồi về; một người thoát hẳn, bot vào thay; hai người rớt cùng lúc; đấu lại.

Riêng ca rớt mạng: người **không** rớt phải đánh trúng ngay sau khi trận chạy tiếp. Lỗi này vừa sửa ở #216.

## Bước 5 và 6: số liệu lấy ở đâu

- Số trận, bot, bỏ trận: chạy `supabase/doi-soat.sql`, luôn xem riêng trận có bot.
- D1, D7: chỉ tính người đã vào đủ 1 hoặc 7 ngày trước ngày xem.
- Gia hạn: chỉ tính món đã tới hạn trong thời gian theo dõi.
- Mười dòng kiểm đầu của tệp đối soát phải bằng 0. Khác 0 thì tắt Online bằng `supabase/tat-online.sql` rồi tìm nguyên nhân.
