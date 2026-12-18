# L2 · #127 · 0cc97f3 · Chưa gộp
Đạt phần biên và bài tập giao. Shared 45/45, game 142/142, engine.test + doubles.test 35/35. Bản dựng khớp, Preview khớp 3 tệp. Chưa thử cảm ứng thật.
## Còn lỗi đảo điểm ở máy chủ đơn và đôi
Ca mô phỏng có kiểm soát. Đội 0 vô lê t=1, z=2.31. Tại 1.30 đặt ball.pending cho đội 0 thắng do bóng nảy lần 2, hits=4. Chạy advance mỗi 10 ms. Ghế 0 hoặc A1 di chuyển z=2.26 lúc 1.35, sau 40 ms về 2.40. Hai lệnh đều được chấp nhận. Thử lại với lúc vào 1.45, 1.55 và đối chứng đứng yên.
Thực tế cả hai engine giữ đội 0 thắng khi vào sau 50/150 ms, chỉ phạt khi vào sau 250 ms. Đứng yên giữ điểm đúng. Cần đội 1 thắng ở cả ba ca di chuyển, ghi đúng một lần.
engine.ts:346 và doubles-engine.ts:345 bỏ qua ts >= pending.at khi chưa có hold. judgeFlight chờ REWIND 200 ms mới tạo hold. Ghi nhớ lần chạm trong khoảng chờ theo pha và người, xét khi xác nhận bóng chết, kể cả đã lùi ra. Không chốt sớm làm mất cú trả hợp lệ báo trễ. Xóa dữ liệu khi pending bị thay thế, kiểm lại nếu bóng vẫn sống. Test hồi quy cả hai engine, gồm hai phía 200 ms, đứng yên và cú trả đến trễ.
