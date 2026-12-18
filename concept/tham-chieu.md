# PIK! · Bảng tham chiếu Bộ mẫu Bước 1 (#119 · Phương án B: Sport thế hệ mới — Bản cập nhật sau rà duyệt 6 màn)

- **Mốc tham chiếu:** `site/` tại `be6bd0f`, `mau/05-Sport-Landscape.png`, `mau/06-Sport-Desktop.png`, `mau/07A.png`, `mau/07C.png`, `plan125.md` (#125), `AGENTS.md`, `docs/kien-truc.md`.
- **Phạm vi:** Prototype HTML/CSS/JS độc lập trong `concept/`, dùng tài sản cục bộ từ `../site/`. Không sửa mã gốc `site/`, không đổi gameplay, không đổi ví hay thưởng Sao, không mở máy chủ.
- **Cách mở nhanh:** Mở `concept/index.html` qua HTTP cục bộ (`http://localhost:8772/concept/index.html`) hoặc trực tiếp trên trình duyệt.

---

## 1. Ngôn ngữ tạo hình & Các điều chỉnh đã chốt trên 6 màn

### Ngôn ngữ chung (Global Sport Next-Gen)
- **Phông chữ hiện đại hỗ trợ tiếng Việt đầy đủ:** Cặp phông thể thao hiện đại **`Exo 2`** (Display/Tiêu đề đậm, sắc nét) + **`Be Vietnam Pro`** (Body/Nhãn UI rõ dấu tiếng Việt ở cỡ nhỏ), thay cho `Baloo 2` thiên hướng hoạt hình tròn.
- **Ngôn ngữ cắt chéo hình bình hành (`--pk-skew: -10deg`, `--pk-cut`):** Đồng bộ xuyên suốt từ cụm thanh đỉnh, cặp nút hành động chia đôi (`CTA chính / phụ`), công tắc phân đoạn (`Đơn / Đôi`, `Chuẩn / Nhanh`), thẻ mức AI, hai cánh `Scorebug` + thanh Hứng khởi cho tới 3 nút màn Kết quả.
- **Vùng chạm & Safe Area:** Mọi nút tương tác đảm bảo kích thước thực tế `≥ 44×44 CSS px` ở cả 5 khung (`390×844`, `320×568`, `844×390`, `568×320`, `1366×768`).

### Chi tiết từng màn
1. **Mẫu 1 — Sảnh dọc (`390×844` & `320×568`):**
   - **Thanh đỉnh liền khối cắt chéo hình bình hành:** `[ Tài khoản / ★ Sao / Tủ đồ / ⚙ ]` ghép khít bằng khe cắt chéo `/`.
   - **Sân khấu nhân vật thoáng sạch:** Bỏ hẳn khung chọn vợt (`#hPad`) khỏi sảnh chính; **ẩn mặc định bảng chỉ số nhân vật**, chỉ bật/tắt popover chỉ số khi người chơi bấm trực tiếp vào nhân vật (`#hCharHit`) hoặc thanh tên nhân vật (`#hMe`).
   - **Logo & Danh hiệu gọn:** Huy hiệu dưới logo `PIK!` rút gọn thành **`Danh hiệu: 235`**, không lấn vào vùng đầu/mặt nhân vật.
   - **Thứ tự bảng lệnh đáy:** Đưa thanh **`WORLD TOUR 🔒`** lên **phía trên** hàng nút chia chéo `[ ĐẤU VỚI MÁY / Tùy chỉnh ]`.
   - **Lưới chế độ 2×2 cố định:** 4 ô `Online`, `Giải đấu`, `Học viện`, `Thử thách` luôn xếp **lưới 2×2** trên mọi màn dọc (hiển thị trọn nhãn ở cả `320×568`).

2. **Mẫu 2 — Sảnh ngang (`844×390` & `568×320`):**
   - **Thanh đỉnh tách 2 cụm:** Góc trái là hộp **Tài khoản** vát chéo gọn (không kéo giãn ngang màn hình); góc phải là cụm hình bình hành liền khối `[ ★ Sao / Tủ đồ (Volt) / ⚙ ]`.
   - **Cánh trái đồng bộ Mẫu 1:** Bỏ khung vợt, ẩn chỉ số cho tới khi bấm vào nhân vật, huy hiệu `Danh hiệu: 235`.
   - **Cánh phải không tràn ở `568×320`:** Thứ tự `WORLD TOUR` (trên) → `[ ĐẤU VỚI MÁY / Tùy chỉnh ]` → lưới `2×2` (`Online`, `Giải đấu`, `Học viện`, `Thử thách`), kèm thanh `Tiếp tục Cúp` 1 dòng gọn (`44px`, icon cúp vàng) khi đang có giải dở.

3. **Mẫu 3 — Sảnh PC (`1366×768`):**
   - **Giữ bố cục 3 cột Esports Broadcast**, bỏ 2 ô `Vợt đang cầm` và `Lối chơi` ở cột trái để cột Hồ sơ tay vợt + lưới 6 nhân vật thoáng sạch.
   - **Đồng bộ thanh đỉnh & cột phải:** Bỏ các nhãn nội bộ (`SPORT NEXT-GEN · B`, `Sảnh chính`), hiện `Danh hiệu: 235`, cụm phải hình bình hành `[ ★ Sao / Tủ đồ / ⚙ ]`, `WORLD TOUR` nằm trên `ĐẤU VỚI MÁY` (dòng phụ gọn không lặp tên sân), giữ thanh gợi ý phím tắt đáy (`WASD`, `J I K O L`, `Space`, `Esc`).

4. **Mẫu 4 — Thiết lập trận (`#setup`):**
   - **Khung cặp đấu (`VS` Fight Card):** Phóng to chân dung đại diện nhân vật; ở chế độ Đôi (`2v2`), xếp cặp avatar phía trên tên đội để `320×568` không ép chữ.
   - **Công tắc & Thanh đáy cắt chéo hình bình hành:** Đồng bộ kiểu chia chéo cho `[ Đơn / Đôi ]`, `[ Chuẩn / Nhanh ]` và thanh đáy `[ VÀO SÂN / Xem máy đấu ]` (`VÀO SÂN` chiếm phần lớn chiều ngang, nút phụ rút gọn nhãn thành **`Xem máy đấu`**).
   - **Mức độ AI rút gọn:** Chỉ giữ tên mức (`Dễ`, `Vừa`, `Khó`, `Pro 🔒`) và 4 vạch bậc kỹ năng nghiêng, bỏ đoạn mô tả dài.
   - **Chọn Nhân vật & Chọn Sân xoay vòng ngang (`< ... >`):** Cả bộ chọn Đối thủ/Đồng đội lẫn bộ chọn Sân đấu đều hỗ trợ bấm mũi tên `<` / `>` xoay vòng tròn (circular wraparound) và vuốt ngang trực tiếp, không hiện thanh cuộn thô và giảm hẳn chiều dài kéo dọc trên điện thoại.

5. **Mẫu 5 — Cảnh trận HUD (`#hud`, `#pads`):**
   - **Tách rời 2 cánh Scorebug sang hai bên:** Khung điểm bên bạn (trái) và khung điểm đối thủ (phải) tách thành 2 cánh đối xứng vát chéo, chừa thoáng vùng giữa đỉnh sân.
   - **Thanh Hứng khởi đồng bộ chiều dài khung trái & bỏ chữ `SPEED UP`:** Đặt ngay dưới cánh Scorebug trái với `width: 100%` khớp mép khung trái, chỉ hiển thị **5 vạch năng lượng** trực quan.
   - **4 nút tiện ích xếp `2 trên 2 dưới` (`2×2`):** Không gom menu; giữ nguyên 4 nút độc lập (`⚙`, `📷`, `⇄`, `↩`, mỗi nút `≥ 44×44px`) xếp `2×2` dưới cánh Scorebug phải nên không bao giờ đè lên bảng tỷ số ở `568×320`.
   - **Sân & Điều khiển:** Bỏ dòng chữ lớn `VÙNG CẤM VOLLEY (KITCHEN)` in đè trên mặt sân; chuyển nút `Slice` sang **nút tròn (`≥ 44×44px`)** đồng bộ với 4 nút cú đánh còn lại; **ẩn cụm Joystick cảm ứng trên PC (`1366×768`)**.

6. **Mẫu 6 — Kết quả trận (`#over`):**
   - **Khử thanh cuộn thừa & khử cắt mép trên:** Bọc lớp nền blur trong khung `overflow: hidden` và căn thẻ bằng `margin: auto` để màn `320×568` / `568×320` cuộn mượt từ đỉnh xuống đáy, không mất chữ tiêu đề và không sinh thanh cuộn giả.
   - **Rút gọn lời khuyên 1 dòng & Avatar đôi 2v2:** `#oTip` cô đọng 1 dòng; bảng tỷ số hiện đủ cặp 2 avatar mỗi bên khi đánh Đôi.
   - **Giữ đủ 3 nút đáy đồng bộ hình bình hành:** `ĐẤU LẠI NGAY` (nút chính cam vát chéo) + hàng đôi chia chéo `[ Đổi thiết lập / Về sảnh ]`.

---

## 2. Bảng tham chiếu ID ổn định & tài sản cục bộ (cho Claude rà ranh giới)

> Lưu ý thay đổi ID đã chốt với Trung: Khung chọn vợt nhanh ở sảnh chính (`#hPad`, `#hPadName`) đã được gỡ bỏ khỏi Mẫu 1–3 để sảnh thoáng sạch; việc đổi vợt thực hiện trong **Tủ đồ (`#hWal`)**. Bảng chỉ số `#hStats` trên Mẫu 1–2 chuyển sang trạng thái ẩn mặc định (`hidden`) và bật/tắt khi bấm `#hCharHit` hoặc `#hMe`.

| Màn | ID dữ liệu / điều khiển giữ nguyên (`data-pik-id`) | Tài sản cục bộ sử dụng (`../site/...`) |
|---|---|---|
| 1–3. Sảnh dọc / ngang / PC | `home`, `hAcc`, `hMeName`, `hAccHint`, `hStar`, `hStarVal`, `hWal`, `hSet`, `hCharHit`, `hBig`, `hStats`, `hPrevCh`, `hMe`, `hHero`, `hNextCh`, `hTourSlot`, `hCupResume`, `bQuick`, `qSub`, `bVsAI`, `bMp0`, `bTour`, `bPrac`, `bDaily` | `san/sanh-sport.svg`, `full/{ian,moon,truu,lyn,su,kens}.webp`, `av/*.png`, `icons/favicon-64.png` |
| 4. Thiết lập trận | `setup`, `suBack`, `suMeBtn`, `dblSeg`, `rulesSeg`, `opp`, `lvls`, `bCourt`, `bGo`, `bWatch` | `av/*.png`, `courts/{park,hall,lantern,ciputra}.jpg` |
| 5. Cảnh trận HUD | `hud`, `bPause`, `nP`, `srvP`, `sP`, `call`, `sA`, `nA`, `meter`, `notes`, `tcue`, `bSetM`, `bCam`, `bKsw`, `bBackM`, `joyzone`, `bMcmd`, `pads` | `courts/*.jpg`, `full/*.webp`, `av/*.png` |
| 6. Kết quả trận | `over`, `oT`, `oSub`, `oS`, `oStats`, `oR`, `oOk`, `oK`, `oMiss`, `oDbl`, `oTip`, `bAgain`, `bChange` | `courts/*.jpg`, `av/*.png` |

---

## 3. Bảng trạng thái phát sinh đã tích hợp kiểm thử trên thanh duyệt mẫu

| Nhóm kiểm tra (`plan125.md` mục 3) | Trạng thái mô phỏng sẵn trong `concept/index.html` | Tiêu chí kiểm tra |
|---|---|---|
| 5 kích thước khung | `390×844`, `320×568`, `844×390`, `568×320`, `1366×768` | Không vỡ hàng, không cắt chân nhân vật, không cuộn ở Sảnh & Cảnh trận, không sinh scrollbar giả ở Kết quả |
| Vùng chạm & Safe Area | Nút `Safe Area` bật/tắt tai thỏ + home bar; mọi nút `min-height/width ≥ 44px` | Không đụng tai thỏ/thanh cử chỉ, không có nút `< 44×44px` (kể cả `Slice`, `⚙`, mũi tên `<`/`>`) |
| Tài khoản & Tên dài | `Khách` · `Đăng nhập` · `Tên 14 ký tự (NguyễnTrungPro)` | Cắt gọn `ellipsis` không đẩy vỡ thanh đỉnh hình bình hành, Fight Card hay 2 cánh Scorebug |
| Ví Sao & Quyền lợi | `120 Sao` ↔ `1.250 Sao` (format chuẩn dấu chấm) | Không đổi ví, không tự thêm thưởng Sao; giữ `WORLD TOUR` khóa (chỉ hiện chữ `WORLD TOUR`) & `Danh hiệu: 235` |
| Mạng & Cài đặt PWA | `Online` ↔ `Offline` · `Đã cài PWA` ↔ `Web chưa cài` | Khi Offline: khóa rõ `Online` (báo cần mạng), giữ mở Đấu máy & Học viện |
| Trạng thái thi đấu | `Đơn 1v1` ↔ `Đôi 2v2` · `5 Nút` ↔ `3 Nút` · 6 nhân vật · 4 sân · `Thắng/Thua` | Điểm gọi 3 số khi đánh đôi (`9 – 7 – 2`), nút lệnh đồng đội `#bMcmd`, 2 avatar mỗi bên ở Thiết lập & Kết quả |
