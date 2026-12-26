"""Tranh toàn thân, vùng vải và bóng vải của Serene, Ren, Marcus, Luiza ở cỡ cao 1800 (gấp rưỡi lưới đo 1200), như camille.py.
tranh/<mã>.jpg: tranh Trung duyệt. tranh/<mã>-tron.webp: cùng dáng mặc đồ trắng trơn (Gemini, 26/12/2026), chỉ dùng lấy nếp gấp và nét may của vải.
Khớp ảnh trơn vào tranh gốc bằng dòng quang học trên hai ảnh đã tô phẳng phần vải, nên mép vải trùng mép tranh gốc.
Dùng: python3 mau/nhan-vat-an/bon.py [mã ...] (chạy tại gốc kho). Ra: site/an/full/<mã>.webp, <mã>-m.png."""
import sys
from functools import lru_cache
from pathlib import Path
import cv2, numpy as np
from PIL import Image
D = Path(__file__).parent; R = D.parent.parent; RA = R / 'site/an/full'; H0, TI = 1200, 1.5
MUC = np.float32([34, 24, 34])  # nét mực trên vải
e = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))
mo = lambda a, s: cv2.GaussianBlur(np.asarray(a, np.float32), (0, 0), s)
# rong: bề ngang lưới. goc, tron: khung nhân vật trên hai ảnh nguồn (x0, x1, y0, y1). full: khung nhân vật trên lưới 1200.
BON = {
 'serene': dict(rong=532, goc=(115, 854, 355, 2044), tron=(150, 1103, 461, 2636), full=(6, 525, 7, 1194)),
 'ren': dict(rong=512, goc=(30, 791, 238, 2047), tron=(41, 1036, 317, 2638), full=(6, 505, 7, 1194)),
 'marcus': dict(rong=532, goc=(8, 865, 95, 2047), tron=(30, 1132, 124, 2640), full=(6, 527, 6, 1194)),
 'luiza': dict(rong=520, goc=(42, 859, 125, 2038), tron=(63, 1122, 164, 2628), full=(6, 514, 5, 1195)),
}
def lon(m, it): n, l, s, _ = cv2.connectedComponentsWithStats(m.astype(np.uint8), connectivity=4); return np.isin(l, [i for i in range(1, n) if s[i, 4] >= it])
def co(k): return round(BON[k]['rong'] * TI), round(H0 * TI)
def nan(k, a, khung):
    """Đưa ảnh nguồn về lưới gấp rưỡi theo khung nhân vật (hai chiều cùng tỉ lệ theo chiều cao, canh giữa chiều ngang)."""
    f = BON[k]['full']; sy = (khung[3] - khung[2]) / (f[3] - f[2]); sx = (khung[1] - khung[0]) / (f[1] - f[0]); W, H = co(k); s = sy / TI
    cx = (khung[0] + khung[1]) / 2 - (f[0] + f[1]) / 2 * sx; M = np.float32([[sx / TI, 0, cx], [0, s, khung[2] - f[2] * sy]])
    return cv2.warpAffine(a, M, (W, H), flags=cv2.INTER_AREA if s > 1.15 else cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP, borderValue=(255, 255, 255)) if s <= 1.15 else cv2.warpAffine(cv2.GaussianBlur(a, (0, 0), .35 * s), M, (W, H), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP, borderValue=(255, 255, 255))
@lru_cache(None)
def hai(k):
    b = BON[k]; g = np.asarray(Image.open(D / f'tranh/{k}.jpg').convert('RGB')); t = np.asarray(Image.open(D / f'tranh/{k}-tron.webp').convert('RGB')); return nan(k, g, b['goc']), nan(k, t, b['tron'])
def nen_ngoai(a):
    """Nền trắng thông ra mép ảnh, kèm khe kín giữa tay và thân (trắng tinh, to)."""
    mn = a.min(-1); w = (mn >= 238).astype(np.uint8); n, l, s, _ = cv2.connectedComponentsWithStats(w, connectivity=4); b = set(np.unique(np.r_[l[0], l[-1], l[:, 0], l[:, -1]])) - {0}; return l, s, b
