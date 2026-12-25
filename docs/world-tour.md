# World Tour · lõi dữ liệu (Issue #122, Mùa 1)

`site/world-tour.mjs` giữ luật và tiến trình World Tour. Module không chạm DOM, không gọi mạng và không đụng ví Sao. Giao diện (`world-tour-ui.*`, Antigravity) gọi API bên dưới. Phần nối trận Tour vào `index.html` làm ở PR sau. Bản công khai vẫn hiện "World Tour · Sắp mở" (`WT_PUBLIC = false`) tới khi Trung duyệt mở.

## Lưu tiến trình

- **Khóa:** `pik_wt_v1:guest` cho khách, `pik_wt_v1:u:<uid>` cho tài khoản (`storageKey(owner)`).
- **Tách biệt:** module không đọc hay ghi `pik_tour`, `pik_cups`, `pik_wallet` hay xếp hạng.
- **Đổi tài khoản:** dựng lại `createWorldTour` với `owner` mới. Tiến trình khách không tự gộp vào tài khoản.
- **Cấu trúc `v:2`** (Mùa 1). Dữ liệu `v:1` của mùa thử 4 chặng (`thu-1`) được nâng tự động: giữ điểm, danh hiệu, hoàn thành, giải dở và thành thạo vì cùng ID chặng.

```
{ v:2, season:'mua-1',
  ev:  { <eventId>: { best, titles, done } },  // best = điểm cao nhất của chặng trong mùa
  run: { <eventId>: { id, eventId, char, mate?, seed, round, an?:{ma,r,g?}, res:[{won,sa,sb}], pend:{token,round}|null, n, t } },
  mas: { <charKey>: { m, w, titles, xp } },    // thành thạo riêng từng nhân vật
  last: Result|null, used:[token…],            // 64 token gần nhất đã tính
  open: [eventId…],                            // chặng đã từng mở: không khóa lại trong mùa
  mates: { <charKey>: <mateKey> },             // đồng đội giải đôi gần nhất, để gợi ý lại
  an: { gap: { <mã>: { g, t } }, cho: { <mã>: n } } } // nhân vật ẩn: đã gặp, đã thắng; số lần vào bán kết sân nhà chưa gặp
```

- **Dữ liệu hỏng, khác phiên bản hay khác mùa:** bỏ phần hỏng (giải dở có nhân vật lạ, vòng sai), không ném lỗi.
- **Mỗi thao tác đọc lại khóa trước khi ghi**, để tab khác vừa ghi không bị đè. `localStorage` đồng bộ nên mỗi thao tác là một lần đọc rồi ghi liền.
- **Hết dung lượng:** không ném lỗi; `wtGetSummary().saveOk` là `false` và tiến trình giữ trong phiên. Lần lưu sau thành công thì ghi đủ.

## Luật trận

- **Khóa nhân vật:** `char` (và `mate` ở giải đôi) chốt khi vào giải. Vào lại với nhân vật khác thì trả `why:'dang-dau'` kèm `lockedChar`. Đổi được khi giải kết thúc hay bỏ giải. Nhiều giải dở cùng lúc được, mỗi giải một nhân vật. `activeEventId` là giải dở chơi gần nhất.
- **Chống cộng trùng:** `wtPlayNextMatch` lưu `pend` (kèm token) **trước** khi vào trận. `wtFinishMatch(token)` chỉ tính khi token khớp `pend` và chưa nằm trong `used`.
- **Đóng hoặc tải lại giữa trận:** trận chưa tính. Lần sau gặp lại đúng đối thủ đó, token cũ mất hiệu lực.
- **Điểm chặng:** `pts[k]`, với `k` là số trận đã thắng trong lượt giải. Sau mỗi trận, `best = max(best, pts[k])`. Thi lại mà thấp hơn thì `pointsGained = 0`.
  - Thua: giải dừng.
  - Bỏ giải: giữ điểm theo vòng đã thắng; bỏ khi đã vào chung kết tính Á quân. **Mùa 1:** bỏ giải không cấp "hoàn thành" mới (không mở chặng cần đấu xong chặng đó), không xóa hoàn thành đã có. Mùa thử cũ tính bỏ sau một trận là đã đấu; các chặng đã hoàn thành theo cách cũ vẫn giữ.
  - Hoàn thành: kết thúc một lượt bằng thắng hoặc thua trên sân.
- **Nhánh đấu:** dựng lại từ `seed` cộng kết quả đã có, nên tải lại không đổi đối thủ. Đối thủ không trùng nhân vật đã khóa. Máy mạnh dần qua các vòng (`ramp`, cùng công thức `rampLevel` với Cúp); mọi trận chạm 11.

- **Nhân vật ẩn** ở chặng quốc tế: xem [nhan-vat-an.md](nhan-vat-an.md). `createWorldTour` không nhận `an` thì không có ai, mọi thứ như cũ.

## Lịch Mùa 1 (coordination/WORLD-TOUR-8.md, Trung duyệt A–D)

