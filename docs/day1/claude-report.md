# Báo cáo ngày 1 — Claude Code (nhánh day1/shared-core)

Nhánh gốc `pik-day1-setup`, mốc đối chiếu tag `v77` (commit 3ece43f). Phần **đã chạy** và phần **đề xuất** được tách riêng ở từng mục.

## 1. Kiểm thử ban đầu và đối chiếu v77 (đã chạy)

- `site/` trên `pik-day1-setup` trùng từng byte với tag `v77` (`git diff v77 -- site src supabase` rỗng). Nhánh chuẩn bị chỉ thêm tài liệu.
- Trước khi sửa: `node --test src/game.test.cjs` → 10/10 đạt (Node 22.23).
- Sau khi sửa: `npm test` (10 kiểm thử cũ + 9 ví dụ lõi tính điểm) → 19/19 đạt.

### Phụ thuộc của hàm tính điểm `point(w, why)` trong site/index.html

| Loại | Tên |
|---|---|
| Trạng thái luật (đã chuyển vào `scorePoint`) | `rules`, `TARGET`, `score`, `server`, `dbl`, `DB.num`, `DB.sv`, `DB.right`, `mateOf` |
| Trạng thái pha bóng | `B.hits`, `B.last`, `B.lastA`, `B.miss`, `B.shot`, `B.live`, `drill`, `state`, `stT`, `now`, `FETCH`, `kitchenWarn`, `ATH[].read` |
| Thống kê | `stats.rallies`, `stats.faults`, `stats.pFaults`, `stats.mc`, `stats.sideouts`, `recordWinner` (`stats.won`, `stats.winners`) |
| Màn hình, âm thanh | `ptCall`, `$('sP'/'sA'/'ptcS')`, `crowd`, `hint`, `hud`, `pop`, `showOver`, `showExplain`, `EXPLAIN`, `seenRule`, `NL()`, `missText`, `mark` |
| Khác | `fire('point')` (Giải nhóm, phòng 2 máy nghe), `dlog`, `resetIN`, `serveSpots` (chỗ đứng giao sau pha), `autoP`, `diff`, `HASH`, `pointWait` |

Nơi gọi `point`: luật bếp và đỡ giao sai người (`hitBall`), bóng nảy (khối `onBounce`: ra ngoài, giao hỏng, chạm lưới, hai nảy), luật 10 giây và bóng bay quá xa (`update`), bài luyện tập đi đường `drillEnd`.

### Phụ thuộc của `phys(s, dt, onBounce)` (đề xuất tách ở PR sau)

- Hằng số: `G=9.8`, `BR=.037`, `NETH=.89`, `KD=.035`, `KM=.0018`, `SUB=1/240`, `W=6.1`. Bước con cố định 1/240 giây, thứ tự mỗi bước: lực cản → trọng lực + Magnus → di chuyển → lưới → nảy (hệ số nảy .63, xoáy xuống mạnh .4, ma sát .78 ± xoáy, giữ 40% xoáy, dưới .35 m/s thì lăn).
- Dùng `THREE.Vector3` (`length`, `multiplyScalar`, `addScaledVector`, `clone`) và `clamp` của Three.js.
- 10 chỗ gọi: `flight`/`aimShot` (máy ngắm cú đánh), `predict` (máy đoán điểm đón), `bouncePoint`, `hitBall`, `previewPath`, `fetchStep` (nhặt bóng), `update` (bóng thật mỗi khung hình).
- Cách tách đề xuất: `packages/shared/src/physics.ts` dùng `{x,y,z}` thường, giữ đúng phép tính và thứ tự trên; trước đó ghi bộ quỹ đạo đối chiếu từ v77 (vị trí, vận tốc, điểm nảy, cờ lưới qua nhiều cú với xoáy khác nhau) để so khớp tuyệt đối trên cùng máy. Cần Codex chốt bộ đầu vào đối chiếu trước.

## 2. Tách tính điểm luật Chuẩn/Nhanh (đã chạy)

