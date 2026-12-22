"""Khung khối 3D để nhờ Gemini vẽ nền sân (dùng với site/san-tranh.mjs).

Camera trong trận đứng yên ở mỗi góc máy, nên vẽ đè lên khung này thì tranh khớp đúng sân, người và lưới 3D.
Chạy: python3 scripts/khung-tranh.py <thư mục ra> [góc...] --san=<bố cục trong BO_CUC>   → khung-<góc>.jpg (góc: back-ngang, back-doc, close-ngang...)
Các bước:
  1. Đưa khung cho Gemini (gói Pro, 2K, đúng tỷ lệ in ra), dặn giữ nguyên vị trí mọi khối, không đổi chiều cao camera,
     không vẽ lưới, người chơi, bóng. Kèm một tranh đã xong để giữ cùng nét vẽ.
  2. Thay chủ đề từng khối: biển xanh = biển quảng cáo, bậc nâu = khán đài, dải be = lối đi, khối xanh lam = điểm nhấn.
  3. Nắn và kiểm vạch sân bằng scripts/nan-tranh.py, làm mặt nạ bằng scripts/tranh-mat-na.py.
  4. Lưu tranh vào site/san/<tên>-<góc>.webp, WebP chất lượng 60 (nhẹ hơn 82 khoảng 37%, nhìn trong trận như nhau).
Số liệu camera đọc thẳng từ KHUNG trong site/san-tranh.mjs.
Cần: node, pip install opencv-python-headless numpy
"""
import json, os, subprocess, sys
import cv2
import numpy as np

W, L, K = 6.10, 13.41, 2.13
GOC = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')


def doc_khung():
    ma = "import('./site/san-tranh.mjs').then(m=>console.log(JSON.stringify([m.KHUNG,m.NHIN])))"
    return json.loads(subprocess.check_output(['node', '-e', ma], cwd=GOC))


KHUNG, NHIN = doc_khung()


class May:
    """Camera của một góc: chiếu điểm 3D ra điểm ảnh ảo tính từ góc trên trái của vùng tranh."""

    def __init__(self, ten):
        k = KHUNG[ten]
        self.x0, self.y0, x1, y1 = k['vung']
        self.w, self.h = x1 - self.x0, y1 - self.y0
        self.f, self.cx, self.cy = k['f'], k['cx'] - self.x0, k['cy'] - self.y0
        self.p = np.array(k['pos'], float)
        F = np.array(NHIN, float) - self.p
        self.F = F / np.linalg.norm(F)
        X = np.cross(self.F, [0, 1, 0])
        self.X = X / np.linalg.norm(X)
        self.Y = np.cross(self.X, self.F)

    def cam(self, q):
        d = np.array(q, float) - self.p
        return np.array([d @ self.X, d @ self.Y, d @ self.F])

    def anh(self, c):
        return self.cx + self.f * c[0] / c[2], self.cy - self.f * c[1] / c[2]

    def chieu(self, q):
        return self.anh(self.cam(q))

    def da_giac(self, qs, gan=.4):
        """Cắt phần nằm sau camera rồi chiếu; None nếu không còn gì."""
        c, ra = [self.cam(q) for q in qs], []
        for a, b in zip(c, c[1:] + c[:1]):
            if a[2] >= gan:
                ra.append(a)
            if (a[2] >= gan) != (b[2] >= gan):
                ra.append(a + (b - a) * (gan - a[2]) / (b[2] - a[2]))
        if len(ra) < 3:
            return None
        return np.array([[int(np.clip(v, -30000, 30000)) for v in self.anh(q)] for q in ra], np.int32)


def ve(ten, ra, san):
    m = May(ten)
    im = np.full((m.h, m.w, 3), (235, 215, 190), np.uint8)
    mat = []  # khối đứng, vẽ từ xa tới gần

    def to(q, mau, vien=0):
        p = m.da_giac(q)
        if p is not None:
            cv2.fillPoly(im, [p], mau, cv2.LINE_AA)
            if vien:
                cv2.polylines(im, [p], True, (40, 40, 40), vien, cv2.LINE_AA)

    dat = lambda x0, x1, z0, z1, mau: to([(x0, 0, z0), (x1, 0, z0), (x1, 0, z1), (x0, 0, z1)], mau)
    hop = lambda q, mau: mat.append((np.linalg.norm(np.mean(np.array(q, float), 0) - m.p), q, mau))
    BO_CUC[san](m, dat, hop, mat)
    a, b = W / 2, L / 2
    dat(-a, a, -b, b, (165, 95, 40)); dat(-a, a, -K, K, (150, 150, 60))
    for (x0, z0), (x1, z1) in VACH:
        p0, p1 = m.cam((x0, 0, z0)), m.cam((x1, 0, z1))
        cv2.line(im, tuple(int(v) for v in m.anh(p0)), tuple(int(v) for v in m.anh(p1)), (255, 255, 255), 6, cv2.LINE_AA)
    for _, q, mau in sorted(mat, key=lambda t: -t[0]):
        if mau is None:  # tán cây
            c = m.cam(q)
            if c[2] > 6:
                cv2.circle(im, tuple(int(v) for v in m.anh(c)), int(m.f * 3.2 / c[2]), (70, 150, 80), -1, cv2.LINE_AA)
                cv2.circle(im, tuple(int(v) for v in m.anh(c)), int(m.f * 3.2 / c[2]), (40, 90, 50), 3, cv2.LINE_AA)
        else:
            to(q, mau, 2)
    tep = os.path.join(ra, f'khung-{ten}.jpg')
    cv2.imwrite(tep, cv2.resize(im, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA), [cv2.IMWRITE_JPEG_QUALITY, 92])
    print(tep, f'{m.w}x{m.h}', round(m.w / m.h, 3))