`SEASON` và `MASTERY` là bảng cấu hình, đổi được mà không sửa logic. Địa điểm và độ khó đã duyệt; điểm và điều kiện chặng 5–8 là cấu hình thử cân bằng. Chưa bật thưởng Sao hay tăng sức mạnh theo cấp: `rewardsPreview` luôn là `null` (phần thưởng là WT3).

| # | Chặng (`id`) | Địa điểm | Thể thức · mức | Sân (`court` → sân thử) | Điểm theo số trận thắng | Mở khi |
|---|---|---|---|---|---|---|
| 1 | Cipu Open (`cipu-open`) | Hà Nội | Đơn 4 · Vừa | `hanoi` | 40 / 70 / 100 | Mở sẵn |
| 2 | Park Series (`park-series`) | Đà Nẵng | Đơn 8 · Vừa | `danang` | 50 / 110 / 165 / 200 | Hoàn thành Cipu Open |
| 3 | Lantern Masters (`lantern-masters`) | Hội An | Đôi 8 · Khó | `lantern` | 80 / 180 / 280 / 350 | ≥ 235 điểm |
| 4 | Vietnam Finals (`arena-finals`, giữ ID cũ) | TP.HCM | Đơn 8 · Khó | `hcm` | 120 / 270 / 410 / 500 | ≥ 500 điểm và ≥ 1 danh hiệu Tour |
| 5 | Singapore Open (`singapore-open`) | Singapore | Đôi 8 · Khó | `singapore` | 140 / 320 / 480 / 600 | ≥ 900 điểm, hoàn thành Vietnam Finals |
| 6 | Tokyo Masters (`tokyo-masters`) | Nhật Bản | Đơn 8 · Khó | `tokyo` | 170 / 400 / 600 / 750 | ≥ 1.350 điểm, hoàn thành Singapore Open |
| 7 | Paris Invitational (`paris-invitational`) | Pháp | Đôi 8 · Pro | `paris` | 200 / 480 / 720 / 900 | ≥ 1.950 điểm, hoàn thành Tokyo Masters |
| 8 | World Finals (`world-finals`) | New York | Đơn 8 · Pro | `newyork` | 250 / 640 / 960 / 1.200 | ≥ 2.600 điểm, hoàn thành Paris, ≥ 1 cúp quốc tế |

- **Vô địch liên tiếp:** 23 trận (14 đơn, 9 đôi), tổng 4.600 (`MAX_POINTS`): Việt Nam 1.150, quốc tế 3.450.
- **Cúp tách** trong nước (`titlesVN`) và quốc tế (`titlesIntl`). Cúp để vào World Finals phải từ chặng 5, 6 hoặc 7.
- **Sân:** `createWorldTour({ courts })` nhận danh sách sân đang có (mặc định `COURTS_NOW`). Chưa có sân quốc tế (WT5) thì `nextMatch.court` là sân thử, `courtTarget` là sân của chặng.
- **Mức máy** (Trung 25/12): chặng 1–2 Vừa, 3–6 Khó, 7–8 Pro. Trong mỗi chặng, Tứ kết và Bán kết nhẹ hơn, Chung kết đúng sức (`RAMP`, `rampLevel`).
- **Pro** ở Tour không cần mở Pro ở Cúp và không tự mở Pro cho chế độ khác: phần nối trận phải cho `diff:'pro'` khi chơi Tour.
- **Đồng đội:** `wtGetSummary().mates` và `wtGetEvent(id).suggestMate` (giải đôi) giữ đồng đội gần nhất của từng nhân vật để gợi ý lại (Singapore mời lại cặp Hội An).
- **Điều kiện còn thiếu:** `unlockReason` (chữ) và `missing` (`{ points, done, titles, titlesIntl }`) để giao diện chỉ rõ.
- **Không khóa lại:** chặng đã mở được ghi vào `open`.
- **Thành thạo:** thắng +10 XP, thua +3, vô địch thêm +20. Cấp 1–5 ở mốc 0 / 50 / 150 / 300 / 500.
- **Không khóa hành trình:** test WT8 kiểm mọi chặng mở được chỉ bằng thành tích của các chặng mở trước. Mọi chặng thi lại được không giới hạn.

## API

```js
import { createWorldTour } from './world-tour.mjs';
const wt = createWorldTour({ storage: localStorage, owner: acc ? 'u:' + acc.uid : 'guest', chars: Object.keys(CH) });
```

| Hàm | Trả về |
|---|---|
| `wtGetSummary()` | `{ season, seasonName, points, titles, activeEventId, nextEventId, events:[{ id, name, tier, court, dbl, status, best, max, unlocked, unlockReason, lockedChar, lockedMate, roundName }], mastery:{ <char>:{ matches, wins, titles, level, xp, next } }, saveOk, publicOpen }` |
| `wtGetEvent(id)` | `{ id, name, tier, court, dbl, diff, size, rounds, roundNames, unlocked, unlockReason, status, best, titles, lockedChar, lockedMate, roundIdx, bracket:[{ name, matches:[{ a, b, winner?, sa?, sb? }] }], nextMatch, pointsTable, rewardsPreview:null }` |
| `wtStartEvent(id, char, mate?)` | `{ ok:true, resumed }`, hoặc `{ ok:false, why:'khoa' \| 'dang-dau' \| 'nhan-vat' \| 'khong-co' }` |
| `wtPlayNextMatch(id)` | `{ token, eventId, court, diff, to, dbl, roundIdx, roundName, ramp, me, mate, opp:{ name, ch, name2?, ch2? } }` |
| `wtFinishMatch(token, { won, sa, sb })` | `Result`, hoặc `null` nếu token cũ hay đã tính |
| `wtAbandonEvent(id)` | `Result` (`status:'bo'`), hoặc `null` nếu không có giải dở |
| `wtGetLastResult()` | `Result` gần nhất |

