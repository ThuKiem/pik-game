# PIK! #205 · Nghiệm thu nhánh thử ngày 23/12/2026

## Cập nhật sau nghiệm thu ban đầu

Trung đã bỏ hiển thị túi lúc ra sân. Cả ba túi chỉ dùng trong ảnh thử. Kết quả cũ về lưới túi trong trận dưới đây chỉ để đối chiếu lịch sử. Xem noBag.log cho kiểm tra mới. Hai màn dùng nền sân, biểu tượng và màu từ sảnh. Ảnh thử dùng mặt nạ của tranh gốc cùng lớp phụ kiện. Động tác và hiệu ứng được minh họa bằng hình tĩnh. Không thay hình học cơ thể hoặc kiểu cắt may trong ảnh.

Lượt mới đạt 50/50 trên giao diện danh mục cũ, 21/21 trên bảy cỡ danh mục thử và 41/41 kho giả. Dùng scripts/tu-do/kiem-thu-do.mjs với PIK69=1 để kiểm tra vị trí ảnh, thao tác phối nhiều món và nút tiêu đề ở tám nhân vật. Các kết quả trận dài và hiệu năng bên dưới thuộc lượt trước thiết kế mới.

**Kết luận** · Đã kiểm bằng máy trên nhánh codex/205-ch4, tách từ claude/wardrobe-205-next tại b38bf51. Chưa đủ bằng chứng nghiệm thu phát hành. Không mở bán, không thay đổi kinh tế, không gộp, không đẩy nhánh. Mọi tài khoản và giao dịch trong báo cáo là giả lập.

## Phạm vi

- Giữ 69 ID và giá đối chiếu từ c1b60b6. Chỉ máy chủ thử với PIK69=1 cung cấp 69 dòng. Bản mặc định vẫn dùng 30. Chặn giao dịch 39 ID mới ở giao diện thử và RPC giả. Không đưa SQL mở rộng vào thư mục migration của nhánh này.
- Trung chọn mặc ngay có Hoàn tác, túi chỉ trên ảnh thử, đối thủ thấy sticker và hiệu ứng. Bỏ cả mũ, băng đô, visor và kính. Còn 26 món cũ và 36 món mới hiển thị. Giữ quyền, mã và lựa chọn đã lưu của bảy món ẩn. Băng trán cũ có chỉ số vẫn nằm ở phần lối chơi, chỉ ẩn hình trên người. Giữ tóc và mũ vốn thuộc mẫu nhân vật.
- Tranh gốc ở hai màn. Trong trận dùng vật liệu và lưới trang trí, không số lưng. Không chỉnh mã vật lý, vùng va chạm, chỉ số, ví hoặc giá. Hoạt ảnh, họa tiết và vệt là diễn giải 3D giản lược. Hai bộ sticker mới mỗi bộ có một hình từ bảng tranh.

## Kiểm tra

| Nhóm | Bằng chứng và kết quả |
| --- | --- |
| Hồi quy | src 254/254, server 183/183, shared 60/60, client 13/13. Riêng game.test.cjs trước và sau 12/12. |
| Trận cùng đầu vào | sim.log đạt 32/32 với trần 60.000 khung. Trung kết thúc ở 29.098, bảy nhân vật còn lại đủ 60.000, gồm Su và Lan đánh đôi. So dấu vết từng khung và kết quả. Lượt dài chạy trong quá trình chỉnh hình. Lượt ngắn sau đổi vật liệu bóng đạt 32/32 ở 7.000 khung, chạy thêm Moon và Lan sau chỉnh cuối đạt 8/8. Xem sim2.log và short.log. |
| Giao diện | Bản gốc đã ẩn nhóm đầu đạt 49/49. Bản thử đạt 21/21 trên bảy cỡ sau khi sửa tab bị tràn. Thử đủ 62 thẻ ở sáu tab, 39 giao dịch bị từ chối, 730 mốc trước và sau nửa đêm Việt Nam khớp vòng cũ. Khi ưu đãi rơi vào món ẩn, số thẻ giảm giá nhìn thấy giảm theo. |
| Quyền | Kho và giao dịch 41/41 gồm lỗi mạng, giao dịch lặp, hai máy, phối màu, World Tour và Dink. rights.log kiểm 62 ID trên tám nhân vật bằng quyền giả, sao chép hồ sơ, hết hạn và đổi chủ. Bảy ID ẩn giữ quyền. Chưa kiểm đồng bộ trực tuyến từng ID trên hạ tầng thật. |
| Hiệu ứng | fx.log đạt 80/80. Ảnh ghép theo từng nhân vật dùng các mẫu luân phiên. bag.log kiểm ba túi tự ẩn kể cả khi không trang bị động tác ra sân và tháo năm vật liệu bóng. Ảnh final/tui.png bật riêng lưới để duyệt góc sau. |
| Hai máy | pair5.log và peer.png ghi nhận trang khách nhận vệt, Pock!, ăn mừng, bóng và sticker Tết từ chủ phòng MPX. Sticker hiện trên đầu đối thủ, kho khách không đổi. Cầu nối Playwright chuyển tin giữa hai trang. Chưa xác minh đường truyền thật, đấu hạng Colyseus, đồng bộ khi nối lại, xác thực quyền hiệu ứng bên gửi hoặc tùy chọn ẩn riêng. |
| PostgreSQL | PGlite 0.6.4 trong bộ nhớ, hai migration nền ví và cửa hàng. Chạy hai lần SQL mở rộng từ c1b60b6 trong một giao dịch, so giá, ví, quyền quà, thuê đang dùng và hết hạn, đơn và sổ cái rồi rollback về 30. Đạt. Sổ cái mẫu rỗng. Chưa thử DB Supabase đầy đủ, giao dịch chờ qua nâng cấp hoặc thu hồi sau khi commit. SQL gốc có thể kích hoạt ID mới và đổi vòng ưu đãi nếu áp dụng trực tiếp. Không sử dụng cho vận hành. |

