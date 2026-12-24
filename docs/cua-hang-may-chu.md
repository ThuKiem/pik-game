# Cửa hàng Sao trên máy chủ (Ngày 4)

Backend của cửa hàng: thuê, gia hạn, mua đứt, tủ đồ, quà và thưởng vĩnh viễn. Nối tiếp [vi-sao-may-chu.md](vi-sao-may-chu.md) (ví Sao) và [cua-hang.md](cua-hang.md) (danh mục và bản xem trước). Không đổi `site/index.html` hay giao diện cửa hàng, chưa chạy trên Supabase thật. Giao diện do Antigravity nối theo mục **API cho máy khách** (Codex rà soát và mô phỏng kinh tế). Mọi hàm, tham số, phản hồi và mã lỗi đều liệt kê ở đó.

Migration: `supabase/migrations/20261217100000_cua_hang.sql`, chạy sau `20261216100000_mua_xep_hang_sao.sql`, chạy lại được.

## Luật (Master Plan v2.2 mục 5.2, 5.4a, 5.4b, 5.5 và quy ước trong cua-hang.md)

- **Danh mục:** đúng 30 món của `site/shop-catalog.mjs`, cùng mã, tên, nhóm, tab, thứ tự và giá 7 ngày / 30 ngày / mua đứt (bằng 3 lần giá 30 ngày). Kiểm thử so từng dòng với tệp mjs, nên đổi giá phải đổi cả hai nơi. Bảng không có cột chỉ số.
- **Thuê:** 7 hoặc 30 ngày. Gia hạn cộng dồn: hạn mới = hạn cũ (hoặc bây giờ nếu đã hết hạn) + thời lượng. Hạn mới quá 60 ngày tính từ bây giờ thì từ chối (`too_long`), không trừ Sao.
- **Giảm giá, không cộng dồn:**
  - Ưu đãi ngày: 5 món đổi lúc 0 giờ Việt Nam, giảm 20%. Món thứ `((ngày × 5 + i) × 7) mod 30` theo thứ tự danh mục, `i = 0..4`, giống `dailyIds()`. Có thể đặt tay một ngày trong `pik_shop_rotation`.
  - Gia hạn đúng lúc: giảm 10% khi thuê lại trong 3 ngày cuối trước hạn hoặc trong 7 ngày sau khi hết hạn. Không áp dụng cho mua đứt.
  - Món đang ưu đãi lấy 20%, không cộng thêm 10%.
- **Thuê dần thành của mình:** Sao thực trả được cộng vào `rent_paid`. Khi lần thuê này trả đủ phần còn thiếu thì món thành vĩnh viễn ngay: chỉ trả phần còn thiếu, không có hạn, không bị chặn 60 ngày. Ví dụ thuê Bộ Neon đêm 30 ngày ba lần (3 × 1.000) là sở hữu.
- **Mua đứt:** trả `giá mua đứt (sau ưu đãi ngày) − rent_paid`. Ví dụ đã thuê 1.000 thì trả 2.000; nếu món đang ưu đãi thì trả 2.400 − 1.000 = 1.400.
- **Hết hạn:** món vẫn trong tủ (`active: false`), giữ `rent_paid` và số còn thiếu (`left`). Hiệu lực kiểm bằng `expires_at` mỗi lần đọc, không cần tác vụ hẹn giờ.
- **Quà và thưởng:** luôn vĩnh viễn. Trùng món đang thuê (kể cả đã hết hạn) thì chuyển vĩnh viễn, giữ `rent_paid`, không hoàn Sao. Đã vĩnh viễn thì không làm gì (`already`).
- **Đồ v.82:** 10 món và 5 màu của `pik_star_shop` mua bằng `pik_star_spend` như cũ, vĩnh viễn, vẫn nằm trong `pik_profile.data`. `pik_wallet_open().owned` chỉ liệt kê đồ v.82 như trước. Không hàm cũ nào đổi.
- **Chỉ số:** mua đồ thời trang chỉ ghi `pik_inventory`, sổ cái và ví. Không đụng hồ sơ, trang bị, MMR hay chỉ số.
- **4 quy định kinh tế Ngày 3 giữ nguyên:** migration này không sửa luật thưởng trận, chốt mùa, thang AI hay điều kiện 10 trận; chỉ thêm 2 lý do sổ cái `shop_rent`, `shop_buy`.