- **`status` của chặng:** `mo`, `khoa`, `dang-dau`, `da-dau` hay `vo-dich`.
- **`Result`:** `{ eventId, eventName, won, sa, sb, roundName, status:'tiep'|'vo-dich'|'dung'|'bo', pointsGained, best, points, mastery:{ char, xpGained, level, xp, next, levelUp }, unlocked:[eventId…], next:{ eventId, roundName? } }`.

## Kiểm thử

`src/world-tour.test.mjs` (WT1–WT14) kiểm:
- khóa lưu theo tài khoản và khách, không đụng khóa khác;
- khóa nhân vật, giải đôi, chống cộng trùng;
- tải lại giữa trận, điểm cao nhất, bỏ giải;
- chuỗi mở khóa, không khóa hành trình;
- hai giải cùng dở, thành thạo;
- dữ liệu hỏng, hết dung lượng;
- nhánh đấu dựng lại được;
- module tách biệt, bản công khai vẫn "Sắp mở".

## Nối trận (WT6)

Lõi cầu nằm ở `site/world-tour-tran.mjs`. Đoạn nối trong `site/index.html` nằm sau phần Cúp, mở đầu bằng `// ---- World Tour: nối trận`. Trung duyệt mở ngày 19/12 (`WT_PUBLIC=true`). Nút WORLD TOUR ở sảnh chỉ sáng khi màn Tour đã đăng ký qua `__pik.wt.ui(mở)`. Trên main chưa có màn Tour nên nút vẫn khóa. Giao diện Tour (#139) và kiểm thử gọi qua `window.__pik.wt`:

| Hàm | Việc |
|---|---|
| `summary()`, `event(id)`, `start(id, ch, mate)`, `abandon(id)`, `rewards(ch)` | Gọi thẳng WT1/WT3 với owner hiện tại (`u:<uid>` hoặc `guest`) |
| `play(id)` | Lấy trận kế tiếp từ WT1 rồi vào trận 3D |
| `ui(fn)` | Màn Tour (#139) đăng ký hàm mở. Nút sảnh sáng lên ("Khám phá", hoặc "Tiếp tục · Chặng n · nhân vật" khi đang dở giải), bấm thì gọi `fn()` |
| `onBack(fn)` | Đặt hàm chạy khi bấm "Về World Tour" ở màn kết quả. Chưa đặt thì gọi hàm của `ui`. Không có cả hai thì nút là "Về sảnh" |
| `refresh()` | Đọc lại tiến trình cho nút sảnh |
| `state()` | Trạng thái trận Tour: `on`, `pending`, `token`, `deficit` |

**Trong trận `play(id)` dựng:**
- Nhân vật của mình và đồng đội lấy theo lượt đã khóa. Đối thủ lấy theo sơ đồ. Bốn nhân vật luôn khác nhau.
- Mức máy theo chặng, chỉnh theo vòng như Cúp. Giải Khó/Pro chỉ nới 35%.
- Luật chuẩn, chạm 11, sân của chặng. Bảng điểm có nhãn "World Tour · vòng".

**Hết trận:**
- Ghi kết quả vào WT1 và WT3 đúng một lần, kèm điểm bị dẫn lớn nhất. Điểm này lấy sau mỗi pha thật, dùng cho mốc Ngược Dòng.
- Màn kết quả hiện điểm Tour, cấp thông thạo và quà mới. Còn vòng thì có nút "Vòng tiếp".
- Trang phát sự kiện `pik:wt-ket-qua` với `{result, newIds, newNames, maxDeficit, saveOk}`.

**Ràng buộc:**
- Trận Tour không nhận Sao thắng máy (`S8.kind='wt'`, như Cúp). Không ghi ví hay vật phẩm cửa hàng.
- Rời trận hoặc về sảnh thì trả lại nhân vật, mức và luật cũ.
- Bỏ dở giữa trận (thoát, tải lại) thì trận chưa ghi. Lần sau vào lại đúng vòng đó với token mới, token cũ không ghi được nữa.

Kiểm thử:
- `src/world-tour-tran.test.mjs` chạy trong CI.
- `scripts/kiem-world-tour-tran.mjs` chạy trên Chromium thật, 14 mục.

## Giao diện theo cỡ màn

Bố cục, nguyên nhân lỗi màn ngang và cách kiểm nằm ở [bàn giao World Tour](ban-giao-world-tour.md). Đọc trước khi sửa `world-tour-ui.css`.
