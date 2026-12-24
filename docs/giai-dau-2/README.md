# PIK! Giải đấu 2.0 · Bắt đầu tại đây

**24/12/2026 · Bản thiết kế 01 đã sẵn sàng để xem. Chưa lập trình chức năng.**  
Nhánh bàn giao `codex/giai-dau-2-ui-handoff` · Mốc main ban đầu `fc4bd3b4f88539578bfe273ef19a82c1f8e86e6e`.

![Sảnh, tạo giải và sơ đồ thi đấu trên điện thoại](mobile.png)

## Trạng thái đã xác nhận

- [x] Chủ dự án duyệt giữ ba cúp, tắt cộng chỉ số trang bị Giải nhóm, mặc định Nhanh 11 cho giải nhóm mới và bắt đầu kỹ thuật bằng Đợt 0.
- [x] Chỉ dẫn mới nhất của chủ dự án là thiết kế giao diện trước khi code chức năng và lưu tiến độ trên GitHub. Thứ tự này thay cho lời giao việc ở cuối bản kế hoạch ban đầu.
- [x] [Master Plan](MASTER-PLAN.md) và [17 màn hình minh họa](preview.html) dùng tài nguyên trong site. Không có JavaScript, truy cập mạng hay ghi dữ liệu trong mẫu.
- [ ] Nhận phản hồi cho giao diện 01. Chưa coi bản vẽ này là giao diện đã được duyệt.
- [ ] Hoàn thiện các trạng thái còn thiếu theo phản hồi. Ưu tiên phòng chờ thiếu người, bảng điểm vòng tròn, suất miễn đấu, hiển thị ngang thấp và tên dài.
- [ ] Đợt 0 chưa bắt đầu. Chưa sửa game, SQL, chạy migration hay triển khai. Không có thay đổi môi trường thật trong PR này.

## Xem và tiếp quản

1. Đọc trao đổi mới nhất trên PR và so sánh với main trước khi làm. Kiểm tra thay đổi chưa commit tại máy của bạn. Dùng worktree mới nếu đang làm việc khác.
2. Trong bản sao repo, chạy `git fetch origin codex/giai-dau-2-ui-handoff`, sau đó `git worktree add --detach ../pik-ui-review origin/codex/giai-dau-2-ui-handoff`. Nếu cần chỉnh sửa, tạo nhánh mới từ đó bằng `git switch -c <ten-nhanh-moi>` trong worktree mới.
3. Mở docs/giai-dau-2/preview.html từ bản sao đầy đủ của repo trong Chrome. GitHub hiển thị mã HTML khi xem file trực tiếp. Không cần cài gói, máy chủ hay tài khoản. Bản rộng là bảng so sánh nhiều màn hình, bản hẹp tối đa 710 px chuyển từng màn hình bằng liên kết.
4. Kiểm tra các hành trình bên dưới. Các nút chỉ dẫn tới tình huống tĩnh, tên và mã là dữ liệu ví dụ. Không gửi lời mời hay thử mã trên dịch vụ thật.
5. Khi tiếp tục phần kỹ thuật, đối chiếu lại commit hiện hành. Đọc MASTER-PLAN.md mục 3, 6, 7. Giữ riêng thay đổi giao diện và thay đổi logic. Không dùng nhận định từ v.141 làm kết quả kiểm thử của bản hiện tại.

| Hành trình | Màn hình |
|---|---|
| Chủ giải | 07 sảnh trống → 02 tạo nhanh ↔ 10 tùy chỉnh → 03 phòng chờ → 04 bốc thăm |
| Người nhận | 11 lời mời → 08 nhập mã → 12 phòng chờ khách hoặc 16 mã sai |
| Thi đấu | 01 đến lượt → 05 trước trận → 13 chung kết → 06 vô địch → 02 tái đấu |
| Sự cố | 05 → 14 mất mạng → 15 tranh chấp |
| Cúp cá nhân | 09 chọn cúp → 17 tiếp tục cúp |

**Phạm vi kiểm tra.** Đã rà đích liên kết tĩnh, xem bố cục Chrome trên máy tính và các khung 375, 320, 390 px tương ứng ảnh trên. Chưa thử thiết bị thật, chưa chạy game hay đo thời gian thao tác. Mẫu dùng bốn người đánh đơn loại trực tiếp để minh họa. Mục tiêu tạo nhanh 15 giây chưa được đo.

## Nhật ký cho người tiếp quản

| Mốc | Đã làm | Tiếp theo |
|---|---|---|
| 24/12/2026 · 01 | Chốt bốn quyết định, thiết kế 17 trạng thái, ảnh xem nhanh và kế hoạch | Xem phản hồi UI và bổ sung trạng thái còn thiếu trước khi code chức năng |

Khi bàn giao, cập nhật trạng thái và thêm một dòng nhật ký trong cùng PR hoặc PR kế tiếp. Ghi rõ nhánh, commit đã kiểm tra, file thay đổi, kết quả kiểm thử, phần chưa thử, quyết định của chủ dự án và bước tiếp theo. Dùng liên kết PR hoặc commit thay cho đường dẫn máy cá nhân. Không lưu khóa hay vé tham gia thật.