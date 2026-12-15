# Báo cáo Kiểm thử Giao diện Ngày 1 — Đối chiếu `v77` & `day1/shared-core`

## 1. Thông tin môi trường & phạm vi kiểm thử

| Hạng mục | Giá trị ghi nhận |
| --- | --- |
| Kho lưu trữ | `https://github.com/ThuKiem/pik-game` |
| Nhánh gốc / Nhánh làm việc | `pik-day1-setup` (`d58c536c3a7eb2835b5bd51693a4c465800c70f9`) → `day1/ui-baseline` |
| Mốc đối chiếu (`v77`) | `3ece43f4c1a5dbf4f663d75ef6e3b1a41bfadecf` (`site/` trên `pik-day1-setup` trùng khớp 100% với tag `v77`) |
| Bản tách lõi đối chiếu | `origin/day1/shared-core` (`3f63407`) |
| Số phiên bản trong Cài đặt (`#appVer`) | `PIK! v.77` (bản gốc) · `PIK! v.78` (bản `day1/shared-core`) |
| Máy chủ cục bộ | Node.js `v26.15.0` HTTP server phục vụ trực tiếp thư mục `site/` tại `http://127.0.0.1:<port>/` |
| Trình duyệt tự động | Google Chrome `158.0.8127.109` (headless + WebGL) điều khiển qua `playwright-core`, mỗi kích thước dùng `BrowserContext` sạch riêng biệt (không dùng dữ liệu cá nhân hay tài khoản thật) |
| Kiểm thử đơn vị (`node --test src/game.test.cjs`) | **10/10 đạt** (trước và sau khi bổ sung tài liệu QA; không sửa mã nguồn game) |

### Danh sách kích thước & tỷ lệ điểm ảnh (DPR)

| Mức độ | Kích thước (CSS px) | Tỷ lệ điểm ảnh (DPR) | Chế độ mô phỏng | Số ảnh `v77` | Số ảnh `shared-core` |
| --- | --- | --- | --- | ---: | ---: |
| Ưu tiên | `390×844` | `2` | Di động dọc (`hasTouch: true`) | 18 | 7 |
| Ưu tiên | `844×390` | `2` | Di động ngang (`hasTouch: true`) | 16 | 7 |
| Kiểm tra thêm | `320×640` | `2` | Di động màn nhỏ dọc (`hasTouch: true`) | 13 | — |
| Kiểm tra thêm | `568×320` | `2` | Di động màn nhỏ ngang (`hasTouch: true`) | 13 | — |
| Kiểm tra thêm | `1366×768` | `1` | Máy tính (`hasTouch: false`) | 13 | — |

Tổng cộng: **87 ảnh chụp màn hình** lưu trong `docs/qa/day1/screenshots/v77/` và `docs/qa/day1/screenshots/shared-core/`.

---

## 2. Cách tái hiện & ghi chú dữ liệu giả lập

1. Khởi chạy máy chủ HTTP cục bộ trỏ vào thư mục `site/` của bản cần kiểm tra (`v77` hoặc `day1/shared-core`).
2. Mở trình duyệt tự động với hồ sơ trắng (`localStorage` rỗng), chờ `#load` biến mất và `#home` hiển thị.
3. Lần lượt đi qua các màn:
   - Màn hình chính (`01-home.png`) → Cài đặt (`02-settings.png`, kiểm tra `#appVer`) → Hướng dẫn (`03-guide.png`) → Tủ đồ (`04-locker.png`).
   - Chọn nhân vật (`05-pick-character.png`): nhập tên tối đa 14 ký tự **`Nguyễn Hoàng A`** vào `#nameIn` để kiểm tra cắt chữ khi ghép tên đôi.
   - Thiết lập trận đơn (`08-setup-singles.png`) → Trận đơn 5 nút (`09-singles-5btn.png`) → Tạm dừng (`10-pause.png`).
   - Luyện tập (`06-practice-menu.png`) → Vào bài tập đầu tiên (`07-practice-active.png`) → Thử nút Tạm dừng `#bPause2`.
   - Trận đôi (`11-doubles-12-11-5btn.png`): chọn kiểu đánh **Đôi**, vào sân.
