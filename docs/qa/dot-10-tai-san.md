# Đợt 10 · H3

**Mặc định không đổi:** bản đã cài vẫn tải đủ 11 sân, 51 MB. Bản thử tải từng phần chỉ hiện khi mở game một lần với `?thu=san` (tắt bằng `?thu=0`).

## Bản thử hoạt động thế nào

- Cài đặt, Camera và hiển thị có nút "Sân chơi offline": đủ 11 sân, hoặc chỉ sân hay chơi.
- Sân hay chơi gồm Công viên, sân đang chọn và sân của chặng World Tour kế tiếp. Chọn sân nào thì sân đó được tải thêm.
- Có nút tải tất cả, ghi số MB còn thiếu. Danh sách sân ghi rõ sân chưa tải.
- Có mạng: sân chưa tải tự tải khi vào. Mất mạng: sân đó hiện cảnh 3D đơn giản, trận vẫn chơi được.
- Mọi tệp không phải tranh sân vẫn bắt buộc đủ rồi mới chuyển phiên bản.

| Cách | Tải khi cài |
|---|---|
| Đủ 11 sân (đang dùng) | 51,0 MB |
| 3 sân | khoảng 30,6 MB |
| Chỉ Công viên | 25,5 MB |

## Đã thử (6 kiểm thử mới, chạy trên service worker thật trong môi trường giả lập)

| Ca | Kết quả |
|---|---|
| Không bật | tải đủ như cũ |
| Cài mới, chọn sân, tải thêm, tải hết | đạt |
| Nâng cấp bản mới | sân đã tải được cập nhật theo, không mất |
| Mất mạng giữa lúc tải, hết dung lượng | giữ bản cũ, mở lại làm tiếp |
| Hai tab khác phiên bản | mỗi tab nhận đúng tranh của bản mình |
| Tệp bắt buộc thiếu trên máy chủ | không chuyển bản |
| Ghim tab, bfcache | các kiểm thử cũ vẫn đạt |

**Chưa kiểm:** cài PWA trên điện thoại thật.

**Cần Trung chốt:** giữ cam kết đủ 11 sân, hay cho chọn. Chưa chốt thì giữ như hiện tại.

**Quay lui:** revert PR. Người đã thử thì lần mở sau tự về tải đủ.
