# Bàn giao Mr.Pick • codex/mr-pick

Mốc gốc 10a6367. Người dùng duyệt ngoại hình 09 Mr.Pick và yêu cầu cân bằng trước khi dựng 3D. Không gộp main. Dùng bản sao Minh cho thử nghiệm, không bật nhân vật trên site. Mẫu đã duyệt lưu tại outputs/Pik-09-Mr.Pick.png trong phiên gốc.
 
- Đã chạy node --test src/game.test.cjs, đạt 12/12 trước khi sửa.
- Đang kiểm tra trình mô phỏng scripts/mo-phong-nhan-vat.mjs. Trận đầu có thể chạy khi trang chưa khởi tạo xong, dẫn tới 11 quả giao không trả được. Loại đợt thăm dò, chờ khởi tạo hoàn tất trước khi lấy số.
- Lịch dự kiến 336 đối chứng, 480 tắt và 480 bật Soft Reset, 320 đôi, 384 xác nhận với seed mới. Đấu hai chiều, mức Khó, luật Chuẩn và Nhanh.
- A 1.06/0.96/0.96/1.25, B 1.04/0.99/0.94/1.30, C 1.08/0.93/0.98/1.35 theo reach/speed/power/win. Mục tiêu 48–52% thắng. Chưa chốt thông số.
- Tiếp theo tạo trình chạy có lưu từng trận, thử trên Chrome ẩn, lưu dữ liệu cùng mã nguồn và cập nhật tài liệu này.
