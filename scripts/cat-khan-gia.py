# Cắt hai dải khán giả nền xanh thành từng người, ghép vào một tấm atlas; in danh sách ô (JSON)
# python3 -I scripts/cat-khan-gia.py atlas.webp xem-thu.png dai1.png dai2.png ...  (ảnh dải: nền xanh #00FF00, 12 người mỗi dải)
import sys, json, numpy as np
from PIL import Image
out, prev, strips = sys.argv[1], sys.argv[2], sys.argv[3:]
F = .38; AW, AH = 2048, 1024
slices = []; pv = []
for si, fn in enumerate(strips):
    im = np.asarray(Image.open(fn).convert('RGB')).astype(np.float32)
    H, W, _ = im.shape
    r, g, b = im[..., 0], im[..., 1], im[..., 2]
    d = g - np.maximum(r, b)
    a = np.clip((140 - d) / 50, 0, 1)
    a[g < 120] = 1  # tối thì không phải nền
    # logo lấp lánh góc phải dưới: quầng xanh nhạt thành trong suốt, phần xám vá bằng màu xung quanh
    Y0, X0 = 850, 3920
    sub = im[Y0:, X0:]; sr, sg, sb = sub[..., 0], sub[..., 1], sub[..., 2]
    a[Y0:, X0:][sg > 225] = 0
    S = (sr > 120) & (sr < 200) & (sg - sr < 35) & (sg - sr > 0) & (np.abs(sr - sb) < 25)
    S |= (sr > 95) & (sr < 140) & (sg > 120) & (sg - sr > 15) & (sg - sr < 50)
    A = a[Y0:, X0:]
    for _ in range(60):
        if not S.any(): break
        nb = np.zeros(S.shape, int); acc = np.zeros(sub.shape); accA = np.zeros(S.shape)
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                if dy == dx == 0: continue
                ok = np.roll(np.roll(~S, dy, 0), dx, 1)
                nb += ok; acc += np.roll(np.roll(sub, dy, 0), dx, 1) * ok[..., None]; accA += np.roll(np.roll(A, dy, 0), dx, 1) * ok
        f = S & (nb > 0)
        sub[f] = acc[f] / nb[f][:, None]; A[f] = accA[f] / nb[f]; S &= ~f
    a[Y0:, X0:] = A; im[Y0:, X0:] = sub
    r, g, b = im[..., 0], im[..., 1], im[..., 2]
    # bỏ ánh xanh ở viền
    edge = (a < 1) & (a > 0)
    g2 = np.where(edge, np.minimum(g, np.maximum(r, b)), g)
    rgb = np.stack([r, g2, b], -1)
    # tìm khe giữa người: cột ít điểm người nhất ở vùng đầu, thân
    prof = a[150:520].sum(0)
    k = np.ones(61) / 61; ps = np.convolve(prof, k, 'same')
    cols = np.nonzero(a.sum(0) > 3)[0]; L0, R0 = cols[0], cols[-1]
    cand = []; used = np.zeros(W, bool)
    order = np.argsort(ps)
    for c in order:
        if c < L0 + 220 or c > R0 - 220 or used[c]: continue
        cand.append(c); used[max(0, c - 200):c + 200] = True
        if len(cand) == 11: break
    cand.sort()
    # đường cắt uốn theo hàng (quy hoạch động), né người
    seams = [np.full(H, L0 - 1)]
    for c in cand:
        lo, hi = c - 170, c + 170; n = hi - lo
        cost = a[:, lo:hi] + .002 * np.abs(np.arange(lo, hi) - c)[None, :]
        acc = cost.copy(); back = np.zeros((H, n), int)
        for y in range(1, H):
            p = acc[y - 1]; cand3 = np.stack([np.r_[np.inf, p[:-1]], p, np.r_[p[1:], np.inf]])
            j = cand3.argmin(0); back[y] = j - 1; acc[y] += cand3.min(0)
        x = int(acc[-1].argmin()); path = np.zeros(H, int)
        for y in range(H - 1, -1, -1): path[y] = x + lo; x += back[y, x] if y else 0
        seams.append(path)
    seams.append(np.full(H, R0 + 1))
    X = np.arange(W)[None, :]
    for k in range(12):
        m = (X > seams[k][:, None]) & (X <= seams[k + 1][:, None])
        al = a * m
        ys, xs = np.nonzero(al > .05)
        t, bt, l, rr = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        ax = (seams[k][800] + seams[k + 1][800]) / 2
        rgba = np.dstack([rgb, al * 255]).clip(0, 255).astype(np.uint8)[t:bt, l:rr]
        slices.append(dict(img=Image.fromarray(rgba, 'RGBA'), w=int(rr - l), h=int(bt - t), ax=float(ax - l), strip=si, top=int(t)))
    p = Image.fromarray(np.dstack([rgb * a[..., None] + 255 * (1 - a[..., None])]).clip(0, 255).astype(np.uint8))
    from PIL import ImageDraw
    dr = ImageDraw.Draw(p)
    for s in seams[1:-1]:
        dr.line([(int(s[y]), y) for y in range(0, H, 4)], fill=(255, 0, 0), width=5)
    pv.append(p.resize((W // 4, H // 4)))
# xếp vào atlas theo kệ
atlas = Image.new('RGBA', (AW, AH)); x = y = 0; sh = 0; meta = []
for s in slices:
    w, h = round(s['w'] * F), round(s['h'] * F)
    if x + w > AW: x = 0; y += sh + 2; sh = 0
    assert y + h <= AH, 'atlas đầy'
    atlas.paste(s['img'].resize((w, h), Image.LANCZOS), (x, y))
    meta.append([x, y, w, h, round(s['w'] / 640, 3), round(s['h'] / 640, 3), round(s['ax'] / s['w'], 3)])
    x += w + 2; sh = max(sh, h)
atlas = atlas.crop((0, 0, AW, y + sh))  # cắt phần trống dưới cùng; cỡ thật ghi vào FANS.h
atlas.save(out, 'WEBP', quality=88, method=6)
P = Image.new('RGB', (pv[0].width, sum(q.height for q in pv)), 'white'); yy = 0
for q in pv: P.paste(q, (0, yy)); yy += q.height
P.save(prev)
print(json.dumps(meta))
