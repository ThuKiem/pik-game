"""Dựng hình các món Trang bị vốn có theo đúng kiểu vợt, giày của Cửa hàng (site/shop/03-vot-giay.png):
nền kem, bệ tròn, bóng đổ mềm, vợt nghiêng 28 độ, giày đủ đôi mũi quay trái.
Nguồn: mau/trang-bi/*.png (nền trong). Ra: site/items/<mã>.webp, 459 x 348 (tỉ lệ 1.32 như ô ảnh Cửa hàng).
Dùng: python3 scripts/tu-do/dung-hinh-trang-bi.py [mã ...]   (cần numpy, opencv, pillow)
"""
import math, sys
from pathlib import Path
import cv2, numpy as np
from PIL import Image

GOC = Path(__file__).resolve().parents[2]
MAU, RA = GOC / 'mau/trang-bi', GOC / 'site/items'
K = 1.5                       # điểm ảnh của hình ra trên một điểm của bảng tranh
W, H = 459, 348
W0, H0 = 459, 372           # nền dựng cao hơn một chút, đủ cho khung của giày
TAM = np.array([251, 163.])   # tâm ô của món đầu tiên trong bảng tranh (shop-art.mjs)
BE = (251, 230.3, 113.6, 16.6)  # mặt bệ trong bảng tranh: tâm x, y, bán trục ngang, dọc
rng = np.random.default_rng(205)


def nen():
    """Ô trống có bệ: lấy bệ thật trong bảng tranh, xóa vợt và bóng của vợt trên mặt bệ."""
    sheet = np.asarray(Image.open(GOC / 'site/shop/03-vot-giay.png').convert('RGB')).astype(np.float32)
    x0, y0 = int(TAM[0] - 153), int(TAM[1] - 116)
    o = sheet[y0:y0 + 248, x0:x0 + 306].copy()
    yy, xx = np.mgrid[0:248, 0:306].astype(np.float32)
    cx, cy, a, b = BE[0] - x0, BE[1] - y0, BE[2], BE[3]
    r = np.hypot((xx - cx) / a, (yy - cy) / b)
    # nền phía trên bệ: mặt phẳng màu khớp từ hai dải trống hai bên
    def khop(mask, bac):
        X = np.stack([(xx / 306) ** i * (yy / 248) ** j for i in range(bac + 1) for j in range(bac + 1 - i)], -1)
        return np.stack([X @ np.linalg.lstsq(X[mask], o[mask][:, c], rcond=None)[0] for c in range(3)], -1)
    trong = khop((yy < 150) & ((xx < 70) | (xx > 236)) & (r > 1.2), 1)
    # mặt bệ: chỗ không có cán vợt và bóng của vợt
    mat = khop((r < .93) & ((xx > cx + 48) | (xx < cx - 74)), 2)
    hat = cv2.GaussianBlur(rng.normal(0, 1, (248, 306, 1)).astype(np.float32), (0, 0), .7)[..., None] * 1.6
    tren = np.clip((1.012 - r) * 26, 0, 1)[..., None]
    ngoai = ((yy < cy) & (r >= 1) & (np.abs(xx - cx) < 112) | (yy < cy - b - 2)).astype(np.float32)
    ngoai = cv2.GaussianBlur(ngoai, (0, 0), .6)[..., None]
    o = o * (1 - ngoai) + (trong + hat) * ngoai
    o = o * (1 - tren) + (mat + hat) * tren
    return np.clip(cv2.resize(o, (W0, H0), interpolation=cv2.INTER_CUBIC), 0, 255)


def doc(ten):
    a = np.asarray(Image.open(MAU / (ten + '.png')).convert('RGBA')).astype(np.float32) / 255
    a[..., :3] *= a[..., 3:]
    return a


def khoi_chinh(a):
    n, nhan, st, _ = cv2.connectedComponentsWithStats((a[..., 3] > .5).astype(np.uint8))
    return nhan == 1 + int(np.argmax(st[1:, 4]))


