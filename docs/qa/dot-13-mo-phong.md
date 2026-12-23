# Đợt 13 · B1: 1.000 trận mô phỏng

Chạy trận thật của game trong Chrome trên GitHub (`mo-phong-1000.yml`), 960 trận thường và 40 ca đặc biệt. Mỗi trận có hạt giống riêng, chạy lại ra đúng cùng trận. Hai lần chạy đầu chỉ để sửa công cụ, số dưới đây là của lần cuối.

**Kết quả: 1.000/1.000 trận kết thúc. Không treo, không sập, không lỗi mã, không tỷ số sai luật.**

## Phát hiện

1. **Su quá mạnh, đã chỉnh ở #221 (đã gộp).** Vòng tròn 8 nhân vật ở mức Khó, đổi bên: Su thắng 93% (85 đến 97%). Lỗi có sẵn: trên bản đang chạy v.203 Su cũng thắng 24/28 trận. Nguyên nhân là tuyệt kỹ Net Dink, dùng khoảng 9 lần mỗi trận: bỏ chiêu này trên bản thử thì Su còn thắng 10/28 trận, 45% điểm. Đợt này không đổi chỉ số nào. Các bảng dưới là số **trước** khi chỉnh Su; gộp #221 xong cần chạy lại vòng tròn nhân vật.
2. **Trận chậm dần từ lúc Lynh được nạp, đã sửa.** Thư viện mô hình của Lynh làm trình duyệt bỏ tối ưu phép tính xương cho mọi nhân vật, kể cả khi Lynh không ra sân. Mỗi bước tính 2,5 đến 3,2 ms, nay 0,75 ms (đo trên máy ảo). Mười hai trận so trước và sau giống hệt từng pha.
3. **Trận luật Chuẩn mức Vừa dài:** trung bình 12 đến 13 phút, pha dài nhất 155 cú. Luật Nhanh khoảng 4 đến 7 phút.
4. **Mức Pro khó hẳn:** người giả lập thắng 3 đến 30%. Mức Dễ thắng 80 đến 100%.
5. **Giao trước không có lợi:** bên giao trước thắng 44% (40 đến 49%).
6. **Phong cách:** Vua bao sân thấp nhất, 54% điểm so với 55 đến 58%. Chênh nhỏ, giữ nguyên.
7. **Lỗi bếp:** 3 pha trong khoảng 25.000, do cả máy và người giả lập đều tránh bếp.

Số trong ngoặc là khoảng tin cậy 95%. Kết quả máy đấu máy không cho biết game vui hay người mới có thắng được không.


**máy đấu máy**

| Nhóm | Trận | Bên gần thắng | Điểm bên gần | Phút mỗi trận | Cú mỗi pha | Pha dài nhất |
|---|---|---|---|---|---|---|
| Dễ · đơn · Chuẩn | 30 | 73% (56–86) | 59% (54–63) | 9.4 | 5.7 | 31 |
| Dễ · đơn · Nhanh | 30 | 73% (56–86) | 55% (51–59) | 4.3 | 5.9 | 42 |
| Dễ · đôi · Chuẩn | 30 | 60% (42–75) | 54% (50–58) | 10.2 | 5.4 | 30 |
| Dễ · đôi · Nhanh | 30 | 33% (19–51) | 48% (44–52) | 4.1 | 5.1 | 33 |
| Vừa · đơn · Chuẩn | 30 | 27% (14–44) | 41% (37–45) | 13.2 | 17.0 | 155 |
| Vừa · đơn · Nhanh | 30 | 60% (42–75) | 50% (46–54) | 7.5 | 17.7 | 99 |
| Vừa · đôi · Chuẩn | 30 | 40% (25–58) | 45% (41–49) | 10.6 | 14.7 | 89 |
| Vừa · đôi · Nhanh | 30 | 60% (42–75) | 51% (47–56) | 5.9 | 13.9 | 95 |
| Khó · đơn · Chuẩn | 30 | 37% (22–54) | 43% (39–48) | 9.4 | 11.9 | 75 |
| Khó · đơn · Nhanh | 30 | 50% (33–67) | 52% (48–57) | 5.3 | 12.8 | 67 |
| Khó · đôi · Chuẩn | 30 | 73% (56–86) | 56% (52–61) | 10.1 | 11.9 | 79 |
| Khó · đôi · Nhanh | 30 | 43% (27–61) | 48% (44–52) | 5.3 | 12.1 | 74 |
| Pro · đơn · Chuẩn | 30 | 47% (30–64) | 48% (43–52) | 8.4 | 9.5 | 63 |
| Pro · đơn · Nhanh | 30 | 50% (33–67) | 50% (46–54) | 4.4 | 9.1 | 79 |
| Pro · đôi · Chuẩn | 30 | 50% (33–67) | 51% (47–55) | 8.9 | 11.4 | 72 |
| Pro · đôi · Nhanh | 30 | 40% (25–58) | 48% (44–52) | 5.0 | 11.5 | 55 |

**người giả lập đấu máy**

