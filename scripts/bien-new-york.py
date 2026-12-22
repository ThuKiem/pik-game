"""Sửa hàng biển của tranh New York: dán lại mặt biển NEW YORK TOUR, PIK! rõ chữ vào tấm bị méo chữ, và hình cúp lên màn LED ở góc Trên cao.

Chạy sau ke-san.py (góc Ngang sân chỉ cần nan-tranh.py, vì ke-san.py che đầu trọng tài): python3 scripts/bien-new-york.py <thư mục có nan-<góc>.png>   → ke-<góc>.png
Dùng chung hàm dán theo phối cảnh với bien-da-nang.py. Cần: node, pip install opencv-python-headless numpy
"""
import importlib.util, os, sys
import cv2
import numpy as np

_s = importlib.util.spec_from_file_location('bdn', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'bien-da-nang.py'))
B = importlib.util.module_from_spec(_s); _s.loader.exec_module(B)
K, d = B.K, sys.argv[1].rstrip('/')


def lay(goc, q):
    im = cv2.imread(f'{d}/nan-{goc}.png'); m = K.May(goc); s = im.shape[1] / m.w
    return cv2.warpPerspective(im, cv2.getPerspectiveTransform(B.o(m, q, s), B.MAT), (B.W0, B.H0), flags=cv2.INTER_AREA)


def led(s):
    x0, x1 = sorted((s * 9.6, s * 16.2))
    return np.array([(x0, 3.6, -19), (x1, 3.6, -19), (x1, 7.4, -19), (x0, 7.4, -19)], float)


gan = [q for q, _ in B.BIEN if q[0][2] > 10 and q[1][2] > 10]
KEM, LAM = lay('close-doc', gan[3]), lay('close-doc', gan[2])
MAN = lay('close-doc', led(-1))
cv2.imwrite(f'{d}/mat.png', np.hstack([LAM, KEM, MAN]))
for g in K.KHUNG:
    im = cv2.imread(f'{d}/nan-{g}.png'); m = K.May(g); s = im.shape[1] / m.w
    if g[:3] in ('top', 'sid'):
        for q, lam in B.BIEN:
            hang_gan = (q[0][0] > 8 and q[1][0] > 8) if g.startswith('side') else (q[0][2] > 10 and q[1][2] > 10)
            hang_xa = g.startswith('side') and q[0][0] < -8 and q[1][0] < -8   # chữ hàng này Gemini vẽ đã rõ
            if hang_gan or hang_xa:
                continue
            t = B.o(m, q, s)
            goc = im.copy()
            B.dan(im, LAM if lam else KEM, t, sang=.95)
            # ghế nghỉ, trọng tài đứng trước biển: mảng trắng lớn thì giữ của tranh gốc (chữ mảnh nên không tính)
            sang = ((goc.min(2) > 150) & (goc.max(2).astype(int) - goc.min(2) < 26)).astype(np.uint8)
            n = max(5, round(9 * im.shape[1] / 1752))
            giu = cv2.dilate(cv2.morphologyEx(sang, cv2.MORPH_OPEN, np.ones((n, n), np.uint8)), np.ones((n + 4, n + 4), np.uint8))[..., None]
            im = np.where(giu > 0, goc, im)
        if g == 'top-doc':
            for v in (-1, 1):
                B.dan(im, MAN, B.o(m, led(v), s))
    cv2.imwrite(f'{d}/ke-{g}.png', im)
