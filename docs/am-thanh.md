# Âm thanh PIK!

Yêu cầu của Trung (24/12/2026): không quá cầu kỳ nhưng chuẩn, có đặc sắc phù hợp từng màn, từng sân.

Mọi tiếng tạo bằng công thức trong `site/am-thanh.mjs`, ngay trên máy người chơi, nên không tốn dung lượng tải và không vướng bản quyền. Tệp thu âm duy nhất là `site/sfx/crowd-clap.mp3`, dùng cho sân có khán đài.

| Bảng trong `am-thanh.mjs` | Chứa gì |
|---|---|
| `GO` | Tiếng bóng: dink, drive, slice, lob, smash, lệch nhịp, ba mặt sân, lưới, bắt bóng, bước chân |
| `VE` | Chín chiêu, tiếng nút theo màn, Học viện, điểm xuyết của sân |
| `SAN` | Mỗi sân: lớp nền, điểm xuyết, mặt sân, độ vang, khán giả |
| `BAM` | Tiếng nút theo từng nhóm màn |

## Quy tắc

- Không có nhạc: không nhạc nền ở các màn, không nhạc chào sân (Trung chốt 24/12/2026). Chỉ còn tiếng báo thắng, thua ngắn dưới 2 giây.
- Sân Công viên và Cipu không có khán đài: chỉ vài người vỗ tay (`khan:{nguoi:n}`), không dùng tệp vỗ tay đông.
- Chỉ sân Đà Nẵng có tiếng sóng. Nền sân khác phải đều, không nhấp nhô chậm, vì nghe sẽ nhầm thành sóng (Trung 25/12/2026). `src/game.test.cjs` kiểm việc này.
- Nền mọi sân giữ nhỏ, khoảng −32 đến −37 LUFS. Công viên và Nhà thi đấu nhỏ nhất.
- `am-thanh.mjs` không đọc DOM và không sửa trạng thái trận. `index.html` chỉ gọi `snd`, `sfx`, `crowd`, `amNhip`, `amPha`, `amBuoc`.
- Mọi tiếng đi qua một bộ chặn đỉnh, đầu ra không vượt 0,97.
- Hai công tắc: Âm thanh (tất cả), Khán giả và khung cảnh.
- Chơi với bạn: sự kiện `snd` có thêm ô thứ 9 là loại cú, `sfx` thêm ô thứ 5 là tên tiếng. Bản cũ bỏ qua hai ô này.
- Thêm sân: thêm một mục vào `SAN`. `src/game.test.cjs` báo lỗi nếu thiếu.

Xem tiếng nào vừa kêu: mở game với `#aud`, hoặc gọi `__pik.am().trangThai()`.