4. **Dữ liệu giả lập dùng để tái hiện tình huống khó gặp trong trận ngắn:**
   - **Tỷ số `12–11` với tên đôi dài:** gọi hook có sẵn trong `site/index.html` là `window.__pik.score([12, 11])` ngay khi vào trận đôi với tên `Nguyễn Hoàng A`.
   - **Màn hình Kết quả (`18-result-over.png`):** gọi `window.__pik.showOver(0)` ở trạng thái tỷ số `12–11` để kiểm tra bố cục bảng kết quả trận đôi (nên các chỉ số chạm/cú Chuẩn hiển thị `0`).
   - **Xoay hướng giữa trận (`16-rotate-to-landscape.png`, `17-rotate-back-portrait.png`):** đổi kích thước viewport trực tiếp giữa trận đôi từ `390×844` → `844×390` → `390×844` bằng `page.setViewportSize`.

---

## 3. Bộ ảnh đối chiếu chính (`v77`)

### 3.1. Nhóm màn hình chính trên kích thước ưu tiên `390×844` (@2x)

| Màn hình | Ảnh `390×844` | Ảnh `844×390` |
| --- | --- | --- |
| Màn hình chính | `screenshots/v77/390x844/01-home.png` | `screenshots/v77/844x390/01-home.png` |
| Cài đặt (`PIK! v.77`) | `screenshots/v77/390x844/02-settings.png` | `screenshots/v77/844x390/02-settings.png` |
| Hướng dẫn | `screenshots/v77/390x844/03-guide.png` | `screenshots/v77/844x390/03-guide.png` |
| Tủ đồ | `screenshots/v77/390x844/04-locker.png` | `screenshots/v77/844x390/04-locker.png` |
| Chọn nhân vật | `screenshots/v77/390x844/05-pick-character.png` | `screenshots/v77/844x390/05-pick-character.png` |
| Luyện tập (menu & đang tập) | `screenshots/v77/390x844/06-practice-menu.png` · `07-practice-active.png` | `screenshots/v77/844x390/06-practice-menu.png` · `07-practice-active.png` |
| Trận đơn (5 nút) | `screenshots/v77/390x844/09-singles-5btn.png` | `screenshots/v77/844x390/09-singles-5btn.png` |
| Trận đôi `12–11` (5 nút & 3 nút) | `screenshots/v77/390x844/11-doubles-12-11-5btn.png` · `12-doubles-3btn.png` | `screenshots/v77/844x390/11-doubles-12-11-5btn.png` · `12-doubles-3btn.png` |
| Lệnh đồng đội (`Tinh gọn` & `Đầy đủ`) | `screenshots/v77/390x844/13-mcmd-less-net.png` · `14-mcmd-full-net.png` | `screenshots/v77/844x390/13-mcmd-less-net.png` · `14-mcmd-full-net.png` |
| Đổi góc camera & Xoay giữa trận | `screenshots/v77/390x844/15-camera-alt.png` · `16-rotate-to-landscape.png` · `17-rotate-back-portrait.png` | `screenshots/v77/844x390/15-camera-alt.png` |
| Tạm dừng & Kết quả | `screenshots/v77/390x844/10-pause.png` · `18-result-over.png` | `screenshots/v77/844x390/10-pause.png` · `18-result-over.png` |

Các kích thước bổ sung (`320×640`, `568×320`, `1366×768`) đều có đủ 13 ảnh tương ứng trong `screenshots/v77/<kích-thước>/`.

---

## 4. Kết quả kiểm tra các hạng mục chức năng & bố cục

