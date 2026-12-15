# Ngày 2 — Tài khoản và ví Sao

Bản v.82 lưu Sao trong pik_wallet trên máy. Đồng bộ hiện chép giá trị đó vào pik_profile.data, một trường mà chính chủ tài khoản có quyền cập nhật. Ví trên máy chủ được khởi tạo riêng khi chuyển đổi.

## Quyết định về Sao cũ

Trung đã chốt ví máy chủ bắt đầu từ **0 Sao**. Bỏ số dư cũ, giữ đồ đã sở hữu, trang bị và tiến độ. Áp dụng khi kích hoạt hệ thống ví mới. Kiểm thử bằng tài khoản mẫu trước khi triển khai.

## Giao phát triển

- Claude Code mở nhánh Day 2 từ main v.82. Ưu tiên bảng số dư và sổ cái riêng. Máy khách chỉ đọc ví của mình. Việc cấp Sao qua luồng máy chủ kiểm tra được nguồn, ghi số dư và sổ cái trong cùng một giao dịch.
- Khởi tạo ví từ 0 một lần cho mỗi tài khoản. Dữ liệu tiến độ cũ vẫn được khôi phục, còn pik_wallet của v.82 không tham gia tính số dư mới. Tải lại, đổi máy hoặc đồng bộ lại sau khi ví đã có Sao phải giữ nguyên số dư trên máy chủ.
- Antigravity kiểm thử bằng hồ sơ mẫu trên bản xem trước. Chạy đăng nhập, khôi phục trên hai hồ sơ trình duyệt, chuyển tài khoản, tải lại và mất mạng khi đồng bộ. Ghi trình duyệt, phiên bản, bước tái hiện và số dư hiển thị trước/sau. Không dùng tài khoản người chơi thật.

## Tiêu chí nghiệm thu

| Tình huống | Kết quả cần đạt |
|---|---|
| Khôi phục bản sao v.82 | Đồ đang sở hữu, trang bị và tiến độ khớp với bản sao. Cỡ nút giữ theo máy đích. |
| Chuyển tài khoản mẫu có 312 Sao cũ | Ví máy chủ mở ở 0 Sao. Đồ, trang bị và tiến độ giữ nguyên. |
| Thiết bị cũ tải lên sau khi ví đã nhận Sao mới | Ví giữ đúng số dư đã xác nhận. Sao cũ không quay lại và ví không bị đưa về 0 lần nữa. |
| Nhận lại cùng một phần thưởng sau mất mạng | Một dòng sổ cái và một lần cộng Sao. Hai yêu cầu báo cùng kết quả đã ghi. |
| Hai giao dịch hợp lệ cùng lúc | Số dư cuối bằng số dư đầu cộng tổng thay đổi hợp lệ. Số dư và sổ cái khớp. |
| Giao dịch gặp lỗi giữa chừng | Số dư và sổ cái cùng hoàn tác. Có thể gửi lại sau khi kết nối phục hồi. |
| Chuyển hoặc khôi phục tài khoản khác | Chỉ nhìn thấy ví và hồ sơ của tài khoản đã đăng nhập. Dữ liệu máy cũ vẫn có bản sao để khôi phục. |

Hai bài kiểm thử mẫu ở src/game.test.cjs hiện khóa hành vi sao lưu và khôi phục của v.82. Các tình huống ví và đồng thời cần chạy tiếp trên Supabase thử nghiệm sau khi có bảng và hàm giao dịch.
