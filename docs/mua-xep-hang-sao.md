# Mùa xếp hạng và thưởng Sao theo trận máy chủ (Ngày 3)

Nối tiếp [xep-hang.md](xep-hang.md) (ghép trận, MMR) và [vi-sao-may-chu.md](vi-sao-may-chu.md) (ví Sao). Phần này chỉ có backend: SQL, máy chủ trận và luật kinh tế. Giao diện do Codex tích hợp theo mục **API cho máy khách** bên dưới. Không đổi `site/index.html`, không chạy trên Supabase thật, không bật xếp hạng ở production.

## Luật thưởng (Master Plan v2.2 mục 4.2, 5.3, 5.3a, 5.7)

| Trận | Sao | Ghi chú |
| :-- | :-- | :-- |
| Xếp hạng với người, thắng | 20 | |
| Xếp hạng với người, thua đánh hết trận | 8 | |
| Gặp bot lấp chỗ, thắng (Dễ / Vừa / Khó / Pro) | 6 / 10 / 14 / 18 | như đấu AI, MMR không đổi |
| Gặp bot, thua đánh hết trận | 3 | MMR không đổi |
| Người bỏ trận | 0 | `forfeit` |

Thứ tự kiểm (lý do đầu tiên khớp là lý do trả về, `starsReason`):

1. `forfeit`: người bỏ trận được 0. Bên còn lại vẫn nhận thưởng thắng nếu trận đủ điều kiện ở bước 2 và 3.
2. `short`: trận dưới 60 giây hoặc dưới 8 pha thì cả hai bên được 0 (chống "cố tình thua nhanh"). Thời lượng xét bằng số đo thật của trọng tài, không làm tròn: 59,96 giây là chưa đủ.
3. `idle`: người chơi đánh trả dưới 3 cú (không tính giao) được 0 (chống "đứng im").
4. Chỉ trận với người:
   - `unverified`: chưa xác nhận email, hoặc là tài khoản khách → 0.
   - `new_account`: chưa đủ 10 trận hợp lệ → 0. Trận hợp lệ (`pik_matches_played`) = trận xếp hạng hoặc gặp bot mà lý do Sao không phải `forfeit`, `short`, `idle` (tức là đánh hết, đủ 60 giây và 8 pha, có đánh bóng thật), cộng số lần thắng máy đã nhận Sao trong ví (`ai_win`). Bỏ ngay 10 trận bot không mở được thưởng. Trận thua máy chưa lên máy chủ nên chưa tính.
   - `pair_limit`: cùng một cặp đã đấu 3 trận xếp hạng trong ngày (giờ Việt Nam) thì từ trận thứ 4 được 0.
5. `win` / `loss`: được thưởng theo bảng trên.

Trận gặp bot theo luật đấu AI: không cần xác minh email, không có luật cặp đấu, tài khoản khách cũng nhận.

**Trần ngày:** mọi Sao từ trận dùng chung trần 200 mỗi ngày (giờ Việt Nam) với Sao trận AI của ví (`pik_wallet.match_today`). Trận cuối trước trần nhận phần còn lại; khi đó `stars < starsWant`. Trận 0 Sao không ghi sổ cái.

MMR không phụ thuộc Sao: trận bị 0 Sao vì `unverified`, `new_account`, `pair_limit`, `short` hay `idle` vẫn đổi MMR như trước.

## Chống ghi trùng

Một trận chỉ cộng Sao đúng một lần dù máy chủ thử lại sau lỗi mạng, người chơi vào lại phòng, hay hai lần ghi chạy cùng lúc:

1. `pik_record_match` chèn dòng `pik_match` trước (`on conflict do nothing`). Lần gọi trùng chờ lần đầu xong rồi trả kết quả cũ với `dup: true`, không đụng MMR, Sao hay mùa.
2. Sao cộng qua `pik_star_apply` với khóa `match:<mã trận>` (duy nhất theo người trong `pik_star_ledger`).
3. Dòng MMR rồi dòng ví của hai người được khóa theo thứ tự mã tài khoản trước khi đếm luật cặp đấu và trần ngày, nên nhiều trận khác nhau của cùng hai người ghi cùng lúc vẫn đếm đúng.
4. Phòng trận chỉ ghi một lần (`record()`), gửi lại `rating` cũ khi người chơi vào lại phòng.

