# Bộ vô địch World Tour, ô Mũ và khung tám ô

Trung chốt ngày 25/12/2026. Xếp sau phần [Quà World Tour trong Tủ đồ](qua-world-tour.md).

## Luật

- Đồ World Tour **không cộng chỉ số**, trừ **tám món quà vô địch**. Mỗi chặng vô địch nhận một món, mang hoa văn của nơi tổ chức; tám món cùng bảng màu thành một bộ.

| Vô địch | Món | Hoa văn | Chỉ số riêng |
|---|---|---|---|
| Cipu Open, Hà Nội | Vớ Sen Hồ Tây | Hoa sen | Tốc độ +1% |
| Park Series, Đà Nẵng | Mũ Cầu Rồng | Cầu Rồng | Lực +1% |
| Lantern Masters, Hội An | Băng tay Đèn Lồng | Đèn lồng lụa | Phản xạ vô lê +1% |
| Vietnam Finals, TP.HCM | Kính Bến Thành | Tháp đồng hồ chợ Bến Thành | Khoảng Chuẩn +1% |
| Singapore Open | Bóng Hoa Lan | Lan Vanda | Phản xạ vô lê +1% |
| Tokyo Masters | Giày Phú Sĩ | Núi Phú Sĩ và sóng | Tốc độ +1%, Tầm với +1% |
| Paris Invitational | Vợt Tháp Eiffel | Tháp Eiffel | Lực +1%, Khoảng Chuẩn +1% |
| World Finals, New York | Bộ Nữ Thần Tự Do | Tượng Nữ thần Tự do | Tầm với +1% |

- Chỉ số từng món vẫn theo trần chung (mỗi chỉ số 2%, tổng 5%). **Mặc đủ tám món: mỗi chỉ số cộng thêm 5%, nằm ngoài trần.** Đủ bộ là 1% + 5% = 6% mỗi chỉ số. Chỉ khi đấu máy; đấu người, Đấu công bằng và xem máy đấu thì không có.
- Quà vô địch cũ của từng chặng giữ nguyên, nên danh mục thành 50 món. Ai đã vô địch chặng nào thì có ngay món của chặng đó.
- Bóng Hoa Lan và vệt bóng dùng chung ô Bóng: chọn món này thì tháo món kia. Có vệt bóng thì chưa đủ bộ.

## Khung tám ô

Hàng trái: Áo, Vợt, Bóng, Giày. Hàng phải: Mũ, Băng tay, Vớ, Kính. Lối chơi chỉ còn ở thẻ Lối chơi.

## Mũ

Món mũ chỉ là **màu vải, màu viền và một hình**. Mỗi nhân vật có một ảnh gốc đội mũ kiểu riêng, vải trơn, và game nhuộm ảnh đó theo món đang trang bị. Không trang bị mũ thì nhân vật như thường.

| Nhân vật | Kiểu |
|---|---|
| Moon, Lan | mũ nửa đầu sẵn có (Lan giữ kính gài trên mũ) |
| Minh | mũ lưỡi trai sẵn có |
| Trung | lưỡi trai dáng thấp |
| Hưng | lưỡi trai vành phẳng, hơi lệch |
| Su | lưỡi trai đội ngược |
| Mr.Pick | mũ nồi lưỡi vịt |
| Lynh | băng trán nằm trong tóc |
| Hân | hai nơ thắt ở gốc bím tóc |

- Tích **Hiện mũ** ở phần Mũ và ở thẻ World Tour: bỏ tích thì ẩn mũ, vẫn giữ chỉ số và thưởng đủ bộ. Từ 25/12/2026 dùng chung một lựa chọn với ô Hiện mũ dưới nhân vật (`prefs.sanhPhuKien.mu`), áp dụng cho nhân vật thử, ngoài sảnh và trong trận.
- **Thêm mẫu mũ mới:** một dòng ở `MU` trong `site/portrait-mu.mjs` và một hình nền trong `site/items/mu/<mã>.webp`. Không phải vẽ lại chín nhân vật, tranh và trong trận đều tự nhận.
- Trong trận (`site/mu-3d.mjs`): mũ sẵn có được tô lại trên ảnh của lưới đầu; mũ mới là khối đo theo đầu từng người, tóc trên vành được ép vào trong; tháo mũ là trả lại đúng lưới gốc.

## Bộ dự phòng

Mẫu **mực nước** (nền trắng, mực đen, điểm son) đã đủ hình cho chín nhân vật nhưng đang tắt, người chơi không thấy. Muốn đổi: sửa `MAU_BO` trong `site/world-tour-rewards.mjs` từ `'vo-dich'` thành `'muc'`. Ai đã vô địch vẫn có món, vì quà tính lại theo danh hiệu.

## Cân bằng

`scripts/tu-do/can-bang-bo-vo-dich.mjs`, chạy trên GitHub ngày 25/12/2026, người giả lập đấu máy mức Vừa và Khó, cùng hạt giống:

| Mức | Số cặp | Thắng khi không chỉ số | Thắng | Chênh |
|---|---|---|---|---|
| Đủ tám món, chưa thưởng bộ | 371 | 63,3% | 63,9% | +0,5 ± 6,5 điểm |
| Thưởng bộ 1% | 358 | 63,7% | 64,0% | +0,3 ± 6,6 điểm |
| Thưởng bộ 5% | 329 | 62,6% | 62,9% | +0,3 ± 7,1 điểm |

Chưa thấy lệch rõ, nhưng sai số còn rộng và người giả lập không tận dụng chỉ số như người thật.

## Dựng lại hình

1. `python3 scripts/tu-do/do_tour.py vo-dich`: cắt tám món của cả hai mẫu từ `mau/world-tour/vo-dich`.
2. `python3 scripts/tu-do/dung-bo-do.py --bo=ao-vo-dich --bo=ao-muc`, rồi `dung-hinh-o.py mua`, `dung-do-deo.py`.
3. `python3 scripts/tu-do/dung-mu.py`: mảnh đội mũ và mặt nạ từ `mau/mu`. Các kiểu dải băng khác đã vẽ cho Lynh và Hân còn giữ ở đó.
4. `node scripts/tai-nguyen.mjs`. Kiểm: `node --test src/do-tour.test.mjs src/chi-so-do.test.mjs`, `node scripts/tu-do/kiem-bo-vo-dich.mjs <thư mục ảnh>`.

## Quay lui

Gộp PR hoàn tác. Không có SQL. Lựa chọn mặc các mã mới bị bỏ qua ở bản cũ.
