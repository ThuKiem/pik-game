# PIK! Giải đấu — Master Plan v1.0

**Đã duyệt 4 quyết định · 24/12/2026**

Thiết kế trước khi code chức năng. Xem [trạng thái mới nhất](README.md) trước khi bắt đầu.  
Phạm vi là kế hoạch sản phẩm và kỹ thuật. Chưa cho phép thay đổi môi trường thật. Bản 1.0 của tài liệu đề xuất phát hành Giải đấu 2.0 theo từng đợt.

## 1. Mục tiêu và bốn quyết định

Một nhóm bạn có thể tạo giải, mời nhau, tìm đúng trận và chơi đến khi có kết quả đáng tin cậy. Nếu mạng gián đoạn, mỗi người biết điều gì đã được lưu và phải làm gì tiếp theo.

| Đã duyệt | Khuyến nghị | Giới hạn |
|---|---|---|
| Cúp cá nhân | Giữ Dễ, Vừa, Khó và điều kiện mở Pro | Giữ tiến trình đơn và đôi. World Tour đảm nhiệm hành trình dài |
| Trang bị | Giữ ngoại hình, tắt toàn bộ cộng chỉ số cho hai bên trong Giải nhóm | Kiểm thử cả chủ phòng, khách và trận gặp máy. Không đổi luật chế độ khác |
| Luật mặc định | Thử Nhanh 11 điểm, mỗi pha thắng được điểm, cho giải nhóm mới | Có tùy chọn Chuẩn. Công bố cách xử lý hòa cuối trận trước khi bắt đầu. Không đổi luật giải đã tạo |
| Thứ tự | Bắt đầu bằng Đợt 0, kiểm thử và sửa tính đúng đắn trước khi thay giao diện lớn | Thay đổi Supabase thật cần duyệt riêng sau khi chạy thử |

## 2. Đối chiếu ba phương án

| Chủ đề | Claude | Antigravity | Codex đề xuất sau đối chiếu |
|---|---|---|---|
| Phiên bản đầu | Vá lỗi, lịch máy chủ, xử lý gián đoạn | Thêm giao diện mới, QR, sơ đồ và phòng chờ trực tuyến | Phát hành phần tin cậy trước, sau đó thêm luồng tạo nhanh trong cùng 2.0 |
| Màn chính | Xếp nội dung theo trạng thái | Hai thẻ và khối Trận của bạn | Hai thẻ Giải nhóm và Cúp cá nhân. Hiện hành động tiếp theo lên đầu. Ẩn mục chưa có dữ liệu |
| Thời lượng | Luật Nhanh, thử chạm 7 | Rally 11, có thể thêm 7 | Thử 11 trước. Chỉ thêm 7 nếu dữ liệu chơi thật cho thấy cần rút ngắn |
| Đồng bộ | Hỏi định kỳ | Realtime cho phòng chờ | Tải bản mới khi mở lại hoặc thao tác, hỏi định kỳ khi đang xem. Thử Realtime nếu độ trễ chưa đạt |
| Kết quả | Hai báo cáo, có thể chốt sau 60 giây nếu chỉ một bên gửi | Hai máy cùng báo, máy chủ xác thực | Không coi im lặng là đồng ý. Hết thời hạn phải chuyển sang trạng thái có người xử lý |
| Lý do quay lại | Cúp truyền tay và phân hạng | Tái đấu, ảnh chia sẻ, lịch sử đối đầu | Tái đấu trước, giữ lịch sử giải cũ riêng. Đo nhu cầu trước khi thêm cúp truyền tay |
| Đánh đôi | Americano nhập tay ngoài sân | Americano/Mexicano trực tuyến sau khi có 2v2 | Tách nhu cầu ghi điểm ngoài sân khỏi thi đấu trực tuyến. Cả hai nằm ngoài 2.0 |

Codex rút lại đề xuất ban đầu về năm cấp cúp, bốn ô ngang hàng và mở rộng lên 32 người trong bản đầu. Các đề xuất này trùng vai trò World Tour hoặc tăng khối lượng vận hành trước khi giải nhỏ hoạt động ổn định.

## 3. Kiểm chứng phiên bản

