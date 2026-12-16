# Lối chơi: 4 phong cách chơi × 3 lõi vợt (Ngày 4)

Mã: `packages/shared/src/playstyle.ts` (dựng vào `site/shared/pik-shared.js`), nối vào trận trong `site/index.html` (khối `// ---- Lối chơi`).
Kiểm thử: `packages/shared/test/playstyle.test.mjs`. Mô phỏng: `scripts/mo-phong-loi-choi.mjs`.
Thông số đã được Trung chốt ngày 16/12/2026 sau mô phỏng (xem Kết quả mô phỏng).

## Thông số

Phần trăm so với chỉ số gốc của nhân vật (TRAIT v.94). Ở mỗi phong cách và mỗi lõi, phần cộng bằng phần trừ.

| | Lực | Kiểm soát | Xoáy | Tốc chạy | Nhanh tay | Nội tại |
|---|---|---|---|---|---|---|
| Toàn diện | 0 | 0 | 0 | 0 | 0 | Trận đôi: ping rõ hơn (chưa làm) |
| Tay đập | +6 | −6 | +4 | 0 | −4 | Drive nảy cao hơn ×1,1 ở lần chạm sân đầu; Dink lùi xa lưới thêm 0,3 m, qua lưới cao ≥ 0,2 m |
| Bậc thầy Kitchen | −6 | +6 | 0 | −4 | +4 | Vòng canh nhịp hiện sớm thêm 0,15 giây khi đỡ Smash (chỉ là hình) |
| Vua bao sân | −3 | 0 | 0 | +5 | −2 | Lao người cứu bóng ở sát biên dọc (cách ≤ 1,1 m) hoặc vạch cuối (≤ 1,3 m), xa tầm với thêm ≤ 0,35 m; cú cứu thành bóng bổng giữa sân; lao xong phải qua 2 pha |
| Lõi vừa (Cân bằng) | 0 | 0 | | | | |
| Lõi mỏng (Thiên lực) | +4 | −4 | | | | |
| Lõi dày (Thiên kiểm soát) | −4 | +4 | | | | |

## Cách tính

1. `buildShift(build)`: cộng phần trăm phong cách + lõi, kẹp mỗi chỉ số trong ±10% (`STAT_CAP`).
2. `applyBuild(TRAIT[nhân vật], build, đồ)`: hệ số = 1 + lối chơi + đồ v77, nhân **một lần** vào chỉ số gốc. Không nhân liên tiếp, không sửa TRAIT.
   - Lực → `T.power` (cú Drive, Smash, giao mạnh). Kiểm soát → `T.win` (độ rộng khoảng Chuẩn). Tốc chạy → `T.speed`.
   - Nhanh tay → `T.vreflex` (phản xạ vô lê) và `T.volley` (tầm với khi vô lê).
   - Xoáy → `T.spin`: nhân xoáy `w` của Drive, Dink, Drop, và đổi lần chạm sân đầu (`lcKick`, `B.kick`): Drive trượt nhanh hơn ×spin, Dink/Drop nảy thấp hơn ×(2−spin).

Số đo một cú (bóng từ cuối sân, `phys` + `aimShot` thật): Xoáy +4% làm Drive sau khi nảy nhanh 9,74 → 10,22 m/s; Dink nảy cao 0,447 → 0,414 m; Drop 0,948 → 0,877 m.
Tay đập: Drive nảy cao 0,50 → 0,59 m; Dink rơi cách lưới 1,37 → 1,69 m, qua lưới cao 1,05 → 1,11 m.
Nhanh tay +4%: tầm với khi vô lê +4% (khoảng 2 cm), phản xạ vô lê 0,120 → 0,115 giây. Kiểm soát +6%: khoảng Chuẩn rộng hơn 6%.
3. Giới hạn tách riêng: lối chơi ±10%; đồ v77 tối đa +10% mỗi chỉ số (`ICAP`) và chỉ có tác dụng khi tắt Đấu công bằng. Bật Đấu công bằng thì tổng thay đổi so với nhân vật gốc chỉ còn lối chơi, trong ±10%.
4. Toàn diện + Cân bằng: mọi hệ số bằng 1, trận trùng từng bit với v.94 (kiểm bằng trận có hạt giống cố định, xem phần Kiểm thử).

## Lưu và áp dụng

