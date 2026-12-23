# Báo cáo kiểm thử cân bằng 8 nhân vật PIK! (23/12/2026)

Bản kiểm: main acfc6a6 (v.197). Chưa đổi chỉ số trên main. Nhánh: `claude/project-thread-5sonw9`, thư mục `mo-phong/can-bang-8-nhan-vat/`.

## Kết luận

- **Su mạnh bất thường**: thắng 83% ở Khó, 77% ở Vừa, 82% ở đánh đôi Khó.
- **7 nhân vật còn lại cân**: bỏ các trận có Su, ở Khó họ thắng 43–55%, tỉ lệ ăn điểm 49–51%; ở Vừa 42–58%, ăn điểm 48–53%.
- Nguyên nhân không nằm ở chỉ số Su (tầm với, tốc độ, lực, chiều cao) mà ở **chiêu Net Dink**: bóng nảy thấp dưới 25 cm,
  người nhận không có điểm chạm bóng nên đứng nhìn. Net Dink thành điểm ngay 64% số lần dùng; chiêu của người khác 2–28%.
  Bỏ hẳn chiêu thì Su chỉ còn thắng 32%.
- Đề xuất: **Net Dink nảy rất thấp 20% số lần, còn lại là Dink xoáy thường (w -30)**, giữ nguyên chỉ số gốc của Su.
  Su về 45–60% ở Khó (hai đợt hạt giống, trung bình khoảng 52%) và 50% ở Vừa.

## Cách chạy

- Dùng chính trận trong `site/index.html` qua `window.__pik.sim` (Chromium không màn hình), không viết lại luật.
  Script: `scripts/mo-phong-nhan-vat.mjs`. Mỗi cặp đấu hai chiều cùng hạt giống: A ở ghế người giả lập đấu B ở ghế máy, rồi đổi lại.
- Luật Nhanh (tính điểm mọi pha) để đủ số trận; trận luật Chuẩn ở Khó dài gấp đôi. Đơn, lối chơi Toàn diện, vợt Cân bằng, không đồ.
- Giới hạn: người giả lập bấm nút lệch -0,2 đến +0,1 giây nên chỉ số `win` (khoảng Chuẩn) gần như không có tác dụng.
  Moon (win 1,4), Lan (1,2), Lynh và Minh (1,15) mạnh hơn số ở đây khi người thật chơi.
  Ở Pro, máy thắng người giả lập 223/224 trận nên không so được nhân vật. Kết quả bot đấu bot chỉ để tìm lệch lớn.

## Tỉ lệ thắng (đơn, luật Nhanh)

| Nhân vật | Khó (140 trận/người) | Vừa (56) | Đôi Khó (28) | Khó, bỏ trận gặp Su | Ăn điểm ở Khó |
|---|---|---|---|---|---|
| Su | **83%** | **77%** | **82%** | – | 59,4% |
| Moon | 48% | 48% | 36% | 52% | 48,4% |
| Hân | 47% | 55% | 64% | 51% | 48,0% |
| Hưng | 47% | 36% | 36% | 55% | 48,6% |
| Trung | 46% | 41% | 43% | 52% | 49,3% |
| Lan | 46% | 46% | 39% | 48% | 49,5% |
| Lynh | 44% | 48% | 43% | 48% | 48,7% |
| Minh | 39% | 48% | 57% | 43% | 48,4% |

Sai số 95%: khoảng ±8 điểm % ở cột Khó, ±13 ở Vừa, ±18 ở Đôi. Đôi: mỗi bên có một đồng đội đổi theo trận (có khi là Su).

Từng cặp ở Khó (tỉ lệ thắng % của hàng trước cột, 20 trận mỗi cặp):

| | Trung | Moon | Hân | Su | Lynh | Hưng | Minh | Lan |
|---|---|---|---|---|---|---|---|---|
| Trung | — | 45 | 60 | 15 | 60 | 45 | 40 | 60 |
| Moon | 55 | — | 50 | 20 | 50 | 40 | 70 | 50 |
| Hân | 40 | 50 | — | 25 | 60 | 45 | 60 | 50 |
| Su | 85 | 80 | 75 | — | 80 | 100 | 90 | 70 |
| Lynh | 40 | 50 | 40 | 20 | — | 45 | 70 | 45 |
| Hưng | 55 | 60 | 55 | 0 | 55 | — | 45 | 60 |
| Minh | 60 | 30 | 40 | 10 | 30 | 55 | — | 45 |
| Lan | 40 | 50 | 50 | 30 | 55 | 40 | 55 | — |

Bảng Vừa, Pro, Đôi đầy đủ: `bang-tam.md`. Kết quả thô từng trận: `ket-qua/*.jsonl`.