def dat(a, goc=0., rong=None, cao=None, lat=False, keo=1.):
    """Lật, xoay (độ, ngược chiều kim đồng hồ), thu phóng rồi cắt sát. keo: kéo dài theo trục dọc trước khi xoay."""
    if lat: a = a[:, ::-1].copy()
    if a.shape[0] < 200: a = cv2.resize(a, None, fx=4, fy=4, interpolation=cv2.INTER_CUBIC)
    if keo != 1: a = np.clip(cv2.resize(a, None, fx=1, fy=keo, interpolation=cv2.INTER_CUBIC), 0, 1)
    h, w = a.shape[:2]; d = int(math.hypot(w, h)) + 8
    M = cv2.getRotationMatrix2D((w / 2, h / 2), goc, 1); M[:, 2] += [d / 2 - w / 2, d / 2 - h / 2]
    a = np.clip(cv2.warpAffine(a, M, (d, d), flags=cv2.INTER_CUBIC), 0, 1)
    m = khoi_chinh(a); ys, xs = np.where(m); hop = (xs.min(), xs.max() + 1, ys.min(), ys.max() + 1)
    s = rong * K / (hop[1] - hop[0]) if rong else cao * K / (hop[3] - hop[2])
    ys, xs = np.where(a[..., 3] > .02); l, r, t, b = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    c = a[t:b, l:r]; to = (max(1, round((r - l) * s)), max(1, round((b - t) * s)))
    c = cv2.resize(c, to, interpolation=cv2.INTER_AREA if s < 1 else cv2.INTER_CUBIC)
    # mép trái, đáy của khối chính so với góc ảnh cắt
    return np.clip(c, 0, 1), ((hop[0] - l) * s, (hop[3] - t) * s, (hop[1] - hop[0]) * s, (hop[3] - hop[2]) * s)


def ghep(o, a, x, y):
    """Đặt ảnh a (nhân sẵn alpha) vào o tại góc trên trái x, y."""
    M = np.float32([[1, 0, x], [0, 1, y]]); b = cv2.warpAffine(a, M, (W0, H0), flags=cv2.INTER_LINEAR)
    al = np.clip(b[..., 3:], 0, 1); return o * (1 - al) + b[..., :3] * 255


def bong(o, cx, cy, a, b, dam, mo=5.):
    """Bóng tiếp xúc màu nâu nhạt trên mặt bệ, như bảng tranh."""
    yy, xx = np.mgrid[0:H0, 0:W0].astype(np.float32)
    m = np.clip((1 - np.hypot((xx - cx) / a, (yy - cy) / b)) * 3, 0, 1); m = cv2.GaussianBlur(m, (0, 0), mo)[..., None] * dam
    bx, by, ba, bb = (BE[0] - TAM[0] + 153) * K, (BE[1] - TAM[1] + 116) * K, BE[2] * K, BE[3] * K
    trong = np.clip((1.02 - np.hypot((xx - bx) / ba, (yy - by) / bb)) * 14, 0, 1)[..., None]
    return o * (1 - m * trong * np.array([.42, .5, .62], np.float32))


