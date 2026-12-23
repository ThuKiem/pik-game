# Đầu mới của Lan

Dùng trong PR này. Thân, xương và mặt nạ trang phục giữ nguyên, chỉ thay đầu và tóc.

- Ảnh ba góc: Gemini, tài khoản của Trung, 23/12/2026.
- `lan-dau-v1.glb`: Tripo Smart Mesh P2.0, gói miễn phí nên là mô hình công khai. Dựng lại bằng gói trả phí trước khi mở bán.
- `ghep.py`: ghép đầu vào `lan-goc.glb` (Lan cũ), ra `lan-moi.glb`, rồi chép thành `site/lan.glb`. Cần numpy, scipy, opencv, pillow và gói node meshoptimizer. Chạy tại gốc kho.
- Đo trong game: sáu điểm chạm lệch tối đa 0,03 mm. 18.597 tam giác (bản cũ 19.504), 1,025 MB (bản cũ 1,126 MB).
- Còn lại: thử điện thoại thật và đấu mạng hai máy.
