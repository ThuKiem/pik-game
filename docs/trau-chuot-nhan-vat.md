# Trau chuốt hình nhân vật trong trận (25/12/2026)

Trung xem bộ vô địch trong trận và nhận xét vài nhân vật còn sơ sài. Đợt này soát cận cảnh cả chín người ở mọi góc, kể cả sau lưng vì máy quay trong trận đứng sau người chơi.

## Đã đổi
| Chỗ | Trước | Sau | Tệp |
|---|---|---|---|
| Miệng Hân, Hưng | Vệt đen quanh miệng khi tóc mái đung đưa: răng, lưỡi đi theo xương tóc | Răng, lưỡi về xương đầu | `miengVeDau` trong `site/index.html` |
| Mũ | Chỏm trơn, lưỡi phẳng, rồng tràn sang bên | Múi may, lỗ thoáng, khe cài, lưỡi cong, viền vải, rồng gọn phía trước | `site/mu-3d.mjs` |
| Cổ, nách áo | Mép lởm chởm, lẫn màu áo cũ | Đường cong trơn, có bo; bộ vô địch thêm viền kem cùng màu viền mũ | `site/neon/<mã>.mep.bin`, `site/neon-v2.mjs` |
| Vải áo | Vân chéo như sọc, bóng loang lổ, tranh méo ở hông | Vải trơn, bóng mịn, tranh cuốn theo thân | `site/neon-v2.mjs` |
| Vớ, băng tay | Ống loe như ủng, băng cũ còn lộ ở tay kia | Bọc sát da theo từng người, che hết băng cũ | `site/boc-da-3d.mjs` |
| Da Minh, Lan, Hưng | Vết loang nâu trong ảnh gốc | Đều màu với mặt | `scripts/lau-da.py` |
| Lỗ lưới, tóc cụt | Đốm đen ở cổ, vai; mẩu tóc rời sau gáy | Vá kín, bỏ mẩu rời | `scripts/va-lo.py` |
| Nét viền | Mảng đen ở tóc sau của Lan, trong cổ áo | Bỏ các tam giác gập ngược, không vẽ nét trong dải mép cổ | `luoiVien`, `vaThan` trong `site/index.html` |
| Kính của Lan | Ba món kính World Tour chưa có hình trên mũ | Có hình riêng trên mũ, cả tranh và trong trận; vải mũ quanh kính theo màu món Mũ | `scripts/tu-do/dung-kinh-mu.py`, `veKinhMu` trong `site/portrait-mu.mjs` |

Phần cổ áo, vải, vớ, băng tay áp dụng cho **mọi** bộ và món đang bán, không riêng bộ vô địch. Bộ Basic chỉ đổi phần da, miệng, tóc, nét viền.

## Dựng lại
1. Đổi lưới hay ảnh da trong `site/<mã>.glb`: `python3 scripts/lau-da.py minh lan kens`, `python3 scripts/va-lo.py`.
2. Mặt nạ vải và mép cổ: `python3 scripts/tu-do/mat-na-vai.py [mã...]`. Lệnh đọc mặt nạ đang có làm gốc, nên muốn làm lại từ đầu thì lấy bản `site/neon/<mã>.mask.png` ở commit b833098.
3. `node scripts/tai-nguyen.mjs`.

Soát hình: `node scripts/tu-do/can-canh.mjs <thư mục> [mã,mã] [du|khong] [dau,minh,tay,chan]`.

## Giới hạn
- Chụp bằng máy giả lập, chưa xem trên điện thoại thật.
- Áo polo của Hưng và Mr.Pick giữ cổ bẻ theo lưới nên không có dải bo.
- Tóc sát gáy của Mr.Pick vẫn theo lưới gốc.

## Kính trong trận (25/12/2026)

Cả chín nhân vật đều có kính 3D trong trận, đủ bảy món: năm món của Cửa hàng, Kính Hoàng Hôn và Kính Bến Thành.

- Tám người đeo ở mắt: `scripts/tu-do/dung-kinh-mat.py` dò da mặt và hai mắt của từng người rồi uốn tròng theo mặt, kéo càng ra tai. Ra `site/kinh-<mã>.glb`, chỉ tải khi có người mang kính.
- Lan vẫn gài trên mũ, dựng bằng `scripts/tu-do/dung-kinh-mu.py`.
- Mr.Pick có sẵn gọng kính: mang món khác thì gọng đó ẩn đi, tháo ra thì hiện lại.
- Kiểm: `node scripts/tu-do/kiem-kinh-trong-tran.mjs`.
