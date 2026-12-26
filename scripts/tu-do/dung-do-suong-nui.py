"""Băng tay, vớ, kính Sương Núi nhìn thẳng (mau/deo) và hình trong ô (site/items/o) của năm món thêm vào Bộ Sương Núi, cùng mũ Cánh Mai.
Nguồn: mau/mu/suong-nui/mon-nui-*.webp (hình món Trung duyệt 26/12/2026). Vớ vẽ ống thẳng bằng mã, kính đổi màu từ mau/deo/kinh-vo-dich.png.
Dùng: python3 scripts/tu-do/dung-do-suong-nui.py, rồi trai-vai.py, dung-do-deo.py, dung-kinh-mat.py, dung-kinh-mu.py.
"""
from pathlib import Path
import cv2, numpy as np
from PIL import Image
GOC = Path(__file__).resolve().parents[2]; N, DEO, O = GOC / 'mau/mu/suong-nui', GOC / 'mau/deo', GOC / 'site/items/o'
# viền tròng trái đo trên mau/deo/kinh-vo-dich.png (tỷ lệ ngang, dọc); tròng phải là hình đối xứng
TRONG = [(.080, .22), (.095, .17), (.13, .135), (.20, .112), (.28, .112), (.34, .135), (.395, .175), (.425, .215), (.438, .28), (.432, .38), (.41, .50), (.392, .62), (.388, .72), (.398, .79), (.395, .84), (.375, .91), (.345, .965), (.31, .97), (.25, .945), (.20, .90), (.15, .84), (.10, .775), (.085, .72), (.07, .62), (.063, .55), (.072, .515), (.082, .50), (.080, .36)]
mm = lambda *c: np.array(c, np.float32)


def vo(W=277, C=488, Z=3):
    w, h = W * Z, C * Z; y, x = np.mgrid[0:h, 0:w].astype(np.float32); x = (x + .5) / Z; y = (y + .5) / Z
    a = mm(150, 172, 191) + (mm(196, 211, 222) - mm(150, 172, 191)) * np.clip(y / 330, 0, 1)[..., None]
    def on(q, n): p = q.uniform(-1, 1, 400); g = x[0] / W * n; i = g.astype(int); f = g - i; f = f * f * (3 - 2 * f); return p[i] * (1 - f) + p[i + 1] * f
    for dinh, sd, c, tan, do in ([(88, 118, 70), (214, 150, 60)], 3, mm(104, 132, 157), 110, .75), ([(150, 160, 78), (30, 222, 60)], 8, mm(70, 97, 123), 120, .95), ([(74, 268, 74), (232, 262, 66)], 12, mm(46, 69, 94), 105, 1):
        q = np.random.RandomState(sd); s = np.full(w, 330.); 
        for cx, dy, rg in dinh: s = np.minimum(s, 330 - (330 - dy) * np.exp(-np.abs((x[0] - cx) / np.where(x[0] < cx, rg, rg * .8)) ** 1.2 * 1.1))
        for n, k in ((5, 13), (13, 8), (31, 4)): s = s + on(q, n) * k
        m = np.clip((y - s) * 1.6 + .5, 0, 1); g = np.clip((y - s) / tan, 0, 1) ** .75; m = (m * (1 - g) * do)[..., None]; a = a * (1 - m) + c * m
    gan = np.cos(x / W * 2 * np.pi * 17); a *= (1 + .028 * gan)[..., None]  # gân dệt dọc
    # cổ vớ dệt gân sâu, đậm màu
    co = mm(66, 91, 117) * (1 + .13 * gan + .10 * (1 - y / 60))[..., None]; k = np.clip((60 - y) * 1.4 + .5, 0, 1)[..., None]; a = a * (1 - k) + co * k
    for y0, d, t in ((60, 2.2, .55), (3, 2.5, .6)): v = np.clip(d - np.abs(y - y0), 0, 1)[..., None] * t; a = a * (1 - v) + mm(34, 48, 66) * v
    a = cv2.resize(a.astype(np.float32), (W, C), interpolation=cv2.INTER_AREA); Image.fromarray(np.dstack([np.clip(a, 0, 255), np.full((C, W), 255.)]).astype(np.uint8)).save(DEO / 'vo-suong-nui.png')