- Lưu ở `localStorage.pik_build = {"playstyle":"banger","paddle":"power"}`, nằm trong `ACC_KEYS` nên đi theo hồ sơ tài khoản như `pik_equip`. Không có RPC hay migration mới.
- Hồ sơ cũ, dữ liệu hỏng, mã lạ: `normalizeBuild` trả Toàn diện + Cân bằng. Không đụng ví Sao, tủ đồ, tiến độ, MMR.
- Chốt lúc dựng nhân vật vào trận (`applyItems`), nên đổi giữa trận không có tác dụng; đổi trong Tủ đồ áp từ trận sau.
- Chỉ áp cho người chơi. Máy và đồng đội máy giữ chuẩn.
- Giữ chuẩn (Toàn diện + Cân bằng) ở: Online 1v1 máy chủ (`SVX.on`), phòng 2 máy (`MPX.on`), Giải nhóm (`GRP`), Học chơi và Luyện tập (`drill`, có kỷ lục so thành tích). Khi máy chủ hỗ trợ thì gửi qua `pik_build_set` / `character_builds` (Master Plan 6.4) và kiểm bằng `isFairShift`.

## Giao diện trong Tủ đồ

- Tab **Lối chơi** đứng đầu dãy tab Tủ đồ (các tab Vợt, Bóng, Phụ kiện, Màu đồ giữ nguyên). Ô **LỐI CHƠI** đứng đầu cột trái, hiện phong cách đang dùng; bấm ô này mở tab.
- Hai nhóm thẻ chọn một: Phong cách chơi (4 thẻ, dòng chỉ số + nội tại) và Lõi vợt (3 thẻ, không đổi hình vợt). Phong cách xếp 2×2, lõi vợt một hàng. Thẻ trắng; thẻ đang xem nền kem `#FFFBEA`, viền vàng `#FFD455` và dấu ✓; thẻ đã lưu có nhãn "Đang dùng". Tên chỉ số và con số không tách dòng.
- **Xem trước thay đổi**: 5 thanh (Lực, Kiểm soát, Xoáy, Tốc chạy, Nhanh tay), mốc 0 ở giữa, thang −10% đến +10%. Tăng sang phải màu `#087253` có dấu +, giảm sang trái màu `#B54708` có dấu −, 0% xám không tô. Số là tổng phong cách + lõi theo `buildShift`; khác cấu hình đang dùng thì ghi "+6% → +10%".
- **↺ Mặc định** chỉ đưa lựa chọn đang xem về Toàn diện + Cân bằng; **Dùng lối chơi này** mới lưu `pik_build` (áp từ trận sau) và báo "✓ Đã lưu" ngay trên nút, không che nhân vật. Rời Tủ đồ thì bỏ lựa chọn chưa lưu.
- Tab Tủ đồ phẳng, cùng chiều cao, tab chọn chỉ đổi màu. Màn ngang thấp (cao ≤ 500 px, như 568×320, 844×390): nhân vật và 8 ô bên trái, tab và bảng bên phải, không phải cuộn mới thấy tab. Hướng thiết kế do Codex chốt dưới PR #100 ngày 16/12/2026.
- Số liệu lấy thẳng từ `PLAYSTYLES`, `PADDLE_MODELS`, `buildShift` (không chép lại trong trang).
- Hình: SVG dự phòng (lõi vợt cùng góc nhìn, phân biệt bằng mặt cắt và màu vàng/cam/xanh ngọc). Hình chính là PNG 512×512 nền trong suốt; đặt `site/items/lc-<mã>.png` (mã: allcourt, banger, dinker, speedster, balanced, power, control) và thêm mã vào `LCIMG`.
- Kiểm trong trang: `window.__pik.lcUI.render()` mở tab; `src/game.test.cjs` kiểm dòng chỉ số (`lcTxt`).

## Giao diện module cho kiểm thử

```js
import { PLAYSTYLES, PADDLE_MODELS, STAT_KEYS, STAT_CAP, DEFAULT_BUILD,
  normalizeBuild, buildShift, applyBuild, isFairShift } from './site/shared/pik-shared.js';
```

Trong trang (`#test`): `window.__pik.lc.build()`, `.save(b)`, `.local()`, `.result()` (tỉ số, `over`, `stats` gồm `stats.dive`, `T` của người chơi); `window.__pik.sim({diff,rules,dbl,me,ai,build})` chơi một trận mới trong cùng trang.
Kiểm trong `src/game.test.cjs`: `lcKick`, `lcDive` (hồi chiêu).

## Mô phỏng

