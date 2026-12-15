# Ngày 3 — Online 1v1, ghép trận và xếp hạng

Điểm xuất phát là main v.83, commit 91b5af2. Ưu tiên chạy được trọn một trận 1v1 trên môi trường thử nghiệm. Sau đó nối hàng chờ, bot và hạng mùa vào cùng luồng kết quả. Mở thưởng thật cần có kết quả kiểm thử trên máy chủ.

## Claude Code — triển khai

1. Tạo nhánh day3/online-1v1 từ main v.83. Tạo phòng Colyseus cho đúng hai người, dùng lõi tính điểm và vật lý trong packages/shared. Máy khách gửi thao tác. Máy chủ quyết định lượt giao, điểm, pha bóng và người thắng. Hỗ trợ trạng thái trận để người chơi vào lại sau mất kết nối.
2. Khi hai máy hoàn thành cùng một trận và nhận cùng kết quả, nối hàng chờ ghép theo MMR và bot lấp chỗ theo mốc 20–30 giây trong kế hoạch. Hiển thị rõ đối thủ là bot. Giữ phòng bạn bè và giải nhóm hoạt động như trước.
3. Ghi kết quả người đấu người và MMR đúng một lần theo mã trận. Tính Sao trên máy chủ, thử bằng tài khoản mẫu. Kiểm tra để trận với bot không đổi MMR và phòng riêng không cấp Sao. Giữ Đấu công bằng cho đấu hạng.
4. Bàn giao PR, lệnh chạy máy chủ thử, link xem trước, cách tạo hai tài khoản mẫu, kết quả và mục chưa kiểm được. Nếu phần phòng đấu đã chạy ổn, có thể mở PR nhỏ trước cho phòng 1v1 để Codex kiểm sớm.

## Codex — kiểm thử độc lập

| Ca kiểm | Kết quả mong đợi |
|---|---|
| Hai máy khách chơi hết trận | Cùng tỷ số, bên thắng và lượt giao từ máy chủ. |
| Trễ khứ hồi giả lập 150 ms | Trận đi đến kết thúc, trạng thái chung khớp sau khi xử lý cập nhật. Ghi số lần hiệu chỉnh thấy được. |
| Mất kết nối và vào lại giữa pha | Người chơi về đúng vị trí trong phòng và nhận số điểm, lượt giao hiện tại. |
| Ghi lại kết quả cùng mã trận | Một kết quả, một lần cập nhật hạng, một lần ghi Sao nếu đủ điều kiện. |
| Hết thời gian tìm người | Bot hiện rõ là bot. Kết quả trận không đổi MMR. |
| Phòng bạn bè và giải nhóm | Vẫn vào phòng và chơi được. Không cấp Sao cho trận phòng riêng. |

Dùng tài khoản mẫu và ví thử nghiệm. Trung đã báo Antigravity xác nhận phần ví v.83 đạt. Khi nối kết quả trận 1v1 với ví, kiểm thử lại số dư và sổ cái để bảo đảm khoản thưởng mới được ghi đúng một lần.

## Antigravity — kiểm thử giao diện

Dùng hai hồ sơ trình duyệt sạch. Kiểm luồng vào hàng chờ, tìm người, hủy chờ, gặp bot, vào trận, ngắt mạng, vào lại và xem kết quả. Đối chiếu điểm trên cả hai máy. Chụp ảnh hoặc lưu bước tái hiện cho lỗi. Ghi rõ kích thước, commit và trạng thái mạng. Ưu tiên 568×320 và 390×844, giữ kiểm thực tế cho cuối lộ trình.