## An toàn giao dịch

- Mọi giá, thời hạn, số dư và quyền sở hữu do máy chủ quyết định. Máy khách chỉ gửi mã món, thời hạn và khóa đơn.
- Một lần mua là một hàm SQL: khóa dòng ví, kiểm khóa đơn, khóa dòng món, tính giá, trừ Sao qua `pik_star_apply` (hàm duy nhất đổi số dư, ghi sổ cái cùng lúc), ghi tủ đồ, ghi đơn. Lỗi ở bất kỳ bước nào thì không có gì được ghi.
- Thứ tự khóa luôn là ví rồi món, cho cả `pik_shop_buy` và `pik_inventory_grant`, nên các lệnh song song xếp hàng mà không kẹt lẫn nhau.
- **Chống mua trùng:** khóa đơn (`p_key`) duy nhất theo người. Gửi lại cùng khóa (mất phản hồi, bấm hai lần, máy khác gửi lại hàng chờ) trả đúng kết quả cũ với `dup: true`, không trừ lần hai. Cùng khóa mà khác món hoặc thời hạn thì báo lỗi.
- **Nhiều thiết bị:** tủ đồ và số dư chỉ nằm trên máy chủ. `inv_rev` tăng 1 mỗi lần tủ đồ đổi, `rev` tăng 1 mỗi lần số dư đổi. Máy khách bỏ phản hồi có số nhỏ hơn số đang giữ, như `rev` của ví.
- **Khôi phục hồ sơ:** ghi đè hay xóa trắng `pik_profile.data` (máy cũ đồng bộ lên) không ảnh hưởng tủ đồ hay ví.

## API cho máy khách (Antigravity)

Gọi bằng phiên đăng nhập (`authenticated`): `POST /rest/v1/rpc/<tên hàm>`. Thời điểm là mili giây (như `Date.now()`), `null` khi vĩnh viễn.

### `pik_shop_state()`

Gọi khi mở cửa hàng, khi đăng nhập, khi có mạng lại và khi quay lại tab. Chỉ đọc (lần đầu tự tạo ví 0 Sao).

```json
{
  "now": 1797400000000, "day": "2026-12-17",
  "deals": { "ids": ["bo-cipu", "vot-den-long", "..."], "pct": 20, "endsAt": 1797440400000 },
  "renew": { "pct": 10, "beforeDays": 3, "afterDays": 7 },
  "maxDays": 60,
  "catalog": [ { "id": "bo-neon-dem", "name": "Bộ Neon đêm", "group": "Trang phục", "tab": 0, "week": 350, "month": 1000, "buy": 3000 } ],
  "inventory": [
    { "id": "bo-neon-dem", "source": "purchase", "permanent": false, "expiresAt": 1799900000000, "active": true,
      "rentPaid": 1000, "buy": 3000, "left": 2000, "acquiredAt": 1797400000000, "updatedAt": 1797400000000 }
  ],
  "legacy": { "item": ["vot-song"], "color": ["xla"] },
  "wallet": { "stars": 2400, "rev": 7 },
  "inv_rev": 3
}
```

- `catalog` chỉ có món đang bán. Có thể dùng `quote()` của `shop-catalog.mjs` với `now`, `deals.ids` và dòng tủ đồ để hiện giá trước; máy chủ vẫn tính lại khi mua.
- `inventory[].source`: `purchase` (đang thuê hoặc đã hết hạn), `buyout` (thuê đủ hoặc mua đứt), `reward`, `gift`, `starter`, `event`, `compensation`, `default`. Món vĩnh viễn ẩn khỏi cửa hàng.
- Nhãn gợi ý: `permanent` → "Vĩnh viễn"; `active` → "Còn N ngày" (vàng khi còn ≤ 3 ngày); `!active` → "Đã hết hạn" kèm "Còn {left} Sao nữa là của bạn".
- Món hết hạn (`active: false`) đang mặc thì máy khách tháo ra, mặc lại đồ dự phòng (Master Plan 5.5).
- `legacy`: đồ v.82 đã trả Sao, cùng nội dung với `pik_wallet_open().owned`.

