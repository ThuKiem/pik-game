# PIK! | Rà soát v.196 và kế hoạch sửa trên v.197

23/12/2026 · Review v.196 · [Thay đổi từ 53bcbc5 tới acfc6a6](https://github.com/ThuKiem/pik-game/compare/53bcbc5...acfc6a6) · [Master Plan §9](https://github.com/ThuKiem/pik-game/blob/acfc6a65d000d9f5bc6b8d8434967de8cfb00044/docs/master-plan-v2.2.md)

**Khuyến nghị bắt đầu bằng ba việc** — chuẩn hóa bản kiểm Windows, gỡ hướng dẫn ghép mã cũ và tái hiện lỗi World Tour/Học chơi. Giữ nguyên ba ảnh Cửa hàng. Chỉ tách gói sân khi đã kiểm được đường quay về phiên bản offline còn hoạt động.

## Những kết luận cần thay trong review

| Mục | Kết quả đối chiếu và tác động |
|---|---|
| H4, D5 | **Bỏ đề xuất xóa 3 PNG.** [Cửa hàng](https://github.com/ThuKiem/pik-game/blob/acfc6a65d000d9f5bc6b8d8434967de8cfb00044/site/shop/index.html#L74) ghép tên 02-trang-phuc, 03-vot-giay, 04-hieu-ung với đuôi .png trong hàm art(), dùng cho ô hàng và ảnh lớn. [Sảnh](https://github.com/ThuKiem/pik-game/blob/acfc6a65d000d9f5bc6b8d8434967de8cfb00044/site/index.html#L5209) mở trang này. Xóa có thể làm mất hình. Chỉ xem xét loại ian.glb (3.710.664 byte) và trang xem thử khỏi bản đóng gói sau khi kiểm tra. |
| H3 | [Danh sách tải trước](https://github.com/ThuKiem/pik-game/blob/acfc6a65d000d9f5bc6b8d8434967de8cfb00044/site/tai-nguyen.json) tăng từ 379 tệp / 53.281.768 byte lên **385 tệp / 53.436.466 byte**, trong đó san/ chiếm 33.768.733 byte (63,2%). [Trình tạo danh sách](https://github.com/ThuKiem/pik-game/blob/acfc6a65d000d9f5bc6b8d8434967de8cfb00044/scripts/tai-nguyen.mjs#L13) đã loại shop/, ian.glb và world-tour-preview. Dọn nhóm này tiết kiệm **0 byte** trong danh sách PWA. Tổng byte tệp khác dung lượng mạng sau nén, tải lần đầu và kích thước APK. |
| H1, H2 | [frame()](https://github.com/ThuKiem/pik-game/blob/acfc6a65d000d9f5bc6b8d8434967de8cfb00044/site/index.html#L7111) gọi cả cập nhật, camera và vẽ. Dừng cả vòng có thể ảnh hưởng trận và giao diện. [Công thức](https://github.com/ThuKiem/pik-game/blob/acfc6a65d000d9f5bc6b8d8434967de8cfb00044/site/index.html#L3341) giữ tối thiểu mức native tối đa 2× nên 3,2 triệu pixel chưa phải trần tuyệt đối. Đo trước khi đổi. |
| D7 | [may-app.js](https://github.com/ThuKiem/pik-game/blob/acfc6a65d000d9f5bc6b8d8434967de8cfb00044/site/may-app.js#L16) đã đặt địa chỉ web công khai. mpLink, gnLink và accBack dùng PUB. Chuyển sang kiểm thử mời và đăng nhập trên máy thật. [Xếp hạng](https://github.com/ThuKiem/pik-game/blob/acfc6a65d000d9f5bc6b8d8434967de8cfb00044/site/index.html#L6313) bị tắt trên tên miền chính và app. Kiểm riêng phòng bạn bè, tránh kết luận mọi chế độ mạng đều bị tắt. |
| Học viện | [#197](https://github.com/ThuKiem/pik-game/pull/197) đã có khoa Dink 6 bài, HLV và huy chương. Chuyển sang kiểm hồi quy và lập danh sách khoa tiếp theo. Thẻ cuối Học chơi vẫn nhắc “Luyện tập” ở dòng 3493. |
| M5, M6 | GitHub hiển thị kho công khai và [#108](https://github.com/ThuKiem/pik-game/pull/108) mở dạng nháp tại thời điểm rà soát. Cần so phần riêng với #112 trước khi quyết định đóng. Chưa kết luận về quyền phân phối tài sản, tài khoản nhà phát triển hay khóa ký từ việc không thấy trong kho. |
| Cân bằng | Điểm mạnh trên thanh thuộc tính và tỷ lệ ghi điểm đo hai thứ khác nhau. Số cũ của Trung, Minh, Lan và Vua bao sân chưa đủ để sửa sức mạnh. 3.000 / 200 = 15 ngày chỉ khi chạm trần mỗi ngày và chỉ tính nguồn Sao từ trận. |

### Kiểm chứng bổ sung trên Windows

Node 26.15.0, cùng commit acfc6a6. Bản Windows CRLF đạt 294/299. Ba ca giao diện đôi trong doi-court và hai ca trong sw thất bại. Bản giữ LF của Git đạt **299/299**, không bỏ qua ca nào. Đây là vấn đề tái lập kiểm thử và đóng gói theo byte. Chưa có căn cứ để ghi thành năm lỗi chơi game.

Lệnh chạy tại bản LF, xuất từ chỉ mục Git bằng core.autocrlf=false trong thư mục riêng

```powershell
node --test --test-force-exit "src/*.test.*" "packages/shared/test/*.test.mjs" "supabase/test/*.test.cjs"
```

Phạm vi gồm kiểm thử mã nguồn, lõi dùng chung và ca giả lập theo mẫu trên. Chưa chạy máy chủ Colyseus, DB tích hợp, mô phỏng mới, dựng app, kiểm mạng thật hay chụp lại 84 lượt màn. G1–G14 và số đo tải trang ban đầu là dữ liệu v.196 cần tái hiện. Không dùng FPS đồ họa phần mềm để đánh giá điện thoại.

## Danh sách thực hiện

Mỗi dòng là một nhóm việc có thể giao. Tách PR nếu thay nhiều phần độc lập. **P0** chặn thay đổi có nguy cơ mất dữ liệu hoặc chặn phát hành khi lỗi xảy ra. **P1** ưu tiên trước thử thực địa theo phạm vi đã chốt. **P2** cải thiện có thể xếp sau. Các ngưỡng thiết kế và ước lượng bên dưới là đề xuất nội bộ.

### Đợt 0 · Bảo vệ dữ liệu và thiết lập mốc đo

| Mã | Mức · phụ trách | Việc và điều kiện hoàn thành |
|---|---|---|
| M1 | P0 · Kỹ thuật | Thay chỉ dẫn ghep.py và thay_dot2.py trong README bằng quy trình sửa site/ và dựng shared. Đánh dấu bản cũ, chặn công cụ cũ ghi đè site/index.html. Thử trên bản sao, kiểm diff không mất mã. |
| T1 | P0 · CI | Quy định LF cho nguồn và tệp văn bản có trong manifest, giữ nguyên nhị phân. Sửa kiểm thử phụ thuộc xuống dòng khi phù hợp. Clone sạch Windows và Linux đều qua 299 ca hiện tại, tái tạo manifest không lệch. Giữ kiểm tra byte thực. |
| M5, M6 | P1 · Chủ dự án | Ghi quyết định công khai hay riêng tư. Lập bảng nguồn, tác giả, điều khoản, ghi công và quyền thương mại từng tài sản. Chặn phát hành tài sản chưa rõ quyền. So #108 với #112 và main, lưu phần còn thiếu trước khi đề nghị đóng. |
| M3 | P1 · Kỹ thuật | Phân loại catch rỗng, ưu tiên lỗi khởi động, lưu, ví và mạng. Ghi mã lỗi, bản dựng và bước tái hiện, giới hạn tần suất, loại token và dữ liệu cá nhân. Thử mất mạng và lỗi ghi log, game vẫn chạy. |
| T2 | P0 · Tài khoản và QA | Dùng dữ liệu thử. Đổi tài khoản khi đang mua, gửi lại sau mất mạng, bấm hai lần, thuê hết hạn, khôi phục và xóa tài khoản. Mỗi giao dịch hợp lệ chỉ trừ một lần, đúng chủ, đúng món. Thử nâng cấp v.196 lên v.197 còn tiến độ, bộ đồ và điểm cũ. |

### Đợt 1 · Người mới, bố cục và hiệu năng

| Mã | Mức · phụ trách | Việc và điều kiện hoàn thành |
|---|---|---|
| M4 | P1 · QA | Chụp 12 màn × 7 cỡ theo ma trận dưới, thêm 6 bài Dink và trạng thái trận. Lưu ảnh và số đo trước/sau. CI báo tràn ngang, chữ cắt, nút khuất, vùng chạm dưới 40 px và chữ dưới 11 px. Xử lý riêng liên kết CC BY-SA nhỏ. Xem ảnh thủ công với canvas và lớp đè. |
| G1, G2 | P1 · UI | World Tour ngang 568×320 và 844×390 hiện đủ Hà Nội, Đà Nẵng, Hội An, TP.HCM, chọn được cả 8 chặng. 320×640 không chồng logo, điểm và tab kể cả khi có nhiều chữ số. |
| G14, G13 | P1 · UI | Thêm nền cho lời dặn Học chơi, dời báo điểm khỏi người chơi và bóng. Kiểm nền sáng, tối, cả hai chiều và 1366×768. |
| G3, G4 | P1 · UI | Ghim hàng nút hoặc chia cột ngang thấp. Xong, Hướng dẫn, Chơi ngay, Đóng nhìn thấy và bấm ngay, nội dung còn cuộn được, phiên bản đọc được. |
| G5, G7, G8 | P1 · UI | Tủ đồ hiển thị tên dài đủ hai dòng và có nhãn chọn ô trống. Nhãn giao, tên, cú đánh và mô tả thiết lập đạt 11 px khi hiện. Kiểm đơn/đôi, 3/5 nút và bật/tắt phụ đề. |
| H1, H2, H7 | P1 · Đồ họa | Đếm số lần vẽ sân trong 60 giây ở sảnh tĩnh, mục tiêu 0 sau ổn định. Vẽ lại khi đổi mẫu, xoay, quay về app. Giữ hoạt ảnh đang nhìn thấy, xem máy và đồng bộ trận. Thử trần 2×, so độ rõ bóng và FPS trước/sau cùng máy. Đo lại sau 15 phút, kiểm nóng, pin và bộ nhớ. |
| G6 | P2 · UI | Bố trí lại chọn người, thiết lập, giải, Học viện và tài khoản ở 768×1024. Nút lưu sát nội dung, thẻ dễ đọc và dùng được khi xoay. |
| G9, G10, G11 | P2 · UI | Hiện tên và mũi tên rõ ở sảnh dọc. Phòng có hướng dẫn tạo, gửi, nhập mã. Nếu chọn nền xanh, đổi đồng bộ meta và manifest, kiểm sau cài lại PWA. |
| G12, U1 | P2 · UI | Hiện phím tắt khi dùng bàn phím, khôi phục nút khi chạm trên máy lai. Thử góc nhìn ngang gần hơn, chỉ nhận nếu thấy bóng và biên sân suốt pha. |
| U2 | P2 · Nội dung | Hiện lựa chọn cài đặt theo nhóm, phân biệt tên máy và nhân vật, thêm chuyển bảng A–D. Đồng bộ Học viện, Giải đấu, tên cú và phụ đề, mô tả chiêu tối đa hai dòng. Sửa metadata còn ghi 4 nhân vật và 3 mức. Lưu bảng mã truu → Trung, lyn → Hân, ian → Lynh, kens → Hưng, giữ ID cũ. Chốt giữ hay bỏ Gợi ý lần sau trước khi sửa. |

**Ma trận M4** gồm sảnh, nhân vật, thiết lập, cài đặt, tủ đồ, cửa hàng, giải đấu, học viện, thử thách, online, World Tour và tài khoản ở 320×640, 390×844, 430×932, 768×1024, 568×320, 844×390, 1366×768. Bổ sung giao bóng, giữa pha, tạm dừng, kết quả và Học chơi. Kiểm cả khi thiếu phông mạng và có vùng khuyết màn hình.

### Đợt 2 · Dung lượng, cân bằng và nội dung

| Mã | Mức · phụ trách | Việc và điều kiện hoàn thành |
|---|---|---|
| H4, D5 | P1 · Đóng gói | Sau T1, lập danh sách loại riêng cho bản phân phối. Kiểm thử đủ ba tab, ảnh lớn, thử đồ và nhân vật Lynh. So byte site/, manifest, APK trước/sau. Không xóa tài nguyên nhánh Cửa hàng đang dùng. |
| H3 | P1 · PWA | Chốt cam kết offline trước khi chia gói. Nếu phải đủ 11 sân, giữ tải đầy đủ. Nếu cho phép tải chọn lọc, có sân mặc định, sân đã chọn, chặng kế và nút tải tất cả. Hiện dung lượng, trạng thái và lựa chọn khi sân chưa tải. Kiểm cài mới, nâng cấp, hết chỗ, mất mạng giữa tải, hai tab khác phiên bản, xoay và mở lại giữa trận. Chỉ chuyển phiên bản khi đủ tệp bắt buộc. |
| H5, H6, M2 | P2 · Web | Đo dung lượng truyền, số yêu cầu và thời gian tới khi chơi được với bộ nhớ đệm trống/ấm. Thử nén một sân, so đường biên và bóng ở cả hai chiều. Chỉ tách màn ít dùng nếu có lợi, kiểm liên kết trực tiếp và offline. Mỗi lần sửa tách một mô-đun, tránh viết lại đồng loạt. |
| B1 | P1 · Gameplay | Sau khi khóa luật, chạy 960 trận (4 mức × 2 thể thức × 2 luật × 60) và 40 ca đặc biệt theo §9.2. Luân phiên 8 nhân vật, bên, giao trước, vợt, độ trễ và lao người. Lưu hạt giống, tỷ lệ điểm và thắng riêng, khoảng tin cậy, lỗi bếp, kẹt trận. Chạy cặp cùng đầu vào trước/sau. Chỉ chỉnh Trung hoặc Vua bao sân khi lệch lặp lại. |
| B2 | P1 · Học viện | Chạy 6 bài Dink ở 4 mức, thử sát ngưỡng huy chương, học lại, thoát giữa bài, tải lại và nâng cấp từ tiến độ cũ. Không hạ huy chương cao nhất. Kiểm đường vào bài đơn/đôi cũ và chỉ dẫn cuối. |
| B3 | P2 · Sản phẩm | Kiểm giá và trần Sao thực trên môi trường thử. Quà thuê sau thắng đầu chỉ thử khi được duyệt, nhận tối đa một lần. Lập lịch riêng cho khoa tiếp theo, 2 nhân vật để đủ 10, 5 mẫu VRoid và skin còn thiếu. Kiểm khớp động tác, ID và quyền sử dụng trước thay mẫu. |

### Đợt 3 · Online, ứng dụng và phát hành

| Mã | Mức · phụ trách | Việc và điều kiện hoàn thành |
|---|---|---|
| O1 | P1 · Máy chủ | Dựng môi trường thử riêng. Kiểm 1v1 MMR, mùa, ghép người, bot sau 20–30 giây, mất kết nối, tái đấu và chốt kết quả đúng một lần. Phòng riêng không cộng thưởng. Có công tắc tắt và số liệu tách bot. |
| O2 | P1 · Máy chủ và QA | Đối chiếu §4 với bản chạy thực cho đôi 4 máy, đội qua link, ghép ngẫu nhiên, ping, bot thay, vào lại, nhiệm vụ và Pickle Pass. Ghi từng mục đã bật, chỉ chạy cục bộ hay thiếu. Kiểm không lặp XP/Sao khi nối lại. Chốt phạm vi trước thử người thật. |
| D2, D8 | P1 · Chủ dự án | Chốt mã ứng dụng, tài khoản, máy dựng iOS, người giữ khóa, sao lưu và thử phục hồi. Dùng khóa thử riêng. Hoàn thiện trang quyền riêng tư, luồng xóa và hồ sơ dữ liệu theo bản thực tế. Không đưa bí mật vào Git. |
| D1, D6 | P1 · Mobile | Dựng APK thử có commit và mã phiên bản, cài mới và nâng cấp trên hai Android. Kiểm Back, nền, xoay, rung, âm thanh, đa chạm. Đối chiếu từng trường đồng bộ khách → tài khoản → app. Cảnh báo dữ liệu chỉ lưu tại máy, không hứa đăng nhập khôi phục hết. |
| D3, D4 | P1 · iOS | Dự án đặt 15.0. Thử importmap và WebGL trên phiên bản thấp nhất. So nâng mốc lên 16.4 với đóng gói mô-đun tương thích. Kiểm phương thức đăng nhập thực trong app và quy định cửa hàng tại ngày nộp, chọn phương án phù hợp. Kiểm hủy, đăng nhập lại, liên kết và xóa tài khoản trên iPhone. |
| D7 | P1 · Mobile và mạng | Kiểm app → web, web → app cho phòng, giải và đường quay về sau xác thực. Mã đúng, không gửi localhost, thoát và nối lại được. Kiểm riêng đường về trình duyệt và việc app nhận phiên. |

## Lịch đề xuất và quyết định phát hành

1. **Hai ngày công đầu** tập trung M1, T1, đo H1/H2 và tái hiện G1/G2/G14. Ghi quyết định M5, phạm vi offline và Gợi ý lần sau. Nếu chưa chốt, giữ hành vi hiện tại.
2. **Đợt sửa đầu khoảng 4–7 ngày công tiếp theo** cho các mục P1 giao diện, kiểm thử giao dịch, đo lỗi và tối ưu vòng vẽ. Ước lượng lại sau khi có ảnh và kết quả thiết bị. Tách phần máy chủ, app, tải chọn lọc và nội dung thành các đầu việc riêng. Chưa đủ dữ liệu để hẹn ngày lên Store.
3. **Trước thử thực địa** cần bản tích hợp hoàn thành phạm vi ra mắt, báo cáo 1.000 trận, kiểm thử máy chủ và DB thử, không còn lỗi sập, mất dữ liệu, sai điểm hay sai Sao. Mọi lỗi chặn phải được sửa và chạy lại ca tái hiện.
4. **Theo §9.4** đo ít nhất hai máy tầm trung, mục tiêu 50 FPS, hướng tới 60. Thử Android và iPhone. 10 người × ít nhất 3 trận AI, mục tiêu 6/10 muốn chơi tiếp. 30 trận xếp hạng di động có tối đa 1 trận sai pha. Kiểm đôi bốn người riêng.
5. **Sau sửa thực địa** beta kín 50 người, mục tiêu D1 ≥30%, D7 ≥10%, mua ≥30%, gia hạn ≥30% trên nhóm đủ thời gian. Sau đó web 300 người, D7 ≥10%, chờ trung bình dưới 30 giây, theo dõi sập. Tách số liệu bot, đủ thời gian quan sát mới quyết định nộp Store.

**Quy tắc đóng việc** — ghi mã, người nhận, commit, máy, bước tái hiện, kỳ vọng, kết quả, ảnh/log và người kiểm lại. Nếu lỗi mới xuất hiện, tắt riêng tính năng hoặc quay lại bản đã kiểm, giữ dữ liệu và bộ nhớ đệm hợp lệ. Với giao dịch sai, dừng luồng bị ảnh hưởng, đối soát trước khi mở lại. Không xóa dữ liệu người chơi để xử lý lỗi nâng cấp.

