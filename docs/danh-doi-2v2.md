# Đánh đôi 2v2 qua máy chủ — Hợp đồng dữ liệu (Ngày 5)

Bản hợp đồng giữa máy chủ (Claude: `packages/shared`, `packages/server`, `supabase`) và máy khách (Codex: giao diện, sân 3D). Hai bên làm song song theo tài liệu này. Muốn đổi tên trường thì gửi bảng đối chiếu cũ → mới trước khi nối dữ liệu.

Trạng thái: **bản đề xuất, cần Codex xác nhận ở PR 1**. Mọi chỗ ghi *(đề xuất)* là quyết định chưa được Trung chốt.

Mọi chế độ 2v2 chỉ mở khi máy chủ chạy với `PIK_2V2=1`, mặc định tắt, và luôn tắt khi `PIK_ENV=production`. Chưa ghi thưởng vào môi trường thật.

## 1. Quy ước chung

### Ghế, đội, người điều khiển

| Ghế | Đội | Phía sân |
|---|---|---|
| `A1`, `A2` | `0` (đội A) | z > 0 (giống phía 0 của 1v1) |
| `B1`, `B2` | `1` (đội B) | z < 0 (giống phía 1 của 1v1) |

- Ghế cố định suốt trận. `A1`/`B1` là người đứng ô phải lúc 0–0 (người giao/nhận đầu tiên của đội).
- Ba khái niệm tách riêng: `team` (0/1), `seat` (A1…B2), `controller` (`human` | `bot`). Một ghế của người thật có thể tạm do bot điều khiển khi người đó rớt mạng.
- Chỉ máy chủ quyết định ai điều khiển ghế nào. Máy khách chỉ gửi ý định cho **ghế của mình** (`mySeat`); máy chủ bỏ qua mọi tin gửi khi ghế đó đang do bot điều khiển (`reject` `bot-control`).
- Mỗi máy khách nhận `mySeat` riêng trong `welcome`. Không có tin nào chứa vé, khóa vào lại hay uid của người khác.

### Hệ tọa độ (giữ nguyên 1v1)

- Mét. Gốc ở giữa lưới. `x` ngang sân, `z` dọc sân, `y` lên trên. Sân rộng `COURT.W` = 6,1 m, dài `COURT.L` = 13,41 m, vùng bếp `|z| < COURT.K` = 2,13 m (lấy từ `packages/shared`).
- Đội A ở z > 0, nhìn về phía −z. Đội B ở z < 0, nhìn về phía +z.
- **Ô phải** của mỗi đội tính theo hướng nhìn của đội đó: đội A ô phải là x > 0, đội B ô phải là x < 0.
- Máy chủ chỉ gửi tọa độ máy chủ. Codex xoay góc nhìn cho đội B (x → −x, z → −z) như trận 1v1 phía 1.

### Thời gian

| Loại | Đơn vị | Trường |
|---|---|---|
| Giờ trận | giây (số thực), đồng hồ trọng tài, **đứng yên khi tạm dừng** | `t`, `serverTime`, `deadline`, `until`, `t0` |
| Giờ thật | mili giây kể từ 1970 (`Date.now()` của máy chủ) | mọi trường kết thúc bằng `At` (`rejoinAt`, `botAt`…) |
| Khoảng thời gian | giây | trường kết thúc bằng `S` (`rejoinS`, `waitS`) |

Ước lượng giờ trận bằng `ping {c}` → `pong {c, t, scale, phase}` như 1v1. `ping` **chỉ** dùng đo mạng. Gọi đồng đội dùng `callout` (mục 4.4).

### Thứ tự sự kiện và lấy lại trạng thái

- Mỗi sự kiện máy chủ phát cho **cả phòng** có `seq`: số nguyên tăng dần 1, tính chung mọi loại sự kiện của trận. Tin riêng (`welcome`, `snapshot`, `callout`, `result`, `reject`, `pong`) không có `seq` và không làm nhảy số.
- `rallyId` tăng 1 mỗi lần dựng một lượt giao (kể cả giao lại sau rớt mạng). Mọi `launch`, `assign`, `point` mang `rallyId` của pha đó; máy khách bỏ sự kiện có `rallyId` cũ hơn pha đang vẽ.
- `shot` là số thứ tự cú đánh trong trận (giống `seq` của `launch` 1v1).
- Mất sự kiện: nếu `seq` nhảy, gửi `sync {}`. Máy chủ trả `snapshot` đầy đủ. Máy khách cũng nhận `snapshot` ngay sau `welcome` và sau khi vào lại. `snapshot.seq` là `seq` của sự kiện cuối cùng đã tính trong ảnh đó: bỏ mọi sự kiện có `seq` ≤ số đó.
- Đơn giản hơn: máy khách được phép gửi `sync` bất cứ lúc nào (tối đa 1 lần/giây; vượt thì `reject` `rate-limit`).

### Mã lỗi

Lỗi khi vào phòng (Colyseus ném lỗi lúc `joinOrCreate`, `joinById`, `consumeSeatReservation`): `error.message` có dạng `[mã] lời tiếng Việt`. Máy khách đọc mã trong ngoặc vuông, hiện phần lời.

| Mã | Khi nào |
|---|---|
| `off` | Máy chủ chưa bật 2v2 |
| `ticket` | Thiếu vé, vé sai chữ ký, hết hạn, sai chế độ |
| `ticket-reused` | Vé đã dùng |
| `unverified` | Chế độ cần tài khoản đã xác nhận |
| `busy` | Tài khoản đang ở hàng chờ, nhóm hoặc trận khác (kể cả tab khác) |
| `locked` | Đang bị khóa hàng đôi; lời có giờ mở (`đến HH:mm`) |
| `party-full` | Nhóm đã đủ người |
| `invite` | Mã mời sai hoặc hết hạn |
| `seat` | Không có chỗ cho bạn trong trận này |
| `failed` | Máy chủ lỗi tạm thời, thử lại |

Lỗi trong trận: tin `reject {type, reason}`. Lý do giữ nguyên của 1v1 (`not-started`, `not-rally`, `not-your-turn`, `not-server`, `bad-input`, `future`, `stale`, `too-early`, `too-late`, `ball-not-your-side`, `out-of-reach`, `too-fast`, `ended`, `rate-limit`, `unknown-message`) và thêm:

| Lý do | Nghĩa |
|---|---|
| `not-receiver` | Quả giao: chỉ người nhận được đánh |
| `not-assigned` | Bóng do đồng đội phụ trách và bạn không đủ điều kiện cứu (mục 3.3) |
| `taken` | Lượt bóng này của đội đã có một cú hợp lệ |
| `bot-control` | Ghế của bạn đang do bot giữ; quyền trả lại ở lượt giao kế tiếp |
| `callout-rate` | Gọi đồng đội quá 1 lần/1,5 giây hoặc 4 lần/10 giây |
| `callout-kind` | Loại gọi không phải `mine`, `net`, `dink` |

Mã đóng kết nối: `4003` bị mời ra vì gian lận, `4004` hủy trận trước khi bắt đầu, `4005` không tạo được trận (vào hàng lại được ngay), `4006` bạn đã bỏ trận (hết 90 giây vắng hoặc chủ động thoát).

## 2. Phòng và cách vào

