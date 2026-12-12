# PIK! – bản chơi thử trên web

- `site/`: trang web chơi được ngay (đưa lên Cloudflare Pages, thư mục xuất bản = `site`, không có lệnh build).
- `site/index.html` = bản live của Artifact chơi thử chung + phần đợt 2. Ghép lại: tải index.html của Artifact về rồi chạy `cd src && python3 ghep.py live.html p_dot2.js ../site/index.html`.
- `src/p_dot2.js`: toàn bộ phần đợt 2 (Đánh giải, Thử thách ngày, Tạo phòng chơi). Các tệp tách khác trong `src/` là bản cũ, chỉ để tham khảo.
- Phòng chơi ngoài claude.ai nối hai máy bằng WebRTC (PeerJS, máy chủ giới thiệu công khai 0.peerjs.com). Mã phòng 4 số, link mời dạng `.../#pik-1234`.
- three.js và peerjs tải từ cdn.jsdelivr.net.
- Nhân vật Ian và Kens (12/12): `site/ian.glb`, `site/kens.glb`, `site/cards/ian.jpg`, `site/cards/kens.jpg`. `src/add6.py` thêm 2 nhân vật vào một index.html (CH, TRAIT, cú đặc biệt speedup và rocket); khi ghép lại từ bản live thì chạy thêm `python3 add6.py ../site/index.html` rồi thay IAN_GLB, KENS_GLB bằng ian.glb, kens.glb.
- Sân đấu (bước 9, 12/12): `src/p_san.js` (dựng 4 sân, hàm `setVenue`) thay khối "fence & trees" trong index.html; `src/p_san_ui.js` (nút chọn sân, sân theo vòng giải) chèn trước dòng `if(!HASH.startsWith('#test')){(function frame`. Ảnh nhỏ trong `site/courts/`. Thử nhanh: `#test,200,auto,mid,std,moon,truu,court=lantern`. Sân khu đô thị hiển thị tên "Cipu" (đổi từ Ciputra 13/12), mã nội bộ vẫn là `ciputra`.
- Cân bằng nhân vật (12/12): `site/index.html` đã chỉnh hàm ngắm (thử nâng quỹ đạo tối đa 16 lần, không còn bóng đập lưới), Perfect Shot chỉ bật với Drive/Lob, Speed Up đánh vào khoảng trống, chỉ số Lyn, Su, Ian, Kens. Nếu ghép lại từ bản live Artifact cũ thì phải áp lại các thay đổi này (bản `src/add6.py` đã có phần của Ian, Kens). Công cụ đo máy đấu máy: thư mục `kiem-thu-can-bang` trong thư mục dự án.

- Sửa phần đợt 2: sửa `src/p_dot2.js` rồi chạy `cd src && python3 thay_dot2.py ../site/index.html p_dot2.js` (chỉ thay khối đợt 2, giữ các sửa khác trên main).
- Sân dựng lại theo ảnh concept Gemini của anh Trung (13/12). Hình dán vẽ bằng Gemini trong `site/san/`: `pho-mat-tien.jpg` (nhà phố), `biet-thu-mat-tien.jpg` (biệt thự Cipu), `thap-mat-tien.jpg` (tòa nhà cao tầng, lặp được). Tải bằng TextureLoader, đường dẫn tương đối. Trời: `troi-ngay.jpg` (Công viên, Cipu) và `troi-dem.jpg` (Phố đèn lồng), ảnh toàn cảnh 2:1 dán lên quả cầu trời (`skyImg` trong VEN, UV ép dải mây xuống gần chân trời, đường nối hai mép nằm sau camera).
