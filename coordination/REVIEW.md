## #150 · b868b24
https://9819272c.pik-game.pages.dev/ · Công viên mặt sân lam tách khỏi cỏ, khán giả theo nhóm minh họa. Cần di chuyển phẳng, đổi 3/5 nút, vòng gọi đồng đội giảm 24%, vùng chạm 44–46 px trên Chrome 844×390 và 390×844 DPR 3. 182/182 cục bộ. Chưa đo điện thoại thật.

## #150 · b95f05a
https://0691f60a.pik-game.pages.dev/ · Công viên xanh theo sảnh, khán giả minh họa, 182/182. Chrome 3× 1170×2532 và ngang, ô Lượt giao hiện cả đơn và đôi. Chưa đo FPS trên điện thoại thật.

## #150 · 814b8e6 · Draft dựa trên #149
https://c3923411.pik-game.pages.dev/ · Riêng sân Công viên nâng mặt sân, cây, ánh sáng, khán đài và lưới. Thông báo trận bỏ nền và khung mọi sân. 182/182 cục bộ, Preview Chrome 6 cỡ đôi. Chưa thử điện thoại thật. Chờ Trung duyệt, kiểm lại base sau khi gộp #149.

## #149 · 903b4f3
Hai mẫu trận đôi Trung gửi. HUD dọc 672×1454 và ngang 1344×756. Cụm kính 2–2–1, ảnh đôi, lượt giao, thanh nhắc, nút đồng đội, joystick và 5 nút viền kép. https://8a0eef00.pik-game.pages.dev/ · 182/182, giữ nút 3/5 đạt, Preview 6 cỡ đôi. Hạ góc sau lưng ngang để tránh che đầu đối thủ. Tài sản sân chưa đổi.

## #149 · e2294b6
Ảnh trận đôi Moon & Lyn và Truu & Ian do Trung gửi. Nền kính xanh đậm, ảnh tròn xếp đôi, lượt giao có bóng xanh, nút chức năng kính 2–2–1 khi dọc, điều khiển tròn viền kép. Áp dụng cho các màn trận đấu còn lại. Preview https://8617ebdf.pik-game.pages.dev/ đã kiểm đơn, đôi, 3/5 nút, tạm dừng và kết quả ở 5 cỡ. 182/182. Sân 3D giữ nguyên.

## #149 · 4e11f58
Đã ghép #148, khôi phục cụm điều khiển cũ, bỏ bóng, nền thông báo và khung tiện ích, thêm xoay màn hình, giữ thông tin giao đôi và đích luật nhanh. 182/182 và kiểm vuốt 3/5 đạt. Preview https://d8239392.pik-game.pages.dev kiểm 5 cỡ. Xoay kiểm qua mô phỏng API, chưa thử máy thật.

## #149 · 96b728e
Nhận bản Anti từ v.141 trên main v.147. Kiểm Chrome đơn, đôi, tạm dừng, kết quả và cả 2 kiểu nút ở 5 cỡ. Kiểm ghép cục bộ #148 đạt giữ nút kiểu 3 và 5. Game 182/182 trên ea48c8c. Sau đó chỉnh CSS tỷ số 22–20, kiểm lại Chrome. Chưa thử điện thoại hoặc Online thật.

## #124 đã gộp · b4cab8e
424e7b5 CI 6/6, kiểm lại 39/39. Preview và production khớp index.html, world-tour.mjs, tai-nguyen.json. AppVer v.124 theo PR, giữ giỏ hàng v.144. WT_PUBLIC=false.

## Codex · #144, #124, #143
#144 đã gộp 0c2e89c, CI 6/6 sau khi chạy lại may-chu (rớt mạng 3D lệch giờ 6 cú). Sảnh, CSS, trang shop khớp production. #124 378574f và #143 08c81e9 khớp Cloudflare, 31/31 test. Ghép thử với #139 và #144 trên máy đạt 124/124. Mô phỏng 23 trận thắng, tải lại, lội ngược dòng và gọi lặp đạt 4600 điểm, 42 quà không trùng, chỉ ghi hai khóa Tour. Đây là kiểm mô-đun, chưa nối trận thật.