| Phòng | Tên | Ai tạo | Vào bằng |
|---|---|---|---|
| Nhóm (mời bạn) | `pik_doi_nhom` | Máy khách (`create`) | `create` hoặc `joinById(mã nhóm)` + vé |
| Hàng chờ đôi | `pik_doi_cho` | Máy chủ (một phòng chung) | `joinOrCreate` + vé (một người) hoặc khóa nhóm (cả cặp) |
| Trận đôi | `pik_doi_tran` | Chỉ máy chủ | `consumeSeatReservation(reservation)` |
| Phòng thử trên máy | `pik_doi_thu` | Máy khách | `joinOrCreate` không vé (mục 10). Không ghi gì, chỉ để kiểm giao diện và mạng |

### Vé

Vé lấy từ Supabase như 1v1 (`/rest/v1/rpc/pik_match_ticket`), thêm tham số chế độ. Vé có chữ ký, sống 60 giây, dùng một lần, chứa `sub` (uid), `mode`, `verified`. Máy chủ lấy uid **chỉ từ vé**, không từ `name` hay bất cứ trường máy khách tự khai.

| `mode` trong vé | Dùng cho |
|---|---|
| `doi_hang` | Xếp hạng đôi (Nhanh 11 cách 2) |
| `doi_thuong` | Trận đôi thường qua hàng chờ (không MMR) |
| `doi_ban` | Phòng bạn bè (không Sao, không MMR) |

Vé `ranked` của 1v1 không vào được phòng đôi, và ngược lại.

Chạy thử trên máy (không Supabase): máy chủ chạy với `PIK_2V2=1 PIK_TICKET_SECRET=<32 ký tự>`, công cụ `npm run thu:doi -w @pik/server` in vé thử cho 4 tài khoản giả (có ở PR 2).

### Tùy chọn khi vào (mọi phòng)

```json
{ "ticket": "<vé>", "name": "Trung", "char": "kens", "style": "toan-dien", "core": "can-bang", "wait3d": true }
```

- `char`: mã nhân vật (`truu`, `moon`, `lyn`, `su`, `ian`, `kens`, …). Mã lạ → `kens`.
- `style`, `core`: lối chơi và lõi vợt. Bản thử 2v2 **chỉ nhận Toàn diện + Cân bằng** (`toan-dien`, `can-bang`) cho tới khi Lối chơi Ngày 4 được gộp và có đường xác nhận qua vé. Giá trị khác bị thay bằng giá trị trung tính; ghế trong `snapshot` luôn mang giá trị **máy chủ đã xác nhận**.
- `wait3d`: như 1v1, trận chờ `ready3d` của máy này (tối đa 45 giây).

## 3. Luật trên máy chủ

### 3.1 Luật tính điểm

- Xếp hạng và trận thường: Nhanh (`fast`), tới 11 cách 2.
- Phòng bạn bè: chủ nhóm chọn `std` (Chuẩn) hoặc `fast` (Nhanh), tới 11 cách 2.
- Chuẩn mở đầu **0–0–2**: đội giao trước chỉ có một lượt giao (`serverNumber` = 2).
- Tính điểm bằng `scorePoint` của lõi chung (như chế độ đánh đôi offline).

### 3.2 Bố trí sân (theo `serveSpots2` offline)

- Người giao đứng ô của mình theo `right`: nếu người giao đang đứng ô phải của đội thì giao từ ô phải. Người nhận là người **đứng chéo** bên kia (`RCV` offline).
- Đồng đội người giao đứng cuối sân ô kia; đồng đội người nhận đứng sát vạch bếp. Vị trí cụ thể nằm trong sự kiện `serve.pos`.
- Ca bắt buộc (có kiểm thử): A1 thua pha, B1 thua pha, rồi B2 giao **từ ô trái** sang A2 dù tỷ số vẫn 0–0 (luật Chuẩn).

### 3.3 Ai đánh quả này

Mỗi lần bóng sang sân một đội, máy chủ chọn **một** ghế phụ trách và phát `assign`:

1. Quả giao: chỉ người nhận (`receiverSeat`) được đánh. Người kia đánh → mất điểm (`Sai người đỡ giao`).
2. Sau quả giao: ghế phụ trách là người **kịp** tới điểm chạm; cả hai kịp thì người **gần** hơn (giống `assignRecv` offline).
3. Đồng đội vẫn được cứu nếu lúc chạm đứng gần bóng hơn người phụ trách ít nhất **0,8 m**, hoặc người phụ trách không thể tới (ngoài tầm theo dự báo).
4. Bot nhường người thật: nếu ghế bot được phân công nhưng đồng đội người thật kịp tới, máy chủ phân công cho người thật.
5. Xét vị trí **tại thời điểm chạm** (lùi tối đa 200 ms như 1v1). Mỗi lượt bóng sang sân, đội chỉ được **một** cú hợp lệ. Cú thứ hai (kể cả hai tin `hit` của hai người tới gần nhau) bị `reject` `taken`: tin tới máy chủ trước và hợp lệ được tính, vì cú đã phát `launch` thì không rút lại.
6. Luật hai nảy, lỗi vô lê trong bếp, biên, chạm lưới giữ như 1v1.

`assign` chỉ để hiển thị và cho bot. Cú của người khác vẫn được tính nếu đúng điều 3.

## 4. Tin nhắn trong phòng trận `pik_doi_tran`

### 4.1 Máy khách → máy chủ

| Tin | Dữ liệu | Ghi chú |
|---|---|---|
| `ready3d` | `{}` | Đã tải xong sân |
| `move` | `{x, z, t}` | ~15 lần/giây, tọa độ máy chủ, `t` giờ trận |
| `serve` | `{k, aim}` | `k`: `giu`, `tan`, `bat`; `aim` −1..1 |
| `hit` | `{t, kind, aim, rel}` | như 1v1 |
| `callout` | `{k}` | `mine` (của tôi), `net` (lên lưới), `dink` (đánh dink) |
| `ping` | `{c}` | đo mạng |
| `sync` | `{}` | xin `snapshot` |
| `leave` | — | dùng `room.leave(true)`: chủ động thoát = bỏ trận |

Giới hạn chung 60 tin/giây như 1v1, tính theo giờ trận: khi kiểm thử tua đồng hồ trọng tài thì giới hạn giờ thật nhân theo hệ số tua (`rateLimit2`), sản xuất luôn hệ số 1. Vượt giới hạn thì phòng bỏ tin, kể cả `hit` và `serve`, và chỉ gửi một `reject rate-limit` mỗi giây.

### 4.2 Máy chủ → máy khách

| Tin | Gửi cho | Khi nào |
|---|---|---|
| `welcome` | người mới vào / vào lại | `mySeat`, `myTeam`, luật, `snapshot` |
| `snapshot` | người xin / vào lại | trạng thái đầy đủ |
| `countdown` | cả phòng | đếm ngược trước pha đầu |
| `serve` | cả phòng | dựng lượt giao |
| `launch` | cả phòng | một cú hợp lệ (cả giao) |
| `assign` | cả phòng | ghế phụ trách lượt bóng này |
| `point` | cả phòng | hết pha |
| `pause` / `resume` | cả phòng | rớt mạng / tiếp tục |
| `control` | cả phòng | ghế đổi người điều khiển (người ↔ bot) |
| `seat` | cả phòng | trạng thái kết nối của một ghế đổi |
| `callout` | **chỉ đồng đội** | đồng đội gọi |
| `end` | cả phòng | hết trận (chỉ phát một lần) |
| `result` | **từng người** | MMR, Sao, lý do của riêng người đó |
| `reject` | người gửi | ý định bị từ chối |
| `pong` | người gửi | đo mạng |

