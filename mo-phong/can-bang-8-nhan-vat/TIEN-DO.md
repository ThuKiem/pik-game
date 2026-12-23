# Kiểm thử cân bằng 8 nhân vật · tiến độ

Trung yêu cầu ngày 23/12/2026: "Chạy kiểm thử cân bằng cả 8 nhân vật". Đây là bước đánh giá:
**chưa sửa chỉ số trên main, chưa mở PR đổi cân bằng** cho tới khi Trung chọn phương án.
Nhánh làm việc: `claude/project-thread-5sonw9` (tách từ main acfc6a6, v.197). Tệp này cập nhật sau mỗi mốc.

## Cách chạy (cho AI làm tiếp)

1. Chrome không màn hình: `npx -y @puppeteer/browsers install chrome-headless-shell@148.0.7778.97`
   (bản `stable` và `npx playwright install` bị chặn mạng ở máy đám mây). Playwright có sẵn ở `/opt/node-tools/node_modules/playwright`.
2. Đặt biến rồi chạy từ gốc kho:
   ```
   export CHROME=<đường dẫn chrome-headless-shell> PLAYWRIGHT=/opt/node-tools/node_modules/playwright
   RULES=fast DIFF=hard OUT=ket-qua.jsonl SEED=11000 node scripts/mo-phong-nhan-vat.mjs 10 3 > /dev/null
   python3 mo-phong/can-bang-8-nhan-vat/tong-hop.py ket-qua.jsonl
   ```
   Xem `chay.sh` cho toàn bộ các đợt. 3 luồng là nhanh nhất trên máy 4 lõi (4 luồng chậm hơn).
3. Tốc độ: khoảng 8 trận/phút với luật Nhanh ở mức Khó. Trận luật Chuẩn ở Khó dài gấp đôi, có trận vượt giới hạn 60.000 bước.
4. Mô phỏng chẩn đoán (đếm cú đánh và cách ăn điểm theo từng bên): chép `site/` ra thư mục tạm,
   chạy `python3 mo-phong/can-bang-8-nhan-vat/diag-patch.py <thư mục tạm>/index.html`, rồi chạy script với `SITE=<thư mục tạm>`.
   Kết quả có thêm trường `dg` (s[0] là ghế người, s[1] là ghế máy).

## Đã sửa trên nhánh (chỉ phục vụ kiểm thử)

- `scripts/mo-phong-nhan-vat.mjs`: thêm `DIFF`, `RULES`, `DBL=1` (đánh đôi A+z1 đấu B+z2, đổi ghế ở chiều ngược lại), ghi thêm `kinds`, `grades`, `dg`.
- `site/index.html`: hook thử `window.__pik.sim` nhận `o.mate`, `o.ai2` để chọn đồng đội khi đánh đôi. Không đổi lối chơi.

## Cách đọc số

- Mỗi cặp đấu cả hai chiều cùng hạt giống: A ở ghế "người giả lập" đấu B ở ghế máy, rồi đổi lại. Cộng hai chiều để triệt lợi thế ghế.
- Người giả lập (testBot) bấm nút ngẫu nhiên trong khoảng -0,2 đến +0,1 giây quanh lúc chạm bóng.
  Khoảng Chuẩn ở Khó là 0,56 × win giây nên **chỉ số win gần như không có tác dụng trong mô phỏng**:
  Moon (win 1,4), Lan (1,2), Lynh và Minh (1,15) mạnh hơn thực tế đối với người chơi thật so với số ở đây.
- Kết quả cùng hạt giống không lặp lại hoàn toàn (còn nguồn ngẫu nhiên ngoài Math.random), nên dựa vào số đông.
- Lưu ý tên: khóa `truu` hiện tên Trung trong game, `lyn` là Hân, `ian` là Lynh, `kens` là Hưng.

## Các đợt chạy

| Đợt | Tệp kết quả | Cấu hình | Trạng thái |
|---|---|---|---|
| 0 | ket-qua/kho-chuan-nhanh-dot-dau.jsonl | Khó, xen kẽ Chuẩn/Nhanh, chỉ các cặp có Trung (truu) | Dừng ở 122 trận vì quá chậm |
| 1 | ket-qua/kho-nhanh.jsonl | Khó, luật Nhanh, đơn, 10 trận mỗi chiều mỗi cặp (560 trận), SEED 11000 | Đang chạy |
| 2 | ket-qua/vua-nhanh.jsonl | Vừa, Nhanh, đơn, 4 trận mỗi chiều (224 trận), SEED 7000 | Chưa chạy |
| 3 | ket-qua/pro-nhanh.jsonl | Pro, Nhanh, đơn, 4 trận mỗi chiều (224 trận), SEED 8000 | Chưa chạy |
| 4 | ket-qua/doi-kho-nhanh.jsonl | Khó, Nhanh, đánh đôi, 2 trận mỗi chiều (112 trận), SEED 9000 | Chưa chạy |

Bảng tạm mới nhất: `bang-tam.md`.

## Nhận định tạm (cập nhật dần)

- Su thắng khoảng 80% ở mức Khó, cả khi ở ghế người lẫn ghế máy: lệch lớn nhất.
  Giả thuyết: tốc độ 1,16 (cao nhất) và chiều cao 1,16 m làm ngưỡng Smash (`canSmash`: F.y > 1,15 × H/1,62) thấp hơn nhiều,
  nên Su đập được nhiều bóng hơn. Cần chạy tách riêng (Su tốc độ 1,0; ngưỡng Smash theo chiều cao chuẩn) để xác nhận.
- 7 nhân vật còn lại nằm trong khoảng 43–57%.

## Còn lại

1. Chạy hết đợt 1–4.
2. Chạy chẩn đoán và tách nguyên nhân cho Su (và nhân vật lệch khác nếu có).
3. Đề xuất mức chỉnh, chạy lại với chỉ số đề xuất (dùng `SITE=` bản sao đã sửa TRAIT), ghi bảng trước/sau.
4. Báo cáo cho Trung chọn phương án. Chỉ sau khi Trung chọn mới sửa TRAIT và mở PR.
