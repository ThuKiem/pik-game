# Mr.Pick • cân bằng và bàn giao

**26/12, v.321:** Camille thay chỗ trong danh sách chọn. Mr.Pick thành nhân vật ẩn, ai đang dùng thì giữ. Chỉ số không đổi, tệp chuyển sang `site/an/`. Xem [nhan-vat-an.md](nhan-vat-an.md).

**24/12, v.249 — đã vào game.** Mr.Pick có mô hình 3D, tranh 2D và chiêu Soft Reset thật. Nguồn: [mau/mr-pick](../mau/mr-pick/README.md).

Đo lại bằng mô hình thật (tay dài hơn bản sao Minh, điểm chạm vợt khác), mức Khó, đảo vai, luật Chuẩn và Nhanh. [Bảng đầy đủ của E-20](mr-pick-that.md), dữ liệu cả hai bộ ở `mr-pick-that.jsonl`:

| Bộ | Tầm với / tốc độ / lực / Chuẩn | Đơn | Đôi | Pha thắng đơn / đôi |
|---|---|---:|---:|---:|
| D-20 | 1,08 / 1,00 / 1,00 / 1,35 | 137/320 (42,8%) | 155/320 (48,4%) | 48,7% / 49,7% |
| **E-20, dùng trong game** | 1,10 / 1,02 / 1,01 / 1,40 | 330/640 (51,6%) | 332/640 (51,9%) | 50,3% / 50,2% |

Với mô hình thật, D-20 yếu hơn mục tiêu 48–52% ở trận đơn nên tôi nâng nhẹ thành E-20. E gồm 640 trận cùng lịch với D và 640 trận seed mới (đơn 178/320, đôi 161/320). Sai số 95% của tỷ lệ thắng ở 640 trận là ±3,9 điểm phần trăm. Mới đo ở mức Khó, chưa có dữ liệu người thật.

```sh
THAT=40 PICK=E-20 SEED=110000 WORKERS=2 OUT=/tmp/e.jsonl PLAYWRIGHT=<thư mục> CHROME=<đường dẫn> node scripts/mr-pick.mjs
node scripts/mr-pick-report.mjs /tmp/e.jsonl
```

Chế độ này chỉ cập nhật tư thế gần lúc chạm bóng như các đợt trước. Dữ liệu cũ bên dưới chạy với bản sao Minh, muốn chạy lại đúng lịch thì lấy script ở commit 202cc77.

**Trước khi có mô hình** — [832 trận xác nhận D-20](mr-pick-fresh.md) đã xong. Đơn 190/384 (49,5%), đôi 233/448 (52,009%), tổng 423/832 (50,8%). Đôi gặp Lynh 32/56, Lan 28/56. Đã kiểm 416 cặp đảo vai, lịch đồng đội, 12/12 kiểm thử nền và chạy lại báo còn 0 trận. Giữ D-20 làm mốc dựng thử 3D, chưa phát hành. Mốc tiếp theo là thay bản sao Minh bằng mô hình Mr.Pick và kiểm tra lại tiếp xúc vợt với hoạt ảnh đầy đủ. Các mục bên dưới ghi lịch sử đợt trước. Khi chạy lại lịch cũ hãy dùng PowerShell mới, không đặt FRESH.
**Đã xong 2.000 trận chính, 704 trận bổ sung và 32 lượt đối chiếu đủ hoạt ảnh. Đề xuất D-20 cho bản thử. Chưa khóa chỉ số.** Nhánh codex/mr-pick, gốc 10a6367. Không sửa site, chưa phát hành. [Mẫu 09 đã duyệt](mr-pick.png) • [Kết quả chính](mr-pick-report.md) • [So sánh D với C](mr-pick-d.md).

| Cấu hình | Đơn | Đôi | Pha thắng đơn / đôi |
|---|---:|---:|---:|
| C-20 | 171/384 (44,5%) | 156/320 (48,8%) | 49,1% / 50,1% |
| D-20 | 191/384 (49,7%) | 168/320 (52,5%) | 49,6% / 50,4% |

D dùng reach 1,08, speed 1,00, power 1,00, win 1,35 và Soft Reset mức 20. Tổng 359/704 trận thắng (51,0%). C từng thắng 27/54 ở mẫu sàng lọc mức 20 nhưng thấp hơn mục tiêu trong bộ xác nhận. D tăng speed từ 0,93 và power từ 0,98, cải thiện kết quả trước Hân từ 15 lên 21/48. Không thể tách riêng hai tác động. D được chọn sau khi xem một phần kết quả C và dùng lại lịch C, nên cần xác nhận độc lập.

## Bước tiếp theo

