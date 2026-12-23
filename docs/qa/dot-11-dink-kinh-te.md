# Đợt 11 · B2, B3

## B2: sáu bài Dink × bốn mức

Người giả lập ba tay nghề (mới / khá / giỏi) tập trong lõi thật, 8 lượt mỗi ô, tổng 576 lượt. Số trong bảng là tỷ lệ đạt. Mỗi ô chỉ 8 lượt nên dùng để thấy xu hướng, không phải số chính xác.

| Bài | Dễ | Vừa | Khó | Pro |
|---|---|---|---|---|
| 1. Dink thẳng | 100% / 100% / 100% | 100% / 100% / 100% | 88% / 100% / 100% | 63% / 63% / 100% |
| 2. Dink chéo sát biên | 88% / 100% / 100% | 75% / 100% / 100% | 38% / 100% / 100% | 0% / 75% / 100% |
| 3. Giằng bóng | 100% / 100% / 100% | 75% / 100% / 100% | 75% / 100% / 100% | 25% / 75% / 100% |
| 4. Đổi hướng | 100% / 100% / 100% | 100% / 100% / 100% | 88% / 100% / 100% | 13% / 100% / 100% |
| 5. Chờ bóng cao | 13% / 100% / 100% | 0% / 100% / 100% | 0% / 50% / 100% | 0% / 38% / 88% |
| 6. Thi khoa | 100% / 100% / 100% | 50% / 88% / 100% | 25% / 75% / 100% | 0% / 88% / 100% |

- Không lượt nào kẹt hay lỗi mã. Mức cao khó hơn mức thấp, tay giỏi đạt hầu hết các bài.
- **Bài 5 "Chờ bóng cao" khó lệch:** người mới gần như không qua cả ở mức Dễ, khó hơn bài thi khoa. Lỗi chính là tấn công quá sớm và bỏ lỡ bóng cao.
- **Đề xuất, chưa đổi:** ở mức Dễ hạ từ 5 xuống 3 lần đúng, hoặc hiện nhãn "Cao!" lâu hơn. Cần Trung duyệt vì đổi độ khó.

| Ca kiểm | Kết quả |
|---|---|
| Vừa đúng ngưỡng thì đạt, thiếu một quả thì không (bài 1 đến 4, bốn mức) | đạt |
| Học lại mức dễ hơn hoặc học hỏng: huy chương, trình độ, kỷ lục không giảm | đạt |
| Thoát giữa bài: không ghi gì | đạt |
| Tải lại trang: tiến độ giữ nguyên | đạt |
| Tiến độ cũ có 12 bài lẻ: từ 2 sao thành "Đã học", chạy lại không cộng thêm | đạt |
| Chỉ dẫn sau lượt: luôn có bước kế, bài kế luôn mở được | đạt |

12 bài lẻ đã bỏ ngày 23/12 nên phần "đường vào bài đơn, đôi cũ" không còn áp dụng.

## B3: giá, trần Sao và nội dung

Kiểm trên Postgres cục bộ, không dùng Supabase thật.

| Mục | Máy chủ đang tính | Master Plan §5.3a |
|---|---|---|
| Thắng máy Dễ / Vừa / Khó / Pro | 1 / 2 / 3 / 4 Sao | 6 / 10 / 14 / 18 |
| Vô địch giải Dễ / Vừa / Khó | 5 / 10 / 15 | 60 / 120 / 180 |
| Thử thách ngày | 3 | 30 |
| Thắng / thua xếp hạng | 20 / 8 | 20 / 8 |
| Trần Sao từ trận mỗi ngày | 200, đã kiểm | 200 |

Giá 30 món: thuê 7 ngày 80 đến 350, 30 ngày 250 đến 1.000, mua đứt 750 đến 3.000. Ba nơi (danh mục, máy chủ, báo giá) khớp nhau.

**Lệch cần biết:** các nguồn chơi với máy đang trả thấp hơn kế hoạch 4,5 đến 12 lần, trong khi giá cửa hàng theo thang của kế hoạch. Online đang tắt trên bản chính nên người chơi thắng 7 trận mức Vừa mỗi ngày chỉ được 14 Sao từ trận, phải khoảng 25 ngày mới thuê được bộ đồ 350 Sao trong 7 ngày. Chưa đổi số nào.

**Trung chọn một:** nâng thưởng theo kế hoạch, hạ giá, hoặc giữ cửa hàng ở chế độ xem thử tới khi bật Online.

### Quà thuê sau thắng đầu (đề xuất, chưa bật)

- Sau trận thắng máy đầu tiên của tài khoản, tặng thuê 7 ngày một món giá 120 đến 200 Sao.
- Máy chủ ghi khóa `gift:first_win` cho mỗi tài khoản nên chỉ nhận một lần, kể cả gửi lại hay đổi máy.
- Hết hạn thì tự tháo đồ, tiền thuê tính là 0 để không cộng vào phần mua đứt.
- Cần thêm một hàm và một migration. Chỉ làm khi Trung duyệt.

### Nội dung còn thiếu

| Việc | Hiện có | Cần | Đề xuất làm |
|---|---|---|---|
| Khoa Học viện | 10 khoa, 60 bài | đủ | Chỉ chỉnh độ khó sau khi có người chơi thật |
| Nhân vật | 8 | 10 | 2 nhân vật, mỗi mùa một; mỗi nhân vật khoảng 1 tuần gồm mô hình, xương, ảnh, chỉ số, mô phỏng |
| Mẫu VRoid | 1 (Lynh) | 5 | Làm sau khi có quyền thương mại cho mẫu đầu ([đợt 03](dot-03-quyen-108.md)) |
| Trang phục 3D | thử màu 2D | theo 69 món | Codex phụ trách ở #205 |

Trước khi thay mẫu: giữ mã nhân vật cũ, kiểm khớp 6 cú đánh và động tác giao, ghi quyền vào `docs/tai-san.json`.

**Quay lui:** revert PR. Đợt này chỉ thêm kiểm thử và tài liệu.
