# Đầu mới của Moon, Hân, Hưng, Trung, Minh

Thân, xương và mặt nạ trang phục giữ nguyên, chỉ thay đầu. Năm người dùng chung một bộ mã, mỗi người có thư mục nguồn riêng: `mau/dau-moon`, `mau/dau-han` (khóa `lyn`), `mau/dau-hung` (khóa `kens`), `mau/dau-trung` (khóa `truu`), `mau/dau-minh`.

Trong mỗi thư mục:
- `truoc.png`, `trai.png`, `sau.png`: ba góc nhìn, tạo bằng Gemini từ tranh trong game.
- `dau-v1.glb`: đầu dựng bằng Tripo Smart Mesh P2.0, tài khoản gói Pro, chế độ Private, ngày 24/12/2026.
- `goc.glb`: mô hình trước khi thay đầu, để quay lui.
- `so-sanh.jpg`: trước và sau.

Dựng lại một người (ví dụ Moon), cần numpy, scipy, opencv, Pillow, numba, trimesh, embreex và gói node `meshoptimizer` (đặt `MESHOPT` là thư mục có `node_modules` của gói này):

    MESHOPT=<thư mục> python3 mau/dau-chung/ghep.py moon mau/dau-moon site/neon/moon.mask.png site/moon.glb
    node scripts/tai-nguyen.mjs

- `cauhinh.py`: số đo từng người (chỗ cắt cổ, hộp mắt, mày, miệng, màu da).
- `khoptranh.py`: khớp ba góc vẽ vào khối đầu. `son.py`: chiếu nét vẽ và màu tóc lên khối. `ghep.py`: cắt cổ, nối, vá khe lưới Tripo. `xuat.py`: xương tóc, mí mắt, viền nét, ghi tệp.

`extras.khung` trong tệp là khung bao của mô hình gốc. `buildChar` trong `site/index.html` dùng số này để thân đứng đúng chỗ và điểm chạm bóng không đổi khi thay đầu.
Xương `toc0..9` là mái và lọn, `toc10`, `toc11` là đuôi tóc của Moon và Hân, `mi0`, `mi1` là mí mắt. Trung và Minh tóc ngắn nên không có xương tóc.
