"""Vợt Basic của từng nhân vật, lấy thẳng từ cây vợt trong tranh sảnh.
Ra: site/items/mat/vot-basic-<mã>.webp (mặt vợt cho trận 3D, hệ chung của portrait-paddle.mjs), site/items/o/vot-basic-<mã>.webp (hình ô), và bảng màu viền, cán in ra màn hình cho site/vot-goc-3d.mjs.
Dùng: python3 scripts/bo-goc/vot.py [mã...]"""
import json, re, sys
from pathlib import Path
import cv2, numpy as np
from PIL import Image
GOC = Path(__file__).resolve().parents[2]; SITE = GOC / 'site'; TAT_CA = 'su moon lan lyn minh kens ian truu camille serene ren luiza marcus mrpick'.split()
js = (SITE / 'portrait-paddle.mjs').read_text(encoding='utf-8'); so = lambda t: [float(x) for x in t.split(',')]
bang = lambda ten: {k: so(v) for k, v in re.findall(r'(\w+):\[([\d.,\s-]+)\]', js[js.index(ten):js.index('};', js.index(ten))])}
FIT, TRONG, NGOAI = bang('const fit={'), bang('const faces={'), bang('const rims={'); mot = lambda ten: so(re.search(ten + r'=\[([\d.,\s-]+)\]', js)[1])
FACE, RIM = mot('const face'), mot('const rim'); S = 1024; TI = S / 512 * 1.08   # điểm ảnh trên một đơn vị của hệ chung


def tranh(k): p = SITE / f'full/{k}.webp'; return np.asarray(Image.open(p if p.exists() else SITE / f'an/full/{k}.webp').convert('RGBA'))
def theo_goc(ds, g): n = len(ds); t = (g / (2 * np.pi)) % 1 * n; i = np.floor(t).astype(int) % n; d = np.array(ds); return d[i] + (d[(i + 1) % n] - d[i]) * (t - np.floor(t))


def dung(k):
    A = tranh(k); a, b, e, d, f, g = FIT[k][:6]; M = np.float64([[a, b, e], [d, f, g]]); D = np.float64([[TI, 0, S / 2], [0, TI, S / 2]]); D3 = np.vstack([D, [0, 0, 1]]); M3 = D3 @ np.vstack([M, [0, 0, 1]])
    X = np.dstack([A[..., :3].astype(np.float32) * (A[..., 3:] / 255.), A[..., 3].astype(np.float32)]); o = cv2.warpPerspective(X, M3, (S, S), flags=cv2.INTER_CUBIC); al = np.clip(o[..., 3:], 0, 255); c = np.clip(o[..., :3] / np.maximum(al / 255, .02), 0, 255)
    y, x = np.mgrid[:S, :S]; u, v = (x + .5 - S / 2) / TI, (y + .5 - S / 2) / TI; R, G = np.hypot(u, v), np.arctan2(v, u); tr = theo_goc(TRONG.get(k, FACE), G); ng = theo_goc(NGOAI.get(k, RIM), G)
    # mặt vợt: lấy phần nằm hẳn trong khung, lan màu ra ngoài để viền tối không lọt vào mặt vợt 3D
    ruot = (R < tr - 15).astype(np.uint8); _, nh = cv2.distanceTransformWithLabels(1 - ruot, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); ys, xs = np.where(ruot); bg = np.zeros((nh.max() + 1, 3), np.float32); bg[nh[ys, xs]] = c[ys, xs]; mat = np.where(ruot[..., None] > 0, c, bg[nh])
    Image.fromarray(cv2.resize(mat, (512, 512), interpolation=cv2.INTER_AREA).clip(0, 255).astype(np.uint8)).save(SITE / f'items/mat/vot-basic-{k}.webp', quality=88, method=6)
    khung = (R > tr + 5) & (R < ng - 5) & (al[..., 0] > 250) & (np.abs(G + np.radians(52)) > .35); vien = np.median(c[khung], 0)
    return c, al[..., 0], R, G, tr, ng, vien


# Màu khung và màu quấn cán, chấm từ tranh sảnh (cùng bảng VOT trong site/vot-goc-3d.mjs)
MAU = {'su': ('#2f3b57', '#efeef0'), 'moon': ('#2f3a55', '#ecebef'), 'lan': ('#4b4a52', '#b98a5e'), 'lyn': ('#2f3b57', '#f0f0f0'), 'minh': ('#9a9a98', '#35353a'), 'kens': ('#2c3a57', '#f0f0f2'), 'ian': ('#3a3d40', '#26282b'), 'truu': ('#d9d6dc', '#cfc6c4'),
       'camille': ('#a56cc0', '#d9b48f'), 'serene': ('#ece8ea', '#7d2e36'), 'ren': ('#d8553c', '#2e2a52'), 'luiza': ('#e6609a', '#1f6a52'), 'marcus': ('#e3a02f', '#3a3629'), 'mrpick': ('#4a4f55', '#2c333d')}
