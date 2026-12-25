# Đầu của Lan, bản gói Pro

Thay bản dựng ngày 23/12/2026 (Tripo gói miễn phí nên là mô hình công khai). Thân, xương và mặt nạ trang phục giữ nguyên.

- `truoc.png`, `trai.png`, `sau.png`: ba góc nhìn 2K, tạo bằng Gemini từ tranh Lan trong game, tài khoản của Trung, 24/12/2026.
- `dau-v1.glb`: Tripo Smart Mesh P2.0, tài khoản gói Pro, chế độ Private, 24/12/2026.
- `goc.glb`: Lan trước khi thay đầu, để quay lui. `so-sanh.jpg`: trước và sau.

Dựng lại bằng bộ mã dùng chung, xem `mau/dau-chung/README.md`:

    MESHOPT=<thư mục> python3 mau/dau-chung/ghep.py lan mau/dau-lan site/neon/lan.mask.png site/lan.glb
    node scripts/tai-nguyen.mjs

Kính râm trên mũ là phần dựng bằng mã (`kinh_ram` trong `cauhinh.py`), không nằm trong khối Tripo.

Mang món Kính trong Tủ đồ thì cặp này biến mất, món đó đeo ở mắt (25/12/2026). Dựng lại đầu xong phải chạy thêm `python3 scripts/tu-do/dung-kinh-lan.py`, xem `docs/ban-giao-tu-do-trang-bi.md`.
