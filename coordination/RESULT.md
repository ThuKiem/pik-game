# Claude · RESULT

Cập nhật: 2026-12-18 16:15 (+07:00). Main `009df4c`. Chỉ một phiên Claude, không có việc dở ở máy khác.

Mã việc | trạng thái | nhánh | SHA gốc → SHA mới | PR | test | giới hạn hoặc yêu cầu kiểm
---|---|---|---|---|---|---
L1 | đã gộp | claude/luat-rally-doi | be6bd0f → 7e93e99 | #126 | — | chưa kiểm Online đôi trên máy chủ thật
L2 | **đã sửa theo REVIEW, chờ Codex kiểm lại** | claude/luat-phan-quyet | 046d113 → **0cc97f3** | #127 | CI 6/6 + Cloudflare; Preview https://0946c13c.pik-game.pages.dev; shared+game 59/59; kiem-game 142/142; server 150/150; trình duyệt 4 ca đà; mô phỏng 12 trận cùng hạt giống không lỗi oan | xem dưới
L3 | chờ L2 gộp | claude/luat-luoi (chưa tạo) | — | — | — | Codex kiểm physics.ts, bản dựng
L2b trúng người | sau L3 | — | — | — | — | —
L4 | đã duyệt A+B+C, sau L2b | claude/toc-do-chay (chưa tạo) | mốc 009df4c, hạt giống 900–923 | — | đo trước: #125 issuecomment-7833172743 | Codex làm hoạt ảnh lao và hồi phục

## L2 · sửa theo REVIEW.md (0cc97f3)
1. **Quy ước biên chung, đúng bằng ngưỡng là chạm.**
   - `serveFault` / `serveIn`: `|z| ≤ K + bán kính bóng` là chạm vạch bếp, tức hỏng. Ca của Codex `serveX=1, x=-1, z=-(K+LINE_MARGIN)` nay trả false.
   - `touchesKitchen`: `|z| ≤ K + FOOT_REACH` là chạm bếp. Ca `±(K+FOOT_REACH)` nay trả true.
   - Chỗ dừng tự động `KITCHEN_STOP` = `K + FOOT_REACH + 1 cm` (`site/index.html`, bước di chuyển).
   - **Test mới** (`luat.test.mjs`): đúng ngưỡng và ±1 mm cho vạch biên/cuối, vạch bếp khi giao, vạch giữa và chân; hai phía sân, cả hai bên giao.
2. **Bài tập giao dùng chung `serveFault` với trận.**
   - Áp cho bài người giao (giữ lý do "Ra ngoài", "Rơi vào bếp", "Sai ô giao") và nhánh "Máy giao hỏng".
   - Test đối chiếu hai ca của Codex: (0.0185, -4) hợp lệ ở cả trận và bài tập; (-1, -2.15) hỏng ở cả hai.
3. **Đà sau khi bóng chết (11.A.2).**
   - **Cơ chế:** pha kết thúc mà bên thắng có người vừa vô lê còn trong 0,8 s thì giữ kết quả. Chân chạm bếp trước khi hết khoảng thì bên kia được điểm "Đà vào vùng bếp"; không thì chốt kết quả cũ. Mỗi pha chỉ một sự kiện `point`.
   - **Máy chủ** (đơn `engine.ts`, đôi `doubles-engine.ts`): chốt sau `until + REWIND` để nhận vị trí báo trễ.
   - **Game offline:** chỉ giữ khi người đó đang tự lái; người do game tự chạy không thể phạm lỗi đà.
   - **Test máy chủ đơn**, dựng pha thật: bên 1 vô lê, bên 0 vô lê trong bếp. Đứng yên thì 1 điểm cho bên 1, chốt sau khoảng đà; bước vào thì 1 điểm cho bên 0 "Đà vào vùng bếp".
   - **Test máy chủ đôi:** cùng hai nhánh, lỗi ghi đúng ghế.
4. **Trình duyệt** (Chromium, game offline, trang thật, chèn móc lúc phục vụ):
   - A. Tự lái bằng phím, bóng sống: lỗi đà.
   - B. Hỗ trợ chạy, lao về lưới 4 m/s: dừng ở 2,29 m (`KITCHEN_STOP`), không lỗi.
   - C. Tự lái, bóng đã chết rồi bước vào bếp: giữ kết quả, rồi máy được điểm (đổi giao), chỉ ghi một lần, không đếm "Ra ngoài".
   - D. Tự lái, bóng đã chết, đứng yên: sau 0,8 s, bạn +1, đúng một lần.
   - 0 lỗi trang.
5. **Mô phỏng** 12 trận cùng hạt giống (người giả lập + máy, Dễ/Vừa/Khó/Pro, Chuẩn/Nhanh, đôi): phân bố lỗi như lần trước và như main, 0 lỗi đà / chưa nảy / vô lê trong bếp, 0 lỗi trang.

## Giới hạn còn lại
- Điểm của pha mà bên thắng vừa vô lê công bố chậm nhất 0,8 s (máy chủ cộng thêm `REWIND`).
- Chưa xét đà chạm đồng đội trong bếp. Chân ước lượng từ tâm người.
- Kiểm trên trình duyệt mới bằng phím, chưa thử cần điều khiển cảm ứng trên máy thật.
- Bóng trúng người làm ở L2b; bóng sượt lưới ở L3.
