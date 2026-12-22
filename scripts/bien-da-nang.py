"""Sửa hàng biển của tranh Đà Nẵng: dán mặt biển DA NANG TOUR rõ chữ vào tấm bị méo chữ, dựng kín hàng biển gần ở góc Ngang sân.

Chạy sau nan-tranh.py: python3 scripts/bien-da-nang.py <thư mục có nan-<góc>.png>   → ke-<góc>.png
Vị trí từng tấm chiếu thẳng từ vong_bien() trong khung-tranh.py nên khớp phối cảnh. Cần: node, pip install opencv-python-headless numpy
"""
import importlib.util, os, sys
import cv2
import numpy as np

_s = importlib.util.spec_from_file_location('khung', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'khung-tranh.py'))
K = importlib.util.module_from_spec(_s); _s.loader.exec_module(K)
d = sys.argv[1].rstrip('/')
W0, H0 = 460, 180


def bien():
    ra = []
    K.vong_bien(lambda q, m: ra.append((np.array(q, float), m)), (1, 0))
    return ra


BIEN = bien()


def o(m, q, s):
    """Bốn góc trên tranh theo thứ tự trái trên, phải trên, phải dưới, trái dưới (nhìn từ camera)."""
    a, b, c, e = [np.array(m.chieu(p)) * s for p in q]      # a, b: chân; c trên b; e trên a
    return np.float32([e, c, b, a] if e[0] + a[0] < c[0] + b[0] else [c, e, a, b])


MAT = np.float32([(0, 0), (W0, 0), (W0, H0), (0, H0)])


def mat_bien():
    """Mặt biển cam rõ chữ nhất: tấm giữa của hàng gần, góc Cận dọc."""
    im = cv2.imread(f'{d}/nan-close-doc.png'); m = K.May('close-doc'); s = im.shape[1] / m.w
    i = next(i for i, (q, c) in enumerate(BIEN) if q[0][2] > 10 and abs(q[:, 0].mean()) < .5)
    return cv2.warpPerspective(im, cv2.getPerspectiveTransform(o(m, BIEN[i][0], s), MAT), (W0, H0), flags=cv2.INTER_AREA)


