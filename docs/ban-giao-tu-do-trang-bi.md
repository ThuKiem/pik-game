# Tủ đồ, phụ kiện và Cửa hàng

Nhánh codex/tu-do-trang-bi từ main 9b62987. Trung yêu cầu đẩy tiến độ và ghi chú lên GitHub để AI khác tiếp quản. Chưa gộp hay phát hành. Không cập nhật appVer cho đến khi có số PR.

## Trạng thái hiện tại (Claude, 24/12)

Hai yêu cầu Codex bàn giao đã xong, thêm bốn góp ý của Trung trong lúc làm (đồng bộ hình trang bị, nút Đổi cân đối, Bóng phát sáng mặc định, Bộ Basic chỉ có quần áo). Nhánh đã ghép main tới #252 (có Mr.Pick). Tiếp tục trên nhánh **codex/tu-do-trang-bi**, đọc AGENTS.md và xem [bản thử của nhánh](https://codex-tu-do-trang-bi.pik-game.pages.dev/). Trung đồng ý gộp vào main ngày 24/12.

### Cửa hàng

- Bốn mục theo thứ tự **Thời trang → Trang bị → Hiệu ứng → Giảm giá**. Mã mục lưu trong phiên và cột tab của danh mục không đổi (0, 3, 1, 2), chỉ thứ tự bày ra nằm riêng ở `tabOrder`. `tabOf` là chỗ duy nhất quyết định món thuộc mục nào, dùng chung cho danh sách và đường vào từ Tủ đồ. Danh mục thử 69 món giữ nguyên các mục của nó.
- Thời trang chỉ còn sáu bộ quần áo. Sáu vợt và bốn đôi giày nằm ở Trang bị cùng món vốn có, vẫn đi luồng báo giá, thuê 7 ngày, 30 ngày, mua đứt, khuyến mãi và quyền của danh mục. Không gắn cờ `gear` cho mười món này. Giữ mã, giá và thứ tự trong shop-catalog.mjs.
- Trang bị xếp phụ kiện theo bộ trước, rồi Vợt, Giày, Bóng, Băng tay, Áo.
- Nút của món không có gói thuê (Vợt vàng) rộng hết khung. Vừa thuê 7 ngày không còn ghi "Còn 8 ngày" do đồng hồ máy khách trễ. Đổi món vốn có xong thì số Sao của các món thuê cập nhật ngay.

### Chỉ số mười món (Trung duyệt 24/12, bảng ở site/chi-so-do.mjs)

Mỗi món 2 điểm phần trăm, chia đều cho hai chỉ số. Lý do: bằng món tốt nhất cùng ô mua bằng Sao riêng (Vợt carbon, Giày bám sân), nên thay món dưới không bị thiệt tổng điểm và cũng không hơn. Mười cặp không trùng nhau, giày luôn có Tốc độ, vợt không có Tốc độ.

| Món | Chỉ số | Món | Chỉ số |
|---|---|---|---|
| Vợt Gạch bông | Khoảng Chuẩn 1%, Tầm với 1% | Vợt Sóng điện | Lực 1%, Tầm với 1% |
| Vợt Đèn lồng | Khoảng Chuẩn 1%, Phản xạ vô lê 1% | Vợt Ngân hà | Lực 1%, Khoảng Chuẩn 1% |
| Vợt Lá dừa | Tầm với 1%, Phản xạ vô lê 1% | Giày Trắng tinh | Tốc độ 1%, Khoảng Chuẩn 1% |
| Vợt Gương bạc | Lực 1%, Phản xạ vô lê 1% | Giày Đế neon | Tốc độ 1%, Lực 1% |
| Giày Gạch bông | Tốc độ 1%, Tầm với 1% | Giày Mây trắng | Tốc độ 1%, Phản xạ vô lê 1% |

- Bảng `lookStats` theo mã món dùng chung cho Cửa hàng, Tủ đồ và trận đấu. Vợt hoặc giày chưa có trong bảng thì không cộng.
- Mỗi ô tính một lần (`gearParts`). Món Cửa hàng còn quyền dùng thay món vốn có cùng ô; tháo ra hoặc hết hạn thì món vốn có tác dụng lại. Trần 2% từng chỉ số, 5% tổng và các chế độ không cộng giữ nguyên.
- Tủ đồ, thẻ Vật phẩm: vợt và giày đang có quyền chọn được cùng chỗ với món vốn có, như vệt bóng. Ô bên nhân vật hiện món đang có tác dụng. Chọn món vốn có thì món Cửa hàng cùng ô được tháo.
- Giải Khó: máy mang cùng số món tăng chỉ số như người chơi, nay đếm cả món Cửa hàng đang mang.

### Hình món, không bệ (Trung 24/12)

- Mọi thẻ món trong Cửa hàng, Tủ đồ và ô bên nhân vật dùng chung `site/items/o/<mã>.webp`: chỉ món đồ, nền trong, đặt giữa khung kem (`paintItem` trong site/shop-art.mjs). Đã bỏ bệ trắng ở tất cả, kể cả Hiệu ứng, động tác và sticker.
- Dựng lại bằng `python3 scripts/tu-do/dung-hinh-o.py`. Nguồn ở mau/trang-bi, mau/bo-basic, mau/o-do, mau/cua-hang. Món mới bắt buộc có hình ở đây, `kiem-mang-do.mjs` báo nếu thiếu.
- Mọi bộ quần áo trừ Bộ Basic (13 World Tour, 8 theo mùa, 6 Cửa hàng) có hai hình, `<mã>.webp` cho nam và `<mã>-nu.webp` cho nữ. `paintItem(e, id, nhân vật)` tự chọn. Nguồn và cách thêm: `mau/trang-phuc/README.md`.
- `site/items/vot-*.webp` chỉ còn dùng làm mặt vợt trên tranh nhân vật (`dung-hinh-trang-bi.py`). Hai bảng tranh có bệ chuyển từ site/shop sang mau/cua-hang.
- Bộ Basic: áo ngắn của Moon tách khỏi quần một khe nhỏ. Nhân vật mới cần thêm một ảnh nguồn ở mau/bo-basic/.
- Khung thử luôn là nhân vật, món nào cũng hiện lên người (xem mục dưới). Hình trong trận 3D không đổi.

### Ô bên nhân vật

