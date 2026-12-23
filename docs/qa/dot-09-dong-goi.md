# Đợt 09 · H4, D5, H5, H6, M2

## H4, D5: gói ứng dụng

`scripts/dong-goi.mjs` lọc `site/` sang `app/www/` trước khi dựng APK. Không xóa gì trong `site/`.

| | Tệp | Dung lượng |
|---|---|---|
| `site/` | 406 | 61,51 MB |
| Gói ứng dụng | 397 | 57,77 MB |
| Bớt | 9 | 3,74 MB, gần hết là `ian.glb` không còn dùng |
| Danh sách PWA | 385 | không đổi, trước đây đã loại các tệp này |

APK debug dựng trên CI: 55,89 MB, 399 tệp web khớp từng byte.

Đã mở bản gói trong Chrome giả lập ứng dụng: đủ ba tab Cửa hàng (20, 10 và 5 món), không ảnh hỏng, không yêu cầu nào thiếu tệp; nhân vật Lynh vào trận được. Ba tệp PNG của Cửa hàng được giữ. CI dựng APK và đối chiếu từng tệp.

## H5: tải trang

Mạng giả lập 9 Mbit/s, trễ 85 ms, bộ nhớ đệm trình duyệt.

| | Sảnh bấm được | Vào trận | Truyền | Yêu cầu |
|---|---|---|---|---|
| Lần đầu | 1,7 giây | 8,0 giây | 5,03 MB | 62 |
| Lần sau | 1,4 giây | 4,8 giây | 0,01 MB | 63 |

Nặng nhất là hai mô hình nhân vật (2,71 MB) và tranh sân (0,94 MB). Chạy lại: `node scripts/qa/do-tai.mjs`. Đây là máy ảo vẽ bằng CPU, không phải điện thoại.

## H6: thử nén một sân

Nhà thi đấu, 8 tranh, nén lại từ bản WebP đang dùng:

| Cách | Dung lượng | Độ giống thấp nhất (PSNR) |
|---|---|---|
| Đang dùng | 4,71 MB | |
| WebP 80 | 3,08 MB | 37,1 dB |
| AVIF 60 | 2,22 MB | 35,0 dB |
| AVIF 50 | 1,53 MB | 32,6 dB |

Từ trái sang: đang dùng, WebP 80, AVIF 60, AVIF 50.

![So chất lượng](anh/dot-09-nen-san.webp)

Mắt thường khó phân biệt AVIF 60 với bản đang dùng. **Chưa đổi tệp nào.** Nếu làm cho cả 11 sân, nên nén từ ảnh gốc 2K, và ước tính bớt khoảng nửa trong 28 MB tranh sân.

Vạch sân, người và bóng vẽ bằng 3D nên không bị ảnh hưởng bởi nén tranh.

## M2: tách mô-đun

Tách bảng tám nhân vật khỏi `index.html` sang `site/nhan-vat.mjs`, số liệu giữ nguyên. Ba trận mô phỏng cùng hạt giống cho kết quả giống hệt main v.203.

**Chưa kiểm:** cài APK lên điện thoại thật.

**Quay lui:** revert PR.