Colyseus vẫn đồng bộ trạng thái gọn 15 lần/giây (`phase`, `score0`, `score1`, `seats` với `x`, `z`, `conn`, `controller`) để vẽ vị trí. Sự kiện và `snapshot` mới là nguồn chính của luật.

### 4.3 Snapshot

```json
{
  "type": "snapshot",
  "matchId": "6f1c0a52-0c1e-4c86-9a5e-1f7d2b3c4d5e",
  "kind": "hang",
  "seq": 418,
  "rallyId": 23,
  "phase": "rally",
  "rules": "fast",
  "target": 11,
  "score": [7, 5],
  "servingSide": 0,
  "serverSeat": "A2",
  "receiverSeat": "B2",
  "serverNumber": 1,
  "right": ["A2", "B1"],
  "serveX": -1.05,
  "assignedSeat": "B1",
  "serverTime": 412.533,
  "seats": [
    { "seat": "A1", "team": 0, "name": "Trung", "char": "kens", "style": "toan-dien", "core": "can-bang", "x": -1.4, "z": 6.1, "conn": "on", "controller": "human", "bot": null, "rejoinAt": null, "party": "p1" },
    { "seat": "A2", "team": 0, "name": "Lan", "char": "moon", "style": "toan-dien", "core": "can-bang", "x": 1.2, "z": 2.6, "conn": "off", "controller": "bot", "bot": "mid", "rejoinAt": 1797423611000, "party": "p1" },
    { "seat": "B1", "team": 1, "name": "Minh", "char": "lyn", "style": "toan-dien", "core": "can-bang", "x": -1.0, "z": -2.5, "conn": "on", "controller": "human", "bot": null, "rejoinAt": null, "party": null },
    { "seat": "B2", "team": 1, "name": "BOT Vừa", "char": "su", "style": "toan-dien", "core": "can-bang", "x": 1.5, "z": -6.2, "conn": "on", "controller": "bot", "bot": "mid", "rejoinAt": null, "party": null }
  ],
  "ball": { "shot": 96, "rallyId": 23, "by": "A1", "team": 0, "hits": 4, "kind": "drive", "serve": false, "t0": 411.92, "p": { "x": -0.8, "y": 0.9, "z": 5.2 }, "v": { "x": 0.6, "y": 2.1, "z": -14.8 }, "w": 6.0 },
  "deadline": null,
  "pauseUntil": null,
  "winner": -1,
  "reason": ""
}
```

- `phase`: `waiting`, `countdown`, `serve`, `rally`, `point`, `paused`, `ended`.
- `score[0]` là đội A, `score[1]` là đội B. `servingSide` là đội đang giao.
- `serverNumber`: 1 hoặc 2 (luật Chuẩn; luật Nhanh luôn 1).
- `right[team]`: ghế đang đứng ô phải của đội đó.
- `seats[i].conn`: `on`, `off` (đang rớt, còn quyền vào lại tới `rejoinAt`), `gone` (đã bỏ trận).
- `seats[i].controller`: `human` hoặc `bot`. `seats[i].bot`: mức bot đang điều khiển (`easy`, `mid`) hoặc `null`. Ghế bot từ đầu có tên `BOT <mức>`; giao diện **phải hiện nhãn BOT**.
- `seats[i].party`: mã nhóm tự lập (hai người cùng nhóm luôn cùng đội), `null` nếu ghép ngẫu nhiên. Chỉ là nhãn, không phải khóa vào nhóm.
- `ball`: cú gần nhất của pha đang đánh (máy khách tự mô phỏng đường bay bằng `Trajectory` như 1v1), `null` khi không có bóng.
- `deadline`: hạn 10 giây giao bóng (giờ trận) khi `phase = serve`. `pauseUntil`: giờ thật (ms) bot sẽ vào thay nếu chưa ai về, khi `phase = paused`.

### 4.4 Ví dụ từng sự kiện

Vào trận (`welcome`, gửi riêng):

```json
{ "type": "welcome", "matchId": "6f1c…", "mySeat": "A1", "myTeam": 0, "kind": "hang", "rules": "fast", "target": 11, "now": 0, "scale": 1, "rejoinS": 60, "snapshot": { "…": "như 4.3" } }
```

Đếm ngược và dựng lượt giao (0–0, luật Nhanh, đội A giao trước):

```json
{ "type": "countdown", "seq": 1, "t": 0, "until": 3 }
{ "type": "serve", "seq": 2, "t": 3, "rallyId": 1, "replay": false, "score": [0, 0], "servingSide": 0, "serverSeat": "A1", "receiverSeat": "B1", "serverNumber": 1, "right": ["A1", "B1"], "serveX": 1.05, "deadline": 13,
  "pos": { "A1": { "x": 1.05, "z": 7.055 }, "A2": { "x": -1.6275, "z": 6.855 }, "B1": { "x": -1.4175, "z": -6.955 }, "B2": { "x": 1.47, "z": -2.53 } } }
```

Giao, phân công, đánh trả:

```json
{ "type": "launch", "seq": 3, "t": 4.21, "rallyId": 1, "shot": 1, "by": "A1", "team": 0, "hits": 1, "kind": "serve", "serve": true, "p": { "x": 1.05, "y": 0.95, "z": 6.905 }, "v": { "x": -1.2, "y": 3.9, "z": -11.6 }, "w": 0 }
{ "type": "assign", "seq": 4, "t": 4.21, "rallyId": 1, "team": 1, "seat": "B1", "why": "receiver" }
{ "type": "launch", "seq": 5, "t": 5.37, "rallyId": 1, "shot": 2, "by": "B1", "team": 1, "hits": 2, "kind": "drive", "serve": false, "p": { "x": -1.3, "y": 0.7, "z": -6.4 }, "v": { "x": 0.8, "y": 3.1, "z": 12.9 }, "w": 4 }
{ "type": "assign", "seq": 6, "t": 5.37, "rallyId": 1, "team": 0, "seat": "A2", "why": "closer" }
```

`why`: `receiver` (quả giao), `reach` (chỉ người này kịp), `closer` (cả hai kịp, người này gần hơn), `human` (bot nhường người thật). Cú cứu của đồng đội không đổi `assign`, chỉ có `launch` với `by` là người cứu.

Điểm:

```json
{ "type": "point", "seq": 9, "t": 8.02, "rallyId": 1, "winner": 1, "reason": "Ra ngoài", "fault": "A2", "kind": "point", "score": [0, 1], "servingSide": 1, "serverSeat": "B1", "serverNumber": 1, "right": ["A1", "B1"], "finished": false, "gamePoint": false, "hits": 3 }
```

`reason` giữ chữ của game (`Ra ngoài`, `Chạm lưới`, `Bóng nảy 2 lần`, `Giao hỏng`, `Đánh bóng chưa nảy`, `Vô lê trong bếp`, `Quá 10 giây chưa giao`, `Lỗi`) và thêm `Sai người đỡ giao`. `fault`: ghế gây lỗi (nếu xác định được), để hiện thông báo điểm. `kind`: `point`, `side-out`, `second-server` như `scorePoint`.

