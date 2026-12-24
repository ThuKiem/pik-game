"""Hình Bộ Basic của từng nhân vật: chỉ có quần áo, không có người, cùng nền và bệ với các bộ trong site/shop/02-trang-phuc.png.
Lấy đúng quần áo trong tranh site/full/<mã>.webp theo mặt nạ <mã>-m.png, giữ viền và nẹp, vẽ thêm lòng áo sau cổ.
Ra: site/items/bo-basic-<mã>.webp, 459 x 348.  Dùng: python3 scripts/tu-do/dung-bo-basic.py [mã ...]
"""
import importlib, sys
from pathlib import Path
import cv2, numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).parent))
T = importlib.import_module('dung-hinh-trang-bi')
FULL, RA = T.GOC / 'site/full', T.RA
trang = lambda h, s, v: (s < .17) & (v > .62)
cam = lambda h, s, v: (s > .62) & ((h < 24) | (h > 345)) & (v > .3)
xanh = lambda h, s, v: (h > 200) & (h < 260) & (v < .55)
# nep: màu nẹp cổ, tay không nằm trong mặt nạ; vong: lòng áo sau cổ võng xuống (phần độ sâu cổ); long: màu lòng áo
NV = {
 'moon': dict(nep=cam, vong=.3, vien=(196, 84, 40)), 'truu': dict(nep=trang, vong=-.1, vien=(236, 236, 240)),
 'lyn': dict(nep=None, vong=-.1), 'su': dict(nep=None, vong=-.1), 'ian': dict(nep=xanh, vong=-.02, vien=(44, 52, 84)),
 'kens': dict(nep=None, vong=-.05), 'minh': dict(nep=None, vong=-.1), 'lan': dict(nep=trang, vong=.3, vien=(240, 240, 244)),
 'mrpick': dict(nep=trang, vong=-.05),
}
E3 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))


def loang(m, duoc, n):
    for _ in range(n): m = m | (cv2.dilate(m.astype(np.uint8), E3).astype(bool) & duoc)
    return m


def lap(m, lon=900):
    n, nh, st, _ = cv2.connectedComponentsWithStats((~m).astype(np.uint8), connectivity=4)
    for i in range(1, n):
        if st[i, 4] < lon: m = m | (nh == i)
    n, nh, st, _ = cv2.connectedComponentsWithStats(m.astype(np.uint8))
    return np.isin(nh, [i for i in range(1, n) if st[i, 4] > 2500])


def min_mep(m, tron=7):
    """Bỏ gai và khía nhỏ ở mép, giữ góc lai áo."""
    e = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n)); u = np.pad(m.astype(np.uint8) * 255, 30)
    u = cv2.morphologyEx(cv2.morphologyEx(u, cv2.MORPH_CLOSE, e(tron + 4)), cv2.MORPH_OPEN, e(tron + 4))
    return (cv2.GaussianBlur(u, (0, 0), 2.2) > 127)[30:-30, 30:-30]


def bu_ben(m, rong=46):
    """Chỗ bàn tay che mép quần: kéo thẳng mép ngoài theo bao lồi của từng bên."""
    ys = np.where(m.any(1))[0]; ys = ys[6:-3]; n = m.copy()
    for ben in (0, 1):
        x = np.array([np.where(m[y])[0][-1 if ben else 0] for y in ys], np.float32); dau = 1 if ben else -1
        h = []  # bao lồi phía ngoài
        for y, v in zip(ys, x * dau):
            while len(h) > 1 and (h[-1][1] - h[-2][1]) * (y - h[-2][0]) <= (v - h[-2][1]) * (h[-1][0] - h[-2][0]): h.pop()
            h.append((y, v))
        bao = np.interp(ys, [a for a, _ in h], [b for _, b in h]) * dau
        for y, a, b in zip(ys, x, bao):
            if 0 < abs(b - a) < rong: n[y, int(min(a, b)):int(max(a, b)) + 1] = True
    return n


