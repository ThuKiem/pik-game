# Xếp hạng 1v1: ghép trận, bot lấp chỗ và MMR (Ngày 3)

Nối tiếp phòng 1v1 ở [phong-1v1.md](phong-1v1.md). Mã ở `packages/server/src` (`matchmaker.ts`, `ranked.ts`, `bot.ts`, `rating.ts`, `store.ts`) và `supabase/migrations/20261215120000_xep_hang_mmr.sql`.

## Bật và tắt

Xếp hạng chỉ mở ở môi trường thử nghiệm cho tới khi có vé vào trận xác thực người chơi. Mặc định máy chủ **không** mở phòng `pik_xep_hang` và `pik_hang_1v1`: máy khách vào hàng chờ sẽ bị từ chối, phòng 1v1 qua link vẫn chạy bình thường.

- Bật trên máy thử: `PIK_RANKED=1 npm start -w @pik/server`. Máy chủ in `Xếp hạng: BẬT` lúc khởi động.
- `PIK_ENV=production` luôn tắt xếp hạng, kể cả khi có `PIK_RANKED=1` (máy chủ in cảnh báo).
- Khi nhúng máy chủ trong mã: `startServer({ ranked: true })`; mặc định là tắt.

## Luồng

1. Máy khách vào phòng hàng chờ `pik_xep_hang` (`joinOrCreate`) với `{uid, name}`. Máy chủ đọc MMR của `uid` trong kho, đưa vào một hàng chờ chung và gửi `queued {mmr, tier, botAfter}`. Mỗi tài khoản chỉ có một chỗ chờ: chỗ được giữ ngay khi kết nối vào, trước lúc đọc MMR, nên hai tab vào gần như cùng lúc thì tab sau bị từ chối. Tab bị từ chối rời đi không đụng tới chỗ chờ của tab đầu.
2. Mỗi giây máy chủ ghép đôi (Master Plan 4.2): ghép theo MMR thuần, lúc mới vào chấp nhận chênh ±100, mỗi 10 giây chờ nới thêm ±100; cả hai người phải cùng chấp nhận mức chênh. Người chờ lâu nhất được ghép trước, với người gần MMR nhất.
3. Chờ 25 giây không có ai thì bot vào lấp chỗ.
4. Ghép xong, máy chủ tạo phòng trận `pik_hang_1v1`, giữ chỗ cho từng người và gửi `matched {reservation, side, vsBot, opponent: {name, bot}}`. Máy khách rời hàng chờ và gọi `client.consumeSeatReservation(reservation)`. Phía sân chọn ngẫu nhiên. Nếu máy chủ lỗi khi tạo phòng trận hoặc khi giữ chỗ, phòng dở dang bị đóng, từng người nhận `match-failed {reason}` rồi kết nối hàng chờ đóng với mã 4005 (`CLOSE_MATCH_FAILED`). Tài khoản không còn trong hàng chờ, nên vào hàng lại được ngay.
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
PGHOST=localhost PGUSER=postgres PGPASSWORD=postgres node --test supabase/test/xep-hang.test.mjs
```

- `test/xep-hang-don-vi.test.mjs`: bảng số Elo, bậc, độ khó bot; hàng chờ với đồng hồ giả (ghép gần MMR, nới khoảng mỗi 10 giây, bot sau 25 giây, rời hàng chờ); kho trong bộ nhớ (một mã trận chỉ ghi một lần, trận gặp bot không đổi MMR).
- `test/xep-hang-bat-tat.test.mjs`: chạy máy chủ thật trong tiến trình riêng; không đặt biến, hoặc `PIK_RANKED=1` với `PIK_ENV=production`, thì hàng chờ đóng; `PIK_RANKED=1` thì mở; phòng 1v1 qua link luôn mở.
- `test/xep-hang.test.mjs` (WebSocket thật, đồng hồ trận tua nhanh 6 lần): ghép hai người vào cùng phòng; máy khách không tự tạo hay chen vào phòng xếp hạng; đánh hết trận ghi đúng một lần (+16/−16) kể cả khi gọi ghi lặp lại; rớt mạng giữa trận rồi vào lại; đang mất mạng thì đối thủ rời phòng, vào lại nhận kết quả và MMR; rời phòng giữa trận; tin giả báo kết quả; kho lỗi hai lần rồi thử lại; một bên không vào phòng trận; bot lấp chỗ đánh hết trận mà MMR không đổi; bỏ trận khi gặp bot; cùng tài khoản vào hàng từ hai tab gần như cùng lúc (kho đọc MMR chậm 300 ms để hai lần vào chồng lên nhau); máy chủ lỗi khi tạo phòng trận, khi giữ chỗ, và khi ghép với bot.
- `supabase/test/xep-hang.test.mjs` (Postgres thật, CI: `kiem-xep-hang.yml`): bảng số Elo khớp `rating.ts`; gọi lại cùng mã trận (kể cả đổi bên thắng) trả kết quả cũ; 8 lần gọi cùng lúc chỉ một lần đổi MMR; nhiều trận cùng lúc của cùng hai người; trận gặp bot; bỏ trận; dữ liệu sai; máy khách không ghi được, chỉ đọc của mình.

## Giới hạn

- Chưa có vé vào trận ký bằng máy chủ (`get-match-ticket`): `uid` ở hàng chờ do máy khách gửi, nên ai biết `uid` của người khác có thể xếp hàng thay họ. Vì vậy xếp hạng đang tắt mặc định và chỉ bật ở môi trường thử (xem Bật và tắt). Phải có vé trước khi bật xếp hạng thật. Điều kiện vào xếp hạng (tài khoản đã xác minh, đủ 10 trận) cũng chờ vé.
- Chưa có Sao cho xếp hạng (thắng 20, thua 8), mùa hạng và thưởng lên bậc: cần chốt nguồn thưởng trước (AGENTS.md).
- Hàng chờ nằm trong bộ nhớ của một tiến trình máy chủ; chạy nhiều tiến trình thì cần chuyển sang Redis.
- Game 3D và trang thử chưa có nút Xếp hạng; mới có phần máy chủ.
- Công thức và ngưỡng (K, khoảng ghép, 25 giây, bậc, độ khó bot) là số tạm, chỉnh sau khi có số liệu.
