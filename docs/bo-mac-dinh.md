# Bộ mặc định đúng tranh sảnh (26/12/2026)

Trung yêu cầu: thiết kế lại bộ đồ mặc định cho mọi nhân vật, kể cả nhân vật ẩn; bộ mặc định là full bộ giống hình ngoài sảnh.

Trước đó Bộ Basic dùng chung vợt gỗ, giày trắng, băng tay trắng, vớ sọc xanh, kính râm cho mọi người, nên mặc đủ bộ thì khác hẳn tranh. Trong trận, cả 14 người cầm vợt gỗ; Su, Hân, Hưng, Trung còn sai màu quần áo, giày, băng tay so với tranh.

## Bộ của từng người

Ai cũng có quần áo, vợt, giày, vớ riêng. Các ô còn lại chỉ gồm món thấy được trong tranh:

| Nhân vật | Băng tay | Mũ | Kính |
|---|---|---|---|
| Su, Hưng, Trung | có | | |
| Moon, Minh | có | có | |
| Hân | có | dây buộc tóc | |
| Lan | có | có | kính gài trên mũ |
| Lynh | | | |
| Camille | găng tay | nơ cổ | |
| Serene, Luiza | có | băng đô | |
| Marcus | ống tay | | |
| Ren | (ống chân nằm trong ô Vớ) | | |
| Mr.Pick | có | | gọng kính |

- Người mới mặc sẵn đủ bộ. Người cũ: ô trống được lấp bằng món Basic một lần (dấu `bg` trong `pik_equip`), món đang mang giữ nguyên.
- Món Basic mà tranh không có (Mũ Basic của Su, Băng tay trắng của Lynh, Kính râm…) vẫn có sẵn để đeo thêm, nhớ riêng từng nhân vật (`them` trong `pik_equip`). Ai trước đây đang đeo mấy món này thì phải bấm đeo lại một lần.
- Nút **Bộ Basic** ở thẻ Vật phẩm mặc trọn bộ, gồm cả quần áo; món Cửa hàng ở cùng ô được tháo ra, không mất.
- Mã món không đổi (`vot-go` nay là Vợt Basic), không cộng chỉ số, không đổi máy chủ hay SQL.

## Cách làm

- `site/bo-goc.mjs`: bảng món của từng người và luật mặc, tháo. Món Basic trong tranh nghĩa là **không vẽ gì thêm**: tranh giữ nguyên tranh sảnh, trong trận giữ nguyên mô hình.
- `site/vot-goc-3d.mjs`: vợt Basic trong trận, cả người chơi, máy và nhân vật ẩn. Mặt vợt cắt từ tranh sảnh.
- Su và Hưng: mô hình không có băng tay đúng tay, nên đeo thêm một ống vải (`BANG_THEM`), nhường chỗ khi đeo băng tay khác.
- Hân: thêm váy xếp ly vào `lyn.glb` (theo hông và đùi như váy của Lan), quần soóc thu gọn bên trong. Mọi bộ khác của Hân trong trận nay cũng là váy, đúng như hình ở Tủ đồ. Xương, khớp, điểm cầm vợt không đổi; tay Hân đứng né thêm phần váy nên dáng khác rất nhẹ, diễn biến và tỉ số trận mẫu giữ nguyên.

## Dựng lại

Tại gốc kho, cần `pip install cairocffi opencv-python-headless`:

1. Mặt vợt 3D: `python3 scripts/bo-goc/vot.py [mã...]`
2. Hình ô vợt, giày, vớ, băng tay, mũ, kính: `python3 scripts/bo-goc/cat_gemini.py [mã...] [--xem tệp.png]`
3. Mô hình của Su, Hân, Hưng, Trung: `python3 scripts/bo-goc/da.py [mã...]`. Lệnh luôn đọc mô hình ở commit 08b63fc nên chạy lại được; sửa lưới hay ảnh da bằng công cụ khác thì đổi `TRUOC` trong tệp này trước.
4. `node scripts/tai-nguyen.mjs`

Đổi tranh sảnh của ai thì chạy lại bước 1, nhờ Gemini vẽ lại tờ hình của người đó rồi chạy bước 2.

## Hình ô do Gemini vẽ (27/12/2026)

Trung yêu cầu vẽ lại bằng Gemini. Mỗi người một tờ: gửi tranh sảnh kèm ảnh phóng to, xin một hàng món trên nền phẳng, nền hồng cánh sen (#FF00FF) hoặc xanh lơ (#00FFFF) tuỳ màu đồ. Tờ gốc nằm ở `mau/bo-basic/goc/<mã>.webp`, thứ tự món ghi ở bảng `MON` trong `cat_gemini.py`. Hình ô quần áo (`mau/bo-basic/*.png`) đã là hình Gemini từ trước nên giữ nguyên. Kính râm của Lan nhuộm từ hình kính Basic. Mũ Basic của người không đội mũ trong tranh vẫn dựng bằng `scripts/tu-do/dung-mu-basic.mjs`, lệnh này không đè lên hình Gemini.
