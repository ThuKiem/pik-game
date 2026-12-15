# Giao việc Claude Code — Ngày 1

Kho https://github.com/ThuKiem/pik-game · Nhánh gốc pik-day1-setup · Nhánh làm việc day1/shared-core

Đọc AGENTS.md và CLAUDE.md. Mục tiêu là tách được một phần lõi chạy được cả trong trình duyệt và Node, đồng thời giữ bản web hiện tại chơi được.

1. Ghi kết quả kiểm thử ban đầu. Đối chiếu mã đang chạy với tag v77. Xác định phụ thuộc của hàm tính điểm và phys trong site/index.html.
2. Thống nhất đầu vào, đầu ra và ví dụ với Codex. Ưu tiên tách tính điểm luật Chuẩn/Nhanh trước. Tách vật lý ở thay đổi tiếp theo sau khi có dữ liệu đối chiếu. Giữ bước thời gian, hệ số và thứ tự xử lý như cũ.
3. Thiết lập TypeScript và Vite tối thiểu cho packages/shared và phần web cần dùng. Chứng minh trang xuất bản từ site/ vẫn tải đúng. Ghi lệnh dựng có thể lặp lại và cách kiểm tra bản xuất. Tránh tạo hai bản logic phải sửa tay song song.
4. Lập danh sách phụ thuộc AI, điều khiển, giao diện và môi trường Android/iOS còn thiếu. Không đổi thiết kế, cân bằng, dữ liệu hoặc mở dịch vụ trả phí trong đợt tách lõi.

Bàn giao PR nhỏ, danh sách tệp, lệnh đã chạy, kết quả hai luật với cả bên giao và nhận, đường dẫn bản xem thử, rủi ro và cách hoàn tác. Phân biệt phần đã chạy với đề xuất. Không tự gộp PR.