def dan(im, mat, goc4, x0=-1e9, x1=1e9, sang=1.0):
    """Dán mặt biển vào bốn góc; chỉ phần x0..x1 (chỗ ghế nghỉ che thì chừa). sang: độ sáng so với bản gốc."""
    h, w = im.shape[:2]
    r = cv2.getPerspectiveTransform(MAT, goc4)
    # thu nhỏ trước để chữ không răng cưa
    dai = np.linalg.norm(goc4[1] - goc4[0]); cao = np.linalg.norm(goc4[3] - goc4[0])
    f = (min(1, max(dai, 40) * 1.5 / W0), min(1, max(cao, 16) * 1.5 / H0))
    nho = cv2.resize(mat, None, fx=f[0], fy=f[1], interpolation=cv2.INTER_AREA)
    r = r @ np.diag([W0 / nho.shape[1], H0 / nho.shape[0], 1])
    t = cv2.warpPerspective(nho, r, (w, h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    a = np.zeros((h, w), np.uint8)
    cv2.fillPoly(a, [np.round(goc4 * 16).astype(np.int32)], 255, cv2.LINE_AA, 4)
    a[:, :int(max(x0, 0))] = 0
    a[:, int(min(x1, w)):] = 0
    a = (a / 255.)[..., None]
    im[:] = np.clip(im * (1 - a) + t * sang * a, 0, 255).astype(np.uint8)


def hang_gan(im, m, s):
    """Góc Ngang sân: mặt sau hàng biển gần là tường gỗ thấp liền tấm, đứng thẳng trên cỏ; xóa chân đỡ."""
    h, w = im.shape[:2]
    for q, _ in [b for b in BIEN if b[0][0][0] > 8 and b[0][1][0] > 8]:
        t = o(m, q, s); y = int(t[2:, 1].max()); cao = int(round(58 * s / .683))
        x0, x1 = int(max(t[:, 0].min() - 30, 0)), int(min(t[:, 0].max() + 30, w))
        # chân đỡ: nâu, dưới mép tường
        v = im[y - 2:y + cao, x0:x1].astype(int)
        nau = ((v[..., 2] > v[..., 1] + 8) | (v.max(2) < 72)).astype(np.uint8)
        nau = cv2.dilate(nau, np.ones((11, 11), np.uint8))
        im[y - 2:y + cao, x0:x1] = cv2.inpaint(im[y - 2:y + cao, x0:x1], nau, 5, cv2.INPAINT_TELEA)
    for dau in (-1, 1):                                           # bóng đổ đều sát chân tường
        t = np.vstack([o(m, q, s) for q, _ in BIEN if q[0][0] > 8 and q[1][0] > 8 and q[:, 2].mean() * dau > 0])
        y, x0, x1 = t[:, 1].max(), t[:, 0].min(), t[:, 0].max(); b = 34 * s / .683
        a = np.zeros((h, w), np.uint8)
        cv2.fillPoly(a, [np.int32([(x0 - b * .6, y - 6), (x1, y - 6), (x1 - b * .4, y + b), (x0 - b * 1.2, y + b)])], 255)
        a = (cv2.GaussianBlur(a, (0, 0), 3) / 255. * .82)[..., None]
        im[:] = (im * (1 - a) + np.array((52, 118, 92)) * a).astype(np.uint8)
    for q, _ in [b for b in BIEN if b[0][0][0] > 8 and b[0][1][0] > 8]:
        t = o(m, q, s)
        i16 = lambda p: [np.round(np.array(p) * 16).astype(np.int32)]
        cv2.fillPoly(im, i16(t), (62, 98, 140), cv2.LINE_AA, 4)
        for k in (.36, .68):                                      # khe ván
            cv2.polylines(im, i16([t[0] + (t[3] - t[0]) * k, t[1] + (t[2] - t[1]) * k]), False, (44, 72, 106), 1, cv2.LINE_AA, 4)
        cv2.fillPoly(im, i16([t[0], t[1], t[1] + (t[2] - t[1]) * .14, t[0] + (t[3] - t[0]) * .14]), (120, 160, 200), cv2.LINE_AA, 4)
        cv2.polylines(im, i16(t), True, (28, 38, 52), 2, cv2.LINE_AA, 4)


def ghe(m, s):
    """Khoảng ngang của hai ghế nghỉ trên tranh."""
    ra = []
    for z in (-3.6, 3.6):
        p = np.array([m.chieu((x, y, z + u)) for x in (-7.6, -7.1) for y in (0, .95) for u in (-1.05, 1.05)]) * s
        ra.append((p[:, 0].min(), p[:, 0].max(), p[:, 1].min(), p[:, 1].max()))
    return ra


if __name__ == '__main__':
    mat = mat_bien()
    cv2.imwrite(f'{d}/mat-bien.png', mat)
    for g in K.KHUNG:
        im = cv2.imread(f'{d}/nan-{g}.png'); m = K.May(g); s = im.shape[1] / m.w
        if g.startswith('top') or g.startswith('side'):
            for q, cam in BIEN:
                gan = g.startswith('side') and q[0][0] > 8 and q[1][0] > 8
                if not cam or gan:
                    continue
                t = o(m, q, s)
                if g.startswith('top') and q[0][2] == q[1][2] and q[0][2] > 0:
                    continue                                      # hàng gần chữ đã rõ
                x0, x1 = -1e9, 1e9
                for a, b, c, e in ghe(m, s):
                    if q[0][0] < -8 and q[1][0] < -8 and a < t[:, 0].max() and b > t[:, 0].min() and c < t[:, 1].max() and e > t[:, 1].min():
                        x0, x1 = (b + 4, x1) if (a + b) / 2 < t[:, 0].mean() else (x0, a - 4)
                        if g.startswith('top'):
                            x0 = 1e9
                if x0 < x1:
                    dan(im, mat, t, x0, x1, .97)
        if g.startswith('side'):
            hang_gan(im, m, s)
        cv2.imwrite(f'{d}/ke-{g}.png', im)