Gọi đồng đội (chỉ đồng đội nhận; người gửi không nhận lại):

```json
{ "type": "callout", "t": 9.4, "seat": "A1", "k": "mine" }
```

Mất mạng → tạm dừng → bot thay:

```json
{ "type": "seat", "seq": 40, "seat": "A2", "conn": "off", "rejoinAt": 1797423611000, "drops": 1 }
{ "type": "pause", "seq": 41, "t": 61.3, "rallyId": 9, "seats": ["A2"], "until": 1797423556000 }
{ "type": "control", "seq": 42, "t": 61.3, "seat": "A2", "controller": "bot", "bot": "mid", "why": "drop" }
{ "type": "resume", "seq": 43, "t": 61.3, "replay": true }
{ "type": "serve", "seq": 44, "t": 61.3, "rallyId": 10, "replay": true, "…": "điểm, người giao, ô đứng như trước pha dở" }
```

Trở lại (quyền điều khiển chỉ trả ở lượt giao kế tiếp):

```json
{ "type": "seat", "seq": 57, "seat": "A2", "conn": "on", "rejoinAt": null, "drops": 1 }
{ "type": "point", "seq": 61, "…": "…" }
{ "type": "control", "seq": 62, "t": 80.1, "seat": "A2", "controller": "human", "bot": null, "why": "back" }
{ "type": "serve", "seq": 63, "…": "…" }
```

`control.why`: `drop` (rớt mạng), `back` (người về), `third-drop` (từ lần rớt thứ ba bot vào ngay), `abandon` (người bỏ trận, bot giữ tới hết). Ghế đã `abandon` không trả lại.

Hết trận (phát một lần; người vào lại sau đó nhận lại `end` và `result` của mình):

```json
{ "type": "end", "seq": 220, "t": 498.7, "winner": 0, "score": [11, 8], "reason": "Hết trận", "forfeit": false, "abandoned": [] }
```

`reason` khác: `Đội bạn rời trận` (cả đội vắng 60 giây), `Gian lận`, `Hủy trận: cả hai đội vắng` (khi đó `winner: -1`, `cancelled: true`, không có `result` thưởng). `abandoned`: các ghế đã bỏ trận.

Kết quả riêng từng người (xếp hạng, bốn người thật):

```json
{ "type": "result", "matchId": "6f1c…", "kind": "hang", "mySeat": "A1", "won": true, "abandoned": false,
  "mmr": { "before": 1032, "after": 1049, "delta": 17, "tier": "Bronze", "season": "2026-12" },
  "stars": 20, "starsWant": 20, "starsReason": "win", "wallet": { "stars": 340, "rev": 18 },
  "rewards": { "missions": true, "passXp": true }, "reduced": false, "note": null }
```

Trận có BOT từ đầu (không MMR):

```json
{ "type": "result", "matchId": "…", "kind": "hang_bot", "mySeat": "B1", "won": false, "abandoned": false, "mmr": null, "stars": 3, "starsWant": 3, "starsReason": "loss", "wallet": { "stars": 323, "rev": 19 }, "rewards": { "missions": true, "passXp": true }, "reduced": false, "note": "Trận có BOT: không tính MMR" }
```

`kind`: `hang` (bốn người thật lúc bắt đầu), `hang_bot` (có bot từ đầu), `thuong`, `ban`. Bot thay giữa trận giữ `kind` gốc.
`starsReason`: `win`, `loss`, `abandon` (bỏ trận), `same_opp` (gặp cùng đối thủ từ trận thứ 4 trong ngày, chung 1v1 và 2v2: không Sao, không nhiệm vụ, không XP Pass), `friend` (phòng bạn bè), `cancelled` (hủy trận), `short` (dưới 60 giây, 8 pha hoặc đội trả dưới 6 cú), `idle` (không trả cú nào, hoặc trả dưới 50% số pha bóng tới mình), `absent` (bot giữ ghế quá 50% số pha), `unverified`, `new_account`. `rewards.missions`/`passXp` cho biết trận có tính nhiệm vụ và XP Pass không. `reduced: true` khi được giảm 50% điểm trừ vì đồng đội ghép ngẫu nhiên bỏ sớm. Kết quả chưa ghi được (kho lỗi) thì không có `result`, chỉ có `end`; máy khách hiện "Đang ghi kết quả" rồi thôi.

## 5. Hàng chờ `pik_doi_cho`

Vào một mình: `joinOrCreate('pik_doi_cho', {ticket, name, char, style, core})`. Vào theo cặp: chủ nhóm bấm tìm trong phòng nhóm (mục 6); máy chủ tự đưa cả cặp vào, mỗi người vẫn nhận tin ở phòng nhóm.

```json
{ "type": "queued", "mode": "doi_hang", "partySize": 1, "botPlanS": [10, 20, 25] }
{ "type": "waiting", "waitS": 12, "found": 3, "window": 200 }
{ "type": "matched", "reservation": { "…": "chỗ đã giữ" }, "mySeat": "B2", "kind": "hang_bot",
  "seats": [ { "seat": "A1", "name": "Trung", "char": "kens", "bot": null, "party": "p1" }, { "seat": "A2", "name": "Lan", "char": "moon", "bot": null, "party": "p1" }, { "seat": "B1", "name": "Minh", "char": "lyn", "bot": null, "party": null }, { "seat": "B2", "name": "Bạn", "char": "su", "bot": null, "party": null } ],
  "bots": 0, "mmrCounted": true }
{ "type": "match-failed", "reason": "Máy chủ chưa tạo được trận. Vào hàng lại để thử tiếp." }
```

- `found`: số người thật hàng chờ đang gom được cho trận của bạn. `window`: khoảng MMR đang nới (±).
- Hủy tìm: `room.leave()`. Hủy rồi vào lại cần vé mới. Ghép xong mà chưa kịp vào trận thì chỗ được giữ 20 giây.
- `matched.bots` > 0 hoặc `kind = hang_bot`: giao diện hiện **có BOT** và **không tính MMR** trước khi vào trận (`mmrCounted: false`).
- Lịch thêm bot *(đề xuất theo yêu cầu)*: đủ 4 người thì ghép ngay; từ giây 10 nhận 3 người + 1 bot, từ giây 20 nhận 2 + 2, từ giây 25 nhận 1 + 3.
- MMR tìm đối thủ của một cặp = 60% người cao + 40% người thấp. Cặp xếp hạng chênh trong cặp quá 400 không tìm được `doi_hang` (chủ nhóm nhận `reject {type: 'find', reason: '[pair-gap] …'}`), vẫn chơi `doi_thuong` được.
- Ưu tiên đủ 4 người thật; cặp tự lập gặp cặp tự lập trước; bốn người lẻ thì người cao nhất + thấp nhất gặp hai người giữa. Có bot: cặp một đội, người lẻ sang đội kia; hai người lẻ chia hai đội. Bot lấp chỗ theo MMR trung bình, tối đa Vừa.
- Ghép xong mà máy chủ không tạo được trận: `match-failed`; người lẻ bị đóng kết nối 4005 (vào hàng lại ngay với vé mới), nhóm vẫn giữ, chủ nhóm bấm `find` lại.

