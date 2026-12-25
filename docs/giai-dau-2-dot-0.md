# Giải đấu 2.0 · Đợt 0: sửa tính đúng đắn trước khi thay giao diện

Nhánh `claude/giai-dau-dot-0`, tách từ `main` ở `66cdd7c` (v.263). Kế hoạch chung và bản thiết kế nằm ở [PR #267](https://github.com/ThuKiem/pik-game/pull/267), thư mục `docs/giai-dau-2/`. Đợt này không đổi giao diện, trừ màu của ô đang chọn.

## Đã tái hiện và sửa

Mỗi lỗi có bài kiểm chạy đỏ trên bản cũ và xanh trên bản mới.

| # | Người chơi gặp gì trước đây | Nguyên nhân | Đã sửa | Bài kiểm |
|---|---|---|---|---|
| 1 | Đang đánh dở cúp Đôi mà sảnh không hiện "Tiếp tục" | Game lưu `dmid`, sảnh tìm `mid:d` | Một hàm `tourKey` dùng chung ở `site/sanh-sport.mjs` | GD0-1, GD0-1b |
| 2 | Tạo giải nhóm không thấy ô nào đang chọn | Quy tắc nút chung có ID, mạnh hơn quy tắc của ô đang chọn | Thêm quy tắc `#gn .gn-chips …` màu chanh như các màn khác | GD0-2 |
| 3 | Có người ở giữa sảnh rời đi thì chủ giải bấm Bốc thăm báo "bốc thăm sai", giải không bắt đầu được | `gt_start` lấy số ghế lớn nhất làm số người | Đếm người thật sự có mặt; bốc thăm phải gồm đúng các ghế đó, mỗi ghế một lần | `supabase/test/giai-nhom.test.mjs`, GD0-3 |
| 4 | Trận hai máy của giải tạm ghi đè sân người chơi đã chọn | `mpGo` mượn `prefs.court` trong lúc vào trận | Gửi thẳng sân của giải, không đụng cài đặt | GD0-4 |
| 5 | Bấm Chơi lại khi tạm dừng trận gặp máy của giải: thành trận thường, chạm 11, sai sân, kết quả không ghi vào giải | Chỉ cúp và World Tour nhận ra Chơi lại, Giải nhóm thì không | `gnBotOn()` giữ trận của giải khi chơi lại | GD0-5, GD0-5b |
| 6 | Trận gặp máy của giải có thể được cộng chỉ số đồ khi quyền đồ thuê tải xong giữa trận | `lcLocal` chỉ chặn lúc đang vào trận | Chặn suốt trận của giải | GD0-6, GD0-6b |
| 7 | Đánh xong trận đôi của giải, đồng đội đã chọn bị đổi | Lưu và trả lại thiếu `pick.mate` | Lưu và trả lại đủ | GD0-7 |

Về lỗi 4: đọc mã và chạy thử không thấy sân bị lưu sai lâu dài, vì cài đặt được trả lại ngay sau lệnh vào trận. Phần sửa bỏ hẳn việc mượn cài đặt để về sau không phát sinh.

## SQL, đã chạy trên Supabase thật ngày 25/12/2026

Lỗi 3 cần thay một hàm trên máy chủ. `supabase/giai-nhom-dot-0.sql` chỉ thay `gt_start`, không đổi bảng, không đụng dữ liệu, chạy lại được. Trung duyệt ("Chạy tệp SQL"), đã chạy và đối chiếu: thân hàm trên máy chủ khớp tệp. Không chạy lại sau khi đã chạy tệp Đợt 1.

Quay lui: chạy lại phần `gt_start` trong `supabase/giai-nhom.sql` ở commit `66cdd7c`.

## Đã tái hiện, sửa ở Đợt 1

Xem `docs/giai-dau-2-dot-1.md`. Ba bài kiểm `todo` cũ nay là bài kiểm thường.

- Máy chủ tin `p_champ` do máy khách gửi: một người chơi có thể tự nhận vô địch khi giải chưa xong.
- Chủ giải sửa tỷ số vòng trước, người vào vòng sau đổi, nhưng kết quả cũ của vòng sau bị gán cho cặp mới.
- Người bị mời ra vẫn được máy của họ xem là đang ngồi ghế cũ khi có người mới vào ghế đó.

Cũng chưa làm: chỉ máy chủ trận gửi kết quả, máy kia chưa xác nhận; cách xử lý Chơi lại nhiều lần trong trận gặp máy.

## Chạy kiểm

```
node --test src/giai-dau.test.mjs src/sanh-sport.test.mjs src/game.test.cjs
PGHOST=localhost PGUSER=postgres node --test supabase/test/giai-nhom.test.mjs
```

So với bản cũ: đặt `GD_GOC` là đường dẫn `site/index.html` cũ, `GN_GOC` là `giai-nhom.sql` cũ. CI chạy bộ thứ nhất trong `kiem-game.yml`, bộ thứ hai trong `kiem-giai-nhom.yml` trên Postgres trống.

## Chưa thử

Điện thoại thật và trận hai máy thật qua mạng.

## Nhật ký

| Ngày | Việc | Tiếp theo |
|---|---|---|
| 24/12/2026 | Sửa 7 lỗi, thêm 10 bài kiểm máy khách, 9 bài kiểm SQL và 3 bài `todo` | Trung duyệt gộp; duyệt riêng việc chạy SQL; sau đó Đợt 1 |
| 25/12/2026 | Trung duyệt gộp PR #268 và duyệt chạy SQL; đã làm cả hai | Đợt 1 |