# khung vùng đồ trên lưới 1200: trong khung này, chỗ trắng của ảnh trơn là vải. Chỗ khác màu trắng (băng tay, vợt) nằm ngoài.
VUNG = {
 'serene': [[(300, 184), (400, 184), (450, 225), (462, 350), (466, 520), (471, 640), (472, 690), (190, 690), (190, 650), (222, 575), (232, 470), (232, 230)]],
 'ren': [[(255, 190), (400, 190), (480, 235), (520, 385), (500, 412), (420, 412), (440, 600), (470, 760), (455, 785), (190, 785), (196, 590), (214, 420), (150, 412), (160, 250)]],
 'marcus': [[(262, 180), (410, 180), (470, 225), (452, 560), (478, 770), (478, 795), (185, 795), (190, 590), (204, 520), (216, 380), (200, 230)]],
 'luiza': [[(265, 225), (430, 225), (470, 330), (430, 520), (462, 610), (458, 680), (196, 680), (196, 640), (232, 520), (225, 330)]],
}
def khung(k):
    W, H = co(k); m = np.zeros((H, W), np.uint8)
    for p in VUNG[k]: cv2.fillPoly(m, [np.int32(np.float32(p) * TI)], 1)
    return m > 0
def vai_tron(k, g, t):
    """Vải trắng trên ảnh trơn, kể cả nếp xám và đường may bên trong. Khe nền nằm kín giữa tay và thân: tranh gốc cũng trắng ở đó, còn áo gốc có màu."""
    mx, mn = t.max(-1).astype(int), t.min(-1).astype(int); l, st, bien = nen_ngoai(t); gn = g.min(-1) > 222; dem = np.bincount(l.ravel(), gn.ravel(), len(st)) / np.maximum(st[:, 4], 1)
    for i in range(1, len(st)):
        if st[i, 4] > 30 and dem[i] > (.5 if st[i, 4] < 3000 else .72) and (k in ('ren', 'marcus') or st[i, 1] < HEM[k] * TI): bien.add(i)
    ngoai = np.isin(l, list(bien)); f = khung(k) & (mx - mn < 50) & (t[..., 0].astype(int) - t[..., 2] < 26) & (mn > 92) & ~ngoai; f = lon(f, 60)
    f = cv2.morphologyEx(f.astype(np.uint8), cv2.MORPH_CLOSE, e(9)) > 0; return lon(f & ~ngoai, 1500) | f & ~ngoai & (cv2.dilate(lon(f & ~ngoai, 1500).astype(np.uint8), e(9)) > 0), ngoai
HEM = {'serene': 520, 'ren': 585, 'marcus': 575, 'luiza': 535}  # gấu áo, cao gần đúng trên lưới 1200
def da(a):  # màu da, kể cả bóng trên da
    r, g, b = [a[..., i].astype(int) for i in range(3)]; return (r - b > 38) & (r - g > 14) & (r > 92) & (r - g < 100)
def khop(k):
    """Ảnh trơn và vùng vải của nó, nắn khít theo tranh gốc."""
    g, t = hai(k); v, ngoai = vai_tron(k, g, t); H, W = v.shape; gan = cv2.dilate(v.astype(np.uint8), e(13)) > 0; l, st, b = nen_ngoai(g)
    trang = np.isin(l, list(b)) | (g.min(-1) > 236) & (cv2.erode(ngoai.astype(np.uint8), e(5)) > 0); vg = gan & ~da(g) & ~trang & (cv2.erode(v.astype(np.uint8), e(25)) > 0) | gan & ~da(g) & ~trang & (g.max(-1) > 0) & (cv2.dilate(v.astype(np.uint8), e(5)) > 0)
    phang = lambda a, m: np.where(m[..., None], np.uint8([90, 170, 90]), a); A, B = [cv2.cvtColor(cv2.GaussianBlur(phang(x, m), (0, 0), 1.2), cv2.COLOR_RGB2GRAY) for x, m in ((g, vg), (t, v))]
    f = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); f.setVariationalRefinementAlpha(40); f.setFinestScale(1); F = f.calc(A, B, None); F = cv2.GaussianBlur(cv2.medianBlur(np.clip(F, -9, 9), 5), (0, 0), 5)
    Y, X = np.mgrid[0:H, 0:W].astype(np.float32); nan_ = lambda a, c: cv2.remap(a, X + F[..., 0], Y + F[..., 1], c, borderMode=cv2.BORDER_REPLICATE)
    return g, nan_(t, cv2.INTER_CUBIC), nan_(v.astype(np.float32), cv2.INTER_LINEAR) > .5, F, vg
