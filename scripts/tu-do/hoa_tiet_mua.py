"""Họa tiết đồ theo mùa mặc trên tranh nhân vật (dung-bo-do.py): dải len hoa tuyết, viền bông, kim tuyến.
Màu và hoa văn theo đúng hình món Gemini vẽ ở mau/theo-mua, nên hình món và đồ mặc trên người khớp nhau."""
from functools import lru_cache
from pathlib import Path
import numpy as np, cv2
import do_tour
from PIL import Image

MAU = Path(__file__).resolve().parents[2] / 'mau/theo-mua'
def hinh(ma): return np.asarray(Image.open(MAU / f'{ma}.png').convert('RGBA')).astype(np.float32)

def rgb(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32)
DO, THONG, BONG = '#cb343a', '#27694a', '#fbf8f4'          # Giáng Sinh: đỏ dâu, xanh thông, trắng bông
DEM, SAM, BAC = '#1c2447', '#e9c67c', '#f3f0e6'            # Năm Mới: xanh đêm, vàng sâm panh, bạc
SUONG, NGA = '#e9eef3', '#f8f3e4'                          # Mùa Đông: trắng sương. Tết: trắng ngà

# Mỗi ký tự là một mũi len, '#' là sợi trắng.
# Bông tuyết tám cánh kiểu Bắc Âu, giữa hai bông có hình thoi nhỏ (như tranh Gemini của Bộ Giáng Sinh).
TUYET = """
....#.....#.........
....##...##.........
....###.###.........
....###.###.........
####.##.##.####.....
.####.#.#.####......
..####...####....#..
.......#........#.#.
..####...####....#..
.####.#.#.####......
####.##.##.####.....
....###.###.........
....###.###.........
....##...##.........
....#.....#.........
""".split()
ZIC = ["#...#...", ".#.#.#.#", "..#...#."]
CHAM = ["#...", "...."]


def o_len(cot, hang, mau):
    """Giá trị 0/1 của mũi len tại cột, hàng (số nguyên); ngoài hàng thì 0."""
    m = np.array([[c == '#' for c in d] for d in mau], np.float32); h, w = m.shape
    trong = (hang >= 0) & (hang < h); return np.where(trong, m[np.clip(hang, 0, h - 1), np.mod(cot, w)], 0)


def dai_len(x, y, o=3., giua=TUYET):
    """Dải dệt len: chấm, dích dắc, hàng hoa tuyết, dích dắc, chấm. x, y theo điểm ảnh, y = 0 là giữa dải; o là cỡ mũi.
    Trả về độ phủ của sợi trắng 0..1. Dựng ảnh lặp rồi nội suy để mép mịn như vải."""
    hinh = giua; w = len(hinh[0]); W = np.lcm(w, 8)
    hang = [ZIC[2 - i] for i in range(3)] + ['.'] + [CHAM[0]] + ['.'] + hinh + ['.'] + [CHAM[0]] + ['.'] + ZIC
    k = 8; t = np.zeros((len(hang) + 4, W), np.float32)
    for i, d in enumerate(hang): t[i + 2] = [d[c % len(d)] == '#' for c in range(W)]
    T = np.kron(t, np.ones((k, k), np.float32)); yy, xx = np.mgrid[0:T.shape[0], 0:T.shape[1]] % k
    T *= 1 - .30 * ((np.abs(xx - k / 2 + .5) - (yy - k / 2)) % k < 1.2)          # khe giữa hai mũi len
    T = cv2.GaussianBlur(np.concatenate([T] * 3, 1), (0, 0), max(.6, k / o * .32))
    X = np.mod(x / o * k, W * k) + W * k; Y = (y / o + len(t) / 2) * k
    return cv2.remap(T, X.astype(np.float32), Y.astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0)


def cao_dai(o=3., giua=TUYET): return (len(giua) + 12) * o


def nhieu(shape, mem, so, hat=7):
    r = np.random.default_rng(hat).normal(0, 1, (max(2, int(shape[0] / so)), max(2, int(shape[1] / so)))).astype(np.float32)
    r = cv2.GaussianBlur(r, (0, 0), mem); r = (r - r.mean()) / (r.std() + 1e-6); return cv2.resize(r, (shape[1], shape[0]), interpolation=cv2.INTER_CUBIC)


