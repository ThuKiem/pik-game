"""Sửa tay ba chỗ vô lý trên ảnh cầm cúp (chạy một lần trên ảnh Gemini gốc 2048): python3 mau/nhan-vat-an/sua_cup.py <mã> <ảnh gốc>
su: bỏ quai cúp bên trái chạy vắt qua cổ (vẽ lại cổ, cổ áo, thân áo), xoá vệt mờ trên cổ tay; ian: mái tóc bị bạc một mảng."""
import sys
import cv2, numpy as np
from PIL import Image
k, goc = sys.argv[1:3]; C = np.asarray(Image.open(goc).convert('RGB')).astype(np.float32).copy(); H, W = C.shape[:2]; Y, X = np.mgrid[:H, :W].astype(np.float32)
def cong(P, n=24):  # đường cong trơn qua các điểm (Catmull-Rom)
    P = np.float32(P); Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); r = []
    for i in range(1, len(Q) - 2):
        t = np.linspace(0, 1, n, endpoint=False)[:, None]; a, b, c, d = Q[i - 1:i + 3]
        r.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    return np.vstack(r + [P[-1:]])
def vung(P, mem=0):  # mặt nạ đa giác khử răng cưa
    P = np.float32(P); m = np.zeros((H, W), np.float32); x0, y0 = np.maximum(np.floor(P.min(0)).astype(int) - 2, 0); x1, y1 = np.minimum(np.ceil(P.max(0)).astype(int) + 3, (W, H))
    b = np.zeros(((y1 - y0) * 8, (x1 - x0) * 8), np.uint8); cv2.fillPoly(b, [np.round((P - (x0, y0)) * 8).astype(np.int32)], 255); m[y0:y1, x0:x1] = cv2.resize(b, (x1 - x0, y1 - y0), interpolation=cv2.INTER_AREA) / np.float32(255)
    return cv2.GaussianBlur(m, (0, 0), mem) if mem else m
def phu(m, mau): global C; C = C * (1 - m[..., None]) + np.float32(mau) * m[..., None]
def net(P, day, mau=(82, 36, 20)):  # nét bút thon hai đầu nếu day là cặp số
    L = cong(P) if len(P) > 2 else np.float32(P); d = np.gradient(L, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True); n = np.c_[-d[:, 1], d[:, 0]]
    r = np.interp(np.linspace(0, 1, len(L)), np.linspace(0, 1, len(day)), day)[:, None] / 2; phu(vung(np.vstack([L + n * r, (L - n * r)[::-1]])), mau)
def tron(chon):  # màu nền trơn: mặt phẳng khớp với các điểm mẫu quanh chỗ sửa
    A = np.c_[X[chon], Y[chon], np.ones(chon.sum())]; h, *_ = np.linalg.lstsq(A, C[chon], rcond=None)
    return np.clip(X[..., None] * h[0] + Y[..., None] * h[1] + h[2], 0, 255)
