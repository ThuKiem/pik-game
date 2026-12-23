# PIK! #205 · Tiếp quản nhánh thử codex/205-ch4

Đọc AGENTS.md, tài liệu này, [nghiệm thu](nghiem-thu-205.md) và [Cửa hàng](cua-hang.md). Trả lời Trung bằng tiếng Việt. Khi đổi máy dùng bản sao mới của nhánh thử.

    git -c core.autocrlf=false clone --branch codex/205-ch4 https://github.com/ThuKiem/pik-game.git pik-205-trial
    cd pik-205-trial
    git status -sb

Mốc gốc b38bf51 trên claude/wardrobe-205-next. Xem lịch sử bằng `git show b38bf51:docs/ban-giao-205.md`. CH4 thử 39 mã mới trên máy chủ giả, CH5 đã chạy hồi quy ở 3c766c2. Sau đó b1000d1 bỏ túi trong trận và dùng ảnh sảnh. Bản giao diện b44882b mở rộng ảnh, bên phải chỉ có hình, loại và tên món. Thời hạn, giá và xác nhận bên dưới. Hai tiêu đề viết Tủ đồ và Cửa hàng. Chuyển màn chỉ ở tiêu đề, cả hai chiều dùng biểu tượng trần, ví hiện sao và số dư.

## Trung đã chốt

- Mặc ngay và có Hoàn tác. Thử món chưa có chỉ đổi ảnh. Ảnh tĩnh dùng lớp màu và phụ kiện trên tranh sảnh.
- Đối thủ MPX thấy sticker và hiệu ứng. Bỏ phụ kiện đầu và mắt, giữ quyền cũ. Túi chỉ trên ảnh thử, kể cả lúc ra sân cũng không hiện trong trận.
- Mặc định 30 mã. PIK69=1 chỉ ở bộ thử giả, 69 mã gồm 7 mã ẩn. Không dùng tài khoản hay dữ liệu thật, mở bán, sửa kinh tế, ID, giá, quyền, chỉ số, vùng va chạm, gộp hoặc phát hành. Hỏi Trung khi cần quyết định mới.

## Việc tiếp theo

Sửa giãn họa tiết Gạch bông và Mây trắng ở gót, kiểm lại mặt vợt cũ và góc cầm. Theo dõi tải và bộ nhớ, chưa nghiệm thu thiết bị thật, PWA, APK, mạng di động. Chi tiết duyệt ảnh trong mục Duyệt hình của nghiệm thu. Ảnh thử cục bộ trong evidence, tạo lại bằng lệnh dưới đây.

## Kiểm lại giao diện b44882b

Node 26 và Chrome, chạy PowerShell tại gốc nhánh. Đã đạt 28/28 kiểm thử Node, 50/50 mặc định, 21/21 ở 7 kích thước bản thử và 8/8 nhân vật. Không tính các kiểm tra CH5 cũ là chạy lại ở mốc này.

```powershell
$env:PLAYWRIGHT="$env:USERPROFILE\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\node_modules\playwright"
$env:CHROME="C:\Program Files\Google\Chrome\Application\chrome.exe"
$env:GPU="1"
New-Item -ItemType Directory -Force evidence
node --test src/game.test.cjs src/shop.test.mjs src/wardrobe.test.mjs
$env:PIK69="0"
node scripts/tu-do/kiem-giao-dien.mjs evidence/handoff30 tat-ca
$env:PIK69="1"
node scripts/tu-do/kiem-giao-dien.mjs evidence/handoff69 co-man
node scripts/tu-do/kiem-thu-do.mjs
$env:PIK69="0"
```

Sau khi sửa site chạy `node scripts/tai-nguyen.mjs`. Mỗi đợt cập nhật tài liệu này trên cùng nhánh, ghi commit code, kết quả thực chạy và việc tồn. Đẩy Git bình thường chỉ nhánh thử, đối chiếu HEAD với `git ls-remote origin refs/heads/codex/205-ch4`. Nếu thất bại báo Trung. Không ép đẩy.
