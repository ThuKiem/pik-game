"""Đo vợt trong tranh Serene, Ren, Marcus, Luiza cho site/portrait-paddle.mjs: phép đổi tọa độ (fit), mép ngoài (rims) và mép mặt vợt (faces), 96 hướng.
Dùng: python3 mau/nhan-vat-an/vot.py [mã ...] [--xem ảnh.png] (chạy tại gốc kho, sau bon.py). In ra dòng để dán."""
import json, re, sys
from pathlib import Path
import cv2, numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates
from scipy.optimize import least_squares
R = Path(__file__).resolve().parents[2]; M = (R / 'site/portrait-paddle.mjs').read_text(encoding='utf-8'); lay = lambda n: np.float64(json.loads(re.search(r'const %s=(\[.*?\])' % n, M).group(1))); RIM, FACE = lay('rim'), lay('face')
# khung chứa mặt vợt trên lưới 1200, và hai điểm cắt cổ vợt (bỏ phần cán phía ngoài đường này)
KH = {'serene': ((0, 640, 185, 845), (136, 652), (172, 672)), 'ren': ((0, 655, 165, 850), (130, 670), (150, 690)), 'marcus': ((0, 660, 165, 855), (122, 682), (152, 702)), 'luiza': ((0, 650, 170, 850), (120, 668), (152, 694))}
KHUNG = {'serene': lambda r, g, b: np.minimum(np.minimum(r, g), b) > 135, 'ren': lambda r, g, b: (r > 150) & (r - b > 60), 'marcus': lambda r, g, b: (r > 150) & (r - b > 70), 'luiza': lambda r, g, b: (r > 150) & (r - g > 60)}
at = lambda ls, t: np.interp((t / (2 * np.pi) % 1) * len(ls), np.arange(len(ls) + 1), np.r_[ls, ls[0]])
def do(k):
    A = np.asarray(Image.open(R / f'site/an/full/{k}.webp').convert('RGBA')).astype(np.float64); C, al = A[..., :3], A[..., 3] > 110; (x0, y0, x1, y1), p, q = KH[k]; v = np.zeros(al.shape, np.uint8); v[int(y0 * 1.5):int(y1 * 1.5), int(x0 * 1.5):int(x1 * 1.5)] = 1; v &= al.astype(np.uint8)
    p, q = np.float64(p) * 1.5, np.float64(q) * 1.5; ng = np.float64([-(q - p)[1], (q - p)[0]]); ng /= np.hypot(*ng); Y, X = np.mgrid[0:al.shape[0], 0:al.shape[1]]; xa = (X - p[0]) * ng[0] + (Y - p[1]) * ng[1]; v[xa < 0] = 0
    n, l, st, _ = cv2.connectedComponentsWithStats(v); v = l == 1 + st[1:, 4].argmax(); ct = max(cv2.findContours(v.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], key=len)[:, 0].astype(float) + .5; ct = ct[((ct - p) @ ng) > 9]
    def lech(x): u, w = x[0] * ct[:, 0] - x[1] * ct[:, 1] + x[2], x[1] * ct[:, 0] + x[0] * ct[:, 1] + x[3]; return np.hypot(u, w) - at(RIM, np.arctan2(w, u))
    c = ct.mean(0); r0 = np.hypot(*(ct - c).T).mean(); best = min((least_squares(lech, [s * np.cos(t), s * np.sin(t), -s * (np.cos(t) * c[0] - np.sin(t) * c[1]), -s * (np.sin(t) * c[0] + np.cos(t) * c[1])], loss='soft_l1', f_scale=5) for t in np.radians(range(-40, 41, 10)) for s in (185 / r0, 200 / r0)), key=lambda o: o.cost); a, b, e, g = best.x; f = [a, -b, e, b, a, g]
    N = np.linalg.inv([[a, -b], [b, a]]); T = np.arange(96) * 2 * np.pi / 96; ngoai, trong = [], []; r_, g_, b_ = [C[..., i] for i in range(3)]
    for t in T:
        Rr = np.arange(250, 90, -.5); z = N @ np.array([np.cos(t) * Rr - e, np.sin(t) * Rr - g]) - .5; o = map_coordinates(v.astype(float), z[::-1], order=1) > .5; i = o.argmax() if o.any() else 0; ngoai.append(Rr[i] if o.any() else np.nan)
        m = [map_coordinates(h, z[::-1], order=1) for h in (r_, g_, b_)]; kh = KHUNG[k](*m) & (np.arange(len(Rr)) >= i) & (np.arange(len(Rr)) < i + 100); j = np.where(kh)[0]
        if len(j): h = j[0]; ke = j[(np.r_[True, np.cumsum(np.diff(j) > 5) == 0])]; trong.append(Rr[ke[-1]] - 5)
        else: trong.append(np.nan)
    ngoai, trong = np.array(ngoai), np.array(trong); can = np.arctan2(*(np.array([[b, a], [a, -b]]) @ ((p + q) / 2)) + [g, e]) if False else np.arctan2(b * (p + q)[0] / 2 + a * (p + q)[1] / 2 + g, a * (p + q)[0] / 2 - b * (p + q)[1] / 2 + e)
    lg = np.abs((T - can + np.pi) % (2 * np.pi) - np.pi); rim96, face96 = at(RIM, T), at(FACE, T); d = ngoai - rim96; xau = np.isnan(trong) | (ngoai - trong > 40) | (ngoai - trong < 8) | (lg < .30); day = ngoai - trong
    def bu(v_, x_): ok = ~x_; i = np.arange(96); return np.interp(i, np.r_[np.flatnonzero(ok) - 96, np.flatnonzero(ok), np.flatnonzero(ok) + 96], np.tile(v_[ok], 3))
    day = bu(day, xau); day = np.median([np.roll(day, j) for j in range(-3, 4)], 0); no = lg < .24; ngoai = np.where(no, np.maximum(rim96, bu(ngoai, no)), ngoai); ngoai = np.mean([np.roll(ngoai, j) for j in (-1, 0, 0, 1)], 0); trong = np.mean([np.roll(ngoai - day, j) for j in (-2, -1, 0, 1, 2)], 0); trong = np.where(no, np.minimum(ngoai - 2, np.maximum(trong, face96)), trong)
    YX = np.mgrid[int(y0 * 1.5):int(y1 * 1.5), int(x0 * 1.5):int(x1 * 1.5)]; yy, xx = YX + .5; u, w = a * xx - b * yy + e, b * xx + a * yy + g; Rr, t = np.hypot(u, w), np.arctan2(w, u); s = np.s_[int(y0 * 1.5):int(y1 * 1.5), int(x0 * 1.5):int(x1 * 1.5)]; vv = (Rr > at(trong, t) + 5) & (Rr < at(ngoai, t) - 4) & v[s]; lv = C[s].mean(-1)[vv]
    print(k, 'lệch p50 p95', np.percentile(np.abs(lech(best.x)), [50, 95]).round(1), 'góc', round(np.degrees(np.arctan2(b, a)), 1), 'viền dày', day.min().round(1), day.max().round(1)); fit = [round(float(x), 4) for x in f] + [int(np.percentile(lv, 8)), int(np.percentile(lv, 70))]
    return fit, [int(round(x)) for x in ngoai], [int(round(x)) for x in trong], (A, N, e, g)
if __name__ == '__main__':
    xem = sys.argv[sys.argv.index('--xem') + 1] if '--xem' in sys.argv else None; J = lambda x: json.dumps(x, separators=(',', ':')); ra = []; ims = []
    for k in [x for x in sys.argv[1:] if x in KH] or KH:
        fit, ng, tr, (A, N, e, g) = do(k); ra.append((k, fit, ng, tr)); z = A[..., :3].astype(np.uint8).copy(); z[A[..., 3] < 100] = 200
        for ls, m in ((ng, (0, 255, 255)), (tr, (255, 255, 0))): T = np.arange(96) * 2 * np.pi / 96; P = (N @ np.array([np.cos(T) * ls - e, np.sin(T) * ls - g])).T; cv2.polylines(z, [np.int32(P * 8)], True, m, 1, cv2.LINE_AA, 3)
        ims.append(cv2.resize(z[930:1290, :300], None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC))
    for ten, i in (('faces', 3), ('rims', 2), ('fit', 1)): print(ten + ':', ',\n '.join(f'{r[0]}:{J(r[i])}' for r in ra))
    if xem: Image.fromarray(np.concatenate(ims, 1)).save(xem)
