# PWA và hiệu năng (PR #107)

## 1. Hiện trạng trước PR này

- `manifest.webmanifest` đủ cho Chrome cài: tên, `start_url`, `display: fullscreen`, biểu tượng 192, 512 và maskable 512. Chrome báo 0 lỗi cài đặt (`Page.getInstallabilityErrors`).
- `sw.js` lấy mạng trước, chỉ dùng bản lưu khi mất mạng, nên bản mới tới ngay, không kẹt bản cũ.
- `cai-game.js` hỏi ETag của trang mỗi khi quay lại app và 5 phút một lần. Có bản mới thì tải lại, nhưng chỉ khi đang ở trang chủ, không khi đang chơi.
- Bộ nhớ đệm không lưu `/api/*`, Supabase (khác máy), máy chủ trận (WebSocket) hay yêu cầu có Range. Vì vậy tài khoản, ví, vé trận và các phản hồi riêng tư vốn đã không bị lưu.

## 2. Thay đổi

| Phần | Trước | Sau |
|---|---|---|
| Yêu cầu có `Authorization` | đi qua sw, có thể bị lưu nếu cùng máy | không đi qua sw |
| Phản hồi `Cache-Control: no-store` hoặc `private`, `Vary: *` | bị lưu | không lưu |
| Máy ngoài danh sách qua `http:` | không qua sw | không qua sw (chỉ nhận `https:`) |
| Số mục trong bộ nhớ đệm | không giới hạn | tối đa 200, xóa mục lâu chưa dùng nhất |
| Ghi bộ nhớ đệm lỗi (ví dụ `QuotaExceededError`) | — | giữ bản lưu cũ của mục đó; hết hạn mức thì xóa 20 mục cũ khác (trừ trang chính) để lần sau ghi được |
| Trang chính `/` | có thể bị xóa | không bị xóa khi quá 200 mục hay khi nhường chỗ; chép trước tiên khi đổi bộ nhớ đệm |
| Tên bộ nhớ đệm | `pik-v1` | `pik-v2`: khi sw mới chạy, chép các mục còn được phép lưu từ `pik-v1` sang (tối đa 200) rồi mới xóa `pik-v1`, nên mất mạng ngay sau cập nhật vẫn mở được. Chép trang chính bị hết hạn mức thì nhường chỗ và thử lại một lần; vẫn lỗi thì giữ `pik-v1` nhưng xóa mọi mục trừ trang chính hợp lệ, dọn hẳn khi trang chính ghi được vào `pik-v2`. Khi mất mạng chỉ đọc `pik-v2` (và trang chính đã lọc của bản cũ) |
| Ảnh Moon ở màn 2v2 (`doi/moon.png`, 1085×1450) | 1 492 KB | `doi/moon.webp`, 760×1016, 51 KB |

Ảnh Moon hiển thị rộng tối đa khoảng 252 px CSS (218 px × 115,6%), nên 760 px vẫn đủ nét ở màn 3x. Ảnh chụp trước và sau giống nhau.

Không đổi `_headers` (thời gian lưu của trình duyệt). Tệp không có mã băm trong tên, nên lưu lâu hơn sẽ làm người chơi thấy ảnh hoặc mã cũ sau khi cập nhật.

## 3. Kiểm thử

- `src/sw.test.mjs` (15 kiểm thử, chạy trong CI `kiem-game`). Bộ nhớ đệm giả theo spec: `put` ghi đè đưa mục lên cuối, `put` lỗi thì giữ nguyên.
  - mạng trước, mất mạng dùng bản lưu, trang chính bỏ query, trang lạ mở trang chính;
  - những gì không đi qua sw;
  - những gì không được lưu;
  - giới hạn 200 mục;
  - `QuotaExceededError` giữ bản cũ, mất mạng ngay sau lần ghi lỗi vẫn mở bản cũ, hết lỗi thì bản mới thay;
  - trình duyệt lỡ xóa mục cũ khi ghi lỗi thì đặt lại bản cũ;
  - lỗi ghi khác không xóa mục nào; đầy 200 mục rồi ghi lỗi không vượt 200;
  - hồi quy theo báo cáo Codex: hết hạn mức khi chép không mất trang chính offline và không giữ mục riêng tư; 200 mục đứng trước trang chính vẫn chép trang chính; xóa mục cũ khi quá 200 không xóa trang chính; không phục hồi trang chính từ request có Authorization (hay request không hợp lệ khác) trong bản cũ;
  - cập nhật sw: chép mục hợp lệ từ `pik-v1` (bỏ `private`, `no-store`, `/api/`, máy lạ), không đè mục mới, tối đa 200, ghi lỗi khi chép vẫn xóa bản cũ.
