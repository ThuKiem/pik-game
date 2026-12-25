# Giải đấu 2.0 · Đợt 3: giao diện Thiết kế 04, tạo nhanh Nhanh 11, vào từ link, sơ đồ theo vòng, bảng phụ hòa và tái đấu

**Trạng thái:** **Đã gộp ở [PR #290](https://github.com/ThuKiem/pik-game/pull/290) (`PIK! v.290`, commit `17eaebb`) và đã chạy SQL trên máy chủ Supabase thật ngày 25/12/2026.**  
Kế hoạch chung: [MASTER-PLAN.md](giai-dau-2/MASTER-PLAN.md) mục 4 và 6 · Thiết kế đã duyệt: [README.md](giai-dau-2/README.md) ([PR #267](https://github.com/ThuKiem/pik-game/pull/267)).

## Người chơi thấy gì khác

| Việc | Trước (Đợt 2) | Nay (Đợt 3) |
|---|---|---|
| Sảnh Giải đấu | Danh sách thẻ chữ, phải mở giải rồi mới tìm nút vào trận | Hai thẻ **Giải nhóm · Cúp cá nhân** theo Thiết kế 04. Có trận tới lượt thì đưa khối **Sân đấu hai người** (nhân vật toàn thân cân hình `HINH` đối xứng quanh `VS`, avatar cạnh tên) lên đầu — **1 bấm vào trận ngay từ sảnh**. Chưa có giải thì đưa **Tạo giải nhanh** và **Tôi có mã giải** lên đầu, không hiện thẻ trống |
| Tạo giải | Màn dài chọn đầy đủ từ đầu, mặc định luật Chuẩn | **Tạo giải nhanh** (mục tiêu < 15 giây nhận mã): mặc định 4 người, Loại trực tiếp, **Nhanh 11**, Sân Công viên, tên gợi ý đổi nhanh. Chọn **Nhanh 11 / Chuẩn 11**, công bố rõ luật hòa `10–10` (hơn 2 điểm thắng), công bằng trang bị và luật xét hòa bảng phụ. Tùy chỉnh nâng cao (thể thức, số người, Đơn/Đôi, chạm 11/15/21, 11 sân + Ngẫu nhiên, thêm máy) nằm gọn trong nút riêng |
| Vào bằng mã & link mời | Ô nhập text thường, mở `#giai-XXXXXX` chỉ chạy khi mới tải trang | Ô nhập **6 ký tự tách biệt** (lọc `I, L, O, 0, 1`), màn **xem trước giải** (`found`) và báo lỗi riêng cho mã sai / giải đầy / đã bắt đầu (cho xem sơ đồ) / đã kết thúc / đã hủy. Link `#giai-XXXXXX` mở thẳng kể cả khi game đang mở; nếu đang đấu dở thì tự giữ lời mời để hiện lại sau trận |
| Phòng chờ & Quản lý giải | Nút mời ra, chuyển quyền và hủy giải lẫn vào phòng chờ | Mã giải 6 ô, bước **Sẵn sàng** (`gt_ss_sanh`), hiển thị người mất mạng, nút **Gửi qua Zalo, Messenger / Chép lời nhắn**, nút bánh răng mở riêng màn **Quản lý giải** (mời ra, chuyển quyền chủ giải 2 bước, hủy giải) |
| Sơ đồ, bảng điểm & Tái đấu | Danh sách trận phẳng; hòa 3+ người xét hiệu số toàn bảng | Sơ đồ nhánh nối ngang cho 4 người; **8–16 người** điện thoại dọc xem **theo tab từng vòng**, ngang/PC xem cả nhánh; bảng xếp hạng gọn + bục 1-2-3; **hòa 3+ người vòng tròn xét bảng phụ giữa nhóm hòa** (`tb: 'mini'`, giải cũ giữ nguyên); nút **Tái đấu** tạo giải mới với mã mới, không tự thêm người cũ, giữ giải cũ trong Giải gần đây |
| Cúp cá nhân | Giao diện cũ 1 cột dọc | Đồng bộ vỏ **Thiết kế 04** (tranh cúp Đồng/Bạc/Vàng, công tắc Đơn / Đôi cùng máy, thanh 4 chặng Vòng bảng → Tứ kết → Bán kết → Chung kết, khóa Pro, màn Đường tới cúp + bảng A/B/C/D). Giữ nguyên 100% dữ liệu `pik_tour` / `pik_cups` |
| Trận đấu & Sự cố (Đợt 2) | Hộp nhập đơn giản | Giữ trọn 100% cơ chế Đợt 2 (khôi phục mốc điểm đơn/đôi/gặp máy, ẩn Chơi lại, bỏ cuộc có cảnh báo khi đang dẫn, báo vắng có nghĩa vụ, phân xử thay trung lập có đối chiếu mốc chung & lý do, nhật ký giải) trong giao diện Thiết kế 04 2 cột + thanh nút dính đáy |

## Thay đổi chính

- **Mô-đun giao diện và tranh (`site/tour/`):**
  - `site/tour/giai-dau.css`: CSS Thiết kế 04 khoanh vùng trong `.gd-scr` (`#gn`, `#tour`), hỗ trợ đủ 4 khuôn (`doc`, `docto`, `ngang`, `ngangto`, `data-hep`, `data-thap`), nút chính luôn nằm trong màn không bị khuất.
  - `site/tour/giai-dau-ui.mjs`: lớp dựng giao diện thuần cho cả Giải nhóm và Cúp cá nhân, mang đủ số đo `HINH` cho cả **9 nhân vật** (đã đo bổ sung `mrpick`).
  - `site/tour/tranh/`: 15 ảnh WebP từ Thiết kế 04 (`cup-*`, `san-*`, `nen-doc`, `coi`, `dien-thoai`, `dong-ho`, `ghe`, `khan`, `thu`, `ve-rach`, `xuc-xac`), đã khai báo nguồn trong `docs/tai-san.json` và cập nhật vào `site/tai-nguyen.json`.
- **Tích hợp trong `site/index.html`:**
  - Gắn `GD_UI` vào `#tour` (Cúp cá nhân) và `#gn` (Giải nhóm).
  - `gnApply(T)` áp dụng luật `Nhanh` (`cfg.rules === 'fast'`) cho giải mới và giữ `Chuẩn` cho giải cũ không có `cfg.rules`.
  - `gnStand` hỗ trợ `cfg.tb === 'mini'` (chỉ kích hoạt khi máy chủ đã lên `sv >= 3` hoặc trong bộ mô phỏng, tránh lệch giữa web và máy chủ trước khi chạy SQL Đợt 3).
  - Xử lý link `#giai-XXXXXX` qua `hashchange` và giữ lời mời khi đang đấu dở (`GRP.invited`).
  - Thêm `gnRematchStart` tạo giải tái đấu và `gnSsSanh` cho nút sẵn sàng phòng chờ.
- **SQL (`supabase/giai-nhom-dot-3.sql`, đồng bộ vào `supabase/giai-nhom.sql`, bản chụp trước Đợt 3 ở `supabase/test/giai-nhom-truoc-dot-3.sql`):**
  - Thêm cột `ready boolean not null default false` trên `gt_player` (chủ giải tạo hoặc nhận quyền ở phòng chờ tự `ready = true`).
  - Thêm hàm nội bộ `gt_hang_v3(int[], jsonb, text)` (xét bảng phụ nhóm hòa khi `cfg->>'tb' = 'mini'`, giữ nguyên `gt_hang` cho giải Đợt 1–2) và gọi từ `gt_lich`.
  - Thêm RPC `gt_ss_sanh(p_code, p_key, p_ss)` bật/tắt sẵn sàng phòng chờ; nâng `gt_get` lên `sv: 3` và trả thêm `ready`, `seen` của từng người chơi.
  - `revoke` hàm nội bộ `gt_hang_v3`, `gt_lich` khỏi `public, anon, authenticated`.
  - **Đã chạy SQL trên Supabase thật ngày 25/12/2026** (dự án `pik-game`, Postgres 17.12, migration `giai_nhom_dot_3`). Sau khi chạy: khớp đủ **47 hàm `gt_*`** (28 RPC công khai gồm `gt_ss_sanh` + 19 hàm nội bộ gồm `gt_hang_v3`, `gt_lich` đã `revoke` khỏi `public`/`anon`/`authenticated`), đủ **7 bảng `gt_*`** bật RLS và chặn truy cập trực tiếp `anon`/`authenticated`, đã có cột `gt_player.ready`; advisor bảo mật không có cảnh báo `search_path` cho các hàm `gt_*`; kiểm thử giao dịch tự hủy (`ROLLBACK`) dưới quyền `anon` xác nhận `gt_hang_v3` bị chặn, `sv: 3`, `gt_ss_sanh`, hòa 3 người vòng tròn có `tb = 'mini'` chốt ghế `0` (bảng phụ) còn giải cũ không có `tb` giữ nguyên ghế `1`, để lại 0 dòng dữ liệu thử. Quay lui: chạy lại `supabase/test/giai-nhom-truoc-dot-3.sql`.

## Kiểm thử

- **Phía game (cục bộ & CI `kiem-game.yml`):** thêm `GD3-1` (hòa 3 người bảng phụ vs giải cũ), `GD3-2` (luật Nhanh 11 vs Chuẩn & khôi phục sau trận), `GD3-3` (9 nhân vật gồm Mr. Pick và các màn chính Thiết kế 04); chạy đạt toàn bộ bộ kiểm (`giai-dau`, `sanh-sport`, `game`, `sw`, `tai-san`, `ban-dung`, `qa-giao-dien`, v.v.).
- **Máy chủ SQL & mô phỏng (CI `kiem-giai-nhom.yml` trên Postgres 16):** thêm `Đ3-1` (sẵn sàng phòng chờ `gt_ss_sanh`, `sv = 3`), `Đ3-2` (hòa 3 người vòng tròn bảng phụ vs cũ), kiểm khớp lược đồ `truoc-dot-3 + dot-3 + dot-3 = giai-nhom.sql` và `truoc-dot-1 + dot-1 + dot-2 + dot-3 = giai-nhom.sql`, kiểm quyền `anon` chặn `gt_hang_v3`; cập nhật bộ mô phỏng 3.000 giải (`giai-nhom-mo-phong.test.mjs`) kiểm cả `tb: 'mini'` và giải cũ.
- **Kiểm giao diện tự động (CI `kiem-giao-dien.yml`):** đo `#tour` trên đủ 7 cỡ từ `320×640` đến `1366×768`.
- **Chưa thử:** hai điện thoại thật trên hai mạng khác nhau (iOS Safari, Android Chrome, Zalo).

## Nhật ký

| Ngày | Việc | Tiếp theo |
|---|---|---|
| 25/12/2026 | Dựng giao diện Thiết kế 04 vào `site/tour/` và `site/index.html`, thêm luật Nhanh 11, bảng phụ hòa 3+ người (`giai-nhom-dot-3.sql`), sẵn sàng phòng chờ, tái đấu và mở [PR #290](https://github.com/ThuKiem/pik-game/pull/290) (`PIK! v.290`, 11/11 CI xanh) | Chờ Trung duyệt gộp PR #290 và duyệt riêng chạy `supabase/giai-nhom-dot-3.sql` |
| 25/12/2026 | Trung duyệt gộp và chạy SQL: đã gộp PR #290 vào `main` (`17eaebb`), đã chạy và đối chiếu `supabase/giai-nhom-dot-3.sql` trên Supabase Postgres 17 (47 hàm, 7 bảng RLS, cột `ready`, kiểm thử giao dịch tự hủy đạt) | Hoàn tất Giải đấu 2.0 (Đợt 0–3). Tiếp theo: thử máy thật hoặc Đợt 4 · 2.1 (`antigravity/giai-dau-dot-4`) |
