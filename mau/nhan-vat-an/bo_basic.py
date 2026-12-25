"""Hình món Bộ Basic của Camille (mau/bo-basic/camille.png): cắt thẳng chiếc đầm và chiếc nơ từ tranh gốc nét cao, vá chỗ bàn tay che hai bên váy.
Dùng: python3 mau/nhan-vat-an/bo_basic.py, rồi python3 scripts/tu-do/dung-hinh-o.py"""
import sys
from pathlib import Path
import cv2, numpy as np
from PIL import Image
sys.path.insert(0, str(Path(__file__).resolve().parent))
import camille
GOC = Path(__file__).resolve().parents[2]; e = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))
a, al, K = camille.goc(); v, _, _ = camille.vung(a, al, K); H, W = v.shape; a = a.astype(np.float32); v = v.astype(np.uint8)
y0, y1 = np.flatnonzero(v.any(1))[[0, -1]]; cao = y1 - y0; Y, X = np.mgrid[:H, :W]; s = a.max(-1) - a.min(-1)
# nơ và vòng cổ: màu ngà cùng nét viền quanh nó, trong vùng cổ áo
nga = (al > .5) & (a.min(-1) > 150) & (s < 60) & (a[..., 0] - a[..., 1] < 26) & (Y > y0 + cao * .02) & (Y < y0 + cao * .29); n, l, st, _ = cv2.connectedComponentsWithStats(nga.astype(np.uint8)); nga = np.isin(l, [i for i in range(1, n) if st[i, 4] > 260])
quanh = cv2.dilate(nga.astype(np.uint8), e(17)) > 0; no = nga | quanh & (al > .5) & (a.max(-1) < 120); no = cv2.morphologyEx(no.astype(np.uint8), cv2.MORPH_CLOSE, e(9)); m = v | no
# hai bên váy bị bàn tay và cán vợt che: nối thẳng mép váy từ chỗ còn nguyên phía trên xuống phía dưới, lấy màu vải của đúng hàng đó
ra = a.copy()
for ben in (0, 1):
    mep = np.array([np.flatnonzero(m[y])[[0, -1]][ben] for y in range(y0, y1 + 1)]).astype(float); t, d = int(cao * .56), int(cao * .93); hs = np.arange(t, d)
    ngoai = np.minimum if ben == 0 else np.maximum; duong = np.interp(hs, [t, d], [mep[t], mep[d]])
    # đường bao: mép lồi ngoài cùng giữa hai đầu
    q = np.stack([hs, mep[t:d]], 1).astype(np.float32); hop = cv2.convexHull(q)[:, 0]; o = np.array(sorted(map(tuple, hop))); cong = np.interp(hs, *(lambda z: (z[:, 0], z[:, 1]))(np.array([p for p in o if (p[1] <= np.interp(p[0], [t, d], [mep[t], mep[d]]) + .5) == (ben == 0) or p[0] in (t, d - 1)])))
    for y, x in zip(hs, ngoai(cong, mep[t:d])):
        r = y0 + y; g = int(round(mep[y])); x = int(round(x)); L = 14
        if abs(g - x) < 3: continue
        trong = g + (L if ben == 0 else -L); lo, hi = (x, trong) if ben == 0 else (trong, x); ra[r, lo:hi + 1] = np.median(a[r, min(trong, trong + (24 if ben == 0 else -24)):max(trong, trong + (24 if ben == 0 else -24))], 0); m[r, lo:hi + 1] = 1
    vien = [(int(round(x)), int(y0 + y)) for y, x in zip(hs, ngoai(cong, mep[t:d]))]; sua = [i for i, (y, x) in enumerate(zip(hs, ngoai(cong, mep[t:d]))) if abs(mep[y] - x) >= 3]
    if sua:
        i0, i1 = max(0, sua[0] - 24), min(len(vien) - 1, sua[-1] + 24); lop = np.ascontiguousarray(ra)
        for x, r in vien[i0:i1]:   # nét cũ dở dang ở mép: thay bằng màu vải ngay bên trong
            u = slice(x, x + 16) if ben == 0 else slice(x - 15, x + 1); w = slice(x + 16, x + 30) if ben == 0 else slice(x - 30, x - 16); lop[r, u] = np.median(lop[r, w], 0); m[r, u] = 1; m[r, slice(0, x) if ben == 0 else slice(x + 1, W)] = 0
        cv2.polylines(lop, [np.array(vien[i0:i1], np.int32)], False, (43, 18, 54), 8, cv2.LINE_AA); ra = lop
dem = np.pad(m, 1); cv2.floodFill(dem, np.zeros((H + 4, W + 4), np.uint8), (0, 0), 2); lo = (dem[1:-1, 1:-1] == 0).astype(np.uint8)   # lỗ thủng nằm gọn trong váy
n, l, st, _ = cv2.connectedComponentsWithStats(lo); lo = np.isin(l, [i for i in range(1, n) if st[i, 1] > y0 + cao * .5]).astype(np.uint8); ra = cv2.inpaint(np.clip(ra, 0, 255).astype(np.uint8), cv2.dilate(lo, e(9)), 9, cv2.INPAINT_TELEA); m |= lo
sang = cv2.dilate(((ra.min(-1) > 112) & (ra[..., 1] > 112) & (Y > y0 + cao * .4) & (m > 0)).astype(np.uint8), e(15)); ra = cv2.inpaint(ra, sang, 9, cv2.INPAINT_TELEA)   # vệt găng tay còn sót
m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, e(5)); n, l, st, _ = cv2.connectedComponentsWithStats(m); m = (np.isin(l, [i for i in range(1, n) if st[i, 4] > 900])).astype(np.uint8); mo = cv2.GaussianBlur(cv2.dilate(m, e(3)).astype(np.float32), (0, 0), 1.2)
o = np.dstack([np.clip(ra, 0, 255), np.clip((mo - .35) / .4, 0, 1) * 255]).astype(np.uint8); ys, xs = np.nonzero(o[..., 3] > 8); o = Image.fromarray(o[ys.min():ys.max() + 1, xs.min():xs.max() + 1]); o.thumbnail((640, 700), Image.LANCZOS); o.save(GOC / 'mau/bo-basic/camille.png'); print(o.size)
