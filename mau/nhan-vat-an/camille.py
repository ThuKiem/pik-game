"""Tranh toàn thân và mặt nạ của Camille, dựng thẳng từ tranh gốc 1530 x 2720 (tranh/camille.webp, Gemini): python3 mau/nhan-vat-an/camille.py (chạy tại gốc kho).
Ra: site/full/camille.webp và camille-m.png, cao 1800 (chín người kia cao 1200) để hình mặc đồ thật nét. Số đo ghi trên lưới cao 1200, đổi sang ảnh bằng TI.
Mặt nạ như src/tach_vung_ao.py: đỏ 85 áo, 170 váy, 255 giày; lục độ phủ; lam 128 + độ sáng lệch. Áo và váy chia ở đường may trên của cạp."""
import sys
from pathlib import Path
import cv2, numpy as np
from PIL import Image
D = Path(__file__).parent; R = D.parent.parent; RA = R / 'site/full'
W0, H0, TI = 516, 1200, 1.5; K = 2.08  # rộng, cao của lưới; ảnh xuất / lưới; tranh gốc / lưới
CAP = [(222, 397.5), (233, 401), (247, 405), (270, 408.3), (300, 409), (330, 407), (350, 404), (369, 400.5), (384, 397)]  # đường may trên của cạp váy
e = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))
MUC = np.float32([40, 20, 46])  # nét mực trên vải
def lon(m, it): n, l, s, _ = cv2.connectedComponentsWithStats(m.astype(np.uint8), connectivity=4); return np.isin(l, [i for i in range(1, n) if s[i, 4] >= it])


def goc():
    """Tranh gốc cắt sát (chưa nhân alpha), độ đục, tỉ lệ so với lưới 1200."""
    a = np.asarray(Image.open(D / 'tranh/camille.webp').convert('RGB')).astype(np.float32); mn = a.min(-1)
    _, l = cv2.connectedComponents((mn >= 240).astype(np.uint8), connectivity=4); b = set(np.unique(np.r_[l[0], l[-1], l[:, 0], l[:, -1]])) - {0}
    for x, y in ((953, 963), (591, 1067)): c = l[y - 14:y + 15, x - 14:x + 15]; b.add(int(np.bincount(c[c > 0]).argmax()))  # hai khe giữa tay và thân
    nen = np.isin(l, list(b))
    for x0, y0, x1, y1 in ((618, 396, 638, 456), (652, 434, 668, 472), (484, 1328, 505, 1366)): nen[y0:y1, x0:x1] |= mn[y0:y1, x0:x1] >= 226  # khe nhỏ: sau lọn tóc, cạnh bông tai, giữa ngón tay cầm vợt
    ys, xs = np.where(~nen); x0, y0 = xs.min() - 8, ys.min() - 8; ch, cw = round(H0 * K), round(W0 * K)
    # mép: độ đục theo độ đậm của nét, bỏ màu trắng lẫn vào
    gan = cv2.dilate(nen.astype(np.uint8), e(9)) > 0; al = np.where(nen, 0, 1.).astype(np.float32); al = np.where(gan & ~nen, np.clip((255 - mn) / 150, 0, 1), al)
    rgb = np.where((al < 1)[..., None] & ~nen[..., None], np.clip((a - (1 - al[..., None]) * 255) / np.maximum(al, .02)[..., None], 0, 255), a)
    def cat(v, k): o = np.full((ch, cw) + v.shape[2:], k, v.dtype); h, w = min(ch, len(v) - y0), min(cw, v.shape[1] - x0); o[:h, :w] = v[y0:y0 + h, x0:x0 + w]; return o
    goc.xy = x0, y0; return cat(rgb, 0), cat(al, 0), K


def vung(a, al, k):
    """Vải tím của đầm (kể cả nét mực viền đầm), cổ đứng, giày; tính trên tranh gốc."""
    f = a / 255; mx, mi = f.max(-1), f.min(-1); C = mx - mi; H, W = C.shape; Y, X = np.mgrid[0:H, 0:W].astype(np.float32); X, Y = X / k, Y / k
    r, g, b = f[..., 0], f[..., 1], f[..., 2]; tim = (b > g + .10) & (r > g + .06) & (b > r - .02) & (al > .5)  # tím; da và tóc có đỏ trội
    muc = (mx < .36) & (b > g + .035) & (b >= r - .015) & (al > .3)  # nét mực tím sẫm
    khung = (Y > 172) & (Y < 706) & ~((Y > 500) & (X < np.interp(Y, [500, 540, 580, 600, 620, 640, 660], [186, 183, 178, 174, 168, 161, 159])))
    lo = lon(tim & khung, 300); vai = cv2.morphologyEx(lo.astype(np.uint8), cv2.MORPH_CLOSE, e(7)) > 0
    vai = vai & (tim | muc) | (muc & khung & (cv2.dilate(lo.astype(np.uint8), e(17)) > 0)); vai = lon(vai, 300)
    vai = cv2.morphologyEx(vai.astype(np.uint8), cv2.MORPH_CLOSE, e(3)) > 0
    return vai & (al > 0), X, Y


