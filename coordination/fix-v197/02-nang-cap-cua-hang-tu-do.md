# PIK! | Kế hoạch nâng cấp Cửa hàng và Tủ đồ

**Mục tiêu đầu tiên** — Người chơi thử một món trên đúng nhân vật, biết mình sẽ trả bao nhiêu Sao, thuê hoặc mua một lần, mặc ngay và nhìn thấy đúng món đó trong trận. Khi mở lại trên máy khác, quyền sử dụng và bộ đang mặc vẫn đúng.

Đây là đề xuất phát triển tiếp theo sau đợt sửa lỗi. Ưu tiên hoàn tất đường đi của một món trước khi mở bán thêm. Mọi thay đổi về giá, ưu đãi, phần thưởng và phạm vi dùng đồ cần được duyệt riêng.

## 1. Những gì đã có và phần cần nối

| Mốc đối chiếu ngày 23/12/2026 | Kết quả đọc mã |
|---|---|
| [main v.197](https://github.com/ThuKiem/pik-game/tree/acfc6a6) | 30 món trong shop-catalog.mjs. Cửa hàng mở qua iframe, shop-api.mjs quản lý báo giá, giao dịch và kho. Tủ đồ trong site/index.html dùng S8, ITEMS, ô vợt, bóng, giày, áo, 3 phụ kiện, lối chơi và màu. Chưa thấy luồng ánh xạ đầy đủ mọi quyền thuê mới sang các ô này. |
| [claude/cua-hang-moi](https://github.com/ThuKiem/pik-game/tree/c1b60b68d3a17b837e48b885b8e77c87ea8c53d0) | Tách từ cb63afb v.192. Có 69 ID duy nhất, 6 tab, 4 độ hiếm, 6 ảnh WebP thay 3 PNG, lưới 3 cột điện thoại và migration mở rộng. Đối chiếu dữ liệu JS cho thấy 30 ID cũ giữ nguyên giá 7 ngày, 30 ngày và mua đứt. Cần kiểm DB thử trước khi kết luận tương thích. |
| [Bảng kiểm 69 món](03-kiem-tra-69-mon.csv) | 12 bộ và 8 đôi giày có bảng màu cho ảnh thử 2D. 49 món còn lại dùng ảnh món trong hàm preview. Chưa xác nhận biến thể 3D, đồng bộ hoặc dùng được trong trận. Điền bằng chứng từng dòng trước khi mở bán. |

**Quyết định kiến trúc đề xuất** — Tích hợp thay đổi có chọn lọc lên nhánh mới từ main mới nhất. Giữ thành quả về danh mục, bố cục và ảnh của nhánh Cửa hàng. Dùng cùng dữ liệu quyền sở hữu và cùng cách áp dụng ngoại hình cho sảnh, Cửa hàng, Tủ đồ và trận. Giữ đường quay lại giao diện cũ. Cập nhật docs/cua-hang.md vì phần mô tả chỉ xem thử đã cũ.

## 2. Thiết kế trải nghiệm

### Cửa hàng

- **Đầu trang** có Quay lại, tên màn, số Sao, đường tới Tủ đồ. Chạm số dư mở lịch sử thu chi và cách kiếm Sao. Khách thấy “Xem thử” và có thể thử đồ trước khi đăng nhập.
- **Duyệt đồ** giữ 6 tab và lối tắt Ưu đãi hôm nay. Có tìm theo tên có hoặc không dấu, lọc theo đủ Sao cho kỳ đang chọn, đang thuê, chưa sở hữu, yêu thích, độ hiếm. Mặc định nhóm cùng loại rồi xếp từ Thường đến Huyền thoại. Giữ bộ lọc và vị trí cuộn khi quay lại.
- **Thẻ món** có ảnh chuẩn, tên tối đa hai dòng, giá kèm kỳ, nhãn Đang dùng / Đang thuê / Đã có. Thể hiện độ hiếm bằng chữ và màu. Chỉ hiện nhãn Mới theo ngày phát hành đã định. Đồ đã sở hữu cho phép mở Tủ đồ thay vì mua lại.
- **Chi tiết** dùng nhân vật đang chọn, xoay và phóng to nếu có mẫu 3D. Nút so sánh Trước / Sau, đổi tay vợt, bỏ thử và xem trong sân tập. Hỗ trợ thử nhiều món khác ô cùng lúc. Hiển thị rõ “Thử màu” hoặc “Ảnh minh họa” khi chưa có mô hình thật. Chưa bán món mới nếu công dụng đã quảng bá chưa hoạt động.
- **Thanh thanh toán** có ba lựa chọn 7 ngày, 30 ngày, Vĩnh viễn. Báo giá gồm giá gốc, giảm giá, tiền thuê được tính, tổng trừ, còn lại trong ví và ngày hết hạn hoặc quyền vĩnh viễn. Không mặc định chọn gói đắt nhất. Nếu thiếu Sao, nêu phần thiếu và đường kiếm Sao. Không tự đổi kỳ hạn.
- **Sau mua** hiện “Dùng ngay”, “Mở Tủ đồ”, “Tiếp tục xem”. Chỉ thay đồ khi người chơi chọn. Nếu phải đăng nhập, trở lại đúng món và kỳ đã xem, lấy giá mới và chờ xác nhận. Không tự đặt mua khi đăng nhập xong.

### Tủ đồ

1. **Đang mặc** hiển thị nhân vật, tên, bộ đang chọn và các ô. Chạm ô lọc đúng loại. Ô trống có dấu cộng và tên. Có Tháo, Hoàn tác, Khôi phục mặc định và Lưu. Luôn phân biệt thay đổi đang thử với bộ đã lưu.
2. **Bộ sưu tập** có Tất cả, Đang dùng, Đang thuê, Sắp hết hạn, Vĩnh viễn, Hết hạn. Hiện số lượng, ngày hết hạn theo giờ Việt Nam, tiền thuê tích lũy và nút gia hạn đúng món. Đồ chưa có mở đúng trang chi tiết Cửa hàng.
3. **Bộ phối** đề xuất ba bộ lưu cho từng tay vợt. Cho đặt tên, nhân bản, đổi nhanh và xem món thiếu. Khi hết hạn chỉ thay ô bị ảnh hưởng bằng mặc định. Giữ tham chiếu để người chơi tự khôi phục sau gia hạn. Giữ 11 phối màu cũ cùng màu tự chọn.
4. **Lối chơi** giữ riêng đồ cũ có chỉ số và công tắc Đấu công bằng. Tách vợt nền đang dùng khỏi hình vợt mua bằng Sao. Hiện rõ tác dụng ở chế độ hiện tại. Mọi ngoại hình mới đều không thay đổi lực, tốc độ, tầm với, va chạm, nhịp đánh hay MMR.
5. **Chuyển màn** từ ô trống → đúng nhóm Cửa hàng → thử → mua → dùng → quay lại đúng tay vợt và ô ban đầu. Khi thoát bản thử chưa lưu, cho phép bỏ thay đổi hoặc tiếp tục sửa. Không thay bộ đã lưu do thao tác Quay lại.

### Bố cục đề xuất

| Màn | Cửa hàng | Tủ đồ |
|---|---|---|
| 320–360 px dọc | Hai cột nếu ba cột làm tên hoặc giá khó đọc. Mở chi tiết toàn màn, ghim nút chính. | Nhân vật ở trên, ô theo hàng bên dưới, danh sách cuộn. |
| 390–430 px dọc | Ba cột như nhánh mới khi đủ chỗ, thu gọn băng quảng bá khi cuộn. | Ảnh người và nhóm ô, kéo lên để duyệt đồ, luôn thấy Lưu. |
| 568×320, 844×390 | Bỏ băng quảng bá khi thiếu chỗ. Mẫu bên trái, danh sách bên phải, nút xác nhận trong vùng nhìn. | Bên trái xem người, bên phải chọn ô và món. Thanh thao tác cố định. |
| Tablet và PC | Bộ lọc, lưới và khung thử cạnh nhau khi đủ rộng. Có điều hướng bàn phím. | Khu vực bộ phối, nhân vật và danh sách, không giãn trống giữa nội dung và nút. |

Giữ phong cách Sport và CSS variables đang có. Nhãn chính từ 11 px, mục tiêu vùng chạm 44 px, kiểm tối thiểu 40 px. Kiểm khi tải chậm, ảnh lỗi, tên dài, không có kết quả, không đủ Sao, đang đồng bộ và offline. Không dùng màu làm tín hiệu duy nhất.

## 3. Phạm vi tài nguyên và trang bị

| Tab | Số món | Cách dùng và tiêu chí riêng |
|---|---:|---|
| Trang phục | 12 | Áo/quần theo bộ, giữ giày riêng. Kiểm 8 tay vợt khi chạy, xoay, lao người và giao bóng. Họa tiết quảng bá phải thấy được nếu bán dưới tên họa tiết. |
| Vợt | 12 | Thay bề mặt vợt, giữ điểm cầm, kích thước và vùng va chạm. Kiểm tay thuận và mọi góc máy. |
| Giày | 8 | Áp cả hai chân, tránh thay màu tất và da. Kiểm bước chạy và ánh sáng các sân. |
| Phụ kiện | 13 | 6 mũ/kính, 4 băng/quấn cán, 3 túi. Quy tắc loại trừ theo vị trí. Giữ 3 ô cũ khi chuyển dữ liệu. Túi có thể chỉ hiện ở sảnh và ra sân nếu ghi rõ trước mua. |
| Hiệu ứng | 14 | 9 món nhóm vệt bóng và 5 bóng. Phân biệt vệt bay, hiệu ứng chạm và màu bóng. Cho giảm hiệu ứng hoặc chỉ hiển thị cục bộ. Luôn thấy bóng trên nền sáng và tối. |
| Biểu cảm | 10 | 6 động tác và 4 bộ sticker. Chỉ chạy ở thời điểm hợp lệ. Hoạt ảnh giao bóng phải giữ mốc chạm bóng. Giới hạn tần suất và có tùy chọn ẩn từ đối thủ. |

Với từng ID trong CSV, ghi rõ ô, tài nguyên hiển thị, nơi dùng, ảnh hoặc clip thử, quyền khi hết hạn, kiểm đồng bộ và người duyệt. Chỉ đánh dấu Đạt khi đủ bằng chứng cho các nơi đã hứa. Nếu đã bán mà chưa đủ tài nguyên, giữ quyền và tiến độ, ưu tiên hoàn thiện, thống kê người bị ảnh hưởng để chủ dự án quyết định xử lý.

## 4. Dữ liệu, kinh tế và bảo toàn quyền lợi

- **Nguồn dữ liệu** dùng item_id ổn định. Máy chủ quyết định giá, quyền, thời hạn, ưu đãi và số dư. Máy khách ánh xạ ID sang ô, vật liệu, hình thu nhỏ, độ hiếm, biến thể và mức hỗ trợ. Không suy ID từ tên, vị trí ảnh hoặc thứ tự danh sách. Tách dữ liệu thử, bộ đang mặc và kho sở hữu.
- **Tích hợp** giữ shop-api.mjs và cơ chế kiểm UID, phiên bản kho, mã giao dịch và giá tối đa. Tạo lớp đọc chung cho dữ liệu cũ trong hồ sơ, pik_inventory và bộ đang mặc theo tài khoản/nhân vật. Không nhập quyền thuê thành quyền vĩnh viễn cũ. Kiểm quyền khi lưu bộ, vào trận và nối lại.
- **Kinh tế** giữ giá hiện hành, thuê 7/30 ngày, giới hạn cộng dồn 60 ngày và quy tắc trả đủ thành vĩnh viễn. Ưu đãi ngày 20% và gia hạn 10% không cộng dồn. Gia hạn trong 3 ngày cuối hoặc 7 ngày sau hạn theo giờ máy chủ. Đối chiếu lại với SQL đang chạy. Ví dụ Bộ Neon đêm giá 3.000 Sao, đã thuê thực trả 1.000, ưu đãi 20% thì mua đứt còn 1.400 Sao. Không trừ tiền thuê hai lần.
- **Giao dịch** khi báo giá thay đổi, hiển thị lại tổng và chờ xác nhận. Khi mất mạng sau thanh toán, tra lại trạng thái bằng mã cũ và đồng bộ ví trước khi cho thử lại. Tách giao dịch thành công khỏi lỗi trang bị. Nếu mua xong nhưng mặc lỗi, cho thử mặc lại miễn phí.
- **Đổi máy và tài khoản** không dùng phản hồi cũ để ghi đè bộ mới, không chia sẻ kho giữa khách và tài khoản. Lưu phiên bản bộ phối, phát hiện xung đột hai máy và cho chọn bản cần giữ. Đăng xuất phải dọn dữ liệu đệm riêng của người cũ khỏi giao diện.
- **Ngoại tuyến** cho xem dữ liệu đã lưu theo tài khoản, giữ đồ mặc định và đồ vĩnh viễn đã xác nhận. Khi không xác định được hiệu lực thuê, thông báo cần đồng bộ, dùng tạm mẫu mặc định. Khóa thanh toán khi mất mạng. Nếu hết hạn giữa trận, giữ hình tới hết trận cho ổn định, kiểm lại trước trận mới. Không tự gia hạn.
- **Cập nhật 30 → 69** chạy migration hai lần trên DB thử có đồ cũ, quà, món hết hạn và giao dịch chờ. So quyền, giá, số dư, lịch sử trước/sau. Thử máy khách cũ với máy chủ mới và ngược lại. Kiểm 5 ưu đãi khác nhau mỗi ngày, đúng mốc 0 giờ Việt Nam, kể cả khi ẩn món. Tránh lệ thuộc số thứ tự có khoảng trống.
- **Quay lui** tách công tắc danh mục, mua mới và trang bị. Không đưa ràng buộc tab về 0–1 khi còn bản ghi tab 2–5, kể cả bản ghi đã ngừng bán. Thử phục hồi bằng cách lùi giao diện, ngừng bán ID mới nhưng vẫn cho dùng quyền đã cấp. Không xóa dòng có tham chiếu giao dịch.

## 5. Thứ tự phát triển và nghiệm thu

| Đợt | Phụ trách chính | Đầu ra và điều kiện chuyển tiếp | Ước lượng |
|---|---|---|---|
| CH0 | Tích hợp + QA | So nhánh, khóa danh mục, chụp mốc 7 cỡ, rà 69 dòng và lập danh sách thiếu. Bản thử giữ Dink, World Tour, 11 phối màu và quyền cũ. | 1–2 ngày công |
| CH1 | Máy chủ + dữ liệu | Kho chung, thử migration, kiểm giá, thời hạn, chống trừ lặp và quay lui. Tài khoản mẫu có đủ mọi trạng thái. | 3–5 ngày công |
| CH2 | Giao diện + 3D | Làm trọn luồng Bộ Neon đêm trên 8 nhân vật từ thử tới mặc, vào trận, đổi máy và hết hạn. Chỉ nhân rộng khi luồng này đạt. | 3–5 ngày công |
| CH3 | Giao diện | Hoàn thiện hai màn, lọc, so sánh, bộ phối, trạng thái lỗi, chuyển qua lại và hỗ trợ bàn phím. Kiểm đủ 7 cỡ. | 4–6 ngày công |
| CH4 | Đồ họa + gameplay | Thử một mẫu mỗi nhóm còn lại. Ưu tiên 30 món cũ, sau đó 39 món mới theo lô. Kiểm ngân sách hình ảnh, hoạt ảnh, va chạm và tốc độ từng lô. | Chốt sau khi đo mẫu từng nhóm |
| CH5 | QA + vận hành | Thử nâng cấp, mạng, đồng bộ, hiệu năng, kiểm đủ CSV, chạy thử quay lui và lập báo cáo sẵn sàng phát hành. | 3–5 ngày công |

Tổng phần đã ước lượng **14–23 ngày công**, chưa gồm CH4, thời gian duyệt hình, chờ thiết bị và sửa lỗi phát sinh. Không lấy số này làm lịch phát hành 69 món. Ghi công thực tế trên từng mẫu CH4 rồi nhân theo số tài nguyên còn thiếu.

### Ca kiểm bắt buộc

| Mã | Tình huống | Kết quả đạt |
|---|---|---|
| QA01 | Khách thử, đổi người, quay lại, đăng nhập | Không mất món đang xem, không ghi quyền thử, không tự mua. |
| QA02 | Thuê → gia hạn → mua đứt, sát mốc 60 ngày và đổi ngày | Báo giá khớp sổ cái, không thu vượt phần thiếu, đúng ngày hết hạn. |
| QA03 | Bấm hai lần, mất phản hồi, tải lại, hai máy cùng mua | Không trừ lặp một giao dịch, không âm ví, không cấp chéo tài khoản. |
| QA04 | Quà trùng, đồ vĩnh viễn, món hết hạn, 30 → 69 → quay lui | Không mất quyền, bộ phối, tiền thuê tích lũy hoặc dữ liệu cũ. |
| QA05 | Đổi 8 tay vợt, lưu bộ, bỏ thử, mặc vào trận đơn và đôi | Ngoại hình đúng nơi đã mô tả. Mọi chỉ số và kết quả mô phỏng cùng đầu vào giữ nguyên khi chỉ đổi ngoại hình. |
| QA06 | Mở/đóng hai màn 20 lần, đổi nhanh, mất mạng, thiếu ảnh | Không dùng nhầm mẫu cũ, không tích lũy bộ vẽ, bộ nhớ ổn định sau khởi động, có ảnh thay thế. |
| QA07 | Máy thật, PWA, app, 7 cỡ và mạng di động | Không che nút, không đẩy toàn bộ ảnh mới vào gói ban đầu. So FPS cùng cảnh với bộ mặc định, mục tiêu từ 50 FPS trên hai máy tầm trung. |

**Theo dõi sau thử** — Đo tỷ lệ xem → thử → nhận báo giá → mua thành công → dùng ngay → vào trận có mặc, thời gian từ mua tới mặc, tỷ lệ gia hạn trên món đủ thời gian và lỗi theo mã. Tách khách, tài khoản, lỗi mạng và người thiếu Sao. Không thu thông tin đăng nhập. Nếu có trừ sai, mất quyền hoặc giao dịch không đối soát được, ngừng nhận giao dịch mới ở phần bị ảnh hưởng và giữ quyền đã cấp.
