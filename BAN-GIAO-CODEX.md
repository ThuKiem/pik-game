# Bàn giao PIK! v.105 · 17/12/2026

Kho ThuKiem/pik-game. Tài liệu và [bản vá đối chiếu](PR106-reconnect.patch) nằm trên nhánh codex/ban-giao-v105. Nhánh này dùng để đọc tài liệu. Khi lập trình, bắt đầu từ main mới nhất hoặc đúng nhánh PR đang kiểm.

## Việc đầu tiên trên máy mới

1. Kiểm tra lại main, các PR mở, SHA mới nhất, nhánh đích, CI và bình luận. Đây là ảnh chụp tiến độ tại thời điểm bàn giao. Đọc AGENTS.md, docs/master-plan-v2.2.md, docs/danh-doi-2v2.md, docs/on-dinh-online.md và docs/online-doi-3d.md.
2. Ưu tiên kiểm tra Claude đã khắc phục #106 chưa. Chưa gộp #106–108. Báo Trung kết quả từng PR trước khi gộp. Không chạy migration thật, bật Online production, ký ứng dụng hoặc phát hành nếu chưa được duyệt.
3. Tiết kiệm hạn mức. Chỉ chạy nhóm kiểm thử liên quan khi sửa. Kết thúc mỗi báo cáo bằng bước tiếp theo, nêu ai làm song song và ai phải chờ.

## Mốc đã xác nhận

main tại de92103b5c44ccbf9d53a93831ce9b0440807035, PIK! v.105. Bản đối chiếu gameplay ban đầu là v.77. Phiên bản appVer trong site/index.html theo số PR tính năng. Cloudflare xuất bản thư mục site.

- Ngày 1–2 đã tách lõi chung, AI, luật, vật lý và chuyển ví Sao tài khoản lên máy chủ. Số Sao cũ bắt đầu lại từ 0, giữ đồ và tiến độ. Không đặt lại dữ liệu lần nữa.
- Ngày 3–4 có 1v1, vé, ghép trận, MMR, mùa, cửa hàng, nhiệm vụ, quà, Pass và Lối chơi. Đọc docs/vi-sao-may-chu.md, docs/mua-xep-hang-sao.md, docs/cua-hang-may-chu.md, docs/nhiem-vu-pass.md, docs/loi-choi.md. Việc SQL có trong Git không xác nhận migration đã chạy trên Supabase thật.
- Ngày 5 đã gộp #103 sân đôi 3D thử nghiệm, #104 nhóm bạn và #105 phòng riêng. Hàng chờ thường không đổi MMR. Phòng riêng không thưởng Sao, MMR, nhiệm vụ hoặc XP Pass. Dùng kết quả máy chủ, bỏ phản hồi ví và tủ đồ cũ. Giữ luật #102. Giữ giao diện nút đồng đội thống nhất với đánh đôi bot, tab phẳng, Tủ đồ 4 ô mỗi bên và thông số Lối chơi đã duyệt.

## PR cần kiểm theo thứ tự

