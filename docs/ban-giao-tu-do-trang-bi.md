# Tủ đồ, phụ kiện và Cửa hàng

Nhánh codex/tu-do-trang-bi từ main 9b62987. Trung yêu cầu đẩy tiến độ và ghi chú lên GitHub để AI khác tiếp quản. Chưa gộp hay phát hành. Không cập nhật appVer cho đến khi có số PR.

## Claude tiếp quản từ đây

Mốc mã nguồn [77d1b42](https://github.com/ThuKiem/pik-game/commit/77d1b4271e071641b990201a5261a65b7ff1a6ee) đã đổi tên Vợt Ngân hà. Người dùng yêu cầu dừng trước khi sửa hai việc dưới đây. **Cả hai việc vẫn chưa triển khai.** Tiếp tục trên nhánh **codex/tu-do-trang-bi**, đọc AGENTS.md và xem [bản thử của nhánh](https://codex-tu-do-trang-bi.pik-game.pages.dev/).

### Yêu cầu còn lại trong Cửa hàng

1. Xếp các tab từ trái sang phải theo thứ tự **Thời trang → Trang bị → Hiệu ứng → Giảm giá**.
2. Thời trang chỉ chứa quần áo. Chuyển cả 6 vợt và 4 đôi giày của danh mục hiện tại sang Trang bị cùng các món vốn có. Tính lại chỉ số cho phù hợp. Giữ giá, quyền thuê, mua đứt, quyền sở hữu và điều kiện mở khóa. Duy trì tìm kiếm toàn cửa hàng và khuyến mãi theo ngày.

### Các điểm cần chú ý khi sửa

- Trong site/shop/index.html, tách thứ tự hiển thị của nav khỏi mã tab lưu trong phiên và dữ liệu máy chủ. Dùng chung cách xác định tab cho getCatalog và host.focusItem. Kiểm tra đường vào từ host.gearTab và host.ballTab để ô Bóng vẫn mở đúng bộ lọc Vệt bóng. Giữ riêng danh mục thử 69 món.
- Mười món chuyển tab vẫn dùng báo giá và giao dịch thuê/mua của danh mục. Cờ gear dùng cho luồng mua bằng Sao riêng. Gán cờ này cho mười món sẽ làm mất tùy chọn thuê. Giữ mã và thứ tự gốc trong site/shop-catalog.mjs vì site/shop-art.mjs dùng thứ tự để cắt ảnh. Kiểm tra site/shop/shop.css để ảnh vợt và giày không bị cắt lệch hoặc làm nhảy hàng khi đổi lựa chọn.
- Trong site/chi-so-do.mjs, slotBonus hiện mặc định cộng 1% Lực cho vợt và 1% Tốc độ cho giày. Đề xuất ban đầu chưa chốt là giữ tổng 1 điểm phần trăm mỗi món mới chuyển, có thể chia 0,5 + 0,5 theo đặc tính. Dùng cùng bảng theo mã món trong Cửa hàng, site/wardrobe-ui.mjs và site/index.html. Ghi lại bảng đã chọn và kết quả mô phỏng.
- Kiểm tra partsOf trong site/index.html vì hiện hàm này cộng cả trang bị và ngoại hình. Thử lắp Vợt carbon cùng Vợt Lá dừa, Giày bám sân cùng Giày Trắng tinh. Mỗi ô chỉ tính một lần. Có thể ưu tiên món ngoại hình còn quyền sử dụng và trở lại món bên dưới khi tháo hoặc hết hạn.
- Giữ trần 2% từng chỉ số và 5% tổng. Chỉ áp dụng khi đấu máy thông thường. Quần áo, Bộ Basic và sáu món miễn phí liệt kê bên dưới đều không cộng chỉ số.

### Kiểm tra trước khi bàn giao tiếp

- Chạy `node --test src/game.test.cjs` trước và sau khi sửa. Sau thay đổi trong site chạy `node scripts/tai-nguyen.mjs` rồi `node --test src/chi-so-do.test.mjs src/shop.test.mjs src/wardrobe*.test.mjs src/tu-do-sport.test.mjs src/sw.test.mjs`.
- Cập nhật scripts/tu-do/kiem-giao-dien.mjs vì bài cũ lọc Giày trong Thời trang. Kiểm tra đúng thứ tự bốn tab, sáu bộ quần áo, đủ mười món chuyển tab với kho giả trống, lọc Vợt và Giày, thuê và mua, khuyến mãi, mở lại từ Tủ đồ. Kiểm tra cả trên điện thoại và máy tính.
- Dùng PLAYWRIGHT và CHROME theo scripts/tu-do/gia-lap.mjs. Chạy `node scripts/tu-do/kiem-giao-dien.mjs ../test`, `node scripts/tu-do/kiem-o-trang-bi.mjs`, `node scripts/tu-do/kiem-o-bong.mjs` và `node scripts/tu-do/kiem-chi-so-tran.mjs`. Bổ sung ca trùng ô, hết hạn và đấu công bằng. Các kết quả ở phần dưới chỉ áp dụng cho công việc trước đây.
- Chỉ dùng dữ liệu giả. Cập nhật tài liệu này và đẩy tiến độ lên nhánh GitHub sau mỗi mốc. Gửi Trung link bản thử, kết quả và phần chưa kiểm. Chờ Trung quyết định gộp vào main.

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
