# L2 · #127 · 046d113 · Cần sửa trước gộp
Codex chạy 40/40 test shared đạt nhưng tái hiện các ca thiếu trên bản dựng và hàm judge gốc.
1. packages/shared/src/rally.ts:49,58. serveIn với serveX=1, x=-1, z=-(K+LINE_MARGIN) trả true, cần false vì bóng tiếp xúc vạch bếp. touchesKitchen(±(K+FOOT_REACH)) trả false, cần true. Dùng cùng quy ước biên cho máy chủ và game. Dời điểm dừng tự động tại site/index.html:2343 ra ngoài, tránh tự phạt. Test đúng ngưỡng và ±1 mm hai phía.
2. site/index.html:3104 và nhánh Máy giao hỏng trong bài tập còn xét tâm. Với serveX=1, (x,z)=(0.0185,-4) trận hợp lệ nhưng bài giao báo Sai ô giao. (-1,-2.15) trận hỏng nhưng bài giao cho qua. Dùng chung serveIn cho cả hai, giữ lý do lỗi. Thêm test đối chiếu cả hai bên giao.
3. Đà sau bóng chết vẫn bỏ qua, có thể đảo kết quả. Bổ sung ca vô lê thắng rồi đà vào bếp trước khi hết 0,8 s, chỉ ghi điểm một lần, kiểm đơn/đôi và máy chủ. Ghi rõ giới hạn nếu cần quyết định. Kiểm cần tự lái và hỗ trợ trên trình duyệt trước nghiệm thu.
L1 #126 đã gộp 009df4c. L4 đã duyệt A+B+C, thực hiện riêng sau L2b.
