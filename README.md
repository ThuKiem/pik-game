# PIK! – bản chơi thử trên web

- `site/`: trang web chơi được ngay (đưa lên Cloudflare Pages, thư mục xuất bản = `site`, không có lệnh build).
- `site/index.html` = bản live của Artifact chơi thử chung + phần đợt 2. Ghép lại: tải index.html của Artifact về rồi chạy `cd src && python3 ghep.py live.html p_dot2.js ../site/index.html`.
- `src/p_dot2.js`: toàn bộ phần đợt 2 (Đánh giải, Thử thách ngày, Tạo phòng chơi). Các tệp tách khác trong `src/` là bản cũ, chỉ để tham khảo.
- Phòng chơi ngoài claude.ai nối hai máy bằng WebRTC (PeerJS, máy chủ giới thiệu công khai 0.peerjs.com). Mã phòng 4 số, link mời dạng `.../#pik-1234`.
- three.js và peerjs tải từ cdn.jsdelivr.net.
