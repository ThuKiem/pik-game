"""Mặt nạ chuyển động cho nền tranh của sân (site/san-tranh.mjs): đỏ = lá, lục = mặt nước, lam = khán giả.

Chạy: python3 scripts/tranh-mat-na.py <tranh.png> <mat-na.png> <vung.json> <góc>
vung.json (mẫu: scripts/vung-tranh/cong-vien.json) có một mục cho mỗi góc, tính theo điểm ảnh của tranh: {"la_duoi": hàng thấp nhất của tán lá, "la": [đa giác thêm...], "la_do": [đa giác hoa đỏ như phượng], "la_hong": [đa giác hoa hồng nhạt như anh đào], "nuoc": [đa giác...], "khan_gia": [đa giác...], "bo_da": true nếu sau lưng khán giả là nền đá}
Trong mỗi vùng, màu quyết định điểm nào được động: lá xanh; nước xanh lam; khán giả là phần không phải gỗ, cỏ hay biển.
Cần: pip install opencv-python-headless numpy
"""
import json, sys
import cv2
import numpy as np

src, out, cfg, goc = sys.argv[1:5]
cfg = json.load(open(cfg))[goc]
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
xanh = (H > 28) & (H < 90) & (S > 60)
la = xanh & (y < cfg['la_duoi'])
nuoc = vung(cfg.get('nuoc', [])) & (H > 60) & (H < 125) & (S > 40)
nuoc |= vung(cfg.get('nuoc_moi_mau', [])) & ~xanh & (V > 90)  # nước phản chiếu hoàng hôn: không lọc theo màu xanh
go = (H < 26) & (S > 60) & (V < 226)
nen = (H > 33) & (H < 100) & (S > 60)
# biển quảng cáo xanh ngọc cùng chữ trên biển thì đứng yên
bien = cv2.morphologyEx(((H > 80) & (H < 100) & (S > 110)).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((25, 25), np.uint8))
bien = cv2.morphologyEx(bien, cv2.MORPH_OPEN, np.ones((23, 23), np.uint8)) > 0
nguoi = vung(cfg.get('khan_gia', [])) & ~go & ~nen & ~bien
nguoi &= ~vung(cfg.get('dung_yen', []))  # vùng không bao giờ chuyển động: biển, hầm, trời
if cfg.get('bo_da'):  # khán giả ngồi trước nền đá sáng: đá đứng yên
    nguoi &= ~((H > 6) & (H < 34) & (S > 14) & (S < 75) & (V > 115))
R = mem(la, 15, 9, 10).astype(float)
R *= np.clip((cfg['la_duoi'] - y) / 60, 0, 1)
R = np.maximum(R, mem(xanh & vung(cfg.get('la', [])), 15, 3, 10))
do = ((H < 14) | (H > 170)) & (S > 130)
if cfg.get('la_do'):
    R = np.maximum(R, mem((xanh | do) & vung(cfg['la_do']), 15, 3, 10))
if cfg.get('la_hong'):  # tán hoa anh đào: hồng nhạt, sáng
    hong = ((H > 150) | (H < 10)) & (S > 14) & (S < 125) & (V > 165)
    R = np.maximum(R, mem((xanh | hong) & vung(cfg['la_hong']), 21, 3, 10))
m = np.dstack([mem(nguoi, 13, 11, 5), mem(nuoc, 9, 3, 4), R.astype(np.uint8)])
cv2.imwrite(out, cv2.resize(m, (w // 4, h // 4), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_PNG_COMPRESSION, 9])