## 6. Nhóm và mời bạn `pik_doi_nhom`

Nhóm chỉ dành cho hai người đi tìm trận Đấu thường hoặc Xếp hạng. Đấu với bạn bè (4 người, có bot, chọn luật) dùng phòng riêng ở mục 6a; vé `doi_ban` vào phòng nhóm bị từ chối `[ticket]`.

Tạo nhóm: `create('pik_doi_nhom', {ticket, name, char, wait3d})`. Mã nhóm là `roomId`: 6 ký tự từ `ABCDEFGHJKMNPQRSTUVWXYZ23456789` (bỏ 0/O, 1/I/L để đọc qua điện thoại), không trùng với nhóm đang mở. Mời: đường dẫn `…/#<cờ của trang>,nhom=<mã>` (máy khách dựng trong `site/doi/party.mjs`), hoặc gõ mã ở màn Nhập mã nhóm. Bạn vào: `joinById(mã, {ticket, …})`. Nhóm sống tối đa 10 phút khi chưa vào trận. Nhóm đủ 2 người (hoặc đang tìm trận) thì Colyseus khóa phòng: người sau nhận lỗi `room "…" is locked`; mã sai hoặc nhóm đã hủy thì Colyseus báo không tìm thấy phòng.

Máy chủ → máy khách:

```json
{ "type": "party", "code": "QZ6X2X", "leader": 0, "you": 1, "mode": "doi_hang", "queued": false, "max": 2, "gap": false, "rejoinS": 30,
  "members": [ { "slot": 0, "name": "Trung", "char": "kens", "team": 0, "ticketOk": true, "ready": true, "conn": "on", "mmr": 1180 },
               { "slot": 1, "name": "Lan", "char": "moon", "team": 0, "ticketOk": true, "ready": false, "conn": "off", "mmr": null } ] }
```

- `leader` luôn là 0: chuyển trưởng nhóm thì máy chủ đưa người đó lên ô 0.
- `ready`: trưởng nhóm luôn `true`; người khác bấm Sẵn sàng. Đổi chế độ thì mọi người khác về chưa sẵn sàng.
- `conn: 'off'`: đang mất kết nối, còn giữ chỗ `rejoinS` giây.
- `mmr`: MMR đôi đọc nền sau khi vào (`null` khi chưa đọc xong). `gap: true` khi `doi_hang`, đủ 2 người, đã biết MMR cả hai và chênh quá 400: giao diện khóa Tìm trận và gợi ý Đấu thường.

Máy khách → máy chủ:

| Tin | Ai gửi | Dữ liệu |
|---|---|---|
| `mode` | chủ nhóm | `{mode: 'doi_hang' \| 'doi_thuong'}` |
| `ready` | thành viên (không phải chủ nhóm) | `{ready: boolean}` |
| `lead` | chủ nhóm | `{slot}` giao trưởng nhóm cho người đang có mặt |
| `find` | chủ nhóm | bắt đầu tìm (tối đa 2 người, luôn cùng đội) |
| `cancel` | chủ nhóm | hủy tìm |
| `kick` | chủ nhóm | `{slot}` (người bị mời ra nhận mã đóng 4007) |
| `disband` | chủ nhóm | hủy nhóm: mọi người nhận mã đóng 4008, mã hết hiệu lực ngay |
| `ticket` | thành viên có `ticketOk: false` | `{ticket}` vé mới đúng chế độ của nhóm |

`find` bị từ chối (`reject {type:'find', reason}`) khi: đồng đội chưa sẵn sàng `[not-ready]`, đồng đội mất kết nối `[offline]`, chênh MMR `[pair-gap]`, vé sai chế độ `[ticket]`, có người bị khóa `[locked]`.

Máy chủ gửi thêm `queued`, `waiting`, `matched`, `match-failed` như mục 5 vào phòng nhóm. Phòng nhóm tự chạy nhịp ghép khi đang tìm, nên nhóm vẫn được ghép (có bot theo lịch) khi không có ai ở hàng chờ lẻ. `mode` của nhóm phải khớp `mode` trong vé của **từng** người; người có vé khác chế độ nhận `party-need-ticket {slot, mode}` và máy khách tự lấy vé mới rồi gửi `ticket {ticket}`.

Rớt mạng trong nhóm: người đó thành `conn:'off'`, đồng đội về chưa sẵn sàng, nhóm đang tìm thì dừng tìm; trưởng nhóm rớt thì quyền chuyển cho người còn lại. Vào lại trong `rejoinS` giây (Colyseus tự nối lại) thì giữ chỗ; quá hạn thì rời nhóm và tài khoản được giải phóng. Hai tab cùng tài khoản: tab sau nhận `[busy]`.

## 6a. Phòng riêng `pik_doi_phong`

Tạo: `create('pik_doi_phong', {ticket, name, char, wait3d})` với vé `doi_ban`. Vào: `joinById(mã, …)`. Mã 6 ký tự cùng bảng chữ với nhóm và không trùng mã nhóm đang mở. Mời: `…/#<cờ của trang>,phong=<mã>` (`site/doi/room.mjs`). Người tạo là chủ phòng. Phòng đóng sau 30 phút không ai thao tác ở sảnh. Một tài khoản chỉ ở một nơi (hàng chờ, nhóm hoặc phòng): nơi thứ hai nhận `[busy]`.

Phòng có 4 ô: ô 0–1 là Đội A, ô 2–3 là Đội B. Mỗi ô trống, có BOT hoặc có người. Người mới vào lấy ô trống đầu tiên, hết ô trống thì thay một BOT, hết cả hai thì nhận `[room-full]`. Phòng đang đấu thì người mới nhận `[room-busy]`. Đủ 4 người hoặc đang tạo trận thì Colyseus khóa phòng (`room "…" is locked`).

Máy chủ → máy khách:

```json
{ "type": "room", "code": "QZ6X2X", "you": 0, "host": 0, "rules": "fast", "level": "mid", "maxLevel": "mid", "phase": "lobby", "round": 0, "rejoinS": 30, "blocker": "[slots]",
  "slots": [ { "slot": 0, "team": 0, "kind": "human", "name": "Trung", "char": "kens", "host": true, "ready": true, "conn": "on", "away": false },
             { "slot": 1, "team": 0, "kind": "bot", "name": "BOT Vừa" },
             { "slot": 2, "team": 1, "kind": "human", "name": "Lan", "char": "moon", "host": false, "ready": false, "conn": "off", "away": false },
             { "slot": 3, "team": 1, "kind": "empty" } ] }
```

- `phase`: `lobby` (sảnh), `starting` (đang tạo trận), `playing` (đang đấu). `round` tăng mỗi trận.
- `blocker`: lý do chủ phòng chưa bấm Bắt đầu được (`[slots]` còn ô trống, `[offline]` có người mất kết nối, `[not-ready]` có người chưa sẵn sàng), rỗng khi bắt đầu được.
- `level`: độ khó BOT, không vượt `maxLevel` (giới hạn `doubles.maxBot` của máy chủ).
- `away`: người đó chưa về phòng sau trận.

Máy khách → máy chủ:

