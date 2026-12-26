"""Băng tay, vớ, kính Sương Núi nhìn thẳng (mau/deo) và hình trong ô (site/items/o) của năm món thêm vào Bộ Sương Núi, cùng mũ Cánh Mai.
Nguồn: mau/mu/suong-nui/mon-nui-*.webp (hình món Trung duyệt 26/12/2026). Vớ vẽ ống thẳng bằng mã, kính đổi màu từ mau/deo/kinh-vo-dich.png.
Dùng: python3 scripts/tu-do/dung-do-suong-nui.py, rồi trai-vai.py, dung-do-deo.py, dung-kinh-mat.py, dung-kinh-mu.py.
"""
from pathlib import Path
import cv2, numpy as np
from PIL import Image
GOC = Path(__file__).resolve().parents[2]; N, DEO, O = GOC / 'mau/mu/suong-nui', GOC / 'mau/deo', GOC / 'site/items/o'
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
    H, W = L.shape; sen = np.zeros((H, W), np.uint8); sen[int(H * .06):int(H * .52), :int(W * .055)] = 1; sen[int(H * .06):int(H * .52), int(W * .945):] = 1; hoa = sen * (L > 84).astype(np.uint8); hoa = cv2.dilate(hoa, np.ones((5, 5))); L = np.where(hoa > 0, 62, L); L = np.where(hoa > 0, cv2.GaussianBlur(L.astype(np.float32), (0, 0), 1.5), L)
    B = [(0, 18, 26, 38), (30, 34, 48, 66), (58, 62, 86, 110), (90, 104, 134, 160), (125, 150, 176, 196), (180, 178, 198, 212), (255, 216, 227, 234)]; ra = np.dstack([np.interp(L, [b[0] for b in B], [b[i] for b in B]) for i in (1, 2, 3)])
    Image.fromarray(np.dstack([ra, a[..., 3]]).astype(np.uint8)).save(DEO / 'kinh-suong-nui.png')


def o(ma, p):
    im = Image.open(p).convert('RGBA'); im = im.crop(im.getbbox()); im.thumbnail((330, 270), Image.LANCZOS); im.save(O / f'{ma}.webp', quality=90, method=6)


if __name__ == '__main__':
    q = Image.open(N / 'mon-nui-bang-tay.webp').convert('RGBA'); q = q.crop(q.getbbox()); q.resize((round(q.width * 282 / q.height), 282), Image.LANCZOS).save(DEO / 'bang-suong-nui.png'); vo(); kinh()
    for ma, t in {'mu-suong-nui': 'bang-dau', 'giay-suong-nui': 'giay', 'bang-suong-nui': 'bang-tay', 'vo-suong-nui': 'vo', 'kinh-suong-nui': 'kinh'}.items(): o(ma, N / f'mon-nui-{t}.webp')
    print('xong')
