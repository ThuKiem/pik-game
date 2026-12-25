# PIK! Giải đấu 2.0 · Bắt đầu tại đây

> **Người tiếp quản đọc [BAN-GIAO.md](BAN-GIAO.md) trước.** Đợt 0, Đợt 1, Đợt 2 và Đợt 3 (Thiết kế 04) đã gộp và đã chạy SQL. Hoàn tất phạm vi Giải đấu 2.0; tiếp theo là thử nghiệm thực địa hoặc Đợt 4 (2.1).

**Thiết kế 04 · Trung đã duyệt gộp ngày 25/12/2026.** Giao diện này chưa vào game, sẽ làm ở Đợt 3.  
[PR #267](https://github.com/ThuKiem/pik-game/pull/267) · [Kế hoạch đã duyệt](MASTER-PLAN.md)

![Các màn chính trên điện thoại · Thiết kế 04](phone-04.png)

[Trước và sau](truoc-sau-04.png) · [Tình huống khó](tinh-huong-04.png) · [Điện thoại ngang](landscape-04.png) · [Máy tính](desktop-04.png) · [Mẫu bấm được](preview-04.html)  
Bản cũ để so sánh: [03](preview-03.html) ([ảnh](showcase-03.png)) · [02](preview-02.html) ([ảnh](phone-02.png)) · [01](preview.html) ([ảnh](mobile.png))

## Tiếp quản bản mới nhất

1. Đọc PR và kiểm tra nhánh, phiên bản `main`. Dùng worktree riêng nếu có công việc chưa commit.
2. Mở `docs/giai-dau-2/preview-04.html` từ bản sao đầy đủ của repo (GitHub chỉ hiện mã). Ảnh, sân và phông lấy từ `site/`, tranh mới từ `tranh/`. JavaScript chỉ chuyển màn theo `#tên-màn` và đổi lựa chọn thử trong bộ nhớ, không gọi máy chủ, không lưu gì.
3. Thanh sáng ở đáy là **thanh xem mẫu**, không thuộc game: bấm `‹ ›` để đi lần lượt, **Danh mục** để xem đủ 48 màn (★ là đường đi chính). Thêm `?anh` trước dấu `#` để ẩn thanh này, `?chu=1.3` để thử chữ hệ thống phóng to 130%.
4. Sửa thiết kế trong `nguon-04/kieu.css` và `nguon-04/man-hinh.js`, rồi chạy `python3 docs/giai-dau-2/nguon-04/dung.py` để ghép lại. Không sửa tay `preview-04.html`.
5. Đo lại bằng `kiem.html` và xem nhiều cỡ một lúc bằng `xem.html`. Hai trang này phải mở qua máy chủ web, ví dụ `python3 -m http.server` ở gốc repo.
6. Cập nhật nhật ký cuối tài liệu sau mỗi đợt. Giữ thay đổi chức năng ở nhánh và PR riêng.

## Bốn quyết định đã duyệt, giữ nguyên

- Cúp cá nhân giữ ba mức Dễ, Vừa, Khó, tiến độ Đơn và Đôi riêng, giữ điều kiện mở mức Pro.
- Trong Giải nhóm, trang bị chỉ để ngắm và không cộng chỉ số cho bên nào.
- Nhanh 11 là mặc định, có lựa chọn Chuẩn. Cách xử lý hòa 10–10 được báo trước khi bắt đầu.
- Hoàn thiện giao diện trước, rồi mới tới Đợt 0 và chức năng.

## Thiết kế 04 khác gì bản 03

| Chỗ chưa đạt ở 03 | Cách làm ở 04 |
|---|---|
| Nút chính màu chanh, trong khi game dùng vàng cam cho nút chính và chanh cho lựa chọn đang bật | Theo đúng quy ước trong `site/sport-man-con.css` |
| Nhiều màn dọc và ngang phải cuộn mới thấy nút chính | Nút chính luôn nằm trong màn hình; phần nội dung tự cuộn riêng |
| Sơ đồ 8 người ép ba cột vào điện thoại dọc | Điện thoại dọc xem từng vòng, màn rộng xem cả sơ đồ |
| Khung nhỏ nằm giữa nền tối trống trên máy tính | Hai cột: xem bên trái, chọn và bấm bên phải |
| Chữ dành cho người thiết kế lẫn trong màn game | Tách hết ra thanh xem mẫu |
| Tên người chơi trùng tên nhân vật (Moon, Lan, Su) | Người chơi có tên riêng, nhân vật ghi dòng dưới |
| Mã có chữ I, tên sân và link không có thật, thiếu 15 và 21 điểm, cỡ giải sai theo thể thức | Lấy đúng từ mã nguồn game: bảng chữ của mã, 11 sân, điểm chạm, cỡ giải từng thể thức |
| Thiếu các tình huống dễ gây cãi nhau | Thêm đối thủ vắng, chờ xác nhận, người trung lập phân xử, tranh chấp quá hạn, mất mạng ở sảnh, giải bị hủy, tái đấu, vòng tròn đang đánh, không có mạng |

### Chỉnh theo góp ý của Trung sáng 25/12: hình hai người bị lệch

![Trước và sau khi cân hình](can-hinh-04.png)

Ảnh nhân vật trong `site/full/` có tay vợt chìa sang trái, nên giữa khung ảnh không phải giữa người. Canh theo khung thì cả hai cùng lệch sang phải: trên điện thoại 390 px, Hà cách chữ VS 64 px còn Bình cách 120 px. Nay canh theo thân người và mỗi bên cách VS 84 px.

- Áp dụng cho `home`, `rivalaway`, `invited`, `match`, `waitroom`, `absent`, `final`. Hai người cùng cao, đỉnh đầu cùng một vạch, đứng giữa ô tên của mình.
- Người bên trái được lật ảnh để hai người quay vào nhau.
- Su và Lynh là nhân vật đầu to, được thu còn 86% và 95% để hai bên trông ngang cỡ.
- Ảnh mặt nhỏ trong mọi hàng, bảng, sơ đồ và màn kết quả cũng được canh lại quanh khuôn mặt, cùng cỡ đầu.
- Số đo từng nhân vật nằm trong `HINH` ở `nguon-04/man-hinh.js`. Khi lập trình thật cần mang bảng này sang, và đo thêm Mr. Pick nếu cho chọn trong giải.
- Thử cặp khác bằng `?nv=su,lyn` trước dấu `#`.

### Tranh mới và hình đại diện (25/12)

Xem ảnh đầu tài liệu, [tình huống khó](tinh-huong-04.png) và [điện thoại ngang](landscape-04.png). Ảnh `truoc-sau-04.png` và `can-hinh-04.png` chụp trước khi có tranh mới.

- **Tranh vẽ lại bằng Gemini Pro:** ba cúp đồng, bạc, vàng; sân pickleball đêm sau hai người chơi, bản riêng cho Chung kết; nền màn dọc; hình cho mười một màn báo tình huống trước đây chỉ có chữ; ô sân Ngẫu nhiên. Tranh dùng trong thiết kế ở `tranh/`, bản lớn, danh sách và cách làm ở [`mau/giai-dau-2`](../../mau/giai-dau-2/README.md).
- **Cúp Pro** đã vẽ sẵn nhưng chưa gắn vào màn nào, vì quyết định đã duyệt chỉ có ba hạng cúp.
- **Hình đại diện, Trung chọn cách 1:** màn đối đầu giữ hai nhân vật lớn, vì đó là người sẽ ra sân. Avatar nằm cạnh tên của từng người và thay mọi ảnh mặt nhỏ trong danh sách, sơ đồ, bảng, kết quả. Ai chưa tạo avatar thì dùng mặt nhân vật.
- Trong bản mẫu, Vy và Nam cố ý chưa có avatar để thấy cả hai trường hợp. Thêm `?avt=0` để xem lúc không ai có avatar. Sáu avatar mẫu cắt từ `docs/avatar-263/mau.webp`.
- **Khi lập trình:** hình của chính mình gọi `meAv()` (PR #276). Để người khác trong giải thấy avatar của nhau, `gt_player` cần thêm một cột mã avatar, và `gt_create`, `gt_join`, `gt_me` nhận mã đó. Mã là chuỗi ngắn dưới 64 ký tự, máy nhận phải kiểm bằng `PikAvatar.decode` rồi mới vẽ. Chưa làm; việc chạy SQL trên Supabase thật cần Trung đồng ý riêng.

## 48 màn hình của Thiết kế 04

| Nhóm | Tên màn sau dấu `#` |
|---|---|
| 1. Sảnh Giải đấu (8) | `home`, `rivalaway`, `empty`, `invited`, `offline`, `history`, `cup`, `cupdetail` |
| 2. Tạo giải (3) | `create`, `standard`, `advanced` |
| 3. Phòng chờ (10) | `waiting`, `lobby`, `standardLobby`, `lobbylost`, `guest`, `guestready`, `long`, `invite`, `manage`, `cancelled` |
| 4. Vào bằng mã (6) | `join`, `found`, `error`, `full`, `started`, `finished` |
| 5. Sơ đồ và bảng điểm (7) | `draw`, `bracket8`, `bracket8xong`, `bye`, `rrlive`, `standings`, `groups` |
| 6. Trận đấu và sự cố (14) | `match`, `waitroom`, `absent`, `final`, `advance`, `pending`, `lost`, `dispute`, `resolve`, `unresolved`, `forfeit`, `eliminated`, `win`, `rematch` |

## Lựa chọn đã làm thay Trung, đổi được

1. Nút chính màu vàng cam thay cho chanh của bản 03, vì toàn bộ game đang dùng như vậy.
2. Mười một màn báo tình huống nay có hình minh họa. Màn nhiều nội dung như tranh chấp, phân xử, bỏ cuộc thì không thêm hình, để số liệu nổi hơn.
3. Phòng chờ có bước **Sẵn sàng** và bốc thăm được từ 3 người, khỏi phải chờ người chưa vào.
4. Giữ đủ lựa chọn 11, 15, 21 điểm và 11 sân, nhưng gom vào màn tùy chỉnh để màn tạo nhanh ngắn.
5. Hạn chờ (20:30, 21:00, 60 giây) là số minh họa. Chốt số thật sau khi thử mạng ở Đợt 1.
6. Tranh chấp quá hạn thì đánh lại hoặc bỏ kết quả trận, không ai được tự nhận thắng. Chủ giải đang đấu trận đó không được tự phân xử.

## Kiểm tra và giới hạn (Thiết kế 04)

- `kiem.html` mở 48 màn ở 34 cỡ, từ 280×653 tới 3440×1440, mỗi loại chữ **1.632 lượt**. Đo tràn ngang, nút chính bị khuất, chữ bị cắt hoặc đè nhau, nút nhỏ hơn 44 px, chữ nhỏ hơn 12 px, hơn một nút chính, link sai, ảnh hỏng.
  - Chữ thường và chữ 130%: **0 lỗi bố cục**. Màn ngang rất thấp giới hạn chữ ở 112%.
  - Máy đo có báo vài lần ảnh chưa tải xong trong 4 giây vì mở nhiều khung cùng lúc ; các tệp ảnh đều có trong `site/` và `tranh/`. Lần đo gần nhất: 25/12, sau khi thêm tranh và avatar.
- Xem bằng mắt ở 320×568, 390×844, 768×1024, 844×390, 1366×768, 1920×1080.
- **Chưa thử:** điện thoại thật, iOS Safari, Android Chrome, trình duyệt trong Zalo, cảm ứng thật, người chơi thật.

<details><summary>Ghi chép của Thiết kế 03 (bản cũ)</summary>

### Quy cách 03

- **Tôn trọng 4 quyết định đã duyệt:** Giữ 3 hạng Cúp cá nhân (Dễ, Vừa, Khó · riêng Đơn/Đôi) cùng điều kiện mở mức Pro; trang bị chỉ hiển thị ngoại hình và tắt cộng chỉ số cho cả hai bên trong Giải nhóm; luật mặc định Nhanh 11 (có tùy chọn Chuẩn, công bố rõ cách xử lý hòa 10–10 trước khi bắt đầu); hoàn thiện thiết kế giao diện trước khi lập trình Đợt 0.
- **Nâng cấp trực quan & cân đối ở Bản 03:**
  - Đồng bộ ngôn ngữ **PIK! Sport B**: dùng cặp font `Exo 2` (tiêu đề, logo, `VS`, tỷ số, mã 6 ô) + `Be Vietnam Pro` (nội dung tiếng Việt), chiều sâu thẻ 3 lớp (nền rãnh tối, thẻ kính nhẹ có ánh đỉnh, sân đấu nổi bật), hệ màu ngữ nghĩa rõ ràng (xanh chanh cho duy nhất 1 CTA chính mỗi màn, vàng cho cúp/mã mời/cần chú ý, xanh ngọc cho đã kết nối/vào vòng trong, đỏ san hô chỉ cho lỗi/tranh chấp/bỏ cuộc).
  - Cân đối thanh tab máy tính (căn giữa gọn thay vì kéo dài toàn màn), căn thẳng chân các khối hai cột và chân nút bấm, tối ưu khung điện thoại ngang (`844×390`) hiển thị trọn vẹn nút vào trận và giải gần đây không còn khung trống như bản 02.
  - Sửa lỗi kỹ thuật bản 02 (như lỗi dính chữ `Số người3/4` ở `#join`, khung `Giải gần đây` bị ẩn ruột trên màn ngang, thiếu nút hành động chính ở `#waiting`, `footer` lệch khi xoay ngang).
  - Làm rõ và trực quan hóa từng màn cốt lõi: mã mời dạng **6 ô tách biệt**, **Cúp cá nhân** có công tắc Đơn/Đôi + huy chương Đồng/Bạc/Vàng + thanh tiến trình 4 vòng + khóa mức Pro, màn **Vô địch** dùng ảnh thật Moon nâng cúp (`site/san/wt-thang-moon.png`), màn **Tạo giải / Nâng cao** có ảnh sân thật (`site/courts/*.jpg`) và tương tác chọn thử, màn **Xung đột tỷ số** hiển thị đối chiếu 2 tỷ số cạnh nhau, màn **Mất mạng / Bỏ cuộc** có bảng tỷ số trực tiếp, bổ sung 2 màn theo Master Plan là **Sơ đồ 8 người (`#bracket8`)** và **Đã dừng bước (`#eliminated`)**.

### 30 màn hình của 03

| Nhóm | Màn hình sau dấu `#` |
|---|---|
| 1. Sảnh Giải đấu (5) | `home`, `empty`, `history`, `cup`, `cupdetail` |
| 2. Tạo giải (4) | `create`, `standard`, `advanced`, `standardLobby` |
| 3. Phòng chờ & Mời (5) | `waiting`, `lobby`, `guest`, `long`, `invite` |
| 4. Tham gia qua mã (4) | `join`, `error`, `full`, `finished` |
| 5. Theo dõi & Sơ đồ (5) | `draw`, `bracket8`, `bye`, `standings`, `groups` |
| 6. Trận đấu & Sự cố (7) | `match`, `final`, `win`, `eliminated`, `lost`, `dispute`, `forfeit` |

### Kiểm tra 03

- **Kiểm tra tự động:** Chrome headless (CDP, `deviceScaleFactor: 1`) trên Windows, quét đủ **31 đường dẫn** (30 màn hình + `#menu`) × **30 kích thước khung hình** = **930 tổ hợp**. Kết quả lần chạy cuối:
  - Tràn ngang (`scrollWidth > innerWidth`): **0**
  - Ảnh lỗi / chưa tải: **0**
  - Liên kết `#hash` thiếu đích: **0**
  - Màn hình có hơn 1 nút chính màu xanh chanh: **0**
  - Nút hoặc liên kết nhỏ hơn 44 px chiều cao: **0**
- **Rà soát trực quan:** Đã chụp và kiểm tra trực tiếp 28 ảnh đại diện ở máy tính (`1280×800`), điện thoại dọc (`390×844`, `360×740`, `280×653`), điện thoại ngang (`844×390`, `480×320`).
- **Chưa thử:** iOS Safari, Android Chrome, trình duyệt trong Zalo, phóng to cỡ chữ hệ thống, cảm ứng trên máy thật và thi đấu thật.

Khung đã đo (px): 280×653, 300×640, 310×680, 311×630, 320×568, 360×740, 375×812, 390×844, 430×932, 480×320, 540×360, 540×720, 568×320, 600×360, 667×375, 720×540, 720×1280, 740×360, 768×1024, 812×375, 844×390, 915×412, 932×430, 1024×768, 1280×800, 1366×768, 1440×900, 1920×1080, 2560×1440, 3440×1440.

</details>

## Nhật ký bàn giao

| Mốc | Nhánh / Phạm vi | Công việc & Kiểm thử | Phần chưa thử / Tiếp theo |
|---|---|---|---|
| 01 | `codex/giai-dau-2-ui-handoff` · chỉ `docs/giai-dau-2/` | Chốt 4 quyết định, [17 màn hình tĩnh](preview.html), [ảnh cũ](mobile.png) | Hoàn thiện UI trước chức năng |
| 02 | `codex/giai-dau-2-ui-handoff` · chỉ `docs/giai-dau-2/` | [28 trạng thái](preview-02.html), phòng thiếu người, tên dài, sơ đồ nhánh, suất miễn, bảng điểm, mã lỗi, xác nhận bỏ cuộc; kiểm tra co giãn 30 khung | Phản hồi giao diện và thử thiết bị thật |
| 03 | `codex/giai-dau-2-ui-handoff` · chỉ `docs/giai-dau-2/` (chưa sửa `site/`, `src/`, `supabase/`) | Chỉnh sửa toàn diện giao diện [Thiết kế 03](preview-03.html): 30 màn hình (thêm `#bracket8`, `#eliminated`), đồng bộ Sport B (`Exo 2` + `Be Vietnam Pro`), sửa lỗi bản 02 (`#join`, màn ngang, cân đối 2 cột), nâng cấp Cúp cá nhân, mã 6 ô, bảng tỷ số sự cố, đối chiếu tranh chấp, ảnh vô địch & ảnh sân thật; đạt 930/930 kiểm tra tự động (0 tràn ngang, 0 lỗi ảnh/link, ≥ 44 px) + rà soát 28 ảnh chụp | Chưa thử máy thật (iOS/Android/Zalo) và cỡ chữ lớn. Tiếp theo: chờ phản hồi Thiết kế 03; sau khi chốt UI mới tách nhánh thực hiện Đợt 0 theo `MASTER-PLAN.md` |
| 04 | `codex/giai-dau-2-ui-handoff` · `docs/giai-dau-2/`, và số phiên bản v.267 theo quy ước mỗi PR | [Thiết kế 04](preview-04.html): 48 màn, theo đúng màu, khuôn và dữ liệu của game; nút chính luôn trong màn; thêm các tình huống vắng mặt, phân xử, mất mạng, hủy, tái đấu. Có nguồn và công cụ đo để người sau làm tiếp. Đo 1.632 lượt mỗi loại chữ | Chưa thử máy thật. Chờ Trung duyệt giao diện. Đợt 0 làm song song ở [PR #268](https://github.com/ThuKiem/pik-game/pull/268), chưa gộp |
| 04, chỉnh 25/12 | `codex/giai-dau-2-ui-handoff` · chỉ `docs/giai-dau-2/` | Cân hình hai người quanh chữ VS và ảnh mặt nhỏ theo góp ý của Trung; `kiem.html` có thêm phép đo `CAN-DOI`, đo đủ 34 cỡ và 8 nhân vật | Chờ Trung xem lại và duyệt. Chưa thử máy thật |
| 04, tranh và avatar 25/12 | `codex/giai-dau-2-ui-handoff` · `docs/giai-dau-2/`, `mau/giai-dau-2/` | Vẽ lại cúp, nền sân, hình tình huống bằng Gemini Pro; đưa hình đại diện vào theo cách 1 Trung chọn. Đo lại 34 cỡ, chữ thường và 130% | Chờ Trung xem và duyệt. Avatar của đối thủ trong Giải nhóm cần thêm cột ở máy chủ, làm khi code. Chưa thử máy thật |
| Đợt 0 · 25/12 | `claude/giai-dau-dot-0` · [PR #268](https://github.com/ThuKiem/pik-game/pull/268) | Sửa 7 lỗi có sẵn. Trung đã duyệt gộp PR #267 và #268, đã chạy `giai-nhom-dot-0.sql` trên máy chủ. Chi tiết: [Đợt 0](../giai-dau-2-dot-0.md) | Xong |
| Đợt 1 · 25/12 | `claude/giai-dau-dot-1` · [PR #282](https://github.com/ThuKiem/pik-game/pull/282) | Hai máy cùng xác nhận kết quả, máy chủ tự tính lịch và nhà vô địch, sửa kết quả có lý do, cả nhóm thấy hình đại diện của nhau. So 27.000 giải mô phỏng giữa web và máy chủ, không lệch. Chi tiết: [Đợt 1](../giai-dau-2-dot-1.md) | Đã gộp và đã chạy SQL 25/12 |
| Bàn giao · 25/12 | `claude/giai-dau-dot-2` · chỉ tài liệu | Trung giao Antigravity làm tiếp. [BAN-GIAO.md](BAN-GIAO.md) có trạng thái, quy tắc, đề xuất Đợt 2 và cách kiểm | Antigravity làm Đợt 2 trên chính nhánh này |
| Đợt 2 · 25/12 | `claude/giai-dau-dot-2` · [PR #287](https://github.com/ThuKiem/pik-game/pull/287) | Khôi phục mốc điểm đơn/đôi/gặp máy, ẩn Chơi lại, bỏ cuộc lưu tỷ số thật, báo vắng có nghĩa vụ & chống ping-pong, chuyển quyền chủ giải 2 bước, phân xử thay có đối chiếu & nhật ký, chống 2 tab, báo lượt ưu tiên ở sảnh & danh sách giải. Chi tiết: [Đợt 2](../giai-dau-2-dot-2.md) | Đã gộp (v.287) và đã chạy SQL 25/12. Tiếp theo: Đợt 3 (`antigravity/giai-dau-dot-3`) |
| Đợt 3 · 25/12 | `antigravity/giai-dau-dot-3` · [PR #290](https://github.com/ThuKiem/pik-game/pull/290) | Dựng Thiết kế 04 vào `site/tour/` và `site/index.html` (2 thẻ Giải nhóm / Cúp cá nhân, 1 bấm vào trận từ sảnh, tạo giải nhanh Nhanh 11 < 15s, mã 6 ô & link mời khi đang đấu, phòng chờ có Sẵn sàng, sơ đồ theo vòng, bảng phụ hòa 3+ người, tái đấu). Chi tiết: [Đợt 3](../giai-dau-2-dot-3.md) | Đã gộp (v.290) và đã chạy SQL 25/12. Tiếp theo: thử máy thật hoặc Đợt 4 · 2.1 (`antigravity/giai-dau-dot-4`) |
| Đợt 4 · 25/12 | `antigravity/giai-dau-dot-4` · [PR #293](https://github.com/ThuKiem/pik-game/pull/293) | Bản 2.1: thể thức Phân hạng đầy đủ 8 người (12 trận, hạng 1–8), Lịch sử nhóm & Cúp truyền tay & H2H, Ảnh chia sẻ kết quả PNG, Bảng tỷ số trực tiếp, hai chế độ Giải nhanh / Giải tự do (`gt_han`). Chi tiết: [Đợt 4](../giai-dau-2-dot-4.md) | Chờ CI xanh, Trung duyệt gộp PR #293 và duyệt riêng chạy `supabase/giai-nhom-dot-4.sql` |
