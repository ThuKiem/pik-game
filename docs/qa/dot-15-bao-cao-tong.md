# Báo cáo đủ điều kiện thử người thật (§9.3)

Ngày 23/12/2026. Bắt đầu từ main v.203, đã ghép main v.220. Việc giao: [#202](https://github.com/ThuKiem/pik-game/issues/202). Bảng từng mã: [`theo-doi-fix-pik.md`](theo-doi-fix-pik.md).

**Kết luận: chưa đủ để mời người chơi ngoài. Đủ để Trung thử nội bộ trên máy thật sau khi gộp.** Còn thiếu số đo trên điện thoại, máy chủ Online thử và bằng chứng quyền tài sản.

## Theo từng nền tảng

| Nền tảng | Kết luận | Đã có | Còn thiếu |
|---|---|---|---|
| Web | Sẵn sàng thử nội bộ | 161 lượt màn không có lỗi mới, kiểm trên Windows và Linux | FPS, nhiệt, pin trên điện thoại |
| PWA | Sẵn sàng thử nội bộ | Mở lại khi mất mạng, tải lại 0,01 MB | Cài thử trên iPhone và Android thật |
| Android | Sẵn sàng thử nội bộ bằng APK thử | Cài, nâng cấp, xoay, nền, Quay lại đạt trên máy ảo Android 14 | Hai máy thật, khóa ký, tài khoản Play, 12 người thử 14 ngày |
| iOS | Chưa sẵn sàng | Dựng được, vào tới Sảnh trên máy giả lập iOS 26 | Chọn iOS tối thiểu, tài khoản Apple, iPhone thật |
| Online | Chưa sẵn sàng, đang tắt | Máy chủ 183/183, dữ liệu 89/89 trên máy thử; có tệp tắt khẩn cấp và đối soát | Máy chủ thử trên mạng, 30 trận người thật |

## Đối chiếu §9.3

| Điều kiện | Trạng thái |
|---|---|
| Hoàn tất tính năng bản ra mắt | Chưa. Online chỉ chạy trên máy thử; chưa có máy chủ kiểm nhật ký trận với AI |
| Bản dựng thử trên mọi nền tảng | Web, PWA, APK thử, iOS giả lập: có. iPhone thật: chưa |
| Luồng chính chạy xuyên suốt | Đạt trên máy và máy ảo |
| Không còn lỗi sai điểm, mất dữ liệu, sai Sao, sập trận | Không còn lỗi nào đã biết. 1.000/1.000 trận mô phỏng kết thúc đúng luật |
| Có báo cáo, giới hạn và cách khôi phục | Đạt. Mỗi PR hoàn lại được riêng, theo thứ tự ngược |

## Lỗi nặng đã tìm thấy và sửa trong đợt này

| PR | Lỗi |
|---|---|
| #204 | Bản dựng trên Windows và Linux khác nhau; công cụ cũ có thể ghi đè game |
| #206 | Đổi tài khoản giữa chừng có thể lẫn tiến độ và Sao |
| #216 | Online: đối thủ rớt mạng rồi vào lại thì máy còn lại đánh không trúng |
| #217 | Khi Lynh đã được nạp, mọi trận tính chậm khoảng 3 lần |
| #218 | Máy quá cũ đứng mãi ở "Đang tải…"; mọi APK cùng một mã bản |

## Thứ tự gộp

#204 → #206 → #207 → #208 → #209 → #210 → #211 → #212 → #213 → #214 → #215 → #216 → #217 → #218 → @@PR@@. Mỗi PR xếp trên PR trước, nên gộp lần lượt. #221 cùng sửa hàm thử `__pik.sim` với #217 nên PR gộp sau phải ghép lại chỗ đó.

## Việc còn mở

**P0:** không còn.

**Đang có người làm:** Su quá mạnh ở mức Khó, chỉnh ở #221. Nút "Mở Tủ đồ" trong cửa hàng (#220) cao 30 đến 34 px ở màn ngang, thuộc #205.

**P1, chờ Trung**

| Mã | Cần gì |
|---|---|
| M5 | Lynh: xuất lại VRoid có quyền thương mại. Bằng chứng gói trả phí Tripo. Nguồn chuyển động tennis và tiếng vỗ tay. Kho đang công khai: giữ hay đổi |
| M6 | Đóng #108 |
| H2, H7 | Đo 15 phút trên điện thoại với `?do=1` |
| H3 | Chơi khi mất mạng: đủ 11 sân hay chọn sân để tải |
| B2 | Bài Dink 5 mức Dễ: hạ từ 5 xuống 3 lần đúng |
| O1, O2 | Máy chủ thử trên mạng. Hai nhiệm vụ xếp hạng: tạm bỏ tới khi mở Online |
| D2, D8 | Mã ứng dụng, tài khoản, khóa ký, email liên hệ, duyệt quyền riêng tư |
| D3 | iOS 16.4 (đề xuất) hay 15 |
| D6 | Có đưa World Tour lên tài khoản không |

**P2, chờ Trung**

| Mã | Cần gì |
|---|---|
| G11 | Màu thanh trình duyệt: cam `#ff7a2e` hay xanh đậm |
| U2 | Giữ hay bỏ "Gợi ý lần sau" |
| H6 | Đổi tranh 11 sân sang AVIF, cần ảnh gốc 2K |
| B3 | Sao thưởng thấp hơn kế hoạch 4,5 đến 12 lần, giá thì đúng kế hoạch |
| T2 | Tiến độ còn trên máy sau khi đăng xuất sẽ vào tài khoản mới tạo tiếp theo |

## Bước tiếp theo

Bộ biểu mẫu và cách thử: [`docs/thu-nguoi-that/`](../thu-nguoi-that/README.md). Các biểu mẫu còn trống vì chưa có người thử.
