# PIK! · Điều phối liên máy

Nhánh coordination chỉ chứa hồ sơ. Không gộp vào main, không đưa mã game, khóa, log hay dữ liệu cá nhân vào đây. Trung quyết định sản phẩm, chi phí, phát hành. Chỉ dẫn mới nhất của Trung và quyết định chính thức trên #125 có ưu tiên hơn bản tóm tắt này.

## Cách tiếp tục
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

## L3 · Trung duyệt thử nghiệm, chưa đổi mặc định
Thử nhắm sát mép cho 25% cú vốn sẽ hỏng vào lưới và thử hạ quỹ đạo cú tốt. Áp dụng cùng nguyên tắc cho người và Bot. Chỉ điều chỉnh mục tiêu trước khi đánh, để vật lý quyết định qua hay rơi lại. Mục tiêu tham khảo trung bình 1–2 lần sượt mép mỗi trận 11 điểm, không ép số lần từng trận. Trình Trung số liệu trước khi áp dụng chính thức.
