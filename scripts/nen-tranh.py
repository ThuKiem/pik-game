"""Nén tranh đã nắn và mặt nạ vào site/san/ (bước cuối của docs/san-tranh.md).

Chạy: python3 scripts/nen-tranh.py <tranh đã nắn.png> <mặt nạ.png> <tên sân> <góc>
→ site/san/<tên>-<góc>.webp (WebP 60) và site/san/<tên>-<góc>-dong.png (16 mức mỗi kênh)
Cần: pip install pillow
"""
import os, sys
from PIL import Image

tranh, mat_na, ten, goc = sys.argv[1:5]
ra = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'site', 'san', f'{ten}-{goc}')
Image.open(tranh).convert('RGB').save(ra + '.webp', quality=60, method=6)
Image.open(mat_na).convert('RGB').point(lambda v: v // 16 * 17).save(ra + '-dong.png', optimize=True)
for t in ('.webp', '-dong.png'):
    print(f'{ten}-{goc}{t}', os.path.getsize(ra + t) // 1024, 'KB')