- Ô Áo hiện bộ quần áo đang mặc ở Ngoại hình, kể cả Bộ Basic. Bấm vào mở phần Bộ đồ. Bộ mới thêm vào danh mục (nhóm Trang phục) tự hiện, không cần sửa ô.
- Tên ô có hàng riêng ở đáy, không đè lên hình.
- Hình trong ô cùng tệp với thẻ món (`TD.oArt`).

### Món nào cũng hiện trên nhân vật (PR #256)

Trung yêu cầu 24/12: thử ở Cửa hàng hay đeo ở Tủ đồ thì nhân vật phải đổi theo, chi tiết, không lem. Đủ 53 món × 9 nhân vật.

- **Băng tay, vớ, kính**: mảnh dựng sẵn theo đúng dáng từng người, `site/full/deo/<nhân vật>.webp`, vị trí trong `site/portrait-deo.mjs` (sinh tự động, đừng sửa tay). Dựng bằng `scripts/tu-do/dung-do-deo.py` từ ảnh nhìn thẳng ở mau/deo/ (Gemini vẽ). Vớ bám mép chân và nằm sau lưỡi giày, băng phủ kín băng có sẵn trong tranh, kính nghiêng theo mắt. Kính của Mr.Pick thay gọng cũ.
- **Kính của Lan nằm trên mũ** (Trung yêu cầu 25/12): Lan có sẵn cặp kính râm gài trên mũ, nên mang món Kính nào thì cặp trên mũ đổi thành món đó, mắt để trống. Áp dụng ở Tủ đồ, Cửa hàng, sảnh và trong trận.
  - Ảnh: `kinh_tren_mu` trong `scripts/tu-do/dung-do-deo.py`, số đo ở `KINH_MU`, nền mũ không kính ở `mau/deo/lan/mu-khong-kinh.png` (Gemini Pro vẽ). Dựng riêng Lan: `python3 scripts/tu-do/dung-do-deo.py lan`.
  - Trong trận: `python3 scripts/tu-do/dung-kinh-mu.py` dựng `site/kinh-lan.glb` (năm món uốn theo mũ) và ghi `extras.kinhMu` vào `lan.glb` để `kinhMu()` trong `site/index.html` biết phần cần ẩn. Dựng lại đầu Lan thì chạy lại lệnh này. Tám người kia chưa có hình kính trong trận, như trước.
  - Thêm món Kính mới: thêm ảnh nhìn thẳng ở `mau/deo/`, thêm dòng ở `KINH`, `KINH_MU` và `KINH` của `dung-kinh-mu.py`, chạy lại hai lệnh rồi `node scripts/tai-nguyen.mjs`.
  - Kiểm bằng `scripts/tu-do/kiem-kinh-lan.mjs`: vùng mắt phải giống hệt tranh gốc với cả năm món.
- **Sáu bộ quần áo**: `site/full/bo/<nhân vật>-<bộ>.webp`, dựng bằng `scripts/tu-do/dung-bo-do.py`, họa tiết theo đúng hình món, giữ nếp gấp và bóng của tranh gốc. Các bộ khác (danh mục 69 món) vẫn tô bằng portrait-kit.mjs.
- **Bóng và vệt bóng**: nảy phía trên vợt; Mr.Pick cầm sẵn bóng nên thay quả trong tay.
- **Giày bám sân, Giày gạch bông**: tô lại cho sát hình món. **Vợt gỗ** nay cũng hiện trên tay, trước đây nhân vật cầm vợt riêng dù ô ghi Vợt gỗ. **Vợt Lá dừa** đổi sang nền bạc hà như hình món.
- Nhân vật mới: thêm mốc đo vào `NGUOI` (dung-do-deo.py) và `D` (dung-bo-do.py), chạy lại hai công cụ rồi `node scripts/tai-nguyen.mjs`. Đổi hình bóng thì chạy dung-hinh-o.py rồi dung-do-deo.py.
- Kiểm bằng `scripts/tu-do/kiem-mang-do.mjs`: mỗi món phải đổi hình cả chín người, không thiếu tệp nào.

### Ba món thiết kế lại, bỏ Áo đội (PR #256)

- Giày bám sân, Băng tay, Băng cẳng tay có hình mới cùng kiểu với Cửa hàng. Giữ mã, giá, chỉ số và quyền sở hữu.
- Bỏ Áo đội khỏi Trang bị vì không còn ô và không có chỉ số. Quà điểm danh 7 ngày bỏ món này, bắt đầu từ Băng tay. Mã ao-doi trong kho người đã có vẫn nằm yên, không xóa dữ liệu, không hoàn Sao. Bảng giá máy chủ còn dòng ao-doi 20 Sao, không ảnh hưởng vì máy khách không bán nữa.

### Bóng mặc định

- Bóng phát sáng là đồ có sẵn: giá 0, không cộng chỉ số (trước đây 10 Sao, Khoảng Chuẩn +1%), không còn bán. Ô Bóng luôn dùng món này khi không chọn vệt bóng, như Vợt gỗ ở ô Vợt, nên mọi trận đều có bóng sáng. Vệt thuê hết hạn thì về Bóng phát sáng.
- Đã bỏ hẳn Bóng sao (`vet-sao`). Ai đang chọn sẽ về Bóng phát sáng. Vệt Sao băng trong Cửa hàng là món khác, giữ nguyên.
- Bảng giá máy chủ vẫn còn dòng bong-sang 10 Sao, không ảnh hưởng vì máy khách không bán nữa. Không hoàn Sao cho người đã mua (Trung quyết định 24/12).

### Khung nhân vật cố định (Trung 24/12)

- Khung nhân vật ở Cửa hàng không co giãn theo chữ bên dưới. Phần dưới luôn gồm một ô chữ hai dòng (`--chu`) và hàng nút (`--nut`), khai báo ở cuối site/fitting.css. Câu xác nhận, kết quả và lỗi hiện thay vào ô chữ đó.
- Chữ mới phải vừa hai dòng ở máy 320 px. `scripts/tu-do/kiem-khung-co-dinh.mjs` quét mọi món, ba gói, mười cỡ màn, báo nếu khung nhảy hoặc chữ bị cắt. Tủ đồ cũng được kiểm.

### Giá 20 món Trang bị (Trung yêu cầu 24/12, PR #256)