Ví giữ nguyên: số dư chỉ đổi qua `pik_star_apply`, `rev` tăng 1 mỗi lần số dư đổi như trước.

## Mùa và bậc

- Bậc theo MMR (bảng `pik_tier`, khớp `TIERS` trong `packages/server/src/rating.ts`): Bronze dưới 1100, Silver 1100, Gold 1250, Platinum 1400, Diamond 1550, Master 1700. Số tạm.
- Mùa (`pik_season`) dài 4 đến 6 tuần, không chồng lên mùa chưa chốt khác. Mùa đang diễn ra là mùa chưa chốt có `starts_at <= now() < ends_at`. Không có mùa thì trận vẫn ghi MMR và Sao, chỉ không có số liệu mùa.
- Mỗi trận trong mùa cập nhật `pik_season_player`: MMR, MMR cao nhất, bậc, bậc cao nhất, số trận, số thắng, trận gặp bot, Sao nhận trong mùa.
- Chốt mùa ghi `final_mmr`, `final_tier` vào lịch sử, rồi kéo MMR mọi người về gần 1000: `MMR mới = 1000 + (MMR − 1000) × carry` (`carry` của mùa, mặc định 0,5). Gọi lại không kéo lần nữa.
- MMR cuối mùa lấy từ dữ liệu của chính mùa đó (`pik_season_player.mmr`, MMR sau trận cuối trong mùa), không lấy MMR hiện tại.
- Chốt muộn an toàn: trước khi ghi trận, `pik_record_match` tự chốt mọi mùa đã hết giờ mà chưa chốt (`pik_season_close_due`), theo thứ tự kết thúc. Nên trận mùa sau luôn tính từ MMR đã kéo, không lọt vào số cuối mùa trước, và tác vụ chốt chạy muộn chỉ nhận `dup: true`. Nhiều trận ghi cùng lúc ngay lúc mùa hết giờ chỉ chốt và kéo MMR một lần (khóa dòng mùa rồi mọi dòng MMR theo cùng thứ tự với ghi trận).

Mở và chốt mùa chỉ bằng `service_role` (SQL Editor hoặc tác vụ hẹn giờ sau này):

```sql
select public.pik_season_start('S1', 'Mùa 1', '2027-01-01 00:00+07', '2027-02-05 00:00+07');
select public.pik_season_close('S1');               -- sau ends_at; dùng carry của mùa (mặc định 0.5)
select public.pik_season_close('S1', 0.5, true);    -- chốt sớm (force), đặt carry
select public.pik_season_close_due();               -- chốt mọi mùa đã hết giờ (ghi trận cũng tự gọi)
```

## API cho máy khách (Codex)

### 1. Tin `rating` từ phòng trận xếp hạng

Phòng `pik_hang_1v1` gửi cho từng người khi ghi xong kết quả, và gửi lại khi vào lại phòng. Thêm các trường mới, các trường cũ giữ nguyên:

```json
{
  "vsBot": false,
  "before": 1000, "after": 1016, "delta": 16, "tier": "Bronze",
  "season": "S1",
  "stars": 20,
  "starsWant": 20,
  "starsReason": "win",
  "wallet": { "stars": 140, "rev": 12 }
}
```

| Trường | Ý nghĩa |
| :-- | :-- |
| `season` | mã mùa của trận, `null` khi không có mùa (kể cả máy chủ chạy với kho trong bộ nhớ) |
| `stars` | Sao đã cộng vào ví cho trận này |
| `starsWant` | Sao theo luật trước trần ngày; `stars < starsWant` là đã chạm trần 200 |
| `starsReason` | `win`, `loss`, `forfeit`, `short`, `idle`, `unverified`, `new_account`, `pair_limit` |
| `wallet` | số dư ví và `rev` ngay sau khi ghi. Dùng như phản hồi ví: chỉ nhận khi `rev` lớn hơn số đang giữ (`pik_wallet_srv`) |

Gợi ý câu chữ cho màn kết quả:

