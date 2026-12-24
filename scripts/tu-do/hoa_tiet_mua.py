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
KEM, BANG = '#f9eede', '#8fb4d8'                           # Mùa Đông: trắng kem, xanh băng
DAO, SON_ = '#f3b7af', '#c54a3d'                           # Tết: hồng đào, đỏ son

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


# ===== Mùa Đông: vân len vặn thừng lấy thẳng từ thân áo trong tranh Gemini, bỏ bóng lớn để bóng của tranh nhân vật quyết định =====
LEN_TAM, LEN_NUA = 268., 148.      # tâm và nửa bề rộng thân áo trong bo-mua-dong.png (điểm ảnh)
@lru_cache(1)
def len_van_thung():
    """Hệ số sáng của vân len quanh 1, cỡ như tranh gốc; trên dưới nối liền nhau để kéo dài được."""
    a = hinh('bo-mua-dong')[98:446, 118:418, :3].mean(-1); nen = cv2.GaussianBlur(a, (0, 0), 17); t = a / nen
    n = 46; k = np.linspace(0, 1, n)[:, None]; t = np.concatenate([t[:n] * k + t[-n:] * (1 - k), t[n:-n]]); return np.clip(1 + (t - 1) * 1.15, .55, 1.16).astype(np.float32)


def van_len(x, y, co=1.):
    """x: điểm ảnh tranh Gemini tính từ giữa thân, y: xuống dưới. co: độ thu nhỏ khi vẽ, để làm mịn trước."""
    t = len_van_thung(); t = cv2.GaussianBlur(np.tile(t, (3, 1)), (0, 0), max(.1, co * .45)); h = t.shape[0] // 3
    return cv2.remap(t, np.clip(LEN_NUA - np.abs(np.mod(x + LEN_NUA, 4 * LEN_NUA) - 2 * LEN_NUA) + LEN_NUA + 2, 0, t.shape[1] - 1).astype(np.float32), (np.mod(y, h) + h).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)


# ===== Tết: cành mai và hoa rơi lấy thẳng từ tranh Gemini =====
MAI_TAM, MAI_NUA, MAI_GAU = 262., 152., 522.
def _tach_hoa(v):
    r, g, b = v[..., 0], v[..., 1], v[..., 2]; vang = np.clip((g - b - 36) / 22, 0, 1); go = np.clip((118 - v[..., :3].mean(-1)) / 24, 0, 1) * np.clip((72 - (r - g)) / 22, 0, 1); al = np.maximum(vang, go) * (v[..., 3] > 200)
    loi = cv2.morphologyEx((al > .45).astype(np.uint8), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))); n, nh, st, _ = cv2.connectedComponentsWithStats(loi); loi = np.isin(nh, [i for i in range(1, n) if st[i, 4] > 40]).astype(np.float32)
    al = np.maximum(al * cv2.dilate(loi, np.ones((3, 3))), cv2.GaussianBlur(loi, (0, 0), .7)); return np.dstack([v[..., :3] * al[..., None], al])


@lru_cache(1)
def canh_mai():
    a = hinh('bo-tet').copy(); a[546:] = 0; a[:, 432:] = 0; a[:, :84] = 0; a[:96, 80:330] = 0; a[500:, 130:] = 0; return _tach_hoa(a)


@lru_cache(1)
def hoa_mai():
    """Bốn bông và hai cánh rời trên váy, mỗi bông một ô vuông."""
    a = hinh('bo-tet'); ra = []
    for x, y, r in ((109, 727, 24), (416, 712, 25), (356, 753, 15), (48, 698, 13), (101, 682, 10), (165, 760, 9)): ra.append(_tach_hoa(a[y - r:y + r, x - r:x + r]))
    return ra


def dan(o, t, x, y, co=1.):
    """Dán hình đã nhân độ phủ t (H x W x 4) lên vải o tại toạ độ ảnh x, y; co: độ thu nhỏ."""
    t = cv2.GaussianBlur(t, (0, 0), max(.1, co * .42)); k = cv2.remap(t, x.astype(np.float32), y.astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0); return o * (1 - k[..., 3:]) + k[..., :3]