Trước đây chỉ mua đứt 15 đến 30 Sao. Nay thuê 7 ngày, 30 ngày hoặc mua đứt, cùng luồng với vợt và giày của danh mục. Mua đứt bằng 3 lần giá 30 ngày, tiền thuê trừ vào giá mua đứt, gia hạn đúng lúc giảm 10%.

| Món | Chỉ số | 7 ngày | 30 ngày | Mua đứt |
|---|---|---|---|---|
| Vợt carbon, Hướng Dương, Sấm Sét, mặt nhám | 2% | 250 | 700 | 2.100 |
| Vợt Sóng Biển | 1% | 150 | 450 | 1.350 |
| Giày bám sân | 2% | 200 | 600 | 1.800 |
| Băng tay | 2% | 180 | 500 | 1.500 |
| Băng cẳng tay, 12 món bộ Sóng, Sao, Sét, Lửa | 1% | 100 | 300 | 900 |

- Lý do: vợt và giày 2% bằng giá món thuê 1% + 1% cùng ô. Trần Sao từ trận là 200 mỗi ngày.
- Bảng giá ở `site/gia-trang-bi.mjs`, máy chủ ở `supabase/migrations/20261224150000_gia_trang_bi.sql`. Đổi giá thì sửa cả hai (`src/shop.test.mjs` so khớp).
- Đã chạy SQL này trên Supabase thật ngày 24/12/2026, ngay trước khi gộp PR #256: 30 dòng giá cũ và 20 dòng giá mới, không còn giá cũ nào đang bán; đồ người chơi đã mua giữ nguyên.
- Ai đã đổi món theo giá cũ thì giữ vĩnh viễn. Không ưu đãi ngày cho 20 món này, vòng giảm giá 30 món cũ không đổi.
- Khách chưa đăng nhập không mua trang bị bằng Sao trên máy nữa, vì thuê cần giờ và ví máy chủ. Món khách đã đổi vẫn dùng được.
- Quà điểm danh 7 ngày vẫn tặng vĩnh viễn Băng tay rồi Giày bám sân, nay trị giá 1.500 và 1.800 Sao. Chờ Trung quyết định có đổi quà không.
- Quyền thuê: `owned()` trong site/index.html xét đồ đã đổi trước, rồi tới kho máy chủ (`ballStore.status`). Vào trận thì hỏi lại quyền.

### Kiểm tra PR #256 (dữ liệu giả)

- Giá mới: `supabase/test/cua-hang.test.mjs` đạt trên Postgres 16 tại máy (thuê, gia hạn, mua đứt, khóa đường mua cũ, giữ đồ đã mua). `kiem-o-trang-bi.mjs` thêm thuê, mua đứt, mở lại game, hết hạn. `kiem-chi-so-tran.mjs` thêm trang bị thuê còn hạn và hết hạn.

- 335 kiểm thử Node trong src/ đạt. `kiem-mang-do.mjs` 53 món × 9 nhân vật, `kiem-o-trang-bi.mjs` (bảy cỡ màn), `kiem-o-bong.mjs`, `kiem-chi-so-tran.mjs`, `kiem-phu-kien.mjs` đạt. `kiem-giao-dien.mjs` 151/151.
- `kiem-khong-doi-tran.mjs` báo 27/36, giống hệt trước đợt này: từ PR #254 vợt và giày Cửa hàng có chỉ số nên hai trận không còn trùng tuyệt đối. Kịch bản đó cần viết lại. **Đã sửa ở PR #329:** kịch bản so ở chế độ Đấu công bằng nên chỉ còn phần hình, đạt 37/37.
- Chưa kiểm bằng tài khoản thật hay máy thật.

### Kiểm tra PR #254 (dữ liệu giả)

- 345 kiểm thử Node (src/ và phần máy khách của ví) đạt.
- `kiem-giao-dien.mjs`: chức năng 31/31, phần mới `trang-bi` 56/56 trên 390 × 844 và 1366 × 768 với kho trống (thứ tự mục, đủ mười món, lọc, thuê, mua đứt, khuyến mãi, số Sao, trùng ô, quay lại từ Tủ đồ), cỡ màn 60/60 trên mười cỡ.
- `kiem-chi-so-tran.mjs`: chín nhân vật, thêm năm ca trùng ô (còn hạn, mua đứt, hết hạn, đã tháo, chỉ thay vợt), mỗi ca so với đấu công bằng.
- `kiem-o-trang-bi.mjs`, `kiem-o-bong.mjs` đạt. `scripts/qa/chup.mjs` cho sảnh, thiết lập, Tủ đồ, Cửa hàng: 28 lượt, 0 lỗi mới.
- Trình duyệt thử nay bị chặn mọi kết nối ra ngoài máy, không chỉ các yêu cầu đi qua page.route.
- Mô phỏng `can-bang-trang-bi.mjs`, 21 trận cùng hạt giống ở ba mức trong 29 phút: không cộng thắng 16, Vợt carbon + Giày bám sân thắng 17, vợt + giày Cửa hàng thắng 16. Hiệu số điểm so với không cộng: +0,19 ± 1,81 và +0,52 ± 2,27 điểm mỗi trận. Không thấy lệch lớn, nhưng mẫu quá nhỏ để kết luận cân bằng. Nên chạy mẫu lớn trước khi phát hành.
- Chưa kiểm bằng tài khoản thật, đấu người trực tiếp hay máy thật.

## Đã phát hành

- Gộp vào main ngày 24/12 qua PR #254 (PIK! v.254).
- Đã chạy supabase/migrations/20261224080000_bo_phu_kien.sql và 20261224110000_bo_song.sql trên Supabase thật, Trung đồng ý. Bảng pik_star_shop có thêm 12 món giá 15 Sao, 15 dòng cũ không đổi.
- Còn lại: thử đổi một món phụ kiện bằng tài khoản thật, chạy mô phỏng mẫu lớn.

## Các đợt trước (Codex)