| Tin | Ai gửi | Dữ liệu |
|---|---|---|
| `seat` | ai cũng được | `{slot}` sang ô trống (đổi đội hoặc đổi chỗ) |
| `bot` | chủ phòng | `{slot, on}` thêm BOT vào ô trống hoặc bỏ BOT |
| `fill` | chủ phòng | thêm BOT vào mọi ô trống |
| `level` | chủ phòng | `{level}` độ khó BOT |
| `rules` | chủ phòng | `{rules: 'std' \| 'fast'}`; mọi người khác về chưa sẵn sàng |
| `ready` | người không phải chủ phòng | `{ready}` |
| `kick` | chủ phòng | `{slot}` người bị mời ra nhận mã đóng 4007, tài khoản được giải phóng ngay |
| `lead` | chủ phòng | `{slot}` giao chủ phòng cho người đang có mặt |
| `start` | chủ phòng | tạo trận; bị từ chối `reject {type:'start', reason}` theo `blocker` |
| `back` | ai cũng được, sau trận | `{again}` về phòng; `again: true` là sẵn sàng đấu lại ngay |
| `disband` | chủ phòng | hủy phòng: mọi người nhận mã đóng 4008 |

Bắt đầu: máy chủ dựng 4 ghế theo ô (Đội A ô 0–1 vào ghế A1, A2; Đội B ô 2–3 vào B1, B2), BOT theo `level`, tạo `pik_doi_tran` kiểu `ban` và gửi `matched` như mục 5 kèm `round` và `room`. Trận kiểu `ban` ghi `reason: 'friend'`: không Sao, không MMR, không khóa bỏ trận, không tính nhiệm vụ hay XP Pass (mục 11). Sau trận mọi người ở lại phòng (`away: true`) cho đến khi gửi `back`; phòng trận đóng thì phòng riêng tự về sảnh.

Rớt mạng: ở sảnh giữ chỗ `rejoinS` (30) giây; đang đấu giữ chỗ 15 phút để người đó vào lại trận. Chủ phòng rớt hoặc rời thì quyền chủ chuyển cho người đang có mặt. Không còn ai thì phòng đóng.

## 7. Rớt mạng và vào lại

- Rớt mạng (lần 1, 2): tạm dừng tối đa **5 giây** (`pause.until`). Về kịp thì giao lại pha dở. Chưa về thì bot vào thay (`control why=drop`), giao lại pha dở. Điểm, người giao, ô đứng giữ nguyên.
- Mỗi pha chỉ bị giao lại **một lần**: ai rớt trong pha đã giao lại thì bot vào ngay, không dừng. Hai người rớt cùng lúc chung một lần tạm dừng.
- Từ lần rớt thứ ba: bot vào ngay (`why=third-drop`), không tạm dừng, pha chơi tiếp.
- Quyền vào lại: 60 giây mỗi lần rớt (`rejoinAt`). Về rồi thì điều khiển chỉ trả lại ở lượt giao kế tiếp.
- Vắng cộng dồn quá **90 giây**, hoặc chủ động thoát (`leave(true)`): bỏ trận (`conn = gone`, `why=abandon`, đóng 4006). Bot đánh tiếp tới hết; người bỏ vẫn tính thua và 0 Sao kể cả khi đội thắng.
- Cả đội (mọi người thật của một đội) vắng liên tục **60 giây**: đội đó thua (`end.forfeit = true`, `reason = 'Đội bạn rời trận'`).
- Vào lại: Colyseus `reconnect(reconnectionToken)` như 1v1. Ngay sau đó máy chủ gửi `welcome` (kèm `snapshot`); nếu trận đã hết thì gửi thêm `end` và `result` của mình.
- Cả hai đội cùng vắng hết người (Trung chốt 16/12): **hủy trận, không thắng thua**, không Sao, không MMR, không tính bỏ trận cho ai. Cách áp dụng: khi đồng hồ 60 giây của một đội hết hạn, nếu lúc đó đội kia cũng đang vắng hết người thật thì hủy trận (`end` với `winner: -1`, `reason: 'Hủy trận: cả hai đội vắng'`, `cancelled: true`); nếu đội kia còn người thì đội vắng thua như trên. Trận chỉ có người thật ở một đội (đội kia toàn bot) thì không áp dụng ca này.

## 8. Bảng đối chiếu với 1v1

| 1v1 | 2v2 | Ghi chú |
|---|---|---|
| `side` 0/1 | `team` 0/1 + `seat` | |
| `server` (phía) | `servingSide` + `serverSeat` | |
| `launch.seq` | `launch.shot` | `seq` 2v2 là số sự kiện |
| `launch.by` (phía) | `launch.by` (ghế) + `launch.team` | |
| `serve.pos [Pos, Pos]` | `serve.pos {A1…B2}` | |
| `welcome.side` | `welcome.mySeat`, `welcome.myTeam` | |
| `rating` | `result` | gửi riêng từng người |
| `pause.side` | `pause.seats[]` | |
| — | `assign`, `control`, `seat`, `callout`, `snapshot`, `sync` | mới |

## 9. Giao diện module (PR 1)

Lõi chung `packages/shared/src/doubles.ts` (dựng vào `site/shared/pik-shared.js`, không dùng THREE hay DOM, Codex nối phía trình duyệt được):

| Hàm / hằng | Ý nghĩa |
|---|---|
| `Seat`, `SEATS`, `TEAM_SEATS`, `isSeat`, `teamOf(seat)`, `seatMate(seat)` | Ghế, đội, đồng đội (`mateOf` offline). `seatMate` dùng thẳng làm tham số `mate` của `scorePoint` |
| `startDoubles(firstServer)` | `DoublesState<Seat>` đầu trận: `{num: 2, sv: 'A1' \| 'B1', right: ['A1', 'B1']}` (0–0–2) |
| `serverNumber(rules, d)` | 1 hoặc 2 để hiện (luật Nhanh luôn 1) |
| `receiverOf(d, servingSide)` | Người nhận giao (`RCV` offline) |
| `doublesSpots(d, servingSide)` | `{server, receiver, serveX, fromRight, pos{A1..B2}, contact}` (`serveSpots2` offline, tọa độ máy chủ) |
| `assignBall(hits, receiver, [cand, cand])` | Chọn người đỡ: `{seat, why, reachable}` (`assignRecv` offline + bot nhường người) |
| `assignSlack(timeLeft, dist, maxSp, react)` | Thời gian dư để tới chỗ chạm |
| `maySave(hitter, assignment, hitterDist, assignedDist)` | Luật cứu bóng 0,8 m |
| `ASSIGN` | Ngưỡng: `bothSlack` 0,25 s, `margin` 0,15 s, `saveCloser` 0,8 m |

Trọng tài đôi `packages/server/src/doubles-engine.ts` (lớp `DoublesEngine`, không phụ thuộc Colyseus; trọng tài 1v1 `engine.ts` không đổi):