def vai_net():
    """Cho scripts/tu-do/dung-bo-do.py: độ phủ áo, váy, cổ đứng (0..1) và bóng vải (1 là chỗ sáng thường), cỡ ảnh xuất."""
    a, al, k = goc(); vai, X, Y = vung(a, al, k); ao = vai & (Y < np.interp(X, *np.array(CAP).T)); co = ao & (Y < 206) & (X > 278) & (X < 346)
    m = cv2.bilateralFilter(a, 7, 16, 2.2); L = m @ np.float32([.3, .59, .11]); nen = np.percentile(L[vai], 62)
    s = np.interp(L / nen, [0, .24, .42, .55, .67, .80, 1, 1.12, 1.4], [.05, .10, .32, .68, .79, .89, 1, 1.05, 1.10]).astype(np.float32); loi = cv2.erode(vai.astype(np.uint8), e(3)) > 0; _, lab = cv2.distanceTransformWithLabels((~loi).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); ys, xs = np.where(loi); bang = np.zeros(lab.max() + 1, np.float32); bang[lab[ys, xs]] = s[ys, xs]; s = np.where(loi, s, bang[lab])  # ngoài mép vải: lấy bóng của điểm vải gần nhất, để thu nhỏ không lẫn nền sáng vào nét viền
    return thu(ao), thu(vai & ~ao), thu(co), thu(s), nen


def thu(v): return cv2.resize(v.astype(np.float32), (round(W0 * TI), round(H0 * TI)), interpolation=cv2.INTER_AREA)


# giày (số đo trên ảnh xuất, cao 1800): giày lười không dây. Miếng giữa là lưỡi gà, đai trên cổ giày là cổ, miếng sau là gót.
THAN, CO, LUOI, GIUA, NGOAI, GOT = 1, 2, 3, 5, 6, 7
TRUOC = [(440, 1641), (444, 1641), (449, 1634), (456, 1629), (465, 1626), (475, 1628), (482, 1634), (488, 1643), (495, 1644), (497, 1627), (502, 1640), (504, 1655), (504, 1675), (506, 1690), (509, 1710), (511, 1725), (513, 1740), (513, 1756), (508, 1770), (498, 1780), (483, 1787), (462, 1790), (443, 1787), (429, 1779), (420, 1767), (416, 1750), (418, 1730), (424, 1713), (429, 1695), (431, 1675), (431, 1655), (434, 1640), (440, 1627)]  # bao ngoài chiếc giày trước, che một phần chiếc sau
ONG = [(441, 1570), (497, 1570), (499, 1640), (438, 1640)]  # cổ chân trước, cũng che chiếc sau
GIAY = [dict(khung=(336, 1586, 530, 1730), de=1645, luoi=[[(426, 1609), (431, 1601), (442, 1601), (442, 1630), (436, 1637), (420, 1652), (405, 1668), (395, 1664), (385, 1662), (400, 1645), (412, 1628)]],
             co=[[(368, 1671), (384, 1662), (402, 1643), (414, 1624), (426, 1608), (418, 1608), (406, 1622), (393, 1642), (378, 1659)]], got=[[(496, 1618), (508, 1613), (510, 1589), (518, 1594), (524, 1620), (528, 1652), (500, 1664)]]),
        dict(khung=(412, 1620, 517, 1794), de=1690, bao=TRUOC, luoi=[[(446, 1642), (451, 1634), (458, 1629), (467, 1626), (476, 1629), (483, 1636), (487, 1644), (483, 1648), (480, 1665), (478, 1690), (478, 1712), (462, 1709), (446, 1712), (448, 1690), (448, 1665), (447, 1650)]],
             co=[[(434, 1638), (446, 1641), (449, 1657), (440, 1659), (430, 1658)], [(483, 1646), (490, 1643), (497, 1626), (504, 1645), (505, 1658), (481, 1658)]], got=[])]


def hinh(p, x0, y0, x1, y1): t = np.zeros((y1 - y0, x1 - x0), np.uint8); cv2.fillPoly(t, [np.int32([((x - x0) * 16, (y - y0) * 16) for x, y in p])], 1, cv2.LINE_8, 4); return t > 0