# đường gấu áo (lưới 1200) để tách áo với quần, váy; máy dò lại theo nét mực đậm nhất quanh đường này
GAU = {'serene': [(200, 505), (234, 513), (280, 533), (330, 541), (390, 534), (440, 515), (480, 505)], 'ren': [(190, 574), (210, 577), (260, 592), (318, 600), (375, 595), (430, 580), (460, 574)],
       'marcus': [(190, 568), (212, 572), (265, 589), (326, 596), (390, 589), (443, 572), (470, 566)], 'luiza': [(200, 524), (228, 531), (275, 548), (330, 556), (385, 548), (429, 530), (470, 520)]}
def do_gau(k, t, v):
    """Dò gấu áo: đường liền theo cột, đi qua chỗ tối nhất của ảnh trơn trong dải quanh GAU."""
    H, W = v.shape; L = mo(t.mean(-1), 1.6); x = np.arange(W); y0 = np.interp(x / TI, *np.float32(GAU[k]).T) * TI; B = 13; b = np.arange(-B, B + 1); Q = np.stack([L[np.clip(np.round(y0 + d).astype(int), 0, H - 1), x] for d in b], 1) + np.abs(b) * .8
    co_ = np.stack([v[np.clip(np.round(y0 + d).astype(int), 0, H - 1), x] for d in b], 1).mean(1) > .5; Q[~co_] = np.abs(b) * 3.
    C = Q.copy(); P = np.zeros(Q.shape, int)
    for i in range(1, W):
        T = np.stack([np.r_[np.full(max(0, -j), 1e9), C[i - 1][max(0, j):len(b) + min(0, j)], np.full(max(0, j), 1e9)] + abs(j) * 14 for j in (-1, 0, 1)]); m = T.argmin(0); P[i] = m - 1; C[i] = Q[i] + T.min(0)
    j = int(C[-1].argmin()); y = np.zeros(W)
    for i in range(W - 1, -1, -1): y[i] = y0[i] + b[j]; j = int(np.clip(j + P[i][j], 0, len(b) - 1))
    return cv2.GaussianBlur(y.astype(np.float32)[None], (0, 0), 3, borderType=cv2.BORDER_REPLICATE)[0]
CO_AO = [(296, 186), (308, 219), (323, 229.5), (345, 233.5), (368, 229.5), (387, 218), (400, 190)]  # chân cổ đứng của Serene
@lru_cache(None)
def vai_net(k):
    """Cho scripts/tu-do/dung-bo-do.py: độ phủ áo, quần, cổ đứng (0..1) và bóng vải (1 là chỗ sáng thường), cỡ ảnh xuất."""
    g, t, v, F, vg = khop(k); H, W = v.shape; y = do_gau(k, t, v); Y, X = np.mgrid[0:H, 0:W].astype(np.float32)
    # nét viền của áo cũ nhuốm màu áo (đỏ, tím, vàng, xanh): phủ luôn, coi là nét mực
    dc, c = duc(k); r, gr, bl = [c[..., i] for i in range(3)]; sat = {'serene': (r > gr + 22) & (bl > gr - 7), 'ren': (bl > r + 5) & (bl > gr + 12) | (r > gr + 70) & (bl < 110), 'marcus': (r > bl + 105) & (gr > 105) | (c.max(-1) < 70) & (c.max(-1) - c.min(-1) < 9), 'luiza': (gr > r + 12)}[k]
    ria = cv2.dilate(v.astype(np.uint8), e(21 if k == 'serene' else 11)) > 0; vt = ria & ~v & sat & (dc > 0); vt = vt & (cv2.dilate(v.astype(np.uint8), e(7)) > 0) | vt & cv2.dilate((vt & (cv2.dilate(v.astype(np.uint8), e(5)) > 0)).astype(np.uint8), e(7)).astype(bool)
    con = (cv2.dilate(v.astype(np.uint8), e(5)) > 0) & ~v & ~da(g) & (g.min(-1) < 200); phu = mo(v | con | vt, .7)
    a = cv2.bilateralFilter(t, 7, 18, 2.2).astype(np.float32); L = a @ np.float32([.3, .59, .11]); nen = np.percentile(L[v], 60); s = np.interp(L / nen, [0, .22, .40, .56, .70, .80, .88, .95, 1, 1.06], [.05, .10, .30, .50, .62, .70, .80, .95, 1, 1.02]).astype(np.float32)
    s = np.where(~v & (vt | (L / nen > .9)), np.minimum(s, .12), s)  # ngoài vải mới: coi là nét viền
    tren = Y < y[None]; ao, quan = phu * tren, phu * ~tren; co_ = ao * (Y < np.interp(X, *(np.float32(CO_AO) * TI).T)) if k == 'serene' else ao * 0; return ao, quan, co_, s, nen