### `pik_shop_quote(p_item, p_term)`

Báo giá một món cho người đang đăng nhập, chỉ đọc. `p_term`: `week`, `month`, `buy`.

```json
{ "item": "bo-neon-dem", "term": "month", "cost": 900, "discount": 10, "permanent": false,
  "expiresAt": 1802600000000, "blocked": false, "left": 1100, "full": 3000, "price": 1000 }
```

Đã vĩnh viễn: `{ "item": "...", "term": "...", "owned": true }`. `blocked: true` là quá 60 ngày.

### `pik_shop_buy(p_item, p_term, p_key, p_max_cost)`

- `p_key`: chuỗi ngẫu nhiên mới cho mỗi lần bấm mua, 8 đến 64 ký tự `A-Z a-z 0-9 _ -` (ví dụ `crypto.randomUUID().replaceAll('-', '')`). Mất phản hồi thì gửi lại đúng khóa đó.
- `p_max_cost` (tùy chọn): số Sao đang hiện trên nút. Máy chủ tính ra nhiều hơn (qua 0 giờ, hết ưu đãi, máy khác vừa gia hạn) thì không trừ, trả `price_changed` kèm giá mới.

Thành công:

```json
{ "ok": true, "item": "bo-neon-dem", "term": "month", "cost": 1000, "discount": 0, "permanent": false,
  "expiresAt": 1799992000000, "rentPaid": 1000, "left": 2000,
  "entry": { "id": "bo-neon-dem", "source": "purchase", "...": "như một dòng inventory" },
  "wallet": { "stars": 1400, "rev": 8 }, "inv_rev": 4 }
```

Gửi lại cùng khóa: như trên, thêm `"dup": true`; `wallet`, `inv_rev` và `entry` là trạng thái hiện tại (không phải lúc mua), nên áp `entry` theo `inv_rev` không làm lùi tủ đồ.

Không mua (không trừ Sao, không ghi gì):

```json
{ "ok": false, "reason": "short", "need": 150, "item": "...", "term": "...", "quote": { "cost": 1000, "...": "..." },
  "wallet": { "stars": 850, "rev": 8 }, "inv_rev": 4, "entry": null }
```

| `reason` | Hiện |
| :-- | :-- |
| `short` | Còn thiếu {need} Sao |
| `owned` | Đã sở hữu vĩnh viễn (làm mới tủ đồ) |
| `too_long` | Chỉ giữ tối đa 60 ngày, gia hạn sau nhé |
| `price_changed` | Giá đã đổi thành {quote.cost} Sao, bấm lại để mua |

Lỗi tham số (mã món không bán, thời hạn sai, thiếu khóa, khóa đã dùng cho món khác) trả lỗi PostgREST mã `22023`. Chưa đăng nhập: `28000`.

Máy khách: sau `ok: true` cập nhật ví và tủ đồ theo phản hồi nếu `rev` / `inv_rev` lớn hơn số đang giữ; khi nghi ngờ thì gọi lại `pik_shop_state()`.

### Bảng đọc trực tiếp

| Bảng | Ai đọc | Ghi chú |
| :-- | :-- | :-- |
| `pik_shop_catalog` | mọi người (cả `anon`), món `active` | không có cột chỉ số |
| `pik_reward_catalog` | mọi người | đồ thưởng, không bán |
| `pik_shop_rotation` | mọi người | ưu đãi đặt tay |
| `pik_inventory` | chỉ dòng của mình | |
| `pik_shop_deals(day)` | mọi người | hàm, ưu đãi của một ngày |

