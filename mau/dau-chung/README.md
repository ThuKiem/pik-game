# Đầu mới của Moon, Hân, Hưng, Trung, Minh, Lan

Thân, xương và mặt nạ trang phục giữ nguyên, chỉ thay đầu. Sáu người dùng chung một bộ mã, mỗi người có thư mục nguồn riêng: `mau/dau-moon`, `mau/dau-han` (khóa `lyn`), `mau/dau-hung` (khóa `kens`), `mau/dau-trung` (khóa `truu`), `mau/dau-minh`, `mau/dau-lan`.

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

Các mục trong `cauhinh.py` thêm cho Lan, người khác không khai thì kết quả không đổi (đã dựng lại sáu người, tệp ra giống hệt):
- `toc_lien`: tóc là một khối liền, cả khối là tóc kể cả ngọn bị Tripo tô màu da; cổ và gáy luôn là da.
- `mu_trang`, `mu_net`: mũ trắng, lấy nét gấp và bóng nhạt từ tranh. `moc`: điểm mốc khớp tranh nghiêng khi tỷ lệ tranh khác khối.
- `thon`: viền đen mảnh dần về ngọn tóc. `mep0`: mép hở trên mặt không viền. `thu_uv`: rút mép ảnh dán để không dính màu mảng bên cạnh.
- `may_guong`: lông mày bị mái che trong tranh thì lấy đối xứng. `nau`: xóa vệt nâu cũ trên da vai, tay. `kinh_ram`: kính râm gác trên mũ.
