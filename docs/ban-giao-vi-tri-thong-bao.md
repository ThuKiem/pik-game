# Bàn giao: vị trí thông báo trong trận

Viết ngày 24/12/2026 khi Trung cho dừng việc để Codex làm tiếp. Phần sửa vị trí đã xong ở mức mã và đã đo bằng máy. Chưa mở PR, chưa đủ ảnh, chưa thử điện thoại thật.

| | |
|---|---|
| Nhánh | `claude/sua-vi-tri-thong-bao-b2aomw`, xuất phát từ main v.245 (`9b62987`) |
| Commit mã mới nhất | `bd4fcfe` (commit sau đó chỉ thêm tệp này) |
| PR | Chưa có |
| appVer | Chưa đổi. Mở PR xong thì đặt `PIK! v.N` trong `#appVer` bằng số PR |

## Yêu cầu của Trung (nguyên văn, 24/12)

1. "Check vị trí hiển thị thông báo  (Máy ghi điểm,...) đang bị lệch ra góc"
2. "check luôn các thông báo tương tự nếu bị lệch thì chỉnh lại hết"
3. "Dừng cả 3 tác vụ, viết bàn giao cho codex làm tiếp trên github"

Ảnh Trung gửi: trận đôi ở Singapore, điện thoại màn ngang, "MÁY GHI ĐIỂM / 0 – 1 / Quá 10 giây chưa giao" nằm sát mép trái, đè lên khán giả.

**Quy tắc của Trung:** chỉ gộp PR khi Trung nhắn "gộp" hoặc "Duyệt" cho đúng PR đó. Không đụng bản đang phát hành, không ghi vào Supabase thật. Mỗi đợt thử hay mô phỏng tối đa 30 phút.

## Nguyên nhân

**Đã chứng minh** (đọc mã, lịch sử git và đo trên trình duyệt):

- Màn ngang: vị trí trái là cố ý, không phải lỗi phát sinh. Commit `3bf6a5b` (v.209, mục G13 của FIX-197) dời `#ptc` sang khán đài trái để không che người và bóng. Đo ở 844x390, chữ lệch 325 đến 348 px so với giữa sân.
- Màn dọc: `#ptc` lệch trái 46 px, `#notes` lệch 43 đến 89 px, vì hai khối chỉ chừa chỗ cho cột nút bên phải.
- Dòng thử thách ngày (`#dailyTag`) lệch trái ở mọi cỡ, vì `#notes` dùng `align-items:stretch` nên khung bị kéo hết bề ngang, chữ nằm bên trái.

**Phỏng đoán:** sân trong ảnh của Trung nhỏ hơn sân ở mức zoom mặc định khi tôi đo. Có thể Trung đã chụm để thu nhỏ. Chưa kiểm.

## Cách sửa

Mọi thông báo dùng chung một dải `#notes`, giữa sân, ngay dưới bảng điểm và thanh Hứng khởi. Hai biến CSS trên `body` quyết định chỗ: `--bao` (mép trên) và `--bao-rong` (bề ngang, chừa hai cột nút ở cả hai bên). `#ptc` thành dòng đầu của dải nên không đè lên lời nhắc bên dưới. Màn ngang gộp nhãn và số điểm vào một dòng để thấp hơn.

## Từng thông báo

Đã đo ở 11 cỡ màn, trận đơn và trận đôi, trừ khi ghi khác. "Lệch" là lệch so với giữa màn.

| Thông báo | Phần tử | Trước | Hiện nay |
|---|---|---|---|
| Máy ghi điểm, Điểm!, Đổi giao, Người giao thứ hai, Điểm quyết định, Thắng trận, Máy thắng trận, tên đối thủ ghi điểm, lý do đánh hỏng | `#ptc` | Lệch trái mọi cỡ | Đã sửa, lệch tối đa 2 px |
| Thông báo ngắn (Đồng đội giao bóng, góc camera, Zoom…) | `#toast` | Lệch trái ở màn dọc | Đã sửa |
| Lời nhắc luật, cách giao bóng | `#hint` | Lệch trái ở màn dọc | Đã sửa |
| Đếm giây giao bóng và thanh canh giao | `#srvc`, `#sbar` | Lệch trái ở màn dọc | Đã sửa |
| Thử thách ngày | `#dailyTag` | Lệch trái mọi cỡ | Đã sửa |
| Lời nhắc giao ở đáy màn ngang | `#serveHelp` | Lệch 72 px ở 568x320 | Đã sửa: màn cao từ 340 px trở xuống thì hiện trong `#notes` |
| Mất kết nối khi đấu online | `#svxNote` | Giữa, nhưng che bảng điểm ở 768x1024 và PC | Đã sửa: dời xuống dưới bảng điểm. Chỉ gọi hàm để hiện, chưa thử online thật |
| Nhãn vòng đấu World Tour | `#tourTag` | Không lệch, nhưng che phần phải thanh Hứng khởi | Chưa sửa, chưa báo Trung |
| "Thả!" khi học | `#relc` | Không lệch | Giữ nguyên |
| Vẫy tay online | `#mpWaveFx` | Không lệch, có thể che người bên kia | Giữ nguyên |
| Chữ nổi theo cú đánh | `.pop` | Bám theo người đánh, không tính lệch | Giữ nguyên, `popFit` nay tránh cả `#ptc` |
| Thẻ lời dặn Học chơi | `#tcard` | Theo CSS, màn dọc lệch trái vì chừa cột nút | Chưa đo, chưa sửa |
| Thanh bài tập Học viện | `#dh` | Theo CSS, lệch ở một số cỡ màn ngang để chừa nút | Chưa đo, chưa sửa |
| Lời dặn trong Học chơi | `#hint` khi `body.hocchoi` | Dùng chung `#notes` | Bộ QA không báo lỗi mới, chưa đo độ lệch riêng |
| "Chạm lần nữa để thoát", độ trễ mạng | `#bBackM::after`, `#mpNetT` | Gắn với nút và góc màn | Chỉ đọc mã, giữ nguyên |