### Đã làm
- Từ 25/12/2026 khung là Áo, Vợt, Bóng, Giày và Mũ, Băng tay, Vớ, Kính; xem `bo-vo-dich.md`.
- Dùng chung hai cột bốn ô cho Ngoại hình, Vật phẩm và Lối chơi. Thứ tự theo ảnh của Trung. Ô Phụ kiện 3 đã đổi thành Kính, chỉ hiện biểu tượng, không vẽ lên mặt. Hai ô phụ kiện đổi thành Băng tay và Vớ. Bấm ô để lọc, chọn món thay thế hoặc nhấn lại để tháo.
- Bộ Basic (băng tay, vớ, kính), Giày trắng lắp riêng và Bóng sao có sẵn. Chuyển dữ liệu cũ theo nhóm khi nạp, nếu trùng nhóm giữ món đầu, giữ quyền sở hữu các món còn lại. Vớ thay đai chân ở cả hai chân. Tự đổi mã dai-chan trong dữ liệu cũ. Giữ mã mua bang-tran cho Băng cẳng tay để giữ quyền đã có, bỏ hình trên đầu.
- Chỉ hiện đồ có sẵn, sở hữu vĩnh viễn hoặc đang thuê còn hạn. Thử đồ và gia hạn ở Cửa hàng. Mục Trang bị gọi STAR.spend cũ, giữ nguyên giá và điều kiện Vợt vàng. Bốn bộ Sóng, Sao, Sét và Lửa có cùng chỉ số với nhau, mỗi bộ ba món mua lẻ 15 Sao/món. Mua đủ sẽ có nút mặc bộ. Có thể phối lẻ, không thưởng thêm khi đủ bộ.
- site/chi-so-do.mjs dùng chung cho Cửa hàng, Tủ đồ và trận gặp máy. Mỗi món 1–2 điểm phần trăm. Chặn 2% mỗi chỉ số, nếu vượt tổng 5% thì giảm theo tỷ lệ và làm tròn xuống đến 0,01%. Áo, bộ đồ, biểu cảm không cộng. Giày và vợt được tính là trang bị. Quyền đồ ngoại hình kiểm tra lại khi vào trận qua matchAll. Chế độ đấu người, luyện tập, xem máy, đấu công bằng không cộng chỉ số vật phẩm.

### Kiểm tra
- Chạy node scripts/tai-nguyen.mjs sau khi sửa site. Dùng biến PLAYWRIGHT và CHROME theo scripts/tu-do/gia-lap.mjs. Chỉ dùng dữ liệu giả.
- node scripts/tu-do/kiem-o-trang-bi.mjs kiểm ba tab trên bảy cỡ, mua bằng Sao với ví giả, thay đúng ô. Đã đạt.
- node scripts/tu-do/kiem-chi-so-tran.mjs kiểm tám nhân vật, vớ hai chân, bật tắt chỉ số và tháo đồ. Đã đạt.
- node scripts/tu-do/kiem-giao-dien.mjs <thư mục ảnh> đạt 88/88. Sau đó tinh chỉnh lưới Trang bị trên PC và chạy lại kiem-o-trang-bi.mjs, đạt.
- node --test src/chi-so-do.test.mjs src/game.test.cjs src/wardrobe*.test.mjs src/tu-do-sport.test.mjs kiểm 3.125 tổ hợp và hồi quy.
- Đã đạt 69 kiểm thử Node và 80 kiểm thử ngoại tuyến. Đã kiểm tra hai cờ đấu mạng, kho giả có quyền vợt và giày và thiếu quyền vệt bóng. node scripts/tu-do/can-bang-trang-bi.mjs 4 chạy bốn cặp cùng hạt giống, thắng 3/4 khi tắt và 2/4 khi bật. Mẫu nhỏ, chưa thể kết luận cân bằng theo tỷ lệ thắng. Nên chạy thêm mẫu lớn trước khi phát hành. Chưa kiểm tài khoản thật hay đấu người trực tiếp.

### Hình phụ kiện mới
Đã thay 12 SVG bằng PNG nền trong suốt tạo bằng ImageGen cho bộ Sóng, Sao, Sét và Lửa. Dùng chung ảnh trong Cửa hàng, Tủ đồ và ô trang bị. Không đổi chỉ số, giá, quyền mua hay mô hình 3D. Đã sinh lại danh sách ngoại tuyến, đạt 31 kiểm thử Node và kịch bản kiem-o-trang-bi trên 7 cỡ. Đã xem ảnh chụp PC và điện thoại.
nKhung ảnh khi chọn phụ kiện theo bộ chỉ giữ nhân vật. Các món nằm trong lưới. Đã kiểm tra điện thoại và PC. Bản thử https://codex-tu-do-trang-bi.pik-game.pages.dev/
Cân đều khung ảnh Trang bị bằng CSS. Đã đo chiều cao ảnh, vị trí tên và giá cùng hàng ở 320, 390, 430, 768 và 1366 px trong kiem-o-trang-bi.mjs.

### Phân nhóm mới nhất
- Ô Bóng dùng một trong Bóng phát sáng, Bóng sao miễn phí và các vệt bóng đã mua hoặc thuê còn hạn. Bóng sao không bán. Lựa chọn vệt thuê/mua tiếp tục lưu theo nhân vật, không bị thay khi đổi bộ Ngoại hình. Hiệu ứng chạm bóng vẫn độc lập trong Ngoại hình.
- Băng tay và băng cẳng tay dùng chung một ô. Vớ, Giày, Kính riêng. Phối bộ không đổi Bóng. Chỉ số và trần không đổi.
- 69 kiểm thử Node, 28 kiểm thử chức năng, kịch bản kiem-o-bong.mjs, kiem-o-trang-bi.mjs và kiem-chi-so-tran.mjs đạt với dữ liệu giả. Chưa triển khai bảng giá hoặc gộp main.

### Basic và Sóng
Đã tạo 4 ảnh Basic bằng ImageGen. Món Sóng miễn phí đang lắp trong dữ liệu cũ sẽ đổi sang đúng món Basic khi mở game, trừ món đã mua. Giày trắng không cộng chỉ số. Đã thử mua từng món Sóng trên ví giả và kiểm lại dữ liệu cũ. Không chạy SQL trên máy chủ.

### Đồ có sẵn
Băng tay trắng, Vớ trắng, Kính, Giày trắng, Vợt gỗ và Bóng sao đều không cộng chỉ số. Giữ nguyên mã cũ. Đã so sánh chỉ số trong trận trên tám nhân vật và kiểm tra tên, trạng thái, số món đang dùng.