```
NODE_PATH=<thư mục có playwright> THREE_DIR=<node_modules/three@0.170.0> node scripts/mo-phong-loi-choi.mjs 80 4 > ket-qua.json
SITE=<thư mục site bản v.94> ONLY=allcourt/balanced node scripts/mo-phong-loi-choi.mjs 80 4 > v94.json   # so hồi quy
```

`FRESH=1`: mỗi trận tải trang mới, lặp lại đúng từng bit, dùng để so hồi quy với v.94. Mặc định nhanh hơn (một trang chơi nhiều trận) nhưng vài trận có thể lệch giữa hai lần chạy.

Người giả lập (testBot) đấu máy Toàn diện + Cân bằng; mỗi tổ hợp 80 trận: Khó Chuẩn 30, Khó Nhanh 20, Vừa 10, Pro 10, Khó đôi 10; 6 nhân vật xoay vòng. Cùng hạt giống cho mọi tổ hợp.

`CHROME=<đường dẫn Chromium>`: dùng bản Chromium có sẵn khi máy không tải được trình duyệt của Playwright.

## Kết quả mô phỏng (16/12/2026, commit e59f493)

Hồi quy: `FRESH=1`, Toàn diện + Cân bằng, 80 trận, so với v.94 (`3d86dda`, chèn `window.__pik.lc.result`): 80/80 trận trùng tỉ số, số cú theo loại, nhịp đánh, số pha và số lần hụt.

Cân bằng: 40 trận mỗi tổ hợp (480 trận; 30 Khó luật Chuẩn + 10 Khó luật Nhanh, trận đơn), cùng hạt giống 1000–1039.
Chỉ số chính là tỉ lệ điểm người chơi giành được (ít nhiễu hơn tỉ lệ thắng), Δ ghép cặp theo hạt giống so với Toàn diện + Cân bằng (52,3%), khoảng tin cậy 95%.

| Tổ hợp | Thắng | Tỉ lệ điểm | Δ điểm |
|---|---|---|---|
| Toàn diện + Thiên kiểm soát | 65% | 53,1% | +0,8 ±6,6 |
| Toàn diện + Cân bằng | 57% | 52,3% | 0 |
| Tay đập + Thiên lực | 65% | 52,0% | −0,3 ±7,2 |
| Tay đập + Cân bằng | 57% | 51,1% | −1,2 ±7,1 |
| Bậc thầy Kitchen + Thiên lực | 60% | 50,4% | −1,9 ±8,0 |
| Toàn diện + Thiên lực | 60% | 50,1% | −2,2 ±5,8 |
| Bậc thầy Kitchen + Cân bằng | 52% | 48,7% | −3,5 ±7,1 |
| Bậc thầy Kitchen + Thiên kiểm soát | 50% | 48,2% | −4,1 ±8,0 |
| Vua bao sân + Cân bằng | 48% | 47,5% | −4,8 ±7,7 |
| Tay đập + Thiên kiểm soát | 48% | 46,9% | −5,4 ±7,3 |
| Vua bao sân + Thiên lực | 55% | 45,8% | −6,5 ±6,6 |
| Vua bao sân + Thiên kiểm soát | 35% | 43,5% | −8,8 ±6,1 |

Gộp theo phong cách (Δ so Toàn diện cùng lõi): Tay đập −1,8 ±3,9; Bậc thầy Kitchen −2,7 ±4,1; Vua bao sân −6,2 ±3,9.
Gộp theo lõi (Δ so Cân bằng cùng phong cách): Thiên lực −0,3 ±3,2; Thiên kiểm soát −2,0 ±3,0.
Nhân vật: Truu thấp nhất ở mọi phong cách (41–48% điểm), Su và Moon cao nhất; mỗi ô chỉ 18–21 trận.

Giới hạn:
- Người giả lập luôn tới kịp bóng (`lcDive` chỉ chạy khi hụt tầm với), nên Vua bao sân không lao người lần nào trong 160 trận và Tốc chạy +5% gần như không có tác dụng. Mô phỏng đánh giá thấp Vua bao sân.
- Vua bao sân +6/−3/−3 so +5/−3/−2 (Cân bằng, 40 trận): Δ điểm +3,3 ±6,9, chưa khác rõ. Giữ +5/−3/−2.
- 2/480 trận (Vua bao sân + Thiên kiểm soát, hạt giống 1024 và 1029) không kết thúc trong giới hạn bước, đang hòa.
