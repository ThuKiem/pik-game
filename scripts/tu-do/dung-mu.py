"""Ảnh gốc đội mũ của chín nhân vật: mỗi người một kiểu mũ riêng, vải trơn; hoa văn do món mũ đang trang bị quyết định (site/portrait-mu.mjs).
Nguồn: mau/mu/tron-N.webp (Gemini Pro, mũ trắng trơn) và xanh-N.webp (cùng hình, mũ xanh đêm viền ngọc trai) để tách vùng vải, viền, chỗ đặt hình.
Ra: site/full/mu/<mã>.webp (mảnh đầu đội mũ, nền trong), <mã>-m.png (đỏ: vải, lục: viền, lam: chỗ xoá trên tranh gốc) và bảng DAT trong site/portrait-mu.mjs.
Mr.Pick ra site/an/full/mu. Camille: món mũ là chiếc nơ trên cổ, dựng bằng no() của mau/nhan-vat-an/camille.py ở cỡ tranh lớn hơn.
Dùng: python3 scripts/tu-do/dung-mu.py [mã ...], không ghi mã thì dựng cả mười.
"""
import json, re
from pathlib import Path
import cv2, numpy as np
from PIL import Image

GOC = Path(__file__).resolve().parents[2]; MAU, FULL, RA = GOC / 'mau/mu', GOC / 'site/full', GOC / 'site/full/mu'
def thu_muc(k): return GOC / 'site/an/full' if k == 'mrpick' else FULL
# ảnh số mấy, ô thứ mấy, góc khung cắt trên tranh gốc, bề rộng và cao khung; mỗi ô 448 x 756 trong ảnh 1344 x 756
# Hân thắt nơ ở gốc hai bím, Lynh đeo băng trán nằm trong tóc (Trung chốt 25/12/2026): ảnh 'hai', hai ô. Các kiểu khác đã vẽ còn giữ ở xanh-lyn, tron-lyn, xanh-ian, tron-ian (ba ô).
O = {'moon': (1, 0, 224, -52, 300, 506), 'lyn': ('hai', 0, 89, -122, 600, 675), 'ian': ('hai', 1, 91, -55, 450, 506), 'truu': (2, 0, 213, -91, 300, 506), 'kens': (2, 1, 198, -65, 300, 506), 'minh': (2, 2, 194, -93, 300, 506),
     'su': (3, 0, 196, -42, 400, 675), 'lan': (3, 1, 220, -72, 300, 506), 'mrpick': (3, 2, 158, -106, 300, 506)}
NEN = np.array([220, 216, 237], np.float32); S = 2  # dựng to gấp đôi rồi thu lại
SAN = ('moon', 'lan', 'minh', 'lyn', 'ian')  # mũ sẵn có hoặc dải băng: chỉ thay đúng chỗ đó, tóc giữ nguyên
LUN = {'lyn': ((-13, 2, 30, 458, 34), (-4, 2, 24, 315, 30))}  # hai nơ của Hân nhô quá mép tranh: ép hàng -13..30 xuống 2..30, quanh cột 458
LECH_NO = -20  # khi cắt nơ cho trong trận: lấy cả phần nhô quá mép tranh
DUOI = {'truu': 118, 'kens': 212, 'su': 326, 'mrpick': 100}  # người chưa có mũ: lấy cả phần đầu phía trên hàng này theo ảnh đội mũ
e = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))
def mem(m, s): return cv2.GaussianBlur(m.astype(np.float32), (0, 0), s)
def giu_lon(m, ti=.03):
    n, nh, st, _ = cv2.connectedComponentsWithStats(m.astype(np.uint8)); return np.isin(nh, [i for i in range(1, n) if st[i, 4] > st[1:, 4].max() * ti]) if n > 1 else m