| PR và mốc đã xem | Việc tiếp theo |
|---|---|
| [#106](https://github.com/ThuKiem/pik-game/pull/106) 6996a0e → main | Chặn gộp ở ca tải lại với bot thay người. Kiểm tra lại trên commit mới. |
| [#107](https://github.com/ThuKiem/pik-game/pull/107) 8119c4e → nhánh #106 | PWA, cache và ảnh Moon. Sau khi #106 gộp, kiểm tra lại base, appVer, CI, cập nhật và mở offline. |
| [#108](https://github.com/ThuKiem/pik-game/pull/108) 77dd07b → nhánh #107 | Capacitor, giữ nháp. Android thiếu SDK, iOS cần Mac. Chưa có APK/IPA. appId dev.pages.pikgame tạm, biểu tượng iOS cần bản gốc 1024 px. |

Các workflow đã chạy ở ba mốc trên đều xanh khi bàn giao. Lỗi tải postgres:16 HTTP 429 của #107–108 đã hết khi chạy lại. Khi đổi base cần kiểm lại workflow phiên bản. Giữ lịch sử các PR xếp chồng, tránh gộp nhầm vào nhánh tiền nhiệm.

### Ca chặn #106

Khi ghế có conn off hoặc gone nhưng controller là bot, roster lọc mất một người và vòng chờ trong site/index.html đợi đủ 4 ghế. Kiểm tra cả snapshot và onStateChange trong site/doi/court.mjs. Ghế chưa có người và chưa có bot vẫn phải chờ. [Đã đăng diff cho Claude](https://github.com/ThuKiem/pik-game/pull/106#issuecomment-7790194194). Đối chiếu trước khi áp dụng để tránh sửa trùng.

Codex đã chạy 134/134 ca chọn lọc trên nhánh #107 trước vá, ca mới thất bại trên mã cũ và đạt 135/135 sau vá cục bộ. Bản vá chưa tích hợp vào các PR tại mốc trên. Cần thử 4 phiên trình duyệt, một người rớt tạm rồi bỏ hẳn, bot thay, người khác tải lại. Kiểm tra không kẹt, đúng đội, tiếp tục điểm và lượt giao, thưởng đúng một lần. Giữ quyền chủ phòng riêng 30 giây ở sảnh, giới hạn 10 tin mỗi giây mỗi người ở sảnh.

## Dựng và kiểm thử trên máy mới

Cần Git, quyền đọc GitHub, Node.js từ 22.12 và Chrome. Chạy trong thư mục mới. Nếu đã có bản sao, kiểm tra git status trước khi cập nhật.

```powershell
git clone https://github.com/ThuKiem/pik-game.git
Set-Location pik-game
git fetch origin
git show origin/codex/ban-giao-v105:BAN-GIAO-CODEX.md
git fetch origin refs/pull/106/head
git switch --detach FETCH_HEAD
npm ci
npm run typecheck
npm run check:shared
node --test src/doi-court.test.mjs
node --test packages/server/test/on-dinh-doi.test.mjs packages/server/test/phong-rieng-doi.test.mjs
git show origin/codex/ban-giao-v105:PR106-reconnect.patch
```

Dùng detached HEAD để kiểm tra. Nếu sửa, tạo nhánh riêng trước. npm test chạy bộ rộng. npm run test:db chỉ dùng PostgreSQL 16 thử nghiệm tách biệt. Không lưu khóa hay mật khẩu thật vào kho.

```powershell
$env:PIK_2V2='1'
npm run thu:xep-hang -w @pik/server
```

Mở http://localhost:8770/#acclocal,xhlocal,doi với bốn hồ sơ riêng, dùng tài khoản thử in tại terminal. Kiểm tra 320×640, 390×844, 568×320, 844×390, 768×1024, 1024×768 và 1366×768.

## Phân công Ngày 6–7

- Claude ưu tiên #106. Song song chuẩn bị Three.js 0.170.0 cục bộ kèm các module và giấy phép để chạy offline, đo hiệu năng, kiểm tra Capacitor. Claude báo bộ nhớ không tăng dần qua 12 trận và Back tạm dừng rồi tiếp tục đúng. Chưa xác nhận bản dựng native.
- Antigravity có thể kiểm UI nhóm và phòng trên 7 cỡ ngay. Sau bản sửa #106 kiểm lại tình huống bot thay người. Xác nhận trạng thái với Trung trước khi giao trùng.
- Codex review độc lập, kiểm tra tích hợp và báo Trung. Sau khi đủ tính năng mới chạy khoảng 1.000 trận cho toàn bản theo mục 9.2 Master Plan. Chưa chạy đợt tổng hợp này. 960 trận = 4 độ khó × đơn/đôi × Chuẩn/Nhanh × 60, cộng 40 ca đặc biệt. Lưu seed và báo riêng trận không kết thúc. scripts/mo-phong-loi-choi.mjs chưa bao phủ đủ ma trận. Kiểm thực địa sau khi hoàn thành phạm vi tính năng.

Máy mới cần đăng nhập lại các dịch vụ cần thiết. Không giả định có sẵn lịch sử chat, tiến trình máy cũ, ảnh QA, SDK hoặc tệp chưa đẩy lên GitHub.
