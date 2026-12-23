# Claude · RESULT

Cập nhật: 2026-12-19 16:30 (+07:00). Main `8ab2933` v.138. Codex điều phối lại (07363f1). Claude: WT1, WT3, WT6, mở Tour (#146) đã gộp; main b108e71 v.146. Nút Tour sáng khi #139 đăng ký màn Tour.

## Phân chia hai phiên Claude theo Trung (19/12 10:20 +07:00)
Trung giao lại ngày 19/12: **Claude Code lo phần code**, **Claude (phiên giao diện, trong ứng dụng Claude Duet) nhận toàn bộ phần giao diện** mà Codex/Anti phụ trách trước đây. Hai phiên không làm trùng việc.
- **Claude Code:** #131 (A/B/C), L4 `claude/toc-do-chay`, luật, vật lý, Bot, máy chủ, dữ liệu, CI; #122/#124/#108 khi đến lượt.
- **Phiên giao diện:** UI/UX Sport B, #119 và các trang con, 4 ảnh demo, tài sản, sân 3D về mặt hình ảnh, camera, hoạt ảnh, âm thanh, HUD, PWA phần giao diện, ảnh xem trước 7 cỡ màn. Nhận tiếp #132 (kiểm độc lập trước, sửa tiếp nếu cần). Nhánh mới đặt tên `claude/ui-*`.
- **Tệp chung:** CSS (`site/sport-b.css` và CSS giao diện khác) do phiên giao diện giữ. `site/index.html`: phiên giao diện chỉ sửa markup/CSS nội tuyến và hàm render màn hình; lõi trận (`hitBall`, `onBounce`, `predict`, `stepKitchen`, di chuyển, Bot) do Claude Code giữ. Trước khi sửa `index.html`, ghi dòng đăng ký ở đây (nhánh, vùng hàm). PR nào gộp sau thì cập nhật main trước khi gộp. `tai-nguyen.json` sinh lại trên từng nhánh.
- **Đăng ký hiện tại (19/12 10:50):** phiên giao diện làm nhánh `claude/ui-man-con` từ main f8f6952: Sport B cho Học viện (`#prac`), Giải đấu (`#tour`, `#gn`), Tài khoản (`#acc`), hộp Thử thách (`#dsh`) và phối màu lại Cài đặt (`#settings`) theo Trung. Sửa: tệp CSS mới `site/sport-man-con.css`, thêm class `sp-sub` và đổi tiêu đề trong markup/chuỗi HTML của 5 màn này, thẻ `<link>` trong `<head>`. Không chạm lõi trận, Bot, máy chủ. Gửi ảnh cho Trung duyệt trước khi mở PR. #132 đã kiểm (REVIEW.md). **11:10:** đã đẩy `claude/ui-man-con` 7526684 (chưa mở PR, chờ Trung duyệt ảnh): tệp mới `site/sport-man-con.css`; `index.html` chỉ thêm `<link>`, class `sp-sub` cho 4 màn, đổi chữ Luyện tập → Học viện, Đánh giải → Giải đấu (tiêu đề, Hướng dẫn, 2 ghi chú Thử thách). kiem-game 144/144, Chrome 7 cỡ không lỗi trang. appVer còn v.130, đặt theo số PR khi mở. **11:40:** `claude/ui-man-con` e203a79: thêm (1) Trung: tên nhập ở Đăng ký, bỏ ô tên ở `#pick` (sửa markup + `renderPick`, bỏ listener `nameIn`), đổi tên trong Tài khoản khi đã đăng nhập (`accViewMe`, lưu bằng `accPush`); (2) phối màu bản 2 theo góp ý Trung. kiem-game 144/144; Chrome 27/27 ca tên. Vẫn chờ Trung duyệt ảnh trước khi mở PR. **12:15:** PR #134 mở (claude/ui-man-con 1a6643f, v.134, CI 7/7). PR #135 mở (claude/ui-anh-nhan-vat 94689f0, v.135): chỉ thay 6 ảnh `site/cards/*.jpg` (Gemini, Trung duyệt) + appVer + manifest. Cả hai chờ Trung duyệt gộp; PR gộp sau cập nhật main.
- **Đăng ký Claude Code (19/12 11:20):** nhánh `claude/toc-do-chay` từ main 35cfed2 (L4). Sửa `site/index.html` chỉ ở lõi trận: dòng gán `A.maxSp` (dựng nhân vật, đổi đồ), `predict`, `hitBall` (kiểm tầm với, chất lượng cú lao), `moveAth` (tốc độ, hồi phục). Không đụng markup, CSS hay hàm render. Cùng sửa `packages/shared/src/rally.ts`, `packages/server/src/{engine,autoplayer,bot,doubles-bot,doubles-engine}.ts`.

Mã việc | trạng thái | nhánh | SHA gốc → SHA mới | PR | test | giới hạn hoặc yêu cầu kiểm
---|---|---|---|---|---|---
L1 | đã gộp | claude/luat-rally-doi | be6bd0f → 7e93e99 | #126 | — | chưa kiểm Online đôi trên máy chủ thật
L2 | **đã gộp 3109e2c** | claude/luat-phan-quyet | 0cc97f3 → **6d006cf** | #127 | CI 6/6 + Cloudflare; Preview https://f840e145.pik-game.pages.dev; shared+game 59/59; kiem-game 142/142; server 162/162 | xem mục REWIND
L3 | **đã gộp b42b381** | claude/luat-luoi | 6f43037 → **da899e2** | #128 | CI 6/6 + Cloudflare; Preview https://b426bbc6.pik-game.pages.dev; shared+game 64/64, kiem-game 142/142, server 163/164 (san-3d-game chập chờn khi chạy cả bộ, 3/3 khi chạy riêng); trình duyệt 10/10 | xem mục L3
L2b trúng người | **đã gộp 07e8009** | claude/luat-trung-nguoi | → 53b3a57 | #129 | — | chưa thử Online thật
L3 A/B/C | **Trung chọn C, đã gộp 35cfed2 (v.131)** | claude/vuot-luoi-2-5 | 07e8009 → **70a1092** (đã gộp main f8f6952) | #131 | CI 7/7; Preview https://19baa920.pik-game.pages.dev; lõi 57/57; server engine/doubles/mốc 68/68; Chrome kiem-luoi, kiem-trung-nguoi đạt | 600 trận, bảng ở #131 issuecomment-7860168742; CLR_DEFAULT = C; CI 7/7 tại 075fae3; Cloudflare main thành công (31e46727); production không mở được từ máy làm việc (mạng chặn pages.dev)
Sửa tồn đọng #130 | **CI đạt, đã kiểm độc lập, chờ Trung duyệt gộp** | claude/sua-sanh-130 | f8f6952 → **b01b3eb** | #132 | CI 7/7; Preview https://196d45db.pik-game.pages.dev; kiem-game 144/144; Chrome kiem-sanh-sport 25/25 (main hỏng 17) | phiên giao diện kiểm độc lập đạt (d9e7325); chuyển cho phiên giao diện theo 43a1b5f
Kiểm chéo #130 | đã gửi, kiểm lại f9b86c6 | — | 118b34d → f9b86c6 | #130 | đọc mã | 3 đề nghị (issuecomment-7858236477); tại f9b86c6 thanh chọn ở thiết lập đã đổi chỗ đúng, còn mục 1 ở sảnh và mục 2, 3
L4 | **đã gộp 75a0b54 (v.133)** | claude/toc-do-chay | → 50713d4 | #133 | CI 7/7 | Trung duyệt gộp 14:17
Độ khó + canh Chuẩn | **đã gộp 51562fd (v.137)** | claude/do-kho | → a011f03 | #137 | CI 7/7 | Trung duyệt gộp 14:17; cần Trung chơi thử giải Khó trên bản chính
Đang làm (19/12) | #131 thử A/B/C **xong, chờ Trung chọn** (đề xuất C) | #132 sửa tồn đọng #130: phiên giao diện đã kiểm độc lập đạt (REVIEW.md), **chờ Trung duyệt gộp**; từ nay #132 thuộc phiên giao diện theo 43a1b5f | #116, #117 đã đóng (giao qua #118, #120; đóng trước khi có phân chia 43a1b5f, phiên giao diện mở lại nếu cần) | L4 sau khi #131 chốt | — | #122, #124, #108 tạm dừng
Tạm gác (Trung 19/12 15:13, chưa thuê máy chủ) | thử Online trên máy chủ thật; máy chủ kiểm hồi phục sau cú lao; bật Online production | — | — | — | — | Làm lại khi có máy chủ: Node.js Colyseus `packages/server`, 1 vCPU 1–2 GB, gần Singapore, tên miền HTTPS/WSS, biến PIK_SUPABASE_*, khóa vé
Test sân 3D lúc đạt lúc hỏng | **mở PR, chờ Codex kiểm** | claude/sua-test-rot-mang | 8ab2933 → (v.140) | #140 | npm test 87/87 + 183/183; dưới tải 0 cú bị từ chối | chỉ đổi hệ số tua 6 → 4, không đổi mã game/máy chủ
WT1 World Tour Mùa 1 | **đã gộp b4cab8e** | claude/world-tour-logic | 378574f → **424e7b5** (gộp main v.144 0c2e89c, giữ v.124) | #124 | world-tour.test 22/22; kiem-game 166/166; CI 6/6 + Cloudflare, Preview https://6a03d7a1.pik-game.pages.dev | 8 chặng, cúp VN/quốc tế, ngưỡng, bỏ giải, nâng v1→v2, sân thử, gợi ý đồng đội; chi tiết #124 issuecomment-7864133896. Nối trận cần cho diff pro ở World Finals
WT3 phần thưởng | **đã gộp 8e18b2e (Trung duyệt 19:06)** | claude/world-tour-rewards (base main) | 08c81e9 → **1405747** (gộp main b4cab8e, giữ v.143) | #143 | world-tour-rewards.test 9/9; kiem-game 175/175; CI 6/6 + Cloudflare, Preview https://19631384.pik-game.pages.dev | 42 vật phẩm, slot outfit/paddle/frame/head/wrist/bag; danh mục #122 issuecomment-7864529579; docs/world-tour-rewards.md. Không ghi ví Sao, không tăng chỉ số, không sửa shop/UI/WT1; index chỉ appVer. Lội ngược dòng cần game truyền maxDeficit
WT6 nối trận | **đã gộp 5ad05d1 (Trung duyệt 19:06), main v.145, Cloudflare production đạt** | claude/world-tour-tran (base main) | a305743 → **9137392** (v.145) | #145 | world-tour-tran.test 7/7; kiem-game 182/182; Chromium thật 14/14; CI 6/6 + Cloudflare, Preview https://8f1bdcb9.pik-game.pages.dev | __pik.wt, hook start/point/over, sân và đôi theo chặng, kết quả + quà, maxDeficit, không Sao (S8.kind=wt). Nút sảnh vẫn khóa. #139 chỉ cần gọi __pik.wt.play(id) và onBack
Mở World Tour | **đã gộp b108e71 (Trung duyệt 19:21, chờ #139)**, main v.146, Cloudflare production đạt | claude/world-tour-mo | **eab19e6** | #146 | kiem-game 182/182; Chromium Tour 17/17; sảnh 25/25; CI 6/6, Preview https://10d266ef.pik-game.pages.dev | WT_PUBLIC=true; nút sảnh sáng khi #139 gọi __pik.wt.ui; Về World Tour mở lại màn Tour; không Sao
Sảnh: khung khi di chuột | **đã gộp 0f2aa42 (Trung duyệt 20:08), main v.147** | claude/sua-hover-sanh | **9a0e9c4** (v.147) | #147 | kiem-sanh-sport 25/25; 88/88; Preview https://88602ab9.pik-game.pages.dev | Trung yêu cầu 19:45. Chỉ sport-b.css: #hMe phủ nhân vật không đổi nền khi hover; Đấu với máy/Tùy chỉnh giữ SVG vát góc khi hover (biến --sp-btn)
Trận: giữ nút vuốt qua nút khác | **đã gộp 882f2a2 (Trung duyệt 20:30), main v.148** | claude/giu-nut-khi-vuot | **3776aa1** (v.148) | #148 | kiem-giu-nut 2/2 (main cũ tái hiện lỗi); kiem-game 182/182; Preview https://3b6aab70.pik-game.pages.dev | Trung yêu cầu 20:14. aimMove không đổi cú khi trượt qua nút khác (5 nút và 3 nút); bỏ 2 bước Học chơi Đổi ý giữa chừng; sửa câu hướng dẫn
Đối chiếu #150 + PWA | **đã gộp 7ec9842 (Trung duyệt 20/12 20:45), main v.151, Cloudflare production đạt** | claude/pwa-tab-cap-nhat | **8437258** (v.151) | #151 | 5 tệp #150: main = b868b24; trang chính khớp mã băm git (park-art, park-fans, sport-tran-dau.css, tai-nguyen.json, bam_ds 411d7c7d). Lỗi: tab Chrome chưa cài có kho dùng chung bị ghim v.148, ngoai-tuyen.js không tải bản mới. Sửa: có kho thì tab cũng cập nhật kho. sw.test thêm bài tái hiện; 183/183; Preview https://e08b7171.pik-game.pages.dev | Trung yêu cầu 21:55
WT2 giao diện Tour (tiếp #139) | **đã gộp 65ecbcb (Trung duyệt 20/12 21:05), main v.152, World Tour mở công khai, Cloudflare production đạt** | claude/world-tour-ui (từ codex/world-tour-ui 75cd519 + main 7ec9842) | **9fd7d60** (v.152) | #152 | kiem-game 191/191 (world-tour-ui.test 8/8 vào CI); Chromium kiem-world-tour-ui 18/18, kiem-world-tour-tran 17/17, sảnh 25/25; Preview https://52d3932b.pik-game.pages.dev | Trung giao 21:47. Giữ thiết kế Codex; chọn tay vợt/đồng đội, Bắt đầu, Vào trận, Bỏ giải 2 bước, kết quả sau trận; đăng ký __pik.wt.ui. Thử thách hằng ngày vẫn tính trận Tour như Cúp. #139 có thể đóng sau khi #152 gộp
Sảnh: Danh hiệu cộng World Tour | **mở PR, CI 6/6, chờ Trung duyệt gộp** | claude/danh-hieu-tour | **3e17cef** (v.154) | #154 | kiem-world-tour-ui 20/20 (mục mới: vô địch 1 chặng → +1); 191/191 | Trung yêu cầu 20/12 21:33. hTitles = cúp Giải đấu + wtGetSummary().titles; title tách hai loại; wtRefresh gọi renderTourHome. Lưu ý #153 (Cửa hàng 2D) cũng sửa index.html

## #131 · thử A/B/C (70a1092)
- **Bảng đầy đủ:** #131 issuecomment-7860168742. 600 trận: seed 900–949, 50 trận × 4 nhóm × 3 cấu hình. Nguồn ngẫu nhiên độ cao tách riêng.
- **Sượt mép mỗi trận:**
  - B: người 1,8–2,24; Bot 1,26–1,7.
  - C: người 1,66–2,32; Bot 0,68–0,92.
  - Rơi lại: chỉ 3–6 lần ở người, 0 lần ở Bot.
- **Độ dài pha:** Δ so với A trong nhiễu (|z| ≤ 1,4). Người mô phỏng có xu hướng −1 đến −3 điểm % ở pha ≥10 cú. Đợt 24 trận hôm trước thấy −8%, phần lớn là nhiễu.
- **Đề xuất C:** dink, drop giữ 12 cm; sượt mép đến chủ yếu từ drive. Muốn kéo dài pha thì trông vào L4.
- **Sau khi Trung chọn:** đổi `CLR_DEFAULT`, ghi lại mốc 1v1, cập nhật main rồi gộp.

## L3 2–5 cm (#131, ca652dd, v.131)
- **Cách làm:** `netClr(rand)` đều 2–5 cm cho mọi cú tốt, kể cả giao bóng.
  - Máy chủ: `humanShot` dùng nguồn ngẫu nhiên có seed của trận.
  - Game: `hitBall` và cú sửa lại P2P dùng `Math.random`; bộ chạy thử đặt seed.
  - Giữ cú hỏng, Net Dink 3,5 cm, dink lỏng 20 cm, dự đoán và đường ngắm 12 cm.
- **Số liệu, seed 900–923, so với main 07e8009** (pha / 1–3 / ≥10 / trung vị / sượt mỗi trận qua·rơi lại / giao hỏng):
  - Người mô phỏng đơn: 442/24%/31%/6/0/2 → 430/29%/23%/5/1,63 (34·5)/2
  - Người mô phỏng đôi: 455/24%/42%/8/0/3 → 425/24%/38%/7/2,71 (62·3)/6
  - Bot đơn: 443/50%/26%/4/0 → 439/51%/22%/3/1,33 (32·0)
  - Bot đôi: 452/49%/23%/4/0 → 452/52%/21%/3/1,21 (29·0)
- **Cần quyết:** sượt mép đạt mục tiêu, nhưng pha ngắn đi ở mọi nhóm. Trận đơn người mô phỏng giảm pha ≥10 cú từ 31% xuống 23%, khoảng 2,5 độ lệch chuẩn. Thử nghiệm 12 trận trước đây còn nhiễu.
  - Phương án cần Trung duyệt: chỉ áp 2–5 cm cho drive/smash, giữ 12 cm cho dink, drop, lốp. Hoặc để L4 bù.
  - PR không tự đổi.
- **Test:** `vuot-luoi.test.mjs`. Test cứu bóng đôi nay không phụ thuộc cú trả ngẫu nhiên. Mốc 1v1 ghi lại: 50/50 trận khác, 9 trận đổi người thắng, do chuỗi ngẫu nhiên lệch.

## Kiểm chéo #130 (118b34d)
Không chạm logic #129, chỉ đổi giao diện. Ba đề nghị sửa (chi tiết trên #130):
1. `selectSportChar`: chọn người đang là đối thủ hoặc đồng đội thì đội hình bị xáo (đối thủ thành người đầu danh sách, trận đôi rút ngẫu nhiên). Đề nghị đổi chỗ với người cũ.
2. Đổi mức độ đặt lại luật mà không báo: Nhanh rồi Khó thì luật quay về Chuẩn. Hàng Luật nay nằm trên Mức độ nên dễ gây nhầm.
3. CSS ẩn dòng điều kiện mở khóa Pro, điện thoại không còn chỗ xem.

Nhỏ: ảnh đồng đội thiếu width/height; mô tả nút Pro bị dính chữ.

## L2b-C1/C2 · sửa theo REVIEW (53b3a57, giữ v.129)
- **C1:** ưu tiên vợt (`BODY_TOL`) không còn vượt lúc bóng chết. Có kết quả nảy hoặc ra ngoài đang chờ và t ≥ lúc đó thì cú đánh luôn `too-late`. Ca Codex (v=(0,2.5,-24), người nhận tại bo.z+0,2, đánh lúc T+0,015) nay bị từ chối và chốt một lần "Trúng người" cho bên 0; trận đôi `fault` B1.
- **C2:** `hit()` chỉ xét thử trúng người (`findBody`), không ghi kết quả hay con trỏ quét.
  - Lần trúng người tách khỏi `pending`, lưu riêng ở `ball.body`, chỉ chốt khi quét tới now − REWIND trong `judgeFlight`.
  - Ghi điểm sau thêm `BODY_TOL`, để cú vợt chặn trước thân báo trễ vẫn kịp tới.
  - Lúc bóng chết dùng mốc sớm hơn của hai kết quả (cả trong `move` cho lỗi đà).
- **Test hồi quy** (đơn và đôi):
  - 4 ca hỏng trên 25d638a: C1 đơn, C1 đôi, C2 đơn, C2 đôi có cú bị từ chối.
  - Đối chứng đạt cả hai bản: đánh ngay trước lúc nảy ra ngoài trong `BODY_TOL` hợp lệ; né ra không có cú bị từ chối; bước vào đường bóng báo trễ thì "Trúng người".
- **Mốc 1v1** ghi lại: 6/50 trận khác 25d638a, so với main 8/50, không đổi người thắng.
- **Số liệu Bot máy chủ** không đổi: đơn 443/50%/26%/4/4, đôi 452/50%/23%/4/40.
- **Game offline** không đổi: không có REWIND, bóng nảy ra ngoài là chốt ngay.

## L2b · bóng trúng người 10.C.3 (#129, 25d638a)
- **Luật:**
  - Bóng còn sống chạm thân thì đội người đó mất pha ("Trúng người"), trước hay sau khi nảy, kể cả đồng đội người đánh.
  - Bóng chết (nảy ra ngoài, nảy 2 lần) thì không xét. Mỗi pha một lần ghi điểm.
  - Trận đôi: `fault` là người bị trúng.
- **Hình thân:** trụ `BODY_R` 0,12 m, xét theo mép bóng.
  - Cao theo nhân vật (game); máy chủ dùng `BODY_H` 1,7 m.
  - `BODY_GRACE` 0,25 s cho người vừa đánh.
  - `BODY_TOL` 0,05 s: đang vung, bóng chạm thân ngay trước lúc vợt chạm thì tính là vợt.
- **Máy chủ:** xét sau `REWIND` theo lịch sử vị trí; trúng trước kết quả đang chờ thì thay. Cú báo trễ sau lúc trúng quá `BODY_TOL` → `too-late`.
- **Né:** máy, Hỗ trợ chạy và người không đánh quả đó tự né ngang (`dodgeSpot`; game `dodgeT`). Người tự lái tự tránh. AutoPlayer chọn chỗ đứng đánh không nằm trên đường bóng.
- **Vì sao 0,12 m:** game đặt chỗ chạm vợt cách tâm người 0,19–0,35 m. Thử 0,2 m thì cú đánh thường bị bắt nhầm, pha 1–3 cú của người mô phỏng đơn tăng từ 22% lên 42%.
- **Số liệu so với main, seed 900–923** (pha / 1–3 / ≥10 / trung vị / trúng người):
  - Người mô phỏng, Khó, Nhanh, 24 trận mỗi nhóm:
    - đơn: 436/22%/31%/6 → 429/25%/33%/6/0
    - đôi: 479/24%/36%/7 → 424/23%/38%/7/9
  - Bot máy chủ, lat 0,075:
    - đơn: 443/50%/26%/4 → 443/50%/26%/4/4
    - đôi: 445/49%/23%/4 → 452/50%/23%/4/39
  - Lần trúng của Bot là pha bỏ bóng (`skip` 0,12), người được điểm như trước. Với `skip` 0 thì không có lần nào.
- **Test:**
  - Lõi `trung-nguoi.test.mjs`; máy chủ 10 ca đơn, 2 ca đôi; Chrome `scripts/kiem-trung-nguoi.mjs` 6/6.
  - Test cũ đặt người đúng tâm bóng hoặc trên đường bóng: chỉnh đứng lệch 0,5–0,55 m.
  - Mốc `moc-1v1.json` ghi lại bằng `--ghi`: 8/50 trận khác, không đổi người thắng.
- **Cần Codex kiểm:**
  - BODY_R/BODY_TOL với hoạt ảnh vung thật.
  - Ca người tự lái bị trúng trên Preview.
  - Online đôi trên máy chủ thật.
- **Sau khi gộp:** mở PR độ cao vượt lưới 2–5 cm từ main mới, rồi L4.

## L3 · sửa theo REVIEW (da899e2)
1. **`predict` (site/index.html):** chỉ bỏ đón khi bóng đã chạm lưới **và** đang đi ngược về phía người đánh; bóng sượt mép mà vẫn đang sang thì đoán tiếp.
   - `scripts/kiem-luoi-don-bong.mjs` kiểm trên trang thật (Chromium, `#test`, chèn móc lúc phục vụ):
     - đơn và đôi; máy nhận, người nhận có hỗ trợ chạy; hai chiều;
     - ca Codex p=(-0.6, NETH+0.9BR, 0.02), v=(-0.4, 0, -8), drive k=0,7;
     - rơi lại k=0,3.
   - Tiêu chí: sượt qua thì có kế hoạch đón và đánh trả được; rơi lại thì không đón và bên kia được "Chạm lưới".
   - Kết quả **10/10**. Trả điều kiện cũ thì hỏng 6 ca sượt qua.
2. **`stepBall`:** xét lưới theo độ cao nội suy tại mặt lưới, bỏ lọc theo `p.y` cuối bước con.
   - Test đúng ca Codex: p=(0, NETH+0,030, ±0,005), v=(0, 3, ∓8) nay là chạm mép, hai chiều. Kèm ca đi xuống qua sạch và đi xuống sượt mép.
   - Với `physics.ts` của 6f43037, test này lỗi.
3. **So bản cũ trên 200.000 trạng thái ngẫu nhiên:** 684 ca khác, **tất cả** thuộc ba lớp có chủ ý; 0 ca ngoài.
   - Tâm qua lưới trong dải mép (chạm mép).
   - Tâm thấp hơn mép nhưng cuối bước cao hơn mép + BR: bóng đi lên xuyên lưới trước đây, nay đập lưới.
   - Tâm cao hơn mép + BR nhưng cuối bước thấp hơn: trước đây tính chạm lưới, nay qua sạch.

## L3 · thử nghiệm sượt mép (chỉ mô phỏng, mặc định không đổi; mã gốc da899e2)
**Cách đo:**
- **Bot:** `simMatch` / `simDoubles` của máy chủ (fast, lat 0,075, hạt giống 900–923, tham số khác mặc định như mốc của Codex), 24 trận đơn + 24 trận đôi mỗi nhóm.
- **Người mô phỏng:** game offline `#test` (người giả lập + máy, hạt giống 900–911, trộn Dễ/Vừa/Khó, Chuẩn/Nhanh), 12 trận đơn mỗi nhóm.
- **Chỉnh tham số:** chỉ trên bản sao tạm, qua biến môi trường hoặc chèn lúc phục vụ trang; không commit.
- **Đếm va chạm thực:**
  - Bot: chạy lại vật lý từng sự kiện `launch`, lấy lần chạm lưới đầu tiên. Mép thì tâm sau va chạm ≥ mép lưới; thân thì thấp hơn.
  - Người: theo dõi quả bóng thật trong trang.
- **"Pha tiếp":** người nhận đánh trả được sau khi bóng sượt mép.
- **Nhóm đối chứng** trùng mốc Codex: đơn 400 pha, trung vị 4, 155 pha 1–3 cú, 75 pha ≥10 cú, 5 "Chạm lưới"; đôi 445 / 4 / 216 / 104.

**Phát hiện chính:**
1. **"25% cú hỏng vào lưới nhắm dải mép" không đạt mục tiêu.**
   - Bot gần như không đánh hỏng vào lưới (5–6 lần chạm thân lưới trên 24 trận), nên ra 0 lần sượt mép.
   - Người mô phỏng (74 lần chạm thân lưới trên 12 trận) chỉ được 0,33 lần mỗi trận, và cả 4 lần đều rơi lại.
2. **Hạ `clr` (mức chặn độ cao vượt lưới của cú tốt) từ 12 xuống 6 cm không tạo pha sượt mép nào.** Cú đánh thật qua lưới thấp nhất khoảng `clr`; dải mép là 0–3,7 cm.
3. **Muốn có sượt mép thì `clr` phải dưới bán kính bóng.**
   - Bot, `clr` cố định 3 cm: 2,0 lần mỗi trận đơn và 1,7 mỗi trận đôi, nhưng 100% lăn qua (các cú dồn đúng mức chặn).
   - `clr` = 0: khoảng 5,8 lần mỗi trận, 2/3 rơi lại; "Chạm lưới" tăng từ 5 lên 97, pha ≥10 cú giảm từ 19% xuống 13%. Không nên dùng.
   - `clr` = 2 cm: khoảng 4 lần mỗi trận.

**Bảng chính** (`clr` ngẫu nhiên mỗi cú tốt trong khoảng, rút từ số ngẫu nhiên có hạt giống của trận; máy chủ vẫn tất định):

| Nhóm | Sượt mép / trận | Trận có sượt | Qua / rơi lại | Pha tiếp sau sượt | "Chạm lưới" | Giao hỏng | Pha | Trung vị cú | 1–3 cú | ≥10 cú |
|---|---|---|---|---|---|---|---|---|---|---|
| Bot đơn, mốc 12 cm | 0 | 0/24 | 0/0 | 0 | 5 | 0 | 400 | 4 | 39% | 19% |
| Bot đơn, 25% hỏng nhắm mép | 0 | 0/24 | 0/0 | 0 | 5 | 0 | 399 | 4 | 39% | 19% |
| Bot đơn, 1,5–4,5 cm | 1,71 | 20/24 | 37/4 | 26 | 8 | 0 | 408 | 4 | 38% | 19% |
| Bot đơn, 2–5 cm | 0,92 | 16/24 | 22/0 | 15 | 4 | 0 | 396 | 4 | 39% | 20% |
| Bot đôi, mốc | 0 | 0/24 | 0/0 | 0 | 6 | 0 | 445 | 4 | 49% | 23% |
| Bot đôi, 1,5–4,5 cm | 2,21 | 17/24 | 49/4 | 36 | 7 | 0 | 457 | 3 | 51% | 22% |
| Bot đôi, 2–5 cm | 1,25 | 16/24 | 30/0 | 24 | 5 | 0 | 460 | 3 | 51% | 22% |
| Người đơn, mốc | 0 | 0/12 | 0/0 | 0 | 74 | 0 | 255 | 5 | 34% | 21% |
| Người đơn, 25% hỏng nhắm mép | 0,33 | 3/12 | 0/4 | 0 | 56 | 2 | 238 | 6 | 29% | 26% |
| Người đơn, 1,5–4,5 cm | 2,83 | 11/12 | 31/3 | 20 | 49 | 2 | 231 | 5 | 32% | 24% |
| Người đơn, 1,5–4,5 cm + 25% | 3,25 | 11/12 | 32/7 | 20 | 63 | 2 | 254 | 5 | 31% | 25% |
| Người đơn, 2–5 cm | 2,0 | 8/12 | 23/1 | 17 | 75 | 1 | 276 | 6 | 26% | 25% |

- **Người mô phỏng:** cú sượt mép chia đều giữa người và máy đánh (13/11 ở khoảng 2–5 cm). Không có lỗi trang.
- **Bên thắng:** Bot đơn, bên 0 thắng 24/24 ở mọi nhóm, giống mốc (do tham số mặc định của sim). Người mô phỏng thắng 8–12/12.

**Đề xuất cho Trung:**
- **Thay** "25% cú hỏng vào lưới nhắm mép" bằng: `clr` của cú tốt rút ngẫu nhiên trong **2–5 cm**, áp cùng cho người và Bot, ở game và máy chủ. Mặc định hiện là 12 cm.
  - Trung bình khoảng 1–2 lần sượt mép mỗi trận (Bot 0,9–1,25, người 2,0); gần hết lăn qua, phần lớn pha được đánh tiếp.
  - Độ dài pha của Bot không đổi; của người tăng nhẹ (pha ngắn giảm từ 34% xuống 26%, pha dài tăng từ 21% lên 25%).
- **Nếu muốn có thêm quả rơi lại:** dùng 1,5–4,5 cm (khoảng 10% rơi lại), nhưng người mô phỏng lên khoảng 2,8 lần mỗi trận.
- **Chưa đo:** trận đôi của người mô phỏng; máy thật.
- Khi Trung chọn, tôi làm trên PR riêng sau L3, đối chiếu lại cùng hạt giống.


## L3 · bóng chạm mép lưới (6f43037, #128)
- **Cơ chế** (`stepBall`, dùng chung): xét độ cao tâm bóng lúc qua mặt lưới so với mép lưới.
  - Cao hơn từ một bán kính: qua sạch.
  - Ngang hoặc cao hơn mép dưới một bán kính: chạm mép lưới, nảy theo pháp tuyến (`CORD_E` 0,35, `CORD_T` 0,7, `CORD_X` 0,8), lăn qua hoặc rơi lại.
  - Thấp hơn mép: như v77.
  - Tất định.
- **Kiểm Codex đã nêu:**
  - qua sạch, chạm mép qua hoặc rơi lại, hai chiều sân;
  - quả giao chạm mép: rơi đúng ô thì hợp lệ, rơi bếp thì hỏng, rơi lại thì "Chạm lưới";
  - game và máy chủ cùng điểm nảy (`Trajectory` = `stepBall`);
  - máy chủ ghi điểm một lần.
- **Tần suất:** 12 trận thật cho 0 pha sượt lưới, vì cú thường ngắm cao hơn lưới 12 cm và cú hỏng vào lưới nhắm thân lưới. Đề xuất cho 25% cú hỏng vào lưới nhắm dải mép; cần Trung hoặc Codex quyết định (đổi cân bằng).
- **Giới hạn:** lưới cao đều 0,89 m; mỗi lượt bay chỉ một lần chạm lưới.

## L2 · lỗi đà trong 200 ms chờ xác nhận bóng chết (6d006cf)
- **Nguyên nhân:** `move()` bỏ qua lần chạm có `ts ≥ pending.at`, còn kết quả giữ chỉ được tạo khi `judgeFlight` chốt sau `REWIND`.
- **Cách sửa** (`engine.ts`, `doubles-engine.ts`): `momentumTouch` đọc lịch sử vị trí đã báo (`HISTORY` 1,5 s ≥ 0,8 + 0,2).
  - **Lúc xác nhận bóng chết:** người vô lê của bên thắng chạm bếp trong khoảng đà, kể cả trong lúc chờ và kể cả đã lùi ra, thì bên kia được điểm "Đà vào vùng bếp". Không chạm thì giữ kết quả như trước.
  - **Cú trả hợp lệ báo trễ thay kết quả đang chờ:** pha vẫn sống, nên lần chạm đã ghi là lỗi đà ngay. Không chạm thì pha tiếp tục. Không chốt sớm, nên không mất cú trả báo trễ.
  - Dữ liệu chạm gắn với khoảng đà của từng người; mọi lần ghi điểm và mọi lượt giao đều xóa.
- **Test hồi quy, theo đúng ca Codex**, mỗi engine 6 ca:
  - vô lê lúc va, bóng chết lúc va + 0,30;
  - vào bếp (2,26) lúc +0,35 / +0,45 / +0,55, 40 ms sau lùi ra 2,40: bên kia được điểm, ghi một lần;
  - đứng yên: bên vô lê giữ điểm, ghi một lần;
  - cú trả báo trễ (t < pending.at, tới sau pending.at), có và không có lần chạm trong lúc chờ.
- **Đôi:** lỗi ghi đúng ghế.
- **Kiểm chéo:** chạy các ca đơn với `engine.ts` của 0cc97f3 thì lỗi đúng ở +0,35, +0,45 và cú trả báo trễ; ca +0,55 vốn đã đạt, khớp mô tả của Codex.
- Không đổi `site/`, nên bản dựng và danh sách tài nguyên giữ nguyên.

## L2 · sửa theo REVIEW.md (0cc97f3)
1. **Quy ước biên chung, đúng bằng ngưỡng là chạm.**
   - `serveFault` / `serveIn`: `|z| ≤ K + bán kính bóng` là chạm vạch bếp, tức hỏng. Ca của Codex `serveX=1, x=-1, z=-(K+LINE_MARGIN)` nay trả false.
   - `touchesKitchen`: `|z| ≤ K + FOOT_REACH` là chạm bếp. Ca `±(K+FOOT_REACH)` nay trả true.
   - Chỗ dừng tự động `KITCHEN_STOP` = `K + FOOT_REACH + 1 cm` (`site/index.html`, bước di chuyển).
   - **Test mới** (`luat.test.mjs`): đúng ngưỡng và ±1 mm cho vạch biên/cuối, vạch bếp khi giao, vạch giữa và chân; hai phía sân, cả hai bên giao.
2. **Bài tập giao dùng chung `serveFault` với trận.**
   - Áp cho bài người giao (giữ lý do "Ra ngoài", "Rơi vào bếp", "Sai ô giao") và nhánh "Máy giao hỏng".
   - Test đối chiếu hai ca của Codex: (0.0185, -4) hợp lệ ở cả trận và bài tập; (-1, -2.15) hỏng ở cả hai.
3. **Đà sau khi bóng chết (11.A.2).**
   - **Cơ chế:** pha kết thúc mà bên thắng có người vừa vô lê còn trong 0,8 s thì giữ kết quả. Chân chạm bếp trước khi hết khoảng thì bên kia được điểm "Đà vào vùng bếp"; không thì chốt kết quả cũ. Mỗi pha chỉ một sự kiện `point`.
   - **Máy chủ** (đơn `engine.ts`, đôi `doubles-engine.ts`): chốt sau `until + REWIND` để nhận vị trí báo trễ.
   - **Game offline:** chỉ giữ khi người đó đang tự lái; người do game tự chạy không thể phạm lỗi đà.
   - **Test máy chủ đơn**, dựng pha thật: bên 1 vô lê, bên 0 vô lê trong bếp. Đứng yên thì 1 điểm cho bên 1, chốt sau khoảng đà; bước vào thì 1 điểm cho bên 0 "Đà vào vùng bếp".
   - **Test máy chủ đôi:** cùng hai nhánh, lỗi ghi đúng ghế.
4. **Trình duyệt** (Chromium, game offline, trang thật, chèn móc lúc phục vụ):
   - A. Tự lái bằng phím, bóng sống: lỗi đà.
   - B. Hỗ trợ chạy, lao về lưới 4 m/s: dừng ở 2,29 m (`KITCHEN_STOP`), không lỗi.
   - C. Tự lái, bóng đã chết rồi bước vào bếp: giữ kết quả, rồi máy được điểm (đổi giao), chỉ ghi một lần, không đếm "Ra ngoài".
   - D. Tự lái, bóng đã chết, đứng yên: sau 0,8 s, bạn +1, đúng một lần.
   - 0 lỗi trang.
5. **Mô phỏng** 12 trận cùng hạt giống (người giả lập + máy, Dễ/Vừa/Khó/Pro, Chuẩn/Nhanh, đôi): phân bố lỗi như lần trước và như main, 0 lỗi đà / chưa nảy / vô lê trong bếp, 0 lỗi trang.

## Giới hạn còn lại
- Điểm của pha mà bên thắng vừa vô lê công bố chậm nhất 0,8 s (máy chủ cộng thêm `REWIND`).
- Chưa xét đà chạm đồng đội trong bếp. Chân ước lượng từ tâm người.
- Kiểm trên trình duyệt mới bằng phím, chưa thử cần điều khiển cảm ứng trên máy thật.
- Bóng trúng người làm ở L2b; bóng sượt lưới ở L3.

- 19/12 13:30 (Claude giao diện): trau chuốt 6 màn mới theo góp ý và ảnh mẫu Gemini, giữ đồng bộ với sảnh. #134 head 3dde067 (Học viện, Giải đấu, Tài khoản, Thử thách, Cài đặt), #135 head c86559e (gộp #134, thêm màn Chọn nhân vật). 144/144 kiểm thử, 7 cỡ màn không lỗi, không cuộn ngang. Vẫn chờ Trung duyệt gộp: #134 trước, #135 sau.

- 19/12 13:05 (Claude giao diện): Trung bảo "gộp". Đã gộp #134 (fc1eece) rồi #135 (ec4e829) vào main bằng merge commit. main = PIK! v.135, tai-nguyen.json khớp, 144/144 kiểm thử. CI GitHub Actions không chạy được vì lỗi thanh toán tài khoản (job not started), Trung cần xử lý Billing.

- 19/12 13:35 (Claude giao diện): #132 đã gộp main (c6599e3, giữ v.132), kiểm sảnh 25/25, 144/144, chờ Trung duyệt gộp. Mở #136 (claude/ui-man-con-2, v.136): Sport B cho Online, Xếp hạng, Tủ đồ, vật phẩm, Hướng dẫn, Giải thích luật, Thẻ bài tập, Kết quả bài; 144/144, 7 cỡ không lỗi. CI Actions vẫn không chạy (lỗi thanh toán); Trung định để repo công khai, đang chờ Trung tự đổi trong cài đặt GitHub.

- 19/12 13:35 (Claude giao diện): Trung duyệt. Đã gộp #132 (ffe16d2) và #136 (278e8f6). main = PIK! v.136, 144/144, kiểm sảnh 25/25. Còn giao diện cũ: Cửa hàng và Phần thưởng (xem thử #shop, #rewards), Phòng đấu đôi xếp hạng (doi/preview.css), màn Đang tải, khung trận xếp hạng (#xhFrame), toast/pop trong trận. Chờ Trung chọn.

- 19/12 14:05 (Claude giao diện): mở #138 (claude/ui-dot-3, v.138; #137 là PR độ khó của phiên code): Sport B cho Cửa hàng, Phần thưởng, Phòng đấu đôi, màn Đang tải, thông báo trên sân, khung trận xếp hạng; làm lại Tùy chỉnh (bỏ 4 nút mũi tên, ảnh vuông, tên không cắt); căn ảnh nhân vật sảnh (#hBig dời -15%, Su -18%). 144/144, kiem-sanh-sport đạt, 7 cỡ không lỗi. Đụng index.html phần #setup: nếu #137 sửa cùng chỗ thì gộp theo thứ tự Trung chọn.

- 19/12 14:50 (Claude giao diện): Trung bảo gộp. Đã gộp #138 (8ab2933) sau khi gộp main (#133, #137) và CI 6/6 xanh. Kho đã công khai nên Actions chạy lại. main = PIK! v.138, 144/144, kiểm sảnh đạt. Còn chờ Trung: có thêm nút Cửa hàng xem trước trong Tủ đồ không (mua thật cần Supabase thật, thuộc phiên code).

## 2026-12-19 · Giao diện: PR #141 (chưa gộp)
- Nút Cửa hàng ở sảnh (#hShop): dọc 2 ô biểu tượng, ngang thêm nút có chữ; mở bản xem trước, chỉ #shop mới nối shopApi.
- Thẻ sảnh và nút Cửa hàng/Phần thưởng giữ màu khi di chuột; bỏ chấm xanh góc #hAcc; bỏ 2 vạch trên bệ Tủ đồ.
- appVer v.141. Chờ Trung duyệt gộp.
- 19/12 16:04: Trung duyệt, đã gộp #141 (3bdf9bb). Bản chính PIK! v.141.
- 19/12 16:15 (Claude giao diện) NHẬN: bật mua hàng thật theo lời Trung "Bật". Chỉ sửa site/index.html (bỏ cổng #shop, luôn gắn shopApi khi mở Cửa hàng), nhánh claude/bat-cua-hang. Không chạy gì trên Supabase thật; việc trên Supabase để Trung tự làm hoặc giao Claude Code.
- 19/12 16:20 (Claude giao diện): mở #142 bật Cửa hàng phía máy khách. Chờ: migration 20261217100000_cua_hang.sql có trên Supabase thật (Trung hoặc Claude Code), rồi Trung duyệt gộp.
- 19/12 16:24: tài khoản ThuKiem gộp #142 (f3ec787) sau CI 6/6. main = PIK! v.142, Cửa hàng mua thật cho người đăng nhập. Còn mở: xác nhận migration cua_hang đã có trên Supabase thật.

## 20/12 21:15 · Phân chia mới: Cửa hàng giao Codex (Trung yêu cầu)
- Codex: giao diện Cửa hàng (site/shop/, phần Cửa hàng trong site/sport-trang-phu.css, ảnh món). Không đổi shop-api.mjs, shop-catalog.mjs, supabase/, cách nối shopApi trong index.html.
- Claude giao diện: các màn khác, giữ nút #hShop ở sảnh; không sửa giao diện Cửa hàng từ giờ.
- Claude Code: luật, máy chủ, Supabase, dữ liệu, CI.
- Bản hướng dẫn gửi Codex: pik-2v2/gui-codex-cua-hang-20-12.md (main 65ecbcb v.152, coordination bfd1caa).

- Codex nhận: giao diện Cửa hàng, nhánh codex/cua-hang-ui (từ main 65ecbcb).
- 20/12 21:40 (Claude giao diện): mở #155 bố cục Thiết lập trận khi xoay ngang (chỉ CSS ngang trong sport-man-con.css), chờ Trung duyệt. Tiếp theo: nút xoay màn hình trong trận (PR riêng).
- 20/12 21:50 (Claude giao diện) NHẬN: nút xoay màn hình trong trận (#bRotateM). Sửa biểu tượng và xử lý bấm trong site/index.html (khối bRotateM) và site/sport-tran-dau.css (#bRotateM). Không đụng luật hay vật lý trận. Nhánh claude/nut-xoay-man.

- 20/12 · Codex hoàn tất giao diện Cửa hàng trên codex/cua-hang-ui, PR #153, head 41dd5a0, PIK! v.153. Khung nhân vật 2D dùng ảnh sảnh, tên và giá căn giữa, ảnh 30 món đã căn lại, ẩn thanh cuộn và gỡ nhãn trong khung ảnh. Kiểm Node 149/149, kiểm sảnh 25/25, 7 cỡ có ảnh Before/After, thử xác nhận thuê bằng API giả lập. CI 6/6 xanh. Preview https://f52db224.pik-game.pages.dev/shop/. Chờ Trung duyệt gộp.
- 20/12 22:00 (Claude giao diện): mở #156 nút xoay trong trận (biểu tượng dọc/ngang, nhãn, câu báo máy tính). Chờ Trung duyệt. #155 cũng đang chờ.
- 20/12 · Trung duyệt gộp. Codex đã gộp #153 (head 560a891, CI 6/6, Node 149/149) vào main tại c557ae8, PIK! v.153. Ảnh toàn thân trên nền xanh đêm, tên Bộ Cổ điển, Bộ Neon và Bộ Đèn lồng. Đã kiểm 6 nhân vật ở 7 cỡ màn.
- Codex nhận: giao diện Cửa hàng, nhánh codex/cua-hang-tieu-de, căn giữa tiêu đề từ main c557ae8.
- Trung duyệt, Codex đã gộp #157 (eaf4553) vào main tại 9c3cdb8, PIK! v.157. Căn giữa tiêu đề Cửa hàng, 7 cỡ màn đạt, Node 149/149, kiểm sảnh đạt, CI 6/6 xanh.
- 20/12 22:25: Trung bảo gộp. Đã gộp #155 (e5e540b) rồi #156 sau khi gộp main vào nhánh và CI 6/6 xanh. main = PIK! v.156.
- 20/12 22:26 (Claude giao diện) NHẬN: làm lại giao diện World Tour theo 31 ảnh mẫu của Trung (chỉ world-tour-ui.mjs/css và phần hiển thị), nhánh claude/world-tour-mau. Không đổi luật điểm, mở khóa chặng (world-tour.mjs, world-tour-rewards.mjs).
- 20/12 23:05 (Claude giao diện): mở #158 World Tour vẽ lại theo 31 ảnh mẫu (world-tour-ui.css/mjs, màu đất 2 svg bản đồ). Không đổi world-tour.mjs / rewards / app. Chờ Trung duyệt. Còn thiếu: ảnh sân Singapore/Tokyo/Paris/New York, bản đồ giấy cổ.
- Codex nhận theo yêu cầu Trung: tăng tương phản thông báo nổi khi đánh bóng (.pop trong sport-tran-dau.css), nhánh codex/thong-bao-san.
- Codex nhận theo Trung: mặt sân và hàng cây Công viên trong park-art.mjs, nhánh codex/cong-vien. #159 chỉ sửa nhãn nổi, nút điều khiển đã khôi phục.
- 21/12 07:45 (giao diện) #158 030e303: bản đồ thế giới từ Natural Earth (world-atlas, Trung đồng ý), font Playfair Display, ảnh 4 sân quốc tế site/san/wt-*.jpg, scripts/ban-do-the-gioi.py (script mới, chỉ sinh SVG). Không chạm luật/điểm.
- Codex: #159 codex/thong-bao-san 288c454 chỉ đổi nhãn nổi, nút tròn khớp main ở 7 cỡ. #160 codex/cong-vien 18d182e mặt sân hai màu và chi tiết cây. Mỗi bản 149/149 Node, kiểm sảnh đạt, 7 ảnh trước/sau, CI xanh (#159 may-chu chạy lại đạt sau lỗi lệch giờ khi nối lại). Cả hai chờ Trung duyệt.
- 21/12 08:20 (giao diện) mở #161 World Tour phương án 2 (nhánh claude/world-tour-pa2 từ #158). Chỉ world-tour-ui.mjs/.css, site/san/wt-bg-*.jpg. Không chạm luật/điểm.
- 21/12 10:48 (giao diện) gộp #161 World Tour phương án 2 vào main (36289a9) theo lệnh 'gộp' của Trung. #158 (phương án 1) vẫn mở.

- 21/12 PR #162 (claude/nut-world-tour-sanh, giao diện): nút WORLD TOUR ở sảnh theo phong cách World Tour mới. Sửa site/sport-b.css (khối cuối, #hTourSlot), thêm site/san/wt-nut-sanh.jpg. Chờ Trung gộp.
- 21/12 #162 đã gộp (6e0677e). PR #163 (claude/wt-ten-thanh-pho, giao diện): chặng quốc tế chỉ ghi tên thành phố, sửa site/world-tour-app.mjs. Chờ Trung gộp.
- 21/12 #163 đã gộp (dfa5889).
- 21/12 16:35 (giao diện) BÀN GIAO sang tài khoản khác theo yêu cầu Trung: xem coordination/BAN-GIAO-GIAO-DIEN.md. Mở: #164 sân Hà Nội (chờ gộp), nhánh claude/nhan-vat-minh-lan 047e1cd (Minh, Lan vào game, chưa PR; TRAIT tạm, chờ Claude Code viết chiêu ironwall/ernie), 7 sân World Tour còn lại.

## 21/12 18:40 · GIAO VIỆC cho Claude Code (Trung yêu cầu, phiên giao diện ghi)
Luật chung: chỉ gộp khi Trung nhắn "gộp" hoặc "Duyệt"; mỗi PR đặt `PIK! v.N` trong `#appVer` (site/index.html) bằng số PR rồi chạy `node scripts/tai-nguyen.mjs`; CI phải xanh. Không đụng production, không ghi Supabase thật khi Trung chưa duyệt. Ghi NHẬN và kết quả vào RESULT.md.

1. **Minh và Lan: chiêu đặc biệt và chỉ số.**
   - Nhánh riêng tách từ `claude/nhan-vat-minh-lan` (head 0e6a8f4 hoặc mới hơn). Chỉ sửa luật, Bot, bảng `TRAIT`; không sửa ảnh, CSS hay màn hình.
   - `sp:'ironwall'` (Minh): Iron Wall, chặn bóng gần lưới và đẩy bóng sâu về cuối sân đối phương.
   - `sp:'ernie'` (Lan): Ernie, Volley sát lưới cắm góc; nếu không kịp vào vị trí thì Volley chéo sân.
   - Chỉnh chỉ số đang để tạm: Minh 78/58/62, Lan 72/62/68. Giữ khác biệt với 6 nhân vật cũ, đồng bộ người và Bot, game và máy chủ.
   - PR giao diện đưa Minh, Lan vào game sắp mở từ nhánh trên; phiên giao diện sẽ ghi số PR vào đây. PR chiêu đặc biệt gộp sau PR giao diện.
2. **Cửa hàng: migration trên Supabase thật.**
   - Kiểm `supabase/migrations/20261217100000_cua_hang.sql` đã có trên Supabase thật chưa (chỉ đọc), rồi báo lại trong RESULT.md.
   - Không tự chạy migration trên Supabase thật khi Trung chưa duyệt.

## 21/12 18:35 · Claude Code · NHẬN và TRẢ: luật Iron Wall, Ernie; kiểm migration cua_hang
- **Việc 1 (Minh, Lan):** viết luật `sp:'ironwall'` và `sp:'ernie'` trong nhánh chiêu đặc biệt của `hitBall` (`site/index.html`), thêm màu bóng và intent cho Bot. Không sửa ảnh, CSS hay màn hình.
  - Nhánh `claude/luat-ironwall-ernie` từ `claude/nhan-vat-minh-lan` 0e6a8f4, commit f0c41c4, PR **#165** (base `claude/nhan-vat-minh-lan`, để diff chỉ có phần luật), appVer v.165, `tai-nguyen.json` sinh lại.
  - Iron Wall: volley/bvolley gần lưới đẩy sâu về cuối sân đối thủ, T ≥ 0,9 s, xoáy 60.
  - Ernie: nếu lệch ≤ 1,1 m thì cắm góc sân, không kịp thì volley chéo sân.
  - **Chỉ số tạm giữ nguyên** (Minh 78/58/62, Lan 72/62/68). Coordination chưa có mục tiêu chốt. Cần Trung quyết.
  - Test: `node --test src/*.test.*` 203/203. Chưa có test trình duyệt riêng cho hai chiêu, chưa đánh thử trên máy thật.
  - CI trên f0c41c4: kiem, game, loi-chung, vi-sao, Cloudflare Pages xanh; may-chu còn đang chạy lúc ghi.
  - Giới hạn: chiêu chỉ có ở phía client như các chiêu hiện có, máy chủ không mô phỏng. Ngưỡng 1,1 m và T là số đề xuất, chưa đo.
  - Quay lui: revert f0c41c4.
- **Việc 2 (kiểm migration cua_hang):**
  - File `supabase/migrations/20261217100000_cua_hang.sql` có trên main dfa5889.
  - REVIEW.md ghi Codex đã áp dụng lên Supabase pik-game sau một lần thử ROLLBACK, không chạy lại, xác nhận 30 món và 5 ưu đãi.
  - Phiên Claude Code này **không truy cập Supabase thật, không chạy gì trên đó**. Xác nhận trực tiếp chưa làm. Trung hoặc Codex đối chiếu lịch sử migration trên Supabase khi tiện.
- Trạng thái: PR #165 mở, chưa gộp. Chờ Trung nhắn "gộp" hoặc "Duyệt".

- 21/12 18:55 (giao diện) mở #166 Minh và Lan vào game (claude/nhan-vat-minh-lan, head 0b61631, PIK! v.166). Ảnh Minh cầm cúp bản Gemini không râu (Trung chạy), nền 480x480. 203/203, kiem-sanh-sport và kiem-world-tour-ui đạt (script World Tour nay đếm 8 tay vợt), 5 màn x 7 cỡ không lỗi trang, không cuộn ngang, tư thế đánh mô phỏng đúng. Chưa đánh tay trên máy thật. Thứ tự gộp khi Trung cho phép: #166 trước, #165 (Claude Code, luật Iron Wall/Ernie, base claude/nhan-vat-minh-lan) sau; khi #166 gộp, #165 cần đổi base sang main và appVer giữ 165. Chỉ số TRAIT Minh/Lan vẫn tạm, chờ Trung chốt.
- Lưu ý Codex: `site/shop/try-on.mjs` mới có 6 nhân vật; thêm Minh, Lan nếu Cửa hàng cần thử đồ cho hai người này (ảnh `full/minh|lan.webp`, mặt nạ `-m.png` đã có trên #166).
- 21/12 19:05 (giao diện) #165 đã gộp vào nhánh claude/nhan-vat-minh-lan (73d0356), appVer trả về v.166 (aeafdec). #166 nay gồm cả nhân vật và luật Iron Wall/Ernie; chỉ còn gộp #166 vào main khi Trung cho phép.
- 21/12 18:49 Trung nhắn "gộp". Nhánh nền `claude/nhan-vat-minh-lan` đã lên v.166 (PR #166) nên #165 xung đột ở appVer. Đã gộp nền vào nhánh luật, giữ v.165 (f19bb0f, CI 6/6), rồi **gộp #165 vào `claude/nhan-vat-minh-lan` (73d0356)**. Sau đó trả appVer về v.166 trên nhánh nền (aeafdec) để #166 đúng số. #166 (vào main) vẫn chờ Trung duyệt.
- 21/12 19:12 (giao diện) Trung bảo "gộp 166". Đã gộp #166 (aeafdec, CI 6/6) vào main tại 61e9a07, PIK! v.166: Minh, Lan và luật Iron Wall/Ernie. Mở #167 (claude/doi-ten-nhan-vat, v.167): đổi tên hiển thị Truu→Trung, Kens→Hưng, Ian→Lynh, Lyn→Hân (giữ khóa truu/kens/ian/lyn), base đã đổi sang main, chờ Trung gộp.
- 21/12 19:38 (giao diện) Trung bảo "gộp". Đã gộp #167 (6c9f3ec, CI xanh) vào main, PIK! v.167: tên hiển thị Trung, Hưng, Lynh, Hân. Còn mở: #164 sân Hà Nội chờ Trung gộp; 7 sân World Tour còn lại.

## 21/12 19:50 · GIAO VIỆC cho Claude Code: chốt chỉ số TRAIT Minh, Lan (Trung yêu cầu, phiên giao diện ghi)
Trung nhắn lúc 19:43: "Chốt việc 3 và giao cho Claude code". Việc 3 là chỉ số TRAIT đang để tạm của Minh và Lan. Phiên giao diện hiểu câu này là Trung giao Claude Code chốt chỉ số chính thức.
- Hiện trên main 8fae628 (PIK! v.167), `TRAIT` trong `site/index.html`: Minh `bar:[78,58,62]`, `sp:'ironwall'`; Lan `bar:[72,62,68]`, `sp:'ernie'` (cùng các hệ số reach, speed, power, win). Số này là số tạm.
- Việc: chốt chỉ số chính thức cho Minh và Lan, cân bằng với 6 nhân vật cũ và với chiêu Iron Wall, Ernie đã có. Giữ khác biệt giữa các nhân vật, đồng bộ người và Bot, game và máy chủ.
- Nhánh riêng từ main, PR riêng, appVer = số PR, chạy `node scripts/tai-nguyen.mjs`, CI xanh. Chỉ gộp khi Trung nhắn "gộp" hoặc "Duyệt" cho PR đó.
- Nếu Trung muốn giữ nguyên số tạm làm số chính thức thì chỉ cần bỏ chữ "tạm" trong ghi chú, không đổi số. Nếu chưa rõ, hỏi Trung trước khi đổi số.
- Phiên giao diện không sửa `TRAIT`. Phiên giao diện đang làm: #164 sân Hà Nội (đã gộp main v.167 vào nhánh, head 4dbf1e6, chờ Trung gộp) và 7 sân World Tour còn lại.

- 21/12 19:50 (giao diện) NHẬN: 7 sân World Tour còn lại (Đà Nẵng, Hội An, TP.HCM, Singapore, Tokyo, Paris, New York), mỗi sân một PR, nhánh claude/san-3d-<tên>. Chỉ thêm site/san-<tên>.mjs, VEN/COURTS_INFO trong site/index.html, thẻ site/courts/<key>.jpg. Không đụng luật, TRAIT, Cửa hàng.
- Trung duyệt cả hai. Đã gộp #159 (51f2c8d) và #160 (ae33d1c, head 3abfd3f sau đồng bộ #167). Main v.160 theo số PR, giữ thay đổi #167. CI xanh, 149/149 kiểm thử và 7 cỡ sân đạt.
- 21/12 20:05 (giao diện) #164 sân Hà Nội: đã gộp main v.167 vào nhánh (4dbf1e6), giữ v.164, 203/203, CI 6/6 xanh. Chờ Trung gộp.
- 21/12 20:05 (giao diện) mở #169 sân Đà Nẵng (claude/san-3d-da-nang, 67fa6fd, PIK! v.169), xếp chồng trên #164 (base claude/san-3d-ha-noi). Thêm site/san-da-nang.mjs, VEN/COURTS_INFO.danang, site/courts/danang.jpg. 203/203, kiem-sanh-sport và kiem-world-tour-ui đạt, 7 cỡ không lỗi trang. Gộp #164 trước, rồi đổi base #169 sang main. Khóa sân mới: danang (sau này hoian, hcm, singapore, tokyo, paris, newyork). Gắn chặng World Tour vào sân mới (world-tour.mjs, COURTS_NOW) là phần của Claude Code.

## 21/12 21:00 · Claude Code · Chốt chỉ số Minh, Lan (PR #172)
- Nhánh `claude/chi-so-minh-lan` từ main 3d0e206, commit 884ae23, PR **#172**, appVer v.172.
- Minh: 1,06/0,99/0,99/win 1,1 → **1,07/1,0/1,0/win 1,15**, thanh 80/60/64. Lan giữ 1,03/1,0/1,01/win 1,2, thanh 72/62/68.
- Mô phỏng `scripts/mo-phong-nhan-vat.mjs` (mới): Khó, Chuẩn/Nhanh, hai chiều, Minh/Lan với 6 nhân vật cũ, mỗi đợt < 30 phút (Trung yêu cầu). Đợt 1 tạm: Minh 48,3% điểm (thắng 38,9%), Lan 50,5%. Đợt 2: Minh 51,0% (52,8%), Lan 49,8%. Iron Wall và Ernie có kích hoạt.
- `node --test src/*.test.*` 206/206. Giới hạn: mẫu 36–72 trận mỗi nhân vật, chưa vòng tròn đủ 8, chưa đánh đôi.
- Chờ Trung duyệt gộp.
- 21/12 20:52 Trung nhắn "gộp". Đã gộp #172 vào main (9516369, PIK! v.172) sau CI 6/6.

## 21/12 21:40 · Claude Code · #154 cập nhật main; kiểm migration cua_hang
- **#154** (claude/danh-hieu-tour): gộp main aa13a4f (v.173), giữ appVer v.154, sinh lại tai-nguyen.json. Head 0575394. `node --test` 206/206; Chromium kiem-world-tour-ui 20/20; CI 6/6 xanh, không xung đột. Chờ Trung duyệt gộp.
- **Migration 20261217100000_cua_hang.sql:** Trung cho phép kiểm chỉ đọc. Máy làm việc không vào được supabase.co (proxy chặn). Thử đọc bằng trình duyệt trên máy Trung (GET bảng catalog bằng khóa công khai) bị chế độ tự động chặn, nên chưa chạy truy vấn nào. Vẫn chưa xác nhận trực tiếp; chỉ có ghi chép của Codex trong REVIEW.md.
- 21/12 21:26 Trung "duyệt hết":
  - Gộp **#154** vào main (3f99ed5, PIK! v.154) sau CI 6/6.
  - **Migration cua_hang đã có trên Supabase thật**: kiểm chỉ đọc qua trình duyệt trên máy Trung, khóa công khai, chỉ GET. `pik_shop_catalog` có 30 món đang bán; `pik_reward_catalog`, `pik_shop_rotation` có bảng, đang trống (migration không chèn dữ liệu vào hai bảng này); `pik_shop_deals('2026-12-21')` trả 5 món, giảm 20%. Không ghi gì lên Supabase. Đóng mục "xác nhận migration cua_hang".

## 21/12 22:10 · Claude Code · Kiểm hình ảnh Minh, Lan trong sân (Trung yêu cầu)
- Cách kiểm: main 3f99ed5, Chromium headless (SwiftShader), trận máy tự đánh, dừng đúng lúc P chạm bóng ở 10 thời điểm (forehand, backhand, volley, bvolley, smash, dink, lob, split, walk, giao bóng). Mỗi thời điểm chụp cận 3 góc (trước, bên, sau), đo góc khuỷu, gối, cổ. So với Kens (Hưng) và Lyn. Bản sao site có thêm `window.__T` chỉ để đặt máy quay, không commit.
- Kết quả: không thấy chuyển động bất thường. Tư thế, góc khuỷu, gối của Minh và Lan trong cùng khoảng với Kens, Lyn; cầm vợt đúng tay, không thấy xoắn cổ tay, gối gập ngược hay xuyên lưới.
- Chi tiết nhỏ (không phải lỗi chuyển động): cú smash ngửa đầu nên nhìn từ sau mũ của Minh thành khối đen tròn (Kens, Lyn cũng ngửa đầu như vậy); áo Lan mặt sau tím, mặt trước hồng cam, đúng ảnh gốc nhưng ranh giới ở hông khá rõ.
- Giới hạn: chỉ khung lúc chạm bóng, không xem chuyển động liên tục; một hạt giống; chưa thử máy thật, đánh đôi, đổi màu đồ.
- 21/12 22:00 Trung gửi ảnh Lan vô lê bị gập khuỷu, khuỷu nhấc ngang vai. Nguyên nhân: IK tay ở khối reach `postIK` lấy khuỷu mocap làm cực, bóng sát người thì khuỷu bị đẩy lên. Chung cho cả 8 nhân vật (vô lê khuỷu < 100°: Lyn 25%, Moon 19%, Lan 8%, Minh 6%). **PR #174** (claude/khuyu-volley, f601682, v.174): bóng sát người thì cực khuỷu chuyển xuống và ra ngoài, mặt vợt giữ chỗ. Sau sửa còn 0–5%. 206/206, kiem-world-tour-ui 20/20. Chờ Trung duyệt.
- 21/12 22:29 Trung "duyệt". Đã gộp #174 vào main (bf03b21, PIK! v.174) sau CI 6/6.
- 21/12 22:31 Trung giao Claude Code xoá vạch đỏ dọc tay chân Minh, Lan (phần ảnh mô hình, thay phiên giao diện). Nguyên nhân: Tripo vẽ nét viền trên ảnh màu da và khắc rãnh trùng chỗ trong ảnh pháp tuyến. **PR #175** (claude/xoa-vach-da, 6ee19c4, v.175): `scripts/xoa-vach-da.py` chỉ sửa vùng UV thuộc xương vai/tay/chân, lấp nét tối giữa da bằng màu da lân cận, làm phẳng rãnh pháp tuyến; nguồn ảnh gốc Tripo. 206/206, kiem-sanh-sport đạt, kiem-world-tour-ui 20/20. Chưa thử điện thoại thật và đổi màu đồ. Chờ Trung duyệt.
- 21/12 23:01 Trung "gộp". Đã gộp #175 vào main (75c5a18, PIK! v.175) sau CI 6/6.
- 22/12 (giao diện) Trung bảo "vẽ nốt 3 góc camera rồi gộp". Đã gộp **#176** vào main (76dff39, PIK! v.176) sau CI xanh: sân Công viên dùng nền tranh Gemini 2K vẽ đúng camera trận, đủ 4 góc, ngang và dọc (8 tranh); lá, nước, khán giả chuyển động bằng mặt nạ. Lõi dùng chung `site/san-tranh.mjs`; quy trình: `scripts/khung-tranh.py` → Gemini Pro 2K → `scripts/nan-tranh.py` → `scripts/tranh-mat-na.py`. Đổi `courtViews`/`courtCenter` thì phải vẽ lại tranh (có test chặn). 208/208.
  - Lưu ý: `site/tai-nguyen.json` nay 199 tệp, sát `MAX=200` của `site/sw.js`. Phải nâng mức này trước khi thêm sân mới. Chưa đo khung hình trên điện thoại thật.
- 22/12 (giao diện) Trung "gộp". Đã gộp **#177** vào main (6bcdb3a, PIK! v.177) sau CI xanh: nén 8 tranh sân Công viên WebP 82 → 60 (3,2 → 2,0 MB), bản offline 24,9 MB. Trung quyết giữ tải sẵn mọi sân trong bản offline và giữ sảnh tải tranh Công viên như cũ. Vẫn phải nâng MAX=200 trong site/sw.js trước khi thêm sân.
- 22/12 (giao diện) Mở **#178** (claude/tai-lieu-san-tranh, chờ Trung gộp): `docs/san-tranh.md`, cách làm sân bằng nền tranh cho AI khác làm tiếp, kèm đủ script. Ai nhận sân World Tour đọc tệp này trước; trước khi gộp thì đọc trên nhánh.
- 22/12 (giao diện) Mở **#179** (claude/san-ha-noi-tranh, xếp chồng trên #178, chờ Trung chơi thử và gộp): sân **Hà Nội** nền tranh 8 góc, có trọng tài, khóa sân `hanoi`; chặng Hà Nội của World Tour dùng sân này. `MAX` của `site/sw.js` nâng 200 → 400. Thêm sân tranh: khai ở `TRANH_SAN`. Chưa đo khung hình trên điện thoại thật.
- 22/12 (Codex) Trung duyệt gộp Cipu. Đã gộp #180 vào main (0d54113, PIK! v.180), CI 6/6. Đã kiểm 20 tệp và mở trận Cipu trên production. Chưa thử điện thoại thật. #178 và #179 vẫn riêng, cần đồng bộ main trước khi gộp, giữ ciputra trong TRANH_SAN và sinh lại tai-nguyen.json. MAX hiện 215 cho 215 tệp.
- 22/12 (giao diện) Trung "gộp". Đã gộp **#179** vào main (543a078, PIK! v.179) sau CI 6/6; #178 nằm trong đó nên cũng đã gộp. Đã ghép với #180: `TRANH_SAN` có park, ciputra, hanoi; `MAX` 400 cho 232 tệp (29,8 MB); `khung-tranh.py` có đủ ba bố cục. Số hiển thị lùi từ v.180 về v.179 vì luật appVer = số PR; PR sau sẽ lớn hơn. Chưa đo khung hình trên điện thoại thật.
- 22/12 (giao diện) Trung bảo đóng **#164** (sân 3D Hà Nội cũ), đã thay bằng #179. Nhánh giữ nguyên. #169 (Đà Nẵng) vẫn mở, chờ Trung quyết.
- 22/12 (giao diện) Trung giao làm bốn sân nền tranh **Singapore, Tokyo, Paris, New York**, từng sân một. Đang làm Singapore (khóa `singapore`). Đà Nẵng và Hồ Chí Minh do tài khoản Claude khác làm, không trùng.
- 22/12 (giao diện) Mở **#181** (claude/san-singapore-tranh, chờ Trung chơi thử và gộp): sân **Singapore** nền tranh 8 góc, khóa `singapore`, dùng cho chặng Singapore Open. Cảnh dự phòng của sân giải nay khai bằng `sanGiai({...})`, sân mới chỉ cần một dòng. Tiếp theo: Tokyo, Paris, New York.
- 22/12 (giao diện) Trung "gộp". Đã gộp **#181** vào main (8cee614, PIK! v.181) sau CI xanh: sân Singapore. Đang làm tiếp sân Tokyo (khóa `tokyo`).
- 22/12 (Codex) Trung duyệt gộp riêng Phố đèn lồng. Đã gộp #182 vào main (bd30b86, PIK! v.182), CI 6/6, kiểm 20 tệp và mở trận trên production. Giữ Singapore. Nhà thi đấu chưa gộp. Chưa thử điện thoại thật.
- 22/12 (giao diện) Mở **#184** (claude/san-tokyo-tranh, đã ghép #182 và #183, chờ Trung chơi thử và gộp): sân **Tokyo** nền tranh 8 góc theo ảnh mẫu Trung duyệt, khóa `tokyo`, dùng cho chặng Tokyo Masters. Ai dựng sân mới xem ảnh mẫu ở `ban-giao/giao-dien-21-12/san/` trước. Tiếp theo: Paris, New York.
- 22/12 (Codex) Trung duyệt gộp Nhà thi đấu sàn xám mờ, 8 góc. Đã gộp #183 vào main (7bc9f64, PIK! v.183), CI 6/6, đối chiếu 20 tệp và mở trận trong Chrome trên production. Chưa thử điện thoại thật.
- 22/12 (giao diện) Trung "gộp". Đã gộp **#184** vào main (ac10028, PIK! v.184) sau CI xanh: sân Tokyo. Đang làm tiếp sân Paris (khóa `paris`) theo ảnh mẫu.
- 22/12 (Codex) Trung duyệt sửa khán giả Nhà thi đấu ở 7 góc. Đã gộp #185 vào main (ff02a98, PIK! v.185), CI 6/6, đối chiếu 20 tệp và mở góc cận trong Chrome trên production. Chưa thử điện thoại thật.
- 22/12 (giao diện) Mở **#188** (claude/san-paris-tranh, đã ghép #185 và #186, chờ Trung chơi thử và gộp): sân **Paris** nền tranh 8 góc theo ảnh mẫu, khóa `paris`, dùng cho chặng Paris Invitational. Còn lại: New York.
- 22/12 (Codex) Trung duyệt gộp nút kính màu cho cả 5 và 3 nút. Đã gộp #187 vào main (fa091d4, PIK! v.187), giữ #186. CI 6/6, xác minh 3 tệp và thử Drive, Tấn công trên production bằng Chrome ngang/dọc. Chưa thử điện thoại thật.
- 22/12 (giao diện) Trung "gộp". Đã gộp **#188** vào main (e36c4f8, PIK! v.188) sau CI xanh: sân Paris. Sân New York (khóa `newyork`) để sau theo ý Trung, chưa bắt đầu.
- 22/12 (sân Đà Nẵng, TP.HCM) Mở hai PR riêng, đều từ main v.188, CI xanh, chờ Trung chơi thử và gộp: **#189** (claude/san-da-nang-tranh) sân **Đà Nẵng** 8 góc, khóa `danang`, chặng Park Series; **#190** (claude/san-tp-hcm-tranh) sân **TP.HCM** 8 góc, khóa `hcm`, chặng Vietnam Finals. Hai PR sửa cùng vài dòng khai báo: gộp một cái xong thì cái kia phải ghép lại main. #189 thay cho #169 (sân 3D cũ, cùng khóa), chờ Trung quyết đóng #169. Chưa thử điện thoại thật.
- 22/12 (sân Đà Nẵng) Trung yêu cầu làm lại theo ảnh mẫu và duyệt tranh góc chính. **#189** đã cập nhật cả 8 góc: thảm cỏ, viền đỏ cam, hai vườn dừa, bục tre, ô lá rộng. 208/208, ba bộ kiểm trình duyệt đạt. Vẫn chờ Trung chơi thử và gộp. Chưa thử điện thoại thật.
- 22/12 (sân Đà Nẵng, TP.HCM) Trung "đồng ý". Đã gộp **#189** (f5a25d4, v.189) và **#190** (837e8d5, PIK! v.190) vào main sau CI xanh. Đóng #169 (sân 3D Đà Nẵng cũ), nhánh giữ nguyên. Danh sách offline 349/400 tệp. Chưa thử điện thoại thật.
- 22/12 (sân New York) Trung giao làm tiếp sân **New York** (khóa `newyork`, chặng World Finals), nhánh claude/san-new-york-tranh. Đang vẽ tranh góc chính.
- 22/12 (Codex) Trung duyệt gộp Cửa hàng #191 (aacee43, PIK! v.191), 6/6 CI. Đã kiểm tra tên hiển thị Bộ Nhiệt đới, bỏ viền danh mục, đổi thời hạn trên production bằng Chrome 5 kích thước. Chưa giao dịch thật.
- 22/12 (Codex) Trung duyệt gộp #192 vào main (cb63afb, PIK! v.192). Đồng bộ ảnh đại diện, bỏ chữ Đổi nhân vật, nút chỉ chữ, đổi vị trí Tấn công và Bất ngờ. CI 6/6, kiểm 11 tệp và thử trên Chrome ngang/dọc, chưa thử điện thoại thật.
- 22/12 (sân New York) Mở **#193** (claude/san-new-york-tranh, đã ghép #191, #192, chờ Trung chơi thử và gộp): sân **New York** nền tranh 8 góc, khán đài liền bốn phía, khóa `newyork`, chặng World Finals. World Tour đủ sân cho 8 chặng. Offline 366/400 tệp. Chưa thử điện thoại thật.
- 22/12 (sân New York) Trung "gộp". Đã gộp **#193** vào main (fbfc1ca, PIK! v.193) sau CI xanh. World Tour đủ sân riêng cho 8 chặng. Offline 366/400 tệp, 50,6 MB. Chưa thử điện thoại thật.
- 22/12 (Codex) Trung duyệt gộp #194 (0147625, PIK! v.194). World Tour mẫu C hoàng hôn, dự phòng A đường bay. Tủ đồ viền xanh đồng bộ Cửa hàng. CI 6/6, kiểm tra sảnh chính thức trên Chrome 4 kích thước và mở Tủ đồ. Chưa thử điện thoại thật.
- (Codex) Trung duyệt gộp #196 (53bcbc5, PIK! v.196). Thêm 11 bộ phối màu miễn phí trong Tủ đồ cho 8 nhân vật. CI 6/6, kiểm tra chọn và lưu cả 11 bộ trên Lan bằng Chrome trên production. Chưa thử điện thoại thật.

- 23/12 08:55 (Claude Code) NHẬN **FIX-197** (#202) theo lệnh Trung lúc 08:49. Gốc main 49af7f5 (v.203, đã gộp #198–#201 Học viện và #203 nhiệm vụ ngày). Bắt đầu đợt 01 (T1, M1), nhánh `claude/fix-t1-m1-ban-dung`. Bảng theo dõi: `docs/qa/theo-doi-fix-pik.md` trong PR đợt 01. Mỗi đợt một PR, không tự gộp, không đụng Supabase thật và nhánh claude/cua-hang-moi.

- 23/12/2026 · Claude Code · #202 FIX-197: đủ 15 đợt, PR #204, #206–#218, #222 đang mở, chưa gộp. Đã ghép main v.220. Báo cáo: `docs/qa/dot-15-bao-cao-tong.md` ở #222. Su: #221. Nút "Mở Tủ đồ" thấp ở màn ngang: thuộc #205.
- 23/12/2026 · Claude Code · Trung duyệt gộp FIX-197: #204, #206–#218, #222 đã vào main (6ebfdca, v.222). Bước sau: PR iOS 16.4 và tạm bỏ nhiệm vụ xếp hạng chờ Trung gộp; tệp SQL chưa chạy trên Supabase.
- 23/12/2026 · Claude Code · Trung duyệt gộp #224 (8f29e96, v.224): iOS 16.4, tệp tạm bỏ hai nhiệm vụ xếp hạng. Đọc Supabase thật: chưa có bảng nhiệm vụ, Pass, xếp hạng, nên tệp SQL chưa cần chạy; không đổi gì trên máy chủ. Mở PR trang quyền riêng tư, chờ gộp.
- 23/12/2026 · Claude Code · Ba PR xếp chồng chờ Trung gộp theo thứ tự: #226 (quyền riêng tư), #227 (lưu theo tài khoản khi đăng nhập, theo máy khi chơi khách), #228 (Sảnh: chân luôn trên sân, tên dưới chân, vạch sân pickleball, thu phóng đồng bộ mọi màn). Trong CSS của #home, World Tour và Cửa hàng dùng `calc(N*var(--vw,1vw))` thay cho `Nvw`.
- 23/12/2026 · Claude Code · Trung "gộp": #226, #227, #228 đã vào main (842c336, v.228), bản chính thức chạy đúng. Mở PR sảnh căn tên theo hai nút, chờ gộp.
- 23/12/2026 · Claude Code · Trung "gộp" #230: đã vào main (48f4f45, v.230). Sảnh: chân, tên và hai nút chuyển thẳng một trục; đổi ảnh toàn thân thì đo lại `--tam` trong `sport-man-con.css`.
