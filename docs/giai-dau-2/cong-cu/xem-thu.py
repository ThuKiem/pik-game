# Dựng trang xem màn Giải nhóm với máy chủ giả, không gọi Supabase.
# Chạy ở gốc repo: python3 docs/giai-dau-2/cong-cu/xem-thu.py
# Tạo site/thu-giai.html. Mở site/ qua máy chủ web cục bộ rồi vào /thu-giai.html?mo=k0-1#giai-CHUAAA
# Mã giả: CHAAAA chờ máy kia, CHBBBB được hỏi xác nhận, LECHAA hai máy lệch, LAIAAA đề nghị đánh lại,
#         CHUAAA chủ giải trung lập phân xử, CHUBBB trận đã sửa có lý do. ?mo=k0-1 mở ô phân xử của trận đó.
# XÓA site/thu-giai.html trước khi commit: mọi tệp trong site/ đều được phát hành.
import pathlib
G = pathlib.Path(__file__).resolve().parents[3]
s = (G / 'site/index.html').read_text(encoding='utf-8')
gia = (pathlib.Path(__file__).parent / 'may-chu-gia.html').read_text(encoding='utf-8')
i = s.index('<head>') + 6
(G / 'site/thu-giai.html').write_text(s[:i] + gia + s[i:], encoding='utf-8')
print('Đã tạo site/thu-giai.html. Nhớ xóa trước khi commit.')
