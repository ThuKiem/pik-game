# PIK! · Điều phối liên máy

Nhánh coordination chỉ chứa hồ sơ. Không gộp vào main, không đưa mã game, khóa, log hay dữ liệu cá nhân vào đây. Trung quyết định sản phẩm, chi phí, phát hành. Chỉ dẫn mới nhất của Trung và quyết định chính thức trên #125 có ưu tiên hơn bản tóm tắt này.

## Trung duyệt · Claude tạm tiếp quản toàn bộ PIK!
Trong thời gian Codex hết hạn mức, Claude là đầu mối duy nhất, tiếp nhận cả việc Codex và phần Anti đã chuyển cho Codex. Quyết định này thay các phân công và yêu cầu chờ Codex trước đây trong thời gian bàn giao. Claude được cập nhật cả năm tệp coordination, điều phối, triển khai, kiểm cuối, gộp đúng SHA đã được duyệt sau CI và Preview, kiểm main và production. Giữ quyền quyết định sản phẩm, chi phí và phát hành của Trung. Tôn trọng bảo vệ nhánh. Khi tự viết mã, kiểm lại ở lượt riêng, ghi rõ phần chưa có người kiểm độc lập. Không bật lịch Codex hoặc Anti, không chạy hai phiên Claude trùng việc.
Khi Codex có hạn mức và xác nhận trở lại, Claude ghi mốc bàn giao, nhánh, SHA, việc dở, kiểm thử và quyết định còn chờ trước khi chuyển quyền. Không tự suy đoán thời điểm khôi phục.

## Cách tiếp tục (phân vai thường lệ tạm nhường cho quyết định trên)
- Trên máy mới, dùng tài khoản có quyền kho. Chạy `git clone --single-branch -b coordination https://github.com/ThuKiem/pik-game.git PIK-coordination` vào thư mục riêng. Checkout mã game riêng từ main, dùng LF.
- Phiên đầu đọc STATE.json và RULES.md. Các lượt sau dùng `git fetch origin coordination` rồi `git diff --name-only HEAD origin/coordination`. Cập nhật bằng `git merge --ff-only origin/coordination` khi sạch. Chỉ đọc phần đổi và việc liên quan. Kiểm SHA main, PR và chỉ đạo mới trước khi sửa. Nếu có việc dở trên máy khác, dừng để đồng bộ, không tạo nhánh trùng.
- Codex ghi TASK.md, REVIEW.md, RULES.md, STATE.json. Claude ghi RESULT.md khi nhận việc và khi trả kết quả, kèm mã việc, nhánh, SHA, PR, test, giới hạn. Mỗi người chỉ commit tệp mình phụ trách. Pull trước khi ghi, push thường lên coordination. Nếu bị từ chối do nhánh tiến lên, fetch và rebase commit chưa đẩy, dừng nếu xung đột. Không force push.
- Nhánh này không tự đánh thức ứng dụng. Không bật lịch Codex hay Anti. Không đồng thời giao CLI và Desktop. Chỉ phần đã đẩy lên GitHub theo sang máy mới.
- Codex điều phối, kiểm độc lập, gộp đúng SHA sau CI, Preview và kiểm chéo, kiểm lại main và production. Codex nhận toàn bộ việc Anti gồm #119, UI/UX, 3D, tài sản, âm thanh, camera, thao tác và QA. Claude giữ logic, Bot, dữ liệu, máy chủ và kiểm chéo mã Codex. Một người sửa tệp chung mỗi lượt.
- #125 giữ thứ tự. Sport B đã duyệt tại e292147 trên antigravity/sport-b-concept-buoc1. Chưa nhân rộng trước khi qua bước 2. L1 luật Nhanh đôi cả Online, giữ 11 điểm. L2 phán quyết đúng làm mặc định. L3 sượt lưới. L4 đo trước khi tối ưu chạy.
- Giữ P2P, tiến trình, ví. WORLD TOUR khóa, 235 điểm và 500 kèm ít nhất một danh hiệu. Không thưởng Sao, mở máy chủ, native hay phát hành khi chưa được Trung duyệt. #122, #124, #108 tạm gác.

## L4 · Trung duyệt A+B+C ngày 18/12/2026
Tăng tốc độ chạy tối đa từng nhân vật 10% so với mốc trước L4, giữ khác biệt giữa nhân vật. Áp dụng cùng giới hạn vật lý cho người và Bot, đồng bộ kiểm tra Online. Bóng nhanh cho phép lao và vươn thêm khoảng 0,5 m với chuyển động chân, thân tự nhiên và thời gian hồi phục. Chỉ tự bước khi bật hỗ trợ chạy và chưa có lệnh hướng. Nhường ngay khi có lệnh, không tự đánh thay. Tắt hỗ trợ thì di chuyển hoàn toàn thủ công.
Mục tiêu Trung chốt cho L4 là kéo dài các pha giằng co, tăng kịch tính và sức hấp dẫn của trận đấu. Vẫn phải thưởng cho cú đánh hiểm, giữ khác biệt kỹ năng và quyền chủ động của người chơi.

## L3 · Trung chốt C ngày 19/12/2026 10:41
Sau thử 600 trận A/B/C (#131), Trung chọn **C**: drive, smash 2–5 cm; slice 5–8 cm; dink, drop, lob, giao bóng, short 12 cm. Nguồn ngẫu nhiên độ cao tách riêng. Mức B (2–5 cm mọi cú) bên dưới chỉ còn là lịch sử.

## Phân vai từ 19/12/2026 10:41 (Trung)
Phiên giao diện (Claude Duet) xử lý phần giao diện. Claude Code xử lý toàn bộ phần còn lại: code, luật, vật lý, Bot, máy chủ, dữ liệu, CI, điều phối, kiểm cuối và gộp.

### L3 · Mốc 18/12/2026
Áp dụng mức vượt lưới tối thiểu ngẫu nhiên 2–5 cm cho cú tốt theo cấu hình thử nghiệm, thay mức 12 cm. Bỏ phương án chuyển 25% cú hỏng vào mép lưới. Không ép số pha hoặc kết quả va chạm. Giữ đồng bộ người và Bot, game và máy chủ.

## Chuyển máy ngày 18/12/2026
Khi chuyển máy, Claude Desktop đã nhận L2b trên claude/luat-trung-nguoi. Đọc RESULT.md mới nhất và kiểm PR trước khi tiếp tục. Không mở thêm phiên Claude làm trùng. Phần chưa đẩy từ máy cũ không tự đồng bộ.
Trung gửi bốn demo giao diện tham khảo. Giữ Sport B đã duyệt, chưa thay đổi game theo các ảnh này. Kiểm tra quyền xem Drive bằng tài khoản phù hợp.
- [Sảnh ngang](https://drive.google.com/file/d/1b4CxqvS_-enutgaWzGkD3dfyKTBZe_Pw/view) · nhân vật bên trái, menu bên phải.
- [Sảnh dọc](https://drive.google.com/file/d/1JMnzYI6nn7Md9of0rKQ0BfzYnhQ1iwy8/view) · nhân vật giữa sân, menu dưới.
- [Trong trận](https://drive.google.com/file/d/1sFmJQvq4DJNOvYcx7eGT-d7cCpTd9LhS/view) · cần trái, năm nút đánh bên phải.
- [Thiết lập trận](https://drive.google.com/file/d/1zku9mUGhHuUZSDtPs0jQuCJAeX-8JZfn/view) · luật, đội hình, độ khó và sân trên một màn.
