# Dấu ấn của vợt đặc biệt

Đợt 4 của kế hoạch vật phẩm đặc biệt (Trung duyệt 24/12/2026). **Đang tắt**: `DAU_AN_MO = false` trong `site/dau-an.mjs`, trận đấu chạy y như chưa có. Chỉ bật khi mô phỏng đạt mức cân bằng và Trung cho phép.

## Luật

- Sáu vợt có Dấu ấn: Vợt vàng và năm vợt đặc biệt ở #272. **Vợt World Tour không có Dấu ấn** (Trung chốt 25/12/2026).
- Mỗi vợt đặc biệt có một Dấu ấn, bật đúng một tình huống. Mỗi trận chỉ có một.
- LEGEND có sẵn Quen sân, hoặc mượn Dấu ấn của một vợt đặc biệt khác đang có.
- Chỉ khi đấu máy, gồm Giải đấu và World Tour. Đấu công bằng, online, Giải nhóm, xếp hạng, Học viện đều không có.
- Dấu ấn tính riêng, ngoài trần chỉ số 2% và 5%.
- Đạt cân bằng khi tỉ lệ thắng không tăng quá 5 điểm phần trăm so với bản tắt, chơi cùng hạt giống.

Sáu Dấu ấn, tình huống và tác dụng: bảng `DAU_AN` trong `site/dau-an.mjs`.

## Nằm ở đâu

- `site/dau-an.mjs`: luật bật, hệ số nhân, số ô Hứng khởi thêm. Không chạm DOM.
- `site/index.html`: đối tượng `DA`, các hàm `daVao`, `daNhan`, `daO` báo diễn biến trận và nhân hệ số vào chỉ số của người chơi. Ô vàng khi giao bóng lấy qua `oVang()`.
- `src/dau-an.test.mjs`: từng Dấu ấn bật đúng lúc.

## Đo cân bằng

```
node scripts/tu-do/can-bang-dau-an.mjs chay ra.jsonl 0 1000 2 25
node scripts/tu-do/can-bang-dau-an.mjs bao-cao ra.jsonl
```

Mỗi trận chơi lại cùng hạt giống với từng Dấu ấn trên trang mới, nên hai trận chỉ khác nhau từ lúc Dấu ấn bật. GitHub Actions `Đo Dấu ấn` chạy 16 phần song song, mỗi đợt tối đa 30 phút, mỗi lần là hạt giống mới.

### Kết quả 25/12/2026

Mỗi đợt đo dưới 30 phút. Đạt khi tỉ lệ thắng không tăng quá 5 điểm phần trăm.

| Dấu ấn | Vợt | Số cặp trận | Tỉ lệ thắng đổi (điểm %) | Kết luận |
|---|---|---|---|---|
| Bản lĩnh | Vợt vàng | 370 | -1,4 ± 2,0 | Đạt |
| Bài bản | Thủ Khoa | 445 | -4,1 ± 5,0 | Đạt |
| Bền pha | Ba Mươi Ngày | 420 | -2,6 ± 4,7 | Đạt |
| Chốt hạ | Trắng Lưới | 264 | +0,8 ± 2,1 | Đạt |
| Quen sân +10% | LEGEND | 366 | +2,5 ± 2,3 | Đạt tính chung, chỉ có tác dụng ở mức Pro |
| Ngược dòng +8% | Phượng Hoàng | 539 | -2,0 ± 2,3 | Đạt, gần như không cảm nhận được |

### Chơi thử Quen sân và Ngược dòng

Người giả lập cũ nhả nút không theo nhịp nên không đo được hai Dấu ấn này. Bộ đo mới (`choi-thu-dau-an.mjs`) nhả nút lệch như tay người, ba mức: mới chơi, quen tay, giỏi. Có thêm bài chơi trọn trận bằng năm nút trên màn hình (`choi-tay-dau-an.mjs`, ở #272).

**Quen sân cần #294 mới có tác dụng.** Trước #294, thả trúng hay trượt ô vàng đều như nhau nên nới ô vàng không đổi gì. Bảng Quen sân đo trên bản đã có #294.

| Quen sân | Giao đúng nhịp | Giao hỏng | Tỉ lệ thắng đổi (điểm %) |
|---|---|---|---|
| Khó, cả ba tay, +10% | không đổi | không đổi | 0 |
| Pro, mới chơi, +10% | 42,8% → 49,4% | 20,2% → 18,9% | +1,6 ± 5,3 |
| Pro, quen tay, +10% | 59,8% → 68,6% | 17,2% → 12,8% | +13,1 ± 11,7 |
| Pro, giỏi, +10% | 85,0% → 91,7% | 7,0% → 5,4% | 0,0 ± 4,7 |
| Khó, mới chơi, +15% | 67,3% → 72,9% | 9,5% → 8,3% | 0 |
| Khó, quen tay, +15% | 83,3% → 87,1% | 5,9% → 5,2% | 0 |
| Pro, +15% | như +10% | như +10% | như +10% |

Ở mức Khó, +10% không đổi gì vì game tính nhịp theo từng khung hình. Ở 60 hình/giây, phần nới thêm nhỏ hơn một khung nên không có khung nào rơi vào đó. Từ khoảng +12% trở lên mới được thêm một khung mỗi bên.

| Ngược dòng (bắt đầu lúc bị dẫn 2–5) | Đánh đúng nhịp, chung | Pro, mới chơi | Tỉ lệ thắng đổi (điểm %) |
|---|---|---|---|
| +8% (539 cặp, đo trước #294) | 95,5% → 95,8% | 80,6% → 81,9% | -2,0 ± 2,3 |
| +20% (353 cặp, đo với #294) | 95,9% → 96,4% | 82,2% → 86,0% | +0,3 ± 2,5 |

Giới hạn: vẫn là nhịp tay giả lập, không thay được cảm giác của người thật. Mỗi nhóm nhỏ chỉ khoảng 60 cặp trận nên sai số còn lớn. Bản +15% và +20% đo bằng nhánh thử riêng, trong mã hiện vẫn là +10% và +8%.

## Còn thiếu trước khi mở

- Trung chốt mức nới của Quen sân (+10% hay +15%) và Ngược dòng (+8% hay +20%).
- Gộp #294 trước, nếu không Quen sân không có tác dụng.
- Năm vợt mới, chỗ chọn Dấu ấn mượn, nhãn và hiệu ứng trong trận: xem [Năm vợt đặc biệt mới](vot-dac-biet.md).