if k == 'su':
    s = 1200 / (400 * W / 1932); D = lambda *P: [(int(680 * W / 1932) + x / s, int(760 * W / 1932) + y / s) for x, y in P]
    hop = vung(D((0, 0), (1200, 0), (1200, 1110), (0, 1110))) > .5; R, G, B = C[..., 0], C[..., 1], C[..., 2]
    sang = hop & (R > 240) & (abs(G - 135) < 14) & (B < 85) & (vung(D((180, 390), (420, 440), (690, 760), (690, 960), (560, 800), (400, 640), (330, 480))) > .5)
    toi = hop & (R > 200) & (R < 232) & (abs(G - 90) < 16) & (B < 65) & (vung(D((640, 330), (740, 160), (790, 600), (720, 540))) > .5)
    da = hop & (G > 165) & (vung(D((130, 150), (290, 160), (350, 300), (330, 320), (140, 215))) > .5); print(sang.sum(), toi.sum(), da.sum())
    duoi = hop & (R > 200) & (R < 232) & (abs(G - 90) < 16) & (B < 65) & (vung(D((740, 975), (900, 930), (960, 1040), (760, 1010))) > .5)
    S, T = tron(sang), tron(toi | duoi); bong = np.float32(np.median(np.vstack([C[vung(D(*q)) > .5] for q in (((215, 185), (272, 185), (300, 235), (262, 222)), ((515, 240), (560, 250), (560, 290), (535, 290)))]), 0))
    quai = D((262, 131), (292, 212), (326, 290), (318, 330), (345, 372), (400, 440), (500, 540), (590, 650), (668, 745), (664, 790), (662, 860), (680, 930), (735, 968), (795, 976), (860, 950), (893, 905), (880, 860), (850, 760), (815, 660), (800, 612), (700, 490), (600, 390), (545, 322), (498, 240), (470, 170), (446, 131))
    M = vung(quai); giu = C.copy()
    # thân áo: nền sáng, mảng tối cạnh cúp
    phu(M, S); phu(M * vung(np.vstack([cong(D((640, 372), (668, 430), (705, 560), (735, 690), (728, 820), (716, 900), (690, 940))), D((690, 1000), (1000, 1060), (900, 500), (760, 300))]), .7), T)
    # cổ và viền cổ áo
    co = np.vstack([cong(D((318, 324), (372, 341), (430, 352), (490, 348), (545, 326))), D((590, 260), (500, 100), (250, 100), (240, 250))]); phu(M * vung(co), bong)
    C = giu * (1 - M[..., None]) + C * M[..., None]
    cb = vung(D((136, 122), (497, 122), (508, 180), (584, 235), (576, 290), (548, 320), (490, 346), (430, 350), (372, 339), (328, 292), (250, 222), (140, 184)), .5); phu(cb * np.clip((C[..., 1] - 112) / 25, 0, 1), bong)  # cổ một màu bóng cằm
    net(D((318, 324), (372, 341), (430, 352), (490, 348), (548, 324)), (5, 5, 5)); net(D((396, 422), (440, 430), (500, 434), (550, 420), (600, 386)), (2, 2.3, 2.3))
    net(D((752, 118), (764, 250), (783, 450), (806, 610), (842, 740), (884, 850), (935, 945), (1000, 1035)), (5, 5.4, 5.6, 5.6, 5)); net(D((500, 107), (440, 114), (360, 117), (250, 111)), (6, 9, 9, 6))
    # vệt mờ trên cổ tay: lấy màu vàng ngay bên trái và phải, nối ngang
    q = 800 / (200 * W / 1932); E = lambda *P: [(int(1050 * W / 1932) + x / q, int(1060 * W / 1932) + y / q) for x, y in P]
    m = vung(E((262, 333), (290, 262), (328, 218), (372, 216), (410, 240), (588, 258), (580, 310), (548, 384), (520, 362), (400, 352)))
    xs, ys = np.where(m.max(0) > 0)[0], np.where(m.max(1) > 0)[0]; F = C.copy(); tr0 = None; lay = lambda v: v[2] < 110 and v[0] > 165
    for y in ys:
        c = np.where(m[y] > 0)[0]; a, b = c[0] - 3, c[-1] + 3; t = ((np.arange(a, b + 1) - a) / (b - a))[:, None]
        tr = np.median(C[y, a - 6:a], 0); ph = np.median(C[y, b:b + 6], 0); tr = tr if lay(tr) else tr0; ph = ph if lay(ph) else tr; tr0 = tr; F[y, a:b + 1] = tr * (1 - t) + ph * t
    C = C * (1 - m[..., None]) + F * m[..., None]
if k == 'ian':
    s = 1200 / (300 * W / 1932); D = lambda *P: [(int(760 * W / 1932) + x / s, int(260 * W / 1932) + y / s) for x, y in P]
    # mảng bạc: giữ nét và sáng tối tương đối, kéo về nâu của tóc
    m = vung(D((290, 330), (330, 270), (510, 270), (560, 400), (665, 615), (520, 598), (425, 540), (340, 440)), 1.2); L = C.mean(2); r, g, b = C[..., 0], C[..., 1], C[..., 2]
    toc = m * np.clip((L - 30) / 25, 0, 1) * (r - b < 45); muc = 82 - 14 * np.clip((Y - D((0, 300))[0][1]) / (300 / s), 0, 1); moi = np.minimum(L, muc)[..., None] / 82 * np.float32((92, 80, 72)); C = C * (1 - toc[..., None]) + moi * toc[..., None]
Image.fromarray(C.round().clip(0, 255).astype(np.uint8)).save(f'mau/nhan-vat-an/tranh/{k}-cup.webp', quality=92, method=4)
