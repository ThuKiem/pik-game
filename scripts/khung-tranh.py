"""Khung khối 3D để nhờ Gemini vẽ nền sân (dùng với site/san-tranh.mjs).

Camera trong trận đứng yên ở mỗi góc máy, nên vẽ đè lên khung này thì tranh khớp đúng sân, người và lưới 3D.
Chạy: python3 scripts/khung-tranh.py <thư mục ra> [góc...] --san=<bố cục trong BO_CUC>   → khung-<góc>.jpg (góc: back-ngang, back-doc, close-ngang...)
Quy trình đầy đủ: docs/san-tranh.md. Tóm tắt:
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
        return np.array([[int(np.clip(v, -1000000, 1000000)) for v in self.anh(q)] for q in ra], np.int32)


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
    m.to = to  # vẽ ngay (vật nằm sau mặt nền, ví dụ thành phố dưới sân thượng)
    BO_CUC[san](m, dat, hop, mat)
    a, b = W / 2, L / 2
    san_ngoai, san_giua = MAU_SAN.get(san, ((165, 95, 40), (150, 150, 60)))
    if hasattr(m, 'vien'):
        dat(-a - .75, a + .75, -b - .75, b + .75, m.vien)
    dat(-a, a, -b, b, san_ngoai); dat(-a, a, -K, K, san_giua)
    for (x0, z0), (x1, z1) in VACH:
        p0, p1 = m.cam((x0, 0, z0)), m.cam((x1, 0, z1))
        cv2.line(im, tuple(int(v) for v in m.anh(p0)), tuple(int(v) for v in m.anh(p1)), (255, 255, 255), 6, cv2.LINE_AA)
    for _, q, mau in sorted(mat, key=lambda t: -t[0]):
        if mau[0] == 'tan':  # tán cây: ('tan', bán kính, màu)
            _, r, mau = mau
            c = m.cam(q)
            if c[2] > 6:
                cv2.circle(im, tuple(int(v) for v in m.anh(c)), int(m.f * r / c[2]), mau, -1, cv2.LINE_AA)
                cv2.circle(im, tuple(int(v) for v in m.anh(c)), int(m.f * r / c[2]), (40, 90, 50) if mau[0] < 100 else tuple(int(v * .6) for v in mau), 3, cv2.LINE_AA)
        else:
            to(q, mau, 2)
    tep = os.path.join(ra, f'khung-{ten}.jpg')
    cv2.imwrite(tep, cv2.resize(im, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA), [cv2.IMWRITE_JPEG_QUALITY, 92])
    print(tep, f'{m.w}x{m.h}', round(m.w / m.h, 3))


def cay(m, hop, mat, x, z, cao=5, r=3.2, mau=(70, 150, 80)):
    """Cây: thân xoay mặt về camera, tán tròn (r: bán kính tán)."""
    chan, dinh = np.array((x, 0, z)), np.array((x, cao, z))
    if min(m.cam(chan)[2], m.cam(dinh)[2]) > 3:
        if m.F[1] > -.8:  # nhìn gần thẳng xuống thì bỏ thân, kẻo Gemini vẽ thành thanh gỗ nằm trên cỏ
            n = m.X * .35
            hop([chan - n, chan + n, dinh + n, dinh - n], (45, 70, 100))
        mat.append((np.linalg.norm(dinh + (0, 2, 0) - m.p), dinh + (0, r * .625, 0), ('tan', r, mau)))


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


DO, KEM = (45, 45, 190), (190, 225, 240)
BX, BZ, BH, CUA = 8.05, 10.7, .9, 1.4  # hàng biển đứng đúng ranh giới bóng chết (fence() trong game); CUA: nửa bề rộng lối vào


def vong_bien(hop, mau=(DO, KEM)):
    """Biển quây kín bốn phía, chừa lối vào ở hai đầu lưới."""
    k = 0
    for z in (-BZ, BZ):
        for i in range(7):
            x = -BX + i * 2.3
            hop([(x, 0, z), (x + 2.3, 0, z), (x + 2.3, BH, z), (x, BH, z)], mau[i % 2])
    n = (BZ - CUA) / 4
    for x in (-BX, BX):
        for d in (-1, 1):
            for i in range(4):
                z0, z1 = d * (CUA + i * n), d * (CUA + (i + 1) * n)
                hop([(x, 0, z0), (x, 0, z1), (x, BH, z1), (x, BH, z0)], mau[i % 2])


def khan_dai(hop, bac=4):
    """Hai bên, mỗi bên hai khối, giữa là lối đi thẳng vào cửa."""
    for s in (-1, 1):
        for z0, z1 in ((-10.2, -2.2), (2.2, 10.2)):
            for i in range(bac):
                u, v, y = 9.5 + i * .85, 10.35 + i * .85, .45 + .4 * i
                hop([(s * u, y, z0), (s * v, y, z0), (s * v, y, z1), (s * u, y, z1)], (90, 140, 190))
                hop([(s * u, y - .42, z0), (s * u, y - .42, z1), (s * u, y, z1), (s * u, y, z0)], (60, 95, 130))
            v = 9.5 + bac * .85
            for z in (z0, z1):  # hai đầu khối
                hop([(s * 9.5, 0, z), (s * v, 0, z), (s * v, .45 + .4 * (bac - 1), z), (s * 9.5, .45, z)], (50, 80, 60))


def ha_noi(m, dat, hop, mat):
    dat(-80, 80, -130, 60, (95, 140, 90))          # bờ xa, cây
    dat(-80, 80, -78, -17.5, (150, 150, 85))       # hồ
    dat(-80, 80, -17.5, 60, (175, 190, 200))       # quảng trường lát đá
    dat(-BX, BX, -BZ, BZ, (100, 150, 75))          # nền sân
    for s in (-1, 1):                              # lối vào lát đá
        dat(*sorted((s * BX, s * 9.4)), -CUA, CUA, (150, 170, 185))
    vong_bien(hop); khan_dai(hop)
    # mặt đứng xoay về camera: tâm (x, z), rộng w, từ y0 tới y1
    def dung(x, z, w, y0, y1, mau):
        n = np.array((m.X[0], 0, m.X[2])) * w / 2
        c0, c1 = np.array((x, y0, z), float), np.array((x, y1, z), float)
        hop([c0 - n, c0 + n, c1 + n, c1 - n], mau)
    for x in np.arange(-40, 40, 2.5):              # lan can ven hồ
        hop([(x, 0, -17.5), (x + 2.4, 0, -17.5), (x + 2.4, 1, -17.5), (x, 1, -17.5)], (110, 130, 110))
    # Tháp Rùa trên gò cỏ, thu thấp dưới tầm mắt camera Sau lưng để không bị cắt ngọn
    dat(-20, -11, -39, -34, (80, 170, 110))
    for w, y0, y1 in ((4.2, .2, 1.9), (3.2, 1.9, 3.3), (2.0, 3.3, 4.3)):
        dung(-15.5, -36.5 + y0 * .01, w, y0, y1, (185, 195, 200))
    # cầu Thê Húc cong, từ bờ phải ra đảo đền Ngọc Sơn
    A, B = np.array((25., -19.)), np.array((15.5, -42.))
    for i in range(10):
        p, q = A + (B - A) * i / 10, A + (B - A) * (i + 1) / 10
        h = lambda t: .6 + 1.5 * np.sin(np.pi * t)
        hop([(p[0], h(i / 10), p[1]), (q[0], h((i + 1) / 10), q[1]), (q[0], h((i + 1) / 10) + 1, q[1]), (p[0], h(i / 10) + 1, p[1])], (40, 40, 200))
    dat(9, 20, -50, -42, (80, 170, 110))
    dung(14, -45, 4, 0, 3.6, (60, 90, 170))
    for i in range(9):                             # dãy nhà vàng bờ xa
        dung(-56 + i * 14, -84, 10, 0, 7, (120, 205, 235))
    for i in range(8):                             # phố cổ bên trái (thấy ở góc Ngang sân)
        z = -14 + i * 5
        hop([(-27, 0, z), (-27, 0, z + 4.8), (-27, 8 + i % 3, z + 4.8), (-27, 8 + i % 3, z)], (120, 205, 235))
    # ghế vận động viên bên trái, ghế trọng tài bên phải, trong hàng biển, ngoài tầm chạy của người chơi
    for z in (-3.6, 3.6):
        hop([(-7.6, .45, z - 1), (-7.1, .45, z - 1), (-7.1, .45, z + 1), (-7.6, .45, z + 1)], (200, 200, 200))
        hop([(-7.6, .45, z - 1), (-7.6, .45, z + 1), (-7.6, .9, z + 1), (-7.6, .9, z - 1)], (170, 170, 170))
    dung(6.3, 0, .7, 0, 1.7, (150, 110, 60))
    for x, z in [(-16.5, -14), (17, -14), (-17, -4), (17.5, -3), (-17.5, 6), (18, 7), (-17, 14.5), (17, 14.5), (-24, -15.5), (26, -10), (26, 3)]:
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


def singapore(m, dat, hop, mat):
    """Vịnh xanh ngọc: sàn gỗ ven nước, đình hoa sen, cầu dạo, vườn cây khổng lồ. Vòng biển và khán đài như Hà Nội."""
    dat(-90, 90, -140, 60, (95, 150, 100))         # bờ xa
    dat(-90, 90, -92, -20, (165, 160, 70))         # vịnh
    dat(-90, 90, -20, -14.5, (110, 150, 185))      # sàn gỗ ven nước
    dat(-160, 90, -14.5, 300, (185, 195, 200))     # quảng trường
    if abs(m.F[0]) > .4:                           # chỉ góc Ngang sân thấy: thảm cỏ, dãy nhà phố màu phấn
        dat(-160, -33, -14.5, 300, (95, 160, 115))
        for i in range(26):
            z = -14 + i * 5
            hop([(-44, 0, z), (-44, 0, z + 4.9), (-44, 8 + i % 2, z + 4.9), (-44, 8 + i % 2, z)], [(200, 215, 170), (190, 200, 245), (170, 225, 245), (225, 205, 180)][i % 4])
    dat(-BX, BX, -BZ, BZ, (135, 120, 105))         # nền sân
    for s in (-1, 1):
        dat(*sorted((s * BX, s * 9.4)), -CUA, CUA, (110, 150, 185))
    vong_bien(hop, ((105, 110, 20), KEM)); khan_dai(hop)
    def dung(x, z, w, y0, y1, mau, dinh=None):     # mặt đứng xoay về camera; dinh: bề rộng ở đỉnh
        n = np.array((m.X[0], 0, m.X[2])) / 2
        c0, c1, t = np.array((x, y0, z), float), np.array((x, y1, z), float), w if dinh is None else dinh
        hop([c0 - n * w, c0 + n * w, c1 + n * t, c1 - n * t], mau)
    for i in range(7):                             # đình hoa sen thấp trên vịnh, cánh xòe
        dung(-15.5 + (i - 3) * 1.1, -40 + abs(i - 3) * .3, 1.1, .4, 3.4 - abs(i - 3) * .45, (235, 235, 245), 2.0)
    dat(-21, -10, -44, -37, (200, 205, 210))
    A, B = np.array((27., -21.)), np.array((8., -52.))  # cầu dạo lượn sóng
    for i in range(12):
        p, q = A + (B - A) * i / 12, A + (B - A) * (i + 1) / 12
        h = lambda t: .7 + .9 * np.sin(2 * np.pi * t) ** 2
        hop([(p[0], h(i / 12), p[1]), (q[0], h((i + 1) / 12), q[1]), (q[0], h((i + 1) / 12) + 1, q[1]), (p[0], h(i / 12) + 1, p[1])], (225, 230, 235))
    for x, z, c in [(-30, -96, 24), (-19, -99, 32), (-7, -97, 20), (5, -100, 36), (15, -96, 26), (27, -99, 30), (39, -96, 22), (-43, -98, 27)]:
        dung(x, z, 8, 0, c, (205, 190, 170))       # nhà cao tầng bờ xa
    for x, z, c in [(-24, -11, 11), (-29, -3, 13), (-25, 6, 10), (25, -9, 11), (30, 1, 13), (26, 10, 10)]:
        if m.F[1] < -.8: break                     # nhìn gần thẳng xuống: bỏ, kẻo thành thanh nằm ngang
        dung(x, z, 1.1, 0, c, (120, 70, 130), .8); dung(x, z, 1, c, c + 2.2, (110, 140, 90), 7)  # cây khổng lồ, tán xòe
    for x, c in [(-6, 5.5), (0, 7.5), (6, 6)]:     # cụm cây khổng lồ bên kia vịnh, thấy trọn ở góc Sau lưng
        dung(x, -86, 1.2, 0, c, (120, 70, 130), .9); dung(x, -85.9, 1.2, c, c + 2, (110, 140, 90), 6)
    for z in (-3.6, 3.6):                          # ghế vận động viên
        hop([(-7.6, .45, z - 1), (-7.1, .45, z - 1), (-7.1, .45, z + 1), (-7.6, .45, z + 1)], (200, 200, 200))
        hop([(-7.6, .45, z - 1), (-7.6, .45, z + 1), (-7.6, .9, z + 1), (-7.6, .9, z - 1)], (170, 170, 170))
    dung(6.3, 0, .7, 0, 1.7, (150, 110, 60))       # trọng tài
    for x, z in [(-17, -15.5), (17.5, -15.5), (-17.5, 0), (18, 0), (-18, 12.5), (18.5, 12.5)]:
        cay(m, hop, mat, x, z)


def tokyo(m, dat, hop, mat):
    """Tokyo ban ngày theo ảnh mẫu Trung duyệt: vườn anh đào, cây tùng, đèn đá, bồn cây viền đá, tháp Tokyo phía xa. Vòng biển và khán đài như Hà Nội."""
    dat(-160, 160, -140, 300, (120, 175, 130))     # vườn, cỏ
    dat(-26, 26, -24, 60, (185, 195, 200))         # quảng trường lát đá
    dat(-5, 5, -75, -24, (185, 195, 200))          # lối đi giữa vườn
    dat(-BX, BX, -BZ, BZ, (105, 115, 175))         # nền sân
    vong_bien(hop, ((125, 115, 225), KEM)); khan_dai(hop)
    def dung(x, z, w, y0, y1, mau, dinh=None):     # mặt đứng xoay về camera; dinh: bề rộng ở đỉnh
        n = np.array((m.X[0], 0, m.X[2])) / 2
        c0, c1, t = np.array((x, y0, z), float), np.array((x, y1, z), float), w if dinh is None else dinh
        hop([c0 - n * w, c0 + n * w, c1 + n * t, c1 - n * t], mau)
    for s in (-1, 1):                              # bồn cây viền đá hai bên lối đi
        x0, x1 = sorted((s * 5.5, s * 24))
        hop([(x0, 0, -20), (x1, 0, -20), (x1, .7, -20), (x0, .7, -20)], (150, 160, 165))
        hop([(x0, .7, -20), (x1, .7, -20), (x1, 1.5, -21), (x0, 1.5, -21)], (70, 140, 95))
        for z in (-17.5,):                         # đèn đá
            dung(s * 6.3, z, .5, 0, 1.3, (165, 170, 170)); dung(s * 6.3, z, 1.1, 1.3, 2.1, (150, 155, 155), .5)
    if m.F[1] > -.8:                               # nhìn gần thẳng xuống thì không thấy cảnh xa
        for x, c in [(-60, 15), (-47, 20), (-34, 13), (-24, 18), (-13, 11), (33, 19), (46, 14), (60, 17)]:
            dung(x, -125, 9, 0, c, (205, 195, 180))
        dung(13, -118, 13, 0, 9, (60, 80, 215), 6); dung(13, -118, 6, 9, 22, (60, 80, 215), 2.6)  # tháp Tokyo
        dung(13, -118, 5, 13, 15, (225, 230, 235)); dung(13, -118, 2.4, 22, 33, (60, 80, 215), .4)
        for i in range(13):                        # hàng anh đào cuối vườn
            x = -48 + i * 8
            if abs(x) > 5:
                dung(x, -62 - (i % 2) * 6, 9, 1.6, 6.5, (215, 185, 250), 6)
    for z in (-3.6, 3.6):                          # ghế vận động viên
        hop([(-7.6, .45, z - 1), (-7.1, .45, z - 1), (-7.1, .45, z + 1), (-7.6, .45, z + 1)], (200, 200, 200))
        hop([(-7.6, .45, z - 1), (-7.6, .45, z + 1), (-7.6, .9, z + 1), (-7.6, .9, z - 1)], (170, 170, 170))
    dung(6.3, 0, .7, 0, 1.7, (150, 110, 60))       # trọng tài
    for x, z in [(-16.5, -15), (17.5, -14.5), (-17.5, 0), (18, 0), (-18, 12.5), (18.5, 12.5), (-13, -30), (14, -30), (-25, -26), (26, -26)]:
        cay(m, hop, mat, x, z, mau=(215, 185, 250))
    if abs(m.F[0]) > .4:                           # chỉ góc Ngang sân thấy: hai dãy anh đào, nhà trà mái ngói
        for i in range(16):
            cay(m, hop, mat, -33 - (i % 2) * 7, -30 + i * 6.5, r=4, mau=(215, 185, 250))
        for z in (-11, 13):
            hop([(-29, 0, z), (-29, 0, z + 9), (-29, 3, z + 9), (-29, 3, z)], (150, 175, 205))
            hop([(-28, 3, z - 1), (-28, 3, z + 10), (-31, 5.2, z + 8.5), (-31, 5.2, z + .5)], (95, 85, 80))
    for x, z in [(-10.5, -21.5), (10.8, -21.5)]:   # cây tùng
        cay(m, hop, mat, x, z, cao=1.6, r=1.3)


def lantern(m, dat, hop, mat):
    dat(-70, 70, -70, 60, (102, 134, 177))
    dat(-5.45, 5.45, -10, 10, (60, 68, 164))
    # Lát đá tới mép ngoài hai trụ. Chừa lối đi không có cửa.
    dat(-7, -5.49, -.85, .85, (175, 205, 220))
    for s in (-1, 1):
        for a,b in [((s*5.45,-10),(s*5.45,10)),((-5.45,s*10),(5.45,s*10))]:
            ticks = np.linspace(0, 1, 9)
            if a[0] == b[0] == -5.45:
                ticks = [*ticks[:4], .4575, .5425, *ticks[5:]]
            for t in ticks:
                x,z = np.array(a)*(1-t)+np.array(b)*t
                hop([(x-.04,0,z),(x+.04,0,z),(x+.04,1.45,z),(x-.04,1.45,z)], (50,80,45))


def paris(m, dat, hop, mat):
    """Paris chiều nắng dịu theo ảnh mẫu Trung duyệt: sông Seine và cầu đá bên trái, vườn hàng cây tiêu huyền, tháp Eiffel, nhà cổ bên phải. Vòng biển và khán đài như Hà Nội."""
    dat(-160, 160, -140, 300, (150, 195, 215))     # đất vườn màu cát
    for z in range(-140, 160, 4):                  # chia ô nhỏ: mảng dài chạy qua camera bị cắt sai hình
        dat(-58, -40, z, z + 4.1, (165, 150, 85)); dat(-40, -23, z, z + 4.1, (165, 150, 85))  # sông Seine
        dat(-23, -20.5, z, z + 4.1, (165, 180, 190))  # bờ kè đá
    dat(-20.5, 26, -16, 60, (190, 205, 215))       # quảng trường lát đá
    dat(-BX, BX, -BZ, BZ, (110, 155, 110))         # nền sân
    vong_bien(hop, (KEM, (95, 55, 35))); khan_dai(hop)
    def dung(x, z, w, y0, y1, mau, dinh=None):     # mặt đứng xoay về camera; dinh: bề rộng ở đỉnh
        n = np.array((m.X[0], 0, m.X[2])) / 2
        c0, c1, t = np.array((x, y0, z), float), np.array((x, y1, z), float), w if dinh is None else dinh
        hop([c0 - n * w, c0 + n * w, c1 + n * t, c1 - n * t], mau)
    for s in (-1, 1):                              # vườn cây cắt xén hai bên lối đi giữa
        for z0, z1 in ((-19, -26), (-31, -42)):
            x0, x1 = sorted((s * 4.5, s * 17))
            hop([(x0, 0, z0), (x1, 0, z0), (x1, .9, z0), (x0, .9, z0)], (60, 120, 80))
            hop([(x0, .9, z0), (x1, .9, z0), (x1, .9, z1), (x0, .9, z1)], (80, 155, 110))
        for z in (-16.5, -29):                     # cột đèn
            dung(s * 3.8, z, .25, 0, 3.4, (60, 80, 40)); dung(s * 3.8, z, .7, 3.4, 4.2, (170, 225, 245))
    if m.F[1] > -.8:                               # nhìn gần thẳng xuống thì không thấy cảnh xa
        for x0, z0, x1, z1, c in [(26, -20, 26, -2, 12), (26, -48, 26, -24, 13), (26, -78, 26, -52, 13)]:  # nhà cổ bên phải
            hop([(x0, 0, z0), (x1, 0, z1), (x1, c, z1), (x0, c, z0)], (165, 205, 230))
            hop([(x0, c, z0), (x1, c, z1), (x1 + 2, c + 3, z1), (x0 + 2, c + 3, z0)], (140, 115, 100))
        for i in range(24):                        # nhà cổ bờ sông bên kia
            z = -130 + i * 9
            hop([(-60, 0, z), (-60, 0, z + 8.8), (-60, 8 + i % 2, z + 8.8), (-60, 8 + i % 2, z)], (165, 205, 230))
            hop([(-60, 8 + i % 2, z), (-60, 8 + i % 2, z + 8.8), (-62, 10.5 + i % 2, z + 8.8), (-62, 10.5 + i % 2, z)], (140, 115, 100))
        for i in range(12):                        # cầu đá cong qua sông
            x0, x1 = -23 - i * 3, -26 - i * 3
            h = lambda x: 1.4 + 1.5 * np.sin(np.pi * (-23 - x) / 36)
            hop([(x0, h(x0) - .9, -46), (x1, h(x1) - .9, -46), (x1, h(x1) + .7, -46), (x0, h(x0) + .7, -46)], (170, 190, 205))
        for a0, b0, y0, y1 in ((15, 8, 0, 7), (8, 4, 7, 14), (4, 1.6, 14, 28), (1.6, .3, 28, 36)):  # tháp Eiffel
            dung(12, -122, a0, y0, y1, (75, 110, 150), b0)
    for z in (-3.6, 3.6):                          # ghế vận động viên
        hop([(-7.6, .45, z - 1), (-7.1, .45, z - 1), (-7.1, .45, z + 1), (-7.6, .45, z + 1)], (200, 200, 200))
        hop([(-7.6, .45, z - 1), (-7.6, .45, z + 1), (-7.6, .9, z + 1), (-7.6, .9, z - 1)], (170, 170, 170))
    dung(6.3, 0, .7, 0, 1.7, (150, 110, 60))       # trọng tài
    for x, z in [(-16.5, -15), (17.5, -14.5), (-17.5, 0), (18, 0), (-18, 12.5), (18.5, 12.5)] + [(s * 18.5, z) for s in (-1, 1) for z in (-27, -38, -50, -63)]:
        cay(m, hop, mat, x, z)


def dung(m, ve_mat, x, z, w, y0, y1, mau, w1=None):
    """Mặt đứng xoay về camera: tâm (x, z), rộng w ở chân, w1 ở đỉnh."""
    n = np.array((m.X[0], 0, m.X[2])) / 2
    c0, c1 = np.array((x, y0, z), float), np.array((x, y1, z), float)
    a, b = n * w, n * (w if w1 is None else w1)
    ve_mat([c0 - a, c0 + a, c1 + b, c1 - b], mau)


def ghe_nghi_trong_tai(m, hop):
    """Ghế vận động viên bên trái, ghế trọng tài bên phải, trong hàng biển, ngoài tầm chạy của người chơi."""
    for z in (-3.6, 3.6):
        hop([(-7.6, .45, z - 1), (-7.1, .45, z - 1), (-7.1, .45, z + 1), (-7.6, .45, z + 1)], (200, 200, 200))
        hop([(-7.6, .45, z - 1), (-7.6, .45, z + 1), (-7.6, .9, z + 1), (-7.6, .9, z - 1)], (170, 170, 170))
    dung(m, hop, 6.3, 0, .7, 0, 1.7, (150, 110, 60))


def cau_cung(hop, x0, x1, z, cao, mau, y=1.6):
    """Một nhịp vòm vàng của cầu Rồng."""
    t = np.linspace(0, 1, 11)
    for a, b in zip(t, t[1:]):
        q = lambda v, d: (x0 + (x1 - x0) * v, y + (cao - d) * np.sin(np.pi * v) + (0 if d else .7), z + .02 * a)
        hop([q(a, .3), q(b, .3), q(b, 0), q(a, 0)], mau)


def o_la(m, hop, mat):
    """Ô lá bản rộng che khán giả: 2 ô mỗi khối khán đài."""
    for s in (-1, 1):
        for z in (-8.3, -4.1, 4.1, 8.3):
            x, r = s * 12.2, 2.05
            if s > 0 and abs(z) < 5 and m.p[0] > 5:                # góc Ngang sân: ô sát ống kính che mất khán đài gần
                continue
            dung(m, hop, x, z, .16, 0, 4, (45, 70, 100))
            vong = [np.array((x + r * np.cos(t), 3.8, z + r * np.sin(t))) for t in np.linspace(0, 2 * np.pi, 13)]
            for a, b in zip(vong, vong[1:]):
                hop([a, b, np.array((x, 5, z))], (110, 190, 225))


def da_nang(m, dat, hop, mat):
    """Theo ảnh mẫu da-nang.jpg: vườn dừa bên trái, lối dạo chạy thẳng ra xa, biển cong bên phải, Ngũ Hành Sơn cuối lối, cầu Rồng xa góc phải."""
    BIEN, CAT, CO, DA = (185, 165, 60), (165, 215, 240), (110, 165, 110), (190, 210, 222)
    dat(-160, 160, -220, 60, CO)                                   # vườn, cỏ
    bo = lambda z: 27 if z > -20 else 27 - 23 * min(1, (-20 - z) / 130) ** 1.3   # mép nước cong dần vào giữa
    ke = lambda z: 17.5 if z > -20 else 17.5 - 14.5 * min(1, (-20 - z) / 130) ** 1.1  # mép ngoài bãi cát
    for z in range(-150, 60, 5):
        m.to([(ke(z), 0, z), (160, 0, z), (160, 0, z + 5.1), (ke(z + 5), 0, z + 5.1)], CAT)
        m.to([(bo(z), 0, z), (160, 0, z), (160, 0, z + 5.1), (bo(z + 5), 0, z + 5.1)], BIEN)
    dat(-160, 160, -220, -150, (150, 160, 130)); dat(6, 160, -150.5, -140, BIEN)
    dat(-80, 16.5, -21, -15, DA)                                   # lối ngang sau sân
    dat(-3, 4.5, -150, -21, DA); dat(-22, -15, -150, -21, DA)      # lối dạo giữa hai vườn dừa, lối phụ bên trái
    dat(-80, 17, -15, 60, CO); dat(-BX, BX, -BZ, BZ, (87, 169, 134))  # thảm cỏ ôm sân như ảnh mẫu
    m.vien = (92, 128, 228)                                        # viền đỏ cam quanh vạch
    CAM = (70, 120, 225)
    vong_bien(hop, (CAM, KEM)); khan_dai(hop, 3)
    ghe_nghi_trong_tai(m, hop); o_la(m, hop, mat)
    if m.F[1] > -.8:                                               # nhìn gần thẳng xuống thì không thấy cảnh xa
        z, V = -118, (40, 190, 245)                                # cầu Rồng: đầu rồng, ba nhịp vòm, mặt cầu
        hop([(14, 2.4, z), (90, 2.4, z), (90, 3.8, z), (14, 3.8, z)], (215, 215, 215))
        for x in range(20, 90, 13):
            hop([(x, 0, z), (x + 1.5, 0, z), (x + 1.5, 2.4, z), (x, 2.4, z)], (190, 190, 190))
        for x0, x1, c in ((21, 33, 5), (33, 51, 7.5), (51, 63, 5)):
            cau_cung(hop, x0, x1, z + .5, c, V, 3.8)
        dung(m, hop, 17, z + .6, 5, 4, 8.5, V)
        dung(m, hop, 1, -165, 17, 0, 15, (110, 140, 110), 9)       # Ngũ Hành Sơn
        for x, zz, w, h in ((-25, -160, 7, 24), (-13, -158, 9, 11), (-36, -160, 8, 9), (-48, -160, 8, 13)):
            dung(m, hop, x, zz, w, 0, h, (225, 220, 215))          # nhà cao tầng sau vườn dừa
        for x, zz in ((19.5, -27), (17.5, -36), (21, -44), (15.5, -53)):  # dù bãi biển
            mat.append((np.linalg.norm(np.array((x, 1.4, zz)) - m.p), np.array((x, 1.4, zz), float), ('tan', 1.1, (120, 200, 225))))
    for a, b in [(z, z + 6) for z in range(-60, 40, 6)]:           # tường đá thấp giữa lối đi và bãi cát
        hop([(ke(a), 0, a), (ke(b), 0, b), (ke(b), .7, b), (ke(a), .7, a)], (185, 195, 205))
    dua = [(x + .5 * (k % 2), z) for x in (-4.6, -8.2, -12) for k, z in enumerate((-24, -29, -35, -42, -50, -60, -72, -88))]  # vườn dừa trái lối dạo
    dua += [(x, z) for x in (6.2, 9.2) for z in (-24, -30, -37, -45, -55, -67, -82) if x < ke(z) - 1.5]                 # vườn dừa phải lối dạo
    dua += [(-25 - 6 * (k % 3), -23 - 5 * k) for k in range(9)] + [(-17, -13), (-22, -10), (-28, -12), (-16.5, -4), (-23, -2), (-30, -4),
            (-17, 5), (-24, 7), (-31, 5), (-16.5, 14), (-23, 15), (-37, -9), (-37, 3)]                                       # vườn dừa bên trái sân
    for x, zz in dua:
        cay(m, hop, mat, x, zz, 4.8, 2)
    dua = [(15.4, -13), (16.2, -7.5), (15.8, -1), (16.3, 5), (15.8, 11), (-10.5, -13.2)]                                     # dừa thấp dọc bãi biển, sau khán đài
    for x, zz in dua:
        cay(m, hop, mat, x, zz, 3.2, 1.6)


def tp_hcm(m, dat, hop, mat):
    """Sân thượng nhìn ra sông Sài Gòn. Thành phố vẽ trước, mặt sân thượng đè lên sau nên che đúng chân nhà."""
    D, NUOC = -8, (190, 150, 150)
    m.to([(-300, D, -500), (300, D, -500), (300, D, 200), (-300, D, 200)], (130, 140, 160))
    m.to([(-300, D, -122), (300, D, -122), (300, D, -70), (-300, D, -82)], NUOC)     # sông sau sân
    m.to([(48, D, -122), (95, D, -122), (75, D, 120), (42, D, 120)], NUOC)           # khúc uốn bên phải
    rng, nha = np.random.default_rng(81), []
    for x in np.arange(-190, 190, 9):                              # bờ bên kia sông
        for z in (-190, -160, -134):
            nha.append((x + rng.uniform(-3, 3), z, rng.uniform(5, 9), rng.uniform(-3, 2.5), (int(rng.integers(130, 180)), int(rng.integers(140, 185)), 200), None))
    for z in np.arange(-60, 60, 12):                               # khu phố bờ này, thấp hơn sân thượng (trái: cao hơn chút)
        for x in (-28, -40, -54, -70):
            nha.append((x, z + rng.uniform(-3, 3), 8, rng.uniform(-3, 1 + (-x - 28) * .12), (int(rng.integers(140, 185)), int(rng.integers(150, 190)), 205), None))
        nha.append((31, z, 8, rng.uniform(-5, -2), (165, 170, 200), None))
    # tháp cao điểm nhấn bên kia sông; đỉnh vừa trên chân trời để lọt cả góc ngang và dọc
    nha += [(-17, -128, 9, 7, (190, 150, 95), 4), (17, -130, 10, 0, (200, 165, 110), 8), (17, -129.8, 6, 5, (210, 175, 118), 4),
            (17, -129.6, 2.2, 9, (215, 180, 125), .3), (-44, -128, 10, 4.5, (120, 140, 175), None)]
    if m.p[0] > 5:  # góc Ngang sân nhìn xiên xuống: nhà gần thành tấm nghiêng, nên bỏ, để Gemini tự vẽ mái nhà và vườn cây
        nha = [n for n in nha if n[0] < -95]
        for z in range(-170, 175, 11):
            nha.append((-150, z, 9, -4 + abs(z * 7 % 5), (150, 160, 200), None))
    for x, z, w, y1, mau, w1 in sorted(nha, key=lambda t: -np.hypot(t[0] - m.p[0], t[1] - m.p[2])):
        dung(m, lambda q, c: m.to(q, c, 2), x, z, w, D, y1, mau, w1)
    X, Z0, Z1 = 16.5, -15.5, 17
    dat(-X, X, Z0, Z1, (175, 185, 195))                            # mặt sân thượng lát đá
    dat(-BX, BX, -BZ, BZ, (182, 180, 188))                         # nền sân xám nhạt
    LAM = (110, 60, 30)
    vong_bien(hop, (LAM, KEM)); khan_dai(hop, 3)
    ghe_nghi_trong_tai(m, hop)
    for x in np.arange(-X, X, 3.3):                                # tường bao thấp, bồn cây ở trên
        for z in (Z0, Z1):
            hop([(x, 0, z), (x + 3.3, 0, z), (x + 3.3, 1, z), (x, 1, z)], (185, 195, 205))
            hop([(x + .2, 1, z), (x + 3.1, 1, z), (x + 3.1, 1.5, z), (x + .2, 1.5, z)], (80, 145, 80))
    for z in np.arange(Z0, Z1, 3.25):
        for x in (-X, X):
            hop([(x, 0, z), (x, 0, z + 3.25), (x, 1, z + 3.25), (x, 1, z)], (185, 195, 205))
            hop([(x, 1, z + .2), (x, 1, z + 3.05), (x, 1.5, z + 3.05), (x, 1.5, z + .2)], (80, 145, 80))
    for x, z in ((-14.5, -13.5), (14.5, -13.5), (-14.6, 0), (14.6, 0), (-14.5, 13.5), (14.5, 13.5)):  # chậu cây nhiệt đới
        cay(m, hop, mat, x, z, 1.4, 1.3)


def khan_dai_vong(hop, bac=6, x0=9.5, z0=12.2):
    """Khán đài liền bốn phía, nối kín bốn góc. Hai đầu lưới là cửa hầm khoét dưới bậc trên."""
    G, MAT, DUNG = 1.4, (90, 140, 190), (60, 95, 130)
    chia = lambda a, b: list(zip(np.linspace(a, b, 9)[:-1], np.linspace(a, b, 9)[1:]))
    for i in range(bac + 1):
        a, c, y = x0 + i * .85, z0 + i * .85, .45 + .4 * i         # mép trong của bậc i
        d = .85 if i < bac else 0
        for s in (-1, 1):
            duoi, tren = (y - (.45 if i == 0 else .4), y) if i < bac else (0, y - .4)   # i = bac: tường ngoài
            mau = DUNG if i < bac else (75, 45, 30)
            for u, v in chia(-1, 1):                               # hai cạnh ngắn (sau lưng hai người chơi)
                hop([(u * a, duoi, s * c), (v * a, duoi, s * c), (v * a, tren, s * c), (u * a, tren, s * c)], mau)
                if d:
                    hop([(u * a, y, s * c), (v * a, y, s * c), (v * (a + d), y, s * (c + d)), (u * (a + d), y, s * (c + d))], MAT)
            doan = chia(-1, 1) if i >= 4 else [(u, v) for u, v in chia(-1, -G / c)] + chia(G / c, 1)
            for u, v in doan:                                      # hai cạnh dài
                hop([(s * a, duoi, u * c), (s * a, duoi, v * c), (s * a, tren, v * c), (s * a, tren, u * c)], mau)
                if d:
                    w = lambda t: t * (c + d) if i >= 4 or abs(abs(t) - G / c) > 1e-6 else t * c
                    hop([(s * a, y, u * c), (s * a, y, v * c), (s * (a + d), y, w(v)), (s * (a + d), y, w(u))], MAT)
            if i < 4:                                              # vách hầm
                for z in (-G, G):
                    hop([(s * a, 0, z), (s * (a + d), 0, z), (s * (a + d), y, z), (s * a, y, z)], (75, 45, 30))
            elif i == 4:                                           # miệng hầm
                hop([(s * a, 0, -G), (s * a, 0, G), (s * a, y - .4, G), (s * a, y - .4, -G)], (35, 25, 20))


def new_york(m, dat, hop, mat):
    """New York ban đêm theo ảnh mẫu new-york.jpg: sân trên bến cảng, tượng Nữ thần Tự do bên trái, Manhattan sáng đèn bên kia sông, cầu Brooklyn bên phải.
    Mặt sông thấp hơn sân 8 m và cảnh xa kéo gần, để ở mức phóng thường vẫn thấy chân phố."""
    D, SONG = -8, (95, 60, 35)
    m.to([(-300, D, -500), (300, D, -500), (300, D, 300), (-300, D, 300)], SONG)
    nha = lambda x, z, w, y1, mau, w1=None, y0=D: dung(m, lambda q, c: m.to(q, c, 2), x, z, w, y0, y1, mau, w1)
    if m.p[0] > 5:                                                 # góc Ngang sân: nhà dựng thẳng theo mặt tranh, kẻo Gemini vẽ nghiêng
        def nha(x, z, w, y1, mau, w1=None, y0=D):
            c = np.array((x, y0, z), float); u, v = m.X * w / 2, m.Y * (y1 - y0)
            m.to([c - u, c + u, c + u + v, c - u + v], mau, 2)
    rng = np.random.default_rng(12)
    mau = lambda: (int(rng.integers(95, 140)), int(rng.integers(75, 115)), int(rng.integers(60, 110)))
    if m.p[0] > 5:                                                 # góc Ngang sân: bờ bên kia sông ở phía trái sân
        m.to([(-300, D, -300), (-88, D, -300), (-88, D, 300), (-300, D, 300)], (60, 75, 60))
        for z in range(-170, 175, 9):
            nha(-112, z, 8.5, float(rng.uniform(-1, 9)), mau())
        for z in range(-170, 175, 9):
            nha(-96, z + 4, 7.5, float(rng.uniform(-4, 2)), mau())
    elif m.F[1] > -.8:                                             # nhìn gần thẳng xuống thì không thấy cảnh xa
        m.to([(-300, D, -400), (300, D, -400), (300, D, -76), (-300, D, -76)], (60, 75, 60))
        for x in range(-150, 151, 8):
            nha(x, -130, 7.5, float(rng.uniform(-3, 2)), mau())
        for x in range(-12, 45, 5):                                # cụm Manhattan
            nha(x, -92, 4.8, float(rng.uniform(0, 5)), mau())
        for x in range(-14, 48, 5):
            nha(x + 2, -82, 4.6, float(rng.uniform(-3, 3)), mau())
        nha(-6, -86, 6, 9, (175, 135, 90), 3.4); nha(-6, -85.9, .6, 17, (200, 170, 130), .1, 9)      # One World Trade Center
        nha(21, -86, 5, 6.5, (120, 160, 175), 3.4); nha(21, -85.9, .5, 11, (150, 190, 210), .1, 6.5)  # tháp Empire State
        m.to([(-24, D, -68), (-8, D, -68), (-9, D, -60), (-23, D, -60)], (60, 95, 60))           # đảo Liberty; tượng cao hơn thật để vượt khán đài
        nha(-16, -64, 6, -2.5, (120, 145, 165)); nha(-16, -63.9, 3.2, .5, (130, 155, 175), 2.6, -2.5)   # bệ
        nha(-16, -63.8, 2.2, 6, (150, 185, 120), 1.4, .5); nha(-16.9, -63.7, .6, 8.4, (150, 185, 120), .5, 5.4); nha(-16.9, -63.6, 1, 9.4, (80, 200, 250), .6, 8.4)
        for x in (39, 57):                                         # cầu Brooklyn
            nha(x, -72, 3, 1.5, (95, 115, 140))
        m.to([(30, -5, -72), (90, -5, -72), (90, -4.2, -72), (30, -4.2, -72)], (120, 130, 145), 2)
    B, ZB = 24, -21
    for x in (-B, B):                                              # tường bến cảng
        m.to([(x, D, ZB), (x, D, 40), (x, 0, 40), (x, 0, ZB)], (70, 75, 85), 2)
    m.to([(-B, D, ZB), (B, D, ZB), (B, 0, ZB), (-B, 0, ZB)], (70, 75, 85), 2)
    dat(-B, B, ZB, 40, (120, 115, 112))                            # mặt bến lát đá
    dat(-BX, BX, -BZ, BZ, (92, 122, 88))                           # nền sân xanh lá xám
    vong_bien(hop, ((105, 55, 25), KEM)); khan_dai_vong(hop, 6)
    ghe_nghi_trong_tai(m, hop)
    for s in (-1, 1):
        if m.p[0] < 5:                                             # góc Ngang sân nhìn màn hình thành tấm nghiêng nên bỏ
            x0, x1 = s * 9.6, s * 16.2                                 # màn hình LED lớn sau hai góc khán đài
            hop([(x0, 0, -19), (x1, 0, -19), (x1, 3.6, -19), (x0, 3.6, -19)], (75, 45, 30))
            hop([(x0, 3.6, -19), (x1, 3.6, -19), (x1, 7.4, -19), (x0, 7.4, -19)], (235, 190, 90))
        for z in (-20, 20):                                        # tháp đèn: cột trơn, dàn đèn lớn
            dung(m, hop, s * 19.5, z, .8, 0, 10, (100, 80, 65)); dung(m, hop, s * 19.5, z + .1, 5, 9.5, 12.5, (215, 245, 255))
        for z in (-12, 0, 12):                                     # bồn cây ngoài khán đài
            cay(m, hop, mat, s * 20, z, 1.5, 1.4)


# màu sân khi khác xanh lam và xanh ngọc: (hai ô phát bóng, vùng giữa), thứ tự lam, lục, đỏ
MAU_SAN = {'new-york': ((112, 62, 30), (150, 182, 112)), 'tp-hcm': ((124, 60, 68), (44, 105, 240)), 'da-nang': ((118, 108, 24), (192, 218, 140)), 'paris': ((165, 95, 40), (60, 100, 200)), 'tokyo': ((75, 75, 200), (170, 215, 240))}
BO_CUC = {'new-york': new_york, 'tp-hcm': tp_hcm, 'da-nang': da_nang, 'lantern': lantern, 'cong-vien': cong_vien, 'cipu': cipu, 'ha-noi': ha_noi, 'singapore': singapore, 'tokyo': tokyo, 'paris': paris}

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
