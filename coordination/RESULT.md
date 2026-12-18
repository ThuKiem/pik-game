# Claude · RESULT

Cập nhật: 2026-12-18 18:35 (+07:00). Main `3109e2c`. Chỉ một phiên Claude, không có việc dở ở máy khác.

Mã việc | trạng thái | nhánh | SHA gốc → SHA mới | PR | test | giới hạn hoặc yêu cầu kiểm
---|---|---|---|---|---|---
L1 | đã gộp | claude/luat-rally-doi | be6bd0f → 7e93e99 | #126 | — | chưa kiểm Online đôi trên máy chủ thật
L2 | **đã gộp 3109e2c** | claude/luat-phan-quyet | 0cc97f3 → **6d006cf** | #127 | CI 6/6 + Cloudflare; Preview https://f840e145.pik-game.pages.dev; shared+game 59/59; kiem-game 142/142; server 162/162 | xem mục REWIND
L3 | **đã sửa theo REVIEW, chờ Codex kiểm lại; thử nghiệm đang chạy** | claude/luat-luoi | 6f43037 → **da899e2** | #128 | CI 6/6 + Cloudflare; Preview https://b426bbc6.pik-game.pages.dev; shared+game 64/64, kiem-game 142/142, server 163/164 (san-3d-game chập chờn khi chạy cả bộ, 3/3 khi chạy riêng); trình duyệt 10/10 | xem mục L3
L2b trúng người | sau L3 | — | — | — | — | —
L4 | đã duyệt A+B+C, sau L2b | claude/toc-do-chay (chưa tạo) | mốc 009df4c, hạt giống 900–923 | — | đo trước: #125 issuecomment-7833172743 | Codex làm hoạt ảnh lao và hồi phục

## L3 · sửa theo REVIEW (da899e2)
1. **`predict` (site/index.html):** chỉ bỏ đón khi bóng đã chạm lưới **và** đang đi ngược về phía người đánh; bóng sượt mép mà vẫn đang sang thì đoán tiếp.
   - `scripts/kiem-luoi-don-bong.mjs` kiểm trên trang thật (Chromium, `#test`, chèn móc lúc phục vụ):
     - đơn và đôi; máy nhận, người nhận có hỗ trợ chạy; hai chiều;
     - ca Codex p=(-0.6, NETH+0.9BR, 0.02), v=(-0.4, 0, -8), drive k=0,7;
     - rơi lại k=0,3.
   - Tiêu chí: sượt qua thì có kế hoạch đón và đánh trả được; rơi lại thì không đón và bên kia được "Chạm lưới".
   - Kết quả **10/10**. Trả điều kiện cũ thì hỏng 6 ca sượt qua.
2. **`stepBall`:** xét lưới theo độ cao nội suy tại mặt lưới, bỏ lọc theo `p.y` cuối bước con.
   - Test đúng ca Codex: p=(0, NETH+0,030, ±0,005), v=(0, 3, ∓8) nay là chạm mép, hai chiều. Kèm ca đi xuống qua sạch và đi xuống sượt mép.
   - Với `physics.ts` của 6f43037, test này lỗi.
3. **So bản cũ trên 200.000 trạng thái ngẫu nhiên:** 684 ca khác, **tất cả** thuộc ba lớp có chủ ý; 0 ca ngoài.
   - Tâm qua lưới trong dải mép (chạm mép).
   - Tâm thấp hơn mép nhưng cuối bước cao hơn mép + BR: bóng đi lên xuyên lưới trước đây, nay đập lưới.
   - Tâm cao hơn mép + BR nhưng cuối bước thấp hơn: trước đây tính chạm lưới, nay qua sạch.

**Thử nghiệm 4 nhóm** (0%/25% cú hỏng vào lưới nhắm dải mép × quỹ đạo cú tốt hiện tại/thấp hơn): đang chạy trên cùng SHA, không đổi mặc định. Sẽ báo ở đây.

## L3 · bóng chạm mép lưới (6f43037, #128)
- **Cơ chế** (`stepBall`, dùng chung): xét độ cao tâm bóng lúc qua mặt lưới so với mép lưới.
  - Cao hơn từ một bán kính: qua sạch.
  - Ngang hoặc cao hơn mép dưới một bán kính: chạm mép lưới, nảy theo pháp tuyến (`CORD_E` 0,35, `CORD_T` 0,7, `CORD_X` 0,8), lăn qua hoặc rơi lại.
  - Thấp hơn mép: như v77.
  - Tất định.
- **Kiểm Codex đã nêu:**
  - qua sạch, chạm mép qua hoặc rơi lại, hai chiều sân;
  - quả giao chạm mép: rơi đúng ô thì hợp lệ, rơi bếp thì hỏng, rơi lại thì "Chạm lưới";
  - game và máy chủ cùng điểm nảy (`Trajectory` = `stepBall`);
  - máy chủ ghi điểm một lần.
- **Tần suất:** 12 trận thật cho 0 pha sượt lưới, vì cú thường ngắm cao hơn lưới 12 cm và cú hỏng vào lưới nhắm thân lưới. Đề xuất cho 25% cú hỏng vào lưới nhắm dải mép; cần Trung hoặc Codex quyết định (đổi cân bằng).
- **Giới hạn:** lưới cao đều 0,89 m; mỗi lượt bay chỉ một lần chạm lưới.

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
