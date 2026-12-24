# Theo dõi FIX-197

Việc giao: [#202](https://github.com/ThuKiem/pik-game/issues/202). Người làm: Claude Code. Gốc: main 49af7f5 (v.203), 23/12/2026.

Trạng thái: Chưa làm, Đang làm, Chờ kiểm (đã sửa trên nhánh, chưa gộp), Đạt, Bị chặn, Chờ quyết định. Mã nào chỉ mới lập kế hoạch thì chưa ghi Đạt.

| Mã | Mức | Việc | Trạng thái | Phụ thuộc | Bằng chứng | Giới hạn, cần gì | Quay lui |
|---|---|---|---|---|---|---|---|
| T1 | P0 | LF cho tệp văn bản, Windows và Linux cho cùng manifest | Chờ kiểm |  | `src/ban-dung.test.mjs`; clone `core.autocrlf=true`: trước 310/315 (hỏng 5 ca), sau đạt hết, manifest không lệch; CI Windows thật | `app/` ngoài phạm vi | Trả `.gitattributes` cũ |
| M1 | P0 | Bỏ chỉ dẫn ghép mã cũ, chặn công cụ cũ ghi vào `site/` | Chờ kiểm |  | `src/ban-dung.test.mjs` thử 6 công cụ × 4 đường dẫn, mã băm `site/index.html` không đổi |  | Bỏ dòng `khoa_ban_cu` trong từng script |
| T2 | P0 | Giao dịch, quyền sở hữu, tiến độ, nâng cấp bản | Chờ kiểm | T1 | `src/tai-khoan.test.mjs`, `supabase/test/xoa-tai-khoan.test.mjs`, ca mới ở `shop-api` và `vi-sao-client`; [đợt 02](dot-02-du-lieu.md) | Chỉ dùng dữ liệu thử, chưa thử với tài khoản thật | Revert PR, không đổi cơ sở dữ liệu |
| M3 | P1 | Phân loại catch rỗng, ghi lỗi có giới hạn và làm sạch | Chờ kiểm | T1 | `site/nhat-ky.js`, `src/nhat-ky.test.mjs`; bảng phân loại ở [đợt 02](dot-02-du-lieu.md) | Lỗi nằm trên máy người chơi, muốn xem phải nhờ họ chép | Revert PR |
| M5 | P1 | Bảng nguồn và quyền tài sản | Chờ quyết định |  | `docs/tai-san.json`, `scripts/kiem-tai-san.mjs`; [đợt 03](dot-03-quyen-108.md) | 9 trên 11 nhóm thiếu bằng chứng từ Trung; kho đang công khai | Revert PR |
| M6 | P1 | So #108, #112 và main theo tệp | Chờ quyết định |  | [Đợt 03](dot-03-quyen-108.md): không còn phần nào của #108 cần lấy | Trung quyết định đóng #108 | Không cần |
| M4 | P1 | Bộ QA 84 lượt màn, CI lưu ảnh khi sai | Chờ kiểm | T1 | `scripts/qa/chup.mjs`, `kiem-giao-dien.yml`; [đợt 04](dot-04-qa.md) | Chưa kiểm vùng khuyết màn hình, điện thoại thật | Revert PR |
| G1 | P1 | World Tour ngang thấp hiện đủ 4 thành phố, chọn đủ 8 chặng | Chờ kiểm |  | [Đợt 05](dot-05-world-tour-tran.md) | Chưa thử điện thoại thật | Revert PR |
| G2 | P1 | World Tour 320×640 không chồng logo, điểm, tab | Chờ kiểm |  | [Đợt 05](dot-05-world-tour-tran.md) | Chưa thử điện thoại thật | Revert PR |
| G3 | P1 | Ghim hàng nút hộp thoại ở màn ngang thấp | Chờ kiểm |  | [Đợt 06](dot-06-hop-thoai-chu.md) | Chưa thử điện thoại thật | Revert PR |
| G4 | P1 | Cài đặt và Thử thách: nút, phiên bản đọc và bấm được ngay | Chờ kiểm |  | [Đợt 06](dot-06-hop-thoai-chu.md) | Chưa thử điện thoại thật | Revert PR |
| G5 | P1 | Tủ đồ: tên dài hai dòng, nhãn ô trống | Chờ kiểm |  | [Đợt 06](dot-06-hop-thoai-chu.md) | Chưa thử điện thoại thật | Revert PR |
| G6 | P2 | Bố cục 768×1024 | Chờ kiểm |  | [Đợt 07](dot-07-sanh-phong-phim.md) | Chưa thử máy thật | Revert PR |
| G7 | P1 | Nhãn giao, tên, cú đánh từ 11 px | Chờ kiểm |  | [Đợt 06](dot-06-hop-thoai-chu.md) | Chưa thử điện thoại thật | Revert PR |
| G8 | P1 | Mô tả thiết lập từ 11 px | Chờ kiểm |  | [Đợt 06](dot-06-hop-thoai-chu.md) | Chưa thử điện thoại thật | Revert PR |
| G9 | P2 | Sảnh dọc hiện tên và mũi tên rõ | Chờ kiểm |  | [Đợt 07](dot-07-sanh-phong-phim.md) | Chưa thử máy thật | Revert PR |
| G10 | P2 | Phòng: hướng dẫn tạo, gửi, nhập mã | Chờ kiểm |  | [Đợt 07](dot-07-sanh-phong-phim.md) | Chưa thử máy thật | Revert PR |
| G11 | P2 | Màu trình duyệt khớp nền | Chờ quyết định |  | [Đợt 07](dot-07-sanh-phong-phim.md) | Chờ chọn nền xanh hay giữ |  |
| G12 | P2 | Phím tắt khi dùng bàn phím, nút khi chạm | Chờ kiểm |  | [Đợt 07](dot-07-sanh-phong-phim.md) | Chưa thử máy thật | Revert PR |
| G13 | P1 | Báo điểm không che người và bóng | Chờ kiểm |  | [Đợt 05](dot-05-world-tour-tran.md); 24/12 Trung cho dời từ khán đài trái về giữa sân, dưới bảng điểm | Chưa thử điện thoại thật | Revert PR |
| G14 | P1 | Nền cho lời dặn Học chơi | Chờ kiểm |  | [Đợt 05](dot-05-world-tour-tran.md); 24/12 Trung cho bỏ nền, chỉ hiện chữ có viền tối | Chưa thử điện thoại thật | Revert PR |
| U1 | P2 | Góc nhìn ngang gần hơn, sau công tắc | Chờ kiểm |  | [Đợt 07](dot-07-sanh-phong-phim.md) | Chưa thử máy thật | Revert PR |
| U2 | P2 | Lời dẫn, tên gọi, metadata, bảng mã tên | Chờ kiểm |  | [Đợt 07](dot-07-sanh-phong-phim.md) | Chờ chốt Gợi ý lần sau | Revert PR |
| H1 | P1 | Đếm và giảm số lần vẽ sảnh tĩnh | Chờ kiểm |  | [Đợt 08](dot-08-do-hoa.md) | Chưa đo điện thoại thật | Revert PR |
| H2 | P1 | Trần độ phân giải, đo trước khi đổi | Bị chặn |  | [Đợt 08](dot-08-do-hoa.md) | Chế độ đo đã có, cần số đo điện thoại thật để đổi mặc định | Revert PR |
| H3 | P1 | Tải sân từng phần sau công tắc | Chờ quyết định |  | [Đợt 10](dot-10-tai-san.md) | Bản thử tắt sẵn; chờ Trung chốt cam kết offline | Revert PR |
| H4 | P1 | Danh sách loại khỏi gói phân phối | Chờ kiểm | T1 | [Đợt 09](dot-09-dong-goi.md) | Chưa cài APK lên máy thật | Revert PR |
| H5 | P2 | Đo dung lượng truyền và thời gian vào chơi | Chờ kiểm |  | [Đợt 09](dot-09-dong-goi.md) | Số đo máy ảo | Revert PR |
| H6 | P2 | Thử nén một sân, so chất lượng | Chờ quyết định |  | [Đợt 09](dot-09-dong-goi.md) | Trung chọn có đổi sang AVIF không | Revert PR |
| H7 | P1 | Đo lại sau 15 phút: nóng, pin, bộ nhớ | Bị chặn |  | [Đợt 08](dot-08-do-hoa.md) | Kịch bản và chế độ đo đã có, cần điện thoại thật | Revert PR |
| M2 | P2 | Tách mô-đun tại màn đang sửa | Chờ kiểm |  | [Đợt 09](dot-09-dong-goi.md) | Mới tách một mô-đun | Revert PR |
| B1 | P1 | 960 + 40 trận mô phỏng | Chờ kiểm | #221 chỉnh Su | [Đợt 13](dot-13-mo-phong.md) | 1.000 trận xong hết; chạy lại vòng nhân vật sau #221 | Revert PR |
| B2 | P1 | 6 bài Dink × 4 mức, huy chương, nâng cấp | Chờ kiểm |  | [Đợt 11](dot-11-dink-kinh-te.md) | Bài 5 khó lệch, chờ duyệt chỉnh | Revert PR |
| B3 | P2 | Giá, trần Sao, lịch nội dung | Chờ quyết định |  | [Đợt 11](dot-11-dink-kinh-te.md) | Thưởng và giá lệch thang, chờ Trung chọn | Revert PR |
| O1 | P1 | 1v1 xếp hạng trên môi trường thử | Chờ kiểm |  | [Đợt 12](dot-12-online.md) | Đạt trên máy thử, chưa có máy chủ thật và điện thoại | Revert PR |
| O2 | P1 | Đôi 4 máy, đội, nhiệm vụ, Pickle Pass | Chờ kiểm | #203 thay nhiệm vụ `d_drill_2` | [Đợt 12](dot-12-online.md) | Đã có tệp tạm bỏ hai nhiệm vụ xếp hạng, máy chủ thật chưa có hệ thống nhiệm vụ nên chưa cần chạy (xem 23/12) | Revert PR |
| D1 | P1 | APK thử: cài mới, nâng cấp | Chờ kiểm |  | [Đợt 14](dot-14-ung-dung.md) | Đạt trên máy ảo Android 14, còn hai máy thật | Revert PR |
| D2 | P1 | Mã ứng dụng, tài khoản, khóa ký | Chờ quyết định |  | [Đợt 14](dot-14-ung-dung.md) | Mã bản đã tự tăng; chờ Trung chốt mã ứng dụng, tài khoản, khóa ký | Revert PR |
| D3 | P1 | iOS thấp nhất: importmap, WebGL | Chờ kiểm |  | [Đợt 14](dot-14-ung-dung.md) | Có lời nhắn máy cũ; iOS tối thiểu 16.4, cần iPhone thật | Revert PR |
| D4 | P1 | Đăng nhập trong app iOS | Chờ kiểm |  | [Đợt 14](dot-14-ung-dung.md) | Ứng dụng chỉ dùng email; chưa thử tài khoản thật trên iPhone | Revert PR |
| D5 | P1 | Dung lượng gói APK | Chờ kiểm |  | [Đợt 09](dot-09-dong-goi.md) | Chưa cài APK lên máy thật | Revert PR |
| D6 | P1 | Đồng bộ khách, tài khoản, app | Chờ kiểm |  | [Đợt 14](dot-14-ung-dung.md) | Tách lịch sử khách và tài khoản, World Tour theo tài khoản; cần máy thật | Revert PR |
| D7 | P1 | Link phòng và đăng nhập giữa web, app | Chờ kiểm |  | [Đợt 14](dot-14-ung-dung.md) | Link mở web, chưa tự mở ứng dụng; cần máy thật | Revert PR |
| D8 | P1 | Quyền riêng tư, xóa tài khoản, hồ sơ cửa hàng | Chờ kiểm |  | [Đợt 14](dot-14-ung-dung.md) | Trang đã có trong game; nên nhờ người có chuyên môn xem trước khi lên cửa hàng | Revert PR |
| §9.3–9.4 | P1 | Báo cáo đủ điều kiện thử, biểu mẫu thử người thật | Chờ kiểm |  | [Đợt 15](dot-15-bao-cao-tong.md), [biểu mẫu](../thu-nguoi-that/README.md) | Chưa có người thử, biểu mẫu để trống | Revert PR |