| Hạng mục kiểm tra | Trạng thái | Ghi nhận chi tiết |
| --- | --- | --- |
| **Phiên bản trong Cài đặt (`#appVer`)** | Đạt | Hiển thị đúng `PIK! v.77` trên cả 5 kích thước (`PIK! v.78` trên `day1/shared-core`). |
| **Tên đôi dài ở tỷ số `12–11`** | Đạt | Trên `390×844` và `320×640`, tên đôi dài (`Nguyễn Hoàng A & Kens`) được cắt gọn bằng `text-overflow: ellipsis` (`Nguyễn ...` / `Nguyễ...`), không đè lên chấm giao bóng hay tỷ số `12 – 11` / `12 – 11 – 2`. Trên `320×640`, thanh điểm tự ẩn 2 avatar để chừa chỗ cho tên hai đội. |
| **Nút Back trong trận (`#bBackM`)** | Đạt | Chạm lần 1 gắn trạng thái `arm` (không thoát ngay); chạm lần 2 trong vòng 3 giây thoát trận thành công trên cả 5 kích thước. |
| **Nút Cài đặt trong trận (`#bSetM`)** | Đạt | Mở bảng `#settings` và tạm dừng trận đúng kỳ vọng; đóng bảng tiếp tục trận. |
| **Ba lệnh đồng đội (`#bMcmd`) trong 2 mức thông báo** | Đạt | Thực tế `#bNtS` xoay 3 mức: `Tinh gọn` → `Tắt` → `Đầy đủ`. Ở mức `Tinh gọn`, nút chỉ hiện biểu tượng (`46×46` cho Tự động, `72×46` kèm mũi tên ↑/↓ cho Lên lưới / Lót sau). Ở mức `Đầy đủ`, nút hiện thêm nhãn chữ (`Tự động` `111×46`, `Lên lưới` `111×46`, `Lót sau` `104×46`) kèm bong bóng thoại trên sân, không đè lên cần chạy hay cụm nút đánh. |
| **Đổi 3/5 nút (`#bKsw`)** | Đạt | Đổi tức thì giữa 5 Nút (mặc định) và 3 Nút, hiện thông báo `Đã đổi sang 3 Nút`, nhãn cong SVG và nhãn phụ rõ ràng. |
| **Đổi góc Camera (`#bCam`)** | Đạt (có ghi chú nhỏ) | Màn dọc (`390×844`, `320×640`) xoay 3 góc: `Sau lưng` → `Sát người` → `Toàn sân`. Màn ngang (`844×390`, `568×320`, `1366×768`) có thêm góc thứ 4 `Ngang sân`. Lưu ý: lần bấm đầu tiên ngay sau khi vào trận giữ nguyên `Sau lưng` trước khi chuyển sang `Sát người` ở lần bấm kế tiếp. |
| **Đổi hướng giữa trận (`390×844` ↔ `844×390`)** | Đạt | Canvas 3D tự cập nhật đúng tỷ lệ khung hình, cụm 4 nút tròn chuyển mượt giữa xếp dọc và xếp ngang, thông báo `Còn 5 giây để giao` không bị lệch hay che khuất. |
| **Console & tài nguyên tải lỗi** | **Có lỗi** | Không có `pageerror` (lỗi JS chưa bắt), nhưng có **5 lỗi HTTP 404** cho tệp âm thanh `sfx/*.mp3` trên mọi lần tải (xem mục 5.2). |

---

## 5. Danh sách lỗi và phát hiện (theo mức độ ảnh hưởng)

### 5.1. [Cao] Nút Tạm dừng (`#bPause2`) trong màn Luyện tập không hoạt động

- **Bước tái hiện:**
  1. Từ trang chủ, mở **Luyện tập** (`#bPrac`).
  2. Chọn bài tập đầu tiên (**Serve**) → bấm **Bắt đầu · 10 bóng** (`#dsGo`).
  3. Khi vào sân luyện tập (thanh `#dh` hiện ở mép trên), bấm nút Tạm dừng `#bPause2` (góc trên trái).
