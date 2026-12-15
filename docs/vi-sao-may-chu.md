# Ví Sao trên máy chủ (v.83)

Trung 15/12: mỗi tài khoản có một ví trên máy chủ, bắt đầu từ 0 Sao, tạo một lần. Đồ, trang bị và tiến độ của v.82 vẫn giữ. Sau khi ví có Sao, đăng nhập lại hay đồng bộ từ máy cũ phải giữ đúng số dư trên máy chủ.

Khác Master Plan v2.2 mục 5.4a (ví v77 nhân 10 khi chuyển lên máy chủ): theo lời Trung mới hơn, ví máy chủ bắt đầu từ 0. Số Sao v.82 của tài khoản (nếu hồ sơ có) được ghi vào cột `pik_wallet.v82_stars` lúc mở ví, chỉ để tra, không cộng.

## Cơ sở dữ liệu

Migration: `supabase/migrations/20261215100000_vi_sao_may_chu.sql` (chạy sau `supabase/tai-khoan.sql`, chạy lại được).

| Bảng | Nội dung | Máy khách |
| :-- | :-- | :-- |
| `pik_wallet` | `user_id`, `stars` (không âm), `match_day`, `match_today` (Sao từ trận trong ngày, giờ Việt Nam), `v82_stars` | Chỉ đọc ví của mình (`user_id`, `stars`, `created_at`, `updated_at`) |
| `pik_star_ledger` | mọi biến động: `delta`, `reason`, `ref_id`, `balance_after`, `idem_key` (duy nhất theo người) | Không đọc, không ghi |
| `pik_star_shop` | giá đồ v.82 (`item`: 10 món, `color`: 5 màu) | Chỉ đọc |

Hàm:

- `pik_star_apply(user, delta, reason, ref, key)`: hàm duy nhất đổi số dư. Khóa dòng ví, khóa đã dùng thì không đổi (`dup`), không đủ thì không đổi (`short`), ghi sổ cái cùng lúc. Chỉ `service_role` gọi thẳng được (Edge Function, máy chủ trận sau này).
- `pik_wallet_open()`: gọi mỗi lần đăng nhập, khi có mạng lại và khi quay lại tab. Lần đầu tạo ví 0 Sao (`new: true`), các lần sau chỉ trả số dư. Trả kèm `owned: {item: [...], color: [...]}`, các món tài khoản đã trả Sao theo sổ cái, để máy khách thêm lại món còn thiếu.
- `pik_star_earn(reason, ref, key)`: máy khách báo nguồn, máy chủ tính số Sao như v.82: `drill` (`bài:sao`, 1 Sao mỗi sao bài tập, cả đời một lần), `ai_win` (`easy|mid|hard|pro`: 1/2/3/4), `tour_champ` (`easy|mid|hard`: 5/10/15), `daily` (3, mỗi ngày một lần), `daily_streak` (10, mỗi ngày một lần, sau `daily`). `key` là chuỗi ngẫu nhiên mỗi trận/giải để gửi lại không bị cộng đôi. Sao từ trận có trần 200 mỗi ngày (Master Plan 5.3).
- `pik_star_spend(kind, id)`: giá lấy từ `pik_star_shop`. Đồ v.82 là vĩnh viễn nên mỗi món chỉ trừ một lần (`owned: true` khi gọi lại). Máy khách thêm món vào tủ khi `ok: true`; nếu phản hồi bị mất, lần mở ví sau thêm món qua `owned`, kể cả khi số dư còn lại thấp hơn giá.

Hồ sơ `pik_profile.data` giữ nguyên như v.82 (đồ, trang bị, cúp, bài tập, giải). Khóa `pik_wallet` trong hồ sơ (máy cũ vẫn gửi) không có tác dụng tới ví.

## Máy khách (`site/index.html`)

- `STAR.earn` / `STAR.spend` (khối Đánh giải): mọi chỗ cộng trừ Sao gọi qua đây. Chưa đăng nhập thì cộng trừ ví khách `pik_wallet` trên máy như v.82.
- Khối `VÍ SAO` trong phần Tài khoản: đã đăng nhập thì gắn `STAR.remote`. Số dư hiện là số máy chủ đã xác nhận (`pik_wallet_srv`, kèm `rev`). Mọi phản hồi ví có `rev`, số thứ tự tăng 1 mỗi lần số dư đổi; phản hồi có `rev` nhỏ hơn số đang giữ thì bỏ, nên một lần mở ví đọc ★ 0 về chậm không đè ★ 2 vừa xác nhận; Sao chờ gửi hiện riêng (`STAR.pend`, ô ví ghi "+N chờ"), không cộng vào số dư. Sao nhận khi mất mạng chờ trong `pik_star_q` kèm uid và khóa; sự kiện `online` (và quay lại tab) mở lại ví rồi gửi lại đúng khóa đó. Đổi đồ khi đã đăng nhập cần có mạng.
- Mỗi yêu cầu ví (`pik_wallet_open`, `pik_star_earn`, `pik_star_spend`) gắn uid lúc gửi. `accFetch(..., {uid})` kiểm lại uid sau khi làm mới phiên và không gửi nếu đã đổi tài khoản. Phản hồi về muộn mà đã đổi tài khoản hoặc đăng xuất thì bỏ: không hiện, không lưu `pik_wallet_srv`, không cấp đồ. Khoản chờ của tài khoản A chỉ gửi khi A đăng nhập.
- `STAR.own(kind, id)`: chỗ duy nhất thêm món đã đổi Sao vào tủ.
- `pik_wallet` bỏ khỏi `ACC_KEYS`: hồ sơ không mang Sao lên xuống nữa; ví khách trên máy để yên khi đăng nhập, đăng xuất thì hiện lại.

## Kiểm thử

- `npm test`: thêm `supabase/test/vi-sao-client.test.cjs` (phần máy khách, chạy trong vm).
- `npm run test:db` với biến psql (`PGHOST`, `PGUSER`, `PGPASSWORD`): `supabase/test/vi-sao.test.mjs` tạo cơ sở dữ liệu riêng, dựng phần Supabase tối thiểu (`supabase/test/gia-supabase.sql`), chạy migration hai lần rồi kiểm 6 nhóm: ví tạo một lần, đăng nhập lại, máy cũ đồng bộ, giữ đồ và tiến độ, máy khách không ghi Sao được, mua món rồi mất phản hồi (máy khác vẫn có món, số dư 0, chỉ trừ một lần), rồi nhóm 7 kiểm `rev`: tăng đúng một mỗi lần số dư đổi, kể cả khi gửi cùng lúc, nhận trùng và thiếu Sao trả `rev` hiện tại. CI: `.github/workflows/kiem-vi-sao.yml`.

## Giới hạn

- Máy khách vẫn tự báo "vừa thắng máy", nên người cố tình gọi hàm vẫn nhận được tối đa 200 Sao từ trận mỗi ngày. Kiểm nhật ký trận bằng Edge Function (Master Plan 5.7) là bước sau.
- Đồ trong tủ vẫn nằm trong hồ sơ do máy khách ghi như v.82; chưa có `inventory_items` trên máy chủ.
- Máy còn chạy v.82 vẫn cộng trừ Sao trên máy đó cho tới khi tải bản mới; số đó không vào ví máy chủ.
