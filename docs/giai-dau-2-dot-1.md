# Giải đấu 2.0 · Đợt 1: hai máy cùng xác nhận kết quả, máy chủ tự tính nhà vô địch

**Đã gộp ở [PR #282](https://github.com/ThuKiem/pik-game/pull/282) và đã chạy SQL trên máy chủ thật ngày 25/12/2026.** Kế hoạch chung ở `docs/giai-dau-2/MASTER-PLAN.md`, mục 5 và 6. Đợt này chỉ thêm các ô cần thiết vào màn Giải nhóm hiện có. Giao diện mới (Thiết kế 04) là Đợt 3.

## Người chơi thấy gì khác

| Việc | Trước | Nay |
|---|---|---|
| Hết trận hai người thật | Chỉ máy chủ trận ghi, máy kia không có tiếng nói | Cả hai máy tự gửi tỷ số. Giống nhau thì ghi ngay |
| Mới một máy gửi | Coi như xong | Hiện "Chờ xác nhận kết quả". Người kia mở giải, bấm xác nhận hoặc đề nghị đánh lại |
| Hai máy báo khác nhau | Máy gửi trước thắng | Giữ cả hai, nhánh đó dừng. Nhận tỷ số của nhau, cùng đồng ý đánh lại, hoặc nhờ chủ giải |
| Người thua đã báo, người thắng tắt máy | Không có | Sau 60 giây tự ghi, vì chính người thua đã nhận |
| Chủ giải phân xử | Sửa được mọi trận, kể cả trận của mình | Chỉ trận mình không đánh. Sửa hoặc phân xử phải ghi lý do, cả nhóm đọc được |
| Sửa trận vòng trước | Kết quả vòng sau bị gán cho người mới vào | Trận sai cặp phải đánh lại, game hỏi lại chủ giải trước khi làm. Sửa về như cũ thì kết quả cũ còn nguyên |
| Vô địch | Máy của người chơi báo, máy chủ tin | Máy chủ tự tính từ kết quả các trận |
| Người bị mời ra | Vẫn thấy mình ở ghế cũ khi có người mới vào | Ghế đã bỏ không cấp lại |
| Hình đại diện | Chỉ mình thấy hình mình tạo | Cả nhóm thấy, ở mọi danh sách của giải |

## Cách làm

- `supabase/giai-nhom-dot-1.sql`: thêm bảng `gt_bao` (nhật ký mọi báo cáo và phân xử, chỉ thêm, không xóa), ba cột, và các hàm. `gt_lich` dựng lịch và nhà vô địch; mọi lần ghi đều khóa dòng của giải, ghi kết quả, đánh nốt trận máy gặp máy và chốt giải trong cùng một giao dịch. `gt_xu` cho chủ giải, `gt_lai` đề nghị đánh lại, `gt_chot` cho trường hợp 60 giây, `gt_av` cho hình đại diện.
- `gnModel` trong `site/index.html` vẫn vẽ lịch, cùng quy tắc với `gt_lich`. **Sửa một bên thì phải sửa cả hai**; `supabase/test/giai-nhom-mo-phong.test.mjs` so hai bên và CI chạy mỗi khi `site/index.html` đổi.
- `gt_get` trả thêm `sv: 1`. Trang web mới gặp máy chủ cũ (không có `sv`) thì chạy như trước. Trang web cũ gọi máy chủ mới vẫn được: `p_champ` bị bỏ qua, và người chơi bên kia chỉ cần tải lại trang để xác nhận.
- Kết quả của giải đang đánh dở trên bản cũ được giữ nguyên là kết quả chính thức.

## SQL, đã chạy trên Supabase thật ngày 25/12/2026

Trung duyệt ("Gộp và chạy SQL"). Trước khi chạy, 12 hàm trên máy chủ khớp bản trong `supabase/test/giai-nhom-truoc-dot-1.sql`. Sau khi chạy, cả 23 hàm, quyền gọi và RLS khớp tệp. Một giải thử 4 người ngay trên máy chủ (trong giao dịch tự hủy, không để lại dữ liệu) chốt đúng nhà vô địch.

Quay lui: chạy `supabase/test/giai-nhom-truoc-dot-1.sql`. Bài kiểm đã diễn tập cả hai chiều.

## Kiểm

| Phần | Kết quả |
|---|---|
| So lịch, người vào vòng sau, thứ hạng, vô địch giữa web và máy chủ | 1.000 giải mỗi thể thức trong bộ kiểm, thêm 8.000 giải mỗi thể thức với hạt giống 77. Không lệch giải nào |
| Máy chủ (`supabase/test/giai-nhom.test.mjs`) | 25 bài, gồm hai trận cuối gửi cùng lúc, báo lệch, gửi lại, sửa vòng trước, nâng cấp giữa giải |
| Trang web (`src/giai-dau.test.mjs`) | 21 bài, gồm hai máy giả lập đánh cùng một trận |
| Nhìn màn hình | 320×640 và 390×844: chờ, xác nhận, lệch, đánh lại, chủ giải phân xử, chủ giải là người đánh |

```
PGHOST=localhost PGUSER=postgres node --test supabase/test/giai-nhom.test.mjs supabase/test/giai-nhom-mo-phong.test.mjs
GN_SO=8000 GN_HAT=77 PGHOST=localhost PGUSER=postgres node --test supabase/test/giai-nhom-mo-phong.test.mjs
```

## Còn lại

- **Chủ giải đang đánh mà đối thủ bỏ đi luôn** thì chưa xử được, vì chủ giải không tự xử trận của mình. Đợt 2 thêm xử vắng có hạn giờ. Trước mắt chỉ có thể hủy giải.
- Trận gặp máy: thua giữa chừng rồi bấm Chơi lại vẫn được đánh lại từ đầu. Đợt 2.
- Thứ tự xét khi ba người trở lên bằng số trận thắng giữ như cũ (hiệu số, tổng điểm, rồi số ghế). Bảng phụ giữa nhóm hòa cần công bố trước giải trên giao diện mới, nên để Đợt 3 và đổi cả hai bên cùng lúc.
- Hai máy gian lận cùng nhau, hoặc máy chủ trận sửa điểm rồi máy kia vẫn xác nhận, thì máy chủ giải không phát hiện được. Vì vậy chưa gắn phần thưởng cạnh tranh.
- Chưa thử điện thoại thật và trận hai máy thật qua mạng.

## Nhật ký

| Ngày | Việc | Tiếp theo |
|---|---|---|
| 25/12/2026 | Viết SQL, phần game, bộ mô phỏng; mở PR | Trung duyệt gộp; duyệt riêng việc chạy SQL; sau đó Đợt 2 |
| 25/12/2026 | Trung duyệt gộp và chạy SQL, đã làm cả hai. Trung giao Antigravity làm tiếp từ Đợt 2 | Xem [bàn giao](giai-dau-2/BAN-GIAO.md) |
