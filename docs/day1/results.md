# Ngày 1 · Mốc kiểm thử v.77

Nguồn [v77](https://github.com/ThuKiem/pik-game/tree/v77), Node 24.22.3. Không cần cài gói ngoài. Chạy từ gốc kho.

```sh
node --test src/game.test.cjs tests/day1.test.cjs
node tests/sim.cjs --all > baseline.jsonl
node tests/report.cjs baseline.jsonl
node tests/sim.cjs 430
```

Lệnh cuối tái hiện một trận bằng ID 0–999. Không có tham số thì chạy nhanh 16 trận. Để tệp kết quả ngoài Git. CI chỉ chạy các bài kiểm thử ngắn. Khi tách lõi, thay phần đọc mã trong tests/v77.cjs bằng import từ module mới và so với kết quả đã lưu. Nếu không tìm được đoạn mã, công cụ dừng thay vì tự thay bằng logic khác.

## Kết quả trên máy

26/26 bài đạt, gồm 10 bài cũ và 16 bài mới. Bộ kiểm báo cáo xác nhận đủ 1.000 mã liên tiếp, đúng cấu hình, mỗi pha có một giao bóng và một kết quả, tổng điểm phù hợp số pha, trận kết thúc từ 11 điểm và cách ít nhất 2 điểm.

| Nhóm | Trận | Pha | Bên giao trước thắng | Dink | Drive | Số cú tối đa một pha |
|---|---:|---:|---:|---:|---:|---:|
| Dễ | 240 | 6342 | 121 | 3696 | 5970 | 24 |
| Vừa | 240 | 6281 | 122 | 6271 | 13252 | 46 |
| Khó | 240 | 6085 | 132 | 11755 | 17637 | 68 |
| Pro | 240 | 6382 | 129 | 10387 | 17208 | 53 |
| Thường | 960 | 25090 | 504 | 32109 | 54067 | 68 |
| Đặc biệt | 40 | 963 | 23 | 1472 | 2098 | 45 |

Trong mỗi nhóm thường, chia đều đơn/đôi và luật Chuẩn/Nhanh, luân phiên bên giao và nhân vật. Bốn nhóm đặc biệt có 10 trận mỗi nhóm, lần lượt bắt đầu 10–10, ép đội hình gần giữa, đặt người nhận gần bếp sau hai cú đầu và giao tấn công. Các nhóm này tạo điều kiện thử, không đảm bảo mỗi trận xuất hiện một cú Dink cụ thể.

## Giới hạn và phát hiện

- Dùng trực tiếp các hàm vật lý, dự đoán, chọn cú, mục tiêu, xử lý nảy, tính điểm và một phần xử lý đánh của v.77. Dùng vị trí vợt gần đúng, tốc độ và thời gian phản ứng để ước lượng tầm với. Bỏ qua hoạt ảnh, di chuyển tự do giữa các cú, chiêu tích Hứng khởi, mạng và người thật. flightSeconds chỉ cộng thời gian bóng bay.
- Tỷ lệ bên giao trước thắng 504/960 (52,5%). Drive nhiều hơn Dink trong mẫu, nhưng chưa phân loại cơ hội đánh ở từng vị trí. Chưa dùng kết quả này để chỉnh cân bằng.
- Sai khác với mục 2.1 của kế hoạch tại site/index.html dòng 2021 và 2347. Thử vô lê khi B.hits=4, B.bounces=0, độ lớn tọa độ z của gốc nhân vật bằng 2,129 m thì mất pha, 2,130 m và 2,131 m thì không. Cả cảnh báo và xử phạt dùng điều kiện nhỏ hơn K. Cần thống nhất cách xét chân chạm vạch, sau đó thêm kiểm thử tiêu chí mới trước khi sửa. Chưa kiểm chuyển động chân trên mô hình.

## Đối chiếu PR #78 ở commit 3f63407

Đã chạy riêng trên bản trích xuất từ Git, bổ sung bộ kiểm thử day1/tests và truyền scorePoint từ tệp mà trang sử dụng vào mô phỏng. Không sửa mã của PR.

- 35/35 bài đạt (10 cũ, 9 module, 16 bổ sung). Tệp kết quả 1.000 trận có cùng SHA-256 với v77, gồm 26.053 pha. Mã băm của hai tệp JSONL trên máy kiểm tra là A9465EC522240FF27E7843549DE43053AF822D20CA27700F807D7A839CCE4A09.
- Chạy riêng scripts/compare-point-v77.mjs 25 cho 8 nhóm, 200 chuỗi tính điểm, 4.469 pha, không khác biệt. Đây là kiểm thử hàm tính điểm theo chuỗi, tách khỏi mô phỏng vật lý.
- TypeScript và Vite đạt. Tệp dựng mới có cùng Git blob efe609b9b7147074e609f3a3a865d435d79010b9 với tệp trên GitHub.
- Windows, Node 24.22.3, core.autocrlf=true. npm run check:shared lỗi spawnSync npm ENOENT ở scripts/check-shared-build.mjs dòng 11. Nên gọi process.execPath với process.env.npm_execpath khi chạy trong npm script. Tệp JS ở thư mục làm việc có CRLF, trong khi tệp dựng là LF. Nên đặt site/shared/*.js text eol=lf trong .gitattributes để so byte ổn định. Kiểm lại trên Windows và Linux.
- CI hiện chỉ gọi src/game.test.cjs. Khi tích hợp, cần chạy thêm kiểm thử module, kiểm kiểu và kiểm tệp dựng. Chưa xác nhận giao diện WebGL trong trận hay trên điện thoại. PR này chỉ tách luật tính điểm.

## Kiểm lại #78 và #79 trên Windows

- #78 e5ee17e. Đã khắc phục lỗi chạy npm run check:shared. TypeScript và kiểm bản dựng đạt. 19 bài của PR cộng 16 bài đối chiếu đạt 35/35. Workflow kiểm lõi mới đã chạy thành công trên GitHub.
- #79 ff20c9a. TypeScript và kiểm bản dựng đạt. 26 bài của PR cộng 16 bài đối chiếu đạt 42/42. Dùng chính stepBall, COURT và PHYS từ bản dựng. Chạy compare-phys-v77.mjs với 200.000 ca, 20.281.600 lần gọi phys, không phát hiện khác biệt. Kiểm riêng 200 chuỗi tính điểm với 4.469 pha đều khớp.
- Mô phỏng lại 1.000 trận trên #79. SHA-256 của tệp kết quả trùng v77 và bản #78 đã kiểm trước đó. Giới hạn mô phỏng chuyển động như trên. Chưa kiểm hình ảnh WebGL của #79 hoặc thiết bị thật.
- #79 dựa trên day1/shared-core tại đúng đầu nhánh #78. Gộp #78 trước khi chuyển đích #79 sang main, xác nhận lại phần thay đổi và CI trước khi gộp #79. 16 bài bổ sung vẫn ở day1/tests.
