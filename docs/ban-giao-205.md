# PIK! #205 · Tủ đồ và Cửa hàng

## 24/12/2026 · Codex tiếp quản tại codex/205-phu-kien

Tiếp tục từ main 1c0a7a6 đã có #238. Các chỉ dẫn chuyển nhánh bên dưới là lịch sử. Không đẩy vào hai nhánh bàn giao cũ.

- Bộ thử PIK69=1 có sẵn sáu phụ kiện. Cửa hàng tách Băng tay (1), Quấn cán (2), Túi (3), hiện Thử đồ và hỗ trợ tìm phu kien, balo. Danh mục thật giữ 30 mã, 26 hiện. Chưa mở bán.
- Các mã thử trong 39 mã bổ sung dùng nhãn Thử đồ, ẩn gói thuê/mua và bị loại khỏi bộ lọc Đủ Sao. Giữ nguyên giá và quyền. Đã chạy 38 kiểm thử game, shop, wardrobe.
- Chạy node scripts/tu-do/kiem-phu-kien.mjs với PIK69=0 rồi 1 (PLAYWRIGHT và CHROME theo gia-lap.mjs). Đã qua 7 cỡ Chrome mỗi chế độ. kiem-69.mjs qua 20 lượt chuyển màn, chặn mua 39 mã, kiểm tra trang bị trong trận. Chưa thử máy thật.
- Đợt 2 trên cùng nhánh: Gạch bông và Mây trắng trải theo cung gót, sáu mặt vợt cũ lấy tranh mon-1.webp như sáu mẫu mới. Giữ hình dự phòng khi ảnh lỗi. Chỉ đổi hình trong trận, không chỉnh điểm cầm.
- Đã chụp hai góc giày và mặt/cán vợt Lá dừa trên 8 nhân vật, sáu mẫu vợt cũ trên Moon. Chưa duyệt mọi tư thế, thiết bị thật, PWA và APK. Hoàn tác từng commit trên nhánh thử nếu cần quay lui.
- Mô phỏng 8/8 đạt, 60.000 khung hình mỗi nhân vật. Dùng bản chạy tuần tự của kiem-khong-doi-tran.mjs, PIK69=0, O=giay,vot, moon,truu, thay giay-de-neon bằng giay-gach-bong trong bộ thứ nhất. Bộ thứ hai giữ Mây trắng.
- Chế độ #test không đồng bộ tài khoản nên bộ giả lập bỏ chờ pik_luu_cua riêng ở chế độ này.

## Lịch sử bàn giao


Cập nhật 23/12/2026, tối. Trung yêu cầu chuyển toàn bộ việc này sang Claude để làm tiếp. Trả lời Trung bằng tiếng Việt.

- **Nhánh làm tiếp:** `claude/giao-dien-tu-do-cua-hang-j2yoyp`. Nhánh này có đủ mã của `codex/205-ch4` tại 40731b6. Không đẩy lên `codex/205-ch4` nữa. Trước khi sửa, chạy `git fetch origin && git log HEAD..origin/codex/205-ch4` để xem Codex có đẩy thêm gì không.
- **Đọc theo thứ tự:** AGENTS.md, tài liệu này, [nghiệm thu](nghiem-thu-205.md), [Cửa hàng](cua-hang.md). Mục "Riêng #205" trong AGENTS.md vẫn áp dụng, đổi tên nhánh thử thành nhánh trên.

```sh
git -c core.autocrlf=false clone --branch claude/giao-dien-tu-do-cua-hang-j2yoyp https://github.com/ThuKiem/pik-game.git pik-205
```

## Nhân vật vào giữa, ô đồ đồng nhất (24/12) · PR #238, chưa gộp

- **Nhân vật giữa khung** ở Tủ đồ và Cửa hàng: tranh gốc có vợt chìa trái nên thân lệch phải. `truc` trong `portrait-205.mjs` ghi trục thân của tám nhân vật, khung vẽ nới bên phải để trục nằm đúng giữa. Đổi tranh toàn thân thì đo lại (trung bình đầu, eo, hai chân). `paintPaddle` nhận thêm bề ngang tranh vì khung vẽ rộng hơn tranh.
- **Ô đồ hai bên** cùng kiểu ở Ngoại hình, Vật phẩm, Lối chơi: ô trống nền đặc, viền dày bằng ô có đồ, chữ cùng hàng. Vợt luôn ở ô thứ hai, Giày ở ô thứ ba bên trái (Vật phẩm và Lối chơi đổi chỗ Bóng với Giày).