### Trang phục mặc định và giày sân pickleball
Tab Ngoại hình luôn có Bộ Basic dùng ảnh gốc của nhân vật. Chọn bộ này bỏ trang phục và màu áo quần đã phối, giữ giày, vợt, phụ kiện và hiệu ứng. Không ghi mã bo-basic vào kho máy chủ. Giày trắng đã thay biểu tượng bằng hình giày sân pickleball tạo bằng ImageGen, giữ mã giay-basic và không cộng chỉ số. Đã kiểm 69 bài Node, 30 bài chức năng và kịch bản 7 cỡ màn hình.
Đổi tên hiển thị thành Vợt Ngân hà qua itemName, giữ mã vot-dai-ngan-ha, giá và dữ liệu máy chủ. Đã kiểm tìm không dấu, thẻ và chi tiết trong Cửa hàng.

### Hiện đồ ngoài sảnh (Trung duyệt phương án 1, 24/12)
- Nút tích "Hiện ngoài sảnh" nằm ở thanh dưới nhân vật, thẻ Ngoại hình của Tủ đồ. Dùng chung cho chín nhân vật, lưu ở `prefs.sanhDo`, mặc định không tích: sảnh giữ tranh gốc như trước. Đang thử món chưa có thì thanh tạm nhường chỗ cho giá và nút Thuê.
- Có tích thì `anhSanh()` trong `site/index.html` vẽ bằng chính `portrait-205.mjs`, cắt về đúng khổ tranh gốc nên chỗ đứng và bóng chân không đổi. Món hết hạn, tài khoản khác hoặc khách thì không mặc.
- Sáu bộ × chín người trong `site/full/bo/` dựng lại bằng `scripts/tu-do/dung-bo-do.py`: tách tranh gốc thành bóng × màu vải nên nếp vải liền, không còn vết sọc, hình in cũ; nét viền ngoài liền. Ảnh bộ đặt chồng bằng `source-atop`.
- Viền vợt của Minh, Lan kẻ theo hình (`portrait-paddle.mjs`), hết răng cưa khi mặt vợt viền sáng.
- Kiểm: `node scripts/tu-do/kiem-sanh-mac-do.mjs [thư mục ảnh]`.

### Kích đúp để tháo, sảnh không hiện bóng (Trung 25/12)
- Kích đúp ô bên nhân vật (hoặc phím Delete) thì tháo món ở ô đó, ở cả ba thẻ. Bấm một lần vẫn mở đúng loại. Món Cửa hàng tháo ra thì món vốn có cùng ô hiện lại, kích đúp lần nữa thì tháo nốt. Đồ mặc định cũng tháo được, ô thành trống: Vợt gỗ (`equip.vot=null`), Bóng phát sáng (`equip.khongBong`), Bộ Basic (`equip.aoTrong[nhân vật]`); nhân vật vẫn cầm vợt gỗ, dùng bóng thường, mặc đồ gốc. Ô Mũ và bóng vô địch cũng tháo như vậy. Khung tám ô không còn ô Lối chơi (Trung chốt 25/12), lối chơi chỉ đổi ở thẻ riêng.
- Sảnh chỉ hiện đồ mang trên người: bỏ bóng, vệt bóng và hiệu ứng (`anhSanh()`). Quả bóng Mr.Pick cầm sẵn thuộc tranh gốc nên vẫn còn.
- Kiểm: `node scripts/tu-do/kiem-thao-do.mjs`, `node scripts/tu-do/kiem-sanh-mac-do.mjs`.
- Nhân vật thử (Tủ đồ, Cửa hàng) không hiện Bóng phát sáng, chỉ hiện vệt bóng có hiệu ứng. Vệt nằm trên mặt đất, thẳng dưới mặt vợt, đáy bóng ngang đế giày (`datBong` trong `portrait-205.mjs`). Mr.Pick hiện vệt ở quả bóng cầm trên tay.

### Kích đúp thẻ vật phẩm, thanh Hứng khởi ngắn, công tắc tên phím (Trung 25/12)
- Chạm hai lần (điện thoại) hoặc kích đúp (PC) vào thẻ món: chưa mặc thì mặc, đang mặc thì gỡ. Có ở Tủ đồ (Ngoại hình, Vật phẩm) và Cửa hàng. Cách nhận nằm ở `site/kich-dup.mjs`: tính theo trạng thái trước lần bấm đầu, trong 400 mili giây, bấm ba lần liền không đổi lại. Bấm một lần vẫn như cũ.
- Ở Cửa hàng chỉ là mặc thử: gỡ rồi món vẫn đang chọn để mua, đồ thật trong Tủ đồ không đổi.
- Thanh Hứng khởi trong trận còn 56% bề ngang cánh điểm, cùng nền, góc vát và góc bo với cánh, mảnh hơn (16 thay vì 19 đơn vị), viền cam nhạt có ánh sáng chạy qua (đứng yên khi máy bật giảm chuyển động). Đủ 5 ô thì phập phồng và tỏa sáng cam.
- Cài đặt > Camera và hiển thị có công tắc "Tên phím trên nút" (`prefs.phim`, mặc định bật), chỉ hiện trên máy có chuột. Tắt thì ẩn nhãn phím và chữ W A S D, phím vẫn dùng được.
- Kiểm: `node scripts/tu-do/kiem-kich-dup-the.mjs`, `node scripts/kiem-ten-phim.mjs`.

## Mũ Basic (25/12/2026)

