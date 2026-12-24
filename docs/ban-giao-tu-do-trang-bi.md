# Tủ đồ, phụ kiện và Cửa hàng

Nhánh codex/tu-do-trang-bi từ main 9b62987. Trung yêu cầu đẩy tiến độ và ghi chú lên GitHub để AI khác tiếp quản. Chưa gộp hay phát hành. Không cập nhật appVer cho đến khi có số PR.

## Đã làm
- Dùng chung hai cột bốn ô cho Ngoại hình, Vật phẩm và Lối chơi. Thứ tự theo ảnh của Trung. Ô Phụ kiện 3 đã đổi thành Kính, chỉ hiện biểu tượng, không vẽ lên mặt. Hai ô phụ kiện đổi thành Băng tay và Vớ. Bấm ô để lọc, chọn món thay thế hoặc nhấn lại để tháo.
- Bộ Basic (băng tay, vớ, kính), Giày trắng lắp riêng và Bóng sao có sẵn. Chuyển dữ liệu cũ theo nhóm khi nạp, nếu trùng nhóm giữ món đầu, giữ quyền sở hữu các món còn lại. Vớ thay đai chân ở cả hai chân. Tự đổi mã dai-chan trong dữ liệu cũ. Giữ mã mua bang-tran cho Băng cẳng tay để giữ quyền đã có, bỏ hình trên đầu.
- Chỉ hiện đồ có sẵn, sở hữu vĩnh viễn hoặc đang thuê còn hạn. Thử đồ và gia hạn ở Cửa hàng. Mục Trang bị gọi STAR.spend cũ, giữ nguyên giá và điều kiện Vợt vàng. Bốn bộ Sóng, Sao, Sét và Lửa có cùng chỉ số với nhau, mỗi bộ ba món mua lẻ 15 Sao/món. Mua đủ sẽ có nút mặc bộ. Có thể phối lẻ, không thưởng thêm khi đủ bộ.
- site/chi-so-do.mjs dùng chung cho Cửa hàng, Tủ đồ và trận gặp máy. Mỗi món 1–2 điểm phần trăm. Chặn 2% mỗi chỉ số, nếu vượt tổng 5% thì giảm theo tỷ lệ và làm tròn xuống đến 0,01%. Áo, bộ đồ, biểu cảm không cộng. Giày và vợt được tính là trang bị. Quyền đồ ngoại hình kiểm tra lại khi vào trận qua matchAll. Chế độ đấu người, luyện tập, xem máy, đấu công bằng không cộng chỉ số vật phẩm.

## Kiểm tra
- Chạy node scripts/tai-nguyen.mjs sau khi sửa site. Dùng biến PLAYWRIGHT và CHROME theo scripts/tu-do/gia-lap.mjs. Chỉ dùng dữ liệu giả.
- node scripts/tu-do/kiem-o-trang-bi.mjs kiểm ba tab trên bảy cỡ, mua bằng Sao với ví giả, thay đúng ô. Đã đạt.
- node scripts/tu-do/kiem-chi-so-tran.mjs kiểm tám nhân vật, vớ hai chân, bật tắt chỉ số và tháo đồ. Đã đạt.
- node scripts/tu-do/kiem-giao-dien.mjs <thư mục ảnh> đạt 88/88. Sau đó tinh chỉnh lưới Trang bị trên PC và chạy lại kiem-o-trang-bi.mjs, đạt.
- node --test src/chi-so-do.test.mjs src/game.test.cjs src/wardrobe*.test.mjs src/tu-do-sport.test.mjs kiểm 3.125 tổ hợp và hồi quy.
- Đã đạt 69 kiểm thử Node và 80 kiểm thử ngoại tuyến. Đã kiểm tra hai cờ đấu mạng, kho giả có quyền vợt và giày và thiếu quyền vệt bóng. node scripts/tu-do/can-bang-trang-bi.mjs 4 chạy bốn cặp cùng hạt giống, thắng 3/4 khi tắt và 2/4 khi bật. Mẫu nhỏ, chưa thể kết luận cân bằng theo tỷ lệ thắng. Nên chạy thêm mẫu lớn trước khi phát hành. Chưa kiểm tài khoản thật hay đấu người trực tiếp.

