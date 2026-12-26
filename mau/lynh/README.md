# Lynh cột tóc

Cả người dựng mới để đồng bộ với bảy nhân vật kia, thay mô hình VRoid cũ (`ian.vrm`, quyền sử dụng cấm sửa và cấm bán).

- `lynh-tranh.png`: tranh gốc của Trung. `lynh-toan-than.webp`: cùng tranh, đã tách nền, là nguồn của mọi ảnh 2D trong game.
- `tranh2d.py`: từ `lynh-toan-than.webp` ghi tranh Tủ đồ `site/full/ian.webp`, mặt nạ `ian-m.png`, ảnh đại diện `site/av/ian.png`, thẻ `site/cards/ian.jpg` và in số đo vợt.
- `thang.webp`, `thang.py`: ảnh cầm cúp World Tour (Gemini, 24/12/2026, sửa từ ảnh cũ theo tranh gốc), ảnh cũ. Từ 26/12/2026 game dùng ảnh mới, xem `mau/nhan-vat-an/thang.py`.
- `than-*.png`, `dau-*.png`: ba góc nhìn tạo bằng Gemini từ tranh gốc. Trung duyệt ảnh toàn thân ngày 24/12/2026.
- `lynh-than-v1.glb`, `lynh-dau-v1.glb`: thân (đã gắn 65 xương Mixamo) và đầu, dựng bằng Tripo Smart Mesh P2.0, tài khoản gói Pro, chế độ Private, ngày 24/12/2026.
- `ghep.py`: ghép thành `site/ian.glb` và `site/neon/ian.mask.png`. Cần numpy, scipy, opencv, Pillow, trimesh, embreex.
- `matve.py`: mặt vẽ bằng nét, đo từ `dau-truoc.png`. `tocve.py`: màu tóc theo vị trí.
- `so-sanh.jpg`: trước và sau.

    python3 mau/lynh/ghep.py mau/lynh site/neon/ian.mask.png site/ian.glb
    python3 mau/lynh/tranh2d.py && python3 scripts/tach-phan-giay.py && python3 mau/lynh/thang.py
    node scripts/tai-nguyen.mjs

Áo váy được sơn lại theo vị trí 3D: cổ, tay áo và váy lấy từ Tripo, dải chéo vai, đường hông và hai logo vẽ theo tranh gốc. Chân có quần trong màu xanh đen dưới váy.
Xương `toc10` là đuôi tóc, `toc0..9` là mái và lọn hai bên, `mi0/mi1` là mí mắt.
