"""Hình ô của giày, vớ, băng tay Basic cho 14 người, theo tranh sảnh. Ra: site/items/o/{giay,vo,bang}-basic-<mã>.webp. Mũ và kính: mu_kinh.py.
Giày cắt thẳng từ tranh (bản đồ phần giày full/<mã>-g.png), vớ và băng tay nhuộm lại từ hình món Basic cũ.  Dùng: python3 scripts/bo-goc/hinh_o.py [mã...]"""
import re, sys
import cv2, numpy as np
from PIL import Image
from vot import GOC, SITE, TAT_CA, tranh
js = (SITE / 'portrait-shoe.mjs').read_text(encoding='utf-8'); O = {k: (int(x), int(y)) for k, x, y in re.findall(r'^ (\w+):\[(\d+),(\d+),\[\[', js, re.M)}
el = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))


def luu(ten, im, co=(330, 270)):
    a = np.asarray(im); ys, xs = np.where(a[..., 3] > 10); im = Image.fromarray(a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]); im.thumbnail(co, Image.LANCZOS); im.save(SITE / f'items/o/{ten}.webp', quality=90, method=6)


def mot_chiec(A, G, x0, y0, chan):
    """Một chiếc giày: mọi phần của chân đó cộng nét viền tối bao quanh, không lấy vớ và da."""
    H, W = A.shape[:2]; m = np.zeros((H, W), np.uint8); g = ((G[..., 0] > 12) & chan).astype(np.uint8); m[y0:y0 + g.shape[0], x0:x0 + g.shape[1]] = g[:H - y0, :W - x0]
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, el(7)); n, nh, st, _ = cv2.connectedComponentsWithStats(m); m = (nh == 1 + st[1:, 4].argmax()).astype(np.uint8); lum = A[..., :3].astype(float).mean(-1); r = 5 if H < 1500 else 7
    gan = cv2.dilate(m, el(2 * r + 1)) > 0; net = (m > 0) | gan & (lum < 135) & (A[..., 3] > 60); f = net.astype(np.uint8)
    lap = f.copy(); k = np.zeros((H + 2, W + 2), np.uint8); cv2.floodFill(lap, k, (0, 0), 2); f = (lap != 2).astype(np.uint8); f = cv2.morphologyEx(f, cv2.MORPH_OPEN, el(3)); n, nh, st, _ = cv2.connectedComponentsWithStats(f); f = nh == 1 + st[1:, 4].argmax()
    al = np.minimum(cv2.GaussianBlur(f.astype(np.float32), (0, 0), .7), 1) * (A[..., 3] / 255); al = np.where(f, np.maximum(al, A[..., 3] / 255 * .9), al * .6); ys, xs = np.where(al > .05); return Image.fromarray(np.dstack([A[..., :3], al * 255]).astype(np.uint8)[ys.min():ys.max() + 1, xs.min():xs.max() + 1])


def giay(k):
    A = tranh(k); p = SITE / f'full/{k}-g.png'; G = np.asarray(Image.open(p if p.exists() else SITE / f'an/full/{k}-g.png')); x0, y0 = O[k]; lam = G[..., 2]; co = G[..., 0] > 12; mucs = np.unique(lam[co]); giua = (int(mucs.min()) + int(mucs.max())) / 2
    a, b = (mot_chiec(A, G, x0, y0, (lam < giua) & co), mot_chiec(A, G, x0, y0, (lam >= giua) & co)); a, b = (a, b) if a.width > b.width else (b, a)   # a: nhìn ngang, b: nhìn thẳng
    if k == 'camille':  # hai chân bắt chéo, chỉ chiếc trước thấy trọn: lật gương làm chiếc còn lại, bỏ mẩu viền chân dính trên cổ giày
        q = np.asarray(max(a, b, key=lambda i: i.height if i.width < 140 else 0)).copy(); m = cv2.morphologyEx((q[..., 3] > 120).astype(np.uint8), cv2.MORPH_OPEN, el(15)); q[..., 3] = (q[..., 3] * cv2.GaussianBlur(m.astype(np.float32), (0, 0), .8)).astype(np.uint8); b = Image.fromarray(q); a = b.transpose(Image.FLIP_LEFT_RIGHT)
    z = 1000 / (a.width + b.width); a, b = (q.resize((round(q.width * z), round(q.height * z)), Image.LANCZOS) for q in (a, b)); lan = round(a.width * .10); B = Image.new('RGBA', (a.width + b.width, max(a.height, b.height) + 90)); day = B.height
    trai = k == 'mrpick'   # Mr.Pick: chiếc nhìn ngang quay sang phải
    B.alpha_composite(b, (0 if trai else a.width - lan, day - b.height - 70)); B.alpha_composite(a, (b.width - lan if trai else 0, day - a.height)); luu('giay-basic-' + k, B)