- Ai cũng có sẵn, kể cả khách, để bộ Basic đủ tám ô. Mỗi nhân vật một màu theo áo Basic của mình, thêu quả bóng pickleball. Hân là **Nơ Basic**, Lynh là **Băng đô Basic**, còn lại là **Mũ Basic**. Không dùng vải trắng hay gần trắng.
- Lynh: hình món đồ là băng đô, khi đeo thì băng lẩn trong tóc như mũ World Tour (Trung chốt 25/12/2026), không đeo ngoài tóc.
- Không tự đội. Bấm món để đội; nút **Bộ Basic** mặc đủ tám món. Có mũ World Tour thì mũ đó được ưu tiên.
- Mọi ô **Hiện mũ** là một lựa chọn duy nhất (`hienMu`, `doiHienMu` trong `site/index.html`, lưu ở `prefs.sanhPhuKien.mu`), áp dụng cho nhân vật thử, ngoài sảnh và trong trận. Mặc định không tích; đội một chiếc mũ thì tự tích.
- Bỏ tích **Hiện mũ** thì trong trận cũng không đội mũ nào: nhân vật về hình mặc định, Moon, Lan, Minh hiện lại mũ gốc có sẵn. Chỉ số không đổi.
- Màu: `BASIC` trong `site/portrait-mu.mjs`; mã `mu-basic` đổi thành `mu-basic-<nhân vật>` qua `maMu`. Dựng lại hình ô: `node scripts/tu-do/dung-mu-basic.mjs`.
- Kiểm: `kiem-mu-basic.mjs` (tủ đồ, tám ô, khách, vào trận) và `kiem-hien-mu-tran.mjs` (tích Hiện mũ trong trận). Các mục không đạt còn lại ở `kiem-giao-dien`, `kiem-bo-vo-dich`, `kiem-kich-dup-the` giống hệt trên `main` sau #305 (đổi nhãn Áo thành Trang phục, đổi câu chỉ số).
- Hàng Hiện mũ, Hiện kính dưới nhân vật chỉ có ô tích và chữ: không khung nút, không dòng "Đang mặc…" (Trung 25/12/2026). Câu trạng thái chỉ còn cho trình đọc màn hình.
- Thẻ World Tour: lối sang World Tour ở thanh dưới nhân vật chỉ là chữ màu vàng cam, không nền; vùng chạm vẫn 44 px. Ô lọc loại ở cả ba thẻ ghi **Tất cả** (trước là Chọn loại). Cửa hàng vẫn ghi Chọn loại.

## Chia món theo thẻ và ô đang mang (Trung 25/12/2026)

- **Trang phục:** quần áo, giày, mũ (thẻ này vẫn chứa hiệu ứng, động tác, sticker). **Vật phẩm:** vợt, bóng, vệt bóng, băng tay (cả băng cẳng tay), vớ, kính.
- Cùng một cách chia ở Tủ đồ (`LOAI_TP` trong `site/index.html`, `O_VAT_PHAM` trong `wardrobe-ui.mjs`), ô bên nhân vật, Cửa hàng (`tabOf`, `tabMon`; mục Trang bị đổi tên thành Vật phẩm) và bộ lọc quà World Tour (`nhomTheo` trong `do-tour.mjs`). Món vô địch hiện cả ở Bộ vô địch lẫn thẻ của nó.
- **New** trộn mọi loại, món của New không lặp ở mục khác. Vệt bóng trong Cửa hàng vẫn ở Hiệu ứng.
- Giày và mũ vốn có hay thuê (ITEMS) vào lưới Trang phục qua `ctx.coSan`; tháo món ngoại hình cùng ô thì món này hiện lại.
- Tám ô: trái là Trang phục, Vợt, Bóng, Kính; phải là Mũ, Băng tay, Vớ, Giày. Ô trống có dấu cộng và tên. Ô đang mang không có chữ, hình chiếm trọn khung, một nền đặc chung cho cả tám ô (Trung: không trắng, không trong suốt, không đổi màu theo món; Trung tạm chọn mẫu xanh đậm sáng ở giữa, biến `--o-nen` trong `site/fitting.css`). Thẻ món trong lưới giữ nền cũ.
- Kiểm: `kiem-chia-the.mjs`, `kiem-o-trang-bi.mjs`.

## Hiện kính, nút sảnh (Trung 25/12/2026)

- **Hiện kính** hoạt động như Hiện mũ (`hienKinh`, `doiHienKinh`): áp dụng cho nhân vật thử, ngoài sảnh và trong trận, chỉ số giữ nguyên, vừa đeo kính thì tự tích. Kính sẵn có của Lan, Mr.Pick vẫn giữ.
- Bỏ ô Hiện mũ trong lưới thẻ Trang phục vì dưới nhân vật đã có. Thẻ World Tour vẫn có ô riêng vì thanh dưới nhân vật ở thẻ đó không có ô tích.
- Sảnh máy dọc: khe riêng giữa Cửa hàng (khung nghiêng) và Cài đặt (khung đứng), `man-hinh.css`.

## Bộ Sương Núi đủ tám món, Mũ Cánh Mai (Trung duyệt mẫu 26/12/2026)

- Món mới mùa Đông (mở bán 26/12/2026, trước là 11/1/2027): Băng đầu 180/525/1575, Giày 300/900/2700, Băng tay, Vớ, Kính 150/450/1350. Tết (23/1/2027): Mũ Cánh Mai 180/525/1575. Chỉ số: mũ +1%, giày +2%, ba món kia +1%.
- **Máy chủ:** `supabase/migrations/20261226080000_bo_suong_nui_du_mon.sql`, chỉ thêm sáu dòng bán. **Đã chạy trên Supabase thật** sáng 26/12/2026 (Trung đồng ý), sáu dòng đúng tên và giá. Giao diện: #323 đã gộp, v.323.
- Băng đầu trên tranh: bảy người có mảnh đầu vẽ sẵn (`site/full/mu/<mã>-nui.webp`, dựng bằng `dung-bang-nui.py` từ `mau/mu/suong-nui/ra-*.png`), Lynh lẩn trong tóc, Camille là nơ cổ. Nền trắng `mau/bang-dau/a1*` không được đưa vào game.
- Băng đầu trong trận: `site/bang-3d.mjs` (làm lại 26/12/2026 theo yêu cầu của Trung, ưu tiên phần đầu). Dáng băng đo từ chính tóc từng người (`doTam`) nên ôm sát; số đo, lọn tóc phủ lên băng (`la`) ở `BANG`. Minh là khăn trùm kín đầu (`KHAN`), không còn dáng mũ lưỡi trai. Lưỡi trai của Moon, Lan thu gọn sau băng. Thêm băng khác: thêm tấm vải ở `VAI`, khóa `bang` ở `MU` và `DAT_BANG` trong `portrait-mu.mjs`.
- Vải của bộ tự sáng một phần để nắng vàng trên sân không làm ngả xám rêu: `vaiMat` (băng), `SANG` trong `boc-da-3d.mjs` (vớ, băng tay), `TU_SANG` trong `neon-v2.mjs` (áo quần), `chatKinh` trong `index.html` (kính).
- Kính trong trận: phần trước mặt vẽ như gần máy quay thêm một chút nên tóc mái không chọc qua tròng; càng dừng ở gốc tai. Áp dụng cho mọi món Kính.
- Giày: mép cổ và lưỡi gà được tô cùng đôi giày khi đang mang vớ phủ ngoài (`tho` trong `footTexels`, cờ `c.mangVo`).
- Băng tay, vớ, kính, hình ô: `dung-do-suong-nui.py`, rồi `trai-vai.py` (băng tay Sương Núi có tấm vải riêng, `trai-vai.py` bỏ qua), `dung-do-deo.py`, `dung-kinh-mat.py`, `dung-kinh-mu.py`. Hình ô mũ lẻ: `node scripts/tu-do/dung-mu-basic.mjs mu-canh-mai`.
- Phụ kiện bán theo mùa (băng tay, vớ, kính) là `phuKienMua` trong `do-mua.mjs`, khai báo ở ITEMS như phụ kiện khác.
- Giày màu trong trận: đã vá điểm lấm tấm trên giày Camille, Moon (`footTexels` trong `cosmetics-3d.mjs`), áp dụng cho mọi đôi.
- Kiểm: `kiem-bo-du-mon.mjs [thư mục ảnh] suong-nui`, `kiem-do-mua.mjs`.
- Còn lại theo `docs/ke-hoach-mu-bo-do.md`: mua cả bộ giảm 20% (cần hàm máy chủ).

