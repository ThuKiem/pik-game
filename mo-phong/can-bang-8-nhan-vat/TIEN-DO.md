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
| 1 | ket-qua/kho-nhanh.jsonl | Khó, luật Nhanh, đơn, 10 trận mỗi chiều mỗi cặp (560 trận), SEED 11000 | Xong |
| 1b | ket-qua/tach-su-*.jsonl | Khó, Nhanh, chỉ cặp có Su, 4 trận mỗi chiều (56 trận mỗi bản), SEED 21000, bản chẩn đoán: goc (nguyên bản), susp (Su tốc độ 1,0), suh (Su cao 1,62 m), sudk (bỏ Dink thấp luôn bật của Su) | Đang chạy |
| 2 | ket-qua/vua-nhanh.jsonl | Vừa, Nhanh, đơn, 4 trận mỗi chiều (224 trận), SEED 7000 | Xong |
| 3 | ket-qua/pro-nhanh.jsonl | Pro, Nhanh, đơn, 4 trận mỗi chiều (224 trận), SEED 8000 | Xong: máy thắng người giả lập 223/224, không so được nhân vật |
| 4 | ket-qua/doi-kho-nhanh.jsonl | Khó, Nhanh, đánh đôi, 2 trận mỗi chiều (112 trận), SEED 9000 | Xong |
| 5 | ket-qua/kiem-*.jsonl | Kiểm lại phương án ndS3 và ndP20 bằng hạt giống mới (Khó 31000, Vừa 32000) | Xong |

Bảng tạm mới nhất: `bang-tam.md`.

## Nhận định tạm (cập nhật dần)

- Khó (560 trận): Su thắng 83% (±6), ăn 59,4% số điểm, ở ghế người 81%, ghế máy 84%. 7 người còn lại 39–48% vì cùng thua Su.
  Bỏ các trận có Su: Hưng 55%, Moon 52%, Trung 52%, Hân 51%, Lynh 48%, Lan 48%, Minh 43%; tỉ lệ điểm cả 7 người 49–51%.
- Chẩn đoán Su (tach-su-goc): 31% số điểm Su ăn là cú Dink của Su mà đối thủ không đỡ được (đối thủ gần như không có loại điểm này).
  Nguyên nhân tìm thấy trong mã: dòng `if(kind==='dink'&&A.T.sp==='lowdink'){T*=.94;w=-28}` áp cho **mọi** cú Dink của Su,
  không chỉ cú đặc biệt Net Dink (cú đặc biệt có riêng ở nhánh spReady). Tức là Su có Dink nhanh hơn 6% và xoáy ngược mạnh, nảy thấp ở mọi pha.
- Kết quả tách (cặp có Su, 56 trận mỗi bản, cùng hạt giống): nguyên bản Su thắng 50/56; tốc độ 1,0: 48/56; cao 1,62 m: 45/56;
  bỏ dòng Dink luôn bật: 47/56, tỉ lệ điểm không đổi (60,6%). **Không phải tốc độ, chiều cao hay dòng Dink luôn bật.**
- Đánh dấu cú đặc biệt (dấu * trong `won`): 32,7% điểm Su ăn là cú Net Dink đặc biệt không bị đỡ, thêm 8,1% là Drop đặc biệt.
  Net Dink thành điểm ngay 65% số lần dùng; chiêu của người khác: Thunder 6%, Perfect 4%, Flash 28%, Speed Up 29%.
  Net Dink hiện: `tz=K*(.35..0.6)`, `T*=.9`, xoáy `w=-45`, qua lưới chỉ 3,5 cm (`clr=.035`) nên gần như không đỡ được.
- Cơ chế: hàm tính điểm chạm bóng của người nhận chỉ tìm cú đánh sau nảy khi bóng nảy lên tới ≥ 0,25–0,3 m
  (`c1`/`c2` trong khối "groundstroke: first chance..."). Net Dink xoáy -45 nảy thấp hơn mức đó nên người nhận không có điểm chạm và đứng nhìn.
  Đây là ngưỡng cứng nên chỉnh thông số cho kết quả kiểu bật/tắt.
- Thử trên cặp có Su (Khó, Nhanh; tệp tach-su-*.jsonl, đọc bằng ty-le-chieu-su.py):
  | Bản | Su thắng | Điểm Su | Net Dink thành điểm ngay |
  |---|---|---|---|
  | nguyên bản | 82% | 60,2% | 64% |
  | không có chiêu (sunosp) | 32% | 45,7% | – |
  | A: clr .07, w -30, rơi xa hơn | 29% | 44,1% | 0% |
  | C: chỉ clr .05 | 89% | 60,6% | 62% |
  | D: chỉ w -35 | 39% | 48,2% | 0% |
  | E: chỉ rơi xa hơn (K*.45..0.7) | 89% | 60,2% | 69% |
  | F: chỉ w -40 | 86% | 59,1% | 62% |
  | P: w -45 40% số lần, còn lại -30 | 71% | 55,2% | 22% |
- Đã thử thêm: P20 60%, P15 60%, S (w -35, tầm với .98, lực .92) 57%, S2 (.96/.90) 37%.
- Kiểm lại hạt giống mới: S3 (w -35, tầm với .97, lực .91) Khó 50%, Vừa 33%; P20 Khó 45%, Vừa 50%.
- **Báo cáo đầy đủ và các phương án: BAO-CAO.md.** Đang chờ Trung chọn phương án.
- Vừa (224 trận): Su 77%, còn lại 36–55% (Hưng 36%, Trung 41%).

## Trung đã chọn (23/12, 12:53 giờ VN): "Nảy thấp 20% số lần"

- Đã sửa trên nhánh này (đã ghép main tới #203): chiêu lowdink `w=Math.random()<.2?-45:-30`, mô tả chiêu Net Dink mới.
  Dòng Dink luôn bật của Su giữ nguyên (thử bỏ không đổi kết quả).
- Đang chạy kiểm lại trên bản đã sửa: ket-qua/sau-kho.jsonl (Khó, Nhanh, 6 trận mỗi chiều, 336 trận, SEED 41000),
  ket-qua/sau-vua.jsonl (Vừa, Nhanh, 4 trận mỗi chiều, 224 trận, SEED 42000). Bản chạy là site/ đã sửa + diag-patch.
- Xong: Khó sau sửa 45–55% (Su 49%), Vừa sau sửa 41–61% (Su 59%). PR 221 mở, appVer v.221, CI xanh. Chờ Trung gộp.

## Còn lại

1. (xong) Trung chọn phương án.
2. Sau khi chọn: sửa dòng chiêu lowdink trên một nhánh mới từ main, mở PR (appVer = số PR), chạy lại vòng tròn Khó và Vừa để xác nhận.
