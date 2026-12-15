# Ngày 2 — Tài khoản và ví Sao

Bản v.82 lưu Sao trong pik_wallet trên máy. Đồng bộ hiện chép giá trị đó vào pik_profile.data, một trường mà chính chủ tài khoản có quyền cập nhật. Vì vậy, cần giữ số dư cũ để đối chiếu nhưng không dùng giá trị này làm căn cứ duy nhất để cấp Sao trên máy chủ.

## Quyết định cần chốt

Đề xuất giữ nguyên đồ, trang bị và tiến độ đã có trong bản cũ. Với Sao, giữ bản chụp số dư để có thể khôi phục. Chưa chuyển số dư cũ vào ví máy chủ theo tỷ lệ 1:1 vì bản v.82 không có sổ cái xác minh nguồn. Nếu cần bảo toàn quyền lợi khi chuyển, Trung chốt chính sách cấp bù trước khi nhập dữ liệu thật. Kiểm thử dùng tài khoản và số dư mẫu.

## Giao phát triển

- Claude Code mở nhánh Day 2 từ main v.82. Ưu tiên bảng số dư và sổ cái riêng. Máy khách chỉ đọc ví của mình. Việc cấp Sao qua luồng máy chủ kiểm tra được nguồn, ghi số dư và sổ cái trong cùng một giao dịch.
- Tách bản sao hồ sơ cũ khỏi ví mới. Khi thiết bị cũ đồng bộ lần nữa hoặc khi người dùng đăng nhập trên máy khác, dữ liệu tiến độ vẫn lấy theo luồng cũ nhưng số dư ví mới giữ nguyên. Chưa bật các nguồn thưởng đang chờ quyết định trong Master Plan.
- Antigravity kiểm thử bằng hồ sơ mẫu trên bản xem trước. Chạy đăng nhập, khôi phục trên hai hồ sơ trình duyệt, chuyển tài khoản, tải lại và mất mạng khi đồng bộ. Ghi trình duyệt, phiên bản, bước tái hiện và số dư hiển thị trước/sau. Không dùng tài khoản người chơi thật.

## Tiêu chí nghiệm thu

| Tình huống | Kết quả cần đạt |
|---|---|
| Khôi phục bản sao v.82 | Đồ đang sở hữu, trang bị và tiến độ khớp với bản sao. Cỡ nút giữ theo máy đích. |
| Thiết bị cũ tải lên sau khi có ví mới | Số dư đã xác nhận trên máy chủ không đổi. |
| Nhận lại cùng một phần thưởng sau mất mạng | Một dòng sổ cái và một lần cộng Sao. Hai yêu cầu báo cùng kết quả đã ghi. |
| Hai giao dịch hợp lệ cùng lúc | Số dư cuối bằng số dư đầu cộng tổng thay đổi hợp lệ. Số dư và sổ cái khớp. |
| Giao dịch gặp lỗi giữa chừng | Số dư và sổ cái cùng hoàn tác. Có thể gửi lại sau khi kết nối phục hồi. |
| Chuyển hoặc khôi phục tài khoản khác | Chỉ nhìn thấy ví và hồ sơ của tài khoản đã đăng nhập. Dữ liệu máy cũ vẫn có bản sao để khôi phục. |

Hai bài kiểm thử mẫu ở src/game.test.cjs hiện khóa hành vi sao lưu và khôi phục của v.82. Các tình huống ví và đồng thời cần chạy tiếp trên Supabase thử nghiệm sau khi có bảng và hàm giao dịch.
