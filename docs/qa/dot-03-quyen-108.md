# Đợt 03 · M5, M6

## M5: nguồn và quyền tài sản

Bảng đầy đủ: [`docs/tai-san.json`](../tai-san.json), 351 tệp chia 11 nhóm. Hiện 2 nhóm đủ bằng chứng, 9 nhóm chưa.

- CI báo lỗi khi có ảnh, mô hình, âm thanh hay phông mới chưa ghi nguồn.
- `node scripts/kiem-tai-san.mjs --phat-hanh` dừng khi còn nhóm chưa rõ. Chạy lệnh này trước khi đưa game lên cửa hàng. Web đang chạy không bị chặn.

| Nhóm | Vấn đề | Trung cần làm |
|---|---|---|
| `ian.vrm` | Quyền ghi trong tệp: chỉ phi lợi nhuận cá nhân, cấm sửa, cấm phân phối lại. Tác giả ghi là "PIK!", nên nhiều khả năng là lựa chọn mặc định lúc xuất | Mở tệp gốc trong VRoid Studio, đổi quyền, xuất lại |
| 7 nhân vật Tripo và `ian.glb` | Theo [trang hỗ trợ của Tripo](https://www.tripo3d.ai/help/privacy-policy/how-to-use-tripo-models-commercially), chỉ gói trả phí được dùng thương mại; gói miễn phí thì Tripo giữ quyền. Các trang khác của Tripo ghi gói miễn phí không giống nhau | Gửi bằng chứng gói trả phí vào ngày tạo |
| `clips.json` | Cài đặt ghi dữ liệu tennis là CC BY-SA 3.0. Giấy phép này đòi chia sẻ bản sửa đổi theo cùng giấy phép. Tôi tìm nhưng chưa thấy trang gốc của bộ dữ liệu | Tìm địa chỉ tải gốc, hỏi người am hiểu luật, hoặc thay chuyển động |
| Tranh, ảnh Gemini | Chưa có xác nhận ảnh nào do tài khoản nào tạo, có dùng ảnh mẫu của người khác không. Sân "Ciputra" dùng tên khu đô thị có thật | Xác nhận; chọn giữ hay đổi tên |
| `crowd-clap.mp3` | [Pixabay](https://pixabay.com/en/service/license/) cho dùng thương mại, nhưng kho chưa ghi trang tải | Gửi địa chỉ trang tải |
| `icons/` | Chưa ghi cách làm | Xác nhận |

**Kho công khai:** ai cũng tải được mã và toàn bộ mô hình, và kho chưa có tệp giấy phép. Đề nghị chuyển kho sang riêng tư. Trước khi chuyển cần xem lại Cloudflare Pages và số phút CI của gói GitHub. Trung quyết định.

Phần này không phải tư vấn pháp lý.

## M6: #108, #112 và main

So 82 tệp của #108 (`2da3dfc`) với #112 (`3d27548`) và main.

| Kết quả | Số tệp | Tệp |
|---|---|---|
| Giống hệt cả #112 lẫn main | 78 | toàn bộ `app/` trừ `package.json`, cùng `site/_worker.js` và `site/may-app.js` |
| Giống #112, main đã sửa tiếp | 1 | `site/cai-game.js` |
| Khác cả hai | 3 | `site/index.html`, `app/package.json`, `docs/capacitor.md` |

Đã dò phần #108 thêm vào `site/index.html`: trừ dòng số phiên bản, mọi dòng đều còn trong #112 và main. Hai tệp kia được #112 viết lại (mô tả ứng dụng, kết quả kiểm), không mang mã chạy riêng.

**Đề xuất:** đóng #108, không còn phần nào cần lấy. Chưa đóng, chờ Trung.

**Quay lui:** revert PR. Không đổi mã game hay tài sản.
