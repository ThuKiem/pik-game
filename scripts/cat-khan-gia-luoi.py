# Cắt khán giả từ các tấm Gemini vẽ dạng lưới (mỗi người một ghế riêng, cách nhau bằng nền xanh #00FF00), ghép vào một atlas.
# Mỗi người là một khối liền tách khỏi người khác bằng khoảng xanh, nên cắt nguyên người, đủ tay chân và ghế.
# python3 -I scripts/cat-khan-gia-luoi.py atlas.webp xem-thu.png tam1.png tam2.png ...  -> in danh sách ô (JSON)
# Ô: [x, y, rộng, cao trong atlas, rộng m, cao m, neo (giữa hông theo bề ngang), mặt ghế (tỉ lệ chiều cao tính từ đáy)]; cỡ mét tính theo PX_M điểm ảnh gốc mỗi mét (người ngồi cao ~1,25 m).
import sys, json, numpy as np
from PIL import Image, ImageDraw
out, prev, sheets = sys.argv[1], sys.argv[2], sys.argv[3:]
H_TARGET = 300  # chiều cao mỗi người trong atlas (điểm ảnh)
AW = 2048
cards = []; pv = []

def runs(v, minlen):
    r = []; s = None
    for i, x in enumerate(v):
        if x and s is None: s = i
        if not x and s is not None:
            if i - s >= minlen: r.append((s, i))
            s = None
    if s is not None and len(v) - s >= minlen: r.append((s, len(v)))
    return r

for fn in sheets:
    im = np.asarray(Image.open(fn).convert('RGB')).astype(np.float32)
    H, W, _ = im.shape
    r, g, b = im[..., 0], im[..., 1], im[..., 2]
    d = g - np.maximum(r, b)
    a = np.clip((140 - d) / 50, 0, 1); a[g < 120] = 1
    # logo lấp lánh góc phải dưới: bỏ mọi khối nhỏ sát mép phải dưới
    a[int(H * .88):, int(W * .935):] = 0
    edge = (a > 0) & (a < 1)
    g2 = np.where(edge, np.minimum(g, np.maximum(r, b)), g)
    rgb = np.stack([r, g2, b], -1)
    m = a > .3
    for (y0, y1) in runs(m.sum(1) > 2, int(H * .08)):
        band = m[y0:y1]
        for (x0, x1) in runs(band.sum(0) > 1, int(W * .03)):
            sub = m[y0:y1, x0:x1]; ys = np.nonzero(sub.sum(1) > 0)[0]
            t, bt = y0 + ys[0], y0 + ys[-1] + 1
            al = a[t:bt, x0:x1]
            rgba = np.dstack([rgb[t:bt, x0:x1], al * 255]).clip(0, 255).astype(np.uint8)
            hh = bt - t; band2 = al[int(hh * .55):int(hh * .85)]; cols = band2.sum(0)
            anc = float((cols * np.arange(cols.size)).sum() / max(cols.sum(), 1e-6) / cols.size)  # giữa hông, đùi (không tính cờ, tay giơ)
            # hàng mặt ghế: đáy đùi, tức hàng thấp nhất (trong 45%..90% chiều cao) còn rộng ít nhất 80% chỗ rộng nhất của đùi
            wid = (al > .5).sum(1); lo, hi = int(hh * .45), int(hh * .9); wm = wid[lo:hi].max()
            seat = max(i for i in range(lo, hi) if wid[i] >= .8 * wm)
            cards.append((Image.fromarray(rgba, 'RGBA'), round(anc, 3), round((hh - seat) / hh, 3)))
    p = Image.fromarray((rgb * a[..., None] + 255 * (1 - a[..., None])).clip(0, 255).astype(np.uint8))
    pv.append(p.resize((W // 3, H // 3)))
# chiều cao người thật: ngồi trên ghế, đỉnh đầu ~1,25 m (người lớn); trẻ em thấp hơn, giữ tỉ lệ theo tấm
hs = [c.height for c, _, _ in cards]; ref = float(np.median(hs))
atlas = Image.new('RGBA', (AW, 4096)); x = y = 0; sh = 0; meta = []
for c, anc, st in cards:
    sc = H_TARGET / ref; w, h = round(c.width * sc), round(c.height * sc)
    if x + w > AW: x = 0; y += sh + 2; sh = 0
    atlas.paste(c.resize((w, h), Image.LANCZOS), (x, y))
    meta.append([x, y, w, h, round(c.width / ref * 1.25, 3), round(c.height / ref * 1.25, 3), anc, st])
    x += w + 2; sh = max(sh, h)
atlas = atlas.crop((0, 0, AW, y + sh))
atlas.save(out, 'WEBP', quality=88, method=6)
P = Image.new('RGB', (max(q.width for q in pv), sum(q.height for q in pv)), 'white'); yy = 0
for q in pv: P.paste(q, (0, yy)); yy += q.height
P.save(prev)
print(json.dumps({'h': atlas.height, 'cells': meta}))
