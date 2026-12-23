# Lynh cột tóc

Cả người dựng mới để đồng bộ với bảy nhân vật kia, thay mô hình VRoid cũ (`ian.vrm`, quyền sử dụng cấm sửa và cấm bán).

- `lynh-tranh.png`: tranh gốc của Trung, cũng là ảnh sảnh `site/full/ian-sport.webp`.
- `than-*.png`, `dau-*.png`: ba góc nhìn tạo bằng Gemini từ tranh gốc. Trung duyệt ảnh toàn thân ngày 24/12/2026.
- `lynh-than-v1.glb`, `lynh-dau-v1.glb`: thân (đã gắn 65 xương Mixamo) và đầu, dựng bằng Tripo Smart Mesh P2.0, tài khoản gói Pro, chế độ Private, ngày 24/12/2026.
- `ghep.py`: ghép thành `site/ian.glb` và `site/neon/ian.mask.png`. Cần numpy, scipy, opencv, Pillow, trimesh, embreex.
- `matve.py`: mặt vẽ bằng nét, đo từ `dau-truoc.png`. `tocve.py`: màu tóc theo vị trí.
- `so-sanh.jpg`: trước và sau.

    python3 mau/lynh/ghep.py mau/lynh site/neon/ian.mask.png site/ian.glb
    node scripts/tai-nguyen.mjs

Áo váy được sơn lại theo vị trí 3D: cổ, tay áo và váy lấy từ Tripo, dải chéo vai, đường hông và hai logo vẽ theo tranh gốc. Chân có quần trong màu xanh đen dưới váy.
Xương `toc10` là đuôi tóc, `toc0..9` là mái và lọn hai bên, `mi0/mi1` là mí mắt.