- Chromium thật, cập nhật từ sw của `main` (`pik-v1`) lên bản này: `pik-v2` nhận `/`, `/favicon.ico`, `/x.js`, bỏ `/priv` (`private`) mà bản cũ từng lưu; tắt mạng mở lại `/?cai=1` vẫn lên trang. Chrome cũng xác nhận `put` ghi đè đưa mục xuống cuối `keys()`, đúng giả định của cách xóa mục lâu chưa dùng.
- Chromium thật trên máy chủ thử cục bộ:
  - Chrome báo 0 lỗi cài đặt PWA và 0 lỗi manifest.
  - Sw chạy và lưu 11 tệp của trang.
  - Tắt mạng rồi mở `/?h=ABC234`: trang lên từ sw, hiện `PIK! v.107`.

## 4. Đo trước và sau

| Đo | Trước | Sau |
|---|---|---|
| Màn 2v2, nhân vật Moon: tổng byte tải | 1 766 KB | 325 KB |
| Ảnh Moon | 1 492 KB | 51 KB |
| Trang chủ tải lần đầu (không tính three.js trên CDN) | 1 328 KB, 12 yêu cầu | không đổi |
| Trang chủ tải lần hai | 0 KB qua mạng | không đổi |

### Bộ nhớ màn 2v2

Thử: tạo phòng riêng rồi hủy, tạo nhóm rồi hủy, lặp lại; chụp heap sau khi dọn rác toàn bộ.

| | Sau 5 vòng | Sau 30 vòng |
|---|---|---|
| Heap | 2 674 KB | 2 783 KB |
| Số đối tượng | 55 603 | 56 295 |
| Phần tử SVG trên trang | 7 | 7 |

Sau 30 vòng, heap tăng 109 KB, chủ yếu là chuỗi nhật ký của trang thử. Không còn WebSocket nào mở. Kết luận: màn 2v2 không rò rỉ.

Lần đo đầu cho kết quả tăng 250 phần tử mỗi vòng. Nguyên nhân là công cụ đo (puppeteer `waitForSelector`) giữ tham chiếu tới phần tử, không phải lỗi của game. Đo lại bằng cách bấm qua `evaluate` thì số phần tử không tăng.

## 5. Chưa làm được

- Từ v.111, three.js 0.170.0 nằm trong `site/lib/three/0.170.0/` (xem `NGUON.md` ở đó), sân 3D không còn cần `cdn.jsdelivr.net`.
  Trên máy thử chặn mọi máy ngoài localhost, sân 3D đã khởi động, nạp nhân vật và mở lại được khi mất mạng.
  Khung hình, bộ nhớ trong trận và thời gian tải mô hình trên thiết bị thật vẫn chưa đo.
- Chưa thử thật luồng cập nhật bằng ETag (`cai-game.js`) qua một lần triển khai Cloudflare Pages.

## 6. Chơi offline sau khi tải đủ (PR #113)

Bản PWA đã cài (mở từ biểu tượng trên màn hình chính, hoặc ngay sau khi cài từ tab trình duyệt) tự tải nền mọi tài nguyên cần để chơi khi mất mạng. Tài nguyên gồm Three.js, cả 6 nhân vật kể cả nhân vật chưa từng chọn, sân, âm thanh và ảnh: 104 tệp, 15,3 MB.

