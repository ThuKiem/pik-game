# Dựng site/xem-wt: màn World Tour thật (CSS và mã đang có trong site/) ở nhiều cỡ màn cùng lúc, không cần WebGL.
# Tiến trình do lõi thật tính, chỉ nằm trong bộ nhớ: không đọc hay ghi hồ sơ người chơi.
# Chạy tại gốc kho mã:  python3 scripts/world-tour/xem/dung.py [mã-commit-cũ]
#   có mã commit cũ thì dựng thêm bản cũ để so sánh (thêm "~cu" vào tên màn).
# Mở /xem-wt/?o=ban-do-844x390,phong-568x320:tai . Xem README.md cùng thư mục. XÓA site/xem-wt trước khi mở PR.
import pathlib, re, shutil, subprocess, sys
here, out, site = pathlib.Path(__file__).parent, pathlib.Path('site/xem-wt'), pathlib.Path('site')
shutil.rmtree(out, ignore_errors=True); out.mkdir()
for f in ('index.html', 'khung.mjs', 'tran.html'): shutil.copy(here / f, out / f)
shutil.copy('scripts/qa/do-man.mjs', out / 'do-man.mjs')
def khung(html, ten, css, ui):
    dau = html[:html.index('</head>')] if '</head>' in html else html[:html.index('<link rel="stylesheet" href="fitting.css">') + 60]
    tinh = re.findall(r'<style>(.*?)</style>', dau, re.S)[0]
    link = '\n'.join(re.findall(r'<link rel="stylesheet" href="[^"]+">', dau))
    chen = '\n'.join(s for s in re.findall(r"insertAdjacentHTML\('beforeend',`<style>(.*?)</style>`", html, re.S) if '${' not in s)
    a = html.index('const tiLe='); b = html.index('const do_=', a)
    (out / ten).write_text(f'''<!doctype html><html lang="vi"><meta charset="utf-8"><base href="/"><meta name="robots" content="noindex">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<style>{tinh}</style>{link}<style>{chen}</style><link rel="stylesheet" href="{css}"><body>
<script>{{const R=document.documentElement,H=document.createElement('i');{html[a:b]};phong();addEventListener('resize',phong)}}</script>
<script type="module">import {{chay}} from '/xem-wt/khung.mjs';chay('{ui}')</script></body></html>''', encoding='utf-8')
khung((site / 'index.html').read_text('utf-8'), 'moi.html', 'world-tour-ui.css', '/world-tour-ui.mjs')
if len(sys.argv) > 1:
    cu = lambda f: subprocess.check_output(['git', 'show', f'{sys.argv[1]}:site/{f}'], text=True)
    (out / 'cu.css').write_text(cu('world-tour-ui.css').replace('url(san/', 'url(/san/'), 'utf-8')
    (out / 'cu.mjs').write_text(cu('world-tour-ui.mjs').replace("'san/", "'/san/").replace('url(san/', 'url(/san/').replace('"san/', '"/san/'), 'utf-8')
    khung(cu('index.html'), 'cu.html', '/xem-wt/cu.css', '/xem-wt/cu.mjs')