- **Mong đợi:** Hộp thoại Tạm dừng (`#pause`) mở ra để người chơi có thể tiếp tục, tập lại hoặc thoát.
- **Thực tế:** Không có phản hồi nào (`#pause` vẫn ẩn) trên cả 5 kích thước màn hình (`390×844`, `844×390`, `320×640`, `568×320`, `1366×768`). Người chơi buộc phải dùng nút Back 2 chạm (`#bBackM`) để thoát bài tập.
- **Nguyên nhân quan sát từ mã hiện tại (không sửa mã):** Trong `site/index.html`, `#bPause2.onclick = pauseGame`, nhưng `pauseGame()` kiểm tra `if (!inMatch() || state === 'over') return;` với `inMatch = () => state !== 'menu' && !$('hud').hidden`. Trong chế độ Luyện tập, `#hud` đang bị ẩn và thay bằng `#dh`, nên `inMatch()` luôn trả về `false`.
- **Ảnh minh họa:** `screenshots/v77/390x844/07-practice-active.png`
- **Mức ảnh hưởng:** **Cao** — nút chức năng chính hiển thị nổi bật trên thanh trên cùng nhưng hoàn toàn vô tác dụng trong toàn bộ 12 bài luyện tập.

### 5.2. [Trung bình] Thiếu 5 tệp âm thanh trong `site/sfx/` gây 5 lỗi HTTP 404 trong Console

- **Bước tái hiện:** Mở `site/index.html` qua máy chủ HTTP cục bộ và kiểm tra tab Console / Network.
- **Mong đợi:** Mọi tài nguyên tĩnh tham chiếu trong game tải thành công (HTTP 200), Console không báo lỗi 404.
- **Thực tế:** Ghi nhận 5 lỗi `404 Not Found` lặp lại ở mọi phiên kiểm thử (cả `v77` lẫn `day1/shared-core`):
  - `/sfx/crowd-cheer.mp3` (404)
  - `/sfx/hit.mp3` (404)
  - `/sfx/bounce.mp3` (404)
  - `/sfx/catch.mp3` (404)
  - `/sfx/net.mp3` (404)
  (Thư mục `site/sfx/` hiện chỉ có duy nhất tệp `crowd-clap.mp3`.)
- **Mức ảnh hưởng:** **Trung bình** — không làm treo game (có thể đã có cơ chế fallback âm thanh tổng hợp), nhưng tạo nhiễu Console 404 liên tục và làm mất hiệu ứng âm thanh thu sẵn.

### 5.3. [Thấp–Trung bình] Một số vùng chạm di động nhỏ hơn chuẩn tối thiểu `44×44 px`

- **Bước tái hiện:** Đo `getBoundingClientRect()` các nút đang hiển thị trên `390×844`, `844×390`, `320×640`, `568×320`.
- **Mong đợi:** Các nút thao tác chạm thường xuyên đạt tối thiểu `44×44 px` để tránh bấm nhầm trên màn hình cảm ứng.
- **Thực tế:**
  - `#bPause` và `#bPause2` (nút Tạm dừng trên thanh điểm/bài tập): **`30×30 px`** (nhỏ hơn đáng kể so với 44 px).
  - Cụm 4 nút tròn trong trận (`#bSetM`, `#bCam`, `#bKsw`, `#bBackM`) và nút quay lại `.rnd` / `#lkBack`: **`40×40 px`**.
  - Nút `Slice` (chế độ 5 nút) trên `390×844`: **`82.3×38.1 px`** (chiều cao 38.1 px < 44 px); trên `844×390`: **`91×43.3 px`**.
  - Các tab trong Hướng dẫn (`#howTabs button`): chiều cao **`38 px`**; nút lọc trong Tủ đồ (`Tất cả`, `Đã có`, `Chưa có`): chiều cao **`30 px`**.
- **Mức ảnh hưởng:** **Thấp–Trung bình** — đặc biệt nút `#bPause` (`30×30 px`) nằm sát góc trên trái khá dễ bấm trượt trên điện thoại thật.

### 5.4. [Thấp] Nút `Slice` hơi che chân nhân vật ở màn hình ngang siêu thấp (`568×320`)

- **Bước tái hiện:** Vào trận đôi ở kích thước `568×320` (chế độ 5 nút).
- **Mong đợi:** Cụm nút đánh không che lên vị trí đứng giao bóng của nhân vật.
- **Thực tế:** Trên `568×320` (chiều cao chỉ 320 px), nút `Slice` màu xanh lá hơi chồng lên phần chân nhân vật đứng giao ở góc dưới phải (trong khi trên `844×390` và `1366×768` hoàn toàn thông thoáng). Cụm 4 nút tròn góc trên phải tự xếp lưới 2×2 rất gọn, không đè thanh tỷ số.
- **Ảnh minh họa:** `screenshots/v77/568x320/11-doubles-12-11-5btn.png`
- **Mức ảnh hưởng:** **Thấp** — chỉ xảy ra ở màn hình ngang rất thấp (`320 px`).

