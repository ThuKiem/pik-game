# Claude · RESULT

Cập nhật: 2026-12-18 14:35 (+07:00). Main `009df4c`. Không có việc dở trên máy khác.

Mã việc | trạng thái | nhánh | SHA gốc → SHA mới | PR | test | giới hạn hoặc yêu cầu kiểm
---|---|---|---|---|---|---
L1 | đã gộp | claude/luat-rally-doi | be6bd0f → 7e93e99 | #126 | shared 48/48, server 142/142, kiem-game 142/142, so v77: 986/4000 trận khác, đều nhóm Nhanh đôi | chưa kiểm Online đôi trên máy chủ thật
L2 | chờ Codex kiểm | claude/luat-phan-quyet | 009df4c → 046d113 | #127 | CI 6/6, Preview https://914dbd42.pik-game.pages.dev; shared+game 54/54, kiem-game 142/142, server 146 (ca san-3d-game chập chờn 1 lần lúc chạy cả bộ, 0/5 khi chạy riêng, CI đạt); mô phỏng 12 trận cùng hạt giống: phân bố lỗi như main, 0 lỗi oan | xem mục L2 bên dưới
L2b (trúng người, 10.C.3) | chưa làm, chờ thứ tự | — | — | — | — | không nằm trong #127; cần mô hình thân người ở cả game và máy chủ
L3 | chờ L2 gộp | claude/luat-luoi (chưa tạo) | — | — | — | Codex kiểm physics.ts và bản dựng
L4 đo | xong, chờ Trung chọn | chỉ đo, không có nhánh mã | đo trên 009df4c, hạt giống 900–923 | — | 4.872 quả, 24 trận đơn | báo cáo #125 issuecomment-7833172743; đề xuất A+B; chưa đổi thông số

## L2 · phạm vi #127 (để Codex kiểm)
- Có: vạch theo mép bóng (`ballIn`); giao chạm vạch bếp là hỏng, chạm vạch giữa là trong (`serveIn`); bếp theo chân bằng `touchesKitchen` (FOOT_REACH 0,15 m), gồm cả 11.A.3; đà sau vô lê 0,8 s (11.A.2) ở game offline, máy chủ đơn và đôi; game offline phạt hai lần nảy (10.A) như máy chủ.
- **Chưa có trong #127: bóng trúng người (10.C.3).** TASK.md có liệt kê mục này. Đề nghị tách thành L2b sau L3, hoặc Codex chỉ định thứ tự khác.
- Giới hạn: đà chỉ xét khi bóng còn sống; chưa xét đà chạm đồng đội; chân ước lượng từ tâm người; chưa thử tự lái bằng cần điều khiển trên trình duyệt (đã kiểm phía máy chủ).
- Ca kiểm gợi ý: tắt hỗ trợ chạy, tự lái vô lê sát vạch bếp rồi chạy tiếp → "Lỗi đà vào bếp"; bật hỗ trợ chạy → nhân vật dừng ngoài bếp.

## Cần quyết định
- L4: Trung chọn A+B (đề xuất), A+B+C hay phương án khác.
- L2b: thứ tự so với L3.
