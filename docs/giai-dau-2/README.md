# PIK! Giải đấu 2.0 · Bắt đầu tại đây

**Thiết kế 02 · Chờ phản hồi giao diện. Chưa lập trình chức năng.**  
Nhánh `codex/giai-dau-2-ui-handoff` · [PR #267](https://github.com/ThuKiem/pik-game/pull/267) · [Kế hoạch đã duyệt](MASTER-PLAN.md)

![Bố cục máy tính](desktop-02.png)

[Điện thoại dọc](phone-02.png) · [Điện thoại ngang](landscape-02.png) · [Mẫu HTML 02](preview-02.html)

## Tiếp quản bản mới nhất

1. Đọc PR, kiểm tra nhánh và phiên bản main. Mốc ban đầu là fc4bd3b4f88539578bfe273ef19a82c1f8e86e6e. Dùng worktree riêng nếu có công việc chưa commit.
2. Trong bản sao đầy đủ của repo, mở docs/giai-dau-2/preview-02.html bằng Chrome. Không cần cài gói. GitHub chỉ hiện mã khi bấm link HTML. Bản này dùng ảnh, sân và font từ site. JavaScript chỉ chuyển màn hình minh họa dựa trên địa chỉ sau dấu #. Không gọi API, không lưu tài khoản hay ghi điểm thật.
3. Bấm **28 màn hình** ở chân trang hoặc mở #menu để xem mọi trạng thái. Không dùng preview.html của bản 01 làm mốc mới.
4. Tiếp theo là nhận phản hồi giao diện, kiểm tra cảm ứng và vùng an toàn trên thiết bị thật. Xem hướng dẫn Đợt 0 trong kế hoạch khi chuyển sang chức năng. Chưa sửa site, src, SQL, chưa triển khai.
5. Cập nhật nhật ký cuối tài liệu khi bàn giao. Ghi nhánh, thay đổi, kiểm thử, phần chưa thử và bước kế tiếp. Giữ thay đổi chức năng riêng khỏi PR thiết kế.

## Quyết định và quy cách

- Đã duyệt giữ ba cúp và mở Pro, trang bị chỉ thay đổi ngoại hình trong Giải nhóm, luật Nhanh 11 mặc định cho giải mới và Đợt 0 trước khi mở rộng chức năng. Chủ dự án yêu cầu thiết kế trước khi code.
- Bản 02 thay bảng so sánh bằng một màn hình game tại mỗi thời điểm. Mỗi màn chỉ có một hành động chính màu xanh chanh. Dùng Be Vietnam Pro, bảng màu Sport, sân và nhân vật của repo. Vàng dùng cho cúp, mã mời và tình huống cần chú ý.
- Dọc hẹp dưới 720 px xếp một cột. Ngang thấp từ 480 px đến chiều cao 550 px dùng bố cục gọn hai cột. Máy tính dùng hai cột, giới hạn độ rộng nội dung và căn giữa. Màn ngắn cho cuộn dọc để không cắt mất thao tác. Khoảng cách co giãn, nút chính cao ít nhất 44 px, có vùng đệm safe-area.
- Chủ giải mẫu dùng bốn người, đánh đơn, loại trực tiếp. Các thẻ chỉ minh họa trạng thái. Nhập mã, chia sẻ, quay lại, bốc thăm, luật, khôi phục và kết quả không đại diện cho hoạt động của game thật.

## Các đường dẫn xem nhanh

| Nhóm | Màn hình sau dấu # |
|---|---|
| Sảnh | home, empty, history, cup, cupdetail |
| Tạo giải | create, standard, advanced, standardLobby |
| Phòng chờ | waiting, lobby, guest, long, invite |
| Tham gia | join, error, full, finished |
| Theo dõi giải | draw, bye, standings, groups |
| Trận đấu | match, final, win, lost, dispute, forfeit |

## Kiểm tra và giới hạn

Chrome headless trên Windows, 28 trạng thái và danh mục ở 30 khung. Đo chiều rộng vùng hiển thị và nội dung, rà liên kết đến màn có tồn tại. Không thấy tràn ngang hay liên kết thiếu đích trong lần chạy cuối. Đã xem trực quan một số ảnh đại diện. Chưa thử iOS, Android, trình duyệt trong Zalo, kích thước chữ hệ thống lớn hay thi đấu thật.

Khung đã đo (px): 280×653, 300×640, 310×680, 311×630, 320×568, 360×740, 375×812, 390×844, 430×932, 480×320, 540×360, 540×720, 568×320, 600×360, 667×375, 720×540, 720×1280, 740×360, 768×1024, 812×375, 844×390, 915×412, 932×430, 1024×768, 1280×800, 1366×768, 1440×900, 1920×1080, 2560×1440, 3440×1440.

## Nhật ký

| Mốc | Công việc | Tiếp theo |
|---|---|---|
| 01 | Chốt bốn quyết định, [17 màn hình tĩnh](preview.html), [ảnh cũ](mobile.png) | Hoàn thiện UI trước chức năng |
| 02 | 28 trạng thái, thêm phòng thiếu người, tên dài, sơ đồ nhánh, suất miễn, bảng điểm, mã lỗi, xác nhận bỏ cuộc, kiểm tra co giãn | Phản hồi giao diện và thử thiết bị thật |
