# Cửa hàng thử PIK!

Cửa hàng dùng báo giá và quyền từ máy chủ. Tủ đồ áp dụng ngay và cho Hoàn tác. Hồ sơ chỉ lưu lựa chọn theo tài khoản, nhân vật và ba bộ phối. Khi vào trận, game kiểm lại kho. Hết hạn giữa trận thì trả về mặc định từ trận sau.

## Nhánh thử #205

Máy chủ giả trong `scripts/tu-do/gia-lap.mjs` phục vụ trên loopback và chặn yêu cầu bên ngoài trong các trang thử. Biến môi trường `PIK69=1` chỉ đổi danh mục của bộ thử. 39 ID mới bị khóa giao dịch. Bốn món đầu và mắt cũ cùng ba món mới bị ẩn theo yêu cầu Trung. Danh sách nhìn thấy có 26 hoặc 62 món. Ưu đãi vẫn lấy từ 30 ID, nên ngày có món ẩn sẽ thấy ít hơn năm thẻ. Không bù bằng món khác.

Cửa hàng và Tủ đồ dùng chung ảnh sảnh trong `portrait-205.mjs`. Mỗi màn có nút chuyển duy nhất ở thanh tiêu đề. Cạnh tiêu đề có số Sao và nút chuyển màn: màn dọc chỉ hiện biểu tượng, màn ngang hiện cả biểu tượng và tên. Cả hai dùng kiểu nút của sảnh (`nut-sanh.css`). Khung nhân vật Cửa hàng rộng hết ngang, không có chữ bên cạnh. Thời hạn và giá nằm dưới ảnh. Giữ ảnh cố định khi cuộn lưới. Thử món chưa có ngay trên ảnh, không lưu quyền. Món được phép dùng trong Tủ đồ vẫn mặc ngay và có Hoàn tác. Túi chỉ có trên ảnh thử, không hiện khi ra sân hoặc trong trận. Băng trán có chỉ số ở luồng cũ giữ nguyên quyền, giá và tầm với, hình trong trận đã ẩn. Trong phòng hai máy MPX, máy của đối thủ nhận mã vệt, chạm, bóng, ăn mừng và sticker. Gói hình ảnh không cấp quyền hoặc sửa kho.

Xem [nghiệm thu](nghiem-thu-205.md) và [bảng 69 mã](205.csv).

## Danh mục cho máy chủ

`site/shop-catalog.mjs` xuất `catalog` gồm 30 món. Lấy mã và giá bằng lệnh sau tại gốc kho mã.

```sh
node --input-type=module -e "import {catalog} from './site/shop-catalog.mjs';console.log(JSON.stringify(catalog,null,2))"
```

- Giữ nguyên `id` khi đổi tên hay thay ảnh. Mỗi dòng có `name`, nhóm `group`, số tab `tab`, các giá Sao `week`, `month`, `buy`.
- Đề xuất giao diện đọc giờ máy chủ, danh mục đang bán, danh sách ưu đãi và tiến độ theo mã món gồm `permanent`, `expiresAt` (mili giây hoặc null), `rentPaid` (Sao thực trả). Khi tích hợp, máy chủ tự xác định giá và cập nhật ví, mẫu cục bộ chỉ dùng để đối chiếu.
- Quy ước tạm cho bản thử là 5 món đổi lúc 0 giờ Việt Nam, giảm 20% thay cho ưu đãi gia hạn 10%. Mua đứt giảm giá trước khi khấu trừ tiền thuê. Chặn gói vượt 60 ngày để tránh trả thừa. Đủ tiền chuyển vĩnh viễn ngay.
- Tranh ở `site/shop/`. Bản thử dùng sáu bảng WebP, mỗi ô 256 px. Giữ đủ vị trí kể cả món ẩn để các ô sau không lệch.

Kiểm tra bằng `node --test src/game.test.cjs src/shop.test.mjs`.

Backend máy chủ (thuê, gia hạn, mua đứt, tủ đồ, quà) và API cho giao diện: xem [cua-hang-may-chu.md](cua-hang-may-chu.md).
