# Nhiệm vụ, thắng đầu ngày, quà tân thủ và Pickle Pass (Ngày 4)

Backend nối tiếp [cua-hang-may-chu.md](cua-hang-may-chu.md). Không đổi `site/index.html`, chưa chạy trên Supabase thật. Migration: `supabase/migrations/20261217120000_nhiem_vu_pass.sql`, chạy sau `20261217100000_cua_hang.sql`.

**Thứ tự gộp:** PR #91 (cửa hàng) trước, rồi PR #92 (tệp này). PR #92 dùng `pik_inventory_grant`, `pik_wallet.inv_rev` và `pik_wallet_ensure` của #91.

Giao diện do Antigravity nối theo mục **API cho máy khách**; các mức thưởng ở mục **Bảng mức thưởng** đã được Trung duyệt ngày 16/12 (trừ đồ quà tân thủ, còn chờ thiết kế).

## Luật (Master Plan v2.2 mục 4.3, 5.2, 5.3, 5.3a, 5.8)

| Nguồn | Thưởng | Giới hạn |
| :-- | :-- | :-- |
| Nhiệm vụ ngày | 20 Sao + 100 XP Pass mỗi nhiệm vụ | 3 nhiệm vụ mỗi ngày (60 Sao) |
| Nhiệm vụ tuần | 150 Sao + 300 XP Pass mỗi nhiệm vụ | 2 nhiệm vụ mỗi tuần, từ thứ Hai (300 Sao) |
| Thắng đầu ngày | 20 Sao | Một lần mỗi ngày, trận thắng có Sao do máy chủ trận ghi; ngoài trần trận 200 |
| Quà tân thủ | Một món vĩnh viễn mỗi ngày, ngày 7 là bộ trang phục | 7 quà, mỗi ngày nhận một |
| Pickle Pass | 30 bậc, 5 bậc Sao × 100 (500 mỗi mùa), khoảng 10 món vĩnh viễn, danh hiệu | Theo mùa xếp hạng của PR #90 (4–6 tuần), một nhánh miễn phí, không có Pass trả phí |

- Ngày và tuần theo giờ Việt Nam. Nhiệm vụ của mỗi kỳ xoay vòng trong danh sách `pik_quest_def` (6 nhiệm vụ ngày, 4 nhiệm vụ tuần): món thứ `(số kỳ × n + i) mod số nhiệm vụ`. Mọi người cùng nhiệm vụ trong một kỳ.
- **Tiến độ do máy chủ tính** từ dữ liệu đã ghi, không do máy khách báo:
  - `win`, `play`: thắng máy có Sao (`ai_win` trong sổ cái) tính là đánh hết và thắng; trận máy chủ (xếp hạng, gặp bot) tính khi lý do Sao khác `forfeit`, `short`, `idle`.
  - `ranked`: trận xếp hạng với người, đánh hết. `drill`: sao luyện tập mới. `daily`: Thử thách ngày. `shop`: thuê, gia hạn hoặc mua đứt.
  - Thua máy chưa lên máy chủ nên chưa tính (như điều kiện 10 trận).
  - Thắng máy do máy khách báo (`ai_win`) vẫn tính cho nhiệm vụ và XP Pass (Trung chốt 16/12), khác thưởng thắng đầu ngày chỉ tính trận máy chủ ghi.
