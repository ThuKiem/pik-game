# Xếp hạng 1v1: ghép trận, bot lấp chỗ và MMR (Ngày 3)

Nối tiếp phòng 1v1 ở [phong-1v1.md](phong-1v1.md). Mã ở `packages/server/src` (`matchmaker.ts`, `ranked.ts`, `bot.ts`, `rating.ts`, `store.ts`) và `supabase/migrations/20261215120000_xep_hang_mmr.sql`.

## Bật và tắt

Xếp hạng chỉ mở ở môi trường thử nghiệm cho tới khi Codex kiểm xong vé vào trận. Mặc định máy chủ **không** mở phòng `pik_xep_hang` và `pik_hang_1v1`: máy khách vào hàng chờ sẽ bị từ chối, phòng 1v1 qua link vẫn chạy bình thường.

- Bật trên máy thử: `PIK_RANKED=1 PIK_TICKET_SECRET=<khóa> npm start -w @pik/server`. Máy chủ in `Xếp hạng: BẬT` lúc khởi động.
- Thiếu `PIK_TICKET_SECRET` hoặc khóa ngắn hơn 32 ký tự thì xếp hạng vẫn tắt (máy chủ in cảnh báo).
- `PIK_ENV=production` luôn tắt xếp hạng, kể cả khi có `PIK_RANKED=1` (máy chủ in cảnh báo).
- Khi nhúng máy chủ trong mã: `startServer({ ranked: true, ticketSecret })`; mặc định là tắt.
- Chỉ nhận tài khoản đã xác nhận email: thêm `PIK_RANKED_VERIFIED=1` (hoặc `startServer({ requireVerified: true })`). Mặc định **tắt**, mọi tài khoản đã đăng nhập đều vào được, chờ Trung chốt điều kiện vào xếp hạng. Khi bật, vé có `verified: false` bị từ chối với lý do "cần xác nhận email trước khi chơi xếp hạng"; máy chủ in rõ đang ở chế độ nào lúc khởi động.

## Vé vào trận

Mã người chơi ở hàng chờ lấy từ vé có chữ ký, không lấy từ máy khách (Master Plan 6.5 mục 6, `get-match-ticket`).

1. Người chơi đã đăng nhập gọi `POST /rest/v1/rpc/pik_match_ticket` (hàm SQL trong `supabase/migrations/20261215140000_ve_vao_tran.sql`, chỉ vai trò `authenticated`). Hàm trả `{ticket, exp}`.
2. Vé là JWT HS256: `{iss: "pik", aud: "pik-match", sub: <mã tài khoản>, mode: "ranked", verified, iat, exp, jti}`, sống 60 giây. `verified` là đã xác nhận email và không phải tài khoản khách.
3. Máy khách vào `pik_xep_hang` với `{ticket, name}`. Máy chủ (`packages/server/src/ticket.ts`) kiểm thuật toán, chữ ký, `iss`, `aud`, chế độ, hạn (cho lệch đồng hồ 30 giây) và mỗi vé chỉ vào hàng chờ được một lần. Vé sai, hết hạn hay đã dùng thì bị từ chối kèm lý do.
4. Khóa ký nằm trong bảng `pik_ticket_key` (máy khách không đọc được) và trong biến `PIK_TICKET_SECRET` của máy chủ trận, hai bên cùng một giá trị. Đặt khóa một lần bằng `select public.pik_ticket_set_key('<khóa>')` với service_role hoặc trong SQL Editor. Đổi khóa thì đổi cả hai chỗ; vé cũ hết hiệu lực ngay.

## Thử trong game

Game (`site/index.html`, đoạn `XẾP HẠNG THỬ`) có nút **Xếp hạng** ở trang chủ, thay ô "Online · Sắp mở", chỉ khi:

- đuôi # của link có `xhlocal` (thường đi cùng `acclocal` để đăng nhập ở Supabase giả), và
- trang không chạy ở `pik-game.pages.dev`. Bản chính thức không có nút này dù link có `xhlocal`.

Địa chỉ máy chủ trận lấy từ danh sách cố định `XH_SERVERS` trong game (hiện chỉ `xhlocal` → `http://localhost:2567`), không lấy từ link, vì game tải thư viện Colyseus từ máy chủ đó. Khi có máy chủ thử trên mạng thì thêm một dòng vào danh sách.

Luồng trong game:

