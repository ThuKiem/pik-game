# Vẽ nền sảnh, Tủ đồ và Cửa hàng: thảm cỏ xanh trước hàng rào, không có sân, vạch hay lưới.
# Dùng: python3 scripts/ve-san-sanh.py <tranh gốc 1024x1536> <thư mục ra>
#   park-sun.webp        tranh dọc 1024x1536, cho khung đứng
#   park-sun-ngang.webp  tranh ngang 1880x1152, cho khung rộng
# Tranh gốc: git show 01fcfae:site/san/park-sun.webp. Trời, cây và hàng rào lấy từ đó. Cần opencv-python-headless, numpy, pillow.
import sys
from pathlib import Path
import cv2
import numpy as np
from PIL import Image

goc = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(np.float32)
RAO = 826                         # chân hàng rào trong tranh gốc
g = cv2.GaussianBlur(goc[..., 1], (0, 0), 1.6)
BONG = np.clip((168 - g) / 62, 0, 1)[1278:]          # bóng lá hai góc dưới của tranh gốc
BONG[:32] *= np.linspace(0, 1, 32)[:, None]

def mat_co(rong, cao, dat, chan, bong):
    """Thảm cỏ từ hàng dat tới đáy: nền chuyển sắc, mảng đậm nhạt, rồi từng nhánh cỏ to dần về phía người xem."""
    rng = np.random.default_rng(205); H = cao - dat; k = 2
    def van(sx, sy, muc):
        n = cv2.GaussianBlur(rng.standard_normal((H, rong)).astype(np.float32), (0, 0), sigmaX=sx, sigmaY=sy)
        return n / n.std() * muc
    t = (np.arange(H, dtype=np.float32) / H)[:, None, None]
    co = np.array([104, 178, 66], np.float32) * (1 - t) + np.array([82, 164, 50], np.float32) * t
    co = np.repeat(co, rong, 1) * (1 + van(90, 22, .035) + van(26, 7, .025))[..., None]
    lon = cv2.resize(np.clip(co, 0, 255).astype(np.uint8), (rong * k, H * k), interpolation=cv2.INTER_CUBIC)
    for y in np.sort(H * rng.random(int(rong * H * .0358)) ** .8):
        x = rng.uniform(-10, rong + 10); s = (y + dat - chan) / (cao - chan)        # xa thì nhỏ
        dai = (3 + 25 * s) * rng.uniform(.6, 1.15); nghieng = rng.normal(0, .3) * dai; w = .5 + 1.9 * s
        mau = co[min(H - 1, int(y)), int(np.clip(x, 0, rong - 1))] * rng.choice([.80, .88, 1.08, 1.16], p=[.26, .30, .28, .16]) + np.array([6, 4, -4])
        g1, g2 = (x + nghieng * .35, y - dai * .55), (x + nghieng, y - dai)
        canh = np.array([[x - w, y], [g1[0] - w * .7, g1[1]], g2, [g1[0] + w * .7, g1[1]], [x + w, y]])
        cv2.fillPoly(lon, [np.round(canh * k * 16).astype(np.int32)], tuple(float(c) for c in np.clip(mau, 0, 255)), cv2.LINE_AA, 4)
    ra = cv2.resize(lon, (rong, H), interpolation=cv2.INTER_AREA).astype(np.float32)
    ra *= 1 - .20 * np.exp(-np.arange(H, dtype=np.float32)[:, None, None] / 12)     # bóng chân rào
    la = np.zeros((H, rong), np.float32); la[H - bong.shape[0]:] = bong
    return ra * (1 - la[..., None] * np.array([.42, .32, .26], np.float32))

def chan_rao(a, y):
    a[y - 5:y] = (24, 92, 92); a[y - 5] = (64, 140, 136); a[y - 1] = (14, 62, 66)

def luu(a, ten):
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(Path(sys.argv[2]) / ten, quality=88, method=6)

# --- Tranh dọc ---
doc = goc.copy()
doc[RAO:] = mat_co(1024, 1536, RAO, 715, BONG)
chan_rao(doc, RAO); luu(doc, 'park-sun.webp')

# --- Tranh ngang: nối thêm các ô rào giữa hai cây, mép nối nằm sau cột rào ---
CAT = 130                         # bỏ bớt trời phía trên
nua = goc[CAT:RAO]
o2, o3 = nua[:, 297:512], nua[:, 512:725]
rung = np.concatenate([nua[:, :725], o2[:, ::-1], o3[:, ::-1], nua[:, 297:]], axis=1)
# Kéo màu nền hai bên mỗi mép về nhau để không thấy chỗ nối.
for m in (725, 940, 1153):
    tr = cv2.blur(rung[:, m - 38:m - 10].mean(1)[:, None], (1, 25))[:, 0]
    ph = cv2.blur(rung[:, m + 10:m + 38].mean(1)[:, None], (1, 25))[:, 0]
    d = (ph - tr)[:, None] / 2; w = np.linspace(0, 1, 100)[None, :, None] ** 1.5
    rung[:, m - 107:m - 7] += d * w; rung[:, m + 7:m + 107] -= d * w[:, ::-1]