| `starsReason` | Hiện |
| :-- | :-- |
| `win` / `loss` | `+{stars} Sao` (thêm "đã chạm trần 200 Sao hôm nay" khi `stars < starsWant`) |
| `forfeit` | Bỏ trận không nhận Sao |
| `short` | Trận quá ngắn, không tính Sao |
| `idle` | Chưa đánh đủ bóng, không tính Sao |
| `unverified` | Xác nhận email để nhận Sao xếp hạng |
| `new_account` | Chơi đủ 10 trận để nhận Sao xếp hạng |
| `pair_limit` | Đã gặp người này 3 trận hôm nay, trận này không tính Sao |

### 2. `pik_ranked_me()`: hồ sơ xếp hạng cho màn Xếp hạng

`POST /rest/v1/rpc/pik_ranked_me` bằng phiên đăng nhập (`authenticated`), không có tham số, chỉ đọc.

```json
{
  "season": { "id": "S1", "name": "Mùa 1", "starts_at": "...", "ends_at": "..." },
  "mmr": 1305, "tier": "Gold",
  "next_tier": { "name": "Platinum", "min_mmr": 1400 },
  "ranked_played": 12, "ranked_won": 7, "bot_played": 3,
  "season_stats": { "mmr": 1305, "peak_mmr": 1320, "tier": "Gold", "peak_tier": "Gold",
                    "played": 2, "won": 1, "bot_played": 1, "bot_won": 1, "stars": 38 },
  "history": [ { "season_id": "S0", "name": "Mùa thử", "ends_at": "...", "final_mmr": 1240, "final_tier": "Silver",
                 "peak_mmr": 1262, "peak_tier": "Gold", "played": 30, "won": 17, "bot_played": 4, "stars": 520 } ],
  "stars": { "balance": 140, "rev": 12, "match_today": 38, "match_cap": 200, "match_left": 162 },
  "eligible": { "verified": true, "played": 13, "need_played": 10, "ranked_stars": true },
  "rules": { "ranked_win": 20, "ranked_loss": 8, "bot_win": { "easy": 6, "mid": 10, "hard": 14, "pro": 18 },
             "bot_loss": 3, "min_duration": 60, "min_rallies": 8, "min_strokes": 3, "pair_limit": 3, "match_cap": 200 }
}
```

- `season` và `season_stats` là `null` khi không có mùa đang diễn ra hoặc chưa đánh trận nào trong mùa.
- `next_tier` là `null` ở bậc Master.
- `history`: các mùa đã chốt mà người chơi có trận, mới nhất trước, tối đa 20.
- `eligible.ranked_stars = false` thì màn Xếp hạng nên báo trước lý do (`verified` hay `played < need_played`); người chơi vẫn đánh được và vẫn đổi MMR.
- `stars.balance`/`rev` cùng nghĩa với ví (`pik_wallet_open`). Chưa có ví thì 0.

### 3. Bảng đọc trực tiếp

| Bảng | Ai đọc | Dùng cho |
| :-- | :-- | :-- |
| `pik_tier` | mọi người (cả `anon`) | ngưỡng bậc |
| `pik_season` | mọi người | danh sách mùa |
| `pik_season_player` | chỉ dòng của mình | số liệu mùa, lịch sử |
| `pik_match_player` | chỉ dòng của mình | thêm cột `stars`, `stars_want`, `stars_reason` cho lịch sử trận |

Máy khách không ghi được bảng nào ở đây và không gọi được `pik_record_match`, `pik_match_star_pay`, `pik_season_start`, `pik_season_close`.

## Máy chủ trận

- `packages/server/src/rewards.ts`: `STAR_RULES`, `matchStarRule`, `applyMatchCap`, `vnDay`. Bản tính chính thức là SQL; tệp này cho kho trong bộ nhớ và kiểm thử.
- `matchRecordOf()` (ranked.ts) dựng bản ghi gửi kho, giữ nguyên thời lượng chưa làm tròn.
- `MatchResult.strokes` (engine): cú đánh trả của mỗi bên, không tính giao. Phòng trận gửi kèm `strokes` khi ghi kết quả.
- `RecordOutcome` có thêm `season`, mỗi người có `tier`, `stars`, `starsWant`, `starsReason`, `wallet`.
- `MemoryStore` cộng Sao theo cùng luật (ví, trần ngày, luật cặp trong bộ nhớ); điều kiện tài khoản đặt bằng `store.account(uid)` (`verified`, `aiMatches`, `qualified` là số trận hợp lệ, tự tăng khi ghi). Mặc định chưa xác minh. Không có mùa trong bộ nhớ.
- `npm run thu:xep-hang`: tài khoản thử đã xác nhận email được coi là đủ 10 trận, nên thấy Sao ngay; `/__thu/ket-qua` có thêm `vi`.