## Trước khi phát hành
Cần áp dụng supabase/migrations/20261224080000_bo_phu_kien.sql và supabase/migrations/20261224110000_bo_song.sql cho bảng giá 12 món khi được phép triển khai. Chưa chạy trên máy chủ. Không dùng tài khoản thật trong kiểm thử.

## Hình phụ kiện mới
Đã thay 12 SVG bằng PNG nền trong suốt tạo bằng ImageGen cho bộ Sóng, Sao, Sét và Lửa. Dùng chung ảnh trong Cửa hàng, Tủ đồ và ô trang bị. Không đổi chỉ số, giá, quyền mua hay mô hình 3D. Đã sinh lại danh sách ngoại tuyến, đạt 31 kiểm thử Node và kịch bản kiem-o-trang-bi trên 7 cỡ. Đã xem ảnh chụp PC và điện thoại.
nKhung ảnh khi chọn phụ kiện theo bộ chỉ giữ nhân vật. Các món nằm trong lưới. Đã kiểm tra điện thoại và PC. Bản thử https://codex-tu-do-trang-bi.pik-game.pages.dev/
Cân đều khung ảnh Trang bị bằng CSS. Đã đo chiều cao ảnh, vị trí tên và giá cùng hàng ở 320, 390, 430, 768 và 1366 px trong kiem-o-trang-bi.mjs.

## Phân nhóm mới nhất
- Ô Bóng dùng một trong Bóng phát sáng, Bóng sao miễn phí và các vệt bóng đã mua hoặc thuê còn hạn. Bóng sao không bán. Lựa chọn vệt thuê/mua tiếp tục lưu theo nhân vật, không bị thay khi đổi bộ Ngoại hình. Hiệu ứng chạm bóng vẫn độc lập trong Ngoại hình.
- Băng tay và băng cẳng tay dùng chung một ô. Vớ, Giày, Kính riêng. Phối bộ không đổi Bóng. Chỉ số và trần không đổi.
- 69 kiểm thử Node, 28 kiểm thử chức năng, kịch bản kiem-o-bong.mjs, kiem-o-trang-bi.mjs và kiem-chi-so-tran.mjs đạt với dữ liệu giả. Chưa triển khai bảng giá hoặc gộp main.

## Basic và Sóng
Đã tạo 4 ảnh Basic bằng ImageGen. Món Sóng miễn phí đang lắp trong dữ liệu cũ sẽ đổi sang đúng món Basic khi mở game, trừ món đã mua. Giày trắng không cộng chỉ số. Đã thử mua từng món Sóng trên ví giả và kiểm lại dữ liệu cũ. Không chạy SQL trên máy chủ.

## Đồ có sẵn
Băng tay trắng, Vớ trắng, Kính, Giày trắng, Vợt gỗ và Bóng sao đều không cộng chỉ số. Giữ nguyên mã cũ. Đã so sánh chỉ số trong trận trên tám nhân vật và kiểm tra tên, trạng thái, số món đang dùng.

## Trang phục mặc định và giày sân pickleball
Tab Ngoại hình luôn có Bộ Basic dùng ảnh gốc của nhân vật. Chọn bộ này bỏ trang phục và màu áo quần đã phối, giữ giày, vợt, phụ kiện và hiệu ứng. Không ghi mã bo-basic vào kho máy chủ. Giày trắng đã thay biểu tượng bằng hình giày sân pickleball tạo bằng ImageGen, giữ mã giay-basic và không cộng chỉ số. Đã kiểm 69 bài Node, 30 bài chức năng và kịch bản 7 cỡ màn hình.
Đổi tên hiển thị thành Vợt Ngân hà qua itemName, giữ mã vot-dai-ngan-ha, giá và dữ liệu máy chủ. Đã kiểm tìm không dấu, thẻ và chi tiết trong Cửa hàng.