def bong_len(shape, S=3):
    """Vải bông xù: màu trắng có lọn mềm. Trả về (màu, độ gồ mép)."""
    a, b = nhieu(shape, 1.1, S * .9, 3), nhieu(shape, 1.6, S * 1.6, 4); s = np.clip(.955 + .035 * a + .03 * b, .8, 1.02)
    return rgb(BONG) * s[..., None], a * .55 + b * .75


def kim_tuyen(shape, mat_do, S=3, hat=11, co=(.55, 1.5), n=5200):
    """Hạt kim tuyến rơi. mat_do(y, x) là mật độ 0..1 theo điểm ảnh dựng. Trả về (màu, độ phủ)."""
    H, W = shape; r = np.random.default_rng(hat); phu = np.zeros((H, W), np.float32); mau = np.zeros((H, W, 3), np.float32)
    x, y, p = r.random(n) * W, r.random(n) * H, r.random(n); d = mat_do[np.clip(y.astype(int), 0, H - 1), np.clip(x.astype(int), 0, W - 1)]
    bang = [rgb(BAC), rgb('#ffffff'), rgb('#cfd6ee'), rgb(SAM)]
    for i in np.where(p < d)[0]:
        R = (co[0] + (co[1] - co[0]) * r.random() ** 2.2) * S; m = bang[r.choice(4, p=[.42, .22, .2, .16])]; q = int(R * 3) + 2; cx, cy = x[i], y[i]
        x0, x1, y0, y1 = max(0, int(cx - q)), min(W, int(cx + q) + 1), max(0, int(cy - q)), min(H, int(cy + q) + 1)
        if x0 >= x1 or y0 >= y1: continue
        Y, X = np.mgrid[y0:y1, x0:x1]; dx, dy = np.abs(X - cx) / R, np.abs(Y - cy) / R
        a = np.clip(1.25 - np.hypot(dx, dy) * 1.05, 0, 1)
        if R > S * 1.05: a = np.maximum(a * .9, np.clip(1 - dx * dy * 9, 0, 1) * np.clip(1.25 - (dx + dy) * .42, 0, 1))   # hạt to có tia
        a *= .55 + .45 * r.random(); c = phu[y0:y1, x0:x1]; thay = a > c; mau[y0:y1, x0:x1][thay] = m; c[thay] = a[thay]
    return mau, phu



# ===== Bộ in tranh lớn (Trung 24/12: phá cách, không viền sọc, nhưng hài hòa: hai ba màu cùng tông, một họa tiết lớn, nhiều khoảng trống) =====
# Gemini vẽ bộ đồ nhìn thẳng, ảnh phóng to từng món ở mau/theo-mua/vai. Mốc đo trên ảnh đó: mép thân trái, phải theo hàng (y, x), đáy cổ, gấu,
# vùng cổ áo bỏ đi, tâm hai ống tay; quần hoặc váy cũng vậy. dung-bo-do.py kéo từng phần sang áo quần của chín người.
VAI = {
 'bo-mua-dong': dict(
  ao=dict(L=[(105, 462), (220, 482), (300, 500), (400, 516), (480, 523), (560, 512), (640, 490), (712, 474)], R=[(105, 926), (220, 902), (300, 888), (400, 872), (480, 866), (560, 876), (640, 896), (712, 914)], co=154, gau=716, vong=30, tay=[(450, 240), (938, 240)],
          bo=[(556, 0), (562, 45), (577, 88), (608, 122), (650, 145), (694, 156), (738, 145), (780, 122), (811, 88), (826, 45), (832, 0)]),
  quan=dict(L=[(228, 480), (300, 463), (400, 437), (480, 413), (535, 399)], R=[(228, 908), (300, 925), (400, 952), (480, 974), (535, 989)], tren=278, gau=584, vong=(38, 72))),
 'bo-tet': dict(
  ao=dict(L=[(80, 458), (200, 480), (285, 494), (360, 509), (480, 518), (540, 512), (614, 492)], R=[(80, 930), (200, 908), (285, 894), (360, 882), (480, 870), (540, 876), (614, 896)], co=134, gau=618, vong=30, tay=[(445, 222), (943, 222)],
          bo=[(556, 0), (562, 25), (577, 66), (608, 100), (650, 124), (694, 136), (738, 124), (780, 100), (811, 66), (826, 25), (832, 0)]),
  quan=dict(L=[(240, 488), (300, 467), (400, 432), (480, 409), (555, 391)], R=[(240, 900), (300, 921), (400, 955), (480, 978), (555, 997)], tren=279, gau=600, vong=(36, 64))),
}