Antigravity đọc v.141 tại 3bdf9bb và các nhánh liên quan. Claude báo cáo đã thử v.264 tại f879259. Codex đọc nhánh main ghi v.265 tại thời điểm tổng hợp. Các liên kết main có thể dịch dòng khi mã thay đổi. Khi bắt đầu, ghi lại commit chính xác dùng để kiểm thử.

| Quan sát trong mã v.265 | Hành động cần làm |
|---|---|
| [gt_start](https://github.com/ThuKiem/pik-game/blob/main/supabase/giai-nhom.sql#L121-L149) dùng số ghế lớn nhất cộng một. Người ở giữa rời sảnh có thể để lại khoảng trống | Kiểm tra tập ghế còn tham gia, kể cả máy, mỗi ghế xuất hiện đúng một lần. Thử cả rời ghế cuối và ghế giữa |
| [gt_report](https://github.com/ThuKiem/pik-game/blob/main/supabase/giai-nhom.sql#L154-L178) dùng người vô địch do trình duyệt gửi | Máy chủ giữ lịch hợp lệ và tự xác định khi nào giải kết thúc. Kiểm tra cả đường ghi của phiên bản cũ |
| [Kết thúc trận](https://github.com/ThuKiem/pik-game/blob/main/site/index.html#L5875-L5880) chỉ để chủ phòng gửi | Cho hai máy báo độc lập, cùng quy ước thứ tự hai bên |
| [Ghép kết quả](https://github.com/ThuKiem/pik-game/blob/main/site/index.html#L5578-L5585) không đối chiếu đủ hai ghế | Khi sửa vòng trước, không gán tỷ số cũ cho cặp mới. Nếu trận sau đã bắt đầu, dừng sửa tự động |
| [Mã lưu cúp](https://github.com/ThuKiem/pik-game/blob/main/site/index.html#L4005) dùng dmid, [mã sảnh](https://github.com/ThuKiem/pik-game/blob/main/site/sanh-sport.mjs#L50-L62) tìm mid:d | Dùng chung hàm tạo khóa, kiểm tra đọc dữ liệu cũ ở cả ba mức |
| [Luật và sân](https://github.com/ThuKiem/pik-game/blob/main/site/index.html#L5830-L5831) đặt luật Chuẩn, lưu sân nhưng hàm khôi phục không gán lại sân | Kiểm tra toàn bộ đường thoát và trở về đúng sân đã chọn trước giải |
| [Cấu hình giải](https://github.com/ThuKiem/pik-game/blob/main/site/index.html#L5534) đã có vòng tròn, loại trực tiếp và bảng kết hợp loại | Giữ cả ba, kiểm thử thay vì phát triển lại. Thử nghiệm với 4–8 người, không hạ giới hạn hiện hữu |
| [Áp dụng trang bị](https://github.com/ThuKiem/pik-game/blob/main/site/index.html#L4665-L4699) đã xét trạng thái online và giải | Chưa đủ căn cứ kết luận chủ phòng còn được cộng chỉ số. Đổi vai chủ/khách và so giá trị thực với cùng nhân vật, khác trang bị |

Chưa xác minh SQL đang chạy trên Supabase thật, trạng thái triển khai máy chủ trận, lưu lượng, chi phí hoặc kết quả chơi qua mạng di động. 72.000 giải mô phỏng do Claude báo cáo chưa được Codex chạy lại. Không dùng con số đó làm chứng nhận cho bản mới.

## 4. Trải nghiệm người chơi

**Màn hình điện thoại khi có trận**

    ‹ Giải đấu
    [ Giải nhóm ]   Cúp cá nhân

    TRẬN CỦA BẠN
    Cúp cuối tuần · Bán kết
    Gặp Lan · Đối thủ đã sẵn sàng
    [ Vào trận ]

    [ Tạo nhanh ]   [ Nhập mã ]
    Giải đang tham gia
    Giải gần đây · Tái đấu

- Chưa tham gia giải nào thì đưa Tạo nhanh và Nhập mã lên đầu. Không hiển thị thẻ trống.
- Tạo nhanh dùng tên gợi ý, loại trực tiếp 4 người, Nhanh 11, không tự thêm máy. Nâng cao cho phép đổi trước khi tạo. Đây là cấu hình thử nghiệm đề xuất.
- Link mời mở đúng sảnh kể cả khi game đang mở. Nếu đang đấu, giữ lời mời để xem sau. Mã sai, giải đầy và giải đã kết thúc phải có thông báo riêng.
- Phòng chờ cho thấy ai sẵn sàng, ai mất mạng, còn thiếu bao nhiêu người và ai được bắt đầu. Khi chờ vòng sau, hiển thị trận quyết định đối thủ.
- Khi đã bị loại, hiển thị kết quả, nhánh còn lại và lựa chọn quay về. Tái đấu tạo giải mới và lời mời mới, không tự đăng ký lại người khác.

**Chọn thể thức cho 8 người**

| Cách chơi | Tổng trận | Mỗi người | Khi dùng |
|---|---:|---:|---|
| Loại trực tiếp | 7 | 1–3 | Muốn tìm vô địch nhanh |
| Phân hạng đầy đủ | 12 | 3 | Thử ở 2.1 nếu nhóm muốn ai cũng được chơi |
| Vòng tròn | 28 | 7 | Nhóm có nhiều thời gian |

Ba lượt phân hạng yêu cầu bốn trận song song mỗi lượt. Đo cả thời gian chờ người chậm nhất. Không cam kết 27 phút hoặc tối thiểu ba trận cho mọi thể thức.

## 5. Quy tắc kết quả và khôi phục

Máy chủ quản lý lịch, phiên bản trận, người có quyền gửi, luật điểm, kết quả chính thức và thứ hạng. Trình duyệt hiển thị lịch và gửi báo cáo. Với kết nối ngang hàng, máy chủ quản lý giải vẫn chưa thể tự xác minh mọi pha bóng. Chưa gắn phần thưởng có giá trị cạnh tranh vào kết quả này.

| Tình huống | Cách xử lý đề xuất |
|---|---|
| Hai báo cáo trùng khớp | Xác nhận đúng trận, đúng cặp, đúng luật. Ghi một lần, cập nhật vòng kế và xét kết thúc giải trong cùng giao dịch |
| Chỉ một báo cáo | Cho gửi lại. Sau mốc thử 60 giây, đối chiếu mốc điểm được hai bên xác nhận. Thiếu căn cứ thì chuyển sang chờ xử lý |
| Hai báo cáo khác nhau | Giữ cả hai, tạm dừng nhánh liên quan. Chủ giải trung lập có thể phân xử có ghi lý do. Nếu chủ giải là bên thi đấu, chuyển cho người trung lập được chỉ định hoặc hai bên cùng xác nhận phương án |
| Không giải quyết được | Sau thời hạn công bố trước, chuyển sang cần quyết định tổ chức lại hoặc hủy nhánh. Không tự gán thắng. Việc hủy có ghi lý do và thông báo cho hai bên |
| Chủ động bỏ cuộc | Hỏi xác nhận, lưu tỷ số thực và người bỏ cuộc riêng. Người bỏ cuộc có thể đang dẫn điểm |
| Một máy rớt mạng | Cho kết nối lại từ mốc đã xác nhận gồm điểm, lượt giao và vị trí cần thiết. Chỉ xử thua quá hạn khi đủ căn cứ xác định một bên vắng |
| Cả hai mất kết nối hoặc dịch vụ lỗi | Tạm dừng, không xử thua một phía. Tải lại trạng thái trước khi tiếp tục |
| Gặp máy hoặc máy gặp máy | Áp dụng đường xác nhận riêng, không đợi báo cáo từ người thứ hai. Trận toàn máy phải cho cùng kết quả khi thử lại |
| Hòa nhiều người trong vòng tròn | Công bố thứ tự xét trước giải. Đề xuất xét số trận thắng, bảng phụ giữa nhóm hòa, hiệu số toàn giải rồi trận phân hạng nếu ảnh hưởng suất đi tiếp. Không dùng số ghế làm lợi thế |

Các mốc thời gian là cấu hình thử. Chốt thời gian vào lại, xử vắng và xử tranh chấp sau thử nghiệm mạng. Đối chiếu quy tắc Sao hiện hành trước khi thay đổi, không thu hồi quyền lợi cũ.

## 6. Lộ trình và tiêu chí qua từng đợt

| Đợt | Công việc | Điều kiện qua đợt |
|---|---|---|
| 0 · P0 | Ghi phiên bản chuẩn, tái hiện lỗi, bổ sung kiểm thử SQL và logic. Sửa khóa cúp, lựa chọn giao diện, khôi phục sân và lỗi ghế trống đã xác nhận | Từng lỗi có ca kiểm tra trước và sau. Kết luận công bằng dựa trên số đo hai máy |
| 1 · P0 | Lịch và xác nhận kết quả trên máy chủ, ghi nhận hai phía, sửa kết quả có kiểm soát, tương thích dữ liệu cũ | Hai trận cuối kết thúc đồng thời vẫn chốt đúng một lần. Không gán nhầm cặp. Giải cũ hoàn tất an toàn |
| 2 · P0 | Khôi phục, bỏ cuộc, xử vắng, chuyển quyền chủ giải, báo lượt và trạng thái chờ | Không tự đánh lại từ 0–0 sau khi mất mạng. Mọi trạng thái chờ có hạn và hành động kế tiếp |
| 3 · P1 · hoàn thiện 2.0 | Hai thẻ, tạo nhanh, vào từ link, nhánh theo vòng, bảng xếp hạng gọn và tái đấu | Từ sảnh vào trận sẵn sàng bằng một lần bấm. Mục tiêu tạo mã trong 15 giây, đo riêng thời gian mời và chờ |
| 4 · 2.1 | Thử phân hạng, lịch sử nhóm, cúp truyền tay, ảnh chia sẻ, bảng tỷ số trực tiếp | Chọn theo số nhóm quay lại, tỷ lệ hoàn tất và thời gian chờ đã đo |
| Sau 2.1 | QR, Americano ngoài sân hoặc đôi bốn người thật | Chỉ mở 2v2 trực tuyến khi hạ tầng đã được kiểm chứng. Ghi điểm ngoài sân là nhánh độc lập |

**Tổ chức mã.** Tách dần phần tính lịch thuần, truy cập dữ liệu, giao diện và kết nối trận trong site/tour/. Xác định nguồn mã dùng khi phát hành trước khi tách. Không duy trì hai bản logic chỉnh tay trong src và site. Không đặt trước số file.

**Dữ liệu và quay lui.** Thử trên cơ sở dữ liệu riêng với dữ liệu mẫu. Bổ sung cấu trúc có phiên bản, giữ đường đọc giải cũ, kiểm tra đường ghi cũ không bỏ qua xác nhận mới. Bật cho nhóm nhỏ trước. Nếu phát hiện sai kết quả, dừng tạo giải mới, giữ nhật ký và kết quả đã xác nhận, quay lại giao diện tương thích. Không xóa dữ liệu giải đang chạy.

## 7. Kiểm thử trước khi mở rộng

- [ ] Chạy tối thiểu 1.000 giải mỗi thể thức hiện có. Lưu cấu hình và hạt giống để tái hiện. So lịch, thứ hạng và vô địch giữa mã tham chiếu và SQL.
- [ ] Thử rời sảnh, số người lẻ, suất miễn đấu, máy, hòa ba người, sửa vòng trước, kết quả trùng, trễ, xung đột và hai trận cuối đồng thời.
- [ ] Đổi vai chủ và khách, đổi trang bị, đối chiếu chỉ số. Thử cả trận giải gặp máy. Kiểm tra việc cộng Sao theo quy tắc được duyệt.
- [ ] Hai điện thoại trên hai mạng, Wi-Fi chuyển sang dữ liệu di động, khóa màn hình, mở lại từ Zalo, đóng trình duyệt và mất mạng cả hai phía.
- [ ] Thử nhóm thật 4 và 8 người. Đo từ tạo đến nhận mã, bắt đầu đến kết thúc, thời gian chờ, số giải hoàn thành và số trận phải can thiệp. Tách theo thể thức.
- [ ] Kiểm tra vé khách, tài khoản, giải cũ, Cúp đơn/đôi, mở Pro, World Tour, Online, Xếp hạng và Tủ đồ. Diễn tập quay lui.

Chưa chốt ngày công. Ước tính của các bên dựa trên phạm vi khác nhau. Sau Đợt 0, lập dự toán riêng cho thay đổi dữ liệu, giao diện, kiểm thử thiết bị và phát hành.