- Ý định: `move(seat, {x, z, t})`, `serve(seat, {k, aim})`, `hit(seat, {t, kind, aim, rel})` trả `{ok}` hoặc `{ok: false, reason}` với lý do ở mục 1.
- Điều khiển: `setController(seat, 'human' | 'bot')`, `pause(seat)` (trả `false` khi pha đã giao lại một lần, phòng cho bot vào ngay), `resume(seat)`, `forfeit(team)`, `cancel()`.
- Sự kiện: `drain()` trả `countdown`, `serve`, `launch`, `assign`, `point`, `pause`, `resume`, `end` đúng dạng mục 4.4 (chưa có `seq`; phòng ở PR 2 đánh số).
- Kết quả: `result()` gồm tỷ số, từng pha (`fault`), `cancelled`, `replays`, số liệu từng ghế `stats[seat]` = `{hits, strokes, botHits, assigned, activeRallies, targetedRallies}`: cú của bot tách riêng, `assigned`/`targetedRallies` đo bóng được đánh tới người thật (dùng cho điều kiện thưởng PR 4).
- Người chơi tự động cho một ghế: `SeatAuto` (`src/seat-auto.ts`), chỉ đọc sự kiện công khai, chạy đón bóng khi được phân công.

Kiểm thử và mô phỏng:

```
npm test -w @pik/server                                   # gồm test/doubles.test.mjs và mốc 1v1 test/moc-1v1.test.mjs
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON packages/server/scripts/mo-phong-doi.mjs 1000   # 1.000 trận đôi, trễ 150 ms khứ hồi
```

## 10. Chạy thử 4 phiên trên máy (PR 2)

```
npm ci
PIK_2V2=1 npm run start:server          # Windows PowerShell: $env:PIK_2V2=1; npm run start:server
```

Máy chủ in `Đánh đôi 2v2: BẬT`. Phòng `pik_doi_thu` (không vé, không ghi thưởng) nhận tùy chọn:

```json
{ "name": "An", "char": "kens", "seat": "A1", "bots": 0, "rules": "fast", "wait3d": true }
```

- Người thứ nhất `joinOrCreate('pik_doi_thu', …)`. Ba người sau `joinById(roomId, …)` (hoặc `joinOrCreate`, sẽ vào phòng đang chờ). Ghế điền theo thứ tự A1, B1, A2, B2; `seat` xin một ghế cụ thể nếu còn trống.
- `bots`: số bot lấp từ cuối (ví dụ `bots: 3` để một người chơi với 3 bot, `bots: 2` cho hai tab). Chỉ người tạo phòng đặt được.
- `rules`: `fast` hoặc `std`, chỉ người tạo phòng đặt.
- Trận bắt đầu khi đủ người và mọi máy có `wait3d` đã gửi `ready3d`. Quá 20 giây chưa đủ người thì phòng gửi `cancel` và đóng.
- Mở 4 phiên: 4 tab trình duyệt (hoặc 4 máy cùng Wi-Fi tới `http://<IP>:2567`). Giả lập trễ: kiểm thử dùng `gs.simulateLatency(ms)`.
- Đổi thời gian để thử nhanh: biến `doubles` trong `packages/server/src/doubles-room.ts` (`pauseS`, `rejoinS`, `absentS`, `teamAbsentS`).

Kiểm thử phòng: `npm run test:doi -w @pik/server` (khoảng 1 phút): 4 máy qua WebSocket thật ở trễ 150 ms khứ hồi đánh hết trận, gọi đồng đội, rớt mạng (về kịp, bot thay rồi trả quyền, hai người rớt cùng lúc, lần thứ ba), chủ động thoát, cả đội vắng, hai đội cùng vắng, một người với ba bot.

Cách áp dụng quy định khi rớt mạng (PR 2):

- Hết 60 giây quyền vào lại mà chưa về thì tính **bỏ trận** ngay (không chờ đủ 90 giây cộng dồn), vì người đó không còn cách nào trở lại.
- Bot thay người lấy mức theo MMR của người đó, tối đa Vừa. Bot lấp chỗ từ đầu ở phòng thử là Vừa.
- `end` chỉ phát một lần; người vào lại sau khi hết trận nhận lại `end` (và `result` khi PR 4 có kho).

## 11. Ghi kết quả, MMR đôi và Sao (PR 4)

- Hàm SQL `pik_record_match2` (`supabase/migrations/20261218100000_danh_doi.sql`) ghi một trận với bốn ghế, đúng một lần theo mã trận. Máy chủ gọi sau `end` (thử lại 1/3/9 giây), rồi gửi `result` riêng từng người. Phòng thử `pik_doi_thu` không ghi.
- MMR đôi riêng (`pik_rating2`, từ 1.000), Elo theo đội (MMR đội = trung bình hai người, K = 32), cùng lịch mùa và 6 bậc với 1v1, chốt mùa kéo về 1.000 theo hệ số 0,5. Chỉ trận `hang` (bốn người thật lúc bắt đầu) đổi MMR.
- Sao: `hang` thắng 20, thua 8; có bot từ đầu thắng 10, thua 3; phòng bạn bè 0. Trần chung 200 Sao trận/ngày.
- Bỏ trận: 0 Sao, tính thua MMR kể cả khi đội thắng. Khóa hàng đôi 5 phút từ lần bỏ thứ 2, 30 phút từ lần thứ 3 trong 24 giờ (lỗi `[locked]`).
- Đồng đội ghép ngẫu nhiên bỏ sớm (tổng điểm lúc bỏ < 11), người còn lại vẫn tích cực và thua: điểm trừ giảm 50% (`reduced: true`). Không áp cho người cùng nhóm lập sẵn, người `idle`, `absent` hoặc chính người bỏ trận.
- Gặp cùng đối thủ (`pik_opp_today`, `supabase/migrations/20261218110000_doi_gioi_han_doi_thu.sql`): đếm hai chiều, trận 1v1 đếm cả 2v2 (`pair_limit`) và trận 2v2 đếm cả 1v1 (`same_opp`). Từ trận thứ 4 trong ngày gặp cùng đối thủ: không Sao trận, không nhiệm vụ, không XP Pass; MMR vẫn tính. Không đếm phòng bạn bè, trận hủy, trận gặp bot và đồng đội. Tính riêng từng tài khoản; ngày đổi lúc 00:00 giờ Việt Nam. Hai trận chung một người ghi cùng lúc thì ghi nối tiếp (khóa ví), trận sau thấy trận trước.
- Quyết định của Trung ngày 16/12: trận `thuong` qua hàng chờ 20/8 Sao (có bot từ đầu 10/3), không MMR; phòng bạn bè không Sao, không MMR, không nhiệm vụ, không XP Pass; người bỏ trận dù đội thắng vẫn 0 Sao và trừ MMR như thua.
- Mọi ngưỡng nằm trong bảng `pik_doi_config` để chỉnh sau mô phỏng.

## 12. Đối chiếu mạng thật với mô phỏng (PR 4, 16/12)

Câu hỏi: kiểm thử 4 máy qua mạng chỉ được khoảng 3 cú/pha, mô phỏng không mạng được 6,6.

Cách đo (`node scripts/doi-chieu-mang.mjs --rtt <ms> --rooms 12 --rallies 30 [--scale 1]`, thư mục `packages/server`): cùng seed (70000 đến 70011), luật `fast`, người chơi tự động `SeatAuto` ở cả bốn ghế (không bot), seed máy khách như `simDoubles`, cùng cách đếm (`hits` trong sự kiện `point`, tính cả cú giao). Máy chủ Colyseus thật trong cùng tiến trình, 12 phòng `pik_doi_thu`, 48 máy khách WebSocket, đồng hồ trọng tài chạy tốc độ thật (`timeScale` 1), trễ khứ hồi giả lập bằng `gs.simulateLatency(RTT)`. Mô phỏng chạy cùng seed với trễ một chiều RTT/2. Mỗi phòng đánh hết một trận (luật `fast` dưới 30 pha). Không đổi vật lý, tốc độ bóng, chỉ số hay cửa sổ đánh.