## Cửa hàng #142 · 4a57dfb

Codex đã áp dụng 20261217100000_cua_hang.sql từ main 3bdf9bb lên Supabase pik-game sau lần thử ROLLBACK. Không chạy lại. Ví Sao có sẵn, không triển khai các phần xếp hạng. Sau COMMIT xác nhận 30 món, 5 ưu đãi, authenticated được mua, anon không được mua, người chơi không tự cấp đồ. 9/9 test shop, GitHub 6/6. Chưa phát sinh giao dịch thử trên tài khoản thật. Trung duyệt, đã gộp #142 f3ec787. Cloudflare thành công, trang công khai v.142 gắn shopApi không cần #shop.

## WT2 #139 · 75cd519

Gemini đề xuất mỹ thuật, Codex triển khai đèn lồng và họa tiết ngói Hội An. 88/88 test, 6 kích thước trên https://409dd0bc.pik-game.pages.dev/world-tour-preview. Chỉ dữ liệu mẫu, chưa mở công khai.

## #140 đã gộp c30ca01 · v.140
868ff64 đạt 7/7. Windows chuẩn 2× đạt 6/6 sân 3D, Linux CI 4× đạt. Ép Windows 4× ngoài cấu hình bị lỗi lệch giờ, lần lặp 9 cú bị từ chối. Giữ Windows 2×. Kiểm manifest ab181ccdc8a61cff và vào trận production. #139 đã đồng bộ main, chỉ là Preview. Bản đồ 5ae7e73 kiểm 6 kích thước và 3/3 test UI.

