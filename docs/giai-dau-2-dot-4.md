# Giải đấu 2.0 · Đợt 4 (Bản 2.1): Phân hạng đầy đủ, Lịch sử nhóm & Cúp truyền tay, Ảnh chia sẻ, Bảng tỷ số trực tiếp và Hai chế độ thời gian giải

**Trạng thái:** **Đã gộp ở [PR #293](https://github.com/ThuKiem/pik-game/pull/293) (`PIK! v.293`, commit `dfff937`) và đã chạy SQL trên máy chủ Supabase thật ngày 25/12/2026.**  
Kế hoạch chung: [MASTER-PLAN.md](giai-dau-2/MASTER-PLAN.md) mục 4 và 6.

## Người chơi thấy gì khác

| Việc | Trước (Đợt 3) | Nay (Đợt 4 · Bản 2.1) |
|---|---|---|
| Giải 8 người muốn ai cũng được đánh đủ trận | Chỉ có Loại trực tiếp (thua 1 trận là dừng) hoặc Vòng tròn 28 trận quá dài | Thêm thể thức **Phân hạng đầy đủ** (`fmt: 'ph'`): 8 người, **3 vòng, 12 trận**, ai cũng đánh đủ **3 trận** để xác định trọn thứ hạng **#1 đến #8**; chỉ chốt giải khi đủ cả 4 trận Vòng 3 để không cắt ngang các trận tranh hạng 3, 5, 7 |
| Theo dõi thành tích nhóm bạn qua nhiều giải | Xem rời từng giải đã xong | Thêm màn **Lịch sử nhóm & Cúp truyền tay** (`site/tour/nhom-lich-su.mjs`): tự gom các giải tái đấu chung nhóm (`cfg.nhom_id`), hiện người **đang giữ cúp truyền tay** (kèm chuỗi giữ liên tiếp), bảng tổng sắp nhóm và **thành tích đối đầu (H2H)** của bạn với từng người bạn |
| Chia sẻ kết quả vào Zalo / Messenger | Phải tự chụp màn hình | Thêm nút **Chia sẻ ảnh kết quả** (`site/tour/share-card.mjs`): xuất ảnh PNG `1080×1350` (nền Sport B, nhà vô địch, tốp 3, kết quả nổi bật, huy hiệu cúp truyền tay), chia sẻ thẳng trên điện thoại hoặc tải ảnh trên máy tính |
| Xem trận đang đánh trong giải | Chỉ thấy chữ *đang dở* ở danh sách trận, không tự làm mới theo mốc điểm | Thêm **Bảng tỷ số trực tiếp** (`TRỰC TIẾP`) ngay đầu màn giải cho các trận đang có mốc điểm mới hoặc hai người cùng trong phòng, tự cập nhật mỗi 5 giây theo `gt_moc` mà không tăng tải khóa `gt_tour` |
| Nhóm chơi nhiều ngày vs chơi gọn 1 buổi | Một bộ hạn thời gian duy nhất | Thêm lựa chọn **Giải nhanh · 1 buổi** (mặc định: ân hạn 15 phút, tranh chấp 30 phút) và **Giải tự do · nhiều ngày** (`cfg.che_do = 'tu_do'`: ân hạn 30 phút, tranh chấp 12 giờ, sẵn sàng 24 giờ) trong **Tùy chỉnh giải** và `gt_han(cfg)` |

## Thay đổi chính

- **Mô-đun mới trong `site/tour/`:**
  - `site/tour/nhom-lich-su.mjs`: tính lịch sử nhóm, Cúp truyền tay (người đang giữ & chuỗi giữ liên tiếp), bảng đối đầu H2H và danh sách trận đang trực tiếp (`findLiveMatches`).
  - `site/tour/share-card.mjs`: dựng mô hình và vẽ ảnh chia sẻ PNG `1080×1350` bằng Canvas 2D, không phụ thuộc thư viện ngoài.
- **Giao diện & tích hợp (`site/tour/giai-dau-ui.mjs`, `site/tour/giai-dau.css`, `site/index.html`, `site/tai-nguyen.json`):**
  - Thêm thể thức `ph` (Phân hạng đầy đủ 8 người, 12 trận, `ranks[0..7]`) trong `gnModel` (đồng bộ từng dòng với SQL `gt_lich`).
  - Gắn `cfg.nhom_id` và `cfg.lan` khi tái đấu (`gnRematchStart`) để tự động nối chuỗi Cúp truyền tay.
  - Bổ sung theo dõi `T.moc` trong chữ ký làm mới `gnRefresh` để Bảng tỷ số trực tiếp tự cập nhật mỗi 5 giây.
- **SQL (`supabase/giai-nhom-dot-4.sql`, đồng bộ vào `supabase/giai-nhom.sql`, bản chụp trước Đợt 4 ở `supabase/test/giai-nhom-truoc-dot-4.sql`):**
  - Cập nhật `gt_han(p_cfg)` hỗ trợ `che_do = 'tu_do'` bên cạnh mặc định `'nhanh'` (giải cũ không đổi hạn).
  - Cập nhật `gt_lich(p_tour)` hỗ trợ `fmt = 'ph'` (8 người, 12 trận `p0-0..3`, `p1-0..3`, `p2-0..3`; chỉ chốt `champ` khi xong cả 4 trận Vòng 3).
  - Nâng `gt_get` lên `sv: 4`; thu hồi quyền hàm nội bộ `gt_han`, `gt_lich` khỏi `public, anon, authenticated`.
  - **Đã chạy SQL trên Supabase thật ngày 25/12/2026** (dự án `pik-game`, Postgres 17.12, migration `giai_nhom_dot_4`). Sau khi chạy: khớp đủ **47 hàm `gt_*`** (28 RPC công khai + 19 hàm nội bộ gồm `gt_han`, `gt_lich` đã `revoke` khỏi `public`/`anon`/`authenticated`), đủ **7 bảng `gt_*`** bật RLS; advisor bảo mật có 0 cảnh báo `search_path` cho các hàm `gt_*`; kiểm thử giao dịch tự hủy (`ROLLBACK`) dưới quyền `anon` xác nhận `gt_han` bị chặn, `sv: 4`, chế độ `tu_do` vs `nhanh`, giải Phân hạng đầy đủ 8 người 12 trận không đóng sớm trước khi xong cả 4 trận Vòng 3 và chốt đúng `champ = 0`, để lại 0 dòng dữ liệu thử. Quay lui: chạy lại `supabase/test/giai-nhom-truoc-dot-4.sql`.

## Kiểm thử

- **Phía game (`src/giai-dau.test.mjs`):** thêm `GD4-1` (Phân hạng 8 người 12 trận + đủ hạng 1–8), `GD4-2` (lịch sử nhóm, cúp truyền tay, H2H, live matches), `GD4-3` (ảnh chia sẻ & màn Đợt 4), cùng toàn bộ bộ kiểm game (`game`, `sanh-sport`, `sw`, `tai-san`, `ban-dung`, `qa-giao-dien`, v.v.).
- **Máy chủ SQL & mô phỏng (`supabase/test/giai-nhom.test.mjs`, `supabase/test/giai-nhom-mo-phong.test.mjs`):** thêm `Đ4-1` (Phân hạng 8 người 12 trận), `Đ4-2` (`gt_han` nhanh vs tự do), kiểm khớp `truoc-dot-4 + dot-4 + dot-4 = giai-nhom.sql` và chuỗi Đợt 1→2→3→4, cùng **4.000 giải mô phỏng** (thêm 1.000 giải `ph` so khớp web vs Postgres 16).
- **Chưa thử:** hai điện thoại thật trên hai mạng khác nhau (iOS Safari, Android Chrome, Zalo).

## Nhật ký

| Ngày | Việc | Tiếp theo |
|---|---|---|
| 25/12/2026 | Viết SQL Đợt 4 (`ph` 8 người & 2 chế độ nhanh/tự do), mô-đun lịch sử nhóm + cúp truyền tay + ảnh chia sẻ + bảng tỷ số trực tiếp, bài kiểm & mở [PR #293](https://github.com/ThuKiem/pik-game/pull/293) (`PIK! v.293`, 11/11 CI xanh) | Chờ Trung duyệt gộp PR #293 và duyệt riêng chạy `supabase/giai-nhom-dot-4.sql` |
| 25/12/2026 | Trung duyệt gộp và chạy SQL: đã gộp PR #293 vào `main` (`dfff937`), đã chạy và đối chiếu `supabase/giai-nhom-dot-4.sql` trên Supabase Postgres 17 (47 hàm, 7 bảng RLS, kiểm thử giao dịch tự hủy đạt) | Hoàn tất Giải đấu 2.0 + 2.1 (Đợt 0–4). Tiếp theo: thử nghiệm thực địa trên điện thoại thật |