- `packages/shared/src/scoring.ts`: `scorePoint(state, w, mate)`, `hasWon`, `isGamePoint`. Hàm thuần, giữ nguyên thứ tự và điều kiện của v77. Giao diện và 12 ví dụ cho cả bên giao và bên nhận: [docs/shared/scoring.md](../shared/scoring.md).
- `site/index.html`: `point()` gọi `scorePoint`, chép kết quả vào `score`, `server`, `DB` (sửa tại chỗ như cũ), rồi báo lên màn hình như v77. Không đổi giao diện, luật, cân bằng hay dữ liệu.
- So với v77: `node scripts/compare-point-v77.mjs 500` chạy cả hai bản `point()` trên cùng chuỗi pha ngẫu nhiên (điểm thắng 7/11/15, có và không có thông báo, máy đấu máy, mức Dễ/Vừa):

| Nhóm | Trận | Pha | Khác v77 |
|---|---|---|---|
| Chuẩn, đơn, phía 0 / phía 1 giao trước | 500 / 500 | 13.590 / 13.573 | 0 |
| Chuẩn, đôi, phía 0 / phía 1 giao trước | 500 / 500 | 13.087 / 13.290 | 0 |
| Nhanh, đơn, phía 0 / phía 1 giao trước | 500 / 500 | 8.388 / 8.377 | 0 |
| Nhanh, đôi, phía 0 / phía 1 giao trước | 500 / 500 | 8.349 / 8.324 | 0 |
| **Tổng** | **4.000** | **86.978** | **0** |

  Để chắc công cụ bắt được lỗi, mình thử cố ý sửa sai hai chỗ trong bản dựng (đảo chẵn lẻ người giao luật Nhanh; đổi điều kiện người giao thứ hai): công cụ báo 100/400 và 99/400 trận khác, rồi mình trả lại bản đúng.

## 3. TypeScript + Vite tối thiểu (đã chạy)

- Gốc repo: `package.json` (workspace `packages/*`), `package-lock.json`, TypeScript 5.9.3, Vite 7.3.8 (cần Node 22.12 trở lên, vì `npm test` dùng mẫu tệp của `node --test`).
- `.gitattributes` giữ `site/shared/*.js` và `packages/shared/**` ở dạng LF trên mọi máy (Windows có `core.autocrlf=true` cũng vậy).
- `packages/shared`: `tsconfig.json` (strict), `vite.config.ts` dựng một tệp ES module không rút gọn vào `site/shared/pik-shared.js`.
- Cloudflare Pages vẫn xuất bản thẳng `site/`, không cần lệnh dựng trên máy chủ. Trang nạp lõi bằng `import {scorePoint} from './shared/pik-shared.js'`. Chỉ có một bản logic: sửa `packages/shared/src`, chạy dựng, commit cả bản dựng.

Lệnh lặp lại được:

```sh
npm ci                  # cài đúng phiên bản trong package-lock.json
npm run typecheck       # tsc --noEmit
npm run build           # dựng site/shared/pik-shared.js
npm run check:shared    # dựng lại vào thư mục tạm, so từng byte với site/shared (lệch là báo lỗi)
npm test                # src/game.test.cjs + packages/shared/test
node scripts/compare-point-v77.mjs   # so point() với tag v77 (cần tag v77 trong bản clone)
```

Bản xem thử của PR #78: https://day1-shared-core.pik-game.pages.dev (Cloudflare Pages dựng từ nhánh, đạt). Đã kiểm `shared/pik-shared.js` được phục vụ đúng trên bản xem thử. Trình duyệt đám mây của mình dừng ở màn "Đang tải…" với cả bản chính thức v77 lẫn bản xem thử (máy đó không chạy được đồ họa 3D), nên **chưa chơi thử được trên trình duyệt thật**; cần thử trên máy hoặc điện thoại thật.

Kiểm bản xuất: mở trang xem thử, đấu một trận luật Chuẩn và một trận luật Nhanh, xem điểm, đổi giao và người giao trận đôi; hoặc `npx http-server site` rồi mở `http://localhost:8080`. Thử máy đấu máy tới hết trận: thêm `#test,40000,auto,mid,fast,moon,truu,stopdone` (hoặc `std`, thêm `,dbl` cho trận đôi).

