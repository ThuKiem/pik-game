"""Khung khối 3D để nhờ Gemini vẽ nền sân (dùng với site/san-tranh.mjs).

Camera trong trận đứng yên ở mỗi góc máy, nên vẽ đè lên khung này thì tranh khớp đúng sân, người và lưới 3D.
Chạy: python3 scripts/khung-tranh.py <thư mục ra>   → khung-ngang.jpg (21:9), khung-doc.jpg (3:4)
Các bước:
  1. Đưa khung cho Gemini (gói Pro, 2K, đúng tỷ lệ), dặn giữ nguyên vị trí mọi khối, không đổi chiều cao camera,
     không vẽ lưới, người chơi, bóng.
  2. Thay chủ đề từng khối: biển xanh = biển quảng cáo, bậc nâu = khán đài, dải be = lối đi, khối xanh lam = điểm nhấn.
  3. Kiểm vạch sân trong tranh lệch không quá 6 điểm ảnh ảo, lưu webp, làm mặt nạ bằng scripts/tranh-mat-na.py.
Số liệu camera phải trùng KHUNG trong site/san-tranh.mjs và courtViews.back trong site/index.html.
Cần: pip install opencv-python-headless numpy
"""
import os, sys
import cv2
import numpy as np

W, L, K = 6.10, 13.41, 2.13
NHIN = (0, .7, 0)
KHUNG = {
    'ngang': dict(pos=(0, 5.7, 18), f=2050, cx=960, cy=484, vung=(-720, -290, 2640, 1150)),
    'doc': dict(pos=(0, 13, 28), f=4350, cx=540, cy=1060, vung=(-691, -583, 1771, 2700)),
}


def ve(ten, ra):
    k = KHUNG[ten]
    x0, y0, x1, y1 = k['vung']
    w, h = x1 - x0, y1 - y0
    p = np.array(k['pos'], float)
    F = np.array(NHIN, float) - p; F /= np.linalg.norm(F)
    X = np.cross(F, [0, 1, 0]); X /= np.linalg.norm(X)
    Y = np.cross(X, F)

    def pr(q):
        d = np.array(q, float) - p; z = d @ F
        return k['cx'] - x0 + k['f'] * (d @ X) / z, k['cy'] - y0 - k['f'] * (d @ Y) / z

    im = np.full((h, w, 3), (235, 215, 190), np.uint8)
    P = lambda q: np.array([[int(np.clip(a, -9e4, 9e4)) for a in pr(v)] for v in q], np.int32)

    def khoi(q, mau, vien=True):
        cv2.fillPoly(im, [P(q)], mau, cv2.LINE_AA)
        if vien:
            cv2.polylines(im, [P(q)], True, (40, 40, 40), 2, cv2.LINE_AA)

    nen = lambda a, z0, z1, mau, b=None: khoi([(a, 0, z0), (b if b is not None else -a, 0, z0), (b if b is not None else -a, 0, z1), (a, 0, z1)], mau, False)
    a, b, gan = W / 2, L / 2, p[2] - 4
    nen(-60, -60, gan, (110, 150, 95))
    nen(-6.3, -b - 3.6, min(b + 6, gan), (100, 135, 70))
    khoi([(-40, 0, -15.5), (40, 0, -15.5), (40, 0, -12.2), (-40, 0, -12.2)], (170, 200, 215))
    khoi([(3, 0, -24), (16, 0, -24), (18, 0, -17), (4, 0, -17)], (200, 150, 90))
    het = min(p[2] - 7, 9)
    for s in (-1, 1):
        for bac in (2, 1, 0):
            u, v, y = 8 + bac * .95, 8.95 + bac * .95, .45 + .42 * bac
            for z in np.arange(-9.5, het, 2.4):
                khoi([(s * u, y, z), (s * v, y, z), (s * v, y, z + 2.3), (s * u, y, z + 2.3)], (90, 140, 190))
                khoi([(s * u, y - .42, z), (s * u, y - .42, z + 2.3), (s * u, y, z + 2.3), (s * u, y, z)], (60, 95, 130))
        for z in np.arange(-9.5, het, 2.4):
            khoi([(s * 6.6, 0, z), (s * 6.6, 0, z + 2.2), (s * 6.6, .75, z + 2.2), (s * 6.6, .75, z)], (150, 150, 20))
    for x in np.arange(-6.1, 6, 2.45):
        khoi([(x, 0, -10.6), (x + 2.3, 0, -10.6), (x + 2.3, .75, -10.6), (x, .75, -10.6)], (150, 150, 20))
    for x, z in [(-15, -14), (-9, -19), (-3, -26), (2, -27), (10, -26), (16, -16)]:
        khoi([(x - .35, 0, z), (x + .35, 0, z), (x + .3, 5, z), (x - .3, 5, z)], (45, 70, 100))
    nen(-a, -b, b, (165, 95, 40)); nen(-a, -K, K, (150, 150, 60))
    for q in [((-a, -b), (a, -b)), ((-a, b), (a, b)), ((-a, -b), (-a, b)), ((a, -b), (a, b)), ((-a, K), (a, K)),
              ((-a, -K), (a, -K)), ((0, K), (0, b)), ((0, -K), (0, -b))]:
        d = P([(q[0][0], 0, q[0][1]), (q[1][0], 0, q[1][1])])
        cv2.line(im, tuple(map(int, d[0])), tuple(map(int, d[1])), (255, 255, 255), 5, cv2.LINE_AA)
    tep = os.path.join(ra, f'khung-{ten}.jpg')
    cv2.imwrite(tep, cv2.resize(im, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA), [cv2.IMWRITE_JPEG_QUALITY, 92])
    print(tep, f'{w}x{h}')


if __name__ == '__main__':
    ra = sys.argv[1] if len(sys.argv) > 1 else '.'
    os.makedirs(ra, exist_ok=True)
    for t in KHUNG:
        ve(t, ra)