def cay(m, hop, mat, x, z, cao=5, r=3.2):
    """Cây: thân xoay mặt về camera, tán tròn (r: bán kính tán)."""
    chan, dinh = np.array((x, 0, z)), np.array((x, cao, z))
    if min(m.cam(chan)[2], m.cam(dinh)[2]) > 3:
        if m.F[1] > -.8:  # nhìn gần thẳng xuống thì bỏ thân, kẻo Gemini vẽ thành thanh gỗ nằm trên cỏ
            n = m.X * .35
            hop([chan - n, chan + n, dinh + n, dinh - n], (45, 70, 100))
        mat.append((np.linalg.norm(dinh + (0, 2, 0) - m.p), dinh + (0, 2, 0), None))


def cong_vien(m, dat, hop, mat):
    dat(-70, 70, -70, 60, (110, 150, 95))
    dat(-6.6, 6.6, -10.6, 13, (100, 135, 70))
    for z in (-15.5, 13):
        dat(-40, 40, z, z + 3.3, (170, 200, 215))
    dat(4, 17, -24, -17, (200, 150, 90))
    for s in (-1, 1):
        for bac in range(3):
            u, v, y = 8 + bac * .95, 8.95 + bac * .95, .45 + .42 * bac
            for z in np.arange(-9.5, 8.9, 2.4):
                e = z + 2.3
                hop([(s * u, y, z), (s * v, y, z), (s * v, y, e), (s * u, y, e)], (90, 140, 190))
                hop([(s * u, y - .42, z), (s * u, y - .42, e), (s * u, y, e), (s * u, y, z)], (60, 95, 130))
        for z in np.arange(-9.5, 8.9, 2.4):
            hop([(s * 6.6, 0, z), (s * 6.6, 0, z + 2.2), (s * 6.6, .75, z + 2.2), (s * 6.6, .75, z)], (150, 150, 20))
    for x in np.arange(-6.1, 6, 2.45):
        hop([(x, 0, -10.6), (x + 2.3, 0, -10.6), (x + 2.3, .75, -10.6), (x, .75, -10.6)], (150, 150, 20))
    for x, z in [(-15, -14), (-9, -19), (-3, -26), (2, -27), (10, -26), (18, -15), (-15.5, -5), (-16, 4), (-15, 13),
                 (16, -5), (16.5, 4), (15, 13), (-24, -9), (-25, 1), (-24, 10)]:
        cay(m, hop, mat, x, z)


def cipu(m, dat, hop, mat):
    dat(-70, 70, -70, 60, (95, 160, 115))
    dat(-5.45, 5.45, -10, 10, (110, 133, 55))
    # Lát đá tới mép ngoài hai trụ. Chừa lối đi không có cửa.
    dat(-7, -5.49, -.85, .85, (175, 205, 220))
    for x in (-6, 3, 11):
        cay(m, hop, mat, x, -20)
    for s in (-1, 1):
        dat(s*7, s*9, -14, 14, (175, 205, 220))
        dat(-18, 18, s*12, s*14, (175, 205, 220))
        for z in (-15, -5, 5, 15):
            cay(m, hop, mat, s*13, z)
        for a,b in [((s*5.45,-10),(s*5.45,10)),((-5.45,s*10),(5.45,s*10))]:
            ticks = np.linspace(0, 1, 9)
            if a[0] == b[0] == -5.45:
                ticks = [*ticks[:4], .4575, .5425, *ticks[5:]]
            for t in ticks:
                x,z = np.array(a)*(1-t)+np.array(b)*t
                hop([(x-.04,0,z),(x+.04,0,z),(x+.04,1.45,z),(x-.04,1.45,z)], (50,80,45))


BO_CUC = {'cipu': cipu, 'cong-vien': cong_vien}

_a, _b = W / 2, L / 2
VACH = [((-_a, -_b), (_a, -_b)), ((-_a, _b), (_a, _b)), ((-_a, -_b), (-_a, _b)), ((_a, -_b), (_a, _b)),
        ((-_a, K), (_a, K)), ((-_a, -K), (_a, -K)), ((0, K), (0, _b)), ((0, -K), (0, -_b))]

if __name__ == '__main__':
    san = next((v[6:] for v in sys.argv if v.startswith('--san=')), 'cong-vien')
    tham = [v for v in sys.argv[1:] if not v.startswith('--')]
    ra = tham[0] if tham else '.'
    os.makedirs(ra, exist_ok=True)
    for t in tham[1:] or KHUNG:
        ve(t, ra, san)