NGHIENG = 52  # cán vợt nằm ở hướng -52 độ trong hệ chung


def hinh_o(k, c, al, R, G, ng):
    """Cây vợt trọn vẹn: khung và mặt từ tranh, phần cán bị bàn tay che thì vẽ nối theo đúng màu quấn cán."""
    import cairocffi as cr
    W, H = 900, 1240; ti = 1.62; cx, cy = 505, 470; q = np.radians(38 + 90 + 52)  # xoay để đầu vợt ở trên, cán chếch xuống trái như các hình vợt khác
    xoay = lambda u, v: (cx + ti * (u * np.cos(q) - v * np.sin(q)), cy + ti * (u * np.sin(q) + v * np.cos(q)))
    a, b = np.cos(np.radians(-NGHIENG)), np.sin(np.radians(-NGHIENG)); s = cr.ImageSurface(cr.FORMAT_ARGB32, W, H); g = cr.Context(s); rgb = lambda h, f=1.: tuple(min(1, int(h[i:i + 2], 16) / 255 * f) for i in (1, 3, 5)); can = MAU[k][1]; net = (.13, .12, .17)
    diem = lambda t, w: xoay(a * t - b * w, b * t + a * w)
    def duong(ds):
        g.move_to(*diem(*ds[0])); [g.line_to(*diem(*d)) for d in ds[1:]]; g.close_path()
    g.set_line_join(cr.LINE_JOIN_ROUND); g.set_line_cap(cr.LINE_CAP_ROUND)
    than = [(212, -31), (240, -26), (392, -25), (398, -31), (428, -31), (434, -26), (434, 26), (428, 31), (398, 31), (392, 25), (240, 26), (212, 31)]
    duong(than); g.set_source_rgb(*rgb(can)); g.fill_preserve(); g.save(); g.clip()
    x0, y0 = diem(300, -30); x1, y1 = diem(300, 30); l = cr.LinearGradient(x0, y0, x1, y1); [l.add_color_stop_rgba(p, 0, 0, .05, o) for p, o in ((0, .02), (.45, 0), (.72, .20), (1, .34))]; g.set_source(l); g.paint(); g.restore()
    g.set_source_rgba(*net, .62); g.set_line_width(4.2)
    for t in range(262, 392, 23): g.move_to(*diem(t, -25)); g.line_to(*diem(t + 15, 25)); g.stroke()
    g.move_to(*diem(398, -31)); g.line_to(*diem(398, 31)); g.stroke(); duong(than); g.set_source_rgb(*net); g.set_line_width(8.5); g.stroke()
    n = np.frombuffer(s.get_data(), np.uint8).reshape(H, W, 4)[..., [2, 1, 0, 3]].astype(np.float32).copy(); o3 = n[..., 3:] / 255
    # đầu vợt từ tranh, cắt theo mép ngoài của khung; hết cổ vợt thì nhường cho cán vẽ
    lech = np.abs((G + np.radians(NGHIENG) + np.pi) % (2 * np.pi) - np.pi); ngoai = np.where(lech < (.2 if k == 'camille' else .125), 242 if k == 'camille' else 232, ng); m = np.clip((ngoai - R) * TI / 1.5 + .5, 0, 1) * al / 255
    A = np.dstack([c * m[..., None], m]).astype(np.float32); k0 = ti / TI; MT = np.float64([[k0 * np.cos(q), -k0 * np.sin(q), cx - k0 * (np.cos(q) - np.sin(q)) * S / 2], [k0 * np.sin(q), k0 * np.cos(q), cy - k0 * (np.sin(q) + np.cos(q)) * S / 2]])
    v = cv2.warpAffine(A, MT, (W, H), flags=cv2.INTER_AREA if k0 < 1 else cv2.INTER_LINEAR); va = v[..., 3:]; ra = v[..., :3] + n[..., :3] * (1 - va); ra_a = va + o3 * (1 - va)
    ra = ra / np.maximum(ra_a, .003); ys, xs = np.where(ra_a[..., 0] > .02); im = Image.fromarray(np.dstack([ra, ra_a * 255]).clip(0, 255).astype(np.uint8)[ys.min():ys.max() + 1, xs.min():xs.max() + 1]); im.thumbnail((330, 270), Image.LANCZOS); im.save(SITE / f'items/o/vot-basic-{k}.webp', quality=90, method=6)


if __name__ == '__main__':
    for k in sys.argv[1:] or TAT_CA:
        c, al, R, G, tr, ng, vien = dung(k); hinh_o(k, c, al, R, G, ng); print(k, 'xong')