## WT2 · #139 · 5fdbb80
[Preview](https://0da35646.pik-game.pages.dev/world-tour-preview) · 87/87 ca cục bộ, Chrome Preview 6 kích thước. Dữ liệu mẫu 445 → 545, không ghi hồ sơ. Còn ghép API #124, nhánh đấu, đội hình, quà và trận thật. Bỏ trang mẫu trước khi gộp.

## World Tour · Đã mở lại #122 và #124 theo lệnh Trung
Codex tiếp quản điều phối, kiểm cuối và gộp. Claude WT1/WT3, Codex WT2/WT4/WT5, cùng kiểm WT6. Mốc main v.138. Chưa mở Tour công khai.

## #132 kiểm độc lập (phiên giao diện) · b01b3eb · đạt
Phiên giao diện (khác phiên viết mã) kiểm lại 19/12 10:30 +07:00 trên đúng b01b3eb.
- Đọc diff: `selectSportChar` dùng `resolveRosterAfterMeChange` (đã có test), đổi mức không còn đặt lại luật (luật lưu trong prefs, chọn Dễ không còn tự sang Nhanh), `#suProLock`, `title` Pro tách câu, avatar 44. Không chạm lõi trận, `packages/` hay máy chủ.
- Chromium 158 (gói npm, ngoài thư mục dự án): `scripts/kiem-sanh-sport.mjs` 25/25 đạt.
- Ảnh sảnh và thiết lập đơn/đôi ở 320×640, 390×844, 430×932, 768×1024, 844×390, 1366×768, 568×320: dòng khóa Pro hiện ở mọi cỡ, không cuộn trong `#setup`, không lỗi trang. Phông Google bị chặn khi chụp nên chữ là phông dự phòng.
- Nhỏ, không chặn gộp: ở 568×320 và 844×390 dòng khóa Pro sát nhãn "Sân đấu"; để vào đợt chỉnh giao diện sau.
- Chưa kiểm: thiết bị thật, nâng cấp PWA đã cài. Gộp chờ Trung duyệt.

## Trung duyệt · Claude tạm tiếp quản toàn bộ PIK!
Mốc main f8f6952 v.130. Claude tiếp quản kiểm cuối, gộp và theo dõi production theo RULES.md. #131 chờ thử A/B/C và Trung chốt. Các mục giao diện tồn sau #130 đã chuyển vào TASK.md. Chờ Claude xác nhận.

## #130 đã gộp theo duyệt của Trung · f8f6952

3f47878 đạt 6/6 kiểm tra. Xác nhận main, production v.130 và bam_ds 60b05eebbefe7900. Chrome kiểm 6 nhân vật, vào trận và thoát. Còn theo dõi góp ý Claude về giữ đội hình khi đổi nhân vật ở sảnh, luật khi đổi mức máy và điều kiện mở Pro.

## #130 · 3f47878 · Chọn nhân vật trên máy tính

Dùng ảnh vuông có sẵn phủ kín thẻ. Kiểm 6 nhân vật ở 4 kích thước và https://015c98e7.pik-game.pages.dev. 144/144 ca cục bộ đạt. Giữ draft.

## #130 · f9b86c6 · Đồng bộ sảnh

Áp dụng mẫu dọc cho sảnh ngang, máy tính bảng và máy tính. Giữ bảng chọn sáu nhân vật trên máy tính, ẩn các thanh chỉ số và nút vợt. 144/144 ca cục bộ đạt, kiểm Chrome 12 kích thước và https://f641e280.pik-game.pages.dev. Giữ draft.

## #130 · 012c3bd · Sảnh dọc

Giảm bo góc nút chơi và Tùy chỉnh. Vùng chạm cách nhau 3–4 px ở 320 và 390 px. 144/144 ca cục bộ đạt, kiểm Chrome 5 kích thước và https://d4155186.pik-game.pages.dev. Giữ draft.

## #130 · a7bf7b8 · Sảnh dọc

Cặp Đấu với máy và Tùy chỉnh vát cạnh trong, nút Cài đặt chỉ giữ khung bo nhỏ. 144/144 ca cục bộ đạt, kiểm Chrome 5 kích thước và https://7cdd9b45.pik-game.pages.dev. Giữ draft.

## #130 · e6a4951 · Sảnh dọc

Trung yêu cầu ẩn chỉ số ở sảnh dọc, bám mẫu Sao và Tủ đồ. Dùng biểu tượng ba lô ở sảnh dọc. 144/144 ca cục bộ đạt, kiểm Chrome 5 kích thước và https://42972d0b.pik-game.pages.dev. Giữ draft.

## #130 · 0630ff8 · Nút Sport B

Sảnh dọc bỏ khung tên và nút vợt, chạm nhân vật để đổi, hiển thị tổng cúp. Trong trận bỏ nút dừng riêng, dùng bánh răng → Menu trận đấu. Đã kiểm Chrome 5 kích thước, 144/144 ca cục bộ đạt, kiểm tiếp tục và thoát trên https://5b21d5e0.pik-game.pages.dev. Giữ draft.

## #130 · d25b5bf · Sport B

Theo phản hồi của Trung, Codex cập nhật cảnh sân, Ian mặc định, camera dọc và dải chọn đội hình, sân. 144/144 ca cục bộ đạt. Kiểm Chrome ở 5 kích thước và luồng chơi trên https://1cccd1a5.pik-game.pages.dev. Sân 3D và nhân vật khi thi đấu còn khác ảnh mẫu. Giữ draft chờ kiểm chéo và duyệt.

## #129 đã gộp · 53b3a57 → 07e8009
C1 đơn và đôi từ chối cú đánh sau lúc bóng chết. C2 né báo muộn cho cùng kết quả khi có và không có cú đánh bị từ chối. 134/134 kiểm thử lõi, game, máy chủ đơn, đôi và mốc 50 trận đạt. 8 trận khác số liệu, không đổi người thắng. CI 7/7, HTML, shared và danh sách Preview khớp. Production đã đối chiếu danh sách tài nguyên. Chưa thử Online trên máy chủ thật. Các mục chặn C1/C2 phía dưới là lịch sử.

## #130 · Sport B · 118b34d
Tích hợp riêng trong game từ main #129 theo chỉ đạo Trung. Giữ gameplay, sân 3D và World Tour khóa. 5 kích thước Chrome mô phỏng, đường vào trận đôi, Tủ đồ, Hủy chọn và nút điều khiển. Màn kết quả kiểm cục bộ qua hàm showOver. Cần kiểm chéo trước gộp. Bản concept f4be2fb chỉ làm tham chiếu.

## L2b · #129 · 25d638a · Chưa gộp

Codex kiểm độc lập trên main b42b381. 125 ca shared, game, engine và doubles đạt. Chrome cục bộ 6/6 với đường dẫn Windows, máy chủ loopback. Preview b080c8d8 có tai-nguyen.json tương đương theo JSON, bam_ds 3b8b737b0e301e5a. Chưa thử máy chủ Online thật. Hai lỗi chặn gộp trong packages/server/src/engine.ts và doubles-engine.ts.

### L2b-C1 · Cửa sổ ưu tiên vợt vượt qua thời điểm bóng chết

Tái hiện được trên cả đơn và đôi. Dùng bodySetup ở engine.test.mjs hoặc DoublesEngine seed 3 sau toServe. Launch drive cú thứ 5 từ bên 0 (A1), p=(0.3,1,5.5), v=(0,2.5,-24), w=0. Gọi bo là tr.bounces[0], T=t0+bo.dt, bo.dt=0.7666667, bo.p.z=-8.60260. Đặt người nhận 1 (B1) tại (0.3, bo.p.z+0.20), các người khác lệch đường bóng, cập nhật cả pos và hist. Advance 1/120 tới T+0.025. Khi pending còn Ra ngoài, gọi hit của người nhận với t=T+0.015, kind drive, aim 0, rel -0.1. Cả hai máy chủ trả ok=true, xóa pending và tiếp tục pha.

scanBody(tc) thay mốc bóng chết bằng mốc chạm thân, sau đó BODY_TOL cho phép đánh qua cả lần nảy ngoài. Phải từ chối cú đánh sau khi bóng chết. Chạm thân trước khi ra ngoài nên chốt đúng một pha Trúng người cho bên 0, fault B1 ở đôi. Giữ riêng mốc bóng chết khi xét ưu tiên vợt. Kiểm cả ngay trước/sau mốc, bóng nảy lần hai và trường hợp vợt hợp lệ.

### L2b-C2 · Cú đánh bị từ chối làm thay đổi phán quyết khi có dữ liệu né muộn

Đã tái hiện ở đơn. Kiểm thêm đôi vì cùng cơ chế. Trong engine.test.mjs dùng bodySetup({x:0,y:3.5,z:-18},s=>s.p.z < -5 && s.p.y>0.4 && s.p.y<1.4). Advance tới tb+0.085. Chạy hai bản giống nhau, riêng bản B thử e.hit(1,{t:tb+0.08,kind:'drive',aim:0,rel:-0.1}) bị từ chối too-late. Sau đó cả hai e.move(1,{x:spot.x+0.9,z:spot.z,t:tb-0.09}) đều ok, posAt(1,tb) cùng (1.2,-5.0138). runPts(e,3) cho A Ra ngoài bên 1 thắng, B Trúng người bên 0 thắng. Cả hai phải ra ngoài, bên 1 thắng đúng một lần.

Không để scanBody(tc) trong hit ghi vĩnh viễn kết quả hoặc con trỏ quét trong phần lịch sử còn có thể thay đổi khi cú đánh bị từ chối. Xét thử không ghi trạng thái hoặc khôi phục đầy đủ khi từ chối. Kiểm đối chứng cả né ra và đi vào đường bóng trong REWIND.

L3 #128 đã gộp b42b381 từ da899e2. GitHub 7 kiểm tra đạt. Preview khớp 3 tệp. Codex chạy 99/99 lõi và trọng tài, 142/142 game, Chrome 10/10 so với bản cũ trượt 6. Bộ chạy QA cục bộ đã chỉnh đường dẫn Windows và cổng localhost. Chưa đổi độ cao mặc định. Trung đã duyệt mức 2–5 cm, cần lưu ý trung vị Bot đôi giảm 4 xuống 3, chưa đo người mô phỏng đánh đôi.