CI (Trung giao 15/12 sau review của Codex): `.github/workflows/kiem-loi-chung.yml` chạy `npm ci`, `npm run typecheck`, `npm run check:shared` và kiểm thử lõi trên Node 22. Tách tệp riêng để không đụng `kiem-game.yml` mà nhánh kiểm thử của Codex đang sửa.

`npm run check:shared` gọi thẳng API của Vite thay vì chạy `npm` qua tiến trình con, nên không còn lỗi `spawnSync npm ENOENT` trên Windows mà Codex báo. Tệp có CR (CRLF) bị báo lỗi riêng để dễ nhận ra.

## 4. Phụ thuộc còn thiếu (danh sách, chưa sửa)

**Máy (AI)** — `predict`, `botIQ`, `pickStroke`, `standFor`, `assignRecv`, `aiServe`, bảng `DIFF`:
- Phụ thuộc `phys`, trạng thái bóng `B`, `ATH`, `now`, `diff`, `drill`, `autoP`, phòng 2 máy (`mpRemote`, `MPX`), điểm chạm vợt lấy từ hoạt ảnh (`A.contact`, `data.clips` trong `clips.json`) và `THREE.Vector3`.
- Dùng `Math.random()` trực tiếp, không có hạt giống. Muốn chạy 1.000 trận lặp lại được (mục 9.2) và máy chủ chốt kết quả thì cần truyền bộ sinh số ngẫu nhiên có hạt giống vào.
- Trận máy chạy theo khung hình trong trang (`update(dt)`); chưa có vòng mô phỏng không cần đồ họa ngoài chế độ `#test`.

**Điều khiển** — `IN`, `joy`, `stickV`, `keyVec`, `press`/`release`, `s5()`, `autoSw`, `WIN`, `REACH_MAN`:
- Gắn với DOM (`#pads .s5b`), `prefs` trong localStorage và đồng hồ `now`. Chưa có lớp "ý định đánh" tách khỏi thao tác chạm để gửi lên máy chủ trận (sự kiện `Hit` mục 6.2).

**Giao diện** — `hud`, `ptCall`, `crowd`/`snd` (Web Audio), `showOver`, `showExplain`, phần Tủ đồ, Cài đặt:
- Toàn bộ là DOM viết tay trong `site/index.html`; chưa có React/Tailwind. Theo quy tắc của Trung, giao diện mới cần bản thiết kế Gemini được duyệt trước khi code, nên đợt tách lõi không đụng giao diện.

**Môi trường máy chủ, Android, iOS** (kiểm trên máy đám mây của mình):
- Có: Node 22.23, npm 10.9, Java 21 (OpenJDK), Gradle 8.14.
- Thiếu: Android SDK và platform-tools, Capacitor (chưa có trong repo), khóa ký bản Android; Colyseus và tài khoản máy chủ (Fly.io hoặc Railway).
- iOS cần máy Mac có Xcode, tài khoản Apple Developer và chứng chỉ ký; máy Linux không kiểm được. Cần Trung xác nhận có máy Mac và tài khoản.
- CI đang dùng Node mặc định của ubuntu-latest; nên ghim phiên bản Node khi thêm bước dựng.
- Có tag `apk-thu` từ một nhánh thử APK trước đây, chưa nằm trong main.

## 5. Rủi ro và cách hoàn tác

- Nếu `site/shared/pik-shared.js` không tải được (lỗi mạng, sai đường dẫn), cả khối mã game không chạy. Tệp nằm cùng thư mục xuất bản, service worker lưu như mọi tệp cùng nguồn nên vẫn mở được khi mất mạng sau lần tải đầu.
- Bản dựng có thể lệch mã nguồn nếu ai sửa tay `site/shared`: `npm run check:shared` bắt được, đã chạy trong CI (`kiem-loi-chung.yml`).
- Hoàn tác: revert PR này. Trang trở lại đúng `point()` của v77; `packages/`, `scripts/`, `package.json` không ảnh hưởng trang.
