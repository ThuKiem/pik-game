"""Vợt Basic của từng nhân vật, lấy thẳng từ cây vợt trong tranh sảnh.
Ra: site/items/mat/vot-basic-<mã>.webp (mặt vợt cho trận 3D, hệ chung của portrait-paddle.mjs). Hình ô do Gemini vẽ: cat_gemini.py.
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


if __name__ == '__main__':
    for k in sys.argv[1:] or TAT_CA:
        dung(k); print(k, 'xong')