## Tệp và hàm đã sửa

- `site/sport-tran-dau.css`: biến `--bao`, `--bao-rong`; `#notes.notes`; các khối màn ngang, màn thấp; luật `body:has(#tourTag…)`; khối "Báo điểm (#ptc)" ở cuối tệp, thay khối G13 cũ.
- `site/index.html`: `#ptc` chuyển vào trong `#notes`; `ptCall()` bỏ lớp `on` khi hết hiệu ứng; `popFit()`; luật `#serveHelp` cho màn ngang thấp.
- `site/tai-nguyen.json`: sinh lại bằng `node scripts/tai-nguyen.mjs`. Chạy lại mỗi khi sửa tệp trong `site/`.
- `scripts/qa/chup.mjs`: trạng thái mới `tran-baodiem`, báo `LECH-GIUA` khi `#ptc` lệch quá 4 px và `DE-BANG-DIEM` khi đè bảng điểm.
- `src/qa-giao-dien.test.mjs`, `.github/workflows/kiem-giao-dien.yml`: số trạng thái trận từ 5 thành 6 (ở workflow chỉ là chú thích).
- `scripts/qa/do-thong-bao.mjs`: script đo tạm, có đường dẫn cứng ở dòng 3 (playwright) và dòng 9 (Chrome).

## Đã thử

- `node --test src/*.test.*`: 323 trên 324 đạt. Bài trượt là bài đếm số trạng thái trận. Đã sửa bài đó và chạy lại riêng `qa-giao-dien` cùng `tai-san`: đạt. Chưa chạy lại cả bộ.
- `chup.mjs` cho `tran-baodiem`, `tran-giao`, `tran-giuapha`, `tran-hocchoi` ở 7 cỡ: không có lỗi mới. Trên bản cũ, `tran-baodiem` báo lệch ở cả 7 cỡ.
- Tạo một điểm bằng `point()` rồi đổi cỡ màn ngang, dọc, ngang ngay lúc đang báo: vẫn ở giữa, hết hiệu ứng thì ẩn. Đây là đổi cỡ khung trình duyệt, chưa bấm nút xoay.
- Giả lập tai thỏ 47 px hai bên ở 844x390 và 667x375: vẫn ở giữa.

## Chưa thử

- Điện thoại thật, Safari, trận online thật, trận World Tour thật (chỉ bật nhãn vòng đấu).
- Các màn khác của bộ QA và CI trên GitHub.
- Góc camera khác "Sau lưng", góc nhìn ngang gần (`prefs.gan`), mức zoom khác mặc định, sân khác Singapore.

## Điểm cần cân nhắc

Màn ngang điện thoại chỉ có khoảng 30 px giữa thanh Hứng khởi và đầu người bên kia. Dòng lý do có thể chạm vài px vào tóc người đứng cuối sân trong khoảng 1,6 giây sau khi bóng chết. Khi có nhãn World Tour thì chạm nhiều hơn. Không che bóng đang đánh, vì `#ptc` chỉ hiện sau khi hết pha.

## Việc còn lại, theo thứ tự

1. Lấy main mới nhất vào nhánh, sinh lại `site/tai-nguyen.json`.
2. Chạy lại `node --test src/*.test.*` và cả bộ `node scripts/qa/chup.mjs`.
3. Quyết định cho `#tcard`, `#dh` ở màn dọc và màn ngang hẹp: đo, rồi sửa nếu lệch. Đây là phần còn thiếu của yêu cầu 2.
4. Chụp ảnh trước và sau ở màn ngang, màn dọc, PC. Bản trước là main v.245.
5. Cập nhật dòng G13 trong `docs/qa/theo-doi-fix-pik.md`: Trung cho dời báo điểm về giữa sân.
6. Mở PR, đặt appVer theo số PR, sinh lại `tai-nguyen.json`, chờ CI.
7. Gửi Trung ảnh và phần chưa thử, trong đó có việc nhãn World Tour che thanh Hứng khởi. Chờ Trung nhắn "gộp".

## Cách chạy

```
npm i --no-save playwright && npx playwright install chromium
node scripts/qa/chup.mjs --man=tran-baodiem --anh
```

Ảnh nằm trong `qa-ra/`. Có sẵn Chrome thì đặt `QA_CHROME` và `QA_PLAYWRIGHT`. Đo một bản khác bằng `QA_SITE=<thư mục site>`.

Đo mọi loại thông báo, sau khi sửa hai đường dẫn cứng (thư mục site phải là đường dẫn đầy đủ, `ANH=1` để lưu ảnh):

```
ANH=1 node scripts/qa/do-thong-bao.mjs "$PWD/site" qa-ra/tb 844x390,390x844 all don,doi
```

## Hai nhánh song song

- `claude/xoa-vach-bien-quang-cao-6j4qxt` (PR 246): cũng sửa `site/index.html` và `site/tai-nguyen.json`. Nhánh gộp sau phải lấy main về, giữ số appVer của mình và sinh lại `tai-nguyen.json`.
- `claude/sua-nut-xoay-tran-dau-cqqkxr`: lúc viết chỉ sửa `.github/workflows/thu-app.yml` và thêm `scripts/thu-xoay.mjs`, chưa trùng tệp. Nếu nhánh đó sửa thêm nút xoay thì có thể chạm `site/index.html` và `site/sport-tran-dau.css`.
