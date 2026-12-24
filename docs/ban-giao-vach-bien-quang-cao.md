# Bàn giao: xóa vạch biển quảng cáo ngang màn hình

Viết ngày 24/12/2026 cho Codex. Trung cho dừng việc này giữa chừng: "Dừng cả 3 tác vụ, viết bàn giao cho codex làm tiếp trên github".

## Tình trạng

- Phần sửa mã đã xong, nằm ở **PR #246, đang mở, chưa gộp**.
- Nhánh: `claude/xoa-vach-bien-quang-cao-6j4qxt`, tách từ `main` ở `9b62987` (v.245). Commit mã mới nhất: `d359107` (v.246). Các commit sau đó chỉ thêm và sửa tệp này.
- Còn lại: soát nốt ảnh, chờ CI, thử máy thật, rồi chờ Trung quyết định.
- **Chỉ gộp PR khi Trung nói "gộp" hoặc "Duyệt" cho đúng PR đó.**

## Yêu cầu của Trung

Nguyên văn, kèm hai ảnh chụp màn hình: "Kiểm tra tất cả các sân, xó bỏ đường viền còn thấy của biển quảng cáo vạch nagng màn hình phía sau".

Hai ảnh đều là màn ngang, 1884×870, góc Sau lưng, sân đang thu nhỏ:

- **Đà Nẵng, đánh đơn:** sát đáy (khoảng y = 793) có dải cam xen kem chạy hết bề ngang, sau lưng người chơi gần. Bên dưới dải, hai góc có mảnh biển PIK! lộn ngược.
- **Singapore, đánh đôi:** cùng chỗ, dải xanh lá xen kem mảnh hơn, hai góc cũng có biển lộn ngược.

## Nguyên nhân

**Đã chứng minh** (đo từng hàng điểm của tranh và dựng lại đúng cảnh trong trận):

- Vạch nằm sẵn trong tranh `site/san/<sân>-back-ngang.webp`. Đó là nóc hàng biển gần camera, chỉ ló ra ở khoảng 9 đến 24 hàng điểm cuối trong 1312 hàng.
- Mảnh biển lộn ngược là do `site/san-tranh.mjs` lặp gương tranh khi khung nhìn vượt mép dưới (`MirroredRepeatWrapping`).
- Ở 942×435 và 1366×768, thu nhỏ 70% thì thấy vạch. Đà Nẵng ở 942×435 mức 100% thì không thấy.
- Tranh New York không có vạch. Đáy tranh đã bị lặp gương sẵn khoảng 20 hàng nên hai góc sân gãy ngược.

**Phỏng đoán:** năm tranh góc Sát người có hàng điểm đen ở mép đáy (12 hàng ở `cong-vien`, `ha-noi`, `singapore`, `tokyo` bản `close-doc`; 1 hàng ở `tp-hcm-close-ngang`). Có thể hiện thành vạch đen khi khung nới rộng, nhưng tôi chưa thấy trong trận. Hà Nội 390×844 mức 70% trước khi sửa không thấy. Vẫn bỏ luôn để phòng.

## Cách sửa

Không sửa tệp tranh, không đổi camera. Trong `site/san-tranh.mjs`:

- `BO_DAY` ghi phần đáy bỏ đi của từng tranh, theo tỷ lệ chiều cao.
- Từ đó trở xuống, shader lấy lại dải mặt sân ngay phía trên, co giãn theo điểm tụ phối cảnh, nên chân biển hai bên vẫn chạy thẳng.
- `DAI_NOI` = 0,085 là bề cao dải dùng để nối. Đã thử 0,11: sân Đà Nẵng lộ mép nền đỏ của sân ở đáy màn hình, nên phải giảm.

Tệp đã đụng: `site/san-tranh.mjs`, `site/index.html` (chỉ dòng `appVer`), `site/tai-nguyen.json` (sinh bằng `node scripts/tai-nguyen.mjs`), `src/san-tranh.test.mjs` (thêm một ca), `docs/san-tranh.md` (thêm một đoạn), tệp này.

## Từng sân

"Đã xem" là đã mở ảnh chụp trong trận sau khi sửa, ở mức thu nhỏ 70%. Cột màn ngang gồm 942×435, 1366×768 và 1024×768, góc Sau lưng.

| Sân (khóa) | Trước khi sửa, Sau lưng màn ngang | Sửa | Sau lưng màn ngang | Góc và cỡ khác đã xem |
|---|---|---|---|---|
| Hà Nội (`hanoi`) | Có vạch | Rồi | Đã xem, sạch | Sau lưng dọc; Sát người ngang, dọc; Toàn sân ngang; Ngang sân |
| Singapore (`singapore`) | Có vạch | Rồi | Đã xem, sạch | Như Hà Nội |
| Tokyo (`tokyo`) | Có vạch | Rồi | Đã xem, sạch | Như Hà Nội |
| Paris (`paris`) | Có vạch | Rồi | Đã xem, sạch | Sau lưng dọc |
| Đà Nẵng (`danang`) | Có vạch | Rồi | Đã xem, sạch | Chưa |
| TP.HCM (`hcm`) | Có vạch | Rồi | Đã xem, sạch | Sát người ngang |
| New York (`newyork`) | Không vạch, hai góc lộn ngược | Rồi | Đã xem, sạch | Chưa |
| Công viên (`park`) | Không có, theo tranh gốc | Chỉ hàng đen ở `close-doc` | Chưa xem trong trận | Chưa |
| Nhà thi đấu (`hall`) | Không có, theo tranh gốc | Không cần | Chưa xem trong trận | Chưa |
| Phố đèn lồng (`lantern`) | Không có; có hàng rào vẽ chủ ý | Không cần | Chưa xem trong trận | Chưa |
| Cipu (`ciputra`) | Không có; có hàng rào vẽ chủ ý | Không cần | Chưa xem trong trận | Chưa |

