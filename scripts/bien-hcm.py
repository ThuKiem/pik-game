"""Sửa hàng biển sát camera của tranh TP.HCM sau ke-san.py: chép chữ vào biển trống, dựng kín hàng biển góc Ngang sân.

Chạy: python3 scripts/bien-hcm.py <thư mục có ke-<góc>.png>   (ghi đè; ke-san.py tạo lại được)
"""
import sys
import cv2
import numpy as np

d = sys.argv[1].rstrip('/')
doc = lambda k: cv2.imread(f'{d}/ke-{k}.png').astype(np.float32)


def chu(nguon, o, im, x0, y0, x1, y1):
    """Chép nét chữ (điểm khác màu nền biển) từ ô nguồn vào biển trống, giữ màu sơn của biển đích."""
    m = nguon[o[1]:o[3], o[0]:o[2]]
    a = np.clip((np.abs(m - np.median(m.reshape(-1, 3), 0)).max(2) - 25) / 45, 0, 1)
    k = lambda v: cv2.resize(v, (x1 - x0, y1 - y0), interpolation=cv2.INTER_AREA)
    a, m = k(a)[..., None], k(m)
    im[y0:y1, x0:x1] = im[y0:y1, x0:x1] * (1 - a) + m * a


gan, sau = doc('close-doc'), doc('back-doc')
SG, PIK = (655, 1672, 875, 1755), (800, 1808, 975, 1880)
for x in (366, 1048):
    chu(gan, SG, sau, x + 50, 1796, x + 292, 1882)
cv2.imwrite(f'{d}/ke-back-doc.png', sau)
for k, y0, y1, xanh, kem in (('top-doc', 1712, 1735, (409, 718, 1030, 1342), 875), ('top-ngang', 1203, 1223, (1165, 1407, 1651, 1897), 1529)):
    im = doc(k)
    for x in xanh:
        chu(gan, SG, im, x - 34, y0, x + 34, y1)
    chu(sau, PIK, im, kem - 28, y0, kem + 28, y1)
    cv2.imwrite(f'{d}/ke-{k}.png', im)
# góc Ngang sân: mặt sau hàng biển, bốn tấm liền mỗi bên, đứng trên nền
for k, tren, duoi, hai in (('side-ngang', 1351, 1414, ((254, 290, 1056, 1050), (2082, 2048, 1279, 1290))),
                           ('side-doc', 1613, 1669, ((21, 50, 673, 669), (1510, 1481, 862, 866)))):
    im = np.clip(doc(k), 0, 255).astype(np.uint8)
    for a0, a1, b0, b1 in hai:
        q = lambda *p: np.round(np.array(p, float) * 16).astype(np.int32)
        cv2.fillPoly(im, [q((a0, tren), (b0, tren), (b1, duoi), (a1, duoi))], (72, 44, 34), cv2.LINE_AA, 4)
        cv2.fillPoly(im, [q((a0, tren), (b0, tren), (b0, tren + 7), (a0 + (a1 - a0) * .11, tren + 7))], (110, 72, 58), cv2.LINE_AA, 4)
        cv2.polylines(im, [q((a0, tren), (b0, tren), (b1, duoi), (a1, duoi))], True, (30, 20, 20), 2, cv2.LINE_AA, 4)
        for t in (.25, .5, .75):
            cv2.polylines(im, [q((a0 + (b0 - a0) * t, tren), (a1 + (b1 - a1) * t, duoi))], False, (30, 20, 20), 2, cv2.LINE_AA, 4)
    cv2.imwrite(f'{d}/ke-{k}.png', im)