- **Thắng có Sao** (thắng đầu ngày, Trung chốt 16/12): chỉ trận do máy chủ trận ghi (xếp hạng, gặp bot) có `stars_reason = 'win'`. Thắng máy do máy khách báo (`ai_win`) không tính cho tới khi có kiểm nhật ký trận AI. Thắng xếp hạng bị 0 Sao vì chưa xác minh, chưa đủ 10 trận hay quá 3 trận cùng cặp cũng không tính. Đã chạm trần 200 vẫn nhận 20 Sao này.
- **Pass gắn với mùa xếp hạng:** Pass của mùa nào chạy đúng thời gian mùa đó (`pik_season`), bật bằng `pik_pass_setup`. Khóa nhận thưởng mang mã mùa (`pass:<mùa>:<bậc>`), XP chỉ tính sự kiện trong thời gian mùa, nên đổi mùa không mang XP hay phần thưởng sang và không cộng trùng. Mùa đã chốt hoặc hết giờ thì không nhận bậc của mùa đó nữa (lịch sử vẫn còn).
- **Quà tân thủ không mất khi bỏ lỡ ngày:** quà ngày N+1 nhận được vào bất kỳ ngày nào sau ngày nhận quà N; nghỉ bao lâu cũng nhận tiếp đúng quà kế.
- **XP Pass:** trận thắng 100, trận đánh hết mà thua 50, trần 600 XP từ trận mỗi ngày; nhiệm vụ cộng XP khi nhận, ngoài trần. 500 XP mỗi bậc. Người chơi đều (7 trận/ngày, 6 ngày/tuần, làm nhiệm vụ) xong 30 bậc trong khoảng 3 tuần. Các số nằm trong `pik_pass_season`, chỉnh được.
- **Tài khoản khách** (ẩn danh): có tiến độ, nhận quà tân thủ và đồ Pass; không nhận Sao từ nhiệm vụ, thắng đầu ngày, bậc Sao của Pass (Master Plan 5.3a). Gắn email vào đúng tài khoản rồi nhận Sao được, tiến độ giữ nguyên.
- Đồ thưởng là mẫu riêng (`pik_reward_catalog`), không bán. Trùng món đang thuê thì chuyển vĩnh viễn, không hoàn Sao (qua `pik_inventory_grant`).
- **4 quy định kinh tế Ngày 3 giữ nguyên:** không sửa `pik_record_match`, `pik_star_earn`, luật thưởng trận, chốt mùa, thang AI 1/2/3/4, bot 6/10/14/18 hay điều kiện 10 trận. Sổ cái chỉ nhận thêm 4 lý do `quest`, `first_win`, `starter`, `pass`, không được đếm vào trận hợp lệ.

## An toàn

- Mỗi lần nhận là một hàm: khóa ví, kiểm khóa phần thưởng, kiểm điều kiện, ghi `pik_reward_claim`, trả Sao qua `pik_star_apply`, cấp đồ qua `pik_inventory_grant`. Khóa: `quest:<id>:<ngày đầu kỳ>`, `first_win:<ngày>`, `starter:<1..7>`, `pass:<mùa>:<bậc>`. Bấm lại hay gửi cùng lúc chỉ nhận một lần, các lần sau trả `dup: true`.
- Mọi phản hồi có `wallet {stars, rev}` và `inv_rev` như cửa hàng, dùng cùng cách bỏ phản hồi cũ.

