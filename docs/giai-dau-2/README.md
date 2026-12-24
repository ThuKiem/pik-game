# PIK! Giải đấu 2.0 · Bắt đầu tại đây

**Thiết kế 03 · Chờ phản hồi giao diện. Chưa lập trình chức năng.**  
Nhánh `codex/giai-dau-2-ui-handoff` · [PR #267](https://github.com/ThuKiem/pik-game/pull/267) · [Kế hoạch đã duyệt](MASTER-PLAN.md)

![Bố cục máy tính · Thiết kế 03](desktop-03.png)

![Tổng quan các màn hình chính · Thiết kế 03](showcase-03.png)

[Điện thoại dọc 03](phone-03.png) · [Điện thoại ngang 03](landscape-03.png) · [Mẫu HTML 03](preview-03.html)  
So sánh bản cũ: [Bản 02](preview-02.html) ([máy tính 02](desktop-02.png) · [dọc 02](phone-02.png) · [ngang 02](landscape-02.png)) · [Bản 01](preview.html) ([ảnh cũ](mobile.png))

## Tiếp quản bản mới nhất

1. Đọc PR, kiểm tra nhánh và phiên bản `main`. Mốc ban đầu là `fc4bd3b4f88539578bfe273ef19a82c1f8e86e6e`. Dùng worktree riêng nếu có công việc chưa commit.
2. Trong bản sao đầy đủ của repo, mở `docs/giai-dau-2/preview-03.html` bằng Chrome. Không cần cài gói. GitHub chỉ hiện mã khi bấm link HTML. Bản này dùng ảnh nhân vật, ảnh vô địch, ảnh sân và bộ font nội bộ (`Exo 2` + `Be Vietnam Pro`) từ `site/`. JavaScript chỉ chuyển màn hình minh họa theo `#hash` và đổi trạng thái chọn thử trong bộ nhớ; không gọi API, không lưu tài khoản hay ghi điểm thật.
3. Bấm **30 màn hình** ở góc dưới bên phải (hoặc nút `<` `>` chuyển nhanh, hoặc mở `#menu`) để xem đủ 30 trạng thái. Không dùng `preview.html` (01) hay `preview-02.html` (02) làm mốc mới.
4. Tiếp theo là nhận phản hồi giao diện Thiết kế 03 và kiểm tra cảm ứng, vùng an toàn trên thiết bị thật. Khi duyệt giao diện mới chuyển sang Đợt 0 theo [MASTER-PLAN.md](MASTER-PLAN.md) trên nhánh riêng. Chưa sửa `site/`, `src/`, `supabase/`, chưa triển khai.
5. Cập nhật nhật ký cuối tài liệu sau mỗi đợt bàn giao. Ghi rõ nhánh, thay đổi, kiểm thử, phần chưa thử và bước kế tiếp. Giữ thay đổi chức năng riêng khỏi PR thiết kế.

## Quyết định đã duyệt và quy cách Thiết kế 03

- **Tôn trọng 4 quyết định đã duyệt:** Giữ 3 hạng Cúp cá nhân (Dễ, Vừa, Khó · riêng Đơn/Đôi) cùng điều kiện mở mức Pro; trang bị chỉ hiển thị ngoại hình và tắt cộng chỉ số cho cả hai bên trong Giải nhóm; luật mặc định Nhanh 11 (có tùy chọn Chuẩn, công bố rõ cách xử lý hòa 10–10 trước khi bắt đầu); hoàn thiện thiết kế giao diện trước khi lập trình Đợt 0.
- **Nâng cấp trực quan & cân đối ở Bản 03:**
  - Đồng bộ ngôn ngữ **PIK! Sport B**: dùng cặp font `Exo 2` (tiêu đề, logo, `VS`, tỷ số, mã 6 ô) + `Be Vietnam Pro` (nội dung tiếng Việt), chiều sâu thẻ 3 lớp (nền rãnh tối, thẻ kính nhẹ có ánh đỉnh, sân đấu nổi bật), hệ màu ngữ nghĩa rõ ràng (xanh chanh cho duy nhất 1 CTA chính mỗi màn, vàng cho cúp/mã mời/cần chú ý, xanh ngọc cho đã kết nối/vào vòng trong, đỏ san hô chỉ cho lỗi/tranh chấp/bỏ cuộc).
  - Cân đối thanh tab máy tính (căn giữa gọn thay vì kéo dài toàn màn), căn thẳng chân các khối hai cột và chân nút bấm, tối ưu khung điện thoại ngang (`844×390`) hiển thị trọn vẹn nút vào trận và giải gần đây không còn khung trống như bản 02.
  - Sửa lỗi kỹ thuật bản 02 (như lỗi dính chữ `Số người3/4` ở `#join`, khung `Giải gần đây` bị ẩn ruột trên màn ngang, thiếu nút hành động chính ở `#waiting`, `footer` lệch khi xoay ngang).
  - Làm rõ và trực quan hóa từng màn cốt lõi: mã mời dạng **6 ô tách biệt**, **Cúp cá nhân** có công tắc Đơn/Đôi + huy chương Đồng/Bạc/Vàng + thanh tiến trình 4 vòng + khóa mức Pro, màn **Vô địch** dùng ảnh thật Moon nâng cúp (`site/san/wt-thang-moon.png`), màn **Tạo giải / Nâng cao** có ảnh sân thật (`site/courts/*.jpg`) và tương tác chọn thử, màn **Xung đột tỷ số** hiển thị đối chiếu 2 tỷ số cạnh nhau, màn **Mất mạng / Bỏ cuộc** có bảng tỷ số trực tiếp, bổ sung 2 màn theo Master Plan là **Sơ đồ 8 người (`#bracket8`)** và **Đã dừng bước (`#eliminated`)**.

## Các đường dẫn xem nhanh (30 màn hình)

| Nhóm | Màn hình sau dấu `#` |
|---|---|
| 1. Sảnh Giải đấu (5) | `home`, `empty`, `history`, `cup`, `cupdetail` |
| 2. Tạo giải (4) | `create`, `standard`, `advanced`, `standardLobby` |
| 3. Phòng chờ & Mời (5) | `waiting`, `lobby`, `guest`, `long`, `invite` |
| 4. Tham gia qua mã (4) | `join`, `error`, `full`, `finished` |
| 5. Theo dõi & Sơ đồ (5) | `draw`, `bracket8`, `bye`, `standings`, `groups` |
| 6. Trận đấu & Sự cố (7) | `match`, `final`, `win`, `eliminated`, `lost`, `dispute`, `forfeit` |

## Kiểm tra và giới hạn (Thiết kế 03)

- **Kiểm tra tự động:** Chrome headless (CDP, `deviceScaleFactor: 1`) trên Windows, quét đủ **31 đường dẫn** (30 màn hình + `#menu`) × **30 kích thước khung hình** = **930 tổ hợp**. Kết quả lần chạy cuối:
  - Tràn ngang (`scrollWidth > innerWidth`): **0**
  - Ảnh lỗi / chưa tải: **0**
  - Liên kết `#hash` thiếu đích: **0**
  - Màn hình có hơn 1 nút chính màu xanh chanh: **0**
  - Nút hoặc liên kết nhỏ hơn 44 px chiều cao: **0**
- **Rà soát trực quan:** Đã chụp và kiểm tra trực tiếp 28 ảnh đại diện ở máy tính (`1280×800`), điện thoại dọc (`390×844`, `360×740`, `280×653`), điện thoại ngang (`844×390`, `480×320`).
- **Chưa thử:** iOS Safari, Android Chrome, trình duyệt trong Zalo, phóng to cỡ chữ hệ thống, cảm ứng trên máy thật và thi đấu thật.

Khung đã đo (px): 280×653, 300×640, 310×680, 311×630, 320×568, 360×740, 375×812, 390×844, 430×932, 480×320, 540×360, 540×720, 568×320, 600×360, 667×375, 720×540, 720×1280, 740×360, 768×1024, 812×375, 844×390, 915×412, 932×430, 1024×768, 1280×800, 1366×768, 1440×900, 1920×1080, 2560×1440, 3440×1440.

## Nhật ký bàn giao

| Mốc | Nhánh / Phạm vi | Công việc & Kiểm thử | Phần chưa thử / Tiếp theo |
|---|---|---|---|
| 01 | `codex/giai-dau-2-ui-handoff` · chỉ `docs/giai-dau-2/` | Chốt 4 quyết định, [17 màn hình tĩnh](preview.html), [ảnh cũ](mobile.png) | Hoàn thiện UI trước chức năng |
| 02 | `codex/giai-dau-2-ui-handoff` · chỉ `docs/giai-dau-2/` | [28 trạng thái](preview-02.html), phòng thiếu người, tên dài, sơ đồ nhánh, suất miễn, bảng điểm, mã lỗi, xác nhận bỏ cuộc; kiểm tra co giãn 30 khung | Phản hồi giao diện và thử thiết bị thật |
| 03 | `codex/giai-dau-2-ui-handoff` · chỉ `docs/giai-dau-2/` (chưa sửa `site/`, `src/`, `supabase/`) | Chỉnh sửa toàn diện giao diện [Thiết kế 03](preview-03.html): 30 màn hình (thêm `#bracket8`, `#eliminated`), đồng bộ Sport B (`Exo 2` + `Be Vietnam Pro`), sửa lỗi bản 02 (`#join`, màn ngang, cân đối 2 cột), nâng cấp Cúp cá nhân, mã 6 ô, bảng tỷ số sự cố, đối chiếu tranh chấp, ảnh vô địch & ảnh sân thật; đạt 930/930 kiểm tra tự động (0 tràn ngang, 0 lỗi ảnh/link, ≥ 44 px) + rà soát 28 ảnh chụp | Chưa thử máy thật (iOS/Android/Zalo) và cỡ chữ lớn. Tiếp theo: chờ phản hồi Thiết kế 03; sau khi chốt UI mới tách nhánh thực hiện Đợt 0 theo `MASTER-PLAN.md` |
