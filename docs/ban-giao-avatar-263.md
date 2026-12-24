# PIK! · Bàn giao Hình đại diện (PR #263)

Nhánh **codex/pik-avatar-v1**, [PR #263](https://github.com/ThuKiem/pik-game/pull/263), appVer 263. Claude tiếp quản từ Codex ngày 24/12/2026, mốc nhận 215b6de. **Trung duyệt phong cách ngày 24/12/2026; PR #263 đã gộp và lên bản web cùng ngày.**

![Mẫu đại diện](avatar-263/mau.webp)

![Giao diện 360 px](avatar-263/giao-dien-360.webp)

## Trạng thái

- Bộ hiện tại: 12 mặt, 24 kiểu tóc, 12 đôi mắt, 12 miệng, 19 phụ kiện, 5 màu da, 8 màu tóc, 8 màu áo, 8 nền. Gói 853 KB.
- Đợt một (h1–h12, a1–a9) là bộ mẫu Trung duyệt phong cách. Đợt hai vẽ thêm sau khi duyệt: tóc h13–h24, phụ kiện a10–a19 (nón ngược, băng đô nơ, tai nghe, nón lá, nón vành rộng, nón tai bèo, nón nửa đầu, mũ len, nón trắng đỏ, hoa sen).
- Mã hình đã lưu từ đợt một vẫn đọc được, ID cũ giữ nguyên.
- Phần nối game của Codex (lưu khách, đồng bộ tài khoản, phòng hai máy, màn kết quả) đã đọc lại, giữ nguyên.

## Cách làm mảnh

Mọi mảnh dùng chung một khuôn đầu nên tóc, mắt, miệng nào cũng khớp với mặt nào.

1. `mau/avatar/goc.webp`: 12 chân dung vẽ bằng Gemini (tài khoản Pro của Trung, 2K), dùng `site/cards/` làm tham chiếu phong cách.
2. `mau/avatar/troc.webp`: cùng bảng đó, nhờ Gemini chỉ bỏ tóc. Hai bảng trùng khít nên trừ nhau ra được lớp tóc, bóng tóc trên trán và phần da bị che.
3. `mau/avatar/phu-kien.webp`: cùng bảng, thêm phụ kiện. Lấy từ đây kính thể thao xanh và hai nón. Bốn kính và hai băng trán còn lại vẽ bằng mã trong `goi.py`.
4. `mau/avatar/toc-2.webp` và `phu-kien-2.webp`: vẽ thẳng lên bản đầu trọc, nên thêm mảnh mới chỉ cần một bảng. Tách bằng `toc2.py` và `phukien2.py`.
5. `sh scripts/avatar/dung.sh` dựng lại tất cả (Python 3, numpy, scipy, opencv-python, pillow).

Năm bảng nguồn là ảnh chụp từ trình duyệt ở gần cỡ 2K, không phải tệp tải gốc. Bảng gốc có dấu sao của Gemini trên áo mẫu 12; `xuat.py` lấy nửa áo trái lật sang nên mảnh áo không còn dấu này.

## Mã và dữ liệu

- `art/avatar/`: `f` mặt trống, `t` áo theo mặt, `h` tóc trước, `r` tóc sau, `o` bóng tóc, `e` mắt, `m` miệng, `a` phụ kiện, `g` phần phụ kiện nằm sau đầu (mặt dưới vành nón, lưỡi nón ngược), `khop.json` vị trí mắt, miệng, đường bao tóc, đường che tóc dưới nón và bóng nón trên trán. `h`, `r`, `o` phải đủ bộ cùng số; `f` và `t` cũng vậy.
- `site/avatar-art.js` sinh bằng `node scripts/avatar.mjs`, giữ dưới 1 MB. Tóc và áo là ảnh xám, tô bằng thang năm màu lúc chạy.
- `site/avatar.js`: mã dạng `v1-f03-s2-h03-c1-e03-m03-a00-t1-b1`. ID không được đổi nghĩa khi đã phát hành. Mã thử của Codex (một chữ số ở mặt, mắt) không đọc được nữa và hiện ảnh nhân vật; dạng đó chưa từng phát hành.
- Dữ liệu trong `pik3d`: `avatar`, `avatarAt`, `avatarSeen`. Trường `avatar` trong phòng, `ha` và `ga` trong cấu hình trận đều tùy chọn, bản game cũ bỏ qua. Giải nhóm và chế độ máy chủ giữ ảnh nhân vật.
- Không gọi AI khi chơi, không thêm máy chủ, bảng dữ liệu hay kho ảnh. Không đụng gameplay, ví Sao, giải nhóm, xếp hạng.

## Hình của người chơi ở các màn (25/12/2026)

- Hàm chung `meAv()` trong `site/index.html`: đã đăng nhập và có hình đại diện thì trả hình đó, đổi nhân vật không đổi theo; khách và tài khoản chưa tạo hình trả ảnh nhân vật.
- Dùng ở sảnh, Thiết lập trận (VS), bảng tỉ số trong trận, màn kết quả mọi chế độ, bảng đấu Giải đấu, giải nhóm, phòng hai máy, đấu đôi online. Màn mới cần hình người chơi thì gọi `meAv()`, không gọi `AV(pick.me)`.
- Khách giữ như trước: hình khách tự tạo chỉ hiện ở Tài khoản, phòng hai máy và màn kết quả.
- Phòng hai máy: bảng tỉ số hiện cả hình bạn kia gửi sang. Giải nhóm và đấu xếp hạng: người khác vẫn thấy nhân vật của mình, vì máy chủ chưa chứa mã hình.
- Nhân vật 3D trên sân, tranh lớn ở sảnh, Tủ đồ, Cửa hàng và ô chọn nhân vật (cả World Tour) vẫn là nhân vật.

## Kiểm tra

```sh
node --test src/avatar.test.mjs src/tai-khoan.test.mjs src/game.test.cjs src/sw.test.mjs src/tai-san.test.mjs
CHROME=<Chrome> PLAYWRIGHT=<gói playwright> node scripts/kiem-avatar.mjs [thư mục ảnh]
```

`kiem-avatar.mjs` mở trang thật ở 360×740, 320×568, 412×915 và 740×360: bố cục, vùng chạm, khóa, ngẫu nhiên, hoàn tác, giữ chỗ cuộn, lưu khách, tải lại, thời gian khi CPU chậm 6 lần. Đã xem bằng mắt 288 cặp mặt × tóc và 228 cặp phụ kiện × tóc.

## Chưa kiểm được

- Đồng bộ trên Supabase thật (chỉ thử với máy chủ giả).
- Một trận WebRTC trọn vẹn giữa hai điện thoại thật.
- PWA đã cài khi ngắt mạng và APK trên máy cấu hình thấp.

## Còn chờ Trung

1. Còn khoảng 147 KB trước mức 1 MB nếu muốn thêm mảnh.
2. Quyền tài sản: `docs/tai-san.json` ghi nhóm "Mảnh hình đại diện" là *thieu* cho tới khi có xác nhận như các tranh Gemini khác.

Quay lui: hoàn tác PR và danh sách tài nguyên cùng phiên bản, giữ trường avatar trong hồ sơ.
