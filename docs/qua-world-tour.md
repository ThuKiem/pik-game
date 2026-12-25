# Quà World Tour trong Tủ đồ

Đợt 2 của kế hoạch vật phẩm đặc biệt (Trung duyệt 24/12/2026). Tủ đồ có thêm thẻ **World Tour** với đủ 50 món quà của mùa (42 món đầu và tám món của [bộ vô địch](bo-vo-dich.md)): món đã có đứng trước, món chưa có hiện cách nhận và tiến độ.

## Người chơi thấy gì

- **Mặc được ngay:** 12 bộ quần áo, 6 vợt, 3 băng tay, 1 đôi vớ, 1 kính, 5 khung ảnh. Mặc riêng từng nhân vật, hiện ở Tủ đồ, sảnh và trong trận.
- **Vệt sáng:** Bộ Phượng Hoàng, Song Kiếm và LEGEND có một vệt sáng mờ chạy dọc họa tiết ở sảnh và Tủ đồ, tám giây một lượt (`site/ao-sang.mjs`). Trong trận không có. Máy bật giảm chuyển động thì tắt.
- **Để trưng bày:** 13 món sưu tập và Túi vợt Rồng Sông Hàn, vì nhân vật chưa có chỗ đeo túi.
- **Món chưa có:** bấm vào thì nhân vật mặc thử, thanh dưới nhân vật nói cách nhận. Không mặc được ra sảnh hay vào trận.
- **Khung ảnh** bao quanh ảnh tròn ở góc sảnh và màn kết quả trận.
- Quà mới có hình ở màn kết quả trận Tour, bấm vào hình là mở Tủ đồ. Hộ chiếu có nút “Quà đã có”.
- Khách xem được quà của mình và đeo được phụ kiện. Áo và vợt cần đăng nhập, như mọi đồ ở thẻ Ngoại hình.

## Luật

- Điều kiện nhận không đổi, vẫn do `site/world-tour-rewards.mjs` giữ. Ai đã đạt mốc thì thấy món ngay.
- Không bán, không thuê, không hết hạn, không bày ở Cửa hàng.
- Không cộng chỉ số, trừ tám món của bộ vô địch (Trung chốt 25/12/2026).
- Quà lưu trong lịch sử của tài khoản (`pik_wtr`), do máy người chơi ghi. Không dùng quà này cho xếp hạng hay trận có Sao online.

## Nằm ở đâu

| Phần | Tệp |
|---|---|
| Nối món với ô mặc, câu cách nhận, chỗ đặt khung | `site/do-tour.mjs` |
| Quyền dùng áo và vợt | tham số `tour` của `createWardrobe` (`site/wardrobe.mjs`) |
| Thẻ World Tour, khung ảnh | `veQuaTour`, `tapTour`, `veKhung` trong `site/index.html` |
| Tranh chín nhân vật mặc 12 bộ | `site/full/bo/<nhân vật>-ao-*.webp` |
| Vải áo trong trận | `site/neon/vai-ao-*.webp`, danh sách `inTranh` trong `site/neon-v2.mjs` |
| Mặt vợt, màu viền | `site/items/vot-*.webp`, `site/cosmetics-3d.mjs`, `site/portrait-paddle.mjs` |
| Hình gốc Gemini Pro, đã tách nền | `mau/world-tour` |

## Dựng lại hình

1. `scripts/tu-do/do_tour.py` tự đo mép áo và váy trên `mau/world-tour/ao-*.webp`, nên thêm bộ mới chỉ cần một ảnh nhìn thẳng và một dòng trong bảng `TOUR` (`hoa_tiet_mua.py`).
2. `python3 scripts/tu-do/dung-bo-do.py --bo=<mã>` dựng tranh chín nhân vật, `dung-do-mua.py` dựng vải cho trận, `dung-hinh-o.py mua` dựng hình món (bộ trang phục có hình nam và nữ, nguồn ở `mau/trang-phuc`), `dung-do-deo.py` dựng băng tay, vớ, kính.
3. Kiểm: `node --test src/do-tour.test.mjs`, `node scripts/tu-do/kiem-qua-tour.mjs <thư mục ảnh>`, rồi `node scripts/tai-nguyen.mjs`.

## Quay lui

Gộp PR hoàn tác. Quà đã nhận vẫn nằm trong lịch sử tài khoản; bản cũ bỏ qua lựa chọn mặc của các mã này.