def xuat(ten, o, thap=False):
    # Khung vợt như hàng vợt; món thấp dùng khung của hàng giày (bệ cao và lớn hơn một chút).
    if thap:
        cao, tren = 214 * K, (BE[1] - 43 - 107 - TAM[1] + 116) * K; rong = cao * W / H
        M = np.float32([[W / rong, 0, -(BX - rong / 2) * W / rong], [0, H / cao, -tren * H / cao]])
        o = cv2.warpAffine(o.astype(np.float32), M, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    else: o = o[:H]
    Image.fromarray(np.clip(o + .5, 0, 255).astype(np.uint8)).save(RA / (ten + '.webp'), quality=88, method=6)


BX, BY = 153 * K, (BE[1] - TAM[1] + 116) * K  # tâm mặt bệ trong hình ra


def do_vot(a):
    """Tâm mặt vợt và góc trục: mặt vợt là hình tròn lớn nhất nằm trong vợt, cán là đầu xa nhất."""
    m = khoi_chinh(a).astype(np.uint8); d = cv2.distanceTransform(m, cv2.DIST_L2, 5)
    ys, xs = np.where(d > d.max() * .97); c = np.array([xs.mean(), ys.mean()])
    ys, xs = np.where(m); p = np.stack([xs, ys], 1); xa = np.hypot(*(p - c).T); can = p[xa > xa.max() * .97].mean(0)
    return c, math.degrees(math.atan2(-(can[1] - c[1]), can[0] - c[0])), xa.max()


def vot(ten):
    a = doc(ten); _, goc, _ = do_vot(a)
    # cán ở vợt mẫu chỉ hướng -118 độ
    c, (l, d, r, h) = dat(a, goc=-118.3 - goc, cao=181)
    x, y = 187 * K - 98 * K - l, 239.5 * K - 47 * K - d
    o = nen(); o = bong(o, 118 * K, 190 * K, 34 * K, 5.5 * K, .55, 5); o = bong(o, 101 * K, 190.5 * K, 13 * K, 3.5 * K, .8, 2.5)
    xuat(ten, ghep(o, c, x, y))


def giay_doi(ten):
    """Một chiếc giày thành đôi: lật cho mũi quay trái, hạ mũi, chiếc sau lùi trái và cao hơn."""
    a = doc(ten); c, (l, d, r, h) = dat(a, goc=-14, rong=160, lat=True)
    o = nen(); o = bong(o, BX - 2, BY + 6, 96 * K, 13 * K, .55, 6)
    s, (l2, d2, r2, h2) = dat(a, goc=-14, rong=150, lat=True)
    s[..., :3] *= .93
    x, y = BX - 50 * K - l, BY + 17 * K - d
    o = ghep(o, s, BX - 110 * K - l2, BY + 6 * K - d2)
    # chiếc trước đổ bóng mờ lên chiếc sau
    toi = cv2.GaussianBlur(cv2.warpAffine(c[..., 3], np.float32([[1, 0, x - 5], [0, 1, y + 1]]), (W0, H0)), (0, 0), 5)[..., None]
    sau = cv2.warpAffine(s[..., 3], np.float32([[1, 0, BX - 110 * K - l2], [0, 1, BY + 6 * K - d2]]), (W0, H0))[..., None]
    o = o * (1 - toi * sau * .3)
    xuat(ten, ghep(o, c, x, y), True)


def dung(ten, a=None, rong=None, cao=None, goc=0., day=10., lech=0., keo=1., nang=0.):
    """Món đứng hoặc nằm giữa bệ. day: đáy món thấp hơn tâm bệ bao nhiêu; nang: nhấc khỏi bệ."""
    c, (l, d, r, h) = dat(doc(ten) if a is None else a, goc, rong, cao, keo=keo)
    o = nen(); o = bong(o, BX + lech * K, BY + (day - 4) * K, r * .5, (7 if nang else 9) * K, .3 if nang else .6, 7 if nang else 5)
    xuat(ten, ghep(o, c, BX + lech * K - r / 2 - l, BY + (day - nang) * K - d), True)


def sac(a, ham):
    """Đổi màu theo hàm (đỏ, lục, lam chưa nhân alpha, độ sáng) -> màu mới."""
    al = np.maximum(a[..., 3:], 1e-3); m = np.clip(a[..., :3] / al, 0, 1)
    return np.concatenate([np.clip(ham(m, m.mean(-1, keepdims=True)), 0, 1) * a[..., 3:], a[..., 3:]], -1).astype(np.float32)


def bang_cang_tay():
    """Băng cẳng tay: cùng chất vải với Băng tay trắng, dài hơn, xanh dương, sọc xanh đậm."""
    def mau(m, l):
        soc = np.clip((m[..., 2:] - m[..., :1] - .16) * 7, 0, 1); vien = np.clip((.27 - l) * 8, 0, 1) * (1 - soc)
        vai = l ** 1.4 * np.array([.16, .43, 1.]) * 1.1 + np.clip(l - .86, 0, 1) * .8
        return (vai * (1 - soc) + l * np.array([.22, .4, .95]) * soc) * (1 - vien) + np.array([.05, .1, .27]) * vien
    a = doc('bang-basic'); M = cv2.getRotationMatrix2D((230, 230), 24, 1); M[:, 2] += 100
    return sac(np.clip(cv2.warpAffine(a, M, (660, 660), flags=cv2.INTER_CUBIC), 0, 1), mau)


def qua_bong(vang=False):
    """Quả bóng của Bóng phát sáng, bỏ quầng cũ. vang: nhuộm vàng cam cho Bóng sao."""
    a = doc('bong-sang'); a = cv2.resize(a, None, fx=4, fy=4, interpolation=cv2.INTER_CUBIC); a = np.clip(a, 0, 1)
    al = np.maximum(a[..., 3], 1e-3); toi = (a[..., :3].mean(-1) / al < .52) & (a[..., 3] > .9)
    ys, xs = np.where(toi); (cx, cy), r = cv2.minEnclosingCircle(np.stack([xs, ys], 1).astype(np.float32)); r -= 1
    yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]]
    m = np.clip(r - np.hypot(xx - cx, yy - cy) + .5, 0, 1)[..., None].astype(np.float32)
    b = np.concatenate([a[..., :3] / al[..., None] * m, m], -1)[int(cy - r):int(cy + r) + 1, int(cx - r):int(cx + r) + 1]
    if vang: b = sac(b, lambda m, l: np.stack([m[..., 1] * 1.04, m[..., 1] * .76 + m[..., 2] * .12, m[..., 2] * .3], -1))
    return b


