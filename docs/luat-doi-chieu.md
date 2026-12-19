# Luật PIK! đối chiếu USA Pickleball 2026

**Nguồn:** USA Pickleball 2026 Official Rulebook. Bảng đối chiếu đầy đủ ở #125. Trung đã chốt ngày 18/12/2026: luật đúng là **mặc định**, không tách chế độ riêng.

## Đã áp dụng

| Luật | Điều | Cách game xét | Ở đâu |
|---|---|---|---|
| Bóng chạm vạch là trong | 3.A.4.f, 8.E | Mép bóng: tâm cách vùng sân không quá bán kính bóng (`LINE_MARGIN = BR`); đúng bằng là chạm | `ballIn`, `callBounce` |
| Quả giao chạm vạch bếp là hỏng | 8.C | Tâm phải qua mép vạch bếp **hơn** một bán kính bóng; đúng bằng là chạm vạch, hỏng | `serveFault`, `serveIn` (trận và bài tập giao) |
| Vạch giữa thuộc ô giao | 7.E | Bóng chạm vạch giữa (lệch sang ô kia không quá bán kính) là trong | `serveFault`, `serveIn` |
| Luật hai lần nảy | 10.A | Vô lê quả giao hoặc quả trả giao là lỗi "Đánh bóng chưa nảy". Người do game tự chạy vẫn không chọn vô lê hai quả này (`predict`, `planContact`). | `hitBall`, máy chủ `hit()` |
| Chân chạm bếp hoặc vạch bếp khi vô lê | 11.A.1 | Tâm người cách mép vạch bếp **không quá** `FOOT_REACH = 0,15 m`; đúng bằng là chạm | `touchesKitchen` |
| Ra hẳn khỏi bếp mới được vô lê lại | 11.A.3 | Cùng mốc trên: cả hai chân ở sau vạch | `touchesKitchen`, `VOLLEY_STAND` |
| Đà sau vô lê | 11.A.2 | Trong `MOMENTUM_WINDOW = 0,8 s` sau cú vô lê mà chân chạm bếp là lỗi "Đà vào vùng bếp". Người tự lái (cần điều khiển, phím, máy kia lái) bị phạt. Người do game tự chạy (hỗ trợ chạy, máy) dừng ở `KITCHEN_STOP` (ngoài bếp 1 cm). **Tính cả khi bóng đã chết:** pha kết thúc mà bên thắng có người vừa vô lê còn trong khoảng đà thì giữ kết quả tới hết khoảng đó (máy chủ cộng thêm `REWIND` cho vị trí báo trễ). Chân chạm bếp thì bên kia được điểm; không thì chốt kết quả cũ. Mỗi pha chỉ ghi điểm một lần. Game offline chỉ giữ khi người đó đang tự lái. | `index.html` (`point`, bước di chuyển), máy chủ `award()` / `move()` / `advance()` |
| Bóng chạm lưới vẫn sống, kể cả quả giao | 13.A, 7.E | Độ cao tâm bóng lúc qua mặt lưới so với mép lưới: cao hơn từ một bán kính thì qua sạch; ngang hoặc cao hơn mép dưới một bán kính thì **chạm mép lưới**, nảy theo pháp tuyến (`CORD_E` 0,35, `CORD_T` 0,7, `CORD_X` 0,8) nên lăn qua hoặc rơi lại; thấp hơn mép thì đập mặt lưới, rơi lại như v77. Quả giao sượt lưới xét theo điểm rơi như quả thường. | `stepBall` (`physics.ts`), game và máy chủ dùng chung |
| Độ cao vượt lưới tối thiểu của cú tốt (không phải luật, là cách đánh) | — | Cấu hình C (Trung chốt 19/12/2026 sau thử 600 trận, #131): drive, smash 2–5 cm; slice 5–8 cm; dink, drop, lob, giao bóng, short 12 cm. Mỗi cú lấy một số từ nguồn ngẫu nhiên riêng. Dưới bán kính bóng thì bóng sượt mép lưới, khoảng 1,7–2,3 lần mỗi trận khi người chơi, 0,7–0,9 với Bot máy chủ | `shotClr`, `CLR_DEFAULT`; máy chủ `clrRand`, game `clrRng` |
| Bóng trúng người | 10.C.3 | Bóng còn sống chạm thân người (trụ đứng bán kính `BODY_R = 0,12 m`, cao theo nhân vật, máy chủ dùng `BODY_H = 1,7 m`, xét theo mép bóng) thì đội người đó mất pha "Trúng người", trước hay sau khi nảy, kể cả đồng đội của người vừa đánh. Bóng đã chết (nảy ra ngoài, nảy 2 lần) thì không xét. Người vừa đánh không tính trong `BODY_GRACE = 0,25 s`; đang vung mà bóng chạm thân trong `BODY_TOL = 0,05 s` trước lúc vợt chạm thì tính là chạm vợt. Máy, người bật Hỗ trợ chạy và người không phải đánh quả đó tự né ngang khỏi đường bóng; người tự lái phải tự tránh | `bodyCross`, `pathHits`, `dodgeSpot`; trọng tài xét sau `REWIND` theo lịch sử vị trí |
| Lượt giao luật Nhanh đánh đôi | 14.A.4, 5.B.3 | Bên nhận ghi điểm thì đổi ô theo điểm đội, người ô phải giao | `scorePoint` (#126) |

Game offline, trận 2 máy và máy chủ Online (đơn và đôi) dùng chung các hàm trong `packages/shared/src/rally.ts`.

## Giới hạn đã biết
- **Đà sau vô lê khi bóng đã chết:** điểm của pha công bố chậm nhất khoảng 0,8 s, cộng `REWIND` trên máy chủ, vì phải chờ hết khoảng đà. Sự kiện `point` vẫn chỉ gửi một lần nên không đổi giao thức.
- **Đà chạm đồng đội trong bếp (11.A.2):** chưa xét.
- **Bóng trúng người (10.C.3):** thân người là một trụ đứng, không có tay, vai hay hình nhân vật thật; tay cầm vợt và vợt không tách khỏi thân mà xử bằng `BODY_TOL`. Máy chủ không biết nhân vật nên mọi người cao 1,7 m. Người chơi máy trên máy chủ khi bỏ bóng (`skip`) không né.
- **Bóng sượt lưới:** trong trận hiện gần như không xảy ra. Cú đánh thường ngắm cao hơn lưới 12 cm, còn cú hỏng vào lưới nhắm thân lưới (0,3–0,6 m). Muốn có pha sượt lưới thì phải cho một phần cú hỏng vào lưới nhắm dải mép; việc này đổi cân bằng nên chờ quyết định.
- **Vị trí người chơi:** game và máy chủ chỉ có tâm người, nên chân được ước lượng bằng `FOOT_REACH` chứ không lấy từ xương bàn chân.