Máy khách không ghi được bảng nào ở đây, không đọc được `pik_shop_order`, `pik_inventory_grant_log`, và không gọi được `pik_inventory_grant`, `pik_inventory_active`, `pik_wallet_ensure`, `pik_star_apply`.

## API cho máy chủ (`service_role`)

```sql
-- Cấp quà / thưởng vĩnh viễn. source: reward | gift | starter | event | compensation | default.
-- Món thuộc pik_shop_catalog hoặc pik_reward_catalog. Khóa chống cấp trùng, ví dụ 'starter:3', 'pass:S1:12'.
select public.pik_inventory_grant('<uuid>', 'vot-den-long', 'reward', 'pass:S1:12');
-- → {granted, already, item, source, was: null|rented|expired, inv_rev}; gọi lại cùng khóa thêm dup=true

select public.pik_inventory_active('<uuid>', 'bo-neon-dem');   -- còn hiệu lực (máy chủ trận, mặc đồ sau này)
```

## Kiểm thử

```
PGHOST=localhost PGUSER=postgres PGPASSWORD=postgres node --test supabase/test/cua-hang.test.mjs
```

`supabase/test/cua-hang.test.mjs` (Postgres thật, CI `kiem-cua-hang.yml`) chạy migration hai lần rồi kiểm:

1. 30 món khớp `shop-catalog.mjs`, không có cột chỉ số.
2. Ưu đãi 90 ngày khớp `dailyIds()`, đổi lúc 0 giờ Việt Nam, ưu đãi đặt tay.
3. Báo giá máy chủ khớp `quote()` trên hơn 600 trường hợp (ưu đãi, gia hạn đúng lúc, hết hạn, tiền đã trả, chặn 60 ngày).
4. Thuê, gia hạn cộng dồn, chặn quá 60 ngày, sổ cái.
5. Giảm 10% / 20%, không cộng dồn; mua đứt món ưu đãi.
6. Ba lần thuê 30 ngày thành vĩnh viễn; hết hạn giữ tiến độ; mua đứt phần còn thiếu; lần thuê cuối chỉ trả phần thiếu.
7. Thiếu Sao, chưa có ví, giá đổi, tham số sai, món ngừng bán.
8. Mua trùng: cùng khóa gửi lại và 10 lần cùng lúc chỉ trừ một lần.
9. Đồng thời: không âm ví, không quá 60 ngày, `inv_rev` tăng đúng, mua nhiều món và nhận thưởng cùng lúc khớp sổ cái.
10. Quà và thưởng vĩnh viễn, không hoàn Sao, chống cấp trùng, đồ thưởng không bán.
11. Đồ v.82 vẫn mua được, hồ sơ và chỉ số không đổi.
12. Đổi thiết bị và khôi phục hồ sơ.
13. Quyền của máy khách và khách chưa đăng nhập.

Các kiểm thử ví và xếp hạng cũ chạy lại vẫn qua (sổ cái nhận thêm `shop_rent`, `shop_buy`).

## Giới hạn

- Chưa có hàm mặc đồ (`equip-loadout`) và đồ dự phòng trên máy chủ; trang bị vẫn nằm trong hồ sơ do máy khách ghi. `pik_inventory_active` sẵn để dùng khi làm.
- Chưa có nhắc gia hạn và tác vụ hẹn giờ (`reminded_at` để sẵn).
- Đồ chỉ số v.82 theo giá mới, màu lẻ mua thêm và đổi tên chưa bán ở đây (ngoài 30 món). Đồ theo mùa: [do-theo-mua.md](do-theo-mua.md).
- Chưa chạy trên Supabase thật.

## Quay lui

Xem cuối migration: xóa các hàm và bảng mới, bỏ cột `pik_wallet.inv_rev`. Ví, đồ v.82 và xếp hạng không đổi. Sao đã trả nằm trong sổ cái với lý do `shop_rent` / `shop_buy`.
