# Ghép kieu.css và man-hinh.js thành ../preview-04.html: python3 docs/giai-dau-2/nguon-04/dung.py
import re
from pathlib import Path
O=Path(__file__).resolve().parent;D=O.parent
fs=lambda s:re.sub(r'fs\(([\d.]+)\)',lambda m:f'calc({m[1]}px*var(--c))',s)
old=open(D/'preview-03.html',encoding='utf-8').read()
ff='\n'.join(l for l in old.splitlines() if l.startswith('@font-face'))
a=fs(open(O/'kieu.css',encoding='utf-8').read()).rstrip();b=open(O/'man-hinh.js',encoding='utf-8').read().rstrip()
open(D/'preview-04.html','w',encoding='utf-8').write(f'''<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex">
<title>PIK! Giải đấu 2.0 · Thiết kế 04</title>
<style>
{ff}
{a}
</style>
</head>
<body>
<div id="khung" data-khung></div>
<div id="muc" hidden></div>
<footer id="thanh"><a id="tr" aria-label="Màn trước">‹</a><span id="ten"></span><button type="button" id="dm">Danh mục</button><a id="sau" aria-label="Màn sau">›</a></footer>
<script>
{b}
</script>
</body>
</html>
''')