def kinh():
    a = np.asarray(Image.open(DEO / 'kinh-vo-dich.png').convert('RGBA')).astype(np.float32); L = (a[..., :3] * [.3, .59, .11]).sum(-1)
    # bỏ hoa sen ở hai đầu càng: lấy màu gọng quanh đó
    H, W = L.shape; sen = np.zeros((H, W), np.uint8); sen[int(H * .06):int(H * .52), :int(W * .055)] = 1; sen[int(H * .06):int(H * .52), int(W * .945):] = 1; hoa = sen * (L > 84).astype(np.uint8); hoa = cv2.dilate(hoa, np.ones((5, 5))); L = np.where(hoa > 0, 62, L); L = np.where(hoa > 0, cv2.GaussianBlur(L.astype(np.float32), (0, 0), 1.5), L); L = cv2.bilateralFilter(L.astype(np.float32), 7, 26, 3)
    B = [(0, 18, 26, 38), (30, 34, 48, 66), (58, 62, 86, 110), (90, 104, 134, 160), (125, 150, 176, 196), (180, 178, 198, 212), (255, 216, 227, 234)]; ra = np.dstack([np.interp(L, [b[0] for b in B], [b[i] for b in B]) for i in (1, 2, 3)]).astype(np.float32)
    # tròng: vẽ lại cho trong và nét, bỏ bóng càng kính in sẵn: xanh đậm ở trên nhạt dần xuống, hai vệt bóng xiên
    Y, X = np.mgrid[0:H, 0:W].astype(np.float32)
    to = np.zeros((H * 4, W * 4), np.uint8); [cv2.fillPoly(to, [np.int32([((x if t else 1 - x) * W * 4, y * H * 4) for x, y in TRONG])], 255, cv2.LINE_AA) for t in (1, 0)]
    m = cv2.resize(cv2.GaussianBlur(to, (0, 0), 4), (W, H), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
    y = np.clip((Y / H - .14) / .80, 0, 1)[..., None]; tr = np.array([54, 88, 124], np.float32) * (1 - y) + np.array([170, 203, 224], np.float32) * y; tr = tr * (1 - .10 * (np.abs(X / W - .5) * 2)[..., None])
    for k in (0, .5):
        d = (X / W - k) - (.155 - .11 * Y / H); v = np.clip(.024 - np.abs(d), 0, .003) / .003 * .58 + np.clip(.007 - np.abs(d - .046), 0, .0025) / .0025 * .46; tr = tr + (np.array([236, 244, 249], np.float32) - tr) * np.clip(v * np.clip(1.25 - y[..., 0] * 1.1, 0, 1), 0, 1)[..., None]
    vien = np.clip(cv2.dilate(m, np.ones((5, 5))) - cv2.erode(m, np.ones((3, 3))), 0, 1)[..., None] * .55; ra = ra * (1 - m[..., None]) + tr * m[..., None]; ra = ra * (1 - vien) + np.array([34, 56, 82], np.float32) * vien
    Image.fromarray(np.dstack([ra, a[..., 3]]).astype(np.uint8)).save(DEO / 'kinh-suong-nui.png')


def canh(W, C, y_xa, y_gan, y_chan, lai, Z=2):
    """Vải dệt cảnh núi theo tranh duyệt, cuốn vòng quanh đầu: một núi xa nhạt ở giữa trán, một núi nữa sau gáy, dãy đồi gần sẫm chạy liền vòng, mép dưới sẫm.
    y_xa: đỉnh núi xa, y_gan: lưng đồi gần, y_chan: chân sương của núi xa (tỷ lệ từ trên xuống). lai: bề dày mép viền."""
    w, h = W * Z, C * Z; x = (np.arange(w) + .5) / w; y = ((np.arange(h) + .5) / h)[:, None]; q = np.random.RandomState(4)
    def gon(k0, ks, bien, sd):  # gợn khép kín quanh vòng: tổng sóng chu kỳ nguyên, gãy góc nhẹ như nét cọ
        r = np.random.RandomState(sd); v = np.zeros(w)
        for k in ks: d = x * k0 * k + r.rand(); t = np.abs((d - np.floor(d)) * 2 - 1); v += (t * t * (3 - 2 * t) - .5) / k ** .9
        return v * bien
    def nui(tam, dang):  # đường sống núi theo các mốc (lệch tâm theo vòng, cao 0..1)
        d = (x - tam + .5) % 1 - .5; return np.interp(d, [m[0] for m in dang], [m[1] for m in dang], left=0, right=0)
    DANG = [(-.185, 0), (-.150, .16), (-.118, .30), (-.092, .60), (-.070, .82), (-.052, 1), (-.028, .95), (-.004, .90), (.020, .74), (.045, .66), (.072, .42), (.105, .30), (.140, .14), (.185, 0)]
    hat = np.repeat(cv2.GaussianBlur(q.rand(1, w).astype(np.float32), (0, 0), 1.7 * Z, borderType=cv2.BORDER_REFLECT), 1, 0)[0]; hat = (hat - hat.mean()) / hat.std(); lo = cv2.GaussianBlur(q.rand(1, w).astype(np.float32), (0, 0), 9 * Z, borderType=cv2.BORDER_REFLECT)[0]; hat = hat * .55 + (lo - lo.mean()) / lo.std() * .6
    a = mm(82, 123, 160) + (mm(108, 148, 181) - mm(82, 123, 160)) * np.clip(y / y_chan, 0, 1)[..., None]; a = np.broadcast_to(a, (h, w, 3)).copy()
    def lop(a, song, dam, nhat, tan, soc, net):
        m = np.clip((y - song) * h / (1.3 * Z) + .5, 0, 1); g = np.clip((y - song) / tan, 0, 1) ** .62; g = np.clip(g + soc * hat * (1 - g) * .17, 0, 1)[..., None]; c = dam * (1 - g) + nhat * g
        vien_ = np.clip(1.5 - np.abs(y - song) * h / (net * Z), 0, 1)[..., None] * .55; a = a * (1 - m[..., None]) + c * m[..., None]; return a * (1 - vien_) + mm(44, 78, 114) * vien_
    cao = y_gan - y_xa; mo = y_gan - .10 * cao - nui(.27, [(-.13, 0), (-.05, .7), (0, 1), (.06, .62), (.13, 0)]) * cao * .42 - nui(.75, [(-.12, 0), (-.04, .8), (.02, 1), (.12, 0)]) * cao * .46 + gon(1, (9, 17, 35, 71), cao * .26, 5)
    a = lop(a, mo, mm(96, 135, 168), mm(126, 162, 190), cao * .8, .5, .7)
    xa = np.minimum(y_gan + .06, y_gan + .05 - np.maximum(nui(.5, DANG), nui(0, DANG)) * (cao + .05) + gon(1, (11, 19, 37, 67, 131), cao * .30, 8) * np.clip(np.maximum(nui(.5, DANG), nui(0, DANG)) * 3, 0, 1)); a = lop(a, xa, mm(70, 108, 145), mm(146, 179, 203), cao * .72, 1, 1.1)
    gan = y_gan + gon(1, (5, 11, 21, 43, 89, 167), cao * .30, 11) - nui(.53, [(-.16, 0), (-.03, 1), (.07, .8), (.18, 0)]) * cao * .10; a = lop(a, gan, mm(42, 76, 113), mm(66, 104, 141), (1 - y_gan) * .9, .6, .9)
    a *= (1 + .014 * np.cos(x * np.pi * 2 * round(W / 9)))[None, :, None]  # gân dệt rất nhẹ
    for y0, d, t in ((1 - lai * .5, lai * .5, .62), (lai * .28, lai * .28, .34)): v = np.clip((d - np.abs(y - y0)) * h / Z + .5, 0, 1)[..., None] * t; a = a * (1 - v) + mm(34, 62, 95) * v
    return cv2.resize(np.clip(a, 0, 255).astype(np.float32), (W, C), interpolation=cv2.INTER_AREA)


def o(ma, p):
    im = Image.open(p).convert('RGBA'); im = im.crop(im.getbbox()); im.thumbnail((330, 270), Image.LANCZOS); im.save(O / f'{ma}.webp', quality=90, method=6)


if __name__ == '__main__':
    q = Image.open(N / 'mon-nui-bang-tay.webp').convert('RGBA'); q = q.crop(q.getbbox()); q.resize((round(q.width * 282 / q.height), 282), Image.LANCZOS).save(DEO / 'bang-suong-nui.png'); vo(); kinh()
    for ten, v in (('vai-nui', canh(2048, 224, .10, .70, .80, .085)), ('khan-nui', canh(2048, 640, .40, .795, .85, .028))): Image.fromarray(np.clip(v + .5, 0, 255).astype(np.uint8)).save(GOC / f'site/items/mu/{ten}.webp', quality=92, method=6)
    for ma, t in {'mu-suong-nui': 'bang-dau', 'giay-suong-nui': 'giay', 'bang-suong-nui': 'bang-tay', 'vo-suong-nui': 'vo', 'kinh-suong-nui': 'kinh'}.items(): o(ma, N / f'mon-nui-{t}.webp')
    print('xong')
