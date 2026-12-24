# Mr.Pick, nhân vật thứ chín

Mẫu 09 Trung duyệt: `docs/mr-pick.png`. Khóa trong mã: `mrpick`. Chỉ số D-20 và chiêu Soft Reset: `docs/mr-pick.md`.

- `mau-toan-than.png`: hình toàn thân cắt từ mẫu 09. `tach-nen.py` tách nền thành `toan-than.webp`, bỏ bóng dưới giày, vẽ hai gợn sóng lên hông giày.
- `tranh2d.py`: từ `toan-than.webp` ghi tranh sảnh và Tủ đồ `site/full/mrpick.webp`, mặt nạ `mrpick-m.png`, ảnh đại diện, thẻ chọn người, và in số đo vợt, chân.
- `thang.webp`, `thang.py`: ảnh cầm cúp World Tour (Gemini, 24/12/2026), ghi `site/san/wt-thang-mrpick.png`.
- `than/`: ba góc toàn thân. `truoc.png`, `trai.png`, `sau.png`: ba góc đầu. Tạo bằng Gemini từ mẫu 09. Đầu vẽ không kính để Tripo dựng mặt sạch, kính dựng riêng bằng mã.
- `mrpick-than-v1.glb` (đã gắn 65 xương Mixamo), `dau-v1.glb`: dựng bằng Tripo Smart Mesh P2.0, gói Pro, chế độ Private, ngày 24/12/2026.
- `than.py`: sơn lại thân, dựng băng cổ tay, ghi `goc.glb` và mặt nạ trang phục `site/neon/mrpick.mask.png`.
- `mau/dau-chung/ghep.py`: ghép đầu vào thân, vẽ mặt, râu, kính, viền nét. Số đo ở `cauhinh.py`.
- `so-sanh.jpg`: mẫu 09, tranh 2D và mô hình trong game.

Dựng lại:

    python3 mau/mr-pick/than.py site/neon/mrpick.mask.png
    MESHOPT=<thư mục có node_modules/meshoptimizer> python3 mau/dau-chung/ghep.py mrpick mau/mr-pick site/neon/mrpick.mask.png site/mrpick.glb
    python3 mau/mr-pick/tach-nen.py && python3 mau/mr-pick/tranh2d.py && python3 mau/mr-pick/thang.py
    python3 scripts/tach-phan-giay.py
    node scripts/tai-nguyen.mjs

Cần numpy, scipy, opencv, Pillow, numba, trimesh, embreex và gói node `meshoptimizer`.
Giày trong ảnh Gemini có vệt hông giống hãng có thật nên đã thay bằng hai gợn sóng, cả 2D và 3D.