- Đánh đôi D cao hơn mục tiêu 48–52% đúng 0,5 điểm phần trăm. Đội gặp Lynh thắng 27/40, gặp Lan thắng 14/40 (tính theo phía Mr.Pick). Đây là mẫu nhỏ, còn phụ thuộc đồng đội. Thử lại D với seed mới, cân bằng đồng đội và vị trí, nhất là hai nhóm này, trước khi chỉnh tiếp. Dữ liệu hiện có chỉ ở mức Khó.
- Dùng bộ seed mới bằng cách thay 30000 ở lịch xác nhận trong bản riêng của script và đặt OUT mới. Giữ nguyên dữ liệu gốc. Tệp báo cáo so cặp yêu cầu lịch C và D trùng nhau.
- Máy chủ thử nạp riêng bản sao Minh cao 1,71 m. Chế độ đủ hoạt ảnh và nhanh trùng bên thắng 7/16 lượt C và 8/16 lượt D. Không dùng kết quả nhanh để dự đoán từng trận hay trải nghiệm người chơi. Khi thay mô hình, kiểm tra lại tầm vợt và tiếp xúc với hoạt ảnh đầy đủ.
- Đạt 12/12 kiểm thử nền trước và sau. Hai bộ chính chạy lại đều báo còn 0 trận. Đã kiểm khóa trùng, cặp đảo chiều, số pha, đội hình, seed và lịch đấu. Loại lượt thăm dò có lỗi khởi tạo trước khi lấy số. Trình chạy mới chờ mpReady, chỉ cho trang tải từ localhost. 

## Tái tạo báo cáo hoặc tiếp tục phần bị ngắt

Từ gốc repo, dùng Node và PowerShell 7. Đọc số liệu đã lưu không cần Chrome.

```powershell
node --test src/game.test.cjs
node scripts/mr-pick-report.mjs docs/mr-pick.jsonl docs/mr-pick-full.jsonl | Set-Content -Encoding utf8 docs/mr-pick-report.md
node scripts/mr-pick-report.mjs docs/mr-pick-d.jsonl docs/mr-pick-d-full.jsonl | Set-Content -Encoding utf8 docs/mr-pick-d.md
```

Để chạy tiếp mô phỏng, cần playwright-core và Chrome. Nếu thiếu dùng `npm install --no-save --package-lock=false playwright-core`. Nếu thư viện ở ngoài repo, đặt PLAYWRIGHT trỏ đến thư mục chứa node_modules. Mở PowerShell mới và chạy từ gốc repo.

```powershell
$env:CHROME='C:\Program Files\Google\Chrome\Application\chrome.exe'
$env:WORKERS=7
$env:PICK='C-20'
$env:OUT='docs/mr-pick.jsonl'
node scripts/mr-pick.mjs
$env:PICK='D-20'
$env:OUT='docs/mr-pick-d.jsonl'
node scripts/mr-pick.mjs
$env:FULL=1
$env:CHECK=1
$env:WORKERS=3
$env:OUT='docs/mr-pick-d-full.jsonl'
node scripts/mr-pick.mjs
$env:PICK='C-20'
$env:OUT='docs/mr-pick-full.jsonl'
node scripts/mr-pick.mjs
```

Mỗi dòng JSONL là một trận đã xong. Bỏ qua khóa stage/v/level/seed/me đã lưu. Không ghi đồng thời vào cùng tệp. Muốn chạy lại từ đầu, dùng đường dẫn OUT mới. Khi thay đổi chỉ số hoặc logic, lưu bộ mới tách biệt. Sau mỗi đợt lưu mã, dữ liệu và tài liệu vào nhánh codex/mr-pick, kiểm tra HEAD từ xa. Không gộp hay phát hành.

## Phương pháp


- 336 trận đối chứng giữa 8 nhân vật cũ, 480 tắt và 480 bật Soft Reset, 320 đôi, 384 xác nhận với seed mới. Mức Khó, luật Chuẩn và Nhanh, đảo vai với cùng seed. Ghế gần do testBot bấm nút, ghế xa do AI. Đồng đội đôi đổi theo trận. 
- A 1.06/0.96/0.96/1.25, B 1.04/0.99/0.94/1.30, C 1.08/0.93/0.98/1.35 theo reach/speed/power/win. Mục tiêu 48–52% thắng. 
- Khi đầy Hứng khởi, chọn Giữ bóng đỡ Drive/Smash/Speed Up bằng Dink hoặc Drop hợp lệ, không lao cứu bóng. AI có 70% cơ hội ưu tiên Giữ bóng. Ba mức 20/30/40 điều chỉnh thời gian bay T/(1-mức) tối đa 1,25 giây, thu hẹp góc và chỉnh đích vào bếp. Đây là tham số thử, không đảm bảo giảm vận tốc thực đúng % vì vật lý còn điều chỉnh đường bay. Mức được luân phiên theo seed để đủ 480 trận bật, không phải mỗi mức đều gặp mọi seed. Khi tắt, vẫn giữ kỹ năng đối thủ.
- Chế độ nhanh giữ bước 60 Hz, bỏ camera, hiệu ứng giao diện và chỉ đồng bộ tư thế ở gần thời điểm nhả bóng và chạm vợt. Dùng để sàng lọc. Seed giúp đối chiếu, không bảo đảm tái lập tuyệt đối do trạng thái trang dùng chung. Đổi mô hình thật phải đo lại.
- points là số pha thắng mỗi bên. resetWins/resetRallies tính mỗi pha có kích hoạt một lần. saved/underPressure là số pha thắng khi đối thủ từng Drive/Smash, không phải tỷ lệ đỡ từng cú. Trong đôi là kết quả cả đội. Trường áp lực không dùng cho nhóm base.

