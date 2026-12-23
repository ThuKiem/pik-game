# Đợt 02 · T2, M3

## T2: lỗi tái hiện được và đã sửa

| Lỗi | Trước | Sau |
|---|---|---|
| Chơi tiếp trong lúc game đang lưu lên tài khoản | Phần vừa chơi bị ghi là đã lưu; đóng game sớm thì máy chủ thiếu trận đó | Vẫn ghi là chưa lưu, gửi tiếp |
| Đổi tài khoản khi tiến độ của A đang tải | Kết quả của A áp vào phiên của B | Bỏ kết quả của A |
| Đổi tài khoản hoặc đăng xuất khi A đang lưu | Mốc đồng bộ gán cho B, hoặc báo lỗi mã | Bỏ kết quả, B không bị ảnh hưởng |
| Đổi tài khoản khi A đang mua ở cửa hàng | Phản hồi của A mở khóa nút mua trong lúc B đang mua | Mỗi tài khoản một lượt khóa |
| Mở game ở hai tab, cả hai có Sao chờ gửi | Tab ghi sau đè hàng chờ của tab trước | Gộp theo khóa giao dịch |

Ba lỗi đầu có ca kiểm thử trong `src/tai-khoan.test.mjs`, đã chạy hỏng trên mã cũ trước khi sửa. Hai lỗi sau tìm ra khi đọc mã, ca kiểm thử viết cùng lúc với bản sửa.

Các ca còn lại trong yêu cầu T2:

| Ca | Kiểm ở đâu |
|---|---|
| Bấm mua hai lần, gửi lại sau mất mạng | `shop-api.test.mjs`, `cua-hang.test.mjs` (đã có) |
| Thuê hết hạn, khôi phục sang máy khác | `cua-hang.test.mjs` (đã có) |
| Xóa tài khoản: hết dữ liệu của A, B còn nguyên, phiên cũ không dùng lại được | `xoa-tai-khoan.test.mjs` (mới, đủ mọi migration) |
| Dữ liệu dạng v.196: điểm, bộ đồ, cúp, lịch sử luyện còn đủ sau khi lưu và tải | `tai-khoan.test.mjs` (mới) |

## M3: nhật ký lỗi

`site/nhat-ky.js` ghi mã lỗi, số bản, sáu màn vừa đi qua. Tối đa 30 dòng, mỗi mã 5 dòng một phiên, lỗi lặp chỉ tăng số đếm. Token, email, mã người dùng và phần sau dấu ? của địa chỉ bị xóa trước khi ghi. Không gửi đi đâu, không nằm trong tiến độ tài khoản. Khi có lỗi, Cài đặt hiện nút "Chép nhật ký lỗi".

| Nhóm catch | Xử lý |
|---|---|
| Đọc, ghi dữ liệu máy; lưu và tải tiến độ; ví; phiên đăng nhập; World Tour; lỗi mã và tệp không tải được | Ghi nhật ký |
| 30 chỗ còn rỗng trong `index.html`: rung, âm thanh, giữ màn sáng, đóng kết nối đã đứt, sessionStorage, lịch sử trình duyệt | Giữ rỗng, hỏng cũng không ảnh hưởng trận hay dữ liệu |

Đã thử: bộ nhớ máy bị chặn, nhật ký cũ hỏng, lỗi có dạng lạ. Game không dừng.

## Kết quả

- `node --test "src/*.test.*" "packages/shared/test/*.test.mjs" "supabase/test/*.test.cjs"`: 332/332.
- `npm run test:db` trên Postgres 16 cục bộ: 87 đạt; `tich-hop-tran` không chạy được ở máy này vì thiếu gói Colyseus.
- Mở Cài đặt trên Chrome ở 390×844, 320×640, 568×320.

**Chưa kiểm:** tài khoản và Supabase thật, điện thoại thật.

**Cần biết:** đăng xuất thì tiến độ vẫn nằm trên máy (thiết kế cũ). Nếu người khác đăng nhập tài khoản mới tinh trên máy đó, tài khoản mới nhận phần tiến độ này. Chưa đổi, chờ Trung quyết định.

**Quay lui:** revert PR. Không đổi cơ sở dữ liệu, giá, thưởng hay mã món.
