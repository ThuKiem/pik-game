"""Đồ theo mùa: tách từng món khỏi ảnh Gemini Pro (nền tím nhạt phẳng) rồi dựng mặt vợt và ống vớ đeo trên người.
Bước 1  python3 scripts/tu-do/dung-do-mua.py cat <ảnh> <mã> <x0> <y0> <x1> <y1> [mo|sang]   -> mau/theo-mua/<mã>.png, nền trong. mo: quầng sáng vàng và mảnh đặc; sang: vệt sáng loang.
Bước 2  python3 scripts/tu-do/dung-do-mua.py                                             -> site/items/<vợt>.webp, mau/deo/<vớ>.png từ mau/theo-mua.
Sau đó chạy dung-hinh-o.py (hình thẻ món) và dung-do-deo.py (vớ trên chân chín người).
"""
import importlib, re, sys
from pathlib import Path
import cv2, numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).parent))
O = importlib.import_module('dung-hinh-o'); GOC = O.T.GOC; MAU = GOC / 'mau/theo-mua'


def cat(anh, ma, x0, y0, x1, y1, mo=False):
    a = np.asarray(Image.open(anh).convert('RGB')).astype(np.float32)[y0:y1, x0:x1]; a = cv2.resize(a, None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC).clip(0, 255)
    vien = np.concatenate([a[:8].reshape(-1, 3), a[-8:].reshape(-1, 3), a[:, :8].reshape(-1, 3), a[:, -8:].reshape(-1, 3)]); B = np.median(vien, 0)
    if mo == 'sang':  # vệt sáng loang: độ phủ theo độ lệch với nền, màu tách khỏi nền; bóng, hoa có nét viền thì đặc
        e = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n)); d = np.abs(cv2.bilateralFilter(a, 7, 9, 3) - B).max(-1); al = np.clip((d - 5) / 20, 0, 1); al = al * al * (3 - 2 * al); al = np.maximum(al, .85 * cv2.GaussianBlur(cv2.morphologyEx(al, cv2.MORPH_CLOSE, e(17)), (0, 0), 1.2))  # vá lỗ trong vệt
        n, nh, st, _ = cv2.connectedComponentsWithStats((al > .12).astype(np.uint8)); al *= np.isin(nh, [i for i in range(1, n) if st[i, 4] > 14])
        net = (a.mean(-1) < B.mean() - 38).astype(np.uint8); ds, _ = cv2.findContours(cv2.morphologyEx(net, cv2.MORPH_CLOSE, e(3)), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); dac = np.zeros_like(net)
        cv2.drawContours(dac, [q for q in ds if cv2.contourArea(q) > 60], -1, 1, -1); yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]]; qua = vong(a, B)
        if qua: dac |= (np.hypot(xx - qua[0], yy - qua[1]) < qua[2]).astype(np.uint8)
        al = np.maximum(al, cv2.GaussianBlur(dac.astype(np.float32), (0, 0), .8)); c = np.clip(B + (a - B) / np.maximum(al, .25)[..., None], 0, 255)
    elif mo:  # hai lớp: giấy màu, bóng (đặc, có nét viền) nằm trên quầng sáng vàng mờ
        d = np.abs(a - B).max(-1); e = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n)); vang = np.clip((B[2] - a[..., 2]) / 95, 0, 1) * (a[..., 0] > B[0] - 6) * (a[..., 1] > B[1] - 14)
        dac = ((d > 34) & (vang < .92) & ((a[..., 0] < B[0] - 8) | (a[..., 1] < B[1] - 22))).astype(np.uint8); dac = cv2.morphologyEx(dac, cv2.MORPH_CLOSE, e(7))
        ds, _ = cv2.findContours(dac, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); dac[:] = 0; cv2.drawContours(dac, [q for q in ds if cv2.contourArea(q) > 230], -1, 1, -1)
        qua = vong(a, B); yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]]
        if qua: dac |= (np.hypot(xx - qua[0], yy - qua[1]) < qua[2]).astype(np.uint8)
        lop, ad = O.mep_sach(a, dac > 0, 2); m = 1 - cv2.dilate(dac, e(5)).astype(np.float32); mem = lambda v, s_: cv2.GaussianBlur(v, (0, 0), s_)
        sang = mem(vang.astype(np.float32) * m, 5) / np.maximum(mem(m, 5), .08); sang = np.clip((sang - .05) * 1.25, 0, .92); n, nh, st, _ = cv2.connectedComponentsWithStats((sang > .06).astype(np.uint8)); sang *= np.isin(nh, [i for i in range(1, n) if st[i, 4] > 4000])
        al = ad + sang * (1 - ad); c = (lop * ad[..., None] + np.array([255, 238, 158], np.float32) * (sang * (1 - ad))[..., None]) / np.maximum(al, .02)[..., None]
    else:
        gan = (np.abs(a - B).max(-1) < 17).astype(np.uint8); gan = cv2.morphologyEx(gan, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)); n, nh, st, _ = cv2.connectedComponentsWithStats(gan, connectivity=4)
        h, w = gan.shape; ngoai = np.zeros_like(gan)
        for i in range(1, n):
            l, t, r, d, s = st[i, 0], st[i, 1], st[i, 0] + st[i, 2], st[i, 1] + st[i, 3], st[i, 4]
            if l == 0 or t == 0 or r == w or d == h or s > 900 and np.abs(a[nh == i].mean(0) - B).max() < 5: ngoai |= (nh == i).astype(np.uint8)
        vat = cv2.morphologyEx(1 - ngoai, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))); n, nh, st, _ = cv2.connectedComponentsWithStats(vat)
        c, al = O.mep_sach(a, np.isin(nh, [i for i in range(1, n) if st[i, 4] > st[1:, 4].max() * .02]), 2)
    ys, xs = np.where(al > .04); im = np.dstack([np.clip(c, 0, 255), al * 255])[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    MAU.mkdir(exist_ok=True); Image.fromarray(np.clip(im + .5, 0, 255).astype(np.uint8)).resize((im.shape[1] // 2 * 1, im.shape[0] // 2 * 1), Image.LANCZOS).save(MAU / f'{ma}.png'); print(ma, im.shape[1] // 2, im.shape[0] // 2, 'nền', B.round())


def vong(a, B):
    """Quả bóng vàng trong ảnh vệt bóng: tâm x, y và bán kính."""
    v = ((a[..., 0] - a[..., 2] > 70) & (a[..., 1] > 110)).astype(np.uint8); v = cv2.morphologyEx(v, cv2.MORPH_CLOSE, np.ones((25, 25), np.uint8)); v = cv2.morphologyEx(v, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (81, 81)))
    ds, _ = cv2.findContours(v, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    if not ds: return None
    (x, y), r = cv2.minEnclosingCircle(max(ds, key=cv2.contourArea)); return x, y, r + 2


# mép mặt vợt của một ô trong mon-1.webp, 48 hướng (portrait-paddle.mjs), và phép đổi ô -> khung ảnh vợt riêng
PRINT = np.array(eval(re.search(r'const print=(\[[\d,]+\])', (GOC / 'site/portrait-paddle.mjs').read_text(encoding='utf-8')).group(1)), float)
TAM = np.array([73 + 140 * 300 / 256, 6 + 90 * 300 / 256])


def mat_vot(ma, trong):
    """Đặt mặt vợt vào đúng chỗ, đúng cỡ của khung ảnh vợt riêng. trong(rgb) -> điểm thuộc mặt vợt (không tính viền)."""
    a = np.asarray(Image.open(MAU / f'{ma}.png').convert('RGBA')).astype(np.float32); duc = a[..., 3] > 200
    d = cv2.distanceTransform(duc.astype(np.uint8), cv2.DIST_L2, 5); ys, xs = np.where(d > d.max() * .985); c = np.array([xs.mean(), ys.mean()])
    vien = 15 * d.max() / 170; r = []
    for i in range(48):
        t = i / 48 * 2 * np.pi; n = 0
        while True:
            x, y = int(c[0] + n * np.cos(t)), int(c[1] + n * np.sin(t))
            if not (0 <= x < a.shape[1] and 0 <= y < a.shape[0]) or not duc[y, x] or n > d.max() * 1.32: break
            n += 1
        r.append(n - vien)
    s = np.percentile(PRINT * 300 / 256 / np.array(r), 80); M = np.float32([[s, 0, TAM[0] - s * c[0]], [0, s, TAM[1] - s * c[1]]])
    nen = np.median(a[duc][:, :3], 0); b = cv2.GaussianBlur(a, (0, 0), max(.1, .4 / s)); b[..., :3] = b[..., :3]; al = a[..., 3:] / 255; rgb = a[..., :3] * al + nen * (1 - al)
    ra = cv2.warpAffine(cv2.GaussianBlur(rgb, (0, 0), max(.1, .4 / s)), M, (459, 348), flags=cv2.INTER_LINEAR, borderValue=[float(v) for v in nen])
    Image.fromarray(np.clip(ra + .5, 0, 255).astype(np.uint8)).save(GOC / f'site/items/{ma}.webp', quality=90, method=6); print(ma, 'tâm', c.round(), 'tỉ lệ', round(float(s), 3))


def ong_vo(ma):
    """Ống vớ nhìn thẳng, kín khung 277 x 488 như các vớ khác trong mau/deo."""
    a = np.asarray(Image.open(MAU / f'{ma}-ong.png').convert('RGBA')).astype(np.float32); al = a[..., 3] / 255; h, w = al.shape; ra = np.zeros((h, w, 3), np.float32)
    for y in range(h):  # kéo từng hàng cho mép vớ chạm hai mép khung
        x = np.where(al[y] > .9)[0]
        if len(x) > 8: ra[y] = np.stack([np.interp(np.linspace(x[0] + 2, x[-1] - 2, w), np.arange(w), a[y, :, k]) for k in range(3)], -1)
        elif y: ra[y] = ra[y - 1]
    co = [y for y in range(h) if (al[y] > .9).sum() > w * .6]; ra = cv2.resize(ra[co[0] + 2:co[-1] - 2], (277, 488), interpolation=cv2.INTER_AREA)
    im = Image.fromarray(np.dstack([np.clip(ra, 0, 255), np.full((488, 277), 255.)]).astype(np.uint8)); im.save(GOC / f'mau/deo/{ma}.png')
    im.convert('RGB').resize((160, 282), Image.LANCZOS).save(GOC / f'site/items/{ma}.webp', quality=88, method=6)  # vớ trong trận (ongVo trong site/index.html)


def vai_3d(ma):
    """Tấm vải cho áo trong trận (neon-v2.mjs): rộng 544, cao 992. Trên 640 hàng là thân áo từ vai xuống gấu, dưới 352 hàng là quần hoặc váy; 512 cột đầu trải đúng từ
    đường may sườn này sang đường may sườn kia, 32 cột cuối là vải trơn cùng hàng (tay áo). Thân trước và thân sau dùng chung tấm này, game cuốn theo vòng người nên không giãn hình ở sườn."""
    M = importlib.import_module('hoa_tiet_mua'); d, q = M.VAI[ma]['ao'], M.VAI[ma]['quan']; W, C, D, T = 512, 640, 352, 32; ben = M.TOUR.get(ma, (0, -1, 0))[1]
    def tron(o):  # vải trơn theo hàng, đo ở phía không có họa tiết
        o = o.astype(np.float32); k = {1: slice(8, 150), -1: slice(W - 150, W - 8), 0: slice(8, 70)}[int(np.sign(ben))]; v = np.median(o[:, k], 1); v = cv2.GaussianBlur(v[:, None], (0, 0), sigmaX=.01, sigmaY=22); return np.repeat(v.reshape(-1, 1, 3), T, 1)
    y, x = np.mgrid[0:C, 0:W].astype(np.float32); u = ((x + .5) / W * 2 - 1) * .985; yq = d['gau'] - 9 - (1 - (y + .5) / C) * (d['gau'] - 78); l, r = M.noi_moc(d['L'], yq), M.noi_moc(d['R'], yq); ao = M.lay_vai(ma, 'ao', (l + r) / 2 + u * (r - l) / 2, yq, .9)
    y, x = np.mgrid[0:D, 0:W].astype(np.float32); u = ((x + .5) / W * 2 - 1) * .97; v = (y + .5) / D; yq = q['tren'] + v * (q['gau'] - q['tren']) - np.clip(u, -1, 1) ** 2 * (q['vong'][0] + (q['vong'][1] - q['vong'][0]) * v); l, r = M.noi_moc(q['L'], yq), M.noi_moc(q['R'], yq)
    if ma == 'bo-mua-dong': ao = 255 - (255 - ao) * np.array([1.32, 1.2, 1.02], np.float32)   # nắng sân ngả vàng: núi mờ phải đậm và xanh hơn một chút mới còn thấy
    quan = M.lay_vai(ma, 'quan', (l + r) / 2 + u * (r - l) / 2, yq, .9); o = np.concatenate([np.concatenate([ao, tron(ao)], 1), np.concatenate([quan, tron(quan)], 1)]); Image.fromarray(np.clip(o + .5, 0, 255).astype(np.uint8)).save(GOC / f'site/neon/vai-{ma}.webp', quality=88, method=6); print(ma, (GOC / f'site/neon/vai-{ma}.webp').stat().st_size // 1024, 'KB')


def dot5(nguon):
    """Vợt, quà, hình bộ của Xuân, Hè, Trung Thu, Halloween. nguon: thư mục có vot-m.jpg, qua.jpg, ong.jpg (ảnh chụp Gemini, rộng 1330)."""
    for i, ma in enumerate(('vot-canh-buom', 'vot-dua-hau', 'vot-den-ong-sao', 'vot-bi-ngo')):
        x = 52 + 306 * i; cat(nguon / 'vot-m.jpg', ma, x, 118, x + 306, 642); q = Image.open(MAU / f'{ma}.png').rotate(-13.6, Image.BICUBIC, expand=True); q.crop(q.getbbox()).save(MAU / f'{ma}.png'); mat_vot(ma, None)
    for ma, o in {'vo-hoa-cuc': (58, 215, 345, 532), 'bang-tho-ngoc': (378, 245, 646, 505), 'vo-phu-thuy': (674, 215, 962, 532), 'bong-dua-hau': (990, 232, 1274, 516)}.items(): cat(nguon / 'qua.jpg', ma, *o)
    for ma, x in (('vo-hoa-cuc', 246), ('vo-phu-thuy', 792)): cat(nguon / 'ong.jpg', f'{ma}-ong', x, 58, x + 294, 672); ong_vo(ma)
    q = Image.open(MAU / 'bang-tho-ngoc.png'); q.resize((round(q.width * 282 / q.height), 282), Image.LANCZOS).save(GOC / 'mau/deo/bang-tho-ngoc.png')
    for ma in ('bo-mua-xuan', 'bo-mua-he', 'bo-trung-thu', 'bo-halloween'):
        im = Image.open(MAU / f'{ma}.webp').convert('RGB'); im.save('/tmp/ao.png'); cat('/tmp/ao.png', ma, 236, 0, 1072, im.height); q = Image.open(MAU / f'{ma}.png'); q.thumbnail((760, 1100), Image.LANCZOS); q.save(MAU / f'{ma}.png'); vai_3d(ma)


if __name__ == '__main__':
    if sys.argv[1:2] == ['cat']: cat(sys.argv[2], sys.argv[3], *map(int, sys.argv[4:8]), mo=(sys.argv[8:] or [False])[0])
    elif sys.argv[1:2] == ['dot5']: dot5(Path(sys.argv[2]))
    else:
        for m in ('vot-keo-gay', 'vot-dem-nguoc', 'vot-suong-nui', 'vot-li-xi', 'vot-canh-buom', 'vot-dua-hau', 'vot-den-ong-sao', 'vot-bi-ngo'): mat_vot(m, None)
        for m in ('vo-tuan-loc', 'vo-hoa-cuc', 'vo-phu-thuy'): ong_vo(m)
        for m in importlib.import_module('hoa_tiet_mua').VAI: vai_3d(m)  # cả đồ mùa lẫn mười hai bộ World Tour
