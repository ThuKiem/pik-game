# Kế hoạch mũ, băng đầu và bộ đồ đủ món

Lập ngày 25/12/2026, **Trung duyệt cùng ngày**: thêm băng đầu, bỏ mũ tai bèo, mũ cộng 1%, mua cả bộ giảm 20%, làm Sương Núi và Cánh Mai trước.

## Đề xuất

- Gom đồ Cửa hàng thành 19 bộ, mỗi bộ đủ 8 ô: áo quần, vợt, bóng hoặc vệt, giày, mũ, băng tay, vớ, kính. Đã có 55 món, mở lại 4 món cũ, vẽ mới 93 món.
- Thêm một kiểu đội dùng chung là **băng đầu**, bên cạnh mũ riêng của từng nhân vật (`KIEU`, `SAN` trong `site/mu-3d.mjs`, `MU` trong `site/portrait-mu.mjs`). Cần 8 tranh nền; Lynh đã có băng trán.
- Mở lại `mu-luoi-trai` (Cổ điển), `bang-do-soc` (Retro 80), `mu-bucket` (đổi tên Mũ Nhiệt Đới), `kinh-the-thao` (Cổ điển): đã có giá trong `pik_shop_catalog`, đang bị ẩn bởi `hiddenHead`. Cần chuyển ô `dau`, `mat` sang ô mũ, kính và vẽ lại hình.
- Mũ 120 / 350 / 1.050 Sao, mũ theo mùa 180 / 525 / 1.575. Mũ cộng 1% một chỉ số, tổng vẫn chặn ở 5%. Mua cả bộ giảm 20%. Đủ bộ không cộng thêm chỉ số.

## Mũ của từng bộ

| Kiểu | Bộ |
|---|---|
| Mũ riêng | Sét, Sao, Cổ điển, Nhiệt đới, Neon, Cipu, Năm Mới, Cánh Mai, Cá Đuối, Mèo Đêm |
| Băng đầu | Sóng, Lửa, Retro 80, Đèn lồng, Gạch bông, Giáng Sinh, Sương Núi, Cúc Dại, Trăng Rằm |

## Các đợt

1. Mẫu duyệt: thử băng đầu trong trận với Moon, Lan, Minh (mũ dính liền đầu), vẽ mẫu Sương Núi và Cánh Mai.
2. Nền chung, 4 món cũ, Thử cả bộ, Sương Núi: trước 11/1/2027.
3. Cánh Mai và mua cả bộ: trước 23/1/2027.
4. Sóng, Lửa, Sét, Sao.
5. Cúc Dại: trước 1/3/2027.
6. Bảy bộ thường, Giáng Sinh, Năm Mới.
7. Cá Đuối trước 1/6, Trăng Rằm trước 1/9, Mèo Đêm trước 15/10/2027.

Mỗi tệp SQL giá chỉ chạy lên Supabase thật khi Trung đồng ý riêng.

## Đợt 1: mẫu duyệt (25/12/2026)

- Trung dặn: **không dùng băng đầu trắng hay gần trắng** (giống khăn tang). Mũ cũng tránh nền trắng, vì trên Lynh mũ hiện thành băng trán. Khăn của Minh bỏ hai đuôi thõng.
- Băng đầu Sương Núi trên chín nhân vật: `mau/bang-dau/xem-truoc-suong-nui.png`, dựng bằng `python3 scripts/tu-do/thu-bang-dau.py moon,lan,...`. Nguồn `a1/a2`, `b1/b2`, `d1` là ảnh Gemini Pro (băng trơn); hai màu khác nhau để tách vùng vải, ảnh băng trắng `a1` chỉ là nền tách vải, không đưa vào game.
- Bộ Sương Núi đủ 8 món: `mau/bang-dau/bo-suong-nui.png`, năm món mới đã tách nền ở `mau/bang-dau/mon`.
- Mũ Cánh Mai (nền `#c4623f`, viền `#f3e0bb`, hình `mau/bang-dau/mu-canh-mai.webp`): dùng cơ chế mũ sẵn có, chạy đúng cả chín người.
- Còn lại của đợt 1: hình món giày, băng tay, vớ, kính và ô mũ của Cánh Mai (tham chiếu `tham-chieu-canh-mai.png`); thử băng đầu trong trận 3D với Moon, Lan, Minh.