# Bộ World Tour: mỗi bộ một ảnh, mốc đo tự động (do_tour.py).
# Mỗi bộ: áo ngắn của Moon giữ phần nào của tranh (0 trên, 1 dưới); họa tiết nằm bên nào (-1 trái, 1 phải); giữ đúng hình họa tiết tới đâu khi người cao (0 tới 1).
TOUR = {'ao-binh-minh-ho-tay': (.85, 1, .8), 'ao-rong-song-han': (.4, 0, .2), 'ao-dem-pho-hoi': (.85, 1, .9), 'ao-tuyen-viet-nam': (.55, -1, 1.), 'ao-ngoc-vinh': (1., -1, .8), 'ao-tia-chop-tokyo': (.2, -1, .5),
        'ao-hoang-hon-paris': (.9, 1, 0.), 'ao-nha-vo-dich': (.55, 1, .9), 'ao-phuong-hoang': (.5, 0, .3), 'ao-song-kiem': (.75, -1, .7), 'ao-tam-mien': (.5, 1, .6), 'ao-legend': (.75, -1, .4), 'ao-vo-dich': (.6, -1, .9), 'ao-muc': (.6, -1, .9)}
# Bộ mùa Xuân, Hè, Trung Thu, Halloween (đợt 5): cùng cách, ảnh ở mau/theo-mua/bo-*.webp.
TOUR.update({'bo-mua-xuan': (.35, -1, .8), 'bo-mua-he': (.55, 1, .8), 'bo-trung-thu': (.95, -1, .9), 'bo-halloween': (1., 1, .9)})
VAI.update({p.stem: do_tour.do_moc(p) for p in sorted(do_tour.MAU.glob('ao-*.webp')) + sorted(MAU.glob('bo-*.webp'))})


@lru_cache(8)
def vai(ma, phan):
    """Ảnh vải đã bỏ nền, nét viền ngoài và cổ áo; chỗ bỏ được lấp bằng vải gần nhất để lấy mẫu ở đâu cũng ra vải."""
    a = np.asarray(Image.open(VAI[ma].get('tep') or MAU / f'vai/{ma}-{phan}.webp').convert('RGB')).astype(np.float32); B = np.median(np.concatenate([a[:6].reshape(-1, 3), a[-6:].reshape(-1, 3), a[:, :6].reshape(-1, 3)]), 0)
    gan = (np.abs(a - B).max(-1) < 14).astype(np.uint8); n, nh, st, _ = cv2.connectedComponentsWithStats(gan, connectivity=4); ngoai = np.isin(nh, [i for i in range(1, n) if st[i, 4] > 3000]); d = VAI[ma][phan]
    if 'tep' in VAI[ma]: ngoai = np.isin(nh, np.setdiff1d(np.unique(np.concatenate([nh[0], nh[:, 0], nh[:, -1], nh[-1]])), [0]))  # họa tiết tím nhạt trên áo không phải nền
    vat = cv2.erode((~ngoai).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15))); y0, y1 = (0, d['gau'] + 4) if phan == 'ao' else (d['tren'] - 6, d['gau'] + 14); vat[:y0] = 0; vat[y1:] = 0
    if 'bo' in d: cv2.fillPoly(vat, [np.int32(d['bo'])], 0)
    _, nh = cv2.distanceTransformWithLabels(1 - vat, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); ys, xs = np.where(vat > 0); tra = np.zeros((nh.max() + 1, 3), np.float32); tra[nh[ys, xs]] = a[ys, xs]; ra = tra[nh]
    mo = cv2.GaussianBlur(ra, (0, 0), 7); return np.where(vat[..., None] > 0, ra, mo)


def lay_vai(ma, phan, x, y, co=1.):
    a = vai(ma, phan); a = cv2.GaussianBlur(a, (0, 0), max(.1, co * .4)) if co > .8 else a
    return cv2.remap(a, x.astype(np.float32), y.astype(np.float32), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE).clip(0, 255)


def noi_moc(ds, y): p = np.array(ds, float); return np.interp(y, p[:, 0], p[:, 1])
