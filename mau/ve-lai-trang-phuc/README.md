# Vẽ lại 20 bộ trang phục kiểu phẳng (25/12/2026)

Trung yêu cầu: vẽ lại hết các bộ đang vẽ phẳng, nhìn thẳng (như Đêm Phố Hội, tuyển Việt Nam, Tia Chớp Tokyo) theo kiểu Bộ Basic (`mau/bo-basic`), **duyệt ảnh trước rồi mới đưa vào game**. Chưa đổi tệp nào của game.

- 14 bộ World Tour (`mau/world-tour/ao-*`, trong đó `ao-muc` là bộ dự phòng đang tắt) và 6 bộ theo mùa: `bo-halloween`, `bo-mua-dong`, `bo-mua-he`, `bo-mua-xuan`, `bo-tet`, `bo-trung-thu`.
- Mỗi bộ hai bản: nam (áo, quần short) và nữ (áo, váy xếp ly), như đồ nhân vật đang mặc.
- `to/`: tờ Gemini Pro vẽ, 4 cột × 2 hàng. `mon/`: từng món đã tách nền. `duyet/`: bảng cũ, mới để duyệt. `cong-cu/`: cắt và dựng bảng.
- Nguồn hình món trong game: `site/items/o/<mã>.webp`, dựng bằng `scripts/tu-do/dung-hinh-o.py mua` từ `mau/world-tour` và `mau/theo-mua`. Game hiện dùng một hình chung cho cả nam và nữ, nên đưa hai bản vào thì `paintItem` cần chọn theo nhân vật.
- Không ghi đè `mau/world-tour/ao-*.webp`, `mau/theo-mua/vai`: đó là ảnh nhìn thẳng để dựng đồ trên người và trong trận.