| Nhóm | Trận | Bên gần thắng | Điểm bên gần | Phút mỗi trận | Cú mỗi pha | Pha dài nhất |
|---|---|---|---|---|---|---|
| Dễ · đơn · Chuẩn | 30 | 100% (89–100) | 98% (96–99) | 4.0 | 8.6 | 52 |
| Dễ · đơn · Nhanh | 30 | 100% (89–100) | 91% (88–93) | 3.3 | 8.7 | 39 |
| Dễ · đôi · Chuẩn | 30 | 100% (89–100) | 80% (76–83) | 7.0 | 6.4 | 37 |
| Dễ · đôi · Nhanh | 30 | 80% (63–90) | 62% (58–66) | 4.3 | 6.8 | 44 |
| Vừa · đơn · Chuẩn | 30 | 87% (70–95) | 65% (60–69) | 12.4 | 15.0 | 128 |
| Vừa · đơn · Nhanh | 30 | 77% (59–88) | 57% (53–61) | 6.9 | 16.1 | 113 |
| Vừa · đôi · Chuẩn | 30 | 60% (42–75) | 55% (51–59) | 11.8 | 14.6 | 95 |
| Vừa · đôi · Nhanh | 30 | 57% (39–73) | 52% (48–56) | 6.7 | 14.9 | 118 |
| Khó · đơn · Chuẩn | 30 | 67% (49–81) | 55% (51–59) | 9.5 | 10.4 | 62 |
| Khó · đơn · Nhanh | 30 | 63% (46–78) | 53% (49–57) | 5.4 | 10.9 | 73 |
| Khó · đôi · Chuẩn | 30 | 53% (36–70) | 52% (48–57) | 9.3 | 11.7 | 68 |
| Khó · đôi · Nhanh | 30 | 50% (33–67) | 49% (45–53) | 5.2 | 11.5 | 63 |
| Pro · đơn · Chuẩn | 30 | 3% (1–17) | 29% (25–33) | 6.9 | 7.1 | 51 |
| Pro · đơn · Nhanh | 30 | 17% (7–34) | 39% (35–43) | 3.9 | 6.9 | 46 |
| Pro · đôi · Chuẩn | 30 | 30% (17–48) | 44% (40–49) | 8.5 | 10.1 | 66 |
| Pro · đôi · Nhanh | 30 | 27% (14–44) | 44% (40–48) | 4.8 | 10.5 | 50 |

**Bên giao trước thắng (máy đấu máy)**: 44% (40–49)


**Nhân vật (máy đấu máy, đánh đơn)**

| Nhân vật | Trận | Thắng | Điểm |
|---|---|---|---|
| moon | 84 | 42% (32–52) | 47% (45–50) |
| truu | 36 | 50% (34–66) | 50% (46–54) |
| lyn | 84 | 64% (54–74) | 53% (51–56) |
| su | 36 | 69% (53–82) | 58% (54–62) |
| ian | 84 | 37% (27–48) | 47% (45–50) |
| kens | 36 | 39% (25–55) | 46% (42–50) |
| minh | 84 | 50% (40–60) | 50% (48–53) |
| lan | 36 | 58% (42–73) | 51% (48–55) |

**Phong cách (người giả lập)**

| Phong cách | Trận | Thắng | Điểm |
|---|---|---|---|
| allcourt | 120 | 66% (57–74) | 57% (55–59) |
| banger | 120 | 59% (50–68) | 55% (53–58) |
| dinker | 120 | 66% (57–74) | 58% (56–60) |
| speedster | 120 | 52% (43–60) | 54% (52–56) |

**Lý do kết thúc pha**

| Lý do | Pha | Tỷ lệ |
|---|---|---|
| Ra ngoài | 10132 | 40.0% |
| Bóng nảy # lần | 7372 | 29.1% |
| Chạm lưới | 6113 | 24.1% |
| Lỗi | 710 | 2.8% |
| Trúng người | 534 | 2.1% |
| Giao hỏng | 454 | 1.8% |
| Vô lê trong vùng bếp | 3 | 0.0% |

**40 ca đặc biệt**

| Ca | Trận | Bên gần thắng | Điểm bên gần | Phút mỗi trận | Cú mỗi pha | Pha dài nhất |
|---|---|---|---|---|---|---|
| Bắt đầu từ 10–10 | 10 | 50% (24–76) | 50% (44–56) | 1.2 | 7.2 | 21 |
| Tranh bóng giữa sân, đôi | 10 | 10% (2–40) | 32% (25–40) | 6.6 | 10.8 | 56 |
| Chuỗi Dink | 10 | 50% (24–76) | 51% (44–58) | 4.3 | 7.3 | 24 |
| Đối đầu phong cách | 10 | 70% (40–89) | 56% (48–63) | 5.2 | 11.4 | 50 |

**Vòng tròn 8 nhân vật (mỗi cặp đổi bên, mức Khó)**: 331 trận

| Nhân vật | Trận | Thắng | Điểm |
|---|---|---|---|
| moon | 83 | 43% (33–54) | 48% (46–51) |
| truu | 81 | 42% (32–53) | 46% (43–48) |
| lyn | 83 | 53% (42–63) | 51% (49–54) |
| su | 83 | 93% (85–97) | 69% (67–72) |
| ian | 83 | 42% (32–53) | 45% (43–48) |
| kens | 82 | 43% (33–53) | 48% (45–50) |
| minh | 83 | 43% (33–54) | 48% (45–50) |
| lan | 84 | 40% (31–51) | 47% (44–49) |
