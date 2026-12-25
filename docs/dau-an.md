# Dấu ấn của vợt đặc biệt

Đợt 4 của kế hoạch vật phẩm đặc biệt (Trung duyệt 24/12/2026). **Đang tắt**: `DAU_AN_MO = false` trong `site/dau-an.mjs`, trận đấu chạy y như chưa có. Chỉ bật khi mô phỏng đạt mức cân bằng và Trung cho phép.

## Luật

- Bốn vợt có Dấu ấn: Vợt vàng, Thủ Khoa, Ba Mươi Ngày, Trắng Lưới.
- Trung bỏ ngày 25/12/2026: Dấu ấn của vợt World Tour, **Quen sân** và **Ngược dòng**. Vợt Phượng Hoàng vì vậy không có Dấu ấn.
- Mỗi vợt đặc biệt có một Dấu ấn, bật đúng một tình huống. Mỗi trận chỉ có một.
- LEGEND không có Dấu ấn riêng, chỉ mượn được của một trong bốn vợt trên khi đang có vợt đó.
- Chỉ khi đấu máy, gồm Giải đấu và World Tour. Đấu công bằng, online, Giải nhóm, xếp hạng, Học viện đều không có.
- Dấu ấn tính riêng, ngoài trần chỉ số 2% và 5%.
- Đạt cân bằng khi tỉ lệ thắng không tăng quá 5 điểm phần trăm so với bản tắt, chơi cùng hạt giống.

Tình huống và tác dụng: bảng `DAU_AN` trong `site/dau-an.mjs`.

## Nằm ở đâu

- `site/dau-an.mjs`: luật bật, hệ số nhân, số ô Hứng khởi thêm. Không chạm DOM.
- `site/index.html`: đối tượng `DA`, các hàm `daVao`, `daNhan`, `daO` báo diễn biến trận và nhân hệ số vào chỉ số của người chơi.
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

Quen sân và Ngược dòng cũng đã đo bằng người giả lập có nhịp tay: Quen sân (+10% ô vàng khi giao) không có tác dụng ở mức Khó, Ngược dòng (+8% khoảng Chuẩn) gần như không cảm nhận được. Trung quyết định bỏ cả hai.

Giới hạn: các số trên là người giả lập, không phải người thật.

## Còn thiếu trước khi mở

- Trung cho phép mở công tắc.
- Năm vợt mới, chỗ chọn Dấu ấn mượn, nhãn và hiệu ứng trong trận: xem [Năm vợt đặc biệt mới](vot-dac-biet.md).