def ban_do_giay(c, al):
    """Bản đồ phần giày như site/full/<mã>-g.png: đỏ = phần x 25, lục = độ sáng x 200, lam = chân nào. c: ảnh xuất chưa nhân alpha."""
    H, W = al.shape; phan = np.zeros((H, W), np.uint8); chan = np.zeros((H, W), np.uint8); L = c @ np.float32([.299, .587, .114]); dac = al > .15
    for i, g in enumerate(GIAY):
        x0, y0, x1, y1 = g['khung']; q = np.s_[y0:y1, x0:x1]; l, d = L[q], dac[q] & (hinh(g['bao'], x0, y0, x1, y1) if 'bao' in g else ~(hinh(TRUOC, x0, y0, x1, y1) | hinh(ONG, x0, y0, x1, y1))); am = c[q][..., 0] - c[q][..., 2]  # vải giày ngả vàng, đế và tất ngả tím
        n, nh, st, tam = cv2.connectedComponentsWithStats(((l > 168) & d).astype(np.uint8), connectivity=4); moi = np.zeros(l.shape, np.int32)
        for j in range(1, n):
            if st[j, 4] < 14: continue
            moi[nh == j] = 2 if np.median(am[nh == j]) > 7 else (3 if tam[j][1] + y0 > g['de'] else 4)  # 2 thân, 3 đế, 4 tất
        moi[~d] = 1; nen3 = cv2.cvtColor(np.clip(255 - l, 0, 255).astype(np.uint8), cv2.COLOR_GRAY2BGR); m = cv2.watershed(nen3, moi.copy()); lab = m.copy()
        ke = cv2.dilate(np.where(m < 0, 0, m).astype(np.uint8), e(3)); lab = np.where(m < 0, ke, m)
        ph = np.where(lab == 2, THAN, 0).astype(np.uint8); Y, X = np.mgrid[y0:y1, x0:x1]
        for ten, ma in (('co', CO), ('got', GOT), ('luoi', LUOI)):
            for p in g[ten]: ph[hinh(p, x0, y0, x1, y1) & (ph > 0)] = ma
        de = lab == 3; cot = np.where(de.any(0))[0]; tr = np.array([np.where(de[:, x])[0].min() for x in cot], np.float32); du = np.array([np.where(de[:, x])[0].max() for x in cot], np.float32)
        tr, du = [cv2.GaussianBlur(v[None], (0, 0), 3, borderType=cv2.BORDER_REPLICATE)[0] for v in (tr, du)]
        f = (Y - y0 - np.interp(X - x0, cot, tr)) / np.maximum(np.interp(X - x0, cot, du - tr), 1); ph[de] = np.where(f[de] > .66, NGOAI, GIUA); ph[~d] = 0
        phan[q] = np.where(ph > 0, ph, phan[q]); chan[q] = np.where(ph > 0, i * 255, chan[q])
    return phan, np.clip(L / 243, 0, 1.2), chan