---

## 6. Đối chiếu với bản tách lõi (`origin/day1/shared-core`, commit `3f63407`)

Đã chạy lại cùng kịch bản kiểm thử (đặt tên `Nguyễn Hoàng A`, trận đôi tỷ số `12–11`, 5 nút, 3 nút, Tạm dừng, Kết quả) trên cả hai kích thước ưu tiên `390×844` và `844×390`, giữ nguyên góc máy mặc định `Sau lưng`:

| Tiêu chí so sánh | `v77` (`3ece43f`) | `day1/shared-core` (`3f63407`) | Đánh giá |
| --- | --- | --- | --- |
| Phiên bản `#appVer` | `PIK! v.77` | `PIK! v.78` | Khác biệt có chủ đích theo số PR |
| Lỗi JS (`pageerror`) | `0` | `0` | Không phát sinh lỗi mới |
| Lỗi tài nguyên (`HTTP 404`) | `5` tệp `sfx/*.mp3` | `5` tệp `sfx/*.mp3` (giống hệt) | Không phát sinh lỗi mới |
| Bố cục nút HUD (`#bSetM`, `#bCam`, `#bKsw`, `#bBackM`, `#bMcmd`, `#joyzone`, `#pads`) | Khớp tọa độ chuẩn | Sai lệch **`0 px`** (≤ 1 px) | **Không có lỗi bố cục phát sinh** |
| Khác biệt quan sát được trên ảnh | Gọi điểm 2 số `12 – 11` (Luật nhanh), đồng đội/đối thủ ngẫu nhiên, khung hình hoạt ảnh khác nhịp | Gọi điểm 3 số `12 – 11 – 2` (Luật chuẩn mặc định), khung hình hoạt ảnh khác nhịp, có banner nhắc giao bóng | **Tách bạch hoàn toàn với lỗi bố cục** — chỉ do khác biệt trạng thái trận/hoạt ảnh 3D |

Ảnh đối chiếu lưu tại `docs/qa/day1/screenshots/shared-core/390x844/` và `docs/qa/day1/screenshots/shared-core/844x390/`.

---

## 7. Các mục chưa đo được & giới hạn kiểm thử

> Toàn bộ kết quả trên được đo trên **trình duyệt giả lập (Google Chrome headless trên Windows)**, **không suy ra FPS thực tế, độ trễ khung hình, độ mượt WebGL hay cảm giác chạm/vuốt trên điện thoại thật**.

Các hạng mục chưa thể đo chính xác trong phiên kiểm thử tự động ngày 1:
1. **Cử chỉ cảm ứng đa điểm thật:** chụm/tách hai ngón (pinch-to-zoom) trên sân 3D và chạm đúp nút camera để về 100% zoom.
2. **Thao tác giữ–kéo–thả thực tế trên màn hình cảm ứng:** giữ nút 3/5 nút để ngắm đường bóng chấm chấm, trượt sang nút khác để đổi ý, kéo cần di chuyển đồng thời giữ nút đánh (multi-touch).
3. **Vùng an toàn phần cứng (safe-area / tai thỏ / thanh điều hướng hệ thống)** trên iOS Safari (PWA cài ra màn hình chính) và Chrome Android.
4. **Hiệu năng & nhiệt độ trên thiết bị thật** (FPS, thời gian tải mô hình `.glb`/`.vrm` qua mạng di động 4G, âm thanh WebAudio thực tế).
5. **Chế độ Đánh giải, Thử thách ngày, Tạo phòng chơi 2 máy (PeerJS) và đăng nhập tài khoản (Supabase)** — nằm ngoài phạm vi kiểm thử giao diện ngày 1 (và tránh dùng tài khoản thật theo `AGENTS.md`).