@lru_cache(None)
def net(k):
    """Tranh gốc với nét của ảnh trơn: ngoài vùng đồ thì lấy ảnh trơn (cùng tranh, nét gấp đôi), trong vùng đồ giữ màu và hình in của tranh gốc, thêm nét mực của ảnh trơn.
    Tóc của Ren, chỗ băng trán của Marcus là của tranh gốc."""
    g, t, v, F, vg = khop(k); H, W = v.shape; Y, X = np.mgrid[0:H, 0:W] / np.float32(TI); C = g.astype(np.float32); T = t.astype(np.float32); G = np.clip(cv2.addWeighted(C, 1.5, mo(C, 1.2), -.5, 0), 0, 255)
    L = T @ np.float32([.3, .59, .11]); muc = np.clip((L / np.percentile(L[v], 60) - .12) / .5, 0, 1)[..., None]; do_ = G * (.25 + .75 * muc) if k in ('serene', 'luiza') else G * (.4 + .6 * muc)
    goc = v.astype(np.float32); goc = cv2.dilate(goc, e(3))
    if k == 'ren':
        toc = (C.max(-1) < 128) & (C[..., 2] > C[..., 0] - 6) & (Y < 208); mat = sum((((X - x) / 23) ** 2 + ((Y - 125) / 11) ** 2 < 1) for x in (291.5, 345)) > 0; toc = lon(cv2.morphologyEx((toc & ~mat).astype(np.uint8), cv2.MORPH_OPEN, e(3)), 500) | (Y < 100)
        goc = np.maximum(goc, cv2.dilate(toc.astype(np.uint8), e(7)) * 2. * ~mat)
        o = cv2.fillPoly(np.zeros((H, W), np.uint8), [np.int32(np.float32([(256, 116), (258, 150), (276, 172), (286, 190), (286, 214), (366, 214), (364, 172), (392, 150), (391, 116)]) * TI)], 1) > 0; goc = np.maximum(goc, ((Y < 206) & ~o) * 2.)  # quanh mặt, tai, cổ: tóc hai bên là của tranh gốc
    if k == 'marcus': bt = lon((T.min(-1) > 150) & (T.max(-1) - T.min(-1) < 40) & (Y > 48) & (Y < 109) & (X > 258) & (X < 386), 60); goc = np.maximum(goc, (cv2.dilate(cv2.morphologyEx(bt.astype(np.uint8), cv2.MORPH_CLOSE, e(35)), e(15)) > 0) * 2.)
    do_ = np.where((goc > 1.5)[..., None], G, do_); m = mo(np.minimum(goc, 1), 1.0 if k != 'ren' else 1.0); m = np.where(Y < 118, mo(np.minimum(goc, 1), 2.5 if k == 'marcus' else 1.4), m)[..., None] if k in ('ren', 'marcus') else m[..., None]
    return np.clip(do_ * m + T * (1 - m), 0, 255).astype(np.uint8)