## API cho máy khách (Antigravity)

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
  "pass": { "season": "S1", "name": "Mùa 1", "startsAt": 0, "endsAt": 0, "xp": 1250, "tier": 2, "tiers": 30,
            "tier_xp": 500, "match_xp_today": 200, "xp_day_cap": 600, "xp_win": 100, "xp_play": 50,
            "rewards": [ { "tier": 1, "stars": 0, "item": "pass-s1-1", "name": "...", "title": null, "unlocked": true, "claimed": false } ] },
  "wallet": { "stars": 340, "rev": 9 }, "inv_rev": 5
}
```

- `quests`: 3 nhiệm vụ ngày trước, 2 nhiệm vụ tuần sau. `progress` tối đa bằng `target`.
- `starter.can = false` kèm `nextAt` khi hôm nay đã nhận; `next = null` khi đã đủ 7.
- `pass` là `null` khi không có mùa đang diễn ra hoặc mùa chưa bật Pass. `startsAt`/`endsAt` là thời gian mùa xếp hạng.

### Nhận thưởng

| Hàm | Thành công | `ok:false` với `reason` |
| :-- | :-- | :-- |
| `pik_quest_claim(p_quest)` | `{ok, stars, xp}` | `not_done` (kèm `progress`, `target`), `not_today`, `guest` |
| `pik_first_win_claim()` | `{ok, stars: 20}` | `no_win`, `guest` |
| `pik_starter_claim()` | `{ok, day, item}` | `tomorrow` (kèm `next`, `nextAt`), `done` |
| `pik_pass_claim(p_tier)` | `{ok, tier, stars, item, title}` | `no_season`, `locked` (kèm `xp`, `need`), `guest` |

Mọi phản hồi có `wallet {stars, rev}` và `inv_rev`: máy khách chỉ nhận phản hồi có `rev` / `inv_rev` lớn hơn số đang giữ (chống phản hồi cũ, như ví và cửa hàng). Đã nhận thì `ok: true, dup: true` kèm kết quả cũ, nên mất mạng thì cứ gửi lại. Có đồ thì món nằm trong `pik_shop_state().inventory` (vĩnh viễn, `source` là `starter` hoặc `reward`). Mã sai (nhiệm vụ, bậc) báo lỗi `22023`.

Gợi ý câu chữ: `guest` → "Gắn email để nhận Sao"; `tomorrow` → "Quay lại ngày mai để nhận quà ngày {next}"; `locked` → "Còn {need − xp} XP".

### `pik_reward_history(p_kind, p_limit)`

Lịch sử nhận thưởng, mới nhất trước. `p_kind`: `quest`, `first_win`, `starter`, `pass` hoặc `null` (tất cả); `p_limit` mặc định 50, tối đa 200.

```json
[ { "key": "pass:S1:6", "kind": "pass", "ref": "S1:6", "stars": 100, "xp": 0, "item": null, "at": 1797400000000, "season": "S1" } ]
```

### Bảng đọc trực tiếp

`pik_quest_def`, `pik_starter_gift`, `pik_pass_season` (khung nhìn: mùa xếp hạng + cấu hình Pass), `pik_pass_config`, `pik_pass_tier`, `pik_reward_catalog` (mọi người); `pik_reward_claim` (chỉ dòng của mình). Máy khách không ghi được bảng nào.

## Máy chủ (`service_role`)

```sql
-- Mở mùa xếp hạng như PR #90, rồi bật Pass cho mùa đó. Bỏ trống p_tiers: 5 bậc Sao × 100 ở bậc 6, 12, 18, 24, 30.
-- Đồ phải thêm vào pik_reward_catalog trước (source_hint 'pass'). Gọi lại cho mùa đã bật: dup, không đổi gì.
select public.pik_season_start('S1', 'Mùa 1', '2027-01-01 00:00+07', '2027-02-05 00:00+07');
select public.pik_pass_setup('S1',
  '[{"tier":1,"item":"pass-s1-1"},{"tier":30,"stars":100,"title":"Vua Pickle"}]'::jsonb,
  '{"tier_xp":500,"xp_win":100,"xp_play":50,"xp_day_cap":600}'::jsonb);