def no():
    """Ô Mũ của Camille là chiếc nơ trên cổ (Trung chốt 25/12/2026), như Hân là nơ tóc: món mũ đổi màu dải nơ, đường viền dọc mép và hình trên hai đuôi nơ (site/portrait-mu.mjs).
    Mảnh là chính chiếc nơ trong tranh; mặt nạ: đỏ vải, lục đường viền, lam chỗ thay trên tranh. Trả về góc đặt mảnh và khung bao, tính theo ảnh xuất."""
    a, al, k = goc(); H, W = al.shape; Y, X = np.mgrid[0:H, 0:W] / (k / TI); L = a @ np.float32([.3, .59, .11]); r, g, b = [a[..., i] for i in range(3)]
    o = np.zeros((H, W), np.uint8); cv2.fillPoly(o, [np.int32(np.float32([(410, 293), (418, 277), (428, 293), (454, 307), (494, 303), (511, 291), (510, 273), (520, 284), (550, 269), (564, 303), (544, 317), (526, 319), (552, 403), (524, 433), (514, 331), (509, 331), (510, 469), (474, 441), (488, 357), (458, 335), (414, 317)]) * k / TI)], 1); o = o > 0
    vai = lon(o & (al > .9) & (r > b + 8) & (r - g < 48) & (L > 120), 60)  # vải ngà, kể cả nếp tối; nét mực và vải tím nằm ngoài
    kin = cv2.morphologyEx(vai.astype(np.uint8), cv2.MORPH_CLOSE, e(9)) > 0; ca = (cv2.dilate(kin.astype(np.uint8), e(9)) > 0) & (kin | (L < 105) & (r > b - 5)) & o; ca = cv2.morphologyEx(cv2.morphologyEx(ca.astype(np.uint8), cv2.MORPH_CLOSE, e(7)) & o.astype(np.uint8), cv2.MORPH_OPEN, e(5)); ca = cv2.GaussianBlur(ca.astype(np.float32), (0, 0), 2) > .5
    # đường viền: chạy song song mép từng dải, sát nét mực
    sang = lon(vai & (L > 150), 900); n, nh, st, _ = cv2.connectedComponentsWithStats(cv2.morphologyEx(sang.astype(np.uint8), cv2.MORPH_CLOSE, e(5)), connectivity=4); vien = np.zeros((H, W), np.float32)
    for i in range(1, n):
        if st[i, 4] < 700 or nh[round(305 * k / TI), round(507 * k / TI)] == i: continue  # nút thắt không viền
        c, _ = cv2.findContours((nh == i).astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); m = np.zeros((H, W), np.uint8); cv2.drawContours(m, c, -1, 1, -1); m4 = cv2.GaussianBlur(cv2.resize(m.astype(np.float32), None, fx=3, fy=3, interpolation=cv2.INTER_LINEAR), (0, 0), 6) > .5; d = cv2.distanceTransform(m4.astype(np.uint8), cv2.DIST_L2, 5) / 3
        vien = np.maximum(vien, cv2.resize(np.clip(d * 3, 0, 1) * np.clip((4.4 - d) * 3, 0, 1), (W, H), interpolation=cv2.INTER_AREA))
    A = cv2.GaussianBlur(ca.astype(np.float32), (0, 0), .8) * al; p = thu(np.dstack([a * A[..., None], A])); v, f = thu(vien * ca), thu(A); ys, xs = np.where(p[..., 3] > .01); X0, X1, Y0, Y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1; q = np.s_[Y0:Y1, X0:X1]
    c = np.where(p[..., 3:] > .004, p[..., :3] / np.maximum(p[..., 3:], .004), 0); (RA / 'mu').mkdir(exist_ok=True); Image.fromarray(np.clip(np.dstack([c, p[..., 3] * 255])[q] + .5, 0, 255).astype(np.uint8)).save(RA / 'mu/camille.webp', quality=95, method=6)
    Image.fromarray(np.clip(np.dstack([np.clip(f - v, 0, 1), v, p[..., 3]])[q] * 255 + .5, 0, 255).astype(np.uint8)).save(RA / 'mu/camille-m.png', optimize=True); print('nơ', (X1 - X0, Y1 - Y0)); return [int(X0), int(Y0), 0, 0, int(X1 - X0), int(Y1 - Y0)]


if __name__ == '__main__':
    a, al, k = goc(); vai, X, Y = vung(a, al, k); print(a.shape, k)
    p = thu(np.dstack([a * al[..., None], al])); c = np.where(p[..., 3:] > .004, p[..., :3] / np.maximum(p[..., 3:], .004), 0); im = np.clip(np.dstack([c, p[..., 3] * 255]) + .5, 0, 255).astype(np.uint8); Image.fromarray(im).save(RA / 'camille.webp', quality=95, method=6)
    # mặt nạ để đổi một màu (đồng phục, giày trơn)
    ao, vay, _, s, nen = vai_net(); phan, sg, chan = ban_do_giay(c, p[..., 3]); g = (phan > 0).astype(np.float32); L = c.max(-1) / 510 + c.min(-1) / 510; vm = np.where(ao > .02, 85, np.where(vay > .02, 170, np.where(g > .02, 255, 0))); phu = np.maximum(np.maximum(ao, vay), g) * p[..., 3]
    base = np.where(g > .02, np.median(L[g > .9]), np.median(L[(ao + vay) > .9])); toi = np.clip((L - .10) / .1, 0, 1); lech = np.clip(128 + (L - base) * 127, 0, 255)
    Image.fromarray(np.uint8(np.dstack([vm, np.where(vm > 0, phu * toi * 255, 0), np.where(vm > 0, lech, 128)]) + .0)).save(RA / 'camille-m.png', optimize=True)
    ys, xs = np.where(phan > 0); x0, y0 = xs.min(), ys.min(); q = np.s_[y0:ys.max() + 1, x0:xs.max() + 1]; Image.fromarray(np.dstack([phan * 25, np.round(sg * 200).astype(np.uint8) * (phan > 0), chan])[q].astype(np.uint8)).save(RA / 'camille-g.png', optimize=True); print('giày', x0, y0)