## Bộ Cánh Mai đủ tám món (26/12/2026)

Trung duyệt bảng mẫu ("Duyệt theo bạn chọn"): vợt kiểu B, đổi tên Vợt Lì Xì thành **Vợt Cánh Mai** (mã vẫn là `vot-li-xi`). Xem ba người đầu xong, Trung bảo làm tiếp. Nhánh `claude/canh-mai`, chưa gộp.

- Tám món mùa Tết (mở bán 27/12/2026, trước là 23/1/2027): Bộ, Vợt, Mũ, Vệt Hoa Đào có từ trước; món mới là Giày 300/900/2700, Băng tay, Vớ, Kính 150/450/1350. Chỉ số: giày Lực +1% và Khoảng Chuẩn +1%, băng tay Phản xạ vô lê +1%, vớ Tốc độ +1%, kính Khoảng Chuẩn +1%.
- **Máy chủ:** `supabase/migrations/20261226210000_bo_canh_mai_du_mon.sql` (bốn dòng bán, đổi tên vợt). **Chưa chạy**, chờ Trung đồng ý. Chưa chạy thì bốn món mới chưa mua được, mọi thứ khác vẫn như cũ.
- Tranh toàn thân chín người: Gemini vẽ lại đúng dáng `site/full/<mã>.webp` mặc cả bộ (`mau/mu/canh-mai/mac-<mã>.webp`), rồi `scripts/tu-do/tach-mon-mai.py [mã]` so với tranh gốc, tách từng món kèm mặt nạ xoá ra `site/full/ve/<mã>-mai.webp` và bảng `site/portrait-ve.mjs` (tự sinh). `portrait-205.mjs` gọi `dungVe`. Đổi tranh gốc của ai thì phải vẽ lại ảnh mặc của người đó.
- Camille: khăn cổ kết hoa thay nơ; băng tay ở tay cầm vợt như trong trận, tay đeo găng giữ nguyên. Mr.Pick (đang cất) dùng cách phủ vải cũ `dung-do-deo.py`.
- Lynh: băng đô lẩn trong tóc, hoa đổi sang mai vàng. Lan có hai cỡ kính theo mũ đang đội.
- Trong trận: áo quần riêng từng người `site/neon/vai-bo-tet-<mã>.webp` (`dung-vai-canh-mai.py`, `VAI_RIENG` trong `neon-v2.mjs`); kính trong `kinh-<mã>.glb`; băng tay, vớ ở `boc-da-3d.mjs`.
- Khối riêng cho khớp tranh (Trung 26/12/2026: "sửa nốt"): `site/mai-3d.mjs`. `giayMai` dựng trọn đôi giày quai chéo cài bông mai theo số đo từng bàn chân và giấu đôi giày gốc (`giauLuoi` chỉ xếp lại danh sách tam giác, dữ liệu vẫn còn cho chỗ khác đo); `khanMai` khăn cổ kết hoa của Camille; `noLan` nơ buộc sau mũ Lan; `muMoon` dải tết, vành xẻ cánh hoa, bông mai lệch. Nơ tua của Hân, khe mũ Su, bông nhỏ bên mũ Hưng ở `mu-3d.mjs`. Mảnh tranh dùng chung `site/items/mu/mai-3d.webp` (`dung-mai-3d.py`).
- Vớ: nam (Trung, Hưng, Minh, Su, Mr.Pick) cổ trơn `vo-canh-mai`, nữ có viền ren `vo-canh-mai-nu` (Trung yêu cầu 26/12/2026). Tranh nam: `dung-vo-tron.py` thay phần viền trên `goc/mac-<mã>-ren.webp`, ra `mac-<mã>.webp` và `mon-mai-vo-tron.webp`.
- Hình ô, tấm vải, kính: `dung-do-canh-mai.py`. Hình ô bộ quần áo và đồ đội đầu đổi theo nhân vật đang chọn (`moiNguoi` trong `shop-art.mjs`). Mặt vợt nét riêng: `dung-mat-vot-mai.py`.
- Kiểm: `kiem-bo-du-mon.mjs [thư mục ảnh] canh-mai`.
- Bốn nhân vật ẩn (Serene, Ren, Marcus, Luiza, #326) và Mr.Pick: phụ kiện Cánh Mai dựng sẵn bằng `dung-do-deo.py`, `dung-kinh-mat.py`; quần áo, giày trên tranh vẫn là bản cũ. Trước khi mở ai thì vẽ tranh mặc riêng cho người đó như chín người kia.

## Bộ Cánh Mai: mẫu kiểu dáng mới, đủ chín người (26/12/2026)

**Trạng thái:** đã duyệt cả bảng mẫu và đã đưa vào game, xem mục trên. Phần này giữ lại yêu cầu thiết kế của Trung.

Trung yêu cầu:

- Họa tiết hoa mai vàng tươi ngày Tết; nền đỏ gạch và kem giữ nguyên. Vệt Hoa Đào giữ màu hồng.
- Đổi cả **kiểu dáng** trang bị, không chỉ đổi hoa văn trên dáng cũ.
- Quần áo có đủ bản nam, nữ, cắt hợp từng người. Đồ đội đầu cũng riêng từng người.
- Quần áo **vẫn là đồ Pickleball** (áo thể thao, quần soóc, váy ngắn), chỉ mượn vài nét áo dài Việt Nam: đường tay ráp lăng, tà xẻ ngắn, cành mai. Không làm áo dài thật, không theo kiểu Trung Quốc (khuy thắt nút, viền vàng, vạt chéo). Không để quần trong lòi ra dưới váy.
- Bông mai dùng chung cho phụ kiện: `mau/mu/canh-mai/goc/hoa-mau.png` (bông vàng, nhụy cam, hai cánh rời). Trên quần áo là cành mai vẽ thật.

Tệp:

- Bảng mẫu `mau/mu/canh-mai/bo-canh-mai.png`, dựng bằng `node scripts/tu-do/bang-canh-mai.mjs`.
- Món đã tách nền `mau/mu/canh-mai/mon-mai-*.webp`: `bo-<mã>` và `dau-<mã>` cho chín người; `vot-a/b/c`, `giay`, `bang-tay`, `vo`, `kinh` dùng chung. Tách lại: `python3 scripts/tu-do/cat-mon-canh-mai.py mau/mu/canh-mai/goc`.
- Vợt có ba kiểu, đã chọn B (`vot-a`, `vot-b`, `vot-c`, ảnh `mau/mu/canh-mai/vot-va-giay.png`); đã bỏ bố cục nắp phong bì với bông mai ở giữa. Giày hạ cổ thấp để không chồng lên vớ.
- Đồ đội đầu: Moon nửa mũ vành cánh hoa, Lan nửa mũ buộc nơ, Hân đôi nơ tua, Lynh băng đô xoắn (đeo lên thì lẩn trong tóc), Camille khăn cổ kết hoa, Trung mũ chạy bộ, Hưng mũ vành phẳng, Minh mũ năm mảnh, Su mũ đội ngược.

- Kiểm: `kiem-bo-suong-nui.mjs [thư mục ảnh]`, `kiem-do-mua.mjs`.
- Còn lại theo `docs/ke-hoach-mu-bo-do.md`: bốn món nữa của Bộ Cánh Mai (cần duyệt tranh trước), mua cả bộ giảm 20% (cần hàm máy chủ).

## Kính có sẵn riêng từng nhân vật (Trung chọn phương án 2, 26/12/2026)

Món Kính có sẵn (mã `kinh-basic`) giữ một mã, một tên, không cộng chỉ số; chỉ hình là theo nhân vật đang chọn, giống Mũ Basic. Gọng đen mảnh, mắt kính trong nhìn thấy mắt.

| Nhân vật | Kiểu |
|---|---|
| Moon | bầu dục |
| Trung | phi công hai cầu |
| Hân | tròn |
| Su | tròn hơi vuông |
| Lynh | đa giác |
| Hưng | chữ nhật thấp |
| Minh | vuông bo góc |
| Lan | chữ nhật rộng, gài trên mũ, mắt để trống |
| Camille | mắt mèo |
| Mr.Pick | nửa gọng trên |

- Serene, Ren, Marcus, Luiza chưa ra mắt nên mượn kiểu của người khác (`MUON` trong `kinh_basic.py`), chưa có kiểu riêng.
- **Nguồn:** tờ Gemini Pro vẽ ở `mau/kinh-basic/den-1.webp`, `den-2.webp` (`to-*.webp` là phương án 1, gọng màu, không dùng). `python3 mau/kinh-basic/cat.py <tờ> <mã,...>` cắt ra ảnh nhìn thẳng `mau/deo/kinh-basic/<mã>.png` và hình món `mau/trang-bi/kinh-basic/<mã>.png`.
- **Cỡ kính** từng người: `rong` ở `KIEU` trong `scripts/tu-do/kinh_basic.py`, dùng chung cho tranh và trong trận (riêng Lan theo cỡ mũ, xem `KINH_MU`). Su và Hân làm to thêm theo ý Trung.
- **Dựng lại:** `python3 scripts/tu-do/dung-hinh-o.py kinh-basic`, `python3 scripts/tu-do/dung-do-deo.py <mã>` (đừng chạy hai bản cùng lúc vì cùng ghi `portrait-deo.mjs`), `python3 scripts/tu-do/dung-kinh-mat.py <mã>`, `python3 scripts/tu-do/dung-kinh-mu.py` (Lan), rồi `node scripts/tai-nguyen.mjs`.
- **Trong trận** (trau chuốt 27/12/2026): `scripts/tu-do/gong_3d.py` đọc viền tròng, bề dày vành và cầu nối từ ảnh nhìn thẳng rồi dựng khối thật: vành tiết diện tròn quét theo viền, cầu, đệm mũi, đai kim loại ở bản lề, càng liền một dải thon dần, tròng hơi phồng có vệt phản chiếu. `dung-kinh-mat.py` uốn theo mặt, `dung-kinh-mu.py` uốn theo mũ của Lan. Mỗi cặp khoảng 2.500 tam giác. Màu gọng nằm trong `MAU_DAI`, độ mảnh ở `day` trong hàm `gong`.
  - `chatKinh` bật `transparent` chỉ cho `kinh-basic`; nhìn từ trên xuống thì thôi kéo kính ra trước, để gọng không hiện xuyên vành mũ. Kính bán ở Cửa hàng và World Tour giữ nguyên.
- Kiểm thử: `src/kinh-rieng.test.mjs`.

## Đổi nhân vật trong Tủ đồ, Cửa hàng (27/12/2026)

- Bấm nhân vật ngoài sảnh vào thẳng Tủ đồ. Bấm tên nhân vật vẫn mở bảng chọn.
- `site/doi-nhan-vat.mjs` gắn vào khung nhân vật của hai màn: cảm ứng thì vuốt ngang (vuốt trái là người kế tiếp), máy tính có hai nút và tên như sảnh. Người vừa chọn cũng là người ở sảnh.
- Trong Cửa hàng, món đang thử giữ nguyên khi đổi người.
- Kiểm: `node scripts/tu-do/kiem-doi-nhan-vat.mjs`.

Nơ Basic của Camille (27/12/2026): trước là nơ tím in bóng, nay là đúng chiếc nơ trắng trong tranh sảnh. Hình ô do Gemini vẽ theo tranh, nguồn `mau/mu/no-camille.webp`. Đeo hay tháo thì tranh và trận đều giữ nơ gốc.
