"""Mặt nạ chuyển động cho nền tranh của sân (site/san-tranh.mjs): đỏ = lá, lục = mặt nước, lam = khán giả.

Chạy: python3 scripts/tranh-mat-na.py <tranh.png> <mat-na.png> <vung.json>
vung.json (điểm ảnh của tranh): {"la_duoi": hàng thấp nhất của tán lá, "nuoc": [đa giác...], "khan_gia": [đa giác...]}
Trong mỗi vùng, màu quyết định điểm nào được động: lá xanh; nước xanh lam; khán giả là phần không phải gỗ, cỏ hay biển.
Cần: pip install opencv-python-headless numpy
"""
import json, sys
import cv2
import numpy as np

src, out, cfg = sys.argv[1:4]
cfg = json.load(open(cfg))
im = cv2.imread(src)
h, w = im.shape[:2]
hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
H, S, V = [hsv[..., i].astype(int) for i in range(3)]


def vung(polys):
    m = np.zeros((h, w), np.uint8)
    for p in polys:
        cv2.fillPoly(m, [np.array(p, np.int32)], 255)
    return m > 0


def mem(m, dong, no, nhoe):
    k = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))
    m = cv2.morphologyEx(m.astype(np.uint8) * 255, cv2.MORPH_CLOSE, k(dong))
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, k(9))
    return cv2.GaussianBlur(cv2.dilate(m, k(no)), (0, 0), nhoe)


y = np.arange(h)[:, None]
la = (H > 28) & (H < 90) & (S > 60) & (y < cfg['la_duoi'])
nuoc = vung(cfg.get('nuoc', [])) & (H > 60) & (H < 125) & (S > 40)
go = (H < 26) & (S > 55) & (V < 190)
nen = (H > 33) & (H < 100) & (S > 60)
nguoi = vung(cfg.get('khan_gia', [])) & ~go & ~nen
R = mem(la, 15, 9, 10).astype(float)
R *= np.clip((cfg['la_duoi'] - y) / 60, 0, 1)
m = np.dstack([mem(nguoi, 21, 13, 6), mem(nuoc, 9, 3, 4), R.astype(np.uint8)])
cv2.imwrite(out, cv2.resize(m, (w // 4, h // 4), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_PNG_COMPRESSION, 9])