| Phần | Tệp | Việc |
|---|---|---|
| Danh sách | `site/tai-nguyen.json`, sinh bằng `node scripts/tai-nguyen.mjs` | Đường dẫn, số byte và mã băm nội dung (16 ký tự đầu của SHA-256) từng tệp, theo thứ tự: phần mở game, Three.js, mô hình, sân, ảnh. Trang chính `./` không có mã băm vì đổi ở mọi PR; nó được xác minh bằng chuỗi appVer trong nội dung. Bỏ tệp chỉ máy chủ web dùng, trang riêng (`shop/`, `rewards/`), giấy tờ và `ian.glb` (game dùng `ian.vrm`). **Thêm, xóa, đổi tên hay sửa nội dung một tệp trong danh sách thì chạy lại script**; `src/sw.test.mjs` báo lỗi nếu đường dẫn hoặc mã băm lệch. |
| Tải sẵn và trạng thái | `site/ngoai-tuyen.js` (mới, ES5, nạp sau `cai-game.js`) | Tải nền từng tệp qua service worker, chỉ khi đang ở trang chủ và trang đang hiện (vào trận thì tạm dừng). Mất mạng thì dừng, có mạng lại hoặc mở lại game thì tải tiếp. Một tệp chỉ tính là xong khi bản lưu đúng mã băm. Kết quả xác minh được nhớ theo mã băm và ETag bản lưu (`pik_ngoai_tuyen`), nên lần sau không đọc lại và không hỏi mạng. Đổi phiên bản thì chỉ tải tệp khác mã băm. Yêu cầu tải mang header `X-PIK-Chi-Mang`, để `sw.js` báo lỗi khi mất mạng chứ không trả bản lưu thay. Sau khi tải, chỉ đánh dấu xong khi bản lưu có đúng ETag mới (hoặc đúng mã băm). Lưu không được, hoặc nhận lại bản cũ, thì giữ bản cũ để chơi và lần sau thử lại. Mỗi lần kiểm chỉ chụp bộ nhớ đệm một lần (`keys()` và `matchAll()`); gọi `caches.match()` lần lượt cho 104 tệp mất tới 16 giây. Kiểm dung lượng trước (`storage.estimate`) và xin lưu trữ bền (`storage.persist`). Bỏ qua khi bật Tiết kiệm dữ liệu hoặc mạng 2G. |
| Giữ bản offline | `site/sw.js` | Hết dung lượng thì không xóa mục thuộc `tai-nguyen.json` (cả chính danh sách) để nhường chỗ. Quá 200 mục thì xóa mục ngoài bộ này trước. Yêu cầu có `X-PIK-Chi-Mang` mà mất mạng thì báo lỗi, không trả bản lưu. |
| Chức năng cần mạng | `site/ngoai-tuyen.js` (`CAN_MANG`) | Bấm Tạo phòng chơi, Xếp hạng hay Tài khoản khi mất mạng thì hiện một dòng báo ngắn và ở nguyên màn đang mở. |

Năm trạng thái thống nhất (`window.PIK_NGOAI_TUYEN.trang_thai`, lý do ở `.ly_do`). Dòng `#ntSt` hiện trong Cài đặt, ngay trên số phiên bản; màu, cỡ chữ, khoảng cách lấy từ CSS variables `--nt-*`.

| Trạng thái | Lý do | Dòng hiện |
|---|---|---|
| `chua-du` | `chua-cai`, `tiet-kiem`, `chua-san-sang`, `khong-ho-tro` | Chưa tải đủ, kèm lý do. Chưa cài thì gợi ý cài để tải sẵn. |
| `dang-tai` | `tam-dung` khi đang trong trận | Phần trăm và số MB, có thanh tiến trình. Vẫn chơi được trong lúc tải. |
| `san-sang` | | “Sẵn sàng chơi offline.” Chỉ hiện khi mọi tệp đã được xác minh đúng phiên bản (mã băm, hoặc appVer với trang chính), danh sách có trong bộ nhớ đệm và service worker đang điều khiển trang. |
| `mat-mang` | | Mất mạng khi chưa tải đủ, kèm phần trăm. Tự tải tiếp khi có mạng. |
| `loi` | `thieu-dung-luong`, `tai-loi` | Báo lỗi, có nút **Thử lại**. |

Dữ liệu người chơi không bị đụng tới: tệp chỉ ghi khóa `pik_ngoai_tuyen` (mã đã xác minh và ETag theo từng tệp).