```

## Kiểm thử

`supabase/test/nhiem-vu-pass.test.mjs` (Postgres thật, CI `kiem-cua-hang.yml`), chạy migration hai lần rồi kiểm 12 nhóm:

1. Xoay vòng nhiệm vụ: 3 nhiệm vụ ngày, 2 nhiệm vụ tuần, khác nhau, tuần bắt đầu thứ Hai, tổng 60 / 300 Sao.
2. Nhận nhiệm vụ: chưa xong không nhận, xong nhận đúng Sao, nhận lại `dup`, nhiệm vụ ngoài kỳ, mã sai.
3. Tiến độ chỉ trong kỳ, trận bỏ hay quá ngắn không tính, 8 lần nhận cùng lúc chỉ trả một lần.
4. Thắng đầu ngày: không thắng, thắng hôm qua, thua bot, thắng xếp hạng 0 Sao và thắng máy do máy khách báo không tính; đã chạm trần 200 vẫn +20 và `match_today` giữ 200; 6 lần cùng lúc chỉ một lần; thắng máy vẫn 1 Sao (thang 1/2/3/4).
5. Quà tân thủ 7 ngày: mỗi ngày một món vĩnh viễn, bấm cùng lúc chỉ nhận một, ngày 7 bộ trang phục, hết quà, không bán trong cửa hàng.
6. Pickle Pass theo mùa xếp hạng: mùa chưa bật Pass, bật lại `dup`; XP trần ngày, trước mùa không tính, XP nhiệm vụ; bậc khóa; bậc đồ vĩnh viễn; bậc Sao một lần dù bấm cùng lúc; lịch sử; tài khoản khách; **đổi mùa**: chốt S1, mở S2, XP và phần thưởng không mang sang, nhận bậc S2 riêng.
7. **Đổi ngày, đổi tuần**: dữ liệu lùi qua 0 giờ Việt Nam thì nhiệm vụ ngày và thắng đầu ngày làm mới, lùi 7 ngày thì nhiệm vụ tuần làm mới, khóa sổ cái không trùng.
8. Quà tân thủ khi nghỉ 5 ngày: nhận tiếp quà ngày 2.
9. **Mất mạng và gửi lại**: gửi lại trả kết quả cũ, ví và tủ đồ không đổi.
10. **Mô phỏng một mùa 41 ngày** trên cơ sở dữ liệu: người chơi đều xong 30 bậc, người chơi nhẹ chưa xong, người cày bị trần ngày.
11. Tài khoản khách rồi gắn email.
12. Đồng bộ thiết bị và quyền (máy khách không ghi bảng, không gọi hàm máy chủ, không bật Pass).

Mô phỏng 30–90 ngày theo 3 kiểu người chơi: `node scripts/mo-phong-nhiem-vu.mjs` (bảng ở mục dưới).

## Bảng mức thưởng (Trung duyệt 16/12)

Master Plan chỉ chốt tổng (20 Sao mỗi nhiệm vụ ngày, 150 mỗi nhiệm vụ tuần, thắng đầu ngày 20, Pass 30 bậc, 5 bậc Sao × 100, khoảng 10 món). Các số dưới đây đã được Trung đồng ý ngày 16/12 và đang dùng trong mã, đổi được bằng dữ liệu (không sửa hàm). Đồ quà tân thủ và đồ Pass vẫn chờ thiết kế.

**Nhiệm vụ ngày** (mỗi ngày 3 trong 6, xoay vòng; mỗi nhiệm vụ 20 Sao, 100 XP Pass):

| Mã | Nội dung | Mục tiêu |
| :-- | :-- | --: |
| `d_win_1` | Thắng 1 trận | 1 |
| `d_play_3` | Đánh hết 3 trận | 3 |
| `d_daily` | Hoàn thành Thử thách ngày | 1 |
| `d_win_3` | Thắng 3 trận | 3 |
| `d_play_5` | Đánh hết 5 trận | 5 |
| `d_ranked_2` | Đánh 2 trận xếp hạng | 2 |

**Nhiệm vụ tuần** (mỗi tuần 2 trong 4; mỗi nhiệm vụ 150 Sao, 300 XP Pass). Trung 16/12 bỏ nhiệm vụ "Thuê 1 món" vì thưởng 150 Sao lớn hơn giá thuê rẻ nhất (80), thay bằng `w_daily_5`:

| Mã | Nội dung | Mục tiêu |
| :-- | :-- | --: |
| `w_win_15` | Thắng 15 trận | 15 |
| `w_play_30` | Đánh hết 30 trận | 30 |
| `w_ranked_10` | Đánh 10 trận xếp hạng | 10 |
| `w_daily_5` | Hoàn thành 5 Thử thách ngày | 5 |

23/12 (Trung duyệt): tạm bỏ `d_ranked_2` và `w_ranked_10` vì Online chưa mở (`20261223170000_tam_tat_nhiem_vu_hang.sql`). Mở Online thì bật lại bằng câu lệnh ghi trong tệp đó.

23/12: `d_play_5` thay `d_drill_2` ("Đạt 2 sao luyện tập mới") vì 12 bài lẻ cũ đã bỏ. Loại sự kiện `drill` vẫn giữ trong hàm để đọc sổ cái cũ, không nhiệm vụ nào dùng. `d_ranked_2`, `w_ranked_10` cần tài khoản đủ điều kiện xếp hạng và cần Online đang mở; chưa mở Online thì tạm tắt bằng `update pik_quest_def set active = false where event = 'ranked'`.

**Quà tân thủ 7 ngày** (tên giữ chỗ, chờ thiết kế Gemini): 1 Băng tay, 2 Sticker Chào sân, 3 Vệt bóng, 4 Mũ, 5 Ăn mừng Đập tay, 6 Giày, 7 Bộ trang phục Tân thủ.

**Pickle Pass:**

| Mục | Đề xuất | Ghi chú |
| :-- | :-- | :-- |
| Thời gian | Theo mùa xếp hạng (4–6 tuần) | Master Plan ghi 30 ngày; Trung yêu cầu gắn mùa PR #90 |
| XP mỗi bậc | 500 | 30 bậc = 15.000 XP |
| XP trận | Thắng 100, thua đánh hết 50, trần 600 mỗi ngày | Thua máy chưa lên máy chủ nên chưa có XP |
| XP nhiệm vụ | Ngày 100, tuần 300 | Ngoài trần ngày |
| Bậc Sao | 6, 12, 18, 24, 30 (mỗi bậc 100) | 500 mỗi mùa |
| Bậc đồ | 1, 3, 5, 8, 10, 14, 17, 21, 25, 29 | Đồ thưởng riêng, chờ thiết kế |
| Danh hiệu | Bậc 30 | |

**Thắng đầu ngày:** chỉ tính trận thắng có Sao do máy chủ trận ghi (đã chốt). Người chỉ đánh với máy chưa nhận được thưởng này cho tới khi có kiểm nhật ký trận AI (Master Plan 5.7).

**Mô phỏng 30–90 ngày** (giả định mỗi ngày chơi có một trận thắng máy chủ; Sao chỉ từ nguồn mới: nhiệm vụ, thắng đầu ngày, bậc Sao của Pass; `node scripts/mo-phong-nhiem-vu.mjs`, mùa 35 ngày):

| Kiểu | 30 ngày | 60 ngày | 90 ngày | Xong Pass (ngày thứ) |
| :-- | --: | --: | --: | --: |
| Chơi nhẹ (3 trận, 5 ngày/tuần, 1 nhiệm vụ ngày, 1 tuần) | 1.680 | 3.460 | 5.100 | chưa xong (khoảng bậc 19) |
| Chơi đều (7 trận, 6 ngày/tuần, đủ nhiệm vụ) | 3.780 | 7.560 | 11.340 | 19 |
| Cày tối đa (14 trận, 7 ngày/tuần) | 4.100 | 8.200 | 12.300 | 16 |

Người chơi đều xong Pass trong khoảng 3 tuần như Master Plan 5.8. Phần Sao này nằm trong bảng thu nhập 5.3 (khoảng 5.600 mỗi tháng cho người chơi đều, đã gồm nhiệm vụ). Codex nên chạy lại mô phỏng kinh tế đầy đủ với bảng giá cửa hàng.

## Giới hạn

- Chưa có thưởng lần đầu lên bậc hạng mùa (100 đến 300 Sao) và danh hiệu chưa có chỗ hiện.
- Thua máy chưa ghi trên máy chủ nên chưa tính vào nhiệm vụ "đánh hết" hay XP Pass.
- Chưa chạy trên Supabase thật.

## Quay lui

Xem cuối migration. Ví, cửa hàng và xếp hạng không đổi. Sao đã nhận nằm trong sổ cái (`quest`, `first_win`, `starter`, `pass`), đồ đã cấp nằm trong `pik_inventory`.
