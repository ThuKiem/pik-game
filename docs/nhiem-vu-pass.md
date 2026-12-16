# Nhiệm vụ, thắng đầu ngày, quà tân thủ và Pickle Pass (Ngày 4)

Backend nối tiếp [cua-hang-may-chu.md](cua-hang-may-chu.md). Không đổi `site/index.html`, chưa chạy trên Supabase thật. Migration: `supabase/migrations/20261217120000_nhiem_vu_pass.sql`, chạy sau `20261217100000_cua_hang.sql`.

## Luật (Master Plan v2.2 mục 4.3, 5.2, 5.3, 5.3a, 5.8)

| Nguồn | Thưởng | Giới hạn |
| :-- | :-- | :-- |
| Nhiệm vụ ngày | 20 Sao + 100 XP Pass mỗi nhiệm vụ | 3 nhiệm vụ mỗi ngày (60 Sao) |
| Nhiệm vụ tuần | 150 Sao + 300 XP Pass mỗi nhiệm vụ | 2 nhiệm vụ mỗi tuần, từ thứ Hai (300 Sao) |
| Thắng đầu ngày | 20 Sao | Một lần mỗi ngày, trận thắng có Sao ở bất kỳ chế độ nào; ngoài trần trận 200 |
| Quà tân thủ | Một món vĩnh viễn mỗi ngày, ngày 7 là bộ trang phục | 7 quà, mỗi ngày nhận một |
| Pickle Pass | 30 bậc, 5 bậc Sao × 100 (500 mỗi mùa), khoảng 10 món vĩnh viễn, danh hiệu | Mùa 30 ngày, một nhánh miễn phí |

- Ngày và tuần theo giờ Việt Nam. Nhiệm vụ của mỗi kỳ xoay vòng trong danh sách `pik_quest_def` (6 nhiệm vụ ngày, 4 nhiệm vụ tuần): món thứ `(số kỳ × n + i) mod số nhiệm vụ`. Mọi người cùng nhiệm vụ trong một kỳ.
- **Tiến độ do máy chủ tính** từ dữ liệu đã ghi, không do máy khách báo:
  - `win`, `play`: thắng máy có Sao (`ai_win` trong sổ cái) tính là đánh hết và thắng; trận máy chủ (xếp hạng, gặp bot) tính khi lý do Sao khác `forfeit`, `short`, `idle`.
  - `ranked`: trận xếp hạng với người, đánh hết. `drill`: sao luyện tập mới. `daily`: Thử thách ngày. `shop`: thuê, gia hạn hoặc mua đứt.
  - Thua máy chưa lên máy chủ nên chưa tính (như điều kiện 10 trận).
- **Thắng có Sao** (thắng đầu ngày): thắng máy có Sao, hoặc trận máy chủ có `stars_reason = 'win'`. Thắng xếp hạng bị 0 Sao vì chưa xác minh, chưa đủ 10 trận hay quá 3 trận cùng cặp thì không tính. Đã chạm trần 200 vẫn nhận 20 Sao này.
- **XP Pass:** trận thắng 100, trận đánh hết mà thua 50, trần 600 XP từ trận mỗi ngày; nhiệm vụ cộng XP khi nhận, ngoài trần. 500 XP mỗi bậc. Người chơi đều (7 trận/ngày, 6 ngày/tuần, làm nhiệm vụ) xong 30 bậc trong khoảng 3 tuần. Các số nằm trong `pik_pass_season`, chỉnh được.
- **Tài khoản khách** (ẩn danh): có tiến độ, nhận quà tân thủ và đồ Pass; không nhận Sao từ nhiệm vụ, thắng đầu ngày, bậc Sao của Pass (Master Plan 5.3a). Gắn email vào đúng tài khoản rồi nhận Sao được, tiến độ giữ nguyên.
- Đồ thưởng là mẫu riêng (`pik_reward_catalog`), không bán. Trùng món đang thuê thì chuyển vĩnh viễn, không hoàn Sao (qua `pik_inventory_grant`).
- **4 quy định kinh tế Ngày 3 giữ nguyên:** không sửa `pik_record_match`, `pik_star_earn`, luật thưởng trận, chốt mùa, thang AI 1/2/3/4, bot 6/10/14/18 hay điều kiện 10 trận. Sổ cái chỉ nhận thêm 4 lý do `quest`, `first_win`, `starter`, `pass`, không được đếm vào trận hợp lệ.