## Vì sao Su mạnh

Thử tách trên các cặp có Su (Khó, 56 trận mỗi bản, cùng hạt giống):

| Bản thử | Su thắng | Su ăn điểm | Net Dink thành điểm ngay |
|---|---|---|---|
| Nguyên bản | 82% | 60,2% | 64% |
| Tốc độ 1,16 → 1,0 | 86% | 59,7% | – |
| Cao 1,16 m → 1,62 m | 80% | 58,6% | – |
| Bỏ dòng Dink luôn bật (xem dưới) | 84% | 60,6% | – |
| Bỏ hẳn chiêu Net Dink | 32% | 45,7% | – |

- 33% số điểm Su ăn là cú Net Dink không bị đỡ, thêm 8% là Drop đặc biệt.
- Cơ chế: khi tìm điểm chạm sau nảy, người nhận chỉ đánh được bóng nảy lên ít nhất khoảng 0,25–0,3 m.
  Net Dink xoáy ngược -45 nảy thấp hơn mức đó. Đây là ngưỡng cứng: xoáy -40 vẫn thành điểm 62%, xoáy -35 thì 0%.
  Độ cao qua lưới và điểm rơi gần như không ảnh hưởng.
- Chiêu người khác thành điểm ngay: Hân 28%, Minh 27%, Lynh 26%, Lan 23%, Trung 6%, Moon 4%, Hưng 2%.
- Phát hiện phụ: dòng `if(kind==='dink'&&A.T.sp==='lowdink'){T*=.94;w=-28}` làm **mọi** cú Dink của Su nhanh và xoáy hơn,
  trong khi mô tả chiêu nói chỉ khi đầy Hứng khởi. Thử bỏ dòng này không đổi kết quả, nên có thể giữ hoặc bỏ cho khớp mô tả.

## Các phương án

| Phương án | Thay đổi | Su ở Khó | Su ở Vừa | Ghi chú |
|---|---|---|---|---|
| **1. Net Dink nảy rất thấp 20% số lần (đề xuất)** | Trong chiêu lowdink: `w=Math.random()<.2?-45:-30` | 60% và 45% (hai đợt, 98 trận), ăn điểm 49–52% | 50%, ăn điểm 49,4% | Giữ chất "Dink khó đỡ"; chỉ số Su giữ nguyên |
| 2. Net Dink thường + tăng chỉ số Su | `w=-35`; Su tầm với .92 → .97, lực .86 → .91 | 50%, ăn điểm 49,0% | 33%, ăn điểm 45,5% | Không còn may rủi, nhưng lệch giữa hai mức |
| Đã loại | Nảy thấp 40% số lần | 71% | – | Vẫn mạnh |
| Đã loại | Net Dink thường + tầm với .98, lực .92 / .96, .90 | 57% / 37% | – | Rất nhạy |

Nếu chọn phương án 1, mô tả chiêu nên sửa cho đúng, ví dụ: "Đầy Hứng khởi thì cú Giữ bóng kế tiếp là quả Dink sát lưới, nảy thấp, đôi khi thấp tới mức không đỡ nổi."

## Việc tiếp theo khi anh chọn

1. Sửa dòng chiêu lowdink trong `site/index.html` (và mô tả, thanh chỉ số nếu chọn phương án 2), mở PR có số phiên bản mới.
2. Chạy lại vòng tròn 8 nhân vật ở Khó (560 trận) và Vừa trên bản đã sửa để xác nhận.

## Sau khi sửa (Trung chọn phương án 1 ngày 23/12, PR 221)

Bản đã sửa: `w=Math.random()<.2?-45:-30` trong chiêu lowdink, mô tả chiêu mới. Hạt giống mới (Khó 41000, Vừa 42000).

| Nhân vật | Khó trước (560) | Khó sau (336) | Vừa trước (224) | Vừa sau (224) |
|---|---|---|---|---|
| Su | 83% | 49% | 77% | 59% |
| Hân | 47% | 55% | 55% | 57% |
| Lan | 46% | 54% | 46% | 61% |
| Moon | 48% | 51% | 48% | 43% |
| Minh | 39% | 51% | 48% | 46% |
| Trung | 46% | 50% | 41% | 48% |
| Hưng | 47% | 45% | 36% | 45% |
| Lynh | 44% | 45% | 48% | 41% |

Tỉ lệ ăn điểm sau sửa: Khó 49,4–50,7%, Vừa 47,5–53,1%. Sai số 95% khoảng ±11 (Khó) và ±13 (Vừa) điểm %.
Bảng cặp đầy đủ: `bang-sau-sua.md`.
