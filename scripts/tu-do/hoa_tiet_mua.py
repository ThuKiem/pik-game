"""Họa tiết đồ theo mùa mặc trên tranh nhân vật (dung-bo-do.py): dải len hoa tuyết, viền bông, kim tuyến.
Màu và hoa văn theo đúng hình món Gemini vẽ ở mau/theo-mua, nên hình món và đồ mặc trên người khớp nhau."""
import numpy as np, cv2

def rgb(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32)
DO, THONG, BONG = '#cb343a', '#27694a', '#fbf8f4'          # Giáng Sinh: đỏ dâu, xanh thông, trắng bông
DEM, SAM, BAC = '#1c2447', '#e9c67c', '#f3f0e6'            # Năm Mới: xanh đêm, vàng sâm panh, bạc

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