def o_anh(k, ep=True):
    n, i, x0, y0, w, h = O[k]; a = np.asarray(Image.open(thu_muc(k) / f'{k}.webp').convert('RGBA')).astype(np.float32); al = a[..., 3:] / 255; H, W = al.shape[:2]; B = 672 if n == 'hai' else 448; s = B / w
    phang = a[..., :3] * al + NEN * (1 - al); goc = cv2.warpAffine(phang, np.float32([[s, 0, -x0 * s], [0, s, -y0 * s]]), (B, 756), flags=cv2.INTER_AREA, borderValue=[float(v) for v in NEN]); xam = lambda v: cv2.cvtColor(v.astype(np.float32), cv2.COLOR_RGB2GRAY); ra = []
    for t in ('tron', 'xanh'):
        b = np.asarray(Image.open(MAU / f'{t}-{n}.webp').convert('RGB')).astype(np.float32); b = cv2.resize(b, (1344, round(len(b) * 1344 / b.shape[1])), interpolation=cv2.INTER_CUBIC); b = np.concatenate([b, np.broadcast_to(NEN, (max(0, 756 - len(b)), 1344, 3))])[:756, i * B:(i + 1) * B]
        m = np.zeros((756, B), np.uint8); m[330:695, 20:B - 20] = 255; _, E = cv2.findTransformECC(xam(goc), xam(b), np.eye(2, 3, dtype=np.float32), cv2.MOTION_AFFINE, (3, 200, 1e-6), m, 5)
        # điểm (x, y) trên tranh gốc, phóng S lần -> điểm trong ảnh Gemini
        Y, X = np.mgrid[0:H * S, 0:W * S].astype(np.float32) / S; Y = Y + (0 if ep else LECH_NO)
        for t0, d0, d1, cx, r in LUN.get(k, ()) if ep else (): w_ = np.clip((r + 12 - np.abs(X - cx)) / 12, 0, 1); Y = np.where(Y < d1, Y + w_ * (d1 - (d1 - Y) * (d1 - t0) / (d1 - d0) - Y), Y)
        X, Y = (X - x0) * s, (Y - y0) * s; ra.append(np.clip(cv2.remap(b, (E[0, 0] * X + E[0, 1] * Y + E[0, 2]).astype(np.float32), (E[1, 0] * X + E[1, 1] * Y + E[1, 2]).astype(np.float32), cv2.INTER_CUBIC, borderValue=[float(v) for v in NEN]), 0, 255))
    return cv2.resize(phang, (W * S, H * S), interpolation=cv2.INTER_CUBIC), al[..., 0], *ra


