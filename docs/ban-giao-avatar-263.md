# PIK! · Bàn giao Avatar cho Claude Code

Tiếp tục trên nhánh **codex/pik-avatar-v1**, [PR #263](https://github.com/ThuKiem/pik-game/pull/263). Mốc mã đã thử là [0404bdf](https://github.com/ThuKiem/pik-game/commit/0404bdf85e6b265592dbeef0d596d3d972cc3063), sau khi ghép main tại be9de2f. Giữ một PR và appVer 263. Đọc AGENTS.md và CLAUDE.md. Chờ Trung duyệt mỹ thuật và quyết định gộp, chưa phát hành.

## Việc tiếp theo

1. Mở Tài khoản ở 360 px, chạm hình, thử cả hai trang tóc. So hình thật của game với [bộ mẫu](avatar-263/mau.png) và [16 kiểu tóc](avatar-263/toc.png). Rà lại mái, tai, khoảng hở đỉnh đầu, mép mũ, gọng kính, cổ áo và các màu da. Chụp màn hình bản sửa để Trung duyệt. Bản mỹ thuật mới chưa được Trung xác nhận đạt.
2. Thử đăng ký, đăng nhập máy thứ hai, đổi tài khoản và đăng xuất bằng tài khoản thử. Xác minh đồng bộ trên môi trường thử, nhất là hồ sơ không có tiến độ ngoài avatar. Đã thử với máy chủ giả. Chưa xác minh Supabase thật.
3. Thử một trận WebRTC trọn vẹn giữa hai thiết bị thử, đổi vai chủ và khách, kiểm tra cả phòng chờ và kết quả. Đã vào cùng trận cục bộ qua BroadcastChannel với v.262. Mã lạ phải hiện nhân vật mặc định và giữ nguyên mã trong hồ sơ. Kiểm tra thêm PWA đã cài khi ngắt mạng và APK trên thiết bị cấu hình thấp.
4. Kiểm tra trạng thái Actions của đầu nhánh hiện tại. Ghi lại kết quả và giới hạn trên PR, cập nhật tài liệu này nếu tiếp tục sửa.

## Yêu cầu mỹ thuật mới nhất

- Anime thể thao gần gũi với người Việt. Tham chiếu nét mực, da, mắt, tóc và trang phục trong site/av/ và site/cards/. Vẽ kiểu tóc riêng, không sao chép nguyên bộ chín nhân vật. Ưu tiên màu tự nhiên, dáng tóc đa dạng và nhận ra được ở kích thước nhỏ.
- Có cả nam và nữ ở các mốc 10, 20, 30, 40 và 50 **nhưng không ghi giới tính hoặc tuổi lên hình hay ô chọn**. Không hỏi thông tin cá nhân. Người chơi có thể nhận gợi ý tóc, mắt, miệng hoặc chỉ đổi mặt. Tất cả các mảnh dùng chung tự do.
- Trung cho phép dùng Gemini lúc dựng tài nguyên để đồng bộ phong cách. Bản hiện tại dùng công cụ tạo ảnh của Codex rồi tách mảnh và căn thủ công. Không tích hợp dịch vụ AI khi chơi, không nhận ảnh cá nhân.
- Giữ nền navy, điểm nhấn turquoise, nút Lưu thay đổi màu xanh neon, góc theo biến --sp-rad của game (12 px). Hình dưới đây là ảnh chụp giao diện chạy cục bộ.

![Chọn tóc](avatar-263/toc-360.png) ![Chọn mặt](avatar-263/mat-360.png)

## Mã và dữ liệu

- art/avatar/ chứa 57 tệp SVG, gồm các mảnh có nhúng WebP. 10 mặt, 16 cặp tóc trước và sau, 6 bộ mắt, 4 miệng, 4 phụ kiện tùy chọn, 1 lớp trang phục. Gói site/avatar-art.js là tệp sinh tự động, 780.812 byte. Giữ dưới 1 MB. Không thêm phụ thuộc khi chơi.
- site/avatar.js quản lý mã v1, màu, khóa, hoàn tác, phân trang và ghép hình. Khi đổi mặt, kiểm tra fit, collars, faces và preset. Mẫu mới cần ID ổn định. Mỗi kiểu tóc có h và r cùng số. Nếu thêm mẫu, cập nhật cả kích thước ảnh thu nhỏ và kiểm thử danh mục. Ảnh xuất dùng SVG chứa lớp WebP và bộ lọc màu.
- site/avatar.css phụ trách trình chỉnh sửa. site/index.html có accAvatar, accAfterLogin, accGopHo, mpPresence, mpWho, mpGo và avatarResult. Dữ liệu pik3d gồm avatar, avatarAt và avatarSeen. Lưu qua cơ chế hồ sơ hiện có. Giữ tách khách và tài khoản, không đổi quy tắc tiến độ trò chơi.
- Dùng trường avatar tùy chọn trong presence, ha và ga trong cấu hình trận. Giải nhóm và chế độ máy chủ vẫn dùng hình nhân vật. Không đổi máy chủ, bảng dữ liệu hay hệ thống Sao.

## Lệnh kiểm tra từ gốc kho

```sh
node --test src/game.test.cjs
node scripts/avatar.mjs
node scripts/tai-nguyen.mjs
node --test src/avatar.test.mjs src/tai-khoan.test.mjs src/doi-court.test.mjs src/sw.test.mjs
git diff --check
```

Dựng lại tài nguyên sau khi sửa và kiểm tra mã băm ngoại tuyến. Các tệp văn bản dùng LF. Không dùng tài khoản thật hoặc ghi bí mật vào Git.

Tại 0404bdf, nhóm kiểm thử cục bộ avatar, tài khoản, game và bản dựng đạt 35 bài. Một bài công cụ cũ bỏ qua vì máy thiếu Python. Chrome giải mã 500 tổ hợp ngẫu nhiên và 800 cấu hình mặt × tóc × phụ kiện. Đã xem trực quan 80 ảnh đại diện, thử khóa, hoàn tác, lưu tóc số 16 và chuyển trang. Giải mã thành công chưa đảm bảo mọi mảnh khớp về mỹ thuật.

Nếu cần quay lui, hoàn tác thay đổi của PR cùng danh sách tài nguyên tương ứng. Giữ dữ liệu avatar trong hồ sơ.
