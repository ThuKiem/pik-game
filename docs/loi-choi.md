# Lối chơi: 4 phong cách chơi × 3 lõi vợt (Ngày 4)

Mã: `packages/shared/src/playstyle.ts` (dựng vào `site/shared/pik-shared.js`), nối vào trận trong `site/index.html` (khối `// ---- Lối chơi`).
Kiểm thử: `packages/shared/test/playstyle.test.mjs`. Mô phỏng: `scripts/mo-phong-loi-choi.mjs`.
Thông số còn là bản thử nghiệm, chờ Trung chốt sau mô phỏng.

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