## An toàn

- Mỗi lần nhận là một hàm: khóa ví, kiểm khóa phần thưởng, kiểm điều kiện, ghi `pik_reward_claim`, trả Sao qua `pik_star_apply`, cấp đồ qua `pik_inventory_grant`. Khóa: `quest:<id>:<ngày đầu kỳ>`, `first_win:<ngày>`, `starter:<1..7>`, `pass:<mùa>:<bậc>`. Bấm lại hay gửi cùng lúc chỉ nhận một lần, các lần sau trả `dup: true`.
- Mọi phản hồi có `wallet {stars, rev}` và `inv_rev` như cửa hàng, dùng cùng cách bỏ phản hồi cũ.

## API cho máy khách (Codex)

Gọi bằng phiên đăng nhập: `POST /rest/v1/rpc/<tên hàm>`.

### `pik_rewards_state()`

```json
{
  "now": 1797400000000, "day": "2026-12-17", "week": "2026-12-14", "guest": false,
  "quests": [
    { "id": "d_win_1", "period": "day", "title": "Thắng 1 trận", "event": "win", "target": 1, "progress": 1,
      "done": true, "claimed": false, "stars": 20, "xp": 100, "start": "2026-12-17", "endsAt": 1797440400000 }
  ],
  "first_win": { "day": "2026-12-17", "stars": 20, "won": true, "claimed": false },
  "starter": { "claimed": 2, "next": 3, "can": true, "nextAt": null,
               "gifts": [ { "day": 1, "item": "tan-thu-bang-tay", "name": "Băng tay Tân thủ", "group": "Phụ kiện" } ] },
  "pass": { "season": "P1", "name": "Pass mùa 1", "startsAt": 0, "endsAt": 0, "xp": 1250, "tier": 2, "tiers": 30,
            "tier_xp": 500, "match_xp_today": 200, "xp_day_cap": 600, "xp_win": 100, "xp_play": 50,
            "rewards": [ { "tier": 1, "stars": 0, "item": "pass-s1-1", "name": "...", "title": null, "unlocked": true, "claimed": false } ] },
  "wallet": { "stars": 340, "rev": 9 }, "inv_rev": 5
}
```

- `quests`: 3 nhiệm vụ ngày trước, 2 nhiệm vụ tuần sau. `progress` tối đa bằng `target`.
- `starter.can = false` kèm `nextAt` khi hôm nay đã nhận; `next = null` khi đã đủ 7.
- `pass` là `null` khi không có mùa.

### Nhận thưởng

| Hàm | Thành công | `ok:false` với `reason` |
| :-- | :-- | :-- |
| `pik_quest_claim(p_quest)` | `{ok, stars, xp}` | `not_done` (kèm `progress`, `target`), `not_today`, `guest` |
| `pik_first_win_claim()` | `{ok, stars: 20}` | `no_win`, `guest` |
| `pik_starter_claim()` | `{ok, day, item}` | `tomorrow` (kèm `next`, `nextAt`), `done` |
| `pik_pass_claim(p_tier)` | `{ok, tier, stars, item, title}` | `no_season`, `locked` (kèm `xp`, `need`), `guest` |

Mọi phản hồi có `wallet`, `inv_rev`; đã nhận thì `ok: true, dup: true`. Có đồ thì món nằm trong `pik_shop_state().inventory` (vĩnh viễn, `source` là `starter` hoặc `reward`). Mã sai (nhiệm vụ, bậc) báo lỗi `22023`.