## Kiểm thử

```
node --test packages/server/test/sao-xep-hang.test.mjs
PGHOST=localhost PGUSER=postgres PGPASSWORD=postgres node --test supabase/test/mua-xep-hang.test.mjs
```

- `supabase/test/sao-tran-cases.json`: bảng luật dùng chung; SQL và `rewards.ts` phải ra cùng số.
- `packages/server/test/sao-xep-hang.test.mjs`: luật, trần, ngày Việt Nam; kho trong bộ nhớ (thắng/thua, ghi lại không cộng, bỏ trận, bot, điều kiện tài khoản, luật cặp qua ngày, trần 200, đứng im).
- `supabase/test/mua-xep-hang.test.mjs` (Postgres thật, CI `kiem-xep-hang.yml`): luật và bậc khớp bảng; +20/+8 và sổ cái; gọi lại cùng mã trận; 8 lần gọi cùng lúc; 6 trận khác nhau của cùng cặp ghi cùng lúc (đúng 3 trận có Sao); bỏ trận, trận ngắn, đứng im, thiếu `strokes`; chưa xác minh, khách, chưa đủ 10 trận, thắng máy tính vào 10 trận; bot theo mức và tài khoản khách; trần 200 chung với `pik_star_earn` và qua ngày; mùa (mở, trùng, quá ngắn, số liệu mùa, `pik_ranked_me`, chốt, chốt lại, lịch sử, kéo MMR, trận sau khi chốt); quyền.
- Hồi quy theo review của Codex: bỏ 10 trận bot (và trận ngắn, đứng im) không mở thưởng; chốt mùa muộn khi mùa sau đã có trận; nhiều trận ghi cùng lúc lúc mùa hết giờ; trận 59,96 giây không được thưởng (SQL và máy chủ).
- `packages/server/test/xep-hang.test.mjs`: tin `rating` của trận gặp bot mang đủ trường Sao và khớp ví.

## Cần Trung chốt

- Số trận để mở thưởng xếp hạng đang đếm: trận xếp hạng hoặc gặp bot hợp lệ + lần thắng máy có Sao. Trận thua máy chưa lên máy chủ.
- Bên thắng do đối thủ bỏ trận vẫn nhận 20 Sao khi trận đã qua 60 giây và 8 pha.
- Hệ số kéo MMR khi chốt mùa (0,5) và các ngưỡng 3 cú đánh trả.
- Sao trận AI hiện tại của ví (`pik_star_earn ai_win`) vẫn theo thang v.82 (1/2/3/4) như Trung chốt ngày 15/12; trận gặp bot trong xếp hạng theo thang Master Plan (6/10/14/18).

## Giới hạn

- Chưa có thưởng lần đầu lên bậc trong mùa (100 đến 300 Sao), thưởng thắng đầu ngày, cửa hàng, Pickle Pass: ngoài phạm vi lần này.
- Chưa có tác vụ hẹn giờ chốt mùa (pg_cron); mùa hết giờ được chốt ở trận ghi đầu tiên sau đó, hoặc bằng tay.
- Chưa chạy trên Supabase thật. Máy chủ trận dùng `SupabaseStore` khi có `PIK_SUPABASE_URL` và `PIK_SUPABASE_SERVICE_KEY`.

## Quay lui

Xem cuối `supabase/migrations/20261216100000_mua_xep_hang_sao.sql`: chạy lại migration xếp hạng cũ để đưa `pik_record_match` về bản không có Sao, rồi xóa các hàm, cột và bảng mới. Sao đã cộng nằm trong sổ cái với lý do `ranked_*` / `bot_*`. Máy chủ trận: quay lại commit trước; phòng cũ bỏ qua các trường Sao.
