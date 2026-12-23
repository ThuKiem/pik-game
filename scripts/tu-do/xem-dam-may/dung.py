# Dựng site/xem: Tủ đồ và Cửa hàng thật, kho đồ và ví Sao giả, không cần WebGL, xem được nhiều cỡ màn cùng lúc.
# Dùng khi trình duyệt không chạy được đồ họa 3D hoặc không thu hẹp được xuống cỡ điện thoại.
# Chạy tại gốc kho mã: python3 scripts/tu-do/xem-dam-may/dung.py  rồi mở /xem/?o=tu-390x844,shop-390x844
# Tạm thời trên nhánh thử. Xóa site/xem trước khi mở PR.
import pathlib, shutil
here, out = pathlib.Path(__file__).parent, pathlib.Path('site/xem')
out.mkdir(exist_ok=True)
for f in ('gia.js', 'index.html', 'giay.html'): shutil.copy(here / f, out / f)
shutil.copy('scripts/qa/do-man.mjs', out / 'do-man.mjs')  # &do: đo lỗi như bộ QA của CI
s = pathlib.Path('site/index.html').read_text(encoding='utf-8')
i = s.index('<meta charset="utf-8">') + len('<meta charset="utf-8">')
(out / 'game.html').write_text(s[:i] + '\n<base href="/"><meta name="robots" content="noindex"><script src="/xem/gia.js"></script>' + s[i:], encoding='utf-8')
