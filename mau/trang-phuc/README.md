# Hình món của 20 bộ trang phục, bản nam và bản nữ (25/12/2026)

Trung yêu cầu vẽ lại hết các bộ trước đây vẽ phẳng, nhìn thẳng (như Đêm Phố Hội, tuyển Việt Nam, Tia Chớp Tokyo) theo kiểu Bộ Basic (`mau/bo-basic`). Trung duyệt ảnh ngày 25/12/2026 kèm một ý sửa: viền cổ và tay áo của bản nam, bản nữ phải giống nhau.

- 14 bộ World Tour (trong đó `ao-muc` là bộ dự phòng đang tắt) và 6 bộ theo mùa: `bo-halloween`, `bo-mua-dong`, `bo-mua-he`, `bo-mua-xuan`, `bo-tet`, `bo-trung-thu`.
- `mon/<mã>-nam.webp` (áo, quần short) và `mon/<mã>-nu.webp` (áo, váy xếp ly): đã tách nền, đã sửa viền. Đây là nguồn của hình món trong game.
- `to/`: tờ Gemini Pro vẽ, 4 cột × 2 hàng. `cong-cu/`: `dung.sh` dựng lại `mon/` từ `to/` (cắt, sửa họa tiết, sửa viền), cần numpy, pillow, opencv, scikit-image.

## Vào game

`python3 scripts/tu-do/dung-hinh-o.py mua`, rồi `node scripts/tai-nguyen.mjs`. Ra `site/items/o/<mã>.webp` (nam) và `site/items/o/<mã>-nu.webp` (nữ). `hinhMon(mã, nhân vật)` trong `site/shop-art.mjs` chọn bản theo nhân vật đang chọn: Moon, Hân, Lynh, Lan dùng bản nữ. Nơi không gắn với nhân vật nào (Bộ sưu tập, Thẻ tay vợt) dùng bản nam.

Bộ mới có hai bản thì thêm hai ảnh vào `mon/` và thêm mã vào `haiHinh`. Nhân vật nữ mới thì thêm vào `nhanVatNu`. `src/hinh-nam-nu.test.mjs` báo nếu thiếu tệp.

Không ghi đè `mau/world-tour/ao-*.webp` và `mau/theo-mua/vai`: đó là ảnh nhìn thẳng để dựng đồ trên người và trong trận.

## Tám bộ thêm (25/12/2026, tờ 6 và 7)

Giáng Sinh, Năm Mới, Cổ điển, Neon, Đèn lồng, Cipu, Retro 80, Nhiệt đới: trước đây một hình áo, váy kèm vợt cho mọi nhân vật. Ảnh nằm ở `mon/`, **chờ Trung duyệt**, chưa vào `site/`. Duyệt xong thì thêm tám mã vào `haiHinh` (`site/shop-art.mjs`), bỏ phần cắt cũ của sáu bộ Cửa hàng trong `dung-hinh-o.py`, dựng lại hình và `tai-nguyen.json`.