Gợi ý câu chữ: `guest` → "Gắn email để nhận Sao"; `tomorrow` → "Quay lại ngày mai để nhận quà ngày {next}"; `locked` → "Còn {need − xp} XP".

### Bảng đọc trực tiếp

`pik_quest_def`, `pik_starter_gift`, `pik_pass_season`, `pik_pass_tier`, `pik_reward_catalog` (mọi người); `pik_reward_claim` (chỉ dòng của mình). Máy khách không ghi được bảng nào.

## Máy chủ (`service_role`)

```sql
-- Mở mùa Pass 30 ngày. Bỏ trống p_tiers: 5 bậc Sao × 100 ở bậc 6, 12, 18, 24, 30.
-- Đồ phải thêm vào pik_reward_catalog trước (source_hint 'pass').
select public.pik_pass_season_start('P1', 'Pass mùa 1', '2027-01-01 00:00+07',
  '[{"tier":1,"item":"pass-s1-1"},{"tier":30,"stars":100,"title":"Vua Pickle"}]'::jsonb);
```

## Kiểm thử

`supabase/test/nhiem-vu-pass.test.mjs` (Postgres thật, CI `kiem-cua-hang.yml`), chạy migration hai lần rồi kiểm 8 nhóm:

1. Xoay vòng nhiệm vụ: 3 nhiệm vụ ngày, 2 nhiệm vụ tuần, khác nhau, tuần bắt đầu thứ Hai, tổng 60 / 300 Sao.
2. Nhận nhiệm vụ: chưa xong không nhận, xong nhận đúng Sao, nhận lại `dup`, nhiệm vụ ngoài kỳ, mã sai.
3. Tiến độ chỉ trong kỳ, trận bỏ hay quá ngắn không tính, 8 lần nhận cùng lúc chỉ trả một lần.
4. Thắng đầu ngày: không thắng, thắng hôm qua, thua bot, thắng xếp hạng 0 Sao không tính; thắng bot khi đã chạm trần vẫn +20, `match_today` giữ 200; thắng máy qua `pik_star_earn` vẫn 1 Sao (thang 1/2/3/4) cộng 20 riêng.
5. Quà tân thủ 7 ngày: mỗi ngày một món vĩnh viễn, bấm cùng lúc chỉ nhận một, ngày 7 bộ trang phục, hết quà, không bán trong cửa hàng.
6. Pickle Pass: mở mùa, trùng, chồng mùa; XP trần ngày, trước mùa không tính, XP nhiệm vụ; bậc khóa; bậc đồ vĩnh viễn; bậc Sao một lần dù bấm cùng lúc; tài khoản khách.
7. Tài khoản khách rồi gắn email.
8. Đồng bộ thiết bị và quyền.

## Cần Trung chốt

- Đồ quà tân thủ đang là tên giữ chỗ (`tan-thu-*` trong `pik_reward_catalog`), chờ bản thiết kế Gemini.
- Danh sách nhiệm vụ, XP Pass (100 / 50, trần 600, 500 XP mỗi bậc), vị trí 5 bậc Sao. Codex nên đưa vào mô phỏng kinh tế cùng bảng thu nhập 5.3.
- Thắng đầu ngày chỉ tính thắng có Sao (không tính thắng xếp hạng 0 Sao vì chưa đủ điều kiện).

## Giới hạn

- Chưa có thưởng lần đầu lên bậc hạng mùa (100 đến 300 Sao) và danh hiệu chưa có chỗ hiện.
- Thua máy chưa ghi trên máy chủ nên chưa tính vào nhiệm vụ "đánh hết" hay XP Pass.
- Chưa chạy trên Supabase thật.

## Quay lui

Xem cuối migration. Ví, cửa hàng và xếp hạng không đổi. Sao đã nhận nằm trong sổ cái (`quest`, `first_win`, `starter`, `pass`), đồ đã cấp nằm trong `pik_inventory`.