# khuôn mặt (tâm, bán kính), ô bàn tay phải (x0, y0, x1, y1), hết vùng tóc (y)
KHE = {'serene': ((340, 138, 56, 72), (473, 590, 520, 700), 186), 'ren': ((317, 140, 56, 70), (432, 600, 500, 720), 196), 'marcus': ((330, 130, 60, 72), (447, 590, 520, 712), 170), 'luiza': ((335, 150, 66, 76), (463, 590, 516, 706), 228)}
@lru_cache(None)
def duc(k):
    """Độ đục và màu của nhân vật. Nền ngoài, khe giữa tay và thân theo tranh/<mã>-duc.png (đã soi tay khi làm tranh lần đầu, cỡ 1200), mép dò lại theo độ đậm của nét ở cỡ này."""
    g = net(k); cu = cv2.resize(np.asarray(Image.open(D / f'tranh/{k}-duc.png').convert('L')), None, fx=TI, fy=TI, interpolation=cv2.INTER_CUBIC).astype(np.float32) / 255; H, W = g.shape[:2]; o = np.zeros((H, W), np.float32); h, w = min(H, cu.shape[0]), min(W, cu.shape[1]); o[:h, :w] = np.clip(cu[:h, :w], 0, 1)
    mn = mo(g.min(-1), .6); trong = cv2.erode((o > .5).astype(np.uint8), e(7)) > 0; xa = cv2.dilate((o > .35).astype(np.uint8), e(9)) == 0
    # khe trắng còn sót giữa các lọn tóc và ngón tay: trắng trong các ô này là nền (trừ khuôn mặt)
    Y, X = np.mgrid[0:H, 0:W] / np.float32(TI); (mx, my, rx, ry), (x0, y0, x1, y1), day = KHE[k]; khe = (Y < day) & (((X - mx) / rx) ** 2 + ((Y - my) / ry) ** 2 > 1) | (X > x0) & (X < x1) & (Y > y0) & (Y < y1)
    trang = cv2.dilate((khe & (g.min(-1) > 214)).astype(np.uint8), e(5)) > 0; trong &= ~trang
    # nền: mảng trắng nằm ngoài hình. Nét viền trên nền trắng: độ phủ tính theo độ đậm, màu tách khỏi nền trắng, nên nét trơn và đúng độ dày của tranh
    mn = g.min(-1).astype(np.float32); n, l, st, _ = cv2.connectedComponentsWithStats((mn >= 205).astype(np.uint8), connectivity=4); dem = np.bincount(l.ravel(), (o < .5).ravel(), n) / np.maximum(st[:, 4], 1)
    nen = (np.isin(l, [i for i in range(1, n) if dem[i] > .6 or i == l[0, 0]]) | trang & (mn >= 205)) & ~trong | xa & (mn >= 170); gan = cv2.dilate(nen.astype(np.uint8), e(5)) > 0
    al = np.where(nen, np.clip((236 - mn) / 190, 0, 1), np.where(gan, np.clip((246 - mn) / 190, 0, 1), 1)).astype(np.float32); al[al < .04] = 0
    con = lon(al > .5, 400); al = np.where(cv2.dilate(con.astype(np.uint8), e(5)) > 0, al, 0); c = g.astype(np.float32); a = np.maximum(al, .05)[..., None]
    return al, np.where((al < 1)[..., None], np.minimum(np.clip((c - 255 * (1 - a)) / a, 0, 255), cv2.erode(c, e(5)) + 12), c)
# ---- giày: vẽ vùng trên tranh Serene (lưới 1200), ba người kia suy ra bằng các điểm mốc; đế tách theo màu
THAN, CO, LUOI, DAY, GIUA, NGOAI, GOT = 1, 2, 3, 4, 5, 6, 7
MOC = [  # chiếc bên trái: mũi, đỉnh lưỡi gà, đỉnh gót, góc sau đế, đáy, nút dây, chỗ trũng cổ giày. Chiếc bên phải: đỉnh lưỡi gà, nút dây, đáy, mép phải, mép trái, đế sau, hai đầu dây dưới
 {'serene': [(196, 1152), (277, 1069), (322, 1074), (336, 1130), (240, 1172), (272, 1088), (311, 1095)], 'ren': [(149, 1153), (235, 1065), (287, 1071), (299, 1134), (195, 1171), (228, 1084), (274, 1092)],
  'marcus': [(139, 1156), (226, 1064), (277, 1072), (292, 1141), (185, 1176), (214, 1086), (265, 1094)], 'luiza': [(193, 1157), (271, 1073), (314, 1077), (329, 1132), (228, 1174), (264, 1092), (304, 1096)]},
 {'serene': [(474, 1077), (477, 1095), (485, 1193), (524, 1165), (447, 1165), (439, 1140), (455, 1136), (500, 1140)], 'ren': [(444, 1074), (447, 1093), (455, 1192), (497, 1165), (419, 1172), (410, 1138), (426, 1128), (474, 1140)],
  'marcus': [(452, 1070), (455, 1094), (467, 1193), (509, 1165), (429, 1165), (411, 1135), (434, 1135), (484, 1139)], 'luiza': [(462, 1081), (463, 1101), (476, 1194), (513, 1173), (437, 1174), (430, 1138), (447, 1125), (492, 1145)]}]