## Duyệt hình

Đã xem bốn bảng ảnh gốc trong bang-chung-205/do của thư mục bàn giao. Ảnh thu nhỏ trong thư mục goc của gói bằng chứng.

- Hân còn bím hai bên nhưng bị cắt ở đoạn tiếp vành. Moon và Lan lộ quai trắng phía sau. Băng đô trên Moon, Minh, Lan chồng lên đồ có sẵn. Đã bỏ đường dựng mũ, visor, kính và băng đô, nên không còn thao tác ép tóc theo vành.
- Gạch bông và Mây trắng vẫn giãn ở gót. Cần sửa tọa độ họa tiết trước khi duyệt hình cuối.
- Sáu mặt vợt cũ nhận ra được theo họa tiết nhưng khác nét tranh. Sáu vợt mới lấy mặt từ tranh và có hình dự phòng. Xem final/vot.png và final/can.png. Chưa kiểm hết tư thế, tay thuận, góc máy, ánh sáng và từng sân.
- Xem thêm final/bo.png, final/giay.png, final/tay.png và fx/hieu-ung.png. Các bảng là ảnh thử từng lô, không coi là duyệt mọi chuyển động. Bóng trong bong.png là vật liệu trải phẳng.

## Hiệu năng

Chrome máy tính, GPU, vùng nhìn 390 × 844, một lượt mỗi cấu hình, đếm requestAnimationFrame trong bốn giây sau 20 khung làm nóng. Thời gian gồm mở trang, tạo ngữ cảnh và vào trận nhanh. Không suy ra FPS điện thoại từ phép đo này.

| Cảnh | FPS | Vào trận | Heap JS tức thời |
| --- | ---: | ---: | ---: |
| Mặc định | 60 | 2.331 ms | 31,1 MB |
| Chín món | 60 | 3.697 ms | 83,9 MB |

Ở lượt mở Cửa hàng và Tủ đồ thứ 1 và 20 sau thu gom rác, heap tăng từ 13,35 lên 13,79 MB. Cả hai lần có 3.248 nút DOM, 455 trình nghe sự kiện. Cần đo thêm vì chênh lệch tải và bộ nhớ khi mặc đồ còn lớn. Chưa đo GPU, thiết bị tầm trung, PWA, APK hay mạng di động.

## Chạy lại và quay lui

Dùng Node 26, đặt PLAYWRIGHT và CHROME theo docs/ban-giao-205.md, GPU=1. Từ thư mục gốc, tạo evidence nếu chưa có. Chạy node scripts/tu-do/kiem-giao-dien.mjs evidence/ui tat-ca và node scripts/tu-do/kiem-kho.mjs evidence/kho khi PIK69 tắt. Bật PIK69=1 cho kiem-69.mjs, kiem-quyen69.mjs, kiem-tui-bong.mjs, kiem-cap.mjs, chup-do.mjs evidence/final tat-ca, kiem-hieu-ung.mjs evidence/fx, kiem-giao-dien.mjs evidence/ui69 co-man và kiem-khong-doi-tran.mjs với KHUNG=60000. Các tệp này đều trong scripts/tu-do. Kiểm DB cần git trong PATH và gói @electric-sql/pglite hoặc biến PGLITE trỏ tới mô-đun đó.

Tắt PIK69 và khởi động lại máy chủ thử để trở về 30 ID. Để bỏ toàn bộ bản thử, dùng lại thư mục gốc ở b38bf51. Không xóa dữ liệu hay đổi ràng buộc SQL. Bằng chứng trong evidence của worktree và gói ZIP, không đưa ảnh thử vào Git.