Màn dọc, góc Toàn sân và Ngang sân của các sân World Tour thấy **cả tấm biển** gần camera, không phải cái viền. Tôi hiểu đó là chủ ý theo mục "quây kín bốn phía" trong `docs/san-tranh.md` nên giữ nguyên. Trung chưa xác nhận điều này.

## Việc còn lại, theo thứ tự

1. Xem CI của PR #246. Lúc viết:
   - `game`, `loi-chung`, `windows`, `vi-sao`, `kiem` đạt ở `d359107`. `may-chu` còn chạy.
   - `giao-dien` **đỏ** ở commit đầu `74b5b45`: `sanh 320x640 CHU-CAT #hAccHint "Đăng nhập" (ngang 7)`, tức chữ "Đăng nhập" ở sảnh bị cắt 7 điểm trên màn 320×640. Lượt của `d359107` chưa xong. PR này không đụng tới sảnh và các nhánh gộp gần nhất đều đạt mục này, nên tôi đoán không phải do PR, nhưng chưa tìm nguyên nhân. Nếu `d359107` cũng đỏ thì phải tìm gốc lỗi, đừng thêm ngoại lệ cho qua.
   - `kiem` đỏ ở `74b5b45` vì `appVer` chưa bằng số PR; đã sửa ở `d359107`.
2. Chụp và xem các ô "Chưa" ở bảng trên.
3. Xem đánh đôi. Khung hình dùng chung `fitCourt` nhưng tính cả bốn người nên có thể nới rộng hơn. Đánh đôi cần đăng nhập và máy chủ nên tôi chưa chụp được.
4. Thử điện thoại thật, gồm Safari trên iPhone.
5. Gửi Trung ảnh trước và sau, chờ "gộp" hoặc "Duyệt".

Nếu `main` có PR khác vào trước: ghép `main` vào nhánh, giữ `appVer` là v.246, chạy lại `node scripts/tai-nguyen.mjs`.

## Cách chạy và chụp

```
npx @puppeteer/browsers install chrome-headless-shell@148.0.7778.97 --path /tmp/chrome
export CHROME=<đường dẫn chrome-headless-shell vừa tải> PLAYWRIGHT=<thư mục gói playwright>

# một sân: <thư mục ra> <khóa sân> <góc,...> <cỡ,...> <mức thu phóng>
node scripts/chup-san.mjs /tmp/anh danang back 942x435,1366x768,1024x768 0.7
node scripts/chup-san.mjs /tmp/anh danang back,close,top 390x844 0.7
node scripts/chup-san.mjs /tmp/anh danang close,top,side 942x435 0.7

# mọi sân
for s in hanoi singapore tokyo paris danang hcm newyork park hall lantern ciputra; do
  node scripts/chup-san.mjs /tmp/anh $s back 942x435 0.7
done
```

- Phải để mức `0.7`; ở mức 1 thường không thấy lỗi.
- Chụp ảnh "trước" thì chạy cùng lệnh trên một worktree của `9b62987`.
- Trên máy 4 nhân không có card đồ họa, chạy tối đa 3 đến 4 trang cùng lúc. Nhiều hơn thì lệnh chụp quá 30 giây và báo lỗi.
- Ảnh tôi đã chụp chỉ nằm trên máy tạm, không có trong kho.

## Kiểm thử

Đã chạy, đạt hết:

- 289 ca: các tệp trong `.github/workflows/kiem-game.yml` cộng `src/san-tranh.test.mjs` (chạy ở v.245, trước khi đổi số phiên bản).
- `src/sw.test.mjs` và `src/san-tranh.test.mjs` chạy lại sau khi đổi sang v.246.

`src/san-tranh.test.mjs` chưa nằm trong danh sách CI, phải tự chạy: `node --test src/san-tranh.test.mjs`.

Chưa chạy: `scripts/kiem-sanh-sport.mjs`, `scripts/kiem-world-tour-tran.mjs`, đo tốc độ khung hình, điện thoại thật, Safari, đánh đôi.

## Nhánh song song có thể đụng

- `claude/sua-nut-xoay-tran-dau…` (nút xoay màn hình trong trận). Lúc viết, tên này chưa có trên GitHub, chỉ thấy `claude/nut-xoay-man`.
- `claude/sua-vi-tri-thong-bao…` (vị trí thông báo). Lúc viết chưa có trên GitHub.

Hậu tố tên nhánh có thể khác. Chỗ dễ đụng: dòng `appVer` trong `site/index.html` và tệp sinh `site/tai-nguyen.json`. Phần nút xoay để nhánh kia làm.
