# PIK! – bản chơi thử trên web

- `site/`: trang web chơi được ngay (đưa lên Cloudflare Pages, thư mục xuất bản = `site`, không có lệnh build).
- `src/`: mã nguồn. Chạy `cd src && bash build.sh` để ghép ra `index.html`, rồi chép vào `site/`.
- Phòng chơi ngoài claude.ai nối hai máy bằng WebRTC (PeerJS, máy chủ giới thiệu công khai 0.peerjs.com). Mã phòng 4 số, link mời dạng `.../#pik-1234`.
- three.js và peerjs tải từ cdn.jsdelivr.net.
