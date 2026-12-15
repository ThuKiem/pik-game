# Lõi dùng chung: tính điểm (`scorePoint`)

Mã nguồn: `packages/shared/src/scoring.ts`. Bản trang web tải: `site/shared/pik-shared.js` (dựng tự động, đừng sửa tay).
Trang `site/index.html` gọi `scorePoint` trong hàm `point()`; phần còn lại của `point()` (thông báo, tiếng khán giả, giải thích luật, kết thúc trận) giữ nguyên như v77.

Tài liệu này là bản đề xuất giao diện để Codex viết kiểm thử. Nếu cần đổi tên trường hay cách trả kết quả, ghi vào PR và mình sửa ở PR riêng trước khi bên khác dùng.

## Gọi hàm

```js
import { scorePoint, hasWon, isGamePoint } from './shared/pik-shared.js'; // Node: '../site/shared/pik-shared.js'

const r = scorePoint(state, w, mate);
```

| Tham số | Kiểu | Ý nghĩa |
|---|---|---|
| `state.rules` | `'std'` hoặc `'fast'` | Luật Chuẩn (chỉ bên giao được điểm) hoặc luật Nhanh (pha nào cũng tính điểm). Giá trị khác được coi như `'fast'`, giống v77. |
| `state.target` | số | Điểm thắng (game dùng 11). Thắng khi đủ điểm và hơn ít nhất 2. |
| `state.score` | `[số, số]` | Điểm phía 0 và phía 1 trước pha. Phía 0 là người chơi (hoặc chủ phòng). |
| `state.server` | `0` hoặc `1` | Phía đang giao. |
| `state.doubles` | `null` hoặc `{num, sv, right}` | Chỉ có ở trận đôi. `num`: người giao thứ mấy (đầu trận 2, gọi 0-0-2). `sv`: người đang giao. `right[phía]`: người đứng ô phải của phía đó. |
| `w` | `0` hoặc `1` | Phía thắng pha. |
| `mate` | hàm | `mate(người)` trả về đồng đội. Trận đơn không dùng. Trong game là `mateOf`, trong kiểm thử có thể dùng chuỗi như `'A1' ↔ 'A2'`. |

Kết quả (đối tượng mới, không sửa `state`):

| Trường | Ý nghĩa |
|---|---|
| `kind` | `'second-server'`: luật Chuẩn, trận đôi, đồng đội giao tiếp. `'side-out'`: luật Chuẩn, đổi giao, điểm giữ nguyên. `'point'`: bên thắng pha được 1 điểm. |
| `winner` | Bằng `w`. |
| `score`, `server`, `doubles` | Trạng thái sau pha. |
| `finished` | Bên thắng pha đã thắng trận. |
| `gamePoint` | Chưa hết trận và có bên cần 1 điểm nữa (dùng khi `kind = 'point'` để báo "Điểm quyết định"). |

## Ví dụ cho cả bên giao và bên nhận

Người chơi trong trận đôi ghi là A1, A2 (phía 0) và B1, B2 (phía 1).

| # | Luật | Thể thức | Trước pha | Bên thắng pha | Kết quả |
|---|---|---|---|---|---|
| 1 | Chuẩn | Đơn | 3–5, phía 0 giao | 0 (bên giao) | `point`, 4–5, phía 0 giao tiếp |
| 2 | Chuẩn | Đơn | 3–5, phía 0 giao | 1 (bên nhận) | `side-out`, 3–5, phía 1 giao |
| 3 | Nhanh | Đơn | 3–5, phía 0 giao | 0 (bên giao) | `point`, 4–5, phía 0 giao |
| 4 | Nhanh | Đơn | 3–5, phía 0 giao | 1 (bên nhận) | `point`, 3–6, phía 1 giao |
| 5 | Chuẩn | Đôi | 0–0, phía 0 giao, num 2, sv A1, right [A1, B1] | 1 (bên nhận) | `side-out`, phía 1 giao, num 1, sv B1 |
| 6 | Chuẩn | Đôi | 2–4, phía 1 giao, num 1, sv B1 | 0 (bên nhận) | `second-server`, 2–4, num 2, sv B2 |
| 7 | Chuẩn | Đôi | như #6 sau khi có kết quả #6 | 0 (bên nhận) | `side-out`, phía 0 giao, num 1, sv A1 |
| 8 | Chuẩn hoặc Nhanh | Đôi | 2–4, phía 1 giao, sv B1, right [A1, B1] | 1 (bên giao) | `point`, 2–5, sv B1 giữ giao, right [A1, B2] (đổi ô) |
| 9 | Nhanh | Đôi | 3–4, phía 1 giao, right [A1, B1] | 0 (bên nhận) | `point`, 4–4, phía 0 giao, sv A1 (điểm chẵn: người ô phải) |
| 10 | Nhanh | Đôi | 4–4, phía 1 giao, right [A1, B1] | 0 (bên nhận) | `point`, 5–4, sv A2 (điểm lẻ: người ô trái) |
| 11 | Chuẩn | Đơn | 10–8, phía 0 giao | 0 | `point`, 11–8, `finished` |
| 12 | Nhanh | Đơn | 10–10 | 0 | `point`, 11–10, chưa hết, `gamePoint` |

Các ví dụ này có trong `packages/shared/test/scoring.test.mjs`.

## So với v77

`node scripts/compare-point-v77.mjs` chạy hàm `point()` của tag v77 và của bản hiện tại trên cùng chuỗi pha ngẫu nhiên (hạt giống cố định), chỉ thay phần vẽ màn hình bằng hàm ghi lại lời gọi. Nó so điểm, bên giao, người giao trận đôi, số lần đổi giao, thống kê pha thắng, thông báo `ptCall`, tiếng khán giả, lời khen mức Dễ và lúc hết trận. Chi tiết số trận đã chạy: `docs/day1/claude-report.md`.

## Chưa nằm trong lõi

- Xét lỗi trong pha bóng (bóng ra ngoài, hai nảy, chạm lưới, lỗi bếp, đỡ giao sai người, luật 10 giây) vẫn nằm trong `site/index.html` (khối `onBounce` trong `hitBall`/`update`), chỉ gọi `point(w, lý do)`.
- Thống kê pha thắng (`recordWinner`) và vị trí đứng giao (`serveSpots`) vẫn ở trang.
- Vật lý bóng (`phys`) để PR sau, xem báo cáo ngày 1.