Kiểm trên Chrome headless, máy chủ thử có ETag và 304 như Cloudflare Pages, giả bản đã cài bằng `display-mode: standalone`:
- **Cài mới:** bắt đầu tải sau khoảng 10 giây. Rời trang chủ thì dừng hẳn (0 yêu cầu trong 5 giây). Đứt mạng ở 46% chuyển sang `mat-mang`; có mạng lại thì tải tiếp và xong sau 48 giây. Tổng cộng tải đúng 15,3 MB, không tệp nào tải hai lần, đủ 104/104 tệp.
- **Tắt mạng, đóng rồi mở lại:** báo `san-sang`, máy chủ không nhận yêu cầu nào. Ba trận với nhân vật chưa từng chọn đều chạy đến hết: `ian`–`su` đơn, `lyn`–`kens` đôi, `su`–`ian` đôi.
- **Cập nhật** (đổi appVer và một module, kèm danh sách mới): tổng cộng 19 yêu cầu, chỉ tải lại `index.html`, `tai-nguyen.json` và module đó (0,6 MB). Tệp không đổi không bị hỏi lại. Khi mất mạng thì dùng được bản mới.
- **Hồi quy theo báo cáo của Codex** (`src/sw.test.mjs`, chạy đúng `ngoai-tuyen.js` trong node):
  - bản mới tải về nhưng lưu không được (hết dung lượng): giữ bản cũ, không đánh dấu, trạng thái `loi/thieu-dung-luong`; lần sau đủ chỗ thì chỉ tải lại tệp đó;
  - đang cập nhật thì mạng đứt mà máy vẫn báo có mạng: không coi bản cũ là bản mới, trạng thái `mat-mang`, bản cũ còn để chơi; đúng cả khi service worker cũ vẫn trả bản lưu;
  - mở lại cùng phiên bản không gọi mạng ngoài danh sách.

  Bốn test này lỗi trên `2049f1c`.
- **Chưa cài** cho `chua-du/chua-cai`; **Tiết kiệm dữ liệu** cho `chua-du/tiet-kiem`; **thiếu dung lượng** cho `loi/thieu-dung-luong` có nút Thử lại, bấm khi đủ chỗ thì thành `san-sang`.
- **Xóa một mô hình khỏi bộ nhớ đệm rồi mở lại:** không báo sẵn sàng; chuyển `dang-tai` rồi mới `san-sang`.
- **Mất mạng, bấm Tạo phòng chơi, Tài khoản (ở trang chủ và trong Cài đặt):** ở nguyên màn, hiện dòng báo. Có mạng lại thì vào được như cũ.

Chưa kiểm:
- Trên máy Android, iPhone và Windows thật.
- `storage.persist()` bị từ chối trong Chrome headless. Trình duyệt thật thường cho phép với PWA đã cài, nhưng chưa xác nhận.
- iPhone: bản thêm vào màn hình chính có bộ nhớ riêng với Safari, nên tự tải sẵn khi mở từ biểu tượng; chưa thử trên máy thật.

## 7. Kho phiên bản: cập nhật offline trọn gói (PR #115, Đợt A)

Từ #115, bản đã cài không còn giữ tài nguyên offline theo từng tệp nữa. Tài nguyên nằm trong một **kho theo phiên bản**: khi mất mạng, game nhận **trọn một phiên bản** (trang chính cùng mọi tệp), không bao giờ trộn bản cũ và bản mới.

| Bộ nhớ | Khóa | Nội dung |
|---|---|---|
| `kho-pik-tep` | `/__kho/<mã băm>` | Mỗi nội dung lưu một lần. Hai phiên bản dùng chung tệp không đổi. |
| `kho-pik-ban` | `/__kho/ban/<id>` | Bảng của một phiên bản: đường dẫn sang mã băm. `id` là `bam_ds` của `tai-nguyen.json`, tức mã băm của mọi cặp (đường dẫn, mã băm), gồm cả `index.html`. Vì vậy hai bản cùng appVer khác nội dung là hai bản. |
| `kho-pik-ban` | `/__kho/hien-tai` | Con trỏ `{id}` tới phiên bản đang dùng; `{id, tat:true}` khi bật công tắc quay lui. |

**Cập nhật** (`site/ngoai-tuyen.js`, chỉ bản đã cài, các tab lần lượt nhờ Web Locks):
1. Lấy `tai-nguyen.json` thẳng từ mạng (header `X-PIK-Chi-Mang`) và **kiểm danh sách**:
   - không rỗng, `so_tep` đúng số mục, có trang chính `./`;
   - đường dẫn tương đối hợp lệ (không `..`, `/api/`, `__kho` hay tệp bắt đầu bằng `_`) và không trùng;
   - mã băm đúng dạng 16 ký tự hex;
   - `bam_ds` khớp các mục, nên danh sách bị cắt hay sửa dở đều bị phát hiện mà không cần gắn cứng số tệp.

   Danh sách sai thì không ghi kho, không chuyển con trỏ, không dọn. Sau đó lấy `index.html`: trang phải **đúng mã băm `./` trong danh sách** và được phép lưu, nếu không thì dừng (máy chủ đang triển khai dở). Trùng con trỏ và đủ nội dung thì báo sẵn sàng, không tải gì.