| RTT | Cú/pha mô phỏng (TB, trung vị) | Cú/pha qua mạng (TB, trung vị) | Lệnh đánh gửi / nhận / nhận đúng | Trễ chạm tới máy chủ p50 / max |
|---|---|---|---|---|
| 0 ms | 6,79 / 4 | 6,90 / 4 | 1.327 / 1.327 / 1.327 | 2 / 19 ms |
| 50 ms | 6,89 / 4 | 6,95 / 4 | 1.445 / 1.445 / 1.445 | 27 / 44 ms |
| 100 ms | 6,44 / 4 | 6,51 / 4 | 1.262 / 1.262 / 1.262 | 52 / 71 ms |
| 150 ms | 6,27 / 4 | 6,41 / 4 | 1.266 / 1.266 / 1.266 | 77 / 95 ms |
| 250 ms | 6,59 / 4 | 6,45 / 4 | 1.244 / 1.244 / 1.243 (1 `out-of-reach`) | 127 / 144 ms |
| 150 ms, đồng hồ tua 6 lần | 6,27 / 4 | **3,25 / 3** | **652 / 556** / 552 (4 `out-of-reach`), 510 tin `rate-limit` | 75 / 180 ms |
| 150 ms, tua 6 lần, giới hạn tin nhân 6 | 6,27 / 4 | 6,38 / 4 | 1.260 / 1.260 / 1.260 | 84 / 193 ms |

Mỗi dòng 225 đến 248 pha; sai số chuẩn của trung bình khoảng 0,4 cú, nên ở đồng hồ thật mạng và mô phỏng không khác nhau ở mọi mức trễ.

- Lý do hết pha: 97 đến 98% là `Bóng nảy 2 lần` sau khi người được phân công không đánh: người chơi tự động cố ý bỏ 12% số bóng (`skip`), khoảng 3% không kịp lập kế hoạch chạm; còn lại `Ra ngoài`, `Chạm lưới`.
- Phân công: 100% cú trả bóng do đúng người được phân công đánh (người chơi tự động không tranh bóng), không có `not-assigned`, `taken`, `stale`, `too-late`.
- Sai lệch thời điểm chạm (giờ máy chủ lúc xử lý trừ `t` máy khách báo) bằng RTT/2 cộng khoảng 2 ms, luôn dưới cửa sổ lùi 0,2 giây. Đồng hồ máy khách ước lượng bằng ping lệch giờ trọng tài 0,5 đến 15 ms (trung vị 8 ms).
- Máy chủ: xử lý một lệnh đánh p50 khoảng 0,3 ms, p99 khoảng 0,7 ms; một bước 60 Hz của trọng tài p99 khoảng 10 ms (đồng hồ thật, cả 48 máy khách cùng tiến trình).

**Nguyên nhân 3 cú/pha:** kiểm thử 4 máy (`test/doubles-room.test.mjs`) tua đồng hồ trọng tài 6 lần (`SCALE = 6`). Người chơi tự động gửi `move` 15 lần mỗi giây theo giờ trận, tức 90 tin mỗi giây theo giờ thật, vượt giới hạn 60 tin mỗi giây (giờ thật) của phòng. Phòng bỏ mọi tin vượt mức, kể cả `hit` và `serve`, và chỉ gửi một `reject rate-limit` mỗi giây, nên khoảng 15% lệnh đánh không tới trọng tài và người đó mất điểm. Không phải lỗi vật lý, trọng tài hay độ trễ. Ở đồng hồ thật (sản xuất luôn `timeScale` 1) không xảy ra.

Đã sửa ở PR 2 (#97) theo quyết định của Trung ngày 16/12 (tái hiện lỗi cũ: `--scale 6 --rate-scale 1`):

1. Giới hạn tin tính theo giờ trận: `rateLimit2()` = `RATE_LIMIT2 * max(1, doubles.timeScale)`. Sản xuất không đổi (hệ số 1); kiểm thử tua nhanh không còn bỏ tin.
2. Kiểm thử 4 máy kiểm thêm: không máy nào nhận `rate-limit`, và số `hit` máy khách gửi bằng số `hit` trọng tài nhận (sau khi sửa: 52/52, 48/48 qua các lần chạy). Một trận chỉ 15 đến 16 pha nên số cú/pha của riêng kiểm thử này dao động mạnh (3,8 đến 4,5 qua các lần chạy); số đo đáng tin là bảng trên.
3. Còn mở: khi bỏ `hit` hoặc `serve` vì vượt giới hạn thì gửi `reject` cho từng tin, để máy khách 3D biết cú đánh không được tính. Phòng 1v1 (`room.ts`, các kiểm thử cũng tua 6 lần) có cùng mẫu giới hạn, chưa đo, chưa sửa.

## 13. Tích hợp giao diện 3D (gửi Codex)

- Hợp đồng dữ liệu: mục 1 (quy ước, giờ trận, đồng bộ đồng hồ), mục 2 (phòng, vé), mục 4 (tin nhắn hai chiều, sự kiện có `seq`, `snapshot`), mục 7 (rớt mạng), mục 11 và tin `result` (mục 4.2). Hằng số và hàm dùng chung ở `site/shared/pik-shared.js`.
- Chạy máy chủ trên máy: `npm ci`, rồi `PIK_2V2=1 npm run start:server` (cổng 2567, in `Đánh đôi 2v2: BẬT`). Windows PowerShell: `$env:PIK_2V2=1; npm run start:server`. Giả lập trễ khứ hồi cho cả máy chủ: thêm biến `COLYSEUS_LATENCY=150` (mili giây).
- Bốn phiên: phòng thử `pik_doi_thu` (mục 10). Phiên đầu `joinOrCreate('pik_doi_thu', { name, char, rules: 'fast', wait3d: true })`, ba phiên sau `joinById(roomId, { name, char, wait3d: true })` hoặc `joinOrCreate`. Có thể xin ghế bằng `seat: 'A1' | 'B1' | 'A2' | 'B2'`. Một người với ba bot: `bots: 3`; hai tab và hai bot: `bots: 2`. Trận bắt đầu khi đủ người và mọi phiên có `wait3d` đã gửi `ready3d`.
- Nhịp gửi: tổng mọi tin của một máy (kể cả `move`, `ping`, `hit`) không quá 60 tin mỗi giây theo giờ thật. Nên gửi `move` 15 đến 20 lần mỗi giây và `ping` 2 lần mỗi giây; vượt giới hạn thì phòng bỏ tin, kể cả cú đánh (mục 12).
- `hit.t` là giờ trận lúc chạm theo đồng hồ đã đồng bộ bằng `ping`/`pong`; tới máy chủ trễ quá 0,2 giây giờ trận thì bị `stale`.
- Đo lại mạng sau khi tích hợp: `node scripts/doi-chieu-mang.mjs --rtt 150` (mục 12).
