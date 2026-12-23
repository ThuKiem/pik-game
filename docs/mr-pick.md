# Mr.Pick • bàn giao thử cân bằng

Nhánh codex/mr-pick, gốc 10a6367. Không gộp main. Người dùng đã duyệt [ngoại hình số 09](mr-pick.png). Chưa dựng 3D. Không sửa site. Bản thử nạp riêng mô hình Minh cao 1,71 m, tên Mr.Pick và chỉ số trong bộ nhớ của máy chủ cục bộ. Đã đạt 12/12 kiểm thử nền trước thay đổi. Đợt chạy cũ gặp lỗi trang chưa sẵn sàng, không dùng. Bản mới chờ mpReady, chặn truy cập ngoài localhost, kiểm tra kết thúc và số pha, ghi từng trận.

## Chạy tiếp từ thư mục gốc repo

Cần Node, playwright-core và trình duyệt Chromium. Dùng npm install --no-save --package-lock=false playwright-core nếu thiếu. Nếu thư viện nằm ngoài repo, đặt PLAYWRIGHT thành đường dẫn thư mục chứa node_modules. Dùng PowerShell như sau.

```powershell
$env:CHROME='C:\Program Files\Google\Chrome\Application\chrome.exe'
$env:OUT='docs/mr-pick.jsonl'
$env:WORKERS=7
node --test src/game.test.cjs
node scripts/mr-pick.mjs
```

Script tự bỏ qua khóa stage/v/level/seed/me đã lưu. Không chạy hai tiến trình cùng ghi vào một tệp. Đếm bằng (Get-Content docs/mr-pick.jsonl).Count. Sau 1.296 trận, đánh giá rồi đặt PICK theo dạng B-30 và chạy lại để bổ sung 704 trận. Khi thử FULL=1 (đủ hoạt ảnh), luôn dùng OUT khác. Đặt STAGE=on và LIMIT=4 để thử nhanh. Giữ mốc bằng git add các tệp mr-pick trong scripts/ và docs/, commit, push origin HEAD:refs/heads/codex/mr-pick. Không ghi đè lịch sử. 

## Phương pháp

- 336 trận đối chứng giữa 8 nhân vật cũ, 480 tắt và 480 bật Soft Reset, 320 đôi, 384 xác nhận với seed mới. Mức Khó, luật Chuẩn và Nhanh, đảo vai với cùng seed. Ghế gần do testBot bấm nút, ghế xa do AI. Đồng đội đôi đổi theo trận. 
- A 1.06/0.96/0.96/1.25, B 1.04/0.99/0.94/1.30, C 1.08/0.93/0.98/1.35 theo reach/speed/power/win. Mục tiêu 48–52% thắng. 
- Khi đầy Hứng khởi, chọn Giữ bóng đỡ Drive/Smash/Speed Up bằng Dink hoặc Drop hợp lệ, không lao cứu bóng. AI có 70% cơ hội ưu tiên Giữ bóng. Ba mức 20/30/40 điều chỉnh thời gian bay T/(1-mức) tối đa 1,25 giây, thu hẹp góc và chỉnh đích vào bếp. Đây là tham số thử, không đảm bảo giảm vận tốc thực đúng % vì vật lý còn điều chỉnh đường bay. Mức được luân phiên theo seed để đủ 480 trận bật, không phải mỗi mức đều gặp mọi seed. Khi tắt, vẫn giữ kỹ năng đối thủ.
- Chế độ nhanh giữ bước 60 Hz, bỏ camera, hiệu ứng giao diện và chỉ đồng bộ tư thế ở gần thời điểm nhả bóng và chạm vợt. Dùng để sàng lọc. Seed giúp đối chiếu, không bảo đảm tái lập tuyệt đối do trạng thái trang dùng chung. Đổi mô hình thật phải đo lại.
- points là số pha thắng mỗi bên. resetWins/resetRallies tính mỗi pha có kích hoạt một lần. saved/underPressure là số pha thắng khi đối thủ từng Drive/Smash, không phải tỷ lệ đỡ từng cú. Trong đôi là kết quả cả đội. Trường áp lực không dùng cho nhóm base.

## Nhật ký

