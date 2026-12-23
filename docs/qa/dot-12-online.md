# Đợt 12 · O1, O2: Online 1v1, 2v2

Chạy trên máy thử: máy chủ Colyseus thật qua WebSocket, Postgres 16 trống với đủ migration. Không đụng Supabase thật. Online vẫn tắt với người chơi.

## Đối chiếu Master Plan §4

| Chế độ | Trạng thái | Ghi chú |
|---|---|---|
| Chơi với AI, đánh giải, Học viện | Đang bật |  |
| Phòng 1v1 qua link | Đang bật | Hai máy nối thẳng, không thưởng |
| Xếp hạng 1v1: MMR, 6 bậc, bot sau 25 giây | Chỉ chạy máy thử | Có đủ mùa, chốt mùa. Sau trận quay lại hàng chờ, chưa có nút tái đấu cùng đối thủ |
| 2v2 ghép ngẫu nhiên, lập đội bằng mã, ping, bot thay, vào lại | Chỉ chạy máy thử |  |
| 2v2 phòng riêng, đấu lại | Chỉ chạy máy thử | Không MMR, không Sao |
| Nhiệm vụ, quà 7 ngày, Pickle Pass | Mã xong, đã kiểm trên DB thử | Pass cần mở mùa trước. Chưa kiểm được trên máy chủ thật đang có migration nào |
| Kiểm nhật ký trận với AI trên máy chủ | Thiếu | Kế hoạch §4.1 có nêu. Nay chỉ có trần Sao |
| Giải online, Club Wars, mini-game | Chưa làm | Theo kế hoạch là sau ra mắt |

## Ghép trận: cần bao nhiêu người

Đo bằng đúng lớp ghép của máy chủ, 6 giờ giả lập mỗi dòng, MMR lệch chuẩn 250 (`node packages/server/scripts/do-ghep.mjs`). Mỗi người vào hàng tính là một lượt.

| Người vào hàng mỗi phút | 1v1 gặp người thật | 1v1 chờ giữa / 95% | 1v1 lệch MMR giữa / 95% | 2v2 đủ 4 người | 2v2 có người thật khác | 2v2 chờ giữa / 95% |
|---|---|---|---|---|---|---|
| 1 | 24% | 25 / 25 giây | 93 / 236 | 0% | 28% | 25 / 25 giây |
| 3 | 50% | 25 / 25 giây | 79 / 212 | 0% | 58% | 20 / 25 giây |
| 6 | 69% | 13 / 25 giây | 63 / 195 | 6% | 76% | 20 / 25 giây |
| 12 | 84% | 7 / 25 giây | 60 / 170 | 15% | 89% | 14 / 25 giây |
| 30 | 95% | 2 / 24 giây | 51 / 127 | 45% | 97% | 8 / 20 giây |
| 60 | 98% | 1 / 15 giây | 49 / 97 | 68% | 99% | 5 / 20 giây |

- Mục tiêu chờ dưới 30 giây đạt ở mọi mức, nhờ bot. Vì vậy khi thử người thật phải xem riêng tỷ lệ gặp người.
- Với beta 50 người, chơi rải cả ngày thì phần lớn trận hạng là gặp bot. Nên hẹn khung giờ chung.
- 2v2 đủ 4 người thật cần rất đông. Lúc đầu nên mời đội qua mã phòng.

| Số trận mỗi người | Tương quan MMR với tay nghề thật | Sai số giữa |
|---|---|---|
| 10 | 0,84 | 134 |
| 20 | 0,92 | 110 |
| 30 | 0,94 | 110 |
| 50 | 0,96 | 89 |
| 100 | 0,97 | 59 |

Thứ hạng khá đúng sau khoảng 20 trận. Đây là mô hình, chưa phải người thật.

## Kiểm thử

| Nội dung | Kết quả |
|---|---|
| Máy chủ: ghép, bot, mất mạng, vào lại, bỏ trận, tái ghép, ghi một lần, phòng riêng, ping | 183/183 |
| Kết quả trận khớp MMR, Sao, nhiệm vụ, XP Pass: 113 trận trọng tài, 240 lần ghi, có ghi trùng và ghi cùng lúc | đạt |
| Toàn bộ kiểm thử DB, gồm tắt khẩn cấp và đối soát | 89/89 |

Bước kết quả trận nay chạy cả trên CI (`kiem-xep-hang.yml`), trước đây chỉ chạy tay.

## Tắt khẩn cấp và đối soát

1. Chạy `supabase/tat-online.sql`: ngừng cấp vé, không ai vào hàng mới. Trận đang đánh vẫn xong và được ghi. Ví, đồ, MMR giữ nguyên.
2. Chờ khoảng 15 phút cho trận cuối xong rồi mới tắt máy chủ trận. Tắt ngay thì trận đang đánh mất kết quả.
3. Chạy `supabase/doi-soat.sql` (chỉ đọc): 10 dòng kiểm phải bằng 0, kèm số trận tách riêng trận có bot. Đã thử sửa sai ví và MMR, tệp báo đúng dòng.
4. Mở lại bằng `supabase/mo-online.sql`.

Bốn khóa đang giữ Online tắt: chưa có máy chủ trận; `PIK_ENV=production` luôn tắt; game chỉ biết địa chỉ máy thử; trang chính và app luôn trả về địa chỉ rỗng.

## Lỗi tìm thấy và đã sửa

**Đối thủ rớt mạng rồi vào lại, máy còn lại đánh không trúng.** Máy chủ đứng đồng hồ lúc tạm dừng, còn máy người chơi vẫn chạy tiếp. Lúc trận chạy lại, giờ của máy lệch theo thời gian dừng, tới 8 giây khi mạng chậm hơn đầu trận, nên máy chủ từ chối cú đánh vì "từ tương lai". Có ở cả 1v1 và 2v2.

- Đây là nguyên nhân kiểm thử `may-chu` "rớt mạng giữa trận" lúc đạt lúc hỏng. Trước đây bị coi là do máy chậm.
- Sửa ở `site/index.html` (`svxCore`) và `site/doi/court.mjs`: lấy lại giờ ngay khi trận chạy tiếp; mạng chậm hẳn đi thì vẫn nhận mẫu đo mới.
- Năm kiểm thử `src/dong-ho-tran.test.mjs`: mã cũ hỏng bốn, mã mới đạt cả năm. Ca mạng thật cũ hỏng 1/3 lần chạy riêng, nay 10/10 đạt.
- Chỉ ảnh hưởng Online, vốn đang tắt.

## Điểm phát hiện

- **Nhiệm vụ "Đánh 2 trận xếp hạng" và "Đánh 10 trận xếp hạng" không làm được khi Online tắt.** Theo vòng xoay, mỗi nhiệm vụ xuất hiện cách một ngày / cách một tuần. Đề xuất: tắt hai nhiệm vụ này tới ngày mở Online. Đổi lịch nhiệm vụ nên chờ Trung duyệt.

## Chưa kiểm

Máy chủ đặt trên mạng thật, 4G, hai điện thoại, tải nhiều phòng cùng lúc, Supabase thật.
