# PIK! — Hướng dẫn làm việc chung

Đọc [Master Plan v2.2](docs/master-plan-v2.2.md) và phần giao việc liên quan. Mốc đối chiếu là [v77](https://github.com/ThuKiem/pik-game/tree/3ece43f4c1a5dbf4f663d75ef6e3b1a41bfadecf). Dùng nhánh pik-day1-setup làm điểm xuất phát cho các nhánh ngày 1.

Khi phát triển tính năng mới hoặc sửa phần bắt buộc, tuân theo [nguyên tắc kiến trúc](docs/kien-truc.md): tách gameplay khỏi hiển thị, dùng CSS variables, dùng ID ổn định, APK và PWA chung nguồn giao diện. Không refactor hàng loạt mã cũ và không thiết kế lại giao diện trong giai đoạn này.

Khi làm hoặc sửa sân đấu, đọc [cách làm sân bằng nền tranh](docs/san-tranh.md) trước.

## Ranh giới công việc

- Claude Code phụ trách tính năng, tách lõi và công cụ dựng. Xem [giao việc Claude](docs/day1/claude.md).
- Codex phụ trách kiểm thử, mô phỏng, CI và rà soát logic. Ngày 1 dùng nhánh day1/tests, tập trung vào src/game.test.cjs, tests/ và .github/workflows/kiem-game.yml. Bắt đầu bằng kiểm thử đặc tính v.77 trước khi phụ thuộc vào module mới.
- Antigravity phụ trách kiểm tra giao diện tự động, ảnh đối chiếu và báo lỗi. Xem [giao việc Antigravity](docs/day1/antigravity.md).
- Khi cần sửa tệp thuộc luồng khác, thống nhất trước trong mô tả công việc. Mỗi người dùng thư mục làm việc riêng. Không chuyển nhánh trong thư mục của người khác.

## Quy trình

1. Bắt đầu từ site/index.html đang chạy. Một số tệp src/ là bản tham khảo cũ. Cloudflare đang xuất bản trực tiếp site/. Giữ đường chạy này hoạt động trong quá trình tách.
2. Chạy `node --test src/game.test.cjs` trước và sau thay đổi. Báo rõ kiểm thử chưa chạy hoặc còn lỗi. Giữ nguyên dữ liệu người chơi, không dùng tài khoản thật hay ghi bí mật vào Git.
3. Mỗi PR tập trung vào một việc. Gộp phần lõi dùng chung trước phần phụ thuộc. Khi cùng xuất phát từ nhánh chuẩn bị, cập nhật theo main sau PR đầu tiên để tránh lặp tài liệu. CI hiện yêu cầu appVer trong site/index.html trùng số PR. Người phụ trách tích hợp điều phối dòng này.
4. Mô tả PR bằng tiếng Việt gồm thay đổi, kiểm thử, giới hạn và cách quay lui. Chờ Trung quyết định gộp. Giữ v77 làm mốc cố định.
5. Trong 7 ngày chỉ kiểm bằng máy. Chạy khoảng 1.000 trận cân bằng cho bản tích hợp theo mục 9.2, dùng nhóm ngắn khi sửa lỗi. Chỉ thử thực địa sau khi hoàn tất phạm vi ra mắt. Cuối ngày 7 báo cáo cả phần chưa đạt.

## Bàn giao sau mỗi đợt làm việc

Theo yêu cầu của Trung ngày 23/12/2026, áp dụng cho mọi việc của PIK! để AI khác tiếp quản được.

- Trước khi làm tiếp một việc đang dở, đọc bản bàn giao của việc đó trên nhánh đang làm.
- Sau mỗi đợt, cập nhật bản bàn giao và đẩy cùng mã lên nhánh đang làm. Ghi mã commit, kết quả đã chạy thật và việc còn lại.
- Dùng tiếp bản bàn giao đang có. Việc điều phối qua nhánh coordination ghi theo coordination/RULES.md trên nhánh đó. Việc chưa có bản bàn giao thì tạo docs/ban-giao-TÊN-VIỆC.md trên nhánh đang làm.
- Đẩy bình thường, không đẩy ép. Đẩy xong, đối chiếu HEAD với `git ls-remote origin refs/heads/TÊN-NHÁNH`. Nếu không khớp hoặc không đẩy được thì báo Trung.

## Việc cần chốt trước khi bật thưởng

Thống nhất nguồn thưởng P2P và Giải nhóm, mức trần Sao, quyền của khách, chuyển ví cũ, chỉ số trong đấu hạng và nơi xác nhận trận AI. Không tự thay đổi quyền lợi hiện tại khi tách mã.

## Riêng #205 trên codex/205-ch4

Đọc docs/ban-giao-205.md trước khi làm. Theo yêu cầu Trung, sau mỗi đợt cập nhật bàn giao cùng mã trên GitHub ở nhánh thử này và kiểm tra mã commit từ xa. Không đẩy ép, gộp hay phát hành.