def dung(k):
    goc, al, tron, xanh = o_anh(k); H, W = goc.shape[:2]; _, _, x0, y0, w, h = O[k]; day = int((y0 + h * .64) * S); u = {600: 400, 450: 300}.get(w, w) / 300 * S  # phần đầu: phía trên cổ áo
    trong = np.zeros((H, W), bool); trong[:day, max(0, (x0 + 3) * S):(x0 + w - 3) * S] = True
    # vải: chỗ ảnh xanh và ảnh trơn khác hẳn nhau; lấp các nét chỉ, viền nằm giữa
    lech = np.abs(tron - xanh).max(-1); vai = giu_lon((lech > 62) & trong, .02); kin = cv2.morphologyEx(vai.astype(np.uint8), cv2.MORPH_CLOSE, e(int(5 * u) | 1)) > 0
    sang = xanh.max(-1); it_mau = xanh.max(-1) - xanh.min(-1) < 46; toi = tron.max(-1) < 215
    la_nen = np.abs(tron - NEN).max(-1) < 15; gan_vai = cv2.dilate(vai.astype(np.uint8), e(int(9 * u) | 1)) > 0
    vien = gan_vai & ~vai & ~la_nen & (sang > 150) & it_mau & (tron.min(-1) > 165) & (tron.max(-1) - tron.min(-1) < 40); vien = giu_lon(cv2.morphologyEx(vien.astype(np.uint8), cv2.MORPH_CLOSE, e(5)), .15) > 0
    if k in ('su', 'mrpick'): vien[:] = False  # hai mũ này không có viền sáng
    net = cv2.dilate(vai.astype(np.uint8), e(int(2.2 * u) | 1)).astype(bool) & (tron.max(-1) - tron.min(-1) < 60) & toi & (np.abs(tron - xanh).max(-1) > 18); vung = vai | (kin & ~vien & (lech > 24)) | net
    vung = cv2.morphologyEx(vung.astype(np.uint8), cv2.MORPH_CLOSE, e(3)) > 0; vung &= ~vien
    # chỗ khác tranh gốc: mũ và phần tóc đổi theo mũ
    mu = vung | vien; al2 = cv2.resize(al, (W, H), interpolation=cv2.INTER_LINEAR); duoi = np.where(mu.any(1))[0].max()
    khac = cv2.morphologyEx(mu.astype(np.uint8), cv2.MORPH_CLOSE, e(int(7 * u) | 1)) > 0
    if k not in SAN:  # tóc quanh mũ đổi theo mũ; tóc cũ nhô ra ngoài mũ thì xoá
        y = np.arange(H)[:, None]; khac |= trong & (y < DUOI[k] * S) & ((al2 > .02) | (np.abs(tron - NEN).max(-1) > 12))
    khac = cv2.dilate(khac.astype(np.uint8), e(int(2.5 * u) | 1)) > 0; thay = np.clip((mem(khac, 1.3 * S) - .25) / .5, 0, 1)
    # nền tím -> trong suốt, mép lấy màu nét viền
    la_nen = (np.abs(tron - NEN).max(-1) < 15).astype(np.uint8); _, nh = cv2.connectedComponents(la_nen, connectivity=4); ria = np.setdiff1d(np.unique(np.concatenate([nh[0], nh[:, 0], nh[:, -1]])), [0]); ngoai = np.isin(nh, ria)
    st = np.bincount(nh.ravel()); ngoai |= np.isin(nh, [i for i in range(1, len(st)) if st[i] > 60 * S and np.abs(np.median(tron[nh == i], 0) - np.median(tron[ngoai], 0)).max() < 6])
    vat = ~ngoai; loi = cv2.erode(vat.astype(np.uint8), e(5)) > 0; _, lab = cv2.distanceTransformWithLabels((~loi).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); ys, xs = np.where(loi); bang = np.zeros((lab.max() + 1, 3), np.float32); bang[lab[ys, xs]] = tron[ys, xs]
    mau = np.where(loi[..., None], tron, bang[lab]); a = np.clip((mem(cv2.erode(vat.astype(np.uint8), e(3)), 1.) - .3) / .5, 0, 1)
    # chỗ đặt hình: khung vàng trên ảnh xanh
    vang = (xanh[..., 0] > 135) & (xanh[..., 0] - xanh[..., 2] > 42) & (kin | vung) & (lech > 20); vang = cv2.morphologyEx(vang.astype(np.uint8), cv2.MORPH_CLOSE, e(9)); vang = giu_lon(vang, .12) & (cv2.erode(kin.astype(np.uint8), e(7)) > 0); ys, xs = np.where(vang)
    q = lambda v, p: float(np.percentile(v, p)); dat = [q(xs, .5) / S, q(ys, .5) / S, q(xs, 99.5) / S, q(ys, 99.5) / S]
    thu = lambda m: cv2.resize(m.astype(np.float32), (W // S, H // S), interpolation=cv2.INTER_AREA)
    p = thu(np.dstack([mau * (a * thay)[..., None], a * thay])); f, v, xoa = thu(mem(vung, .7)), thu(mem(vien, .7)), thu(thay); ys, xs = np.where(np.maximum(p[..., 3], xoa) > .01); X0, X1, Y0, Y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    p = p[Y0:Y1, X0:X1]; c = np.where(p[..., 3:] > .004, p[..., :3] / np.maximum(p[..., 3:], .004), 0); Image.fromarray(np.clip(np.dstack([c, p[..., 3] * 255]) + .5, 0, 255).astype(np.uint8)).save(thu_muc(k) / 'mu' / f'{k}.webp', quality=92, method=6)
    Image.fromarray(np.clip(np.dstack([f, v, xoa])[Y0:Y1, X0:X1] * 255 + .5, 0, 255).astype(np.uint8)).save(thu_muc(k) / 'mu' / f'{k}-m.png', optimize=True)
    print(k, (X1 - X0, Y1 - Y0), 'hình', [round(x) for x in dat], (thu_muc(k) / 'mu' / f'{k}.webp').stat().st_size // 1024 + (thu_muc(k) / 'mu' / f'{k}-m.png').stat().st_size // 1024, 'KB'); return [int(X0), int(Y0)] + [round(x - (X0, Y0)[i % 2], 1) for i, x in enumerate(dat)]


def no_han():
    """Hai nơ của Hân cắt rời, to gấp đôi tranh, cho nơ trong trận (mu-3d.mjs): full/mu/lyn-no.webp và mặt nạ. Trái rồi phải, mỗi ô 110 x 164 điểm tranh."""
    _, _, tron, xanh = o_anh('lyn', False); ra, mn = [], []
    for x0 in (234, 418):
        t, x = (v[4 * S:168 * S, x0 * S:(x0 + 110) * S] for v in (tron, xanh)); lech = np.abs(t - x).max(-1); vai = giu_lon(lech > 62, .06); vai = cv2.morphologyEx(vai.astype(np.uint8), cv2.MORPH_CLOSE, e(5)) > 0
        sang = t.min(-1) > 150; it_mau = t.max(-1) - t.min(-1) < 44; vien = cv2.dilate(vai.astype(np.uint8), e(9)).astype(bool) & ~vai & sang & it_mau & (np.abs(t - NEN).max(-1) > 16); vat = vai | vien
        net = cv2.dilate(vat.astype(np.uint8), e(5)).astype(bool) & (t.max(-1) < 175) & (t.max(-1) - t.min(-1) < 46); vat = cv2.morphologyEx((vat | net).astype(np.uint8), cv2.MORPH_CLOSE, e(5)); ds, _ = cv2.findContours(vat, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); vat[:] = 0; cv2.drawContours(vat, [max(ds, key=cv2.contourArea)], -1, 1, -1)
        loi = cv2.erode(vat, e(3)) > 0; _, lab = cv2.distanceTransformWithLabels((~loi).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); ys, xs = np.where(loi); bang = np.zeros((lab.max() + 1, 3), np.float32); bang[lab[ys, xs]] = t[ys, xs]
        ra.append(np.dstack([np.where(loi[..., None], t, bang[lab]), np.clip(mem(vat, .9) * 1.0, 0, 1) * 255])); f = (vat > 0) & ~vien; mn.append(np.dstack([mem(f, .6), mem(vien & (vat > 0), .6), np.zeros_like(lech)]) * 255)
    Image.fromarray(np.clip(np.concatenate(ra, 1) + .5, 0, 255).astype(np.uint8)).save(RA / 'lyn-no.webp', quality=92, method=6); Image.fromarray(np.clip(np.concatenate(mn, 1) + .5, 0, 255).astype(np.uint8)).save(RA / 'lyn-no-m.png', optimize=True); print('nơ', ra[0].shape)


if __name__ == '__main__':
    import sys; sys.path.insert(0, str(GOC / 'mau/nhan-vat-an')); chon = sys.argv[1:]
    if chon == ['no']: no_han(); raise SystemExit
    RA.mkdir(parents=True, exist_ok=True); p = GOC / 'site/portrait-mu.mjs'; D = {k: json.loads(v) for k, v in re.findall(r'^ (\w+): (\[[^\[\]]*\]),?$', re.search(r'(?s)const DAT = \{(.*?)\n\};', p.read_text(encoding='utf-8')).group(1), re.M)} if p.exists() else {}
    D.update({k: dung(k) for k in chon or O if k in O})
    if not chon or 'lyn' in chon: no_han()
    if not chon or 'camille' in chon: import camille; D['camille'] = camille.no()
    if p.exists(): p.write_text(re.sub(r'(?s)(const DAT = )\{.*?\n\};', lambda m: m.group(1) + '{\n' + ',\n'.join(f' {k}: {json.dumps(v)}' for k, v in D.items()) + '\n};', p.read_text(encoding='utf-8')), encoding='utf-8')
    else: print(json.dumps(D))
