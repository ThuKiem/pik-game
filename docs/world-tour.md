# World Tour · lõi dữ liệu (Issue #122)

`site/world-tour.mjs` giữ luật và tiến trình World Tour. Module không chạm DOM, không gọi mạng và không đụng ví Sao. Giao diện (`world-tour-ui.*`, Antigravity) gọi API bên dưới. Phần nối trận Tour vào `index.html` làm ở PR sau. Bản công khai vẫn hiện "World Tour · Sắp mở" (`WT_PUBLIC = false`) tới khi Trung duyệt mở.

## Lưu tiến trình

- **Khóa:** `pik_wt_v1:guest` cho khách, `pik_wt_v1:u:<uid>` cho tài khoản (`storageKey(owner)`).
- **Tách biệt:** module không đọc hay ghi `pik_tour`, `pik_cups`, `pik_wallet` hay xếp hạng.
- **Đổi tài khoản:** dựng lại `createWorldTour` với `owner` mới. Tiến trình khách không tự gộp vào tài khoản.
- **Cấu trúc `v:1`:**

```
{ v:1, season:'thu-1',
  ev:  { <eventId>: { best, titles, done } },  // best = điểm cao nhất của chặng trong mùa
  run: { <eventId>: { id, eventId, char, mate?, seed, round, res:[{won,sa,sb}], pend:{token,round}|null, n, t } },
  mas: { <charKey>: { m, w, titles, xp } },    // thành thạo riêng từng nhân vật
  last: Result|null, used:[token…] }           // 64 token gần nhất đã tính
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
  - Bỏ giải: giữ điểm theo vòng đã thắng; bỏ khi đã vào chung kết tính Á quân. Bỏ khi chưa đấu trận nào thì chặng không tính là đã đấu.
- **Nhánh đấu:** dựng lại từ `seed` cộng kết quả đã có, nên tải lại không đổi đối thủ. Đối thủ không trùng nhân vật đã khóa. Máy mạnh dần qua các vòng (`ramp`, cùng hệ số với Cúp); mọi trận chạm 11.

## Lịch mùa thử (Trung đã duyệt trên #122)

`SEASON` và `MASTERY` là bảng cấu hình, đổi được mà không sửa logic. Trung đã duyệt bảng dưới đây ([#122](https://github.com/ThuKiem/pik-game/issues/122#issuecomment-7825719485)). Chưa bật thưởng Sao hay tăng sức mạnh theo cấp: `rewardsPreview` luôn là `null`.

Mốc 235 là á quân hai chặng đầu (70 + 165), nên người chưa có danh hiệu vẫn thử được giải đôi. Arena Finals vẫn cần 500 điểm và ít nhất 1 danh hiệu.

Tổng điểm là tổng thành tích tốt nhất của từng chặng. Đánh lại mà chỉ bằng thành tích cũ thì không cộng thêm. Giao diện nên ghi rõ số điểm còn thiếu (`unlockReason`) và kết quả cần cải thiện (`best`, `pointsTable`).

| Chặng | Thể thức | Điểm theo số trận thắng (`pts`) | Mở khi |
|---|---|---|---|
| Cipu Open (`ciputra`) | Đơn · Dễ · 4 người | 40 / 70 / 100 | Mở sẵn |
| Park Series (`park`) | Đơn · Vừa · 8 người | 50 / 110 / 165 / 200 | Đấu xong Cipu Open |
| Lantern Masters (`lantern`) | Đôi · Vừa · 8 cặp | 80 / 180 / 280 / 350 | ≥ 235 điểm, không cần danh hiệu |
| Arena Finals (`hall`) | Đơn · Khó · 8 người | 120 / 270 / 410 / 500 | ≥ 500 điểm và ≥ 1 danh hiệu |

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