## Xác nhận độc lập D-20 sau mốc 81928ac

Đã hoàn tất 832 trận với seed 60000–60751, 384 đơn và 448 đôi. Mỗi đối thủ chính có 28 cặp đôi đổi vai và 24 cặp đơn. Giữ mức Khó, chế độ nhanh và mô hình tạm. Từ PowerShell mới có CHROME và PLAYWRIGHT theo hướng dẫn ở trên, chạy tiếp rồi tạo báo cáo. Không dùng chung OUT với lịch cũ.

```powershell
$env:FRESH=1
$env:PICK='D-20'
$env:OUT='docs/mr-pick-fresh.jsonl'
$env:WORKERS=7
node scripts/mr-pick.mjs
node scripts/mr-pick-report.mjs docs/mr-pick-fresh.jsonl | Set-Content -Encoding utf8 docs/mr-pick-fresh.md
```



## Tủ đồ và lối chơi

Giữ 4 phong cách, 3 lõi. Dấu sao đánh dấu gợi ý chiến thuật, chưa kiểm chứng bằng tỷ lệ thắng cho từng tổ hợp. Xem thử rồi bấm Dùng để lưu trong pik_build.byCharacter theo mã, dùng pik_build cũ làm mặc định. Chỉ áp dụng khi lcLocal cho phép. Mr.Pick dùng mrpick, Toàn diện và Cân bằng theo D-20 trong mô phỏng, chưa có trong danh sách chính. Chạy node scripts/kiem-loi-choi-9.mjs để kiểm tra 108 tổ hợp và lưu riêng. Chrome thử với Trung ở 390 và 1280 px không tràn ngang, xem thử không ghi lựa chọn. Chưa thử đồng bộ tài khoản thực.

## Tủ đồ • đối chiếu thực tế trong mô phỏng

Đợt 1 chạy 864 trận đơn mức Khó. Mỗi nhân vật thử 12 bộ, mỗi bộ gặp 8 đối thủ cùng lịch. Chỉ ghế người chơi áp dụng bộ, máy giữ chuẩn. Kiểm tra trực tiếp chỉ số đã áp dụng đầu trận. Dùng Chrome và PLAYWRIGHT như trên với PowerShell mới.
```powershell
$env:LOCKER=1
$env:OUT='docs/loi-choi-9.jsonl'
$env:WORKERS=7
node scripts/mr-pick.mjs
```

Đợt 2 đối chiếu gợi ý đang hiển thị với bộ chuẩn trong 272 trận seed mới. Mr.Pick chỉ chạy một bộ vì trùng chuẩn. Không sửa bảng lcTips giữa chừng. Dùng PowerShell mới như trên.
```powershell
$env:LOCKER='tips'
$env:OUT='docs/loi-choi-tips.jsonl'
$env:WORKERS=4
node scripts/mr-pick.mjs
node scripts/bao-cao-loi-choi.mjs
```
Khi đủ 864 và 272 dòng, lưu stdout của lệnh cuối thành docs/loi-choi-9.md. Nếu chưa đủ, lệnh báo số trận và tiến độ từng nhân vật.

Đã đủ 864 + 272. Chạy thêm Su và Lan với 128 trận độc lập bằng LOCKER=repeat và OUT=docs/loi-choi-repeat.jsonl. Sau khi đủ cả ba tệp mới tạo báo cáo cuối. Đã điều chỉnh gợi ý Lynh về bộ chuẩn, script vẫn giữ lịch gợi ý ban đầu để đối chiếu.
Hoàn tất [1.264 trận Tủ đồ](loi-choi-9.md). Đã cập nhật Su và Lynh về Toàn diện + Cân bằng, giữ Lan. Báo cáo lấy bộ cũ từ bản ghi. Không sửa bộ người chơi đã lưu. Đã kiểm 108 tổ hợp và 12 kiểm thử nền.