## Giày, nút chuyển màn, nút Sao (24/12) · đã gộp ở PR #235 và #237, bản chính v.237

Trung yêu cầu, cùng nhánh `claude/giao-dien-tu-do-cua-hang-j2yoyp`, dựng từ bản chính v.234.

- **Giày trên nhân vật khớp ảnh món:** trước đây cả đôi bị nhuộm một màu. Nay `scripts/tach-phan-giay.py` (numpy, pillow) tách giày của tám tranh toàn thân thành thân, cổ, lưỡi, dây, đế giữa, đế ngoài, gót, vòm, ghi `site/full/<nhân vật>-g.png` (R là phần, G là độ sáng, B là chân). `site/portrait-shoe.mjs` có bảng màu và họa tiết cho tám đôi (bốn đôi đang bán, bốn đôi ẩn), `paintShoe` tô, `mauGiay` là một màu dự phòng khi thiếu tệp phần. Đổi tranh toàn thân của nhân vật nào thì chạy lại script và chép bảng `O` nó in ra. Giày Vật phẩm và màu cũ đã phối vẫn vẽ như trước. Giày trong trận (`cosmetics-3d.mjs`) vốn nhiều màu, không đổi.
- **Nút theo sảnh:** `site/nut-sanh.css` giữ một bộ biến màu, `sport-b.css` ngoài sảnh đọc cùng biến. Dùng `class="nut-sanh tudo | shop | sao"`. Nút Cửa hàng ở Tủ đồ và Tủ đồ ở Cửa hàng dùng kiểu này: màn ngang có chữ, màn dọc chỉ biểu tượng.
- **Nút Sao:** cùng khung xiên, viền xanh dương sáng `#3f9dff`, nổi ngang hai nút kia (Trung chọn ở PR #238, sau khi thử `#1f63c8` ở #235 và `#1b4170` ở #237), ở năm chỗ: sảnh `#hStar`, Tủ đồ `#lkWal`, Cửa hàng `#bal`, Phần thưởng `#bal`, hồ sơ Xếp hạng `.xhBalance`. Màn mới hiện số Sao thì dùng lại `nut-sanh sao` và `data-sao`.
- **Tiêu đề** Tủ đồ và Cửa hàng: đã thử căn giữa, Trung chọn lại căn trái như cũ.
- **Chữ ô lọc:** "Chọn loại" ở Tủ đồ và Cửa hàng, "Trạng thái" ở Tủ đồ. Chọn lại dòng này là bỏ lọc. Ô trạng thái ở Cửa hàng vẫn ghi "Tất cả".
- **Xem thử:** `scripts/tu-do/xem-dam-may/` thêm màn sanh, thuong, xh, `&sao=123456`, `mon_<id>` và trang `giay.html` so ảnh món với giày trên nhân vật.
- **Thẻ hồ sơ ở Xếp hạng (thử)** chữ trắng trên nền kem: đã sửa ở PR #251, nền thẻ chuyển sang nền đêm.
- **Đã kiểm:** bài mã, bài ví Sao phía máy khách; nhìn bằng mắt 320×568, 360×640, 390×844, 740×360, 780×390, số Sao sáu chữ số ở máy hẹp. **Chưa kiểm:** ba bài trình duyệt trong `scripts/tu-do`, điện thoại thật.

## Tủ đồ một phương án (23/12, đêm) · đã gộp ở PR #233, bản chính v.233

Trung nhờ rà soát Tủ đồ và gộp về một phương án giao diện. Nhánh `claude/giao-dien-tu-do-cua-hang-j2yoyp`, dựng từ bản chính v.232 (68c83b5). Ngày 24/12 đã ghép thêm bản chính 6a41add (PR #225, đầu Lan).

Trước đó Tủ đồ có hai kiểu: Ngoại hình kiểu mới, bốn thẻ Lối chơi, Vợt, Bóng, Phụ kiện kiểu cũ (nhân vật không mặc đồ đang dùng, tên phong cách chơi trắng trên nền trắng, thẻ Bóng chỉ có một món).

- **Ba thẻ:** Ngoại hình, Vật phẩm (gộp Vợt, Bóng, Giày, Áo, Phụ kiện có chỉ số), Lối chơi. Cùng khung nhân vật trên nền cỏ, cùng kiểu thẻ món, cùng thanh việc cần làm.
- **Hai hàng ô đồ hai bên nhân vật** (Trung yêu cầu giữ): Ngoại hình hiện tám loại hình, hai thẻ kia hiện đồ có chỉ số. Bấm ô thì lọc đúng loại, bấm lần nữa bỏ lọc.
- **Hình phủ kín ô** (Trung yêu cầu 24/12): hình và nền kem của hình rộng hết ô, tên nằm ở mép dưới. Ô dẹt ở máy nhỏ và máy tính bảng thì thu hình để không cắt món. Đang chọn viền chanh, đang thử viền nét đứt xanh dương, ô trống viền nét đứt.
- **Ô lọc bo góc nhẹ** 12px như thẻ món (Trung yêu cầu 24/12), dùng chung cho ba bộ đã lưu và ô lọc, ô tìm của Cửa hàng.
- **Nút chuyển màn** (Trung yêu cầu 24/12): màn ngang hiện cả biểu tượng và tên (Cửa hàng ở Tủ đồ, Tủ đồ ở Cửa hàng), màn dọc chỉ biểu tượng.
- **Bỏ phần phối màu** (Trung yêu cầu): không còn chọn bộ màu hay đổi màu lẻ bằng ★. `pik_looks`, `pik_colors` và cách vẽ màu giữ nguyên, nên màu ai đã phối vẫn hiện. Chưa mặc món nào mà còn màu cũ thì thanh dưới nhân vật có Về màu gốc và Hoàn tác. `PALS` còn dùng cho đối thủ trong giải. Ảnh `site/items/pal-*.png` (388 KB) không còn chỗ dùng, chưa xóa.
- **Mã:** khối dùng chung ở `site/tu-do-chung.mjs`, kiểu dáng ở cuối `site/fitting.css`. Luật cũ của Tủ đồ trong `sport-ui.css`, `sport-man-con.css`, `man-hinh.css` đã dọn. Giá, ID, quyền, chỉ số không đổi.
- **Đã kiểm:** 318/318 bài mã, 15/15 bài ví Sao phía máy khách. Nhìn bằng mắt trên trang dựng thử với kho đồ giả ở 320×568, 360×640, 390×844, 414×896, 768×844, 568×320, 844×390, 1366×768; các trạng thái đang thử, đang xem, xác nhận đổi ★, bộ đã lưu, khách, màu cũ.
- **Chưa kiểm:** `kiem-giao-dien.mjs`, `kiem-kho.mjs` (phần `phoi-mau` vừa viết lại), `scripts/qa/chup.mjs` vì máy này không có trình duyệt; vào trận; điện thoại thật. Kiểm tra tự động của PR #233 chỉ chạy `chup.mjs` (bố cục 7 cỡ, trận, Dink); `kiem-giao-dien.mjs`, `kiem-kho.mjs`, `kiem-thu-do.mjs` phải chạy tay trên máy có Chromium, lúc gộp vẫn chưa chạy. Trung cho gộp ngày 24/12.

## Bố cục Trung đã duyệt (23/12, lần 9)

Mã ở 967eabe, ghép bản chính v.222 ở 8b34094. Trung xem ảnh từng lần và duyệt bản này. Đổi bố cục tiếp thì gửi ảnh cho Trung duyệt trước khi lưu.

- **Nhiều món hơn trên điện thoại:** ở 390×844 thấy hai hàng món trọn vẹn và một phần hàng ba.
- **Tủ đồ:** Đang dùng có nhãn và viền chanh, Đang thử viền nét đứt xanh dương. Thử món chưa có thì thanh dưới nhân vật hiện tên, giá 7 ngày, Bỏ thử và Thuê. Nút Thuê mở đúng món ở Cửa hàng.
- **Cửa hàng:** khung nhân vật rộng hết ngang, không có khung chữ hay hình món bên cạnh. Tên món xem ở thẻ đang chọn và câu xác nhận.
- **Chung:** không thanh cuộn, vẫn vuốt và lăn chuột được. Nút phẳng, không gờ đáy. Tên món lấy từ `itemName` trong `site/shop-art.mjs`, ID giữ nguyên. Giá không ngắt dòng.
- **Nền:** Tủ đồ và Cửa hàng là thảm cỏ xanh, không sân, không lưới. Khung đứng dùng `site/san/co-dung.webp`, khung rộng dùng `site/san/co-ngang.webp`, vẽ lại bằng `scripts/ve-nen-co.py`. Sảnh dùng sân pickleball của PR #228 (Trung chọn sau khi mở PR #229), nên nhánh này không sửa `park-sun.webp` hay nền sảnh.

Kiểm trên 8b34094 bằng Node và Chromium trong container: 307/307 bài mã (`node --test src/*.test.cjs src/*.test.mjs`), `kiem-giao-dien.mjs` chuc-nang 32/32 và co-man 35/35 ở 7 cỡ màn, `kiem-sanh-sport.mjs` đạt tất cả. Chưa chạy PIK69=1, chưa thử điện thoại thật.

Việc tồn:

- Hai chỗ cùng tên "Vợt" trong Tủ đồ: hình vợt ở thẻ Ngoại hình, vợt có chỉ số ở thẻ Vật phẩm.
- Bộ đồ trên nhân vật chỉ đổi màu áo quần, không đổi kiểu cắt may như ảnh món. Muốn khác phải vẽ thêm tranh.

CI của PR còn chạy `node scripts/qa/chup.mjs` (12 màn, trận và Dink ở 7 cỡ). Chạy nhanh hai màn này bằng `--man=tudo,cuahang`.

## Ghép với bản chính

Nhánh đã có bản chính v.230 (gồm #226, #227, #228, #230). Khi ghép, `accHas` giữ cả hai ý: nhiệm vụ ngày rỗng không tính là tiến độ, World Tour thì có.

Ảnh thử (Trung báo lỗi 23/12):
- Vợt: `site/portrait-paddle.mjs` phủ khít mặt vợt theo số đo riêng của từng nhân vật, viền nhuộm theo món.
- Áo của 12 bộ: `site/portrait-kit.mjs` vẽ theo mẫu trong trận (`neon-v2.mjs`), giữ nếp vải. Đổi mẫu trong trận thì đổi cả tệp này.
- Giày: `scripts/sua-mat-na-giay.py` sửa vùng giày trong `site/full/*-m.png`, màu không còn tràn lên tất. Sảnh dùng chung mặt nạ này.
- Vùng áo, quần, váy: `scripts/don-mat-na-ao.py` dựng lại theo màu vải rồi loang tới giữa nét viền, vùng giày giữ nguyên. Trong mặt nạ, R = 20 là vải khác màu của tranh gốc (tay áo Lyn, mảng trắng áo Minh): đổi màu lẻ thì giữ nguyên, mặc bộ thì đổi theo bộ. R = 42 là sọc trắng trên áo và mép của nó: G là độ sáng của sọc, B là phần trắng, còn lại lấy màu áo.
- Tranh toàn thân: `scripts/xoa-nen-sot.py` xóa nền trắng sót (kẽ tóc, kẽ tay), lấp khe giữa da và nét viền, vẽ bù mép váy Lan từng bị tẩy nhầm. Có tranh mới thì chạy theo thứ tự xóa nền, sửa giày, dọn áo; không chạy lại trên tranh đã dọn. Cần numpy, scipy, pillow, scikit-image, opencv-python-headless.
- Chưa tạo ảnh riêng cho từng bộ. Chỉ cần khi bộ có kiểu dáng khác hẳn (cổ tàu, khóa kéo).
- Lọc trong Tủ đồ: hai ô chọn Loại và Trạng thái như Cửa hàng, thay hàng nút phải vuốt ngang. Dấu ✓ sau tên loại là đang mặc món loại đó.
- Chiều cao trong `site/fitting.css` phải tính bằng `var(--vh,1dvh)`, không dùng `100dvh` trực tiếp: từ v.228 cả màn được phóng to theo `--tls` trên máy tính bảng và máy tính, dùng `100dvh` thì giá và nút Thuê rơi ra ngoài màn. `kiem-giao-dien.mjs co-man` có thêm 820×1180, 1024×1366, 1920×1080 để bắt lỗi này.
- Tất và cổ giày của Minh, Lan, khe hở quanh giày Ian: `scripts/sua-co-giay.py`, chạy một lần trên tranh trước bản sửa này. Muốn dựng lại thì lấy tranh từ `48c4115`, không chạy chồng lên tranh đã sửa. Mặt nạ giày sửa cùng tranh để giày màu không lem lên tất.
- Sticker: một hình trong bong bóng cạnh đầu nhân vật, không hiện cả tờ.

## Xem nhanh hai màn không cần WebGL

`python3 scripts/tu-do/xem-dam-may/dung.py` dựng `site/xem` với kho đồ và ví Sao giả. Mở `/xem/?o=tu-390x844,shop-390x844`. Thêm `:thu`, `:mua`, `:bo`, `:cuoi`, `:hieuung`, `:giam` sau cỡ màn để chụp sẵn thao tác, `&nv=lan` để đổi nhân vật. `:the1` đến `:the3` mở từng thẻ Tủ đồ, `&maucu` là hồ sơ có màu phối cũ, `&do` đo chữ tràn và nút bị che. Giao diện trước khi sửa: <https://3a272231.pik-game.pages.dev/xem/>. Xóa `site/xem` trước khi mở PR. Trang này chỉ để nhìn, không thay các bài kiểm tra bên dưới.

## Lịch sử mã

Mốc gốc b38bf51 trên claude/wardrobe-205-next. Xem lịch sử bằng `git show b38bf51:docs/ban-giao-205.md`. CH4 thử 39 mã mới trên máy chủ giả, CH5 đã chạy hồi quy ở 3c766c2. Sau đó b1000d1 bỏ túi trong trận và dùng ảnh sảnh. Bản giao diện b44882b mở rộng ảnh, bên phải chỉ có hình, loại và tên món. Thời hạn, giá và xác nhận bên dưới. Hai tiêu đề viết Tủ đồ và Cửa hàng. Chuyển màn chỉ ở tiêu đề, cả hai chiều dùng biểu tượng trần, ví hiện sao và số dư.

## Trung đã chốt

- Mặc ngay và có Hoàn tác. Thử món chưa có chỉ đổi ảnh. Ảnh tĩnh dùng lớp màu và phụ kiện trên tranh sảnh.
- Đối thủ MPX thấy sticker và hiệu ứng. Bỏ phụ kiện đầu và mắt, giữ quyền cũ. Túi chỉ trên ảnh thử, kể cả lúc ra sân cũng không hiện trong trận.
- Mặc định 30 mã. PIK69=1 chỉ ở bộ thử giả, 69 mã gồm 7 mã ẩn. Không dùng tài khoản hay dữ liệu thật, mở bán, sửa kinh tế, ID, giá, quyền, chỉ số, vùng va chạm, gộp hoặc phát hành. Hỏi Trung khi cần quyết định mới.

## Việc tồn từ trước

Sửa giãn họa tiết Gạch bông và Mây trắng ở gót, kiểm lại mặt vợt cũ và góc cầm. Theo dõi tải và bộ nhớ, chưa nghiệm thu thiết bị thật, PWA, APK, mạng di động. Chi tiết duyệt ảnh trong mục Duyệt hình của nghiệm thu. Ảnh thử cục bộ trong evidence, tạo lại bằng lệnh dưới đây.

## Kiểm lại giao diện b44882b

Node 26 và Chrome, chạy PowerShell tại gốc nhánh. Đã đạt 28/28 kiểm thử Node, 50/50 mặc định, 21/21 ở 7 kích thước bản thử và 8/8 nhân vật. Không tính các kiểm tra CH5 cũ là chạy lại ở mốc này. Đường dẫn PLAYWRIGHT dưới đây thuộc bộ chạy của Codex. Máy không có Codex thì trỏ PLAYWRIGHT tới thư mục gói playwright khác. Ngày 23/12 trên nhánh Claude chạy lại 109/109 kiểm thử Node (game, shop, wardrobe, wardrobe-ui, sw, tu-do-sport), chưa chạy lại các kịch bản trình duyệt.

```powershell
$env:PLAYWRIGHT="$env:USERPROFILE\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\node_modules\playwright"
$env:CHROME="C:\Program Files\Google\Chrome\Application\chrome.exe"
$env:GPU="1"
New-Item -ItemType Directory -Force evidence
node --test src/game.test.cjs src/shop.test.mjs src/wardrobe.test.mjs
$env:PIK69="0"
node scripts/tu-do/kiem-giao-dien.mjs evidence/handoff30 tat-ca
$env:PIK69="1"
node scripts/tu-do/kiem-giao-dien.mjs evidence/handoff69 co-man
node scripts/tu-do/kiem-thu-do.mjs
$env:PIK69="0"
```

Sau khi sửa site chạy `node scripts/tai-nguyen.mjs`. Mỗi đợt cập nhật tài liệu này trên cùng nhánh, ghi commit code, kết quả thực chạy và việc tồn. Đẩy Git bình thường, đối chiếu HEAD với `git ls-remote origin refs/heads/claude/giao-dien-tu-do-cua-hang-j2yoyp`. Nếu thất bại báo Trung. Không ép đẩy.
