# Thử đánh đôi 3D trên máy phát triển

Chạy npm ci ở gốc dự án. Trong PowerShell đặt $env:PIK_2V2='1' rồi chạy npm run thu:xep-hang -w @pik/server. Mở http://localhost:8770/#acclocal,xhlocal,doi trong bốn hồ sơ trình duyệt riêng. Dùng tài khoản an, binh, dung, ha với đuôi @pik.test và mật khẩu thử in ở terminal.

1. Vào Xếp hạng, đăng nhập và chọn Đánh đôi 2v2. Thử tìm rồi hủy trước khi đủ người, sau đó vào lại.
2. Cả bốn chọn cùng chế độ và tìm trận. Kiểm tra mỗi người ở nửa sân gần, tên người giao sáng, tín hiệu chỉ tới đồng đội. Thử ngắt mạng một máy và nối lại.
3. So bảng cuối trận với tranDoi tại http://localhost:8770/__thu/ket-qua. Chỉ xếp hạng đủ bốn người thật mới tính MMR. Ví tài khoản nhận số dư và phiên bản từ máy chủ. Không cộng lại trên máy khách.

Máy thử lưu dữ liệu trong bộ nhớ đến khi tắt. Mô phỏng trần Sao chung với 1v1, chưa thay thế kiểm thử điều kiện thưởng trên PostgreSQL. Không dùng tài khoản thật. Không mở giao diện này trên trang phát hành.
