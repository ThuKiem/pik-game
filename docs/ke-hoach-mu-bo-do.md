# Kế hoạch mũ, băng đầu và bộ đồ đủ món

Lập ngày 25/12/2026, **chờ Trung duyệt**. Chưa có mã hay hình nào được làm.

## Đề xuất

- Gom đồ Cửa hàng thành 19 bộ, mỗi bộ đủ 8 ô: áo quần, vợt, bóng hoặc vệt, giày, mũ, băng tay, vớ, kính. Đã có 55 món, mở lại 4 món cũ, vẽ mới 93 món.
- Thêm hai kiểu đội dùng chung: **băng đầu** và **mũ tai bèo**, bên cạnh mũ riêng của từng nhân vật (`KIEU`, `SAN` trong `site/mu-3d.mjs`, `MU` trong `site/portrait-mu.mjs`). Cần 17 tranh nền; Lynh đã có băng trán.
- Mở lại `mu-luoi-trai` (Cổ điển), `bang-do-soc` (Retro 80), `mu-bucket` (Nhiệt đới), `kinh-the-thao` (Cổ điển): đã có giá trong `pik_shop_catalog`, đang bị ẩn bởi `hiddenHead`. Cần chuyển ô `dau`, `mat` sang ô mũ, kính và vẽ lại hình.
- Mũ 120 / 350 / 1.050 Sao, mũ theo mùa 180 / 525 / 1.575. Mũ cộng 1% một chỉ số, tổng vẫn chặn ở 5%. Mua cả bộ giảm 20%. Đủ bộ không cộng thêm chỉ số.

## Mũ của từng bộ

| Kiểu | Bộ |
|---|---|
| Mũ riêng | Sét, Sao, Cổ điển, Neon, Cipu, Năm Mới, Cánh Mai, Mèo Đêm |
| Băng đầu | Lửa, Retro 80, Đèn lồng, Giáng Sinh, Sương Núi, Trăng Rằm |
| Tai bèo | Sóng, Nhiệt đới, Gạch bông, Cúc Dại, Cá Đuối |

## Các đợt

1. Mẫu duyệt: thử hai kiểu mới trong trận với Moon, Lan, Minh (mũ dính liền đầu), vẽ mẫu Sương Núi và Cánh Mai.
2. Nền chung, 4 món cũ, Thử cả bộ, Sương Núi: trước 11/1/2027.
3. Cánh Mai và mua cả bộ: trước 23/1/2027.
4. Sóng, Lửa, Sét, Sao.
5. Cúc Dại: trước 1/3/2027.
6. Bảy bộ thường, Giáng Sinh, Năm Mới.
7. Cá Đuối trước 1/6, Trăng Rằm trước 1/9, Mèo Đêm trước 15/10/2027.

Mỗi tệp SQL giá chỉ chạy lên Supabase thật khi Trung đồng ý riêng.
