# PIK! · Bàn giao Sự nghiệp và Bộ sưu tập (Thành tựu)

**25/12/2026 · Đợt 1 và 2 đã gộp. Đợt 3 đang làm trên `codex/su-nghiep-dot-3` từ `e733d62`. Xem nhật ký cuối tệp trước khi tiếp tục.**

Nhánh bàn giao: `claude/ban-giao-thanh-tuu-vo27q0`, tách từ `main` ở `f7873f3`. Nhánh chỉ thêm tài liệu, không đổi game, chưa mở PR.

**Tên hiện trong game (Trung chốt 25/12/2026):** màn này tên là **Thành tựu**, bậc 2 là **Phong trào**, bậc 3 là **Bán chuyên**. Tên tệp, mã và phần viết bên dưới vẫn dùng chữ Sự nghiệp.

Đọc theo thứ tự: tài liệu này → [kế hoạch](su-nghiep/KE-HOACH.md) → [bản mẫu](#bản-mẫu). Quy tắc chung ở [AGENTS.md](../AGENTS.md). AGENTS.md ghi Codex lo kiểm thử; riêng việc này Trung đã giao Codex lập trình (25/12/2026).

## Đang ở đâu

| Phần | Trạng thái |
| --- | --- |
| Kế hoạch | Trung đã đồng ý ngày 25/12/2026, gồm cả bộ gây cười |
| Bản mẫu giao diện và hình | Trung đã duyệt mẫu Sự nghiệp. Theo yêu cầu sau cùng, bỏ chọn màu và quà màu. |
| Đợt 1 · Đếm ngầm | `codex/su-nghiep-dot-1`, PR #284 đã gộp vào main ở `6773868`, đạt 8/8 kiểm tra. Không SQL, không dùng Supabase thật |
| Đợt 2 · Sự nghiệp | `codex/su-nghiep-dot-2` từ `6773868`, PR #285. Khung ảnh và danh hiệu, giữ màu cũ. Đã gộp (#285, 8/8 CI) |
| Đợt 3 | Đã duyệt cả sáu bộ. Theo dõi nhật ký bên dưới |
| Kiểm thử của `main` ở `f7873f3` | 318 bài trong `kiem-game.yml`: 316 đạt, 2 bài ghi `todo`, không bài nào hỏng |

Đợt 1 giữ nguyên giao diện, chỉ đổi số phiên bản theo CI. Đang làm Đợt 3. Hai mục 1 và 2 dưới đây đã chốt cho Đợt 2.

## Còn chờ Trung

Đừng tự quyết các mục này. Cột cuối là cách làm tạm để không phải dừng.

| # | Câu hỏi | Vì sao phải hỏi | Tạm thời |
| --- | --- | --- | --- |
| 1 | Mẫu Sự nghiệp | Đã duyệt | Chỉ triển khai phần thuộc Đợt 2 |
| 2 | Màu áo | Trung yêu cầu xóa phần chọn màu | Không tặng bộ màu, không xóa dữ liệu phối màu cũ |
| 3 | Hộ chiếu có 42 hay 50 ô? | PR #279 thêm tám món vô địch. Gộp PR đó thì tổng là 142 ô thay vì 134 | Lấy độ dài `CATALOG`, không viết số cứng |
| 4 | Đủ bộ được thêm khung ảnh không? | Bản mẫu vẽ ba khung thưởng (Hộ chiếu, Dấu sân, Giời ơi). Kế hoạch chỉ ghi danh hiệu và nền thẻ | Trung chốt 25/12: **có**. Đã làm ở PR #300 |
| 5 | Trận Giải nhóm và đấu Xếp hạng có tính không? | Kế hoạch không nhắc. Hiện trận Giải nhóm gặp máy đã cộng vào `pik_wins`, gặp người thì chưa | Trung chốt 25/12: **tạm thời không tính**. PR #300 thôi cộng trận Giải nhóm vào `pik_wins` |

Sáu đề xuất ở đầu kế hoạch đi theo lần Trung đồng ý kế hoạch. Riêng đề xuất 5 (bậc Huyền thoại) giữ điều kiện: phải có người thật thắng được mức Pro rồi mới mở bậc 7. **Trung bỏ điều kiện này ngày 25/12/2026, bậc 7 đã mở ở PR #300.**

## Chỗ kế hoạch, bản mẫu và mã lệch nhau

Kế hoạch viết theo v.274. Ngoài năm câu hỏi ở trên:

1. **Đợt 5 đã được làm gần hết ở nơi khác**, đang chờ gộp. #270 có hình và chỗ mặc cho 42 món World Tour. #271 và #272 có 12 Dấu ấn và năm vợt mới, đang tắt bằng `DAU_AN_MO`. Đừng vẽ lại. Đợt 5 chỉ còn đưa chúng vào màn Bộ sưu tập.
2. **Bốn vợt thành tựu “chưa có mã”** nay đã có trong #272.
3. **Tổng số ngày Thử thách** đã được #272 đếm ở `pik_daily.tong`, nhưng chỉ khi mở công tắc. Bản game cũ dựng lại `pik_daily` mỗi ngày nên làm mất trường này. Nên để module sự nghiệp là nơi đếm duy nhất, rồi cho vợt Ba Mươi Ngày đọc từ đó.
4. **Khung ảnh:** #270 đã có năm khung World Tour, chọn riêng từng nhân vật (`veKhung()`). Khung theo bậc gắn với người chơi. Chỉ được hiện một khung mỗi lúc, nên cần một chỗ chọn chung cho cả hai loại.
5. **Màn sau trận:** kế hoạch cho hiện một món mới lớn nhất, còn lại gom vào “và 2 món nữa”. Khung mẫu hiện hai món (Thợ vá lưới và Dấu sân Tokyo). Theo kế hoạch, trừ khi Trung chọn bản mẫu.
6. **Khung Tân binh:** bản mẫu có bảy khung, kế hoạch ghi sáu vì bậc 1 là bậc khởi đầu. Hình đã có đủ bảy.
7. **Trận sạch:** tờ hình thiếu chữ “từ mức Vừa”. Kế hoạch đúng.
8. **Thợ vá lưới:** luật Nhanh tính điểm mọi pha, nên 20 lỗi lưới trong trận chạm 11 gần như không xảy ra. Ô này thực tế chỉ lấy được ở luật Chuẩn. Tượng đài (8 lần) vẫn lấy được ở cả hai luật.
9. **Hình “Xin lỗi, lỡ tay”** còn dấu sao của Gemini ở ống quần nhân vật bên phải. Đã vẽ lại ở PR #300.

### Bản mẫu còn thiếu

Chưa có khung cho: màn tổng kết lần mở đầu; ruột các bộ Tủ cúp, Dấu sân, Kỹ năng, Hộ chiếu, Kệ vợt; chỗ chọn 3 món ghim và danh hiệu chính; thẻ ở phòng 2 máy; bậc 1 khi mọi thứ còn trống; bậc 7 khi hết mục tiêu; khách chưa đăng nhập; máy tính bảng, máy tính và điện thoại rộng 320 px. Dựng thêm khung rồi đưa Trung duyệt trước khi viết mã cho các màn này.

## Bản mẫu

![Sáu màn chính](su-nghiep/anh/man-chinh.webp)

![Lúc người chơi gặp](su-nghiep/anh/luc-gap.webp)

[Màn nằm ngang](su-nghiep/anh/man-ngang.webp) · [Huy hiệu và khung](su-nghiep/anh/to-hinh-bac.webp) · [20 ô Giời ơi đất hỡi](su-nghiep/anh/to-hinh-gioi-oi.webp) · [12 ô Khoảnh khắc và 8 bìa bộ](su-nghiep/anh/to-hinh-khoanh-khac.webp)

- Trang bấm được nằm ở `docs/su-nghiep/mau/*.html`. Mở thẳng tệp trong bản sao đầy đủ của repo, bắt đầu từ `su-nghiep.html`. Tên và cỡ từng khung ở `khung.json`.
- 74 hình ở `docs/su-nghiep/mau/hinh/`, chia theo `bac`, `khung`, `gioi-oi`, `khoanh-khac`, `bia`, `nhan-vat`, `khac`. Hình vẽ rộng khoảng 360–400 px. **Bản gốc cỡ lớn không có trong repo.**
- Các trang này được chuyển từ bản thiết kế gốc. `chay-mau.js` chỉ để xem mẫu, không đưa vào game.
- Số liệu trong mẫu là ví dụ. Tên và điều kiện lấy theo kế hoạch.
- Trong game dùng lại ảnh nhân vật (`AV`, `meAv()`) và tranh sân có sẵn, không chép `nhan-vat/` và `khac/` sang `site/`.

## Mã đang có, dùng lại được

Số dòng theo `site/index.html` ở `f7873f3`, sẽ xê dịch; tìm theo tên.

| Cần gì | Lấy ở đâu |
| --- | --- |
| Mốc trận | `onHook('start' \| 'hit' \| 'point' \| 'over' \| 'hocvien', …)`, dòng 2064 |
| Chế độ của trận | `S8.kind`: `match`, `tour`, `wt`, `watch`, `drill`, `mp`, `rank` |
| Số liệu trận | `stats` (`newStats`, dòng 2059): `by`, `winners`, `grades`, `kinds`, `pFaults`, `rallies`, `specials`; và `rallyMax` |
| Trận thắng với máy | `pik_wins` |
| Cúp Dễ, Vừa, Khó | `pik_cups` (`easy`, `mid`, `hard`), không tách đơn và đôi |
| World Tour | `wtGetSummary()`; trận thắng từng nhân vật ở `mastery[nhân vật].wins` (trong kho lưu là `mas[…].w`); quà ở `site/world-tour-rewards.mjs` |
| Học viện | `chuanHoa`, `demHuy`, `KHOA` trong `site/hoc-vien.mjs`; huy chương Bạc là `h >= 3`; `cap`, `tn` |
| Học chơi | `prefs.learned` |
| Lối chơi (4) | `PLAYSTYLES`, `pik_build` |
| Hình người chơi | `meAv()`; phòng 2 máy gửi qua `presence` và `cfg.ha`, `cfg.ga` |
| Đồng bộ theo tài khoản | `ACC_WT`, `accGopHo`, `accThieuWt`; kiểm ở `src/tai-khoan.test.mjs` |
| Ô Danh hiệu ở sảnh | `#hTitles`, `renderTourHome()` |

Bẫy cần nhớ:

- **`point` báo trước khi cộng điểm.** Trong hook đó `score` và `stats.winners` còn là số cũ. Đọc số liệu cả trận ở `over`.
- **Máy được mời trong phòng 2 máy** chỉ nhận `start` và `over`, không có `hit`, `point`. Đấu đôi online (`duoActive`) chặn cả `hit`, `point`, `over`.
- **Trận Giải nhóm không có `S8.kind` riêng:** gặp máy thì là `match`, gặp người thì là `mp`. Phân biệt bằng `GRP.play`.
- **Bấm Chơi lại giữa trận** báo `start` lần nữa mà không có `over`: xóa số đếm tạm ở mỗi `start`, trận đó không tính.
- **Lỗi bên mình có thể là của đồng đội.** `pFaults` tính cả đội. Ô hài nói “bạn” thì phải xét `B.lastA === P`. Bóng nảy hai lần không có người đánh, cần chọn cách tính cho trận đôi và ghi lại.
- **Vô địch Giải đấu** chỉ biết sau hook `over` của giải; World Tour báo thêm sự kiện `pik:wt-ket-qua`. Đăng ký hook mới sau các hook đó.
- **Mức Dễ** luôn chấm nhịp Chuẩn và tự giao sau 6 giây, nên không lấy được các ô về nhịp và 10 giây.

## Các đợt

Mỗi đợt một nhánh, một PR. Đợt sau chỉ bắt đầu khi đợt trước đã gộp và điều kiện chờ đã xong.

### Đợt 1 · Đếm ngầm (làm ngay)

Người chơi chưa thấy gì. Làm trước vì mỗi ngày chưa đếm là một ngày công sức không được ghi.

**Việc**

1. `site/su-nghiep.mjs`: danh mục bậc, mục tiêu, bộ, ô (ID ổn định, không đổi nghĩa sau khi phát hành) và phần đếm. Không chạm DOM, không gọi mạng, không ghi Sao.
2. Nối vào các hook trong `site/index.html` bằng một khối nhỏ, đặt sau các hook có sẵn. Không sửa luật trận.
3. Kho lưu riêng theo người chơi, khóa `pik_sn_v1:` + `u:<uid>` hoặc `guest`, có số phiên bản dữ liệu.
4. Thêm `pik_sn:'pik_sn_v1:'` vào `ACC_WT` và một dòng gộp trong `accGopHo`. Không thêm vào `ACC_KEYS`: bản game cũ gửi hồ sơ lên sẽ bỏ khóa nó không biết, còn đường `ACC_WT` giữ bản trên máy và gửi lại.
5. Đọc thành tích cũ theo bảng “Dữ liệu và cách đếm” của kế hoạch. Cúp cũ tính vào ngăn đơn.

**Cách tránh đếm trùng (đề xuất)**

- Số đã có nơi giữ thì đọc trực tiếp, không chép: trận thắng = `pik_wins` + tổng `mastery[*].wins` + phần đếm mới (Giải đấu, phòng 2 máy). Cúp, chặng, Học viện cũng vậy.
- `accGop` lấy số lớn hơn khi hai máy cùng chơi lúc mất mạng, nên cộng dồn sẽ thiếu. Bộ đếm mới nên tách theo mã máy ngẫu nhiên, `{maMay: số}`: gộp lấy số lớn từng máy, hiện thì cộng lại.
- Ô đã mở ghi ngày mở và không bao giờ đóng lại.
- Hồ sơ mỗi tài khoản bị giới hạn 200.000 byte. Chỉ lưu số đếm và ngày, không lưu nhật ký từng trận.

**Đếm và không đếm**

| Loại trận | Trận thắng, Đội hình, Dấu sân | Khoảnh khắc, Giời ơi |
| --- | --- | --- |
| Đấu với máy, Giải đấu, World Tour | Có | Có |
| Phòng 2 máy với bạn | Có | Không |
| Xem máy đấu máy | Không | Chỉ ô Huấn luyện viên ghế nhựa |
| Học viện, trận bỏ dở | Không | Không |
| Giải nhóm, Xếp hạng | Chờ câu 5 | Không |

**Xong khi**

- `src/su-nghiep.test.mjs` qua đủ: từng ô có ca đạt và ca sát mốc chưa đạt; cộng thành tích cũ, mở lại không cộng lần hai; gộp hai máy cùng chơi; máy chạy bản cũ; khách rồi đăng nhập; đổi tài khoản; dữ liệu hỏng; hết chỗ lưu.
- Thêm bài mới vào lệnh trong `.github/workflows/kiem-game.yml`, chạy lại toàn bộ lệnh đó cùng `src/tai-khoan.test.mjs`.
- Chạy `node scripts/tai-nguyen.mjs` sau khi thêm tệp trong `site/`.
- Một trận thử trên trình duyệt ở mỗi chế độ, so số đếm với màn kết quả. Cùng hạt giống, tỉ số trước và sau khi nối phải giống nhau.
- PR nói rõ giao diện không đổi, và số nào bắt đầu đếm từ ngày phát hành.

### Đợt 2 · Sự nghiệp (PR #285 đã gộp)

- **Việc:** màn Sự nghiệp, nút bậc thay ô Danh hiệu ở sảnh, dòng mục tiêu sau trận, màn lên bậc, màn tổng kết lần đầu, khung ảnh, danh hiệu.
- **Tệp:** tách `site/su-nghiep-ui.mjs` và `site/su-nghiep.css`, `index.html` chỉ mở màn. Dùng biến CSS và phông sẵn có, viền đều, nút chính vàng cam.
- **Xong khi:** người mới lên bậc 2 ngay ngày đầu; nút Đi ngay mở đúng chế độ; người chơi cũ vào thẳng đúng bậc, chỉ thấy một màn tổng kết; bậc không tụt; bậc 7 còn khóa cho tới khi có người thật thắng Pro.
- **Kiểm:** 320×568, 360×740, 390×844, 412×915, 740×360, 844×390, 768×1024, 1366×768; `scripts/qa`; bật giảm chuyển động; gửi Trung ảnh trước khi xin gộp.

### Đợt 3 · Bộ sưu tập (sau Đợt 2)

- **Việc:** Tủ cúp, Đội hình, Dấu sân, Kỹ năng, Khoảnh khắc, Giời ơi đất hỡi. Hình đã có, không cần vẽ lại 20 hình hài.
- **Xong khi:** ô trống nào cũng có cách lấy, tiến độ và nút Đi ngay; ô bí mật và ô hài chỉ có câu gợi ý; mỗi trận báo nhiều nhất một ô hài, mỗi ô một lần; món nằm ở hai bộ chỉ tính một lần vào tổng.
- Đưa hình vào `site/` thì ghi nhóm mới trong `docs/tai-san.json`, báo dung lượng tăng thêm trong PR.

### Đợt 4 · Thẻ tay vợt (sau Đợt 3)

- **Việc:** thẻ, chọn khung, danh hiệu “kiêm”, 3 món ghim, tạo ảnh ngay trên máy, hiện ở phòng 2 máy.
- Trường mới gửi qua `presence` phải tùy chọn, bản cũ bỏ qua được. Máy nhận kiểm ID theo danh mục rồi mới vẽ, không tin chữ nhận về.
- Bản Android cần thêm gói `@capacitor/share`: hỏi Trung trước khi cài. Chưa có thì nút lưu ảnh về máy.
- **Xong khi:** gửi được ảnh vào Zalo trên Android và iPhone thật. Không có máy thật thì ghi rõ là chưa kiểm.

### Đợt 5 · Hộ chiếu và Kệ vợt (chờ câu 3)

- Bắt đầu sau khi #270, #271, #272 và #279 đã gộp hoặc Trung bỏ. Kệ vợt có 12 cây: Vợt vàng, sáu vợt World Tour và năm vợt của #272; sáu vợt World Tour nằm chung với Hộ chiếu.
- **Xong khi:** đọc đúng quà của tài khoản, không cấp lại, không vẽ lại hình.

## Việc đang chạy song song

Xem lại danh sách PR trước khi bắt đầu; dưới đây là lúc 8 giờ sáng 25/12.

| PR | Chỗ có thể chồng |
| --- | --- |
| #282 Giải đấu 2.0 Đợt 1 | `site/index.html` phần Giải nhóm và phòng 2 máy. Không đưa thẻ tay vợt vào Giải nhóm cho tới khi Trung chốt kế hoạch đó |
| #269 → #270 → #279 → #273, và #270 → #271 → #272 (xếp chồng) | Hook `over` của World Tour, màn kết quả, ảnh ở sảnh, `accGopHo`, `pik_daily`, `world-tour-rewards.mjs` |
| Sửa kính của Lan | Ảnh Lan. Dùng ảnh trong game, không chép ảnh từ bản mẫu |
| #276 hình đại diện (đã gộp) | Màn mới gọi `meAv()`, không gọi `AV(pick.me)` |

`site/index.html` và `site/tai-nguyen.json` hay xung đột. Giữ khối nối nhỏ, nhập `main` trước khi xin gộp, rồi sinh lại `tai-nguyen.json` thay vì sửa tay.

## Quy tắc làm việc

- Chỉ gộp khi Trung nhắn “gộp” cho đúng PR. Không đẩy thẳng vào `main`, không đẩy ép.
- Không đụng bản đang chạy, không ghi vào Supabase thật. Kế hoạch này không cần SQL; nếu thấy cần thì dừng và hỏi.
- `#appVer` là `PIK! v.N` với N là số PR; CI kiểm việc này.
- Mỗi đợt kiểm thử hay mô phỏng tối đa 30 phút. Không dùng tài khoản thật.
- Thành tựu không thưởng Sao, không bán, không hết hạn, không quay ngẫu nhiên.
- Hình mới theo phong cách anime của PIK!, có thể vẽ bằng Gemini Pro. Sân phải là sân pickleball. Nút và thẻ dùng viền đều.
- Báo cáo cho Trung bằng tiếng Việt, ngắn. Nói rõ phần chưa kiểm được.
- Sau mỗi đợt làm việc: cập nhật bảng trạng thái và nhật ký ở đây, đẩy cùng mã, rồi so `HEAD` với `git ls-remote origin refs/heads/TÊN-NHÁNH`.

## Bắt đầu

```sh
git fetch origin
git switch -c codex/su-nghiep-dot-1 origin/claude/ban-giao-thanh-tuu-vo27q0
git merge origin/main
```

Tách từ nhánh bàn giao để tài liệu này đi cùng PR Đợt 1. Dùng thư mục làm việc riêng nếu máy đang mở việc khác.

## Nhật ký bàn giao

| Ngày | Ai | Commit | Đã làm | Kiểm thử | Việc kế tiếp |
| --- | --- | --- | --- | --- | --- |
| 25/12/2026 | Claude | commit đầu của nhánh bàn giao | Kiểm tra hiện trạng, chép kế hoạch, chuyển 16 khung mẫu và 74 hình vào repo, viết bàn giao. Không đổi mã game | 318 bài của `kiem-game.yml` trên `main`: 316 đạt, 2 `todo`. 16 trang mẫu mở được bằng Chromium, đủ hình, không lỗi | Codex làm Đợt 1; Trung trả lời năm câu hỏi |
| 25/12/2026 | Codex | `4142025`, `24bbdbd` · [#284](https://github.com/ThuKiem/pik-game/pull/284) | Đợt 1 trên `codex/su-nghiep-dot-1`, từ `a1241d2` đã nhập main `046b217`. Đếm ngầm, đọc dữ liệu cũ, gộp theo máy và tài khoản, cập nhật tài nguyên. Không đổi giao diện ngoài số v.284 | Lệnh kiem-game.yml gồm tài khoản giả, 366/367 đạt, 1 bỏ qua vì máy thiếu Python, 0 lỗi. Trước và sau đều đạt 13/13 bài game | Chờ Trung nhắn “gộp”. Chưa làm Đợt 2, chờ duyệt mẫu và chốt quà màu |

### Ghi chú Đợt 1 · PR #284

- Chrome cục bộ chặn mạng ngoài, so bản nền và bản có bộ đếm với cùng hạt giống. Tỉ số và pha dài nhất khớp ở Đấu máy (11–1, 35 chạm), Giải đấu (11–1, 18), World Tour Hà Nội gặp Minh (11–1, 66), xem máy (8–11, 19), phòng mô phỏng (11–0, 2). Với World Tour phải cố định nguồn ngẫu nhiên ngay từ khi tạo giải để gặp cùng đối thủ.
- Học viện không ghi trận. Giải nhóm gặp máy và Xếp hạng thử bằng cờ chế độ cục bộ, không tạo kho sự nghiệp. Giải nhóm giữ cách cộng `pik_wins` cũ. Chưa kiểm kết nối hai thiết bị thật hay máy chủ thật.
- Chỉ tính Tượng đài trong trận đơn vì không xác định được người bỏ bóng bên đôi. Chuỗi thua cùng đối thủ xét riêng từng máy. Ngày thử thách dùng một bit mỗi ngày để gộp hai máy không trùng. Bậc 7 khóa. Không cấp lại quà hay ghi Sao.
- Số mới bắt đầu từ bản phát hành gồm thắng Giải đấu và phòng hai máy, phân loại cúp, thắng theo sân và nhân vật ngoài World Tour, đôi và đồng đội, lối chơi, pha dài nhất, Khoảnh khắc, Giời ơi, tổng ngày thử thách. Cúp cũ xếp đơn.

## Nhật ký Đợt 2 · 25/12/2026

| Ngày | Ai | Commit | Đã làm | Kiểm thử | Việc kế tiếp |
| --- | --- | --- | --- | --- | --- |
| 25/12/2026 | Codex | `b961db2` · [#285](https://github.com/ThuKiem/pik-game/pull/285) | Nút bậc, tiến độ, Đi ngay, tổng kết khi mở Sự nghiệp lần đầu cho người cũ, lên bậc, chọn và tháo khung, danh hiệu. Bỏ quà màu. 14 ảnh WebP tăng 435.596 byte | 369/370 đạt, 1 bỏ qua do thiếu Python, 0 lỗi. Chrome cục bộ, không dùng Supabase thật | Trung xem ảnh và quyết định gộp riêng #285 |

- QA chạy 175 lượt, phát hiện nút sảnh bị che ở 568×320. Đã sửa và chạy lại 21 lượt cho sảnh, Sự nghiệp và sau trận, không có lỗi mới. Thêm Sự nghiệp vào scripts/qa/chup.mjs.
- Kiểm với giảm chuyển động ở 320×568, 360×740, 390×844, 412×915, 740×360, 844×390, 768×1024, 1366×768. Đã thử khách lên bậc 2 sau chiến thắng thứ ba, người cũ lên thẳng bậc 4, chọn khung và mở World Tour. Chưa thử điện thoại thật.
- Danh hiệu theo bậc hiện tại. Bậc 7 vẫn khóa. Chưa có giao diện Bộ sưu tập, ghim thẻ hay danh hiệu kiêm. Không có SQL, không thay đổi Sao.
- Nhập main `9db42f5` (#283 sửa kính Lan) vào nhánh Đợt 2, giữ v.285 và sinh lại danh mục 601 tệp.

## Nhật ký Đợt 3 · 25/12/2026 · Codex

- Trung duyệt mẫu cũ và ba mẫu mới Tủ cúp, Dấu sân, Kỹ năng. Chỉ triển khai sáu bộ. Không chọn màu, không đụng Supabase thật, không gộp trước khi Trung nhắn “gộp”. Trung yêu cầu đẩy liên tục để đổi tài khoản nếu hết hạn mức.
- Mốc 1 · Đã bổ sung kỷ lục, đếm ID duy nhất, mô hình dữ liệu và phần dựng màn trong site/bo-suu-tap*.mjs. Kiểm nền 13/13, kiểm su-nghiep 41/41. Chưa nối giao diện. Tiếp theo thêm CSS, ảnh và nguồn, nối hook và điều hướng, kiểm tra, mở một PR vào main và đặt appVer bằng số PR. Lấy đúng nhánh codex/su-nghiep-dot-3, không tách lại từ main.
- Mốc 2 · [PR nháp #286](https://github.com/ThuKiem/pik-game/pull/286). Đã nối sáu bộ, thông báo, nút Đi ngay, 38 ảnh và nguồn. Tiếp theo kiểm tra Chrome, thêm ca tự động và chạy lại CI. Mẫu bổ sung ở [mau-dot-3.png](su-nghiep/anh/mau-dot-3.png).
- Mốc 3 · Kiểm sáu màn ở tám cỡ trên Chrome với dữ liệu giả. Đã sửa Escape, bìa và thẻ. Đang kiểm nút Đi ngay, thông báo và thêm kiểm thử.
- Mốc 4 · 46/46 bài Sự nghiệp đạt. Trên Chrome đã thử 5 nút Đi ngay (Giải đôi, nhân vật, sân, khoa, lối chơi) và mở lại không lặp tổng kết. Còn chạy toàn bộ lệnh CI, kiểm màn kết quả và chuyển PR khỏi nháp.
- Mốc 5 · Bàn giao tại `2c51378` trên `codex/su-nghiep-dot-3`. Giao diện đã nối ở `f13361c`, sửa phím quay lại và thẻ ở `38974d1`. Tài khoản tiếp theo lấy bản mới nhất của chính nhánh này và tiếp tục trên [PR #286](https://github.com/ThuKiem/pik-game/pull/286).
  - Đã chạy lại trên Windows với Node v26.15.0. Kiểm nền đạt 13/13, Sự nghiệp đạt 46/46. Lệnh trong `.github/workflows/kiem-game.yml` gồm cả hai nhóm trên, đạt 374/375, không lỗi. Bỏ qua một bài kiểm tra công cụ ghép cũ từ chối ghi vào `site/` vì môi trường kiểm thử không tìm thấy Python.
  - Còn kiểm trực tiếp màn kết quả sau trận, đối chiếu thông báo mở nhiều ô và thử mở lại để kiểm tra không báo trùng. Xem kết quả các workflow còn lại trên PR, kiểm bài bị bỏ qua ở môi trường có Python và cập nhật nhật ký trước khi chuyển PR khỏi nháp. Chưa gộp hay phát hành.

### Mốc 6 · Màn kết quả sau trận

- Cả 8 workflow GitHub Actions của `927605c` đã đạt, kể cả kiểm máy chủ, Windows và giao diện.
- Chrome cục bộ, dữ liệu khách giả, chặn mạng ngoài. Dùng `__pik.score` và `__pik.showOver` để tạo kết quả sau khi vào trận nhanh. Thắng 11–8 mở ba ô, hiện “Đi nhẹ nói khẽ” và “và 2 món nữa”. Mở chi tiết, nhấn Escape qua bộ và danh sách để về kết quả. Đấu lại thắng 11–8, tải lại trang rồi thua 8–11 đều không báo trùng. Chưa thử trên điện thoại thật.
- Khi hiện cả ô mới và mục tiêu, nút cuối bị cắt ở 320×568, hai nút cuối khuất ở 568×320. Đã thu gọn khoảng cách, cập nhật danh mục 642 tệp và thêm kiểm tra vị trí cùng khả năng bấm bốn nút trong `scripts/qa/chup.mjs`.
- Chạy lại `node scripts/qa/chup.mjs --man=tran-ketqua --co=320x568,320x640,390x844,430x932,768x1024,568x320,844x390,1366x768 --anh` đạt 8/8, không lỗi trang. Chạy `node --test src/game.test.cjs src/su-nghiep.test.mjs src/qa-giao-dien.test.mjs` đạt 61/61.
- Xem [CI của PR #286](https://github.com/ThuKiem/pik-game/pull/286/checks) theo commit mới nhất. Giữ PR nháp, chưa gộp.

## Mốc dài hơi · 25/12/2026 · Claude

- Trung yêu cầu kéo dài đường lên bậc. Chỉ đổi bảng `bac` trong `site/su-nghiep.mjs` cho bậc 3 tới 7, bậc 2 giữ nguyên. Số trận ước tính ở [kế hoạch](su-nghiep/KE-HOACH.md#con-đường-sự-nghiệp).
- Thêm hai số đo: `theBac` (thẻ nhân vật nấc 2) và `vang` (huy chương Vàng). Không thêm kho lưu, bậc đã đạt không tụt. Luật 1 chính và 3 trong 5 phụ giữ nguyên; bậc 7 vẫn khóa.
- Máy sắp khó lên (Trung chốt 25/12/2026) sẽ kéo dài thêm. Khi gộp phần đó thì chạy lại ước tính trước khi đổi mốc lần nữa.

## Nhật ký Đợt 4 và 5 · 25/12/2026 · Claude · PR #300

- **Thẻ tay vợt** là thẻ thứ ba trong màn Thành tựu: `site/the-tay-vot.mjs` (dữ liệu, gói gửi, vẽ ảnh) và `site/the-tay-vot-ui.mjs` (màn chọn). Có khung ảnh, danh hiệu sau chữ “kiêm”, ba món ghim, ba con số và ảnh 1080 × 1350 vẽ trên máy. Chưa chọn thì thẻ tự lấy món mới nhất, mỗi bộ một món.
- Kho `pik_sn_v1` thêm trường `the` gồm `kiem`, `ghim`, `luc`. Gộp hai máy thì lần chọn sau thắng.
- **Khung đủ bộ:** số 11 Hộ chiếu, 12 Dấu sân, 13 Giời ơi trong `khungBo`. Mỗi lúc một khung: khung Thành tựu đang gắn thì khung World Tour ẩn; gắn khung World Tour trong Tủ đồ thì khung Thành tựu được tháo.
- **Phòng 2 máy:** `presence` có thêm trường tùy chọn `the` với mã bậc, danh hiệu, món ghim, khung. Máy nhận tra tên và hình bằng `nhanThe()`, mã lạ thì bỏ. Phòng Giải nhóm chưa hiện thẻ.
- **Hộ chiếu và Kệ vợt** lấy tên, cách nhận và hình từ quà World Tour có sẵn. Năm vợt của PR #272 nằm trong `sapCo` ở `site/bo-suu-tap.mjs`, hiện “Sắp có”. Khi gộp #272 thì bỏ khỏi `sapCo` và thêm cách nhận; bài kiểm “đủ tám bộ” sẽ báo nếu quên.
- **Trận Giải nhóm** thôi cộng vào `pik_wins`. Trận đã cộng trước đây giữ nguyên vì không tách ra được. Trận Xếp hạng vốn không tính.
- Bản Android chưa có gói `@capacitor/share` nên nút gửi có thể không hiện, khi đó còn nút lưu ảnh. Chưa thử gửi Zalo trên điện thoại thật.
- **Bậc Huyền thoại đã mở** theo lời Trung: vô địch World Finals mức Pro và 3 trong 5 mục tiêu phụ. Đã ước tính lại theo máy ở PR #303, xem [kế hoạch](su-nghiep/KE-HOACH.md#con-đường-sự-nghiệp).

## Bậc 6 bỏ Paris · 25/12/2026 · Claude · PR #306

- Mục tiêu chính của Nhà vô địch còn Singapore và Tokyo, đều mức Khó. Paris đánh mức Pro từ #303 nên để người chơi tự chọn. Bậc đã đạt giữ nguyên, kho lưu không đổi.

## Kiểm bố cục · 25/12/2026 · Claude · PR #309

- Quét 28 màn của Thành tựu ở 43 cỡ, từ 280×653 tới 4139×2327, gồm phóng to và thu nhỏ trình duyệt từ 33% tới 400%, với ba hồ sơ giả (mới, giữa đường, đủ mọi thứ). Đo tràn chữ, tràn nút, đè nhau, nút nhỏ, ảnh hỏng.
- Đã sửa: màn lên bậc bị huy hiệu chiếm hết chỗ khi thu nhỏ; hàng bảy huy hiệu bị cắt ở máy hẹp hơn 320; tên màn dài chạm nút trở về; số trận từ 10.000 tràn ô; tên dài đè chữ trạng thái trong phòng 2 máy.
- Bộ kiểm `scripts/qa/chup.mjs` có thêm ba màn: Bộ sưu tập, Hộ chiếu, Thẻ tay vợt.