- Đã hoàn tất 336 trận đối chứng. Chạy `node scripts/mr-pick-report.mjs` để kiểm tra khóa trùng, cặp đảo chiều, kết quả từng pha và các nhóm đã có. Chỉ kết luận khi các nhóm chạy đủ.
- Chạy thăm dò 4 trận A cùng seed 20000–20001 với đủ hoạt ảnh cho tỷ số khác chế độ nhanh. Không cộng các trận thăm dò vào bộ chính. Cần đối chiếu thêm sau khi chọn ứng viên.
- A xong 320 trận. Tắt đạt 60/160, bật đạt 78/160. Đợi B và C trước khi chốt ứng viên. CHECK=1 cùng FULL=1, PICK và OUT riêng cho 16 trận đối chiếu đủ hoạt ảnh trong tập xác nhận.
- B xong 320 trận. Tắt đạt 63/160, bật 75/160, riêng mức 30 đạt 28/54. Đang chạy C. Báo cáo cuối nhận đối số đầu là tệp chính và đối số thứ hai là tệp đối chiếu đủ 16 trận.
- Đủ 1.296 trận. C đạt 66/160 khi tắt, 72/160 khi bật chung ba mức. Chọn C-20 cho vòng sau vì thắng 27/54 trận, 50,2% pha và chỉ số gốc tốt nhất khi tắt. Đang chạy 704 trận thêm và 16 trận đủ hoạt ảnh riêng. Nếu bị gián đoạn, từ PowerShell mới sau khi thiết lập CHROME và PLAYWRIGHT, chạy các lệnh sau.

```powershell
$env:PICK='C-20'
$env:OUT='docs/mr-pick.jsonl'
$env:WORKERS=7
node scripts/mr-pick.mjs
$env:FULL=1
$env:CHECK=1
$env:OUT='docs/mr-pick-full.jsonl'
$env:WORKERS=3
node scripts/mr-pick.mjs
node scripts/mr-pick-report.mjs docs/mr-pick.jsonl docs/mr-pick-full.jsonl | Set-Content -Encoding utf8 docs/mr-pick-report.md
node --test src/game.test.cjs
```
- Đã hoàn tất 16/16 trận đối chiếu đủ hoạt ảnh (7 trận thắng, 47,3% pha). Còn chạy nốt bộ chính. Khi tiếp tục chỉ cần chạy phần đầu với PICK=C-20 và OUT=docs/mr-pick.jsonl, sau đó tạo báo cáo, kiểm tra và đẩy kết quả.
- Sau 240 trận đơn xác nhận, C-20 thắng 102/240, trong đó 15/48 trước Hân. Thêm D-20 với reach 1,08, speed 1,00, power 1,00, win 1,35. Không đổi chiêu. Cùng 704 lịch đấu đơn và đôi để so sánh, không gộp vào 2.000. Chạy từ PowerShell mới có CHROME và PLAYWRIGHT, không đặt FULL, CHECK hay STAGE.
```powershell
$env:PICK='D-20'
$env:OUT='docs/mr-pick-d.jsonl'
$env:WORKERS=7
node scripts/mr-pick.mjs
node scripts/mr-pick-report.mjs docs/mr-pick-d.jsonl | Set-Content -Encoding utf8 docs/mr-pick-d.md
```
- Đã kiểm đủ 2.000 trận, xem [báo cáo chính](mr-pick-report.md). C-20 thắng 171/384 đơn và 156/320 đôi. Có 7/16 trận đối chiếu cùng bên thắng. Đang chạy D kèm bản đủ hoạt ảnh riêng. Để chạy tiếp phần đủ hoạt ảnh, sau lệnh chạy D ở trên, dùng các lệnh sau.
```powershell
$env:FULL=1
$env:CHECK=1
$env:OUT='docs/mr-pick-d-full.jsonl'
$env:WORKERS=3
node scripts/mr-pick.mjs
node scripts/mr-pick-report.mjs docs/mr-pick-d.jsonl docs/mr-pick-d-full.jsonl | Set-Content -Encoding utf8 docs/mr-pick-d.md
```
- Đã đủ 16 trận D có hoạt ảnh, 7/16 thắng. Tiếp tục phần D chính tới 704 dòng và tạo báo cáo D. Khi đã có đủ tệp, chạy lại lệnh mô phỏng chỉ kiểm tra các khóa đã lưu.