MAU = [dict(tat=[(274, 1030), (320, 1030), (319, 1089), (312, 1094), (302, 1092), (293, 1086), (291, 1078), (285, 1070), (274, 1067)], luoi=[(260, 1090), (263, 1074), (271, 1068), (285, 1069), (292, 1078), (294, 1087), (290, 1096), (275, 1091)],
            co=[(293, 1086), (302, 1092), (312, 1095), (319, 1090), (319, 1070), (326, 1075), (324, 1094), (313, 1101), (300, 1099), (291, 1094)], got=[(323, 1070), (330, 1084), (333, 1100), (337, 1123), (319, 1129), (316, 1112), (319, 1092)],
            day=[(243, 1097), (252, 1087), (266, 1083), (285, 1088), (292, 1098), (290, 1110), (286, 1132), (279, 1120), (262, 1120), (252, 1128), (230, 1125), (240, 1111)]),
       dict(tat=[(444, 1030), (492, 1030), (493, 1084), (489, 1089), (485, 1079), (474, 1076), (462, 1078), (456, 1086), (454, 1098), (446, 1091)], luoi=[(455, 1099), (456, 1086), (463, 1078), (475, 1076), (485, 1078), (490, 1088), (491, 1099), (478, 1096), (465, 1098)],
            co=[(444, 1092), (449, 1092), (456, 1100), (452, 1106), (444, 1104)], got=[], day=[(451, 1103), (460, 1097), (478, 1094), (495, 1098), (507, 1106), (505, 1118), (498, 1122), (500, 1142), (462, 1143), (457, 1137), (451, 1137), (456, 1118)])]
