# Đầu mới của Su

- `su-truoc.png`, `su-trai.png`, `su-sau.png`: ba góc nhìn, tạo bằng Gemini từ tranh Su trong game, đã bỏ phần áo.
- `su-dau-v1.glb`: đầu dựng bằng Tripo Smart Mesh P2.0, tài khoản gói Pro, chế độ Private, ngày 24/12/2026.
- `su-goc.glb`: mô hình Su trước khi thay đầu, để quay lui.
- `ghep.py`: ghép đầu vào thân cũ. Thân, xương và mặt nạ trang phục giữ nguyên.
- `so-sanh.jpg`: trước và sau.

Mặt được vẽ bằng nét trong `ve_mat()` trên vùng ảnh riêng (512 hàng dưới của ảnh 1024×1536), nên mắt nét hơn ảnh Tripo.
`OFF[2]` là vị trí trước sau của đầu. Số này giữ tâm khung bao như bản cũ, nếu đổi thì phải đo lại điểm chạm.
