"""Họa tiết đồ theo mùa mặc trên tranh nhân vật (dung-bo-do.py): dải len hoa tuyết, viền bông, kim tuyến.
Màu và hoa văn theo đúng hình món Gemini vẽ ở mau/theo-mua, nên hình món và đồ mặc trên người khớp nhau."""
from functools import lru_cache
from pathlib import Path
import numpy as np, cv2
from PIL import Image

MAU = Path(__file__).resolve().parents[2] / 'mau/theo-mua'
def hinh(ma): return np.asarray(Image.open(MAU / f'{ma}.png').convert('RGBA')).astype(np.float32)

def rgb(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32)
DO, THONG, BONG = '#cb343a', '#27694a', '#fbf8f4'          # Giáng Sinh: đỏ dâu, xanh thông, trắng bông
DEM, SAM, BAC = '#1c2447', '#e9c67c', '#f3f0e6'            # Năm Mới: xanh đêm, vàng sâm panh, bạc
KEM, SAN_HO = '#efe8dc', '#d87270'                         # Mùa Đông: len kem. Tết: hồng san hô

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



# ===== Bộ in tranh lớn (Trung 24/12: phá cách, họa tiết lớn, không viền sọc) =====
# Gemini vẽ bộ đồ nhìn thẳng, ảnh phóng to từng món ở mau/theo-mua/vai. Mốc đo trên ảnh đó: mép thân trái, phải theo hàng (y, x), đáy cổ, gấu,
# vùng cổ áo bỏ đi, tâm hai ống tay; quần hoặc váy cũng vậy. dung-bo-do.py kéo từng phần sang áo quần của chín người.
VAI = {
 'bo-mua-dong': dict(
  ao=dict(L=[(60, 262), (125, 250), (300, 282), (440, 304), (690, 334), (820, 320)], R=[(60, 900), (135, 905), (300, 874), (440, 852), (690, 820), (820, 836)], co=196, gau=846, vong=28, bo=[(395, 0), (400, 70), (425, 130), (470, 172), (530, 194), (577, 199), (630, 194), (690, 172), (735, 128), (757, 70), (760, 0)], tay=[(203, 318), (952, 318)]),
  quan=dict(L=[(170, 306), (240, 285), (400, 222), (560, 182), (700, 150), (800, 150)], R=[(170, 850), (240, 872), (400, 928), (560, 966), (700, 1004), (800, 1004)], tren=176, gau=790, vong=(0, 0))),
 'bo-tet': dict(
  ao=dict(L=[(160, 262), (300, 292), (440, 311), (650, 342), (850, 318)], R=[(160, 892), (300, 865), (440, 843), (650, 815), (850, 838)], co=218, gau=888, vong=28, bo=[(408, 0), (412, 95), (438, 152), (478, 194), (530, 216), (577, 222), (630, 216), (682, 194), (718, 152), (744, 95), (748, 0)], tay=[(222, 340), (938, 340)]),
  quan=dict(L=[(180, 312), (240, 292), (400, 240), (560, 196), (650, 172), (790, 158)], R=[(180, 846), (240, 862), (400, 914), (560, 962), (650, 986), (790, 1000)], tren=214, gau=786, vong=(34, 82))),
}


@lru_cache(8)
def vai(ma, phan):
    """Ảnh vải đã bỏ nền, nét viền ngoài và cổ áo; chỗ bỏ được lấp bằng vải gần nhất để lấy mẫu ở đâu cũng ra vải."""
    a = np.asarray(Image.open(MAU / f'vai/{ma}-{phan}.webp').convert('RGB')).astype(np.float32); B = np.median(np.concatenate([a[:6].reshape(-1, 3), a[-6:].reshape(-1, 3), a[:, :6].reshape(-1, 3)]), 0)
    gan = (np.abs(a - B).max(-1) < 14).astype(np.uint8); n, nh, st, _ = cv2.connectedComponentsWithStats(gan, connectivity=4); ngoai = np.isin(nh, [i for i in range(1, n) if st[i, 4] > 3000]); d = VAI[ma][phan]
    vat = cv2.erode((~ngoai).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15))); y0, y1 = (0, d['gau'] + 4) if phan == 'ao' else (d['tren'] - 6, d['gau'] + 14); vat[:y0] = 0; vat[y1:] = 0
    if 'bo' in d: cv2.fillPoly(vat, [np.int32(d['bo'])], 0)
    _, nh = cv2.distanceTransformWithLabels(1 - vat, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); ys, xs = np.where(vat > 0); tra = np.zeros((nh.max() + 1, 3), np.float32); tra[nh[ys, xs]] = a[ys, xs]; ra = tra[nh]
    mo = cv2.GaussianBlur(ra, (0, 0), 7); return np.where(vat[..., None] > 0, ra, mo)


def lay_vai(ma, phan, x, y, co=1.):
    a = vai(ma, phan); a = cv2.GaussianBlur(a, (0, 0), max(.1, co * .4)) if co > .8 else a
    return cv2.remap(a, x.astype(np.float32), y.astype(np.float32), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE).clip(0, 255)


def noi_moc(ds, y): p = np.array(ds, float); return np.interp(y, p[:, 0], p[:, 1])