2. Ghi bảng phiên bản mới trước, để bước dọn không xóa nội dung đang chuẩn bị.
3. Chép tệp đúng mã băm đang có: trang chính vừa tải, và các tệp đang nằm trong `pik-v2` (người dùng v.112–114 không phải tải lại).
4. Tải phần còn thiếu, chỉ khi ở trang chủ (vào trận thì tạm dừng). Băm nội dung trước khi lưu; sai mã băm hay 404 thì không lưu. **Mọi đường vào kho** (trang chính, tệp tải mới, tệp chép từ `pik-v2`) đều kiểm phản hồi gốc như `storable()` của `sw.js`: `Cache-Control: private` hay `no-store`, hoặc `Vary: *`, thì không lưu.
5. **Chỉ chuyển con trỏ khi mọi nội dung của bản mới đã có trong kho**, và ngay trước khi chuyển, hỏi lại danh sách (thường chỉ 304): nếu máy chủ đã phục vụ bản khác thì không chuyển, để không chuyển lùi hay chồng lên bản mới hơn mà tab khác vừa chuyển. Mất mạng, hết dung lượng (khi ghi nội dung hay ghi con trỏ), tệp sai hay thiếu, hoặc đóng trình duyệt giữa chừng thì con trỏ đứng yên: bản cũ vẫn trọn vẹn, lần sau làm tiếp và không tải lại phần đã có.
6. Sau khi chuyển, **chỉ khi trình duyệt có Web Locks** (toàn bộ bước dọn nằm trong khóa): xóa bảng không còn dùng (giữ bảng của con trỏ hiện tại, đọc lại, và bảng của tab đang chạy), xóa nội dung không thuộc bảng nào được giữ, rồi bỏ bản trùng trong `pik-v2` nếu service worker đang chạy đọc được kho (hỏi bằng `postMessage('pik-kho?')`; `sw.js` v.114 không trả lời). **Không có Web Locks thì không dọn gì.** Lý do (S4 của Codex): một tab có thể liệt kê bảng rồi dừng, tab khác tạo bản mới và chuyển con trỏ, tab đầu chạy tiếp sẽ xóa nội dung của bản mới. Cái giá: trên trình duyệt không có Web Locks (Chrome < 69, Firefox < 96, Safari < 15.4), kho giữ mãi nội dung riêng của mọi bản cũ, thường chỉ phần tệp đổi giữa các bản, và `pik-v2` giữ mãi bản trùng (khoảng 15 MB). Dung lượng vì thế tăng dần theo số lần cập nhật. Các trình duyệt PWA mục tiêu (Chrome, Edge, Safari bản hiện hành) đều có Web Locks.

**`site/sw.js`:**
- Khi mất mạng, tệp có trong phiên bản đang dùng lấy từ kho; điều hướng lấy trang chính của phiên bản đó.
- Khi có mạng vẫn mạng trước như cũ, nhưng không lưu thêm vào `pik-v2` những tệp đã có trong kho.
- Yêu cầu tải sẵn không lưu vào `pik-v2` khi kho đang dùng; khi kho chưa có hoặc đã tắt thì lưu như v.114.
- Các lớp chặn riêng tư, `Authorization`, `no-store`, `Range`, `/api/` không đổi.

