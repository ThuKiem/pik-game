# PIK! #205 · Bàn giao Tủ đồ và Cửa hàng cho Claude

Cập nhật 23/12/2026, 15:45. Trung yêu cầu chuyển toàn bộ việc này sang Claude để làm tiếp. Trả lời Trung bằng tiếng Việt.

- **Nhánh làm tiếp:** `claude/giao-dien-tu-do-cua-hang-j2yoyp`. Nhánh này có đủ mã của `codex/205-ch4` tại 40731b6. Không đẩy lên `codex/205-ch4` nữa. Trước khi sửa, chạy `git fetch origin && git log HEAD..origin/codex/205-ch4` để xem Codex có đẩy thêm gì không.
- **Đọc theo thứ tự:** AGENTS.md, tài liệu này, [nghiệm thu](nghiem-thu-205.md), [Cửa hàng](cua-hang.md). Mục "Riêng #205" trong AGENTS.md vẫn áp dụng, đổi tên nhánh thử thành nhánh trên.

```sh
git -c core.autocrlf=false clone --branch claude/giao-dien-tu-do-cua-hang-j2yoyp https://github.com/ThuKiem/pik-game.git pik-205
```

## Trung đang cần

Trung viết ngày 23/12: "Tôi cần sửa lại giao diện tủ đồ và cửa hàng". Trung đã xem ảnh hiện tại nhưng chưa nói muốn sửa chỗ nào. **Chưa sửa dòng giao diện nào trên nhánh này.** Hỏi Trung chọn trong danh sách dưới trước khi sửa.

## Chỗ chưa ổn, chờ Trung chọn

Xem ở 320×568, 390×844 (hai màn), Tủ đồ 1366×768 và Cửa hàng 1440×813. Chưa xem 360×640, 568×320, 844×390, 768×1024.

1. **Điện thoại thấy quá ít món.** Khung nhân vật chiếm gần nửa màn, Tủ đồ còn thêm ba hàng nút trước lưới. Ở 390×844 chỉ thấy hai hàng món, ở 320×568 chưa đủ một hàng. Sửa trong `site/fitting.css`, hàng 40% và 47%.
2. **Đang dùng và Đang thử khó phân biệt.** Cả hai cùng viền xanh lá. Dòng "Đang thử… Chưa lưu" bị ẩn khỏi mắt, chỉ trình đọc màn hình đọc được (`.wd-note` ở cuối `fitting.css`).
3. **Thử món chưa có trong Tủ đồ thì không thấy giá hay nút thuê.** Phải tự hiểu là bấm biểu tượng giỏ hàng.
4. **Tên món khác nhau giữa hai màn.** Tủ đồ "Bộ Neon đêm", Cửa hàng "Bộ Neon". Bốn tên rút gọn nằm ở `displayNames` trong `site/shop/index.html`. Chỉ đổi chữ hiển thị, giữ ID.
5. **Hai chỗ cùng tên "Vợt" trong Tủ đồ.** Tab trên là vợt có chỉ số, nút lọc dưới là hình vợt.
6. **Thanh cuộn trắng ở Tủ đồ** lệch với nền tối. Cửa hàng không bị.
7. **Giá bị ngắt dòng** trong hộp xác nhận: dấu ★ ở cuối dòng, số ở dòng dưới.

Bộ đồ trên nhân vật chỉ đổi màu áo quần, không đổi kiểu cắt may như ảnh món. Đây là giới hạn đã ghi trong nghiệm thu, muốn khác phải vẽ thêm tranh.

## Ghép với bản chính

main đang ở v.221, nhánh này tách từ v.220. Thử ghép ngày 23/12 chỉ xung đột `site/tai-nguyen.json`: chạy lại `node scripts/tai-nguyen.mjs`. Khi mở PR, đổi `appVer` trong `site/index.html` thành số PR. PR #206 (`shop-api.mjs`) và #210 (nhãn Tủ đồ) sửa gần chỗ này, xem trước để khỏi đè. Chờ Trung quyết định gộp.

