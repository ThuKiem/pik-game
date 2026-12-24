# Dấu ấn của vợt đặc biệt

Đợt 4 của kế hoạch vật phẩm đặc biệt (Trung duyệt 24/12/2026). **Đang tắt**: `DAU_AN_MO = false` trong `site/dau-an.mjs`, trận đấu chạy y như chưa có. Chỉ bật khi mô phỏng đạt mức cân bằng và Trung cho phép.

## Luật

- Mỗi vợt đặc biệt có một Dấu ấn, bật đúng một tình huống. Mỗi trận chỉ có một.
- Chỉ khi đấu máy, gồm Giải đấu và World Tour. Đấu công bằng, online, Giải nhóm, xếp hạng, Học viện đều không có.
- Dấu ấn tính riêng, ngoài trần chỉ số 2% và 5%.
- Đạt cân bằng khi tỉ lệ thắng không tăng quá 5 điểm phần trăm so với bản tắt, chơi cùng hạt giống.

Mười hai Dấu ấn, tình huống và tác dụng: bảng `DAU_AN` trong `site/dau-an.mjs`.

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

Bốn đợt đo, mỗi đợt dưới 30 phút. Chín Dấu ấn đo được đều đạt: tỉ lệ thắng không tăng quá 5 điểm phần trăm, kể cả tính tới sai số 95%. Không Dấu ấn nào phải chỉnh số.

| Dấu ấn | Số cặp trận | Tỉ lệ thắng đổi (điểm %) | Mức cao nhất có thể | Kết luận |
|---|---|---|---|---|
| Bản lĩnh | 370 | -1,4 ± 2,0 | +0,7 | Đạt |
| Khởi động | 528 | -1,3 ± 4,2 | +2,9 | Đạt |
| Đồng đội | 927 | +0,7 ± 2,4 | +3,2 | Đạt |
| Tay êm | 512 | -0,3 ± 4,5 | +4,2 | Đạt |
| Lấy đà | 504 | -1,0 ± 3,3 | +2,2 | Đạt |
| Sân nhà | 482 | -2,4 ± 4,9 | +2,5 | Đạt |
| Bài bản | 445 | -4,1 ± 5,0 | +0,9 | Đạt |
| Bền pha | 420 | -2,6 ± 4,7 | +2,0 | Đạt |
| Chốt hạ | 264 | +0,8 ± 2,1 | +2,8 | Đạt |
| Quen sân | 153 | không đo được | | Cần người thật thử |
| Ngược dòng | 301 | không đo được | | Cần người thật thử |
| Đa tài (LEGEND) | | mượn của vợt khác | | Theo Dấu ấn được mượn |

Số cặp trận mỗi Dấu ấn từ 264 tới 927, ít hơn mốc 1.000 trong kế hoạch; sai số đã đủ nhỏ để kết luận nên không đo thêm. Người giả lập bấm nút, chưa biết khai thác Dấu ấn, nên người thật có thể được lợi nhiều hơn các số trên: vẫn cần chơi thử trước khi mở.

Giới hạn: người giả lập bấm nút ngẫu nhiên nên gần như không phản ứng với Khoảng Chuẩn. **Ngược dòng** và một phần **Quen sân** cần người thật thử.

## Còn thiếu trước khi mở

- Hình và cách nhận năm vợt mới: LEGEND, Phượng Hoàng, Thủ Khoa, Ba Mươi Ngày, Trắng Lưới.
- Màn chọn Dấu ấn mượn cho vợt LEGEND.
- Câu báo và hiệu ứng khi Dấu ấn bật trong trận.
