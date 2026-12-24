# Bàn giao: nút xoay ngang, dọc trong trận

Cập nhật 24/12/2026, khoảng 07:50 giờ Việt Nam. Claude dừng theo yêu cầu của Trung để Codex làm tiếp.

> **Nhánh này đang hỏng, không gộp và không phát hành.** `site/index.html` khai báo `isPortrait` hai lần (dòng 2938 và 3122) nên game không khởi động. Bản nháp sửa nút chưa được thử lần nào.

## 1. Yêu cầu của Trung (nguyên văn)

- 24/12: "Sửa nút quay ngang và quay dọc màn hình trong trận đấu có thể hoạt động xoay vong liên tục. hiện chỉ ẩn đổi xoay được 1 lần"
- 24/12: "Dừng cả 3 tác vụ, viết bàn giao cho codex làm tiếp trên github"

Trung chưa nói lỗi xảy ra trên máy nào, mở bằng Chrome, PWA đã cài hay APK.

**Quy tắc: chỉ gộp PR khi Trung nói "gộp" hoặc "Duyệt".** Không đụng bản đang chạy thật và không ghi vào Supabase thật. Mỗi PR đặt `#appVer` bằng số PR. Mỗi lượt thử hoặc mô phỏng tối đa 30 phút.

## 2. Nhánh

| | |
|---|---|
| Nhánh | `claude/sua-nut-xoay-tran-dau-cqqkxr`, tách từ main `9b62987` (sau PR 245) |
| Commit mã mới nhất | `7598a891cd` (dở dang, hỏng) |
| Commit trước đó | `75656d12ef`: chỉ thêm bài thử và workflow, game chưa đổi |
| PR | Chưa mở. `#appVer` chưa đổi |

Hai nhánh song song có thể xung đột:

- `claude/xoa-vach-bien-quang-cao-6j4qxt` (PR 246): cũng sửa `site/index.html` và `site/tai-nguyen.json`.
- `claude/sua-vi-tri-thong-bao…`: lúc viết bản này chưa thấy trên GitHub. Việc này về vị trí thông báo, còn nút xoay có gọi `say()` để hiện thông báo, nên xem lại khi ghép.

## 3. Nguyên nhân

Nút là `#bRotateM` trong `site/index.html`. Bản trên main: bấm thì đặt `rotationBusy=true`, chờ `requestFullscreen()`, chờ `screen.orientation.lock()`, xong mới đặt lại `false`.

**Đã chứng minh**

- Trong Chromium với `lock()` giả không bao giờ trả lời: lần bấm đầu gọi `lock`, các lần sau không gọi gì nữa, vì `rotationBusy` kẹt ở `true`. Đây là điểm yếu có thật trong mã.
- Nút không bị che và vẫn nhận chạm ở cả hai hướng, thử năm cỡ: 320×568, 360×640, 390×780, 412×915, 768×1024. Với `lock()` giả trả lời bình thường, mã cũ gọi luân phiên ngang, dọc đúng.
- Trong APK trên máy ảo Android 14 (API 34), mã cũ: nút **không xoay được lần nào**, 0/8 lần, cả khi máy bật tự xoay lẫn khi khóa xoay. `lock()` luôn báo `NotSupportedError: screen.orientation.lock() is not available on this device`. Game hiện "Máy tính không xoay được màn hình", câu này sai với điện thoại. Trận vẫn chạy.

**Phỏng đoán, chưa chứng minh**

- Lỗi "chỉ xoay được 1 lần" của Trung là do `lock()` hoặc `requestFullscreen()` không trả lời trên điện thoại của Trung. Khớp với triệu chứng nhưng chưa thấy trên Android thật hay Chrome máy ảo.
- Trung dùng Chrome hoặc PWA, không phải APK, vì APK trên máy ảo không xoay được lần nào.

APK là lỗi riêng: sửa JavaScript không đủ, cần đường gọi hướng màn hình từ phía Android (ví dụ `setRequestedOrientation` qua plugin). Chưa làm, và chưa hỏi Trung có muốn gồm APK không.