## Xem nhanh hai màn không cần WebGL

`python3 scripts/tu-do/xem-dam-may/dung.py` dựng `site/xem` với kho đồ và ví Sao giả. Mở `/xem/?o=tu-390x844,shop-390x844`. Thêm `:thu`, `:mua`, `:bo`, `:cuoi`, `:hieuung`, `:giam` sau cỡ màn để chụp sẵn thao tác, `&nv=lan` để đổi nhân vật. Giao diện trước khi sửa: <https://3a272231.pik-game.pages.dev/xem/>. Xóa `site/xem` trước khi mở PR. Trang này chỉ để nhìn, không thay các bài kiểm tra bên dưới.

## Lịch sử mã

Mốc gốc b38bf51 trên claude/wardrobe-205-next. Xem lịch sử bằng `git show b38bf51:docs/ban-giao-205.md`. CH4 thử 39 mã mới trên máy chủ giả, CH5 đã chạy hồi quy ở 3c766c2. Sau đó b1000d1 bỏ túi trong trận và dùng ảnh sảnh. Bản giao diện b44882b mở rộng ảnh, bên phải chỉ có hình, loại và tên món. Thời hạn, giá và xác nhận bên dưới. Hai tiêu đề viết Tủ đồ và Cửa hàng. Chuyển màn chỉ ở tiêu đề, cả hai chiều dùng biểu tượng trần, ví hiện sao và số dư.

## Trung đã chốt

- Mặc ngay và có Hoàn tác. Thử món chưa có chỉ đổi ảnh. Ảnh tĩnh dùng lớp màu và phụ kiện trên tranh sảnh.
- Đối thủ MPX thấy sticker và hiệu ứng. Bỏ phụ kiện đầu và mắt, giữ quyền cũ. Túi chỉ trên ảnh thử, kể cả lúc ra sân cũng không hiện trong trận.
- Mặc định 30 mã. PIK69=1 chỉ ở bộ thử giả, 69 mã gồm 7 mã ẩn. Không dùng tài khoản hay dữ liệu thật, mở bán, sửa kinh tế, ID, giá, quyền, chỉ số, vùng va chạm, gộp hoặc phát hành. Hỏi Trung khi cần quyết định mới.

## Việc tồn từ trước

Sửa giãn họa tiết Gạch bông và Mây trắng ở gót, kiểm lại mặt vợt cũ và góc cầm. Theo dõi tải và bộ nhớ, chưa nghiệm thu thiết bị thật, PWA, APK, mạng di động. Chi tiết duyệt ảnh trong mục Duyệt hình của nghiệm thu. Ảnh thử cục bộ trong evidence, tạo lại bằng lệnh dưới đây.

## Kiểm lại giao diện b44882b

Node 26 và Chrome, chạy PowerShell tại gốc nhánh. Đã đạt 28/28 kiểm thử Node, 50/50 mặc định, 21/21 ở 7 kích thước bản thử và 8/8 nhân vật. Không tính các kiểm tra CH5 cũ là chạy lại ở mốc này. Đường dẫn PLAYWRIGHT dưới đây thuộc bộ chạy của Codex. Máy không có Codex thì trỏ PLAYWRIGHT tới thư mục gói playwright khác. Ngày 23/12 trên nhánh Claude chạy lại 109/109 kiểm thử Node (game, shop, wardrobe, wardrobe-ui, sw, tu-do-sport), chưa chạy lại các kịch bản trình duyệt.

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

Sau khi sửa site chạy `node scripts/tai-nguyen.mjs`. Mỗi đợt cập nhật tài liệu này trên cùng nhánh, ghi commit code, kết quả thực chạy và việc tồn. Đẩy Git bình thường, đối chiếu HEAD với `git ls-remote origin refs/heads/claude/giao-dien-tu-do-cua-hang-j2yoyp`. Nếu thất bại báo Trung. Không ép đẩy.
