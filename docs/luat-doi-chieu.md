# Luật PIK! đối chiếu USA Pickleball 2026

**Nguồn:** USA Pickleball 2026 Official Rulebook. Bảng đối chiếu đầy đủ ở #125. Trung đã chốt ngày 18/12/2026: luật đúng là **mặc định**, không tách chế độ riêng.

## Đã áp dụng

| Luật | Điều | Cách game xét | Ở đâu |
|---|---|---|---|
| Bóng chạm vạch là trong | 3.A.4.f, 8.E | Mép bóng: tâm cách vùng sân không quá bán kính bóng (`LINE_MARGIN = BR`) | `ballIn`, `callBounce` |
| Quả giao chạm vạch bếp là hỏng | 8.C | Tâm phải qua vạch bếp hơn một bán kính bóng | `serveIn` |
| Vạch giữa thuộc ô giao | 7.E | Bóng chạm vạch giữa (lệch sang ô kia không quá bán kính) là trong | `serveIn` |
| Luật hai lần nảy | 10.A | Vô lê quả giao hoặc quả trả giao là lỗi "Đánh bóng chưa nảy". Người do game tự chạy vẫn không chọn vô lê hai quả này (`predict`, `planContact`). | `hitBall`, máy chủ `hit()` |
| Chân chạm bếp hoặc vạch bếp khi vô lê | 11.A.1 | Tâm người cộng `FOOT_REACH = 0,15 m` | `touchesKitchen` |
| Ra hẳn khỏi bếp mới được vô lê lại | 11.A.3 | Cùng mốc trên: cả hai chân ở sau vạch | `touchesKitchen`, `VOLLEY_STAND` |
| Đà sau vô lê | 11.A.2 | Trong `MOMENTUM_WINDOW = 0,8 s` sau cú vô lê mà chân chạm bếp là lỗi "Đà vào vùng bếp". Người tự lái (cần điều khiển, phím, máy kia lái) bị phạt. Người do game tự chạy (hỗ trợ chạy, máy) dừng chân ngoài bếp. | `index.html` (bước di chuyển), máy chủ `move()` |
| Lượt giao luật Nhanh đánh đôi | 14.A.4, 5.B.3 | Bên nhận ghi điểm thì đổi ô theo điểm đội, người ô phải giao | `scorePoint` (#126) |

Game offline, trận 2 máy và máy chủ Online (đơn và đôi) dùng chung các hàm trong `packages/shared/src/rally.ts`.

## Giới hạn đã biết
- **Đà sau vô lê:** chỉ xét khi bóng còn sống. Luật tính cả lúc bóng đã chết, nhưng xét vậy phải đảo kết quả pha đã công bố và đổi giao thức với máy chủ.
- **Đà chạm đồng đội trong bếp (11.A.2):** chưa xét.
- **Bóng trúng người (10.C.3):** PR riêng.
- **Bóng sượt lưới rồi qua (13.A):** PR L3.
- **Vị trí người chơi:** game và máy chủ chỉ có tâm người, nên chân được ước lượng bằng `FOOT_REACH` chứ không lấy từ xương bàn chân.
