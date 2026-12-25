# Cân đối giao diện toàn bộ · tiến độ

**25/12/2026 22:16: TẠM DỪNG theo lời Trung** ("Tạm dừng để cập nhật hết các chức năng đang sửa rồi làm tiếp"). Chưa sửa gì trong `site/`.

- Xong: đọc mã, lập danh sách 169 màn và trạng thái (`man.mjs`), viết công cụ quét (`quet.mjs`, `do.mjs`, `lib.mjs`, `gn-gia.js`) với 48 cỡ từ 280×653 tới 5818×2864 (gồm cỡ tương đương phóng trình duyệt 25% tới 500%), tùy chọn chữ to `--chu=1.3`.
- Mới chạy thử 3 màn, chưa quét, chưa có kết luận lỗi nào.
- Chạy: thư mục làm việc `/home/user/work` có `npm i @sparticuz/chromium playwright-core`, chép các tệp này vào, rồi `node quet.mjs --ra=ra --phan=0/4` (mở 4 phần song song). Đường dẫn đang viết cứng theo máy đám mây.
- PR còn mở có đổi giao diện lúc dừng: #307 (Mũ Basic), #310 (Nhân vật ẩn), #312 (thanh Hứng khởi). #313 đã gộp.

Khi làm tiếp: lấy `main` mới nhất, soát lại danh sách màn cho phần vừa gộp, kiểm thẻ Tủ đồ và Cửa hàng với một nhân vật nam và một nhân vật nữ, quét, sửa, quét lại, mở PR (appVer = số PR), nhập main rồi mới gộp.
