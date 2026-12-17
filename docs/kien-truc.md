# Nguyên tắc kiến trúc PIK! (Trung và Codex, 17/12/2026)

Sau khi phát hành, PIK! sẽ thiết kế lại giao diện và hình ảnh trên quy mô lớn. Các nguyên tắc dưới đây giúp đợt đó thay được giao diện, mô hình và hình ảnh mà không phải viết lại gameplay và không làm mất dữ liệu người chơi.

## Phạm vi áp dụng

- Áp dụng cho **phần đang phát triển** và **phần bắt buộc phải sửa**.
- **Không** refactor hàng loạt mã hiện có để cho khớp nguyên tắc.
- **Không** thiết kế lại giao diện trong giai đoạn này.
- Khi sửa một chỗ mã cũ, chỉ áp dụng nguyên tắc trong phạm vi chỗ đang sửa. Ghi phần mã cũ còn lệch vào mô tả PR nếu thấy cần.

## Nguyên tắc

1. **Tách logic gameplay khỏi hiển thị.** Luật, vật lý, điểm số, trạng thái trận và quyết định của máy nằm ở module không đụng DOM hay three.js, và trả về dữ liệu. Lớp hiển thị chỉ đọc dữ liệu đó để vẽ. Ví dụ: `overLabels()` trong `site/doi/court.mjs` trả tên và nhân vật; `svxDuoOver()` trong `site/index.html` chỉ gán vào DOM.
2. **Dùng CSS variables cho mọi thứ về hình thức:** màu, phông, cỡ chữ, kích thước, khoảng cách, bo góc, bóng và hiệu ứng. Không viết thẳng giá trị mới trong CSS hoặc trong `style=` của mã mới.
3. **Hạn chế viết cứng đường dẫn hình ảnh trong gameplay.** Mã gameplay chỉ biết ID; đường dẫn mô hình, texture, icon, avatar được tra qua một bảng cấu hình tài sản.
4. **Dùng ID ổn định** cho nhân vật, vật phẩm, sân đấu và chế độ (ví dụ `moon`, `truu`). ID không đổi khi đổi tên hiển thị, đổi tệp hay đổi mô hình.
5. **Không dùng tên hiển thị hoặc tên tệp làm khóa dữ liệu.** Dữ liệu người chơi, máy chủ, cơ sở dữ liệu và `localStorage` chỉ lưu ID.
6. **Tách cấu hình hình ảnh 3D khỏi vật lý và thông số gameplay.** Tỉ lệ, vật liệu, ánh sáng, hiệu ứng, góc camera của mô hình nằm riêng với tầm với, tốc độ, hộp va chạm và chỉ số. Thay mô hình không được làm đổi cảm giác chơi.
7. **Thay được mô hình, texture, icon, avatar mà không mất dữ liệu người chơi.** Đổi tài sản chỉ đổi bảng cấu hình; không cần chuyển đổi dữ liệu đã lưu.
8. **APK và PWA dùng chung một nguồn giao diện.** Mã web nằm ở `site/`; ứng dụng Android (`app/`, Capacitor) chép từ đó bằng `npx cap sync`. Không viết giao diện riêng cho ứng dụng; khác biệt của ứng dụng đi qua `window.PIK_APP` (`site/may-app.js`).
9. **Tài sản thay đổi phải có cơ chế cập nhật bộ nhớ đệm phù hợp.**
   - Thư viện đặt trong thư mục có số phiên bản, ví dụ `site/lib/three/0.170.0/`.
   - Tài sản đổi nội dung mà giữ nguyên tên thì phải đổi tên tệp hoặc thêm dấu phiên bản. Nếu không, phải chắc chắn service worker (`site/sw.js`, ưu tiên mạng) và `site/_headers` không giữ bản cũ.
   - Bản APK luôn mang tài sản của chính nó: muốn có tài sản mới thì phải dựng và cài APK mới.

## Kiểm khi duyệt PR

- Mã mới có lẫn gameplay với DOM hay three.js không?
- Có màu, cỡ hoặc đường dẫn tài sản viết cứng mới không?
- Dữ liệu lưu, gửi máy chủ hoặc ghi cơ sở dữ liệu có dùng tên hiển thị hay tên tệp làm khóa không?
- Tài sản đổi nội dung có cách cập nhật bộ nhớ đệm không?
- Thay đổi có chạy được cả trên web (PWA) lẫn trong ứng dụng (`PIK_APP`) không?
