#!/usr/bin/env python3
"""Băng tay, vớ, kính Cánh Mai: hình nhìn thẳng (mau/deo), tấm vải băng tay cho trận (site/items/deo), hình bông mai trên mũ (site/items/mu/mu-canh-mai.webp).
Nguồn: mau/mu/canh-mai (món Trung duyệt 26/12/2026). Chạy sau dung-vo-tron.py, trước trai-vai.py vo-canh-mai vo-canh-mai-nu, dung-do-deo.py, dung-kinh-mat.py, dung-kinh-mu.py."""
import importlib.util
from pathlib import Path
import cv2, numpy as np
from PIL import Image
G = Path(__file__).resolve().parents[2]; N, DEO = G / 'mau/mu/canh-mai', G / 'mau/deo'
sp = importlib.util.spec_from_file_location('v', Path(__file__).with_name('dung-vai-canh-mai.py')); V = importlib.util.module_from_spec(sp); sp.loader.exec_module(V)
VANG, NAU = (222, 166, 74), (122, 60, 34)


def bong():
    """Bông mai Trung gửi, tách khỏi nền gạch, kèm hai cánh rơi: trả về (cả cụm, riêng bông, riêng cánh)."""
    a = np.asarray(Image.open(N / 'goc/hoa-mau.png').convert('RGB')); y = (a[..., 1] > 135).astype(np.uint8); y = cv2.morphologyEx(cv2.morphologyEx(y, cv2.MORPH_CLOSE, np.ones((9, 9))), cv2.MORPH_OPEN, np.ones((7, 7))); n, nh, st, _ = cv2.connectedComponentsWithStats(y); ids = [i for i in range(1, n) if st[i, 4] > 4000]
    m = np.isin(nh, ids).astype(np.uint8); ds, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); m = cv2.dilate(cv2.drawContours(np.zeros_like(m), ds, -1, 1, -1), V.elip(19)); al = np.clip((cv2.GaussianBlur(m.astype(np.float32), (0, 0), 2) - .3) / .4, 0, 1); h = Image.fromarray(np.dstack([a, (al * 255).astype(np.uint8)])); ids.sort(key=lambda i: -st[i, 4])
    def cat(i):  # chỉ giữ đúng hình thứ i, không dính cánh bên cạnh
        q = cv2.dilate((nh == i).astype(np.uint8), V.elip(31)); k = np.dstack([a, (al * q * 255).astype(np.uint8)]); return Image.fromarray(k).crop((st[i, 0] - 14, st[i, 1] - 14, st[i, 0] + st[i, 2] + 14, st[i, 1] + st[i, 3] + 14))
    return h, cat(ids[0]), cat(ids[1])


def vien_canh(o, y0, sau, n, mau, len_=False):
    """Mép xẻ cánh hoa: một hàng cánh tròn buông xuống từ hàng y0, viền chỉ vàng."""
    for i in range(-1, n + 1):
        c, r = (i + .5) / n * 2 - 1, 1 / n; t = np.linspace(-1, 1, 25); d = [(c + r * v, y0 + (-1 if len_ else 1) * sau * (1 - abs(v) ** 2.6) ** .8) for v in t]; dau = [(c + r, -.1 if not len_ else 1.1), (c - r, -.1 if not len_ else 1.1)]
        o.to(np.array(d + dau), mau, False); o.net(d, 5.2, 1, NAU); o.net([(u, v - (0 if len_ else .004)) for u, v in d], 3.4, 1, VANG); o.net([(c + r, y0), (c + r, y0 - (0 if len_ else sau * 1.0))], 1.4, .45)