def nhuom(tep, mau, soc=None, tuong=1.):
    """Đổi màu vải theo độ sáng, xoá sọc xanh đậm (hoặc đổi sọc sang màu soc). Giữ nét viền ngoài."""
    a = np.asarray(Image.open(GOC / f'mau/trang-bi/{tep}.png').convert('RGBA')).astype(np.float32); c, al = a[..., :3], a[..., 3]; lum = c @ np.float32([.3, .59, .11]); trong = cv2.erode((al > 128).astype(np.uint8), el(max(3, a.shape[1] // 40 | 1))) > 0
    xanh = (c[..., 2] - c[..., 0] > 22) & (lum < 190) & trong; xanh = cv2.dilate(xanh.astype(np.uint8), el(5)) > 0; tren = np.arange(a.shape[0])[:, None] < a.shape[0] * .42; vai = trong & ~xanh & (lum > 120); w = vai.astype(np.float32); s = a.shape[1] / 22
    nen = cv2.GaussianBlur(lum * w, (0, 0), s) / np.maximum(cv2.GaussianBlur(w, (0, 0), s), 1e-3); L = np.where(xanh, nen, lum); cham = lambda h: np.float32([int(h[i:i + 2], 16) for i in (1, 3, 5)]); sang = np.clip(L / 238, 0, 1.06)[..., None] ** tuong; ve = cham(mau) * sang
    if soc: q = cv2.GaussianBlur((xanh & tren).astype(np.float32), (0, 0), 1.2)[..., None]; ve = ve * (1 - q) + cham(soc) * sang * q
    net = np.clip((L - 70) / 70, 0, 1)[..., None]; o = ve * net + np.float32([34, 32, 44]) * (1 - net); return Image.fromarray(np.dstack([o.clip(0, 255), al]).astype(np.uint8))


def cat_mau(A, o, dk, day=9, muot=1.6, net=3.4, thay=None):
    """Cắt một món theo màu trong khung o của tranh (x0, y0, x1, y1): mép làm mịn ở cỡ lớn rồi vẽ lại một nét viền đều. thay: hàm đổi màu những điểm lẫn vào món (da lộ qua găng)."""
    x0, y0, x1, y1 = o; a = A[y0:y1, x0:x1, :3]; h = cv2.cvtColor(a, cv2.COLOR_RGB2HSV_FULL).astype(float); q = (h[..., 0] * 360 / 255, h[..., 1] / 255, h[..., 2] / 255); m = (dk(*q) & (A[y0:y1, x0:x1, 3] > 128)).astype(np.uint8)
    n, nh, st, _ = cv2.connectedComponentsWithStats(m); m = np.isin(nh, [i for i in range(1, n) if st[i, 4] > st[1:, 4].max() * .02]).astype(np.uint8); m = cv2.copyMakeBorder(m, 20, 20, 20, 20, cv2.BORDER_CONSTANT); m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, el(day)); n, nh, st, _ = cv2.connectedComponentsWithStats(m); m = np.isin(nh, [i for i in range(1, n) if st[i, 4] > st[1:, 4].max() * .05]).astype(np.uint8)
    lap = m.copy(); k = np.zeros((lap.shape[0] + 2, lap.shape[1] + 2), np.uint8); cv2.floodFill(lap, k, (0, 0), 2); m = (lap != 2).astype(np.uint8); a = cv2.copyMakeBorder(a, 20, 20, 20, 20, cv2.BORDER_REPLICATE).astype(np.float32)
    if thay: a = thay(a, h, q)
    # nét viền gốc ở sát mép thay bằng màu vải kề bên, để chỉ còn nét vẽ lại
    lum = a.mean(-1); sach = (cv2.erode(m, el(3)) > 0) & (lum > 125); _, nh = cv2.distanceTransformWithLabels(1 - sach.astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); ys, xs = np.where(sach); bg = np.zeros((nh.max() + 1, 3), np.float32); bg[nh[ys, xs]] = a[ys, xs]; mep = cv2.erode(m, el(9)) == 0; a = np.where((mep & ~sach)[..., None], bg[nh], a)
    T = 4; w, hh = m.shape[1] * T, m.shape[0] * T; M = cv2.GaussianBlur(cv2.resize(m.astype(np.float32), (w, hh), interpolation=cv2.INTER_LINEAR), (0, 0), muot * T); trong = np.clip((M - .5) / .12 + .5, 0, 1); d = cv2.distanceTransform((M < .5).astype(np.uint8), cv2.DIST_L2, 5); ngoai = np.clip(net * T - d + .5, 0, 1); a = cv2.resize(a, (w, hh), interpolation=cv2.INTER_CUBIC)
    return Image.fromarray(np.dstack([(a * trong[..., None] + np.float32([38, 34, 48]) * (1 - trong[..., None])).clip(0, 255), ngoai * 255]).astype(np.uint8))


# màu băng tay trong tranh; ai không có trong bảng thì tranh không đeo
BANG = {'su': '#34426a', 'moon': '#3b3d46', 'lan': '#f6a9bf', 'lyn': '#8adcc0', 'minh': '#3a3a40', 'kens': '#2f78c4', 'truu': '#46434e', 'serene': '#ffffff', 'luiza': '#ee5c9c', 'mrpick': '#ffffff'}

if __name__ == '__main__':
    for k in sys.argv[1:] or TAT_CA:
        giay(k); luu('vo-basic-' + k, nhuom('vo-basic', '#ffffff', {'lyn': '#7fd6bb'}.get(k)))
        if k in BANG: luu('bang-basic-' + k, nhuom('bang-basic', BANG[k], tuong=.8 if k in ('su', 'moon', 'minh', 'truu') else 1.))
    if not sys.argv[1:] or 'marcus' in sys.argv:  # ống tay vàng
        luu('bang-basic-marcus', cat_mau(tranh('marcus'), (150, 480, 345, 760), lambda h, s, v: (h > 26) & (h < 48) & (s > .72) & (v > .62), 21, 3))
    if not sys.argv[1:] or 'camille' in sys.argv:  # găng ngà và vòng vàng, ngón tay hướng lên; nơ cổ
        nga = lambda h, s, v: (s < .19) & (v > .62); da = lambda a, h, q: np.where(((cv2.copyMakeBorder(q[1].astype(np.float32), 20, 20, 20, 20, cv2.BORDER_REPLICATE) > .24) & (cv2.copyMakeBorder(q[0].astype(np.float32), 20, 20, 20, 20, cv2.BORDER_REPLICATE) < 28) & (a.mean(-1) > 150))[..., None], a * 0 + np.float32([206, 194, 180]), a)
        g = cat_mau(tranh('camille'), (480, 630, 680, 742), lambda h, s, v: nga(h, s, v) | (h > 30) & (h < 48) & (s > .4) & (v > .5), 11, 1.2, thay=da); luu('bang-basic-camille', g.rotate(-62, Image.BICUBIC, expand=True)); luu('mu-basic-camille', cat_mau(tranh('camille'), (380, 262, 566, 480), nga, 5, 1.2), (360, 270))


def vai_bang():
    """Tấm vải băng tay 3D cho Su, Hưng (BANG_THEM trong site/bo-goc.mjs): vải bông của bang-basic, bỏ sọc, nhuộm màu trong tranh."""
    a = np.asarray(Image.open(SITE / 'items/deo/bang-basic.webp').convert('RGB')).astype(np.float32); L = a.mean(-1); L[72:122] = np.vstack([L[14:39], L[150:175]]); L = L / np.median(L)
    for k, m in (('su', '#36446c'), ('kens', '#2f78c4')): Image.fromarray((np.float32([int(m[i:i + 2], 16) for i in (1, 3, 5)]) * np.clip(L, .8, 1.12)[..., None]).clip(0, 255).astype(np.uint8)).save(SITE / f'items/deo/bang-goc-{k}.webp', quality=86, method=6)


if __name__ == '__main__' and not sys.argv[1:]: vai_bang()
