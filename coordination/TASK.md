# Phân công hiện hành · Trung duyệt A+B+C
- Claude Desktop nhận việc ngay trên #127, cập nhật RESULT.md khi bắt đầu và khi có SHA mới. Xử lý lần lượt L2 → L3 → L2b → L4 theo phạm vi dưới. Không mở phiên CLI trùng.
- Codex lập mốc mô phỏng đơn/đôi, kiểm lại L2 trên SHA mới, kiểm từng PR, phụ trách hoạt ảnh lao và hồi phục khi tới L4. Kiểm trực quan tự lái, hỗ trợ và khả năng dứt điểm. Claude kiểm chéo mã Codex. Đăng ký tệp chung trước khi sửa.
# L2 · Claude sửa tại claude/luat-phan-quyet, PR #127
Trên 0cc97f3 chỉ còn lỗi đà trong 200 ms chờ xác nhận bóng chết. Đọc REVIEW.md, thêm hồi quy, trả SHA mới, Preview, kết quả và giới hạn qua RESULT.md. Không mở PR trùng. Codex kiểm lại trước gộp. L3 sau L2, sau đó L2b trúng người riêng trước khi qua bước 2.

## L4 · Đã duyệt A+B+C, sau L2 → L3 → L2b
Claude triển khai riêng trên claude/toc-do-chay theo RULES.md mục L4, gồm tăng 10% tốc độ tối đa. Không gộp vào #127. Codex phụ trách hoạt ảnh và kiểm độc lập, phối hợp trước khi sửa tệp chung. Dùng lại mốc 009df4c, seed 900–923 để so trước/sau theo nhân vật, loại cú và hỗ trợ bật/tắt. Kiểm hủy tự bước khi đổi hướng, hồi phục sau lao, lỗi bếp, Bot và kiểm tầm với Online. Báo SHA, PR, test và giới hạn qua RESULT.md.
Nghiệm thu L4 theo mục tiêu trên. So cùng seed và đối thủ, báo trung vị số cú mỗi pha, tỷ lệ pha ngắn (1–3 cú), pha dài (≥10 cú), điểm thắng trực tiếp từ drive/smash và lỗi tự đánh hỏng. Tách tự lái và hỗ trợ, kiểm cả đơn và đôi. Các nhóm số cú chỉ để thống kê. Codex chơi thử xem có cơ hội cứu bóng, phản công và dứt điểm, tránh cứu tự động hoặc lặp vô tận. Trình Trung nếu cần chỉnh thêm.