def vo(b, c, ren=False):
    """Vớ: nhân vật nữ có viền ren cánh hoa (vo-canh-mai-nu), nhân vật nam cổ trơn (vo-canh-mai)."""
    V.W, W0 = 277, V.W; C = 488; o = V.Vai((247, 236, 210), C)
    for i in range(1, 17): u = i / 17 * 2 - 1; o.net([(u, .12), (u, 1)], 1.3, .13)
    o.dat(b, .06, .37, .52); o.dat(c, .34, .565, .15, xoay=-20)
    if ren:
        o.bong([(-1, .10), (1, .10), (1, .20), (-1, .20)], .22, 7); vien_canh(o, .105, .072, 4, V.GACH)
        for i in range(1, 25): u = i / 25 * 2 - 1; o.net([(u, .006), (u, .125)], 1.2, .20)
        o.to([(-1.1, -.1), (1.1, -.1), (1.1, .012), (-1.1, .012)], VANG, False)
    else:
        for i in range(1, 17): u = i / 17 * 2 - 1; o.net([(u, .0), (u, .13)], 1.3, .13)
        o.net([(-1.05, .105), (1.05, .105)], 1.8, .55, NAU)
    a = o.ra(); V.W = W0; Image.fromarray(np.dstack([a, np.full(a.shape[:2], 255.)]).astype(np.uint8)).save(DEO / f"vo-canh-mai{'-nu' if ren else ''}.png")


def bang(b):
    q = Image.open(N / 'mon-mai-bang-tay.webp').convert('RGBA'); q = q.crop(q.getbbox()); q.resize((round(q.width * 282 / q.height), 282), Image.LANCZOS).save(DEO / 'bang-canh-mai.png')
    o = V.Vai(V.GACH, 400); r = np.random.RandomState(3); d = cv2.GaussianBlur(r.randn(*o.a.shape[:2]).astype(np.float32), (0, 0), 2.6); o.a *= (1 + .03 * d / d.std())[..., None]; vien_canh(o, .10, .10, 3, (184, 82, 52)); vien_canh(o, .90, .10, 3, (184, 82, 52), True)
    for s in (1, -1):  # hai dải vải kem bắt chéo
        g = lambda k: [(u, .5 + s * u * .235 + k * .078) for u in (-1.1, 1.1)]; o.bong(np.array(g(-1.25) + g(1.45)[::-1]), .30, 5); o.to(np.array(g(-1) + g(1)[::-1]), (243, 226, 190)); [o.net(g(k), 1.2, .28) for k in (-.72, .72)]
    o.dat(b, 0, .5, .50); Image.fromarray(np.clip(o.ra() + .5, 0, 255).astype(np.uint8)).save(G / 'site/items/deo/bang-canh-mai.webp', quality=90, method=6)