**Quay lui.** Tên kho cố ý không bắt đầu bằng `pik-`. `sw.js` v.112–114 xóa mọi bộ `pik-*` khác `pik-v2` khi kích hoạt, còn `ngoai-tuyen.js` v.113–114 đọc mọi bộ `pik-*`. Nhờ vậy quay lui không xóa kho, và bản cũ không đọc nhầm kho.
1. **Trước khi revert:** đặt `"kho": false` trong `site/tai-nguyen.json`, rồi triển khai. Script `scripts/tai-nguyen.mjs` giữ nguyên trường này khi chạy lại. Mỗi máy mở game sẽ chép phiên bản đang dùng về `pik-v2` theo đường dẫn (đúng bố cục v.114) và đặt con trỏ `tat`. Từ đó `sw.js` mới cư xử như v.114.
2. **Revert PR.** `sw.js` v.114 giữ nguyên kho và thấy đủ tệp trong `pik-v2`, nên chơi offline được ngay. Chỉ tệp khác nội dung giữa hai bản mới phải tải.
3. **Bật lại:** bỏ `"kho": false` (hoặc triển khai lại #115). Kho còn nguyên nên chuyển con trỏ không tải gì.

Nếu revert mà chưa qua bước 1, v.114 vẫn chạy: nó tải lại vào `pik-v2` những tệp thiếu (tốn mạng, không mất dữ liệu). Kho khoảng 15 MB nằm lại cho tới khi bật lại hoặc một bản sau dọn.

**Dung lượng thực tế** (Chrome, bộ 104 tệp, 15,3 MB):

| Lúc | Tổng dung lượng trang dùng |
|---|---|
| v.114 đã tải đủ | 15,4 MB |
| Ngay sau khi nâng cấp lên #115 (chép sang kho, chưa bỏ bản trùng) | khoảng 33,6 MB |
| Sau khi bỏ bản trùng (vài giây sau khi báo sẵn sàng) | 16,6 MB |
| Đang tải dở bản mới (3 mô hình và một module đổi) | 18,5 MB |
| Sau khi chuyển và dọn | 16,6 MB |
| Sau khi bật công tắc quay lui (kho và `pik-v2` cùng giữ) | khoảng 31–33 MB |

**Quy tắc cho mọi PR:** `tai-nguyen.json` có mã băm của `index.html`, mà `index.html` đổi ở mọi PR (appVer), nên **mọi PR phải chạy `node scripts/tai-nguyen.mjs`** sau khi chốt appVer. `src/sw.test.mjs` báo lỗi nếu quên. Không có vòng phụ thuộc mã băm: `index.html` không chứa mã băm nào của danh sách.

**Đợt B (chưa làm):** ghim phiên bản theo từng trang đang mở cả khi có mạng. Kho này là nền cho việc đó: mỗi trang chỉ cần nhớ `id` phiên bản của mình, `sw.js` lấy tệp theo bảng của `id` đó và giữ lại các bảng còn trang dùng.

## 8. Ghim phiên bản theo từng trang (Đợt B, Issue #117)

Từ đợt B, mỗi trang (client của service worker) mở khi kho có bản hợp lệ được **ghim** vào bản đó. Trang chính và mọi tệp trong danh sách mà trang yêu cầu đều lấy từ đúng bản đó trong kho, **cả khi có mạng**. Vì vậy máy chủ triển khai bản mới giữa trận, tệp tải muộn hay mạng chập chờn không còn trộn bản. Hai tab có thể chạy hai bản khác nhau.

| Phần | Cách làm |
|---|---|
| Mở trang | Có con trỏ hợp lệ thì `sw.js` ghim `resultingClientId` vào bản đó, **chờ ghi bền ghim xong**, rồi trả `index.html` của bản đó **từ kho, không chờ mạng**. Không ghim được thì trang chính cũng không lấy từ kho mà mạng trước như đợt A (mất mạng mới dùng kho), để trang chính và tệp cùng một nguồn. Đó là các trường hợp: không có `resultingClientId` (trình duyệt không hỗ trợ), ghi ghim lỗi (thiếu dung lượng), chưa có kho hay kho chưa đủ, kho tắt (`tat`). |
| Tệp tải sau | Trang đã ghim: tệp có trong bảng của bản đã ghim lấy từ kho, không hỏi mạng. Tệp ngoài danh sách (phông, trang phụ) giữ cách cũ. Trang đã ghim **chỉ nhận nội dung đúng mã băm của bản đã ghim**. Nếu nội dung lỡ mất khỏi kho, worker tìm lại đúng mã băm, trước trong `pik-v2`, sau trên mạng, và cất lại vào kho. Không có đúng mã băm thì trả **503** (`x-pik-loi: thieu-tep`) và báo trang `{pik:'hong'}`, không bao giờ trả bản khác. Bảng của bản đã ghim cũng mất (đã bị dọn) thì không biết mã băm: tệp thuộc danh sách của bản đang dùng cũng trả 503. |
| Lưu ghim | `kho-pik-ban/__kho/trang/<clientId>` = `{id, t}` (hoặc `{id, t, bo:true}` khi trang đã đóng). Bộ nhớ tạm trong worker chỉ ghi **sau khi** ghi bền thành công. Worker khởi động lại vẫn đọc được. |
| Chuyển bản | `ngoai-tuyen.js` vẫn chuẩn bị bản mới ở nền như đợt A. Khi con trỏ đã ở bản khác bản trang đang ghim (hoặc trang chưa ghim, như lần đầu chưa đủ kho), trang **chỉ tải lại khi đang ở trang chủ và đang hiện**, không bao giờ giữa trận. Trang hỏi lại worker sau mỗi lần kiểm, khi được xem lại và 5 phút một lần. `sessionStorage` (`pik_doi_ban`) chống tải lại lặp cho cùng một đích. |
| Dọn kho | Chỉ khi có Web Locks (như đợt A). Giữ thêm mọi bản còn tab ghim. Trước khi dọn, trang nhờ worker đánh dấu "bỏ" (`bo`) ghim của tab không còn trong `clients.matchAll`; ghim mới hơn 60 giây được giữ, vì tab vừa mở có thể chưa hiện. Ghim bỏ không giữ bản khi dọn và bị xóa sau 24 giờ. Giữ ghim bỏ để trang quay lại từ bfcache vẫn bị nhận ra là đã ghim, nên không lấy nhầm bản mới. Không có Web Locks thì không dọn gì. |
| Khôi phục (bfcache) | `pageshow` có `persisted` thì trang gửi lại ghim của mình; tệp đầu tiên trang yêu cầu cũng làm worker ghim lại nếu bảng còn. Bản đó đã bị dọn thì tệp trong danh sách trả 503 (không trộn bản), không tải lại giữa trận, về trang chủ mới tải lại sang bản đang dùng. |
| Cập nhật lỗi, thiếu dung lượng | Như đợt A: con trỏ đứng yên, trang giữ bản đang ghim, không tải lại. |
| Bản ghim thiếu tệp (`hong`) | Bản ghim là bản đang dùng thì trang chạy lại bước kiểm để tải bù, tối đa một lần mỗi phút. Bản ghim đã cũ thì chuyển sang bản đang dùng ở trang chủ. Cả hai không tải lại giữa trận. |
| Thông điệp worker | `{pik:'ban?'}` trả `{ban, hien_tai, hong}`; `{pik:'ghim', id}` ghim lại (`ok:false` nếu bảng không còn hay ghi lỗi); `{pik:'don-ghim'}` bỏ ghim của tab đã đóng; `'pik-kho?'` như đợt A. |

**Đánh đổi:** bản đã cài mở bằng bản trong kho, nên bản mới có hiệu lực ở lần về trang chủ (hoặc lần mở) sau khi tải nền xong. Bù lại, mở game không chờ mạng. `cai-game.js` vẫn tải lại ở trang chủ khi ETag trang đổi; nếu kho chưa xong, lần tải lại đó vẫn ra bản cũ, nên có thể thêm một lần tải lại ở trang chủ khi kho xong.

**Tab trình duyệt dùng chung kho (19/12):** tab chưa cài nhưng máy đã có kho (từ bản đã cài, cùng bộ nhớ) cũng bị ghim vào bản trong kho, nên tab đó cũng tải bản mới vào kho rồi tải lại ở trang chủ như bản đã cài. Trước đây tab chưa cài chỉ kiểm bản đang có, nên kẹt ở bản cũ tới khi mở bản đã cài. Chưa cài và chưa có kho thì vẫn không tạo kho.

**Còn trộn được:** trang không ghim (người chưa cài và không có kho dùng chung, lần đầu chưa đủ kho, kho tắt, trình duyệt không có `resultingClientId`, ghi ghim lỗi vì thiếu dung lượng) vẫn mạng trước như trước đợt B, nên vẫn có thể trộn khi máy chủ triển khai giữa phiên.

**Quay lui:**
- `"kho": false` (mục 7): worker bỏ qua kho và ghim, quay về mạng trước như v.114.
- Revert PR đợt B: về đợt A. Các mục `__kho/trang/*` nhỏ (kể cả ghim `bo`) nằm lại, vô hại, vì đợt A chỉ đọc `__kho/ban/` và con trỏ. Trang đang mở trở lại mạng trước.
- Revert tiếp về v.114: như mục 7.
