# Cửa hàng thử PIK!

Mở game với đuôi `#shop` rồi bấm số Sao → Cửa hàng. Bản mặc định giữ Tủ đồ cũ. Không có lệnh ghi vào ví hay sửa trang bị. Giá dùng để xem trước.

## Danh mục cho máy chủ

`site/shop-catalog.mjs` xuất `catalog` gồm 30 món. Lấy mã và giá bằng lệnh sau tại gốc kho mã.

```sh
node --input-type=module -e "import {catalog} from './site/shop-catalog.mjs';console.log(JSON.stringify(catalog,null,2))"
```

- Giữ nguyên `id` khi đổi tên hay thay ảnh. Mỗi dòng có `name`, nhóm `group`, số tab `tab`, các giá Sao `week`, `month`, `buy`.
- Đề xuất giao diện đọc giờ máy chủ, danh mục đang bán, danh sách ưu đãi và tiến độ theo mã món gồm `permanent`, `expiresAt` (mili giây hoặc null), `rentPaid` (Sao thực trả). Khi tích hợp, máy chủ tự xác định giá và cập nhật ví, mẫu cục bộ chỉ dùng để đối chiếu.
- Quy ước tạm cho bản thử là 5 món đổi lúc 0 giờ Việt Nam, giảm 20% thay cho ưu đãi gia hạn 10%. Mua đứt giảm giá trước khi khấu trừ tiền thuê. Chặn gói vượt 60 ngày để tránh trả thừa. Đủ tiền chuyển vĩnh viễn ngay.
- Ảnh Gemini nằm ở `site/shop/`. Thứ tự ô theo các nhóm 6, 12, 12 trong danh mục. Thử màu trang phục và giày trên nhân vật hiện tại. Chưa gắn họa tiết, hiệu ứng hoặc hoạt ảnh mới vào trận.

Kiểm tra bằng `node --test src/game.test.cjs src/shop.test.mjs`.

Backend máy chủ (thuê, gia hạn, mua đứt, tủ đồ, quà) và API cho giao diện: xem [cua-hang-may-chu.md](cua-hang-may-chu.md).