RONG, DAT, CAO = rung.shape[1], RAO - CAT, 1152
# Trời: màu theo hàng của tranh gốc, nắng góc trái và mây rải lại để không lặp theo gương.
troi_goc = (goc[..., 2] > goc[..., 1] + 4) & (goc[..., 2] > 150)
hang = np.array([np.median(goc[y][troi_goc[y]], axis=0) if troi_goc[y].sum() > 60 else [np.nan] * 3 for y in range(545)], np.float32)
for c in range(3):
    v = hang[:, c]; co = ~np.isnan(v); hang[:, c] = np.interp(np.arange(545), np.flatnonzero(co), v[co])
hang = cv2.blur(hang[:, None], (1, 41))[:, 0]
troi = np.repeat(hang[CAT:, None], RONG, 1)
nang = cv2.resize(goc[:300, :420], (620, 380)) - cv2.resize(np.repeat(hang[:300, None], 420, 1), (620, 380))
nang = cv2.GaussianBlur(nang, (0, 0), 3) * np.linspace(1, 0, 620)[None, :, None] ** .7 * np.linspace(1, 0, 380)[:, None, None] ** .7
troi[:380, :620] += np.maximum(nang, 0)
def may(x0, x1, y0, y1, x, y, co, lat=False):
    m = np.maximum(goc[y0:y1, x0:x1] - hang[y0:y1, None], 0)
    h, w = m.shape[:2]; vien = np.minimum(1, np.minimum(np.arange(w), np.arange(w)[::-1]) / 14)[None, :, None] * np.minimum(1, np.minimum(np.arange(h), np.arange(h)[::-1]) / 8)[:, None, None]
    m = np.maximum(m * vien - 6, 0) * 1.15
    if lat: m = m[:, ::-1]
    m = cv2.resize(m, (int(w * co), int(h * co)), interpolation=cv2.INTER_CUBIC); h, w = m.shape[:2]
    troi[y:y + h, x:x + w] += m
may(175, 360, 382, 446, 420, 190, 1.35)
may(430, 640, 488, 530, 820, 318, 1.3)
may(655, 760, 444, 474, 1290, 250, 1.6, True)
may(175, 360, 382, 446, 1080, 120, 1.0, True)
# Lấy cây và rào từ dải đã nối, chỗ nào là trời thì thay trời mới.
f = rung[:545 - CAT]
cay = np.maximum(f[..., 1] - f[..., 2], f[..., 0] - f[..., 2])
# mép mềm: so với màu trời cùng hàng
cach = np.abs(f - hang[CAT:, None]).sum(2)
a = np.clip((cay + 14) / 22, 0, 1) * np.clip((cach - 24) / 40, 0, 1)
a = np.maximum(a, np.clip((175 - f.mean(2)) / 30, 0, 1) * np.clip((cach - 60) / 40, 0, 1))
a[:20] = np.where(cach[:20] > 90, a[:20], 0)
a = cv2.GaussianBlur(a.astype(np.float32), (0, 0), .7)[..., None]
mo = np.zeros((545 - CAT, RONG, 1), np.float32)
mo[-24:] = np.clip(np.arange(24) / 20, 0, 1)[:, None, None]; mo[-24:-2, 392:1535] = 0   # sát đỉnh rào thì trả lại tranh gốc
a[:, 392:1535] = 0                 # giữa sân chỉ có trời, không có ngọn cây rời
a = np.maximum(a, mo)
ngang = np.zeros((CAO, RONG, 3), np.float32)
ngang[:DAT] = rung
ngang[:545 - CAT] = f * a + troi * (1 - a)
cot = np.abs(np.arange(RONG)[:, None] - np.array([512, 725, 939, 1153, 1367])).min(1) <= 10
giua = np.flatnonzero(~cot[392:1535]) + 392
ngang[410:421, giua] = troi[-1, giua]          # khoảng sát trên thanh rào cũng là trời
b = np.zeros((258, RONG), np.float32)
mem = np.clip(np.linspace(3, 0, 560), 0, 1)
b[:, :560] = cv2.resize(BONG[:, :512], (560, 258)) * mem; b[:, -560:] = cv2.resize(BONG[:, 512:], (560, 258)) * mem[::-1]
ngang[DAT:] = mat_co(RONG, CAO, DAT, 585, b)
chan_rao(ngang, DAT); luu(ngang, 'park-sun-ngang.webp')
print('tranh ngang', RONG, 'x', CAO)