def quang(o, cx, cy, r, mau, dam, mo):
    yy, xx = np.mgrid[0:H0, 0:W0].astype(np.float32)
    m = cv2.GaussianBlur(np.clip(r - np.hypot(xx - cx, yy - cy), 0, 1), (0, 0), mo)[..., None] * dam
    return o * (1 - m) + np.array(mau, np.float32) * m


def sao(o, cx, cy, r, mau=(255, 206, 52), vien=(214, 126, 22), canh=5, trong=.45, xoay=-90.):
    """Ngôi sao có viền, vẽ ở cỡ gấp bốn rồi thu lại cho mép mịn."""
    p = [(cx + math.cos(math.radians(xoay + i * 180 / canh)) * r * (1 if i % 2 == 0 else trong),
          cy + math.sin(math.radians(xoay + i * 180 / canh)) * r * (1 if i % 2 == 0 else trong)) for i in range(canh * 2)]
    q = (np.array(p) * 4).astype(np.int32); lop = np.zeros((H0 * 4, W0 * 4, 4), np.uint8)
    cv2.fillPoly(lop, [q], (*mau, 255), cv2.LINE_AA)
    if vien: cv2.polylines(lop, [q], True, (*vien, 255), max(4, int(r * .5)), cv2.LINE_AA)
    lop = cv2.resize(lop, (W0, H0), interpolation=cv2.INTER_AREA).astype(np.float32); al = lop[..., 3:] / 255
    return o * (1 - al) + lop[..., :3] * al


def bong_sang(o):
    b = qua_bong(); d = 92 * K; cx, cy = BX, BY - 45 * K
    o = quang(o, cx, cy, d * .72, (222, 255, 92), .55, 15); o = quang(o, cx, cy, d * .58, (240, 255, 150), .8, 6)
    c = cv2.resize(b, (int(d), int(d)), interpolation=cv2.INTER_AREA); o = ghep(o, c, cx - d / 2, cy - d / 2)
    for x, y, r in ((-68, -28, 7), (66, -44, 9), (72, 16, 5), (-60, 30, 5)): o = sao(o, cx + x * K, cy + y * K, r * K, (196, 240, 40), None, 4, .3)
    return o


