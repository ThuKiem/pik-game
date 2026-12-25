# Giải đấu 2.0 · Đợt 2: khôi phục mốc điểm, bỏ cuộc, xử vắng, chuyển quyền chủ giải và báo lượt

**Trạng thái:** **Đã gộp ở [PR #287](https://github.com/ThuKiem/pik-game/pull/287) (`PIK! v.287`, commit `1de51f9`) và đã chạy SQL trên máy chủ Supabase thật ngày 25/12/2026.**  
Kế hoạch chung: [MASTER-PLAN.md](giai-dau-2/MASTER-PLAN.md) mục 5 và 6 · Bàn giao: [BAN-GIAO.md](giai-dau-2/BAN-GIAO.md).

## Người chơi thấy gì khác

| Việc | Trước (Đợt 1) | Nay (Đợt 2) |
|---|---|---|
| Mất mạng, tải lại trang hoặc thoát giữa trận | Trận mất, hai người phải đánh lại từ 0–0 | Lưu mốc sau mỗi pha (`gt_moc`). Vào lại đánh tiếp đúng điểm, bên giao và vị trí trận đôi (`DB.sv`, `DB.num`, `DB.right`), không về 0–0 |
| Trận gặp máy đang thua | Bấm **Chơi lại** trong Tạm dừng hoặc xóa dữ liệu để đánh lại từ 0–0 | Ẩn nút **Chơi lại**; ưu tiên mốc trên máy chủ (kể cả khi đổi máy / xóa `localStorage`), hiện nhãn *Chưa đồng bộ điểm* khi mất mạng |
| Chỉ 1 máy báo kết quả cuối | Người thắng báo một mình phải chờ mãi | Nếu **mốc chung** hai máy khớp đúng tỷ số cuối (hoặc người báo tự nhận thua), tự chốt sau **30 giây**. Thiếu mốc chung thì chuyển chờ xác nhận / phân xử khi quá hạn |
| Chủ động bỏ cuộc | Chỉ lưu tỷ số chạm–0 | Hỏi xác nhận rõ (cảnh báo cả khi đang dẫn), lưu riêng người bỏ cuộc, tỷ số thực tế và tỷ số tính hạng (`chạm–0`), ghi nhật ký |
| Xử người vắng | Không có; chủ giải bị đối thủ bỏ đi chỉ hủy được giải | Chỉ bật báo vắng tự động khi đã có **nghĩa vụ thi đấu** (trận đã bắt đầu → chờ **5 phút**, hoặc cả hai cùng bấm *Sẵn sàng* → chờ **10 phút**). Ân hạn **15 phút**, vào phòng ổn định (≥ 20 giây) tự hủy tối đa **2 lần** (chống vào rồi thoát né xử vắng). Cả hai mất mạng hoặc đối thủ quay lại sát hạn thì không xử oan |
| Quá hạn tranh chấp khi không còn người trung lập | Kẹt vô thời hạn | Nếu đã có mốc chung (vd 10–2) thì mở lại **đánh tiếp từ mốc chung**, tuyệt đối không xóa điểm hợp lệ về 0–0; chỉ mở lại 0–0 nếu chưa có mốc chung |
| Chuyển quyền chủ giải | Chủ giải luôn cố định là ghế 0 | Thêm `owner_slot`, chuyển quyền 2 bước (đề nghị → người nhận đồng ý), thu hồi quyền chủ cũ ngay và ghi nhật ký |
| Chủ giải đang đánh trận có tranh chấp / quá hạn | Không ai phân xử được | Người chơi thật trung lập khác trong giải được phân xử thay (ngay khi chủ giải là một bên, hoặc sau **+30 phút** nếu chủ giải trung lập không xử), bắt buộc ghi lý do và công khai toàn bộ đối chiếu |
| Báo lượt & hạn chờ | Phải tự mở từng giải để xem | Hiện ưu tiên khẩn cấp (báo vắng sắp hết hạn → đối thủ đang chờ trong phòng → mời nhận chủ giải → chờ xác nhận/tranh chấp → tới lượt) ngay trên thẻ **Giải đấu** ở sảnh chính và đầu danh sách giải, kèm đếm ngược theo giờ máy chủ |
| Mở nhiều tab / đổi thiết bị | Hai tab gửi đè lên nhau | Cột `tab_id` chỉ cho 1 phiên hoạt động tại một thời điểm; thiết bị mới tiếp quản hợp lệ thì tab cũ tự dừng và báo rõ |

## Quyết định đã chốt cho Đợt 2

1. **Nghĩa vụ thi đấu cho báo vắng tự động:** Chốt 2 điều kiện gọn — (a) trận đã bắt đầu (có mốc điểm hoặc cả hai từng cùng có mặt trong phòng đấu) và (b) hai bên cùng bấm *Sẵn sàng đánh trận này*. Đặt lịch hẹn theo giờ cụ thể và 2 chế độ Giải nhanh / Giải tự do mở sẵn qua `gt_han(cfg)` để dựng giao diện ở Đợt 3.
2. **Chống vào phòng rồi thoát né xử vắng:** Tối đa **2 lần** hủy báo vắng mỗi trận, mỗi lần quay lại cần giữ kết nối ổn định tối thiểu **20 giây** (2 nhịp ping) hoặc ghi được mốc mới.
3. **Chuyển quyền chủ giải 2 bước:** Chủ hiện tại đề nghị (`gt_chuyen_chu`) → người nhận xác nhận (`gt_nhan_chu`), thu hồi quyền chủ cũ ngay khi hoàn tất.
4. **Không có người trung lập khi tranh chấp quá hạn:** Có mốc chung hợp lệ thì mở lại **đánh tiếp từ mốc chung** (kèm quyền báo vắng 5 phút + 15 phút nếu đối thủ không vào đánh tiếp), không xóa điểm về 0–0.

## Các mốc thời gian cấu hình tập trung (`gt_han`)

| Hạng mục | Mốc | Ghi chú |
|---|---:|---|
| Tự nối lại trong trận 2 máy (`mpLost`) | 60 giây | Hết hạn về phòng đấu, giữ nguyên mốc chung |
| Nhịp báo có mặt / ngưỡng gián đoạn | 15 giây / 60 giây | Quá 60 giây tính lại thời gian chờ |
| Chờ báo vắng trước trận (đã cùng *Sẵn sàng*) | 10 phút | Chưa sẵn sàng thì chỉ nhắc hoặc nhờ chủ giải |
| Chờ báo vắng khi trận đang đánh mất kết nối | 5 phút | Tính từ lúc mất kết nối |
| Ân hạn sau khi báo vắng | 15 phút | Vào phòng ổn định hủy được tối đa 2 lần |
| Tự chốt 1 máy báo có căn cứ | 30 giây | Nhận thua hoặc mốc chung khớp đúng tỷ số cuối |
| Hạn chờ xác nhận / thống nhất tranh chấp | 30 phút | Quá hạn chuyển phân xử hoặc đánh tiếp mốc chung |
| Hạn chủ giải trung lập xử trước khi mở phân xử thay | +30 phút | Nếu chủ giải đang đánh trận đó thì mở ngay |

## Thay đổi chính

- **SQL (`supabase/giai-nhom-dot-2.sql`, đồng bộ vào `supabase/giai-nhom.sql`, bản chụp trước Đợt 2 ở `supabase/test/giai-nhom-truoc-dot-2.sql`):**
  - Thêm cột `owner_slot`, `owner_pend_slot`, `owner_pend_luc` (`gt_tour`); `here_tu`, `tab_id` (`gt_player`); `bo_slot`, `thuc_a`, `thuc_b`, `xu_slot`, `phien` (`gt_match`); `phien` (`gt_bao`).
  - Thêm 3 bảng bật RLS và thu hồi quyền `anon/authenticated`: `gt_moc` (tối đa 1 dòng/trận, không khóa `gt_tour`), `gt_vang`, `gt_nhat_ky`.
  - Giữ nguyên chữ ký mọi hàm cũ; tăng `gt_get` lên `sv: 2`; thêm `gt_here_v2`, `gt_vao_tran`, `gt_moc_luu`, `gt_report_v2`, `gt_bo`, `gt_yeu_cau_xu`, `gt_vang_bao`, `gt_vang_chot`, `gt_mo_lai`, `gt_chuyen_chu`, `gt_nhan_chu`, `gt_xu_thay`, `gt_quet_han`; `revoke` toàn bộ hàm nội bộ khỏi `public, anon, authenticated`.
  - **Đã chạy SQL trên Supabase thật ngày 25/12/2026** (dự án `pik-game`, Postgres 17.12, migration `giai_nhom_dot_2`). Trước khi chạy: 23 hàm và 4 bảng `gt_*`. Sau khi chạy: khớp đủ **45 hàm `gt_*`** (27 RPC công khai + 18 hàm nội bộ đã `revoke` khỏi `public`/`anon`/`authenticated`), đủ **7 bảng `gt_*`** bật RLS và chặn truy cập trực tiếp `anon`/`authenticated`; bộ kiểm tra advisor bảo mật không có cảnh báo `search_path` cho bất kỳ hàm `gt_*` nào; một giải thử 3 người chạy dưới quyền `anon` ngay trên máy chủ (trong giao dịch tự hủy `ROLLBACK`, để lại 0 dòng dữ liệu) xác nhận `gt_han` bị chặn, `sv: 2`, `gt_vao_tran`, `gt_moc_luu`, chống 2 tab `gt_here_v2`, chuyển quyền chủ giải 2 bước và thu hồi quyền chủ cũ, `gt_bo` tách tỷ số thật/tính hạng và `gt_quet_han`. Quay lui: chạy lại `supabase/test/giai-nhom-truoc-dot-2.sql`.
- **Mã game (`site/index.html`, `site/sanh-sport.mjs`, `site/tai-nguyen.json`):**
  - Lưu/khôi phục mốc điểm đơn & đôi (`DB.sv`, `DB.num`, `DB.right`, đồng đội cố định), ẩn `Chơi lại` khi đánh giải, nút bỏ cuộc có xác nhận trong trận/mất mạng/màn giải, sẵn sàng & báo vắng, chuyển quyền chủ giải 2 bước, phân xử thay công khai đối chiếu & nhật ký giải, báo lượt ưu tiên trên sảnh chính và danh sách giải.

## Kiểm thử

- **Phía game (chạy cục bộ):** `node --test src/giai-dau.test.mjs src/sanh-sport.test.mjs src/game.test.cjs` và toàn bộ bộ kiểm `kiem-game.yml` (thêm 6 nhóm bài kiểm `GD2` + kiểm `homeModesModel` báo lượt Giải nhóm).
- **Máy chủ SQL và mô phỏng (chạy trên CI Postgres 16 trong `kiem-giai-nhom.yml`):** `supabase/test/giai-nhom.test.mjs` (thêm các bài `Đ2-1` đến `Đ2-7`, kiểm khớp lược đồ `truoc-dot-2 + dot-2 + dot-2 = giai-nhom.sql`, kiểm nâng cấp từ Đợt 1, kiểm quyền `anon`) và `supabase/test/giai-nhom-mo-phong.test.mjs` (so lịch & vô địch giữa web và máy chủ).
- **Chưa thử:** hai điện thoại thật trên hai mạng khác nhau (iOS Safari, Android Chrome, Zalo).

## Nhật ký

| Ngày | Việc | Tiếp theo |
|---|---|---|
| 25/12/2026 | Chốt phương án phản biện, viết SQL Đợt 2, mã game, bộ kiểm thử và mở PR #287 trên `claude/giai-dau-dot-2` (11/11 CI xanh) | Chờ Trung duyệt gộp PR và duyệt riêng chạy `supabase/giai-nhom-dot-2.sql` |
| 25/12/2026 | Trung duyệt ("gộp và chạy tệp"): đã gộp PR #287 vào `main` (`1de51f9`), đã chạy và đối chiếu `supabase/giai-nhom-dot-2.sql` trên Supabase Postgres 17 (45 hàm, 7 bảng RLS, kiểm thử giao dịch tự hủy đạt) | Tiếp theo là Đợt 3: dựng Thiết kế 04 vào game (nhánh `antigravity/giai-dau-dot-3`) |
