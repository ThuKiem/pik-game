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

Giới hạn: người giả lập bấm nút ngẫu nhiên nên gần như không phản ứng với Khoảng Chuẩn. **Ngược dòng** và một phần **Quen sân** cần người thật thử.

## Còn thiếu trước khi mở

- Hiệu ứng riêng của từng vợt lúc ghi điểm và lúc thắng trận (kế hoạch, mục Vật phẩm từ giải đấu và thành tựu). Hiện mới có nhãn báo Dấu ấn đang bật.
- Người thật thử Ngược dòng và Quen sân.

Năm vợt mới, chỗ chọn Dấu ấn mượn và nhãn trong trận: xem [Năm vợt đặc biệt mới](vot-dac-biet.md).
