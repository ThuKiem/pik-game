"""Ghép các ô chụp 1200x840 (mã màu ở góc dưới phải: R = tranh*10+5, G = ô*20+10, B = 123) thành tranh gốc.

Chạy: python3 scripts/ghep-o.py <thư mục ô> <số tranh> <rộng> <cao> <ra.png>
Cần: pip install opencv-python-headless numpy
"""
import glob, math, os, sys
import cv2
import numpy as np

thu_muc, so, W, H, ra = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]), sys.argv[5]
nx, ny = math.ceil((W - 10) / 1190), math.ceil((H - 10) / 830)
o, co = np.zeros((H, W, 3), np.uint8), {}
for f in sorted(glob.glob(os.path.join(thu_muc, '*.png')), key=os.path.getmtime):
    t = cv2.imread(f)
    if t is None or t.shape[0] < 836 or t.shape[1] < 1198:
        continue
    b, g, r = t[-3, -3].astype(int)
    if abs(b - 123) < 4 and abs(r - so * 10 - 5) < 4 and (g - 10) % 20 in (0, 1, 19):
        co[round((g - 10) / 20)] = t
assert len(co) == nx * ny, f'thiếu ô: có {sorted(co)}, cần {nx * ny}'
for k in sorted(co, reverse=True):               # ô trước đè ô sau, nên mã màu ở góc luôn bị ô kế bên che
    i, j = k % nx, k // nx
    x = round(i * (W - 1200) / (nx - 1)) if nx > 1 else 0
    y = round(j * (H - 840) / (ny - 1)) if ny > 1 else 0
    t = co[k][:840, :1200]
    h, w = t.shape[:2]
    a, b = (4 if i else 0), (4 if j else 0)
    c, d = (w if i == nx - 1 else w - 10), (h if j == ny - 1 else h - 10)
    o[y + b:y + d, x + a:x + c] = t[b:d, a:c]
o[-10:, -10:] = o[-20:-10, -10:]                 # góc cuối tranh còn mã màu
cv2.imwrite(ra, o)
print(ra, f'{W}x{H}', nx * ny, 'ô')