1. Chưa đăng nhập: màn Xếp hạng chỉ có nút Đăng nhập.
2. Bấm **Vào hàng chờ**: game gọi `pik_match_ticket` bằng phiên đăng nhập (`accFetch`, `auth: true`), tải `/colyseus.js` từ máy chủ trận, vào `pik_xep_hang` với `{ticket, name}`. Màn hiện số giây chờ, MMR, bậc. **Rời hàng chờ** rời ngay; vào lại thì lấy vé mới. Bấm quay lại hay rời màn xếp hạng giữa chừng cũng bỏ lượt này: đang lấy vé thì game hủy yêu cầu lấy vé; đang vào hàng mà lệnh vào hàng xong muộn thì game đóng kết nối ngay để máy chủ bỏ lượt chờ. Tin `queued`/`matched` của lượt đã bỏ bị bỏ qua (mỗi lượt có số lượt `XH.gen`).
3. Máy chủ từ chối (vé sai, đang ở hàng chờ tab khác, chưa xác nhận email khi bật `PIK_RANKED_VERIFIED`…): game hiện "Không vào được hàng chờ: <lý do của máy chủ>". `match-failed` và mất kết nối hàng chờ cũng hiện lý do, người chơi bấm vào hàng lại được.
4. Được ghép: game rời hàng chờ, vào phòng trận bằng chỗ đã giữ (`consumeSeatReservation`) và đánh trên sân 3D (đoạn `TRẬN MÁY CHỦ`, xem [phong-1v1.md](phong-1v1.md#đánh-trên-sân-3d)). Link có `xh2d` thì game mở trang trận vẽ từ trên xuống trong khung phủ cả màn như trước (`<máy chủ>/#seat=<chỗ đã giữ>`); trang này báo lại game qua `postMessage` khi có `rating`, khi trận bị hủy và khi rời phòng, và game chỉ nhận tin từ đúng khung đó và đúng địa chỉ máy chủ.
5. Hết trận: màn kết quả của sân 3D và màn Xếp hạng hiện `MMR 1000 → 1016 (+16) · Bậc Bronze` (trận gặp máy: "MMR giữ nguyên"); nút **Về màn Xếp hạng** đưa về màn Xếp hạng. Rời trận giữa chừng (menu tạm dừng hay nút thoát, đều bấm hai lần) là thua do bỏ trận. Với `xh2d`: nút dưới khung đổi thành **Về game**, bấm **Rời trận** giữa trận thì phải bấm lần nữa trong 4 giây.
6. Màn Xếp hạng còn nút **Phòng 1v1 thường** (không cần đăng nhập, không tính MMR) để hai máy đánh với nhau trên sân 3D.

### Chạy trọn luồng trên một máy

```
npm ci
npm run thu:xep-hang -w @pik/server
```

Lệnh này mở (không đụng Supabase hay máy chủ thật):

| Địa chỉ | Là gì |
| :-- | :-- |
| http://localhost:8770/#acclocal,xhlocal | Game (thư mục `site/`) |
| http://localhost:8767 | Supabase giả (`packages/server/test/gia-supabase-http.mjs`): đăng nhập bằng mật khẩu, cấp vé ký như hàm SQL, khóa ký sinh ngẫu nhiên mỗi lần chạy |
| http://localhost:2567 | Máy chủ trận, xếp hạng BẬT, kho kết quả trong bộ nhớ |
| http://localhost:8770/__thu/ket-qua | Số lần gọi ghi kết quả, các trận đã ghi, MMR từng tài khoản, số vé đã cấp |

Tài khoản thử, mật khẩu chung `pik-thu-123`: `an@pik.test`, `binh@pik.test` (đã xác nhận email), `chua@pik.test` (chưa xác nhận). Thêm `PIK_RANKED_VERIFIED=1` trước lệnh để thử chế độ chỉ nhận tài khoản đã xác nhận; `XH_BOT_AFTER=5` để gặp máy sau 5 giây.

Các bước cho người kiểm:

1. Mở game ở hai nơi không chung bộ nhớ trình duyệt (một cửa sổ thường và một cửa sổ ẩn danh, hoặc hai trình duyệt). Bấm **Xếp hạng**, thấy nút Đăng nhập.
2. Đăng nhập `an@pik.test` ở nơi thứ nhất, `binh@pik.test` ở nơi thứ hai, quay lại màn Xếp hạng.
3. Bấm **Vào hàng chờ** ở cả hai. Mở `/__thu/ket-qua`: `veDaCap` tăng 2.
4. Hai bên được ghép, trang trận mở trong game, hai tên đúng ở hai phía. Trang trận để sẵn ô "Tự chạy và tự đánh", nên hai bên tự đánh hết trận (luật nhanh, khoảng 2 đến 3 phút); bỏ tích để tự đánh bằng Space và chạy bằng mũi tên hoặc kéo trên sân. Muốn nhanh hơn: một bên bấm **Rời trận** hai lần để thua do bỏ trận.
5. Bên còn lại (hoặc cả hai nếu đánh hết trận) thấy `MMR 1000 → 1016 (+16)` / `1000 → 984 (-16)`. `/__thu/ket-qua`: `ghiKetQuaDaGoi` = 1, `soTran` = 1, MMR hai tài khoản 1016 và 984. Tải lại trang trận hay chờ thêm không làm số này tăng.
6. Thử thêm: một bên vào hàng một mình, chờ 25 giây (hoặc `XH_BOT_AFTER`) gặp máy, hết trận MMR giữ nguyên; `chua@pik.test` vào được khi không đặt `PIK_RANKED_VERIFIED`, bị từ chối kèm lý do khi đặt `PIK_RANKED_VERIFIED=1`; tắt máy chủ trận thì game báo không vào được hàng chờ.

Bài kiểm tự động cho cùng luồng: `packages/server/test/xep-hang-game.test.mjs` (chạy chính mã game cắt từ `site/index.html`, xem mục Kiểm thử).

## Luồng

1. Máy khách vào phòng hàng chờ `pik_xep_hang` (`joinOrCreate`) với `{ticket, name}`. Máy chủ lấy mã người chơi từ vé, đọc MMR của người đó trong kho, đưa vào một hàng chờ chung và gửi `queued {mmr, tier, botAfter}`. Mỗi tài khoản chỉ có một chỗ chờ: chỗ được giữ ngay khi kết nối vào, trước lúc đọc MMR, nên hai tab vào gần như cùng lúc thì tab sau bị từ chối. Tab bị từ chối rời đi không đụng tới chỗ chờ của tab đầu.
2. Mỗi giây máy chủ ghép đôi (Master Plan 4.2): ghép theo MMR thuần, lúc mới vào chấp nhận chênh ±100, mỗi 10 giây chờ nới thêm ±100; cả hai người phải cùng chấp nhận mức chênh. Người chờ lâu nhất được ghép trước, với người gần MMR nhất.
3. Chờ 25 giây không có ai thì bot vào lấp chỗ.
4. Ghép xong, máy chủ tạo phòng trận `pik_hang_1v1`, giữ chỗ cho từng người và gửi `matched {reservation, side, vsBot, opponent: {name, bot}}`. Máy khách rời hàng chờ và gọi `client.consumeSeatReservation(reservation)`. Phía sân chọn ngẫu nhiên. Nếu máy chủ lỗi khi tạo phòng trận hoặc khi giữ chỗ, phòng dở dang bị đóng, từng người nhận `match-failed {reason}` rồi kết nối hàng chờ đóng với mã 4005 (`CLOSE_MATCH_FAILED`). Tài khoản không còn trong hàng chờ, nên vào hàng lại được ngay. Máy chủ chỉ đụng tới lượt chờ đã được ghép: người chơi hủy rồi vào hàng lại trong lúc máy chủ đang tạo phòng thì lượt chờ mới giữ nguyên, không bị báo lỗi, không bị xóa và không nhận trận cũ (trận cũ thiếu người nên tự hủy sau 20 giây).
5. Trận chơi như phòng 1v1 (luật Nhanh, máy chủ quyết điểm, rớt mạng và vào lại, rời phòng là thua do bỏ trận). Quá 20 giây mà một bên chưa vào phòng trận thì trận bị hủy (`cancel`), không có kết quả.
6. Hết trận, phòng ghi kết quả và MMR vào kho rồi gửi `rating {vsBot, before, after, delta, tier}` cho từng người. Người vào lại sau khi trận đã có kết quả nhận lại `end` và `rating`.

Máy khách không tạo được phòng `pik_hang_1v1` (mã trận do máy chủ giữ), không vào được bằng mã phòng (phòng khóa sẵn, chỉ vào bằng chỗ đã giữ), không chọn được đối thủ và không có tin nhắn nào để báo kết quả hay MMR (tin lạ bị trả `reject: unknown-message`). Phòng 1v1 qua link (`pik_1v1`) giữ nguyên: không ghi kết quả, không đổi MMR.

## Ghi kết quả đúng một lần

- Phòng trận chỉ ghi khi trọng tài phát sự kiện `end` lần đầu (`finish`), và `record()` chỉ chạy một lần cho mỗi phòng: gọi lại trả cùng kết quả.
- Kho chống ghi trùng theo mã trận (mã ngẫu nhiên do máy chủ đặt lúc ghép). Kho lỗi thì phòng thử lại sau 1, 3, 9 giây với cùng mã trận, nên lần thử lại không cộng đôi.
- Trên Supabase, `pik_record_match` chèn dòng `pik_match` trước (`on conflict do nothing`): lần gọi trùng, kể cả gọi cùng lúc, chờ lần đầu xong rồi trả kết quả cũ với `dup: true`. Dòng MMR của hai người được khóa theo thứ tự cố định trước khi đổi.

## MMR

- Elo, K = 32, MMR khởi đầu 1000. Hai người cùng MMR: thắng +16, thua −16. Người thắng luôn được ít nhất 1; MMR không xuống dưới 0. Bỏ trận tính là thua.
- Số MMR do hàm SQL tính, không nhận từ bên gọi. `rating.ts` giữ cùng công thức (cho kho trong bộ nhớ và chọn độ khó bot); hai bộ kiểm thử dùng chung một bảng số.
- Bậc (tạm, chỉnh sau khi có số liệu): Bronze dưới 1100, Silver từ 1100, Gold 1250, Platinum 1400, Diamond 1550, Master 1700.

## Bot lấp chỗ

- Chạy ngay trong phòng trên máy chủ. Chân tay là `AutoPlayer`; chọn cú và kiểu giao lấy từ AI của chế độ chơi với máy (`pickIntent`, `pickServe`, `pickKind`). Tốc độ chạy, phản xạ, tỷ lệ bỏ bóng và độ lệch nhịp theo bảng độ khó `AI_LEVELS`.
- Ý định của bot đi qua đúng các bước kiểm của trọng tài như của người thật.
- Độ khó theo MMR của người chơi: dưới 1050 Dễ, dưới 1250 Vừa, dưới 1450 Khó, từ 1450 Pro. Người mới (1000) gặp mức Dễ.
- Bot hiện trong `state.players` với khóa `bot`, `isBot: true`, tên "Máy (Dễ)"…; `matched` báo `vsBot: true`.
- Trận gặp bot ghi kết quả (`vs_bot`, mức bot) nhưng không đổi MMR, kể cả khi người chơi thua hay bỏ trận; chỉ tăng `bot_played`.

## Cơ sở dữ liệu

Migration `supabase/migrations/20261215120000_xep_hang_mmr.sql` (không phụ thuộc migration ví Sao, chạy lại được):

| Bảng | Nội dung | Máy khách |
| :-- | :-- | :-- |
| `pik_rating` | `mmr`, `ranked_played`, `ranked_won`, `bot_played` | Đọc dòng của mình |
| `pik_match` | mã trận, `vs_bot`, bên thắng, tỷ số, bỏ trận, thời lượng, số pha | Đọc trận có mình |
| `pik_match_player` | mỗi bên một dòng: người hoặc mức bot, MMR trước, sau, chênh | Đọc dòng của mình |

`pik_record_match(p jsonb)` chỉ `service_role` gọi được. Máy chủ trận ghi lên Supabase khi có `PIK_SUPABASE_URL` và `PIK_SUPABASE_SERVICE_KEY` (khóa service_role, chỉ đặt trên máy chủ trận); không có thì giữ MMR trong bộ nhớ (mất khi tắt máy chủ).

## Kiểm thử

```
npm ci
npm run test:xep-hang -w @pik/server          # khoảng 2 phút
PGHOST=localhost PGUSER=postgres PGPASSWORD=postgres node --test supabase/test/xep-hang.test.mjs supabase/test/ve-vao-tran.test.mjs
```

- `test/xep-hang-don-vi.test.mjs`: bảng số Elo, bậc, độ khó bot; hàng chờ với đồng hồ giả (ghép gần MMR, nới khoảng mỗi 10 giây, bot sau 25 giây, rời hàng chờ); kho trong bộ nhớ (một mã trận chỉ ghi một lần, trận gặp bot không đổi MMR).
- `test/xep-hang-bat-tat.test.mjs`: chạy máy chủ thật trong tiến trình riêng; không đặt biến, thiếu khóa vé, hoặc `PIK_ENV=production`, thì hàng chờ đóng; `PIK_RANKED=1` với khóa vé thì mở và chỉ nhận vé đúng khóa; `PIK_RANKED_VERIFIED=1` thì từ chối vé `verified: false`; phòng 1v1 qua link luôn mở.
- `test/xep-hang.test.mjs` (WebSocket thật, đồng hồ trận tua nhanh 6 lần): ghép hai người vào cùng phòng; máy khách không tự tạo hay chen vào phòng xếp hạng; đánh hết trận ghi đúng một lần (+16/−16) kể cả khi gọi ghi lặp lại; rớt mạng giữa trận rồi vào lại; đang mất mạng thì đối thủ rời phòng, vào lại nhận kết quả và MMR; rời phòng giữa trận; tin giả báo kết quả; kho lỗi hai lần rồi thử lại; một bên không vào phòng trận; bot lấp chỗ đánh hết trận mà MMR không đổi; bỏ trận khi gặp bot; cùng tài khoản vào hàng từ hai tab gần như cùng lúc (kho đọc MMR chậm 300 ms để hai lần vào chồng lên nhau); máy chủ lỗi khi tạo phòng trận, khi giữ chỗ, và khi ghép với bot; hủy rồi vào hàng lại trong lúc tạo phòng (phòng lỗi hoặc tạo xong); vé vào trận (thiếu vé, vé giả, sửa thân vé, khóa khác, hết hạn, sai chế độ, `alg: none`, dùng lại vé, máy chủ chưa có khóa).
- `test/xep-hang-game.test.mjs` (WebSocket thật, Supabase giả qua HTTP): chạy chính đoạn tài khoản và đoạn `XẾP HẠNG THỬ` cắt từ `site/index.html` trong vm. Đăng nhập bằng mật khẩu như game, lấy vé, vào hàng chờ, được ghép, mở link `#seat=` như trang trận, đánh hết trận: kho được gọi ghi đúng một lần, mã người chơi lấy từ vé, MMR 1016 và 984, mỗi bên nhận `rating` một lần. Thêm: chưa đăng nhập thì không lấy vé; rời hàng chờ rồi vào lại; quay lại khi đang lấy vé (Supabase giả giữ yêu cầu bằng `ticketGate`: yêu cầu bị bỏ, không cấp vé, không vào hàng, vào lại được ngay); quay lại khi đang vào hàng (máy chủ đã nhận vào hàng, game nhận kết quả muộn: game đóng kết nối, máy chủ bỏ lượt chờ, người vào sau không bị ghép với lượt đã bỏ); tài khoản chưa xác nhận email vào được khi tắt và bị từ chối khi bật `requireVerified`; không nối được máy chủ trận thì báo lỗi; nút chỉ mở với `xhlocal`, không lấy địa chỉ từ link, luôn tắt ở `pik-game.pages.dev`. Phần vẽ màn hình (DOM) chưa có bài kiểm tự động: theo các bước ở mục Thử trong game. Sân 3D qua máy chủ có bài kiểm riêng `test/san-3d-game.test.mjs` (xem [phong-1v1.md](phong-1v1.md#kiểm-thử)).
- `supabase/test/ve-vao-tran.test.mjs` (Postgres thật, CI: `kiem-xep-hang.yml`): vé do SQL ký qua được bước kiểm của máy chủ trận; cờ `verified`; không đăng nhập hay tài khoản đã xóa thì không có vé; máy khách không đọc hay đặt được khóa; đổi khóa thì vé cũ hỏng.
- `supabase/test/xep-hang.test.mjs` (Postgres thật, CI: `kiem-xep-hang.yml`): bảng số Elo khớp `rating.ts`; gọi lại cùng mã trận (kể cả đổi bên thắng) trả kết quả cũ; 8 lần gọi cùng lúc chỉ một lần đổi MMR; nhiều trận cùng lúc của cùng hai người; trận gặp bot; bỏ trận; dữ liệu sai; máy khách không ghi được, chỉ đọc của mình.

## Giới hạn

- Mặc định máy chủ chưa chặn tài khoản chưa xác nhận email hay tài khoản khách (bật bằng `PIK_RANKED_VERIFIED=1`), và chưa kiểm điều kiện đủ 10 trận: chờ Trung chốt điều kiện vào xếp hạng. Tên hiển thị ở hàng chờ vẫn do máy khách gửi (tối đa 24 ký tự).
- Chưa chạy hàm vé trên dự án Supabase thật và chưa đặt khóa ở đó. Nút Xếp hạng trong game mới chạy với máy chủ trận và Supabase giả trên cùng một máy (`xhlocal`); chưa có máy chủ thử trên mạng.
- Trận xếp hạng đánh trên sân 3D của game (từ v.88). Chưa chạy thử trên điện thoại hay Windows thật, mới chạy trong trình duyệt không người trên Linux.
- Sao cho xếp hạng (thắng 20, thua 8, gặp bot như đấu AI) và mùa hạng: xem [mua-xep-hang-sao.md](mua-xep-hang-sao.md). Chưa có thưởng lên bậc.
- Hàng chờ nằm trong bộ nhớ của một tiến trình máy chủ; chạy nhiều tiến trình thì cần chuyển sang Redis.
- Công thức và ngưỡng (K, khoảng ghép, 25 giây, bậc, độ khó bot) là số tạm, chỉnh sau khi có số liệu.