def vet_sao(o):
    """Bóng sao: bóng vàng kéo vệt sao lên góc phải, cùng bố cục với Vệt Sao băng và Vệt Lửa."""
    b = qua_bong(True); d = 78 * K; cx, cy = BX - 34 * K, BY - 38 * K
    u = np.array([math.cos(math.radians(-38)), math.sin(math.radians(-38))]); v = np.array([-u[1], u[0]]); t = np.array([cx, cy])
    def vet(dai, rong, lech, mau, dam, mo):
        g = t + v * lech * K; n = [g - v * rong * K, g + u * dai * K, g + v * rong * K]
        lop = np.zeros((H0 * 4, W0 * 4), np.uint8); cv2.fillPoly(lop, [(np.array(n) * 4).astype(np.int32)], 255, cv2.LINE_AA)
        m = cv2.resize(lop, (W0, H0), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
        yy, xx = np.mgrid[0:H0, 0:W0]; xa = ((xx - cx) * u[0] + (yy - cy) * u[1]) / (dai * K)
        m = cv2.GaussianBlur(m * np.clip(1.25 - xa, 0, 1), (0, 0), mo)[..., None] * dam
        return lambda o: o * (1 - m) + np.array(mau, np.float32) * m
    for a in ((138, 44, 0, (255, 214, 92), .55, 9), (150, 36, 0, (255, 176, 40), .95, 1.2), (118, 14, -26, (255, 150, 34), .95, 1), (112, 13, 27, (255, 150, 34), .95, 1),
              (132, 24, 0, (255, 214, 74), 1, 1.2), (108, 12, 2, (255, 246, 190), .95, 1.6)): o = vet(*a)(o)
    o = quang(o, cx, cy, d * .56, (255, 190, 60), .7, 6)
    c = cv2.resize(b, (int(d), int(d)), interpolation=cv2.INTER_AREA); o = ghep(o, c, cx - d / 2, cy - d / 2)
    for dai, lech, r in ((72, -22, 12), (104, 17, 10), (128, -13, 8), (64, 38, 7)):
        p = t + u * dai * K + v * lech * K; o = sao(o, p[0], p[1], r * K, xoay=-90 + dai % 17)
    for x, y, r in ((-52, -34, 7), (92, 4, 6), (22, -66, 6)): o = sao(o, cx + x * K, cy + y * K, r * K, (255, 196, 48), None, 4, .3)
    return o


def qua(ten, ve, lech):
    """Món bóng: một hình trên bệ, một hình nền trong (-roi) để vẽ cạnh nhân vật ở khung thử."""
    o = bong(nen(), BX + lech * K, BY + 2 * K, 38 * K, 7 * K, .45, 6)
    if ten == 'bong-sang': o = quang(o, BX, BY + 1 * K, 30 * K, (214, 255, 70), .30, 14)
    xuat(ten, ve(o), True)
    den, trang = (ve(np.full((H0, W0, 3), v, np.float32)) for v in (0, 255))
    al = np.clip(1 - (trang - den).mean(-1, keepdims=True) / 255, 0, 1); al[al < .02] = 0
    c = np.concatenate([np.clip(den / np.maximum(al, .02), 0, 255), al * 255], -1)
    ys, xs = np.where(al[..., 0] > 0); c = c[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    im = Image.fromarray(np.clip(c + .5, 0, 255).astype(np.uint8), 'RGBA'); im.thumbnail((240, 180), Image.LANCZOS)
    im.save(RA / (ten + '-roi.webp'), quality=86, method=6)


def ao_doi():
    """Áo đội: vạt phải của ảnh nguồn dính dấu của công cụ tạo ảnh, thay bằng vạt trái lật lại."""
    a = doc('ao-doi'); m = np.zeros(a.shape[:2], np.float32); m[104:144, 106:] = 1
    m = cv2.GaussianBlur(m, (0, 0), 1.5)[..., None]; lat = cv2.warpAffine(a, np.float32([[-1, 0, 159], [0, 1, 0]]), a.shape[1::-1], flags=cv2.INTER_CUBIC)
    dung('ao-doi', np.clip(a * (1 - m) + lat * m, 0, 1), cao=132, day=6)


def tat_ca():
    viec = {'vot-' + t: (lambda t=t: vot('vot-' + t)) for t in 'go song carbon huong sam nham vang'.split()}
    viec['giay-bam'] = lambda: giay_doi('giay-bam')
    viec['giay-basic'] = lambda: dung('giay-basic', rong=204, day=17)
    for b in 'basic song sao set lua'.split():
        viec['vo-' + b] = lambda b=b: dung('vo-' + b, cao=134 if b == 'set' else 122, day=12)
        viec['bang-' + b] = lambda b=b: dung('bang-' + b, cao=116, day=11)
        viec['kinh-' + b] = lambda b=b: dung('kinh-' + b, rong=178, day=6)
    viec['bang-tay'] = lambda: dung('bang-tay', cao=114, goc=12, day=11)
    viec['bang-tran'] = lambda: dung('bang-tran', bang_cang_tay(), cao=134, goc=-22, keo=1.5, day=11)
    viec['bong-sang'], viec['vet-sao'] = lambda: qua('bong-sang', bong_sang, 0), lambda: qua('vet-sao', vet_sao, -30)
    viec['ao-doi'] = ao_doi
    return viec


if __name__ == '__main__':
    viec = tat_ca()
    for t in sys.argv[1:] or viec: viec[t]()
