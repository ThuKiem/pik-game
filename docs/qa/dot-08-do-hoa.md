# Đợt 08 · H1, H2, H7

## H1: bỏ vẽ sân khi không ai nhìn thấy

Đo bằng Chrome trên máy ảo, 390×844. Trước đây mọi khung đều vẽ sân.

| Tình huống | Trước | Sau |
|---|---|---|
| Sảnh đứng yên 60 giây | khung nào cũng vẽ (3.600 khung) | 0 lần |
| Tạm dừng, 5 giây | khung nào cũng vẽ | 0 lần |
| Trong trận | mọi khung | mọi khung |
| Xoay màn khi đang tạm dừng | | vẽ lại |
| Mất rồi khôi phục WebGL giữa trận | | hiện lại đúng sân |

Chỉ bỏ bước vẽ. Cập nhật trận, đồng hồ và đồng bộ vẫn chạy như cũ; trận nhiều máy không bao giờ nghỉ vẽ. Đã kiểm 10 màn kín đều che hết sân.

Sửa thêm: trước đây một khung bị lỗi thì cả game đứng, giờ khung sau vẫn chạy và lỗi vào nhật ký.

## H2: trần độ phân giải

Chưa đổi mặc định. Mở game với `?do=1&tran=2` để thử trần 2×.

| DPR 3, 390×844 | Kích thước vẽ | FPS máy ảo |
|---|---|---|
| Không trần (đang dùng) | 1170×2532 | 2,7 |
| Trần 2× | 780×1688 | 5,0 |
| Trần 1,5× | 585×1266 | 7,0 |

FPS này vẽ bằng CPU, chỉ cho thấy số điểm ảnh là phần nặng nhất. **Không dùng để kết luận cho điện thoại.** Trên ảnh chụp, vạch sân và lưới mềm đi rõ ở 1,5×, còn 2× khó phân biệt.

## H7: đo máy thật 15 phút

Mở `https://pik-game.pages.dev/?do=1` sau khi gộp, hoặc bản xem trước của PR.

1. Sạc trên 80%, rút sạc, độ sáng 50%, tắt chế độ tiết kiệm pin.
2. Bấm Đấu với máy, chọn "Xem máy đấu", để 15 phút.
3. Bấm vào ô số ở góc trái dưới để chép bảng, dán gửi lại.
4. Ghi thêm: tên máy, máy có nóng tay không, pin còn bao nhiêu.
5. Làm lại với `?do=1&tran=2` sau khi máy nguội.

| Kết luận | Điều kiện |
|---|---|
| Giữ như hiện tại | FPS phút 15 không thấp hơn phút 1 quá 10% và từ 50 trở lên |
| Đổi trần 2× | Trần 2× tăng FPS rõ mà Trung không thấy bóng mờ hơn |
| Rò bộ nhớ | Số ảnh hoặc lưới tăng đều sau mỗi trận |

**Chưa làm được:** đo điện thoại thật.

**Quay lui:** revert PR.