## 4. Tệp đã đụng

| Tệp | Nội dung |
|---|---|
| `site/index.html`, khoảng dòng 2935–2971 | Bản nháp: `releaseMatchRotation`, xử lý bấm `#bRotateM`, `rotateLabel`; thêm `rotateTurn`, `rotateAt`, `isPortrait`, `rotateWait` |
| `scripts/kiem-xoay-tran.mjs` (mới) | Bài thử Chromium với bốn kiểu trả lời của `lock()`: `thuong`, `im`, `toan-im`, `khong`. Chưa chạy xong lượt nào |
| `scripts/thu-xoay.mjs` (mới) | Bài thử máy ảo Android: bấm 8 lần, ghi lại từng lời gọi. Phần APK đã chạy, phần Chrome chưa |
| `.github/workflows/thu-app.yml` | Thêm bước thử nút xoay và ô `chi_xoay` để chỉ chạy bước này |

Ý của bản nháp: bỏ `rotationBusy`. Mỗi lần bấm là một lượt mới thay lượt cũ, chỉ bỏ qua bấm đúp trong 500 ms, và chờ trình duyệt có hạn (1,5 đến 2 giây).

## 5. Việc còn lại, theo thứ tự

1. Sửa lỗi cú pháp: đổi tên `isPortrait` ở dòng 2938 và ba chỗ dùng nó (2950, 2961, 2970). Giữ nguyên hàm cùng tên ở dòng 3122, camera đang dùng.
2. Sửa ghi chú sai trong bản nháp: dòng nói khóa hướng trong ứng dụng Android "không cần toàn màn hình". Phép thử cho thấy `lock()` không dùng được trong APK. Câu "có máy xoay xong mà lock() không trả lời" cũng mới là phỏng đoán.
3. Chạy `scripts/kiem-xoay-tran.mjs` cho đạt cả bốn kiểu.
4. Đo Chrome trên máy ảo bằng mã cũ (commit `75656d12ef`) để xác nhận hoặc bác bỏ phỏng đoán ở mục 3, rồi đo lại bằng mã mới. Nên hỏi Trung dùng máy và cách mở nào.
5. Hỏi Trung có làm nút xoay cho APK không. Nếu có thì thêm phần Android; nếu chưa thì ít nhất sửa câu báo sai.
6. Ghép main mới nhất, chạy lại bộ kiểm, mở PR, đặt `#appVer` bằng số PR, chờ Trung nói "gộp".

## 6. Cách chạy và thử

```bash
node --test src/game.test.cjs
CHROME=<đường dẫn Chrome> PLAYWRIGHT=<thư mục gói playwright> node scripts/kiem-xoay-tran.mjs          # cả bốn kiểu
CHROME=… PLAYWRIGHT=… node scripts/kiem-xoay-tran.mjs im                                              # một kiểu
```

Máy ảo Android: GitHub Actions, workflow "Thử ứng dụng", chọn nhánh này và bật `chi_xoay`. Lưu ý:

- API 30 có WebView và Chrome 83, quá cũ nên game không chạy. Bài thử còn báo hỏng oan vì đếm lỗi cú pháp của trình duyệt cũ là lỗi trang; cần bỏ qua trường hợp này.
- API 34 chạy chậm, riêng phần APK mất hơn 10 phút. Nên tách APK và Chrome thành hai việc song song.
- Bài thử thoát trận "đạt" trong APK không có giá trị, vì màn chưa từng xoay ngang.

## 7. Đã thử và chưa thử

- Đã thử, mã cũ: `src/game.test.cjs` đạt 12/12; Chromium với `lock()` giả; APK máy ảo API 34 ([lượt chạy 51473669242](https://github.com/ThuKiem/pik-game/actions/runs/51473669242), Claude hủy khi dừng việc nên chưa tới phần Chrome).
- Chưa thử: toàn bộ mã mới (lượt thử đầu dừng vì lỗi cú pháp ở mục 5.1, bộ kiểm chưa chạy lại), Chrome trên Android, PWA đã cài, iPhone, điện thoại thật, máy tính bảng.
