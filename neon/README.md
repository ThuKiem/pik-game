# PIK! · Neon đêm · #205

Bản duyệt độc lập cho `bo-neon-dem`, dựa trên main 49af7f5. Từ thư mục gốc chạy

```sh
node neon/build.cjs Neon-dem.html
```

Mở tệp bằng Chrome hoặc Edge có WebGL 2. Không đưa HTML này vào site. Nó chứa cả tám mô hình và thư viện để duyệt không cần mạng. Không thay đổi giao dịch, giá, tiến độ, trạng thái tủ đồ hay game đang chạy.

## Kiểm tra

- Chọn Moon, Trung, Hân, Su, Lynh, Hưng, Minh và Lan. Đối chiếu trang phục gốc, hai bên sườn, góc trước và sau. Số lưng 01–08 là đề xuất mỹ thuật.
- Chọn sẵn sàng, chạy, thuận tay, trái tay, đập bóng. Tạm dừng, kéo thanh thời gian, xem điểm chạm. Quan sát nách, cổ, lai áo và gấu váy. Kiểm lại với vợt, giày và phụ kiện mặc định.
- Mã dựng dùng trực tiếp buildChar, makeAthlete, sync, clips.json và thư viện hiện tại của game. Bộ dựng lấy các đoạn theo mốc trong site/index.html, cần kiểm lại khi cấu trúc file đổi.
- Tệp site/neon-dem.mjs dùng lớp vải SkinnedMesh dùng chung dữ liệu đỉnh và khung xương, chỉ mục tam giác riêng, shader vẽ trên tọa độ dáng nghỉ. Hai váy có độ xòe riêng. Vùng vải vẫn phụ thuộc vào phom và ảnh vật liệu gốc. Chưa có thân nền tách rời, chưa hỗ trợ đổi tùy ý kiểu tay áo. Các mép mảnh có thể lộ màu cũ khi phóng to.
- Gọi neon(c,true) sau buildChar, neon(c,false) để ẩn trên cùng nhân vật. Mỗi nhân vật chỉ khởi tạo một lớp. Khi tích hợp thật cần gắn quyền kho, kiểm ngày hết hạn, cập nhật danh sách offline, kiểm bóng đổ, kiểm PWA/APK và đo chi phí lớp vẽ bổ sung trong trận đôi. Chưa gắn vào bản phát hành.

## Hướng thay mô hình nhẹ

Đo tại 49af7f5, 7 GLB có 17.873–19.848 tam giác mỗi người, Lynh dùng VRM có 49.914. Tổng 8 tệp khoảng 12,23 MiB. Đây là số trên đĩa, chưa phải bộ nhớ GPU.

Thử Lynh trước. Giữ vóc dáng, đường tóc, mặt và bảng màu theo tranh Sport. Tách thân, tóc, trang phục, điểm neo vợt và phụ kiện. Tái sử dụng tên xương và tư thế chuẩn để kiểm lại retarget. Không đổi chiều cao, tầm với, điểm chạm hoặc hitbox. Gộp vùng màu và độ sáng nếp vải trong atlas, dùng mảng tóc lớn và bóng toon. Kiểm viền tóc và nét mặt ở đúng góc camera thi đấu.

Mục tiêu thử nghiệm là 12–16 nghìn tam giác ở phòng thử, 6–9 nghìn trong trận, tệp thi đấu tối đa 1,5 MiB mỗi người. Tải mức chi tiết cao khi cần, không tải cả hai mức ngay đầu. So sánh với bản cũ trên cùng hai điện thoại, sân và trận đôi. Đo thời gian vào trận, RAM, bộ nhớ GPU, draw calls, thời gian khung hình p95, FPS ổn định và tỷ lệ rơi khung. Chỉ thay đồng loạt sau khi duyệt ngoại hình và đo đạt.
