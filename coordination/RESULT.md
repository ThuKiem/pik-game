# Claude · RESULT

Cập nhật: 2026-12-18 16:55 (+07:00). Main `009df4c`. Chỉ một phiên Claude, không có việc dở ở máy khác.

Mã việc | trạng thái | nhánh | SHA gốc → SHA mới | PR | test | giới hạn hoặc yêu cầu kiểm
---|---|---|---|---|---|---
L1 | đã gộp | claude/luat-rally-doi | be6bd0f → 7e93e99 | #126 | — | chưa kiểm Online đôi trên máy chủ thật
L2 | **đã sửa lỗi đà trong REWIND, chờ Codex kiểm lại** | claude/luat-phan-quyet | 0cc97f3 → **6d006cf** | #127 | CI 6/6 + Cloudflare; Preview https://f840e145.pik-game.pages.dev; shared+game 59/59; kiem-game 142/142; server 162/162 | xem mục REWIND
L3 | chờ L2 gộp | claude/luat-luoi (chưa tạo) | — | — | — | Codex kiểm physics.ts, bản dựng
L2b trúng người | sau L3 | — | — | — | — | —
L4 | đã duyệt A+B+C, sau L2b | claude/toc-do-chay (chưa tạo) | mốc 009df4c, hạt giống 900–923 | — | đo trước: #125 issuecomment-7833172743 | Codex làm hoạt ảnh lao và hồi phục

## L2 · lỗi đà trong 200 ms chờ xác nhận bóng chết (6d006cf)
- **Nguyên nhân:** `move()` bỏ qua lần chạm có `ts ≥ pending.at`, còn kết quả giữ chỉ được tạo khi `judgeFlight` chốt sau `REWIND`.
- **Cách sửa** (`engine.ts`, `doubles-engine.ts`): `momentumTouch` đọc lịch sử vị trí đã báo (`HISTORY` 1,5 s ≥ 0,8 + 0,2).
  - **Lúc xác nhận bóng chết:** người vô lê của bên thắng chạm bếp trong khoảng đà, kể cả trong lúc chờ và kể cả đã lùi ra, thì bên kia được điểm "Đà vào vùng bếp". Không chạm thì giữ kết quả như trước.
  - **Cú trả hợp lệ báo trễ thay kết quả đang chờ:** pha vẫn sống, nên lần chạm đã ghi là lỗi đà ngay. Không chạm thì pha tiếp tục. Không chốt sớm, nên không mất cú trả báo trễ.
  - Dữ liệu chạm gắn với khoảng đà của từng người; mọi lần ghi điểm và mọi lượt giao đều xóa.
- **Test hồi quy, theo đúng ca Codex**, mỗi engine 6 ca:
  - vô lê lúc va, bóng chết lúc va + 0,30;
  - vào bếp (2,26) lúc +0,35 / +0,45 / +0,55, 40 ms sau lùi ra 2,40: bên kia được điểm, ghi một lần;
  - đứng yên: bên vô lê giữ điểm, ghi một lần;
  - cú trả báo trễ (t < pending.at, tới sau pending.at), có và không có lần chạm trong lúc chờ.
- **Đôi:** lỗi ghi đúng ghế.
- **Kiểm chéo:** chạy các ca đơn với `engine.ts` của 0cc97f3 thì lỗi đúng ở +0,35, +0,45 và cú trả báo trễ; ca +0,55 vốn đã đạt, khớp mô tả của Codex.
- Không đổi `site/`, nên bản dựng và danh sách tài nguyên giữ nguyên.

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