def kinh():
    """Kính nhìn thẳng (Gemini vẽ theo mẫu duyệt): tách nền, bỏ càng kính in sau tròng, lấy nửa trái soi gương cho cân."""
    a = np.asarray(Image.open(N / 'goc/kinh-thang.jpg').convert('RGB')); f = a.astype(np.float32); nen = f[20:120, 400:1200].mean((0, 1)); d = np.abs(cv2.GaussianBlur(f, (0, 0), .8) - nen).max(-1); v = cv2.morphologyEx((d > 30).astype(np.uint8), cv2.MORPH_CLOSE, V.elip(5)); n, nh, st, _ = cv2.connectedComponentsWithStats(v); k = 1 + st[1:, 4].argmax(); v = (nh == k).astype(np.uint8); n, nh, st, _ = cv2.connectedComponentsWithStats(1 - v); v |= np.isin(nh, [i for i in range(1, n) if st[i, 4] < 3000]).astype(np.uint8)
    ys, xs = np.where(v); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1; f, v = f[y0:y1, x0:x1], v[y0:y1, x0:x1]; H, W = v.shape
    # tròng: tô lại màu hổ phách chuyển từ trên xuống, bỏ càng kính in mờ phía sau
    Y, X = np.mgrid[0:H, 0:W]; T_ = np.float32([(343, 330), (347, 300), (367, 271), (420, 257), (500, 253), (600, 261), (700, 283), (743, 306), (748, 340), (740, 363), (716, 386), (694, 424), (677, 470), (678, 497), (684, 510), (660, 541), (620, 568), (585, 576), (540, 570), (480, 546), (430, 518), (400, 514), (372, 498), (338, 450), (322, 411), (333, 393), (343, 372)]) - (219, 213)
    g = np.zeros((H, W), np.uint8); cv2.fillPoly(g, [np.int32(T_ * 16)], 255, cv2.LINE_AA, 4); k = cv2.GaussianBlur(g, (0, 0), 1.2)[..., None] / 255.; mau = np.array([[np.interp(y, [40, 150, 260, 370], c) for c in ((212, 218, 240, 252), (134, 148, 188, 216), (44, 54, 78, 108))] for y in range(H)], np.float32)[:, None].repeat(W, 1); f = f * (1 - k) + mau * k
    v2 = cv2.GaussianBlur(cv2.morphologyEx(g, cv2.MORPH_GRADIENT, V.elip(5)), (0, 0), 1)[..., None] / 255. * .5; f = f * (1 - v2) + np.float32((140, 78, 28)) * v2
    bx = np.float32([255, 240, 205]); bon = np.zeros((H, W), np.uint8)
    for p in ([(238, 40), (312, 40), (190, 210), (116, 210)], [(338, 40), (356, 40), (222, 222), (206, 222)]): cv2.fillPoly(bon, [np.int32(p)], 255, cv2.LINE_AA)
    trong = cv2.erode(g, V.elip(7)) / 255.; f = f * (1 - (cv2.GaussianBlur(bon, (0, 0), 1.2) / 255. * trong * .42 * np.clip(1.15 - Y / 230, 0, 1))[..., None]) + bx * (cv2.GaussianBlur(bon, (0, 0), 1.2) / 255. * trong * .42 * np.clip(1.15 - Y / 230, 0, 1))[..., None]
    al = np.clip((cv2.GaussianBlur(cv2.erode(v, V.elip(3)).astype(np.float32), (0, 0), 1) - .3) / .5, 0, 1) * 255; o = np.dstack([f, al]); h = W // 2; o = np.concatenate([o[:, :h], o[:, :W - h][:, ::-1]], 1); Image.fromarray(np.clip(o, 0, 255).astype(np.uint8)).resize((640, round(H * 640 / W)), Image.LANCZOS).save(DEO / 'kinh-canh-mai.png')


if __name__ == '__main__':
    h, b, c = bong(); vo(b, c); vo(b, c, True); bang(b); kinh(); o = Image.new('RGBA', (780, 364)); q = b.resize((round(b.width * 344 / b.height), 344), Image.LANCZOS); o.alpha_composite(q, (390 - q.width // 2, 10)); e = c.resize((round(c.width * 84 / c.height), 84), Image.LANCZOS); o.alpha_composite(e, (572, 26)); e = e.rotate(150, Image.BICUBIC, expand=True); o.alpha_composite(e, (120, 232)); o.save(G / 'site/items/mu/mu-canh-mai.webp', quality=92, method=6)
    # hình trong ô: áo và mũ theo từng nhân vật (moiNguoi trong shop-art.mjs), tệp không đuôi dùng ở chỗ không gắn với ai
    O = G / 'site/items/o'
    def o_(ma, p, khung=(330, 270), xoay=0): im = Image.open(N / f'mon-mai-{p}.webp').convert('RGBA'); im = im.rotate(xoay, Image.BICUBIC, expand=True) if xoay else im; im = im.crop(im.getbbox()); im.thumbnail(khung, Image.LANCZOS); im.save(O / f'{ma}.webp', quality=92, method=6)
    for k in ('moon', 'truu', 'lyn', 'su', 'ian', 'kens', 'minh', 'lan', 'camille'): o_(f'bo-tet-{k}', f'bo-{k}', (330, 360)); o_(f'mu-canh-mai-{k}', f'dau-{k}', (360, 300))
    o_('bo-tet', 'bo-truu', (330, 360)); o_('mu-canh-mai', 'dau-kens', (360, 300)); (O / 'bo-tet-nu.webp').unlink(missing_ok=True)
    for ma, p in {'giay-canh-mai': 'giay', 'bang-canh-mai': 'bang-tay', 'vo-canh-mai': 'vo-tron', 'vo-canh-mai-nu': 'vo', 'kinh-canh-mai': 'kinh'}.items(): o_(ma, p)
    o_('vot-li-xi', 'vot-b', (330, 270), -28)
