# World Tour · Bàn giao giao diện

Cập nhật 24/12/2026. Trung yêu cầu: "Rà soát lại toàn bộ chức năng World Tour, điều chỉnh cân đối giao diện, nút, chữ,... ở mọi kích cỡ màn hình, kể cả thu phóng đồng bộ ở PC. Mình test trên điện thoại xoay ngang nhiều thành phần đè lên nhau, mất góc..." Nhánh `claude/world-tour-can-doi-9q2lce`, dựng từ bản chính v.238, PR #240. Trung cho gộp ngay khi xong (24/12). Ảnh trước và sau: /mnt/project-files/pik-handoff/world-tour-2026-12-24.

## Nguyên nhân lỗi ở điện thoại xoay ngang

1. **Áp nhầm bố cục máy tính.** `world-tour-ui.css` có `@media(min-width:900px)` cho máy tính. Điện thoại đời mới xoay ngang rộng 915 đến 998 px nên ăn luôn luật này: logo to gấp đôi, nằm dưới tab "Bản đồ"; tên giải và nút Phòng giải bị đẩy khỏi màn. Đợt 05 chỉ thử 568×320 và 844×390 nên không thấy.
2. **Không chừa tai thỏ và góc bo.** Đầu trang chỉ chừa mép trên, thân trang chỉ chừa mép trái, nên nút Quay lại và ô điểm nằm trong góc bo.
3. **Mốc lệch với thu phóng.** `#wtScreen` phóng theo `--tls` (PR #228), còn media query đo cỡ cửa sổ thật. Cửa sổ cao 431 đến 540 px có khung bên trong chỉ cao 390 px mà không ăn luật màn thấp.
4. Tab đặt `position:absolute` với lề ước lượng, nên đổi cỡ chữ là đè.

## Cách làm mới

- **Bốn khuôn màn, không chồng nhau**, cùng mốc với `tiLe()` trong `index.html`: dọc dưới 600 px, dọc từ 600 px, ngang thấp tới 540 px, ngang cao từ 541 px. Đổi mốc ở một nơi thì đổi cả nơi kia; `src/world-tour-ui.test.mjs` canh việc này. Đừng thêm mốc bề ngang cho màn ngang.
- Cỡ chữ, lề, chiều cao nút là biến ở `.wt-app` (`--chu`, `--ten`, `--nut`, `--cham`, `--g`, `--p`…), mỗi khuôn đặt lại. Đo theo màn thì dùng `--vw`, `--vh`, `--cao`, không viết `vh`, `vw` trực tiếp.
- `.wt-top` gộp logo, tab và điểm; màn ngang thấp xếp một hàng bằng flex.
- `.wt-san` là tấm bản đồ đúng tỉ lệ trong khung `.wt-map`; ghim, đường bay và hình nền cùng nằm trên đó nên luôn khớp.
- Màn ngang: bản đồ, danh sách, hộ chiếu, phòng giải, kết quả vừa một màn, nút chính luôn thấy. Phòng giải hai cột: xem bên trái (`.wt-ve`), chọn người và bấm nút bên phải (`.wt-act`). Danh sách và ô chọn người cuộn riêng khi máy quá thấp.

## Lỗi chức năng đã sửa

- Nút Quay lại của Android (và vuốt lùi) ở World Tour hiện "Bấm Quay lại lần nữa để thoát game" rồi thoát game. Nay lùi từng bước: phòng giải, bản đồ hay danh sách, sảnh.
- Danh sách → nút Phòng giải → Quay lại nhảy sang Bản đồ. Nay về đúng Danh sách.
- Đang cuộn mà sang màn khác thì màn mới mở ở giữa trang. Nay về đầu trang; chọn tay vợt thì giữ nguyên chỗ cuộn.
- Điểm của mình có hai chữ số chỉ tô đỏ chữ số đầu.

Luật, điểm, quà và tiến trình đã lưu không đổi.

## Máy hẹp 320 px (sửa tiếp ở PR #241)

- Ô điểm lòi khỏi đầu trang, nhãn Tokyo và la bàn bị mép bản đồ cắt, chữ Singapore tràn ô ở Hộ chiếu. Hai chỗ đầu đã chỉnh ngay trước khi gộp #240 nhưng chưa đo lại; la bàn và Singapore sửa ở #241. Bản đồ thế giới nay cắt nhiều nhất 3% mỗi bên.
- Vì sao phép đo bỏ sót: nó chỉ so với mép màn hình và vài khung ảnh, sai số lớn hơn phần bị cắt, và dùng điểm ngắn. Nay `scripts/world-tour/xem` so từng khối và từng dòng chữ với mọi khung bao nó, so lề hai đầu, kiểm la bàn, và có `&dai` cho số dài nhất (4.600 điểm, 128 danh hiệu). Đã chạy lại trên bản lỗi để chắc nó bắt được.
- Thanh cuộn ngoài cùng của trình duyệt PC chiếm 15 px làm khung lệch trái ở màn cuộn được: đã ẩn như các khung bên trong, phép đo báo THANH-CUON nếu có lại.

## Đã kiểm

- Đo 22 trạng thái ở hơn 30 cỡ, từ 320×568 tới 3440×1440, bằng `scripts/world-tour/xem`.
- Luồng thật từ sảnh tới vô địch và về sảnh: 19 mục ở 568×320, 844×390, 932×430, 390×844, 1366×768, đồ họa 3D giả.
- Bài mã `node --test src/*.test.mjs src/*.test.cjs`.

## Chưa kiểm, còn để ngỏ

- Chưa thử trên điện thoại thật, iPhone thật hay Safari. Tai thỏ là giả lập 59 px mỗi bên.
- `scripts/kiem-world-tour-ui.mjs` và `kiem-world-tour-tran.mjs` cần Chromium có WebGL, chưa chạy ở máy này.
- Lõi có dữ liệu nhánh đấu (`wtGetEvent().bracket`) nhưng màn Tour chưa có chỗ xem nhánh đấu và đối thủ sắp gặp. Ngoài yêu cầu lần này, chưa làm.
- Quà của World Tour chỉ hiện ở màn hết trận, chưa có trang xem lại.