def lan_mau(rgb, chac):
    """Màu cho mọi điểm: điểm ngoài vùng vải chắc chắn lấy màu điểm vải gần nhất."""
    d, nh = cv2.distanceTransformWithLabels((~chac).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    ys, xs = np.where(chac); b = np.zeros((nh.max() + 1, 3), np.float32); b[nh[ys, xs]] = rgb[ys, xs]; r = b[nh]
    mo = cv2.GaussianBlur(r, (0, 0), 2.5); g = np.clip(d / 4, 0, 1)[..., None]; return r * (1 - g) + mo * g


def tach(k):
    a = np.asarray(Image.open(FULL / f'{k}.webp').convert('RGBA')); z = np.asarray(Image.open(FULL / f'{k}-m.png').convert('RGB'))
    H, W = a.shape[:2]; rgb = a[..., :3].astype(np.float32); al = a[..., 3] > 100
    h, s, v = cv2.split(cv2.cvtColor(rgb / 255, cv2.COLOR_RGB2HSV)); r = z[..., 0]
    co = (z[..., 1] > 40) & (np.arange(H)[:, None] < H * .75); p = NV[k]
    quan = co & (r == 170); ao = co & (r > 0) & (r < 170)
    if p['nep']:
        them = loang(ao, p['nep'](h, s, v) & al & ~quan, 14)
        ys, xs = np.where(ao); x0, x1, y0 = xs.min(), xs.max(), ys.min(); yy, xx = np.mgrid[0:H, 0:W]
        if k == 'ian': them &= ao | ~((xx > x0 + (x1 - x0) * .6) & (yy < y0 + 90)) | (yy > y0 + 24) & (xx < x0 + (x1 - x0) * .68)  # chừa tóc đuôi ngựa
        if k == 'moon': them &= ao | (yy < y0 + 125)  # dưới nách là bóng da, không phải nẹp
        ao = them
    ao, quan = lap(ao), lap(quan)
    return rgb, ao, quan, min_mep(ao, 1 if k == 'moon' else 7), min_mep(bu_ben(min_mep(quan, 3))), p


def long_ao(rgb, ao, p):
    """Lòng áo sau cổ: giữa hai đỉnh vai sát cổ, từ nẹp cổ trước lên đường cổ sau."""
    H, W = ao.shape; xs = np.where(ao.any(0))[0]; dinh = np.full(W, H); dinh[xs] = ao[:, xs].argmax(0)
    x0, x1 = xs[0], xs[-1]; r = x1 - x0; giua = np.arange(int(x0 + r * .3), int(x0 + r * .7)); sau = giua[dinh[giua].argmax()]
    trai = np.arange(int(x0 + r * .12), sau); phai = np.arange(sau, int(x1 - r * .12))
    xl = trai[np.where(dinh[trai] <= dinh[trai].min() + 2)[0][-1]]; xr = phai[np.where(dinh[phai] <= dinh[phai].min() + 2)[0][0]]
    yl, yr = dinh[xl], dinh[xr]; sau_co = dinh[sau] - (yl + yr) / 2
    mau = np.median(rgb[ao & (np.arange(H)[:, None] < dinh[sau] + 60)], 0); vien = np.array(p.get('vien', mau), np.float32)
    o = np.zeros((H, W, 4), np.float32); X = np.arange(max(0, xl - 14), min(W, xr + 15)); t = np.clip((X - xl) / max(1, xr - xl), 0, 1)
    cong = yl + (yr - yl) * t + np.sin(np.pi * t) * sau_co * p['vong'] + 1
    ngoai = (X < xl) | (X > xr); cong[ngoai] = np.maximum(cong, dinh[X] + 5)[ngoai]  # khe dưới dây vai
    for x, y in zip(X, cong):
        # mép áo trước: đầu đoạn vải dài đầu tiên của cột (bỏ qua đầu dây vai nằm trên khoảng hở)
        cot = ao[:, x].astype(np.int8); dau = np.where(np.diff(cot, prepend=0) == 1)[0]; cuoi = np.where(np.diff(cot, append=0) == -1)[0]
        y1 = min(H, next((a for a, b in zip(dau, cuoi) if b - a > 60), dinh[x]) + 12)
        for xuong, c in ((0, mau * .3), (3, vien * .84), (13, mau * .3), (15, mau * .62)):
            y0 = int(round(y + xuong))
            if y1 > y0: o[y0:y1, x, :3] = c; o[y0:y1, x, 3] = 1
    d = np.clip((np.arange(H)[:, None] - min(yl, yr) - 14) / max(20, sau_co), 0, 1)[..., None]; o[..., :3] *= 1 - .22 * d
    o[..., 3] = cv2.GaussianBlur(o[..., 3], (0, 0), .9); return o


def bo(k):
    rgb, ao0, quan0, ao, quan, p = tach(k); H, W = ao.shape
    # áo hở eo: đưa quần lên sát lai áo
    ho = np.where(quan.any(1))[0][0] - np.where(ao.any(1))[0][-1]; len_ = max(0, ho + 12)
    q = np.roll(rgb, -len_, 0); quan, quan0 = np.roll(quan, -len_, 0), np.roll(quan0, -len_, 0)
    c = np.zeros((H, W, 3), np.float32); al = np.zeros((H, W, 1), np.float32)
    def them(anh, m):
        nonlocal c, al
        m = m[..., None]; c = c * (1 - m) + anh * m; al = al * (1 - m) + m
    mo = lambda m: cv2.GaussianBlur(m.astype(np.float32), (0, 0), .9)
    def manh(anh, chac, m):
        """Một mảnh vải với viền đều quanh mép."""
        e = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n)); trong_ = cv2.erode(chac.astype(np.uint8), e(5)).astype(bool)
        mau = np.median(anh[trong_], 0); them(np.broadcast_to(mau * .3 + 10, anh.shape), mo(cv2.dilate(m.astype(np.uint8), e(5))))
        # cách mép ngoài 4 điểm trở vào dùng nguyên tranh, sát mép lan màu vải để không dính màu da
        sat = cv2.erode(m.astype(np.uint8), e(5)).astype(bool) & chac; them(lan_mau(anh, trong_ & m), mo(m)); them(anh, mo(sat) * mo(m))
    manh(q, quan0, quan); lo = long_ao(rgb, ao, p); them(lo[..., :3], lo[..., 3]); manh(rgb, ao0, ao)
    ys, xs = np.where(al[..., 0] > .3); y0, y1, x0, x1 = max(0, ys.min() - 3), ys.max() + 4, max(0, xs.min() - 3), xs.max() + 4
    b = np.concatenate([c / 255 * al, al], -1)[y0:y1, x0:x1]
    # khung theo ô trang phục của bảng tranh: cao 310, bệ ở 125 dưới tâm
    k1 = T.H / 310; o = T.nen(); f = T.H / 310 / T.K
    kem = o[4:60].reshape(-1, 3).mean(0); mep = np.minimum(np.arange(T.W0), np.arange(T.W0)[::-1]); mep = np.clip(mep / 26, 0, 1)[None, :, None]
    o = o * mep + kem * (1 - mep)
    M = np.float32([[f, 0, T.W / 2 - T.BX * f], [0, f, T.H / 2 + 122 * k1 - T.BY * f]])
    n = cv2.warpAffine(o.astype(np.float32), M, (T.W, T.H), flags=cv2.INTER_AREA, borderMode=cv2.BORDER_CONSTANT, borderValue=tuple(map(float, kem)))
    bx, by = T.W / 2, T.H / 2 + 122 * k1; cao = 238 * k1; s = min(cao / b.shape[0], 214 * k1 / b.shape[1]); b = cv2.resize(b, None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
    yy, xx = np.mgrid[0:T.H, 0:T.W].astype(np.float32); m = np.clip((1 - np.hypot((xx - bx) / (b.shape[1] * .3), (yy - by) / 11)) * 3, 0, 1); m = cv2.GaussianBlur(m, (0, 0), 6)[..., None] * .45
    n = n * (1 - m * np.array([.42, .5, .62], np.float32))
    x, y = bx - b.shape[1] / 2, by - 9 - b.shape[0]; g = cv2.warpAffine(b.astype(np.float32), np.float32([[1, 0, x], [0, 1, y]]), (T.W, T.H)); g = np.clip(g, 0, 1)
    n = n * (1 - g[..., 3:]) + g[..., :3] * 255
    Image.fromarray(np.clip(n + .5, 0, 255).astype(np.uint8)).save(RA / f'bo-basic-{k}.webp', quality=90, method=6)


if __name__ == '__main__':
    for k in sys.argv[1:] or NV: bo(k)
