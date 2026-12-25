# World Tour · phần thưởng Mùa 1 (WT3)

Lõi `site/world-tour-rewards.mjs`, kiểm thử `src/world-tour-rewards.test.mjs`. Hợp đồng do Codex chốt trên #122. Danh mục và mốc lấy từ `coordination/WORLD-TOUR-8.md` mục 6–8, hiện là **cấu hình thử**, chờ Trung duyệt.

Phần này không chạm DOM, mạng, ví Sao, cửa hàng hay chỉ số nhân vật. Hình và cách mặc nằm ở `site/do-tour.mjs`, xem [Quà World Tour trong Tủ đồ](qua-world-tour.md).

## Giao diện

`createTourRewards({storage, owner, chars, now?})`. Khóa lưu là `pik_wtr_v1:` + owner (`u:…`, nếu không thì `guest`), cùng quy tắc owner với WT1.

| Hàm | Trả về |
|---|---|
| `wtGetCatalog()` | mảng `{id,name,kind,slot,eventId,condition,rarity}` |
| `wtGetRewards(char)` | `{ownedIds,unseenIds,equipped,progress,saveOk}`. `equipped` là slot→id của nhân vật đó. `progress[id]` là `{current,target}` |
| `wtEquip(char,id)` | `{ok,why?}`. `why` ∈ `nhan-vat`, `khong-co`, `khong-mac-duoc`, `chua-co` |
| `wtUnequip(char,slot)` | `{ok,why?}`. `why` ∈ `nhan-vat`, `slot` |
| `wtMarkSeen(ids)` | `{ok}`. Bỏ qua id chưa sở hữu |
| `wtApplyResult({token,match,result,summary,maxDeficit})` | `{newIds,saveOk,why?}` |
| `wtReconcile(summary)` | `{newIds,saveOk}` |

**`wtApplyResult`** gọi ngay sau `wtFinishMatch` của WT1:
- `token`, `match` lấy từ `wtPlayNextMatch`. `result` là kết quả `wtFinishMatch`. `summary` là `wtGetSummary()` sau trận.
- `maxDeficit` là số điểm bị dẫn lớn nhất trong trận. Nếu game chưa đo thì bỏ trống: khi đó không tính Ngược Dòng và Phượng Hoàng.
- Gọi lại cùng `token`, kể cả sau khi tải lại, trả `why:'da-tinh'`.
- Lượt bỏ giải (`status:'bo'`) trả `why:'bo-giai'`.
- Một trận có thể cấp nhiều vật phẩm.

**`wtReconcile`** khôi phục quà thiếu khi có bằng chứng trong summary WT1:
- `best > 0`: đã đấu một trận.
- `best > pts[0]`: đã thắng một trận.
- `best ≥ pts` của vòng chung kết: đã vào chung kết.
- `titles > 0`: đã vô địch.

Hàm này không suy ra cặp đôi hay trận lội ngược dòng.

**Đồ mặc:**
- Mặc riêng cho từng nhân vật.
- Chỉ mặc được đồ đã sở hữu và có `slot`.
- Nhận quà không tự động mặc.

## Slot

`outfit`, `paddle`, `frame`, `socks`, `glasses`, `wrist`, `bag`, `shoes`, `ball`, `hat`. Ba món đội đầu cũ đổi thành vớ, băng tay, kính (Trung duyệt 24/12/2026), giữ nguyên mã. Giá trị `null` là vật sưu tập để trưng trong Hộ chiếu (nhãn dán, bưu thiếp, huy chương, cúp, huy hiệu, danh hiệu, hộ chiếu), không mặc được.

## Danh mục (50 vật phẩm)

Mỗi chặng có ba mốc: đấu trận đầu, thắng trận đầu, vô địch.

| Chặng | Trận đầu (null) | Thắng đầu | Vô địch |
|---|---|---|---|
| cipu-open | nhan-ho-guom | bang-co-tay-la-sau (wrist) | vot-binh-minh-ho-tay (paddle) |
| park-series | buu-thiep-cau-rong | mu-song-bien (socks) | tui-vot-rong-song-han (bag) |
| lantern-masters | nhan-hoa-dang | khung-den-long (frame) | ao-dem-pho-hoi (outfit) |
| arena-finals | buu-thiep-bach-dang | bang-tran-sao-vang (wrist) | ao-tuyen-viet-nam (outfit) |
| singapore-open | nhan-vinh-sang | khan-ngoc-bich (wrist) | vot-su-tu-bien (paddle) |
| tokyo-masters | buu-thiep-tokyo-dem | khung-neon (frame) | ao-tia-chop-tokyo (outfit) |
| paris-invitational | nhan-thap-eiffel | mu-hoang-hon (glasses) | vot-anh-kim-paris (paddle) |
| world-finals | buu-thiep-dai-lo | khung-anh-den (frame) | cup-vang (null) + ao-nha-vo-dich (outfit) |

Vô địch mỗi chặng còn nhận thêm một món của bộ vô địch: vớ, mũ, băng tay, kính, bóng, giày, vợt, áo quần theo thứ tự tám chặng. Xem [Bộ vô địch](bo-vo-dich.md).

Mốc toàn mùa:

| id | slot | Điều kiện |
|---|---|---|
| huy-chuong-dau-tien | null | danh hiệu Tour đầu tiên |
| vot-world-tour | paddle | danh hiệu quốc tế đầu tiên |
| danh-hieu-legend | null | vô địch cả 8 chặng |
| ho-chieu-bac | null | đấu ở cả 4 chặng Việt Nam |
| vot-bon-mua | paddle | vô địch cả 4 chặng Việt Nam |
| khung-song-hanh | frame | cùng một cặp thắng ít nhất 1 trận ở cả 3 giải đôi |
| huy-hieu-nguoc-dong | null | thắng sau khi bị dẫn ≥ 5 điểm |
| vot-ban-do-sao | paddle | đấu ở cả 8 chặng |
| hao-quang-legend | frame | vô địch cả 8 chặng |
| ao-binh-minh-ho-tay | outfit | trận đầu ở Hà Nội |
| ao-rong-song-han | outfit | vào chung kết Đà Nẵng |
| ao-ngoc-vinh | outfit | thắng trận đầu ở Singapore |
| ao-hoang-hon-paris | outfit | vào chung kết Paris |
| ao-phuong-hoang | outfit | 3 trận lội ngược dòng |
| ao-song-kiem | outfit | cùng một cặp vô địch cả 3 giải đôi |
| ao-tam-mien | outfit | đấu ở cả 8 chặng |
| ao-legend | outfit | vô địch cả 8 chặng |

Một số trang phục ở mục 8 trùng với vật phẩm vô địch ở mục 7 (Đêm Phố Hội, Tuyển Việt Nam, Tia Chớp Tokyo, Nhà vô địch thế giới). Mỗi bộ chỉ có một id nên không cấp trùng.

Mục 9 (bộ Sân Nhà, phụ kiện theo sân, biến thể Dạ Kim) không phải quà Tour nên không có trong danh mục.

## Cần duyệt

- Tên, độ hiếm và slot trên đây là cấu hình thử.
- Mốc lội ngược dòng cần game truyền `maxDeficit` (việc nối thuộc Codex).
- Cặp đôi được tính theo hai nhân vật, không kể thứ tự.
