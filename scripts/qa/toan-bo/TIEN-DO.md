# Cân đối giao diện toàn bộ · tiến độ

**26/12/2026:** làm tiếp theo lời Trung ("Tiếp", 06:50). Nhánh `claude/can-doi-giao-dien-toan-bo-xmk4h8`.

- Lượt 1 (bản v.319, trước khi sửa): 182 màn và trạng thái × 26 cỡ, 280×653 tới 3440×1440.
- Đã sửa: sảnh, Chọn nhân vật, Thiết lập trận, trong trận, Tạm dừng, Kết quả (đơn, đôi, Cúp, World Tour), Giải đấu và Cúp cá nhân, World Tour, Cửa hàng, Tủ đồ, Học viện, khoa kỹ năng, phòng chơi, Đánh đôi 2v2, Học chơi, Thành tựu, tạo hình đại diện, hộp cài ứng dụng, Phần thưởng.
- Lượt 2 (sau đợt sửa đầu): đủ 182 × 26; sửa tiếp các chỗ còn lại.
- Lượt 3 (bản cuối): 182 × 30 cỡ, kèm chữ to 1,3 lần và tai thỏ cho các màn chính.
- Cách làm trong mã: mục "Cân đối toàn bộ" ở cuối `site/man-hinh.css`; giải nhóm ở `site/tour/giai-dau.css` và `gdLayoutInfo`; World Tour ở `site/world-tour-ui.css`; cỡ nút trong trận theo `--unit`, `--match-pad`. Trong khung có `zoom:var(--tls)` luôn dùng `calc(N*var(--vh,1dvh))`, không viết `dvh`, `vh` trực tiếp.

## Chạy lại

Thư mục làm việc riêng, `npm i @sparticuz/chromium playwright-core`, chép các tệp ở đây vào, sửa đường dẫn viết cứng (`/home/user/...`), rồi:

- `node quet.mjs --ra=ra --phan=0/4 --co=390x844,1366x657 --site=.../site` (mở 4 phần song song; `--chi=REGEX` chọn màn, `--chu=1.3` chữ to, `--that=1` có đồ họa thật)
- `node xem.mjs màn1,màn2 390x844,1366x657 'bộ chọn' x/ .../site` chụp nhanh vài màn
- `python3 ghep.py ra tam.jpg 300 màn1,màn2 390x844,1366x657 2400` ghép ảnh; `node tom.mjs ra 'loại' 'bỏ'` tóm tắt lỗi

Chưa làm được: điện thoại thật và Safari.