def giay(k, c, al):
    """Bản đồ phần giày như site/full/<mã>-g.png: đỏ = phần x 25, lục = độ sáng x 200, lam = chân nào. Kèm phép đổi điểm ảnh sang (u, v) của giày."""
    H, W = al.shape; Y, X = np.mgrid[0:H, 0:W]; a = cv2.bilateralFilter(c.astype(np.uint8), 5, 22, 2).astype(np.float32); r, g, b = [a[..., i] for i in range(3)]; L = a @ np.float32([.299, .587, .114]); mn = a.min(-1); phan = np.zeros((H, W), np.uint8); chan = phan.copy(); sang = np.zeros((H, W), np.float32); bang = []
    mau_de = {'serene': (r > g + 45) & (L > 45), 'ren': mn > 150, 'marcus': (r > b + 60) & (L > 95), 'luiza': mn > 150}[k]
    for i in (0, 1):
        A = np.c_[np.float32(MOC[i]['serene']), np.ones(len(MOC[i]['serene']))]; M = np.linalg.lstsq(A, np.float32(MOC[i][k]), rcond=None)[0]; N = np.linalg.lstsq(np.c_[np.float32(MOC[i][k]), np.ones(len(A))], np.float32(MOC[i]['serene']), rcond=None)[0]
        ve = lambda ds: cv2.fillPoly(np.zeros((H, W), np.uint8), [np.int32(np.round((np.c_[np.float32(ds), np.ones(len(ds))] @ M) * TI * 16))], 1, cv2.LINE_8, 4) > 0 if ds else np.zeros((H, W), bool)
        q = np.float32(MOC[i][k]); x0, x1, y0 = q[:, 0].min() - 8, q[:, 0].max() + 8, q[:, 1].min() - 4; o = (X > x0 * TI) & (X < x1 * TI) & (Y > y0 * TI) & (al > .3) & ~ve(MAU[i]['tat']); o = lon(o, 4000)
        m = MAU[i]; tren = ve([(190, 1000), (340, 1000), (340, 1108), (300, 1124), (262, 1141), (190, 1141)] if i == 0 else [(430, 1000), (530, 1000), (530, 1152), (505, 1164), (470, 1166), (452, 1150), (447, 1128), (430, 1124)])
        de = o & mau_de & ~tren; de = lon(de, 60); thn = o & ~mau_de & (L > {'serene': 120, 'ren': 40, 'marcus': 30, 'luiza': 70}[k]); thn = lon(thn, 80) & ~de
        if k == 'serene': thn = o & (mn > 110) & ~de
        dd, dt = [cv2.distanceTransform((~z).astype(np.uint8), cv2.DIST_L2, 5) for z in (de, thn)]; la_de = o & (dd < dt)
        ph = np.where(o, THAN, 0).astype(np.uint8)
        for ten, ma in (('co', CO), ('got', GOT), ('luoi', LUOI), ('day', DAY)): ph[ve(m[ten]) & o & ~la_de] = ma
        cot = np.where(la_de.sum(0) > 2)[0]; tr = np.float32([np.where(la_de[:, x])[0].min() for x in cot]); du = np.float32([np.where(la_de[:, x])[0].max() for x in cot]); tr, du = [cv2.GaussianBlur(cv2.medianBlur(v[None], 5), (0, 0), 3, borderType=cv2.BORDER_REPLICATE)[0] for v in (tr, du)]
        f = (Y - np.interp(X, cot, tr)) / np.maximum(np.interp(X, cot, du - tr), 1); ph[la_de] = np.where(f[la_de] > .62, NGOAI, GIUA)
        phan = np.where(o, ph, phan); chan = np.where(o, i * 255, chan)
        for z in (la_de, o & ~la_de):  # độ sáng so với màu của chính mảng đó, nét mực về 0
            tot = np.percentile(L[z], 62); muc = 20 if k != 'serene' or z is la_de else 40; sg = np.clip((L - muc) / max(tot - muc, 1), 0, 1.12); sg = np.where(sg > 1, 1 + (sg - 1) * .5, sg); sang[z] = sg[z] ** (.8 if tot < 110 else 1)
        if k == 'marcus': z = (ph == DAY) & (L > 95); w = (ph == DAY) & ~z; sang[z] = np.clip(L[z] / 175, 0, 1.05); phan[w & o] = THAN  # dây vàng tách theo màu
        u0, u1, v0, v1 = (190, 340, 1066, 1174) if i == 0 else (438, 526, 1076, 1194); bang.append([[round(float(c_), 6) for c_ in (N[0, 0] / TI / (u1 - u0), N[1, 0] / TI / (u1 - u0), (N[2, 0] - u0) / (u1 - u0))], [round(float(c_), 6) for c_ in (N[0, 1] / TI / (v1 - v0), N[1, 1] / TI / (v1 - v0), (N[2, 1] - v0) / (v1 - v0))]])
    return phan, np.where(al < .95, np.minimum(sang, .12), sang), chan, bang
if __name__ == '__main__':
    import json
    for k in sys.argv[1:] or BON:
        al, c = duc(k)
        Image.fromarray(np.clip(np.dstack([c, al * 255]) + .5, 0, 255).astype(np.uint8)).save(RA / f'{k}.webp', quality=94, method=6)
        ao, quan, _, s, nen = vai_net(k); phan, sg, chan, bang = giay(k, c, al); gi = (phan > 0).astype(np.float32); vm = np.where(ao > .02, 85, np.where(quan > .02, 170, np.where(gi > 0, 255, 0))); phu = np.maximum(np.maximum(ao, quan), gi) * al; lech = np.clip(128 + (np.where(gi > 0, sg, s) - 1) * 127, 0, 255)
        Image.fromarray(np.uint8(np.dstack([vm, np.where(vm > 0, phu * 255, 0), np.where(vm > 0, lech, 128)]))).save(RA / f'{k}-m.png', optimize=True)
        ys, xs = np.where(phan > 0); x0, y0 = xs.min(), ys.min(); q = np.s_[y0:ys.max() + 1, x0:xs.max() + 1]; Image.fromarray(np.dstack([phan * 25, np.round(np.clip(sg, 0, 1.2) * 200).astype(np.uint8) * (phan > 0), chan])[q].astype(np.uint8)).save(RA / f'{k}-g.png', optimize=True)
        print(f" {k}:{json.dumps([int(x0), int(y0), *bang], separators=(',', ':'))},", flush=True)
