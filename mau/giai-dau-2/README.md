# Tranh Giải đấu 2.0

Vẽ bằng Gemini Pro, tài khoản của Trung, ngày 25/12/2026, theo yêu cầu "chỗ nào còn chưa có ảnh đẹp thì vẽ lại". Chỉ mô tả bằng chữ, không đưa ảnh của người khác làm mẫu. Tỷ lệ 16:9 (nền dọc 9:16), cỡ 2K.

| Tệp | Dùng ở |
|---|---|
| `cup-dong`, `cup-bac`, `cup-vang` | Cúp cá nhân ba mức, chưa tham gia giải, giải đã kết thúc |
| `cup-pro` | Để dành cho mức Pro, chưa gắn vào màn nào |
| `san-dem`, `san-chung-ket` | Nền thẻ đối đầu, trận thường và Chung kết, Vô địch; `san-dem` còn là nền màn ngang |
| `nen-doc` | Nền màn dọc |
| `thu` | Gửi lời mời |
| `dien-thoai` | Không tải được giải, mất mạng giữa trận |
| `ve-rach` | Mã sai |
| `ghe` | Giải đã đủ người |
| `coi` | Giải đã bắt đầu, giải bị hủy, chủ giải quyết định |
| `dong-ho` | Chờ máy kia xác nhận |
| `khan` | Được miễn vòng đầu, thua và còn theo dõi giải |
| `xuc-xac` | Ô sân Ngẫu nhiên |

Hình ở đây là bản lớn đã tách nền, chụp từ trình duyệt ở gần cỡ gốc, không phải tệp tải gốc. Dấu sao của Gemini đã xóa khỏi ba nền sân; các món cắt rời không dính dấu này. `tach.py` tách nền món mới và nén sang `docs/giai-dau-2/tranh`.

Lưu ý khi vẽ thêm: Gemini hay vẽ sân có hai đường biên mỗi bên như sân tennis. Phải ghi rõ "one plain rectangle, only two outer sidelines, no alleys", dải kitchen rộng hết sân.

Khi đưa vào game thì ghi thêm nhóm này vào `docs/tai-san.json`.

Mô tả chung: `Polished anime game art, thin dark navy outlines, crisp cel shading, bright highlights … plain solid magenta background, no shadow, no glow, no text.`
