#!/usr/bin/env python3
"""Bộ Cánh Mai trên tranh toàn thân: tách ảnh nhân vật đã mặc cả bộ thành từng mảnh rời, để món nào mang riêng cũng đúng.
Nguồn: mau/mu/canh-mai/mac-<mã>.webp (Gemini vẽ lại đúng dáng site/full/<mã>.webp, mặc món Trung duyệt 26/12/2026, nền tím nhạt).
Cách làm: đặt ảnh khớp lên tranh gốc, chỗ nào khác tranh gốc là chỗ của món. Mỗi mảnh kèm một mặt nạ: tranh gốc bị xoá đúng phần đó rồi mảnh mới thế vào,
nên không lòi áo, giày, vớ cũ. Đường ngăn giày với vớ lấy từ bản đồ giày site/full/<mã>-g.png.
Ra: site/full/ve/<mã>-mai.webp (tờ gộp) và bảng toạ độ trong site/portrait-ve.mjs. Dùng: python3 scripts/tu-do/tach-mon-mai.py [mã...]"""
import json, os, re, sys
from pathlib import Path
import cv2, numpy as np
from PIL import Image
G = Path(__file__).resolve().parents[2]; NEN = np.array([217, 212, 242], np.float32); S = 2; e = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))
# Khung của từng món theo lưới tranh gốc nhân đôi. dau: đường dưới của mũ (x, y nối nhau), để trống nếu không có mũ. kinh, tay: khung x0 y0 x1 y1. vo: mỗi chân x0, x1, chỗ bắt đầu. ao: khung áo quần.
GOC = Path(os.environ.get('GOC_TRANH', G))  # nơi lấy tranh gốc, khi tranh mới của nhân vật còn ở nhánh khác
NGUOI = {
 'ian': dict(dau=None, kinh=[(480, 235, 790, 350)], tay=[(885, 1070, 990, 1195)], vo=[(440, 600, 1972), (800, 960, 1995)], ao=(330, 440, 925, 1385)),
 'truu': dict(dau=[(500, 192), (600, 186), (660, 150), (740, 168), (770, 176), (870, 184)], kinh=[(594, 194, 830, 270)], tay=[(925, 1060, 1070, 1210)], vo=[(530, 690, 1944), (870, 1040, 1955)], ao=(400, 370, 1092, 1545)),
 'moon': dict(dau=[(520, 300), (588, 300), (604, 258), (640, 216), (700, 200), (780, 226), (800, 248), (850, 257), (890, 264), (930, 270)], kinh=[(590, 252, 895, 360)], tay=[(360, 1070, 484, 1210), (962, 1080, 1080, 1210)], vo=[(560, 720, 1946), (910, 1070, 1950)], ao=(440, 470, 980, 1350)),
 'lyn': dict(dau=[(380, 262), (588, 262), (604, 200), (880, 180), (893, 236), (925, 236), (945, 246), (1198, 262)], dinh=9, kinh=[(594, 232, 975, 375)], tay=[(1000, 1085, 1140, 1230)], vo=[(600, 760, 1976), (950, 1115, 1976)], ao=(480, 480, 1110, 1460)),
 'su': dict(dau=[(420, 520), (562, 520), (578, 386), (640, 378), (1000, 372), (1050, 400), (1068, 660), (1160, 660)], kinh=[(562, 372, 1052, 535)], tay=[(1015, 1245, 1155, 1395)], vo=[(585, 755, 1912), (900, 1080, 1916)], ao=(465, 690, 1150, 1705)),
 'kens': dict(dau=[(380, 305), (538, 305), (548, 232), (640, 222), (780, 222), (826, 230), (842, 305), (1066, 305)], kinh=[(536, 224, 852, 335)], tay=[(900, 1130, 1030, 1265)], vo=[(495, 650, 1982), (830, 975, 1988)], ao=(365, 395, 1090, 1605)),
 'minh': dict(lo=60, dau=[(480, 214), (572, 202), (640, 176), (700, 166), (770, 180), (790, 186), (800, 196), (840, 216)], kinh=[(552, 184, 818, 278)], tay=[(948, 1080, 1085, 1206)], vo=[(475, 625, 2074), (845, 1000, 2080)], ao=(355, 390, 1090, 1615)),
 # Lan gài kính trên mũ: ảnh chính không kính, kính lấy từ ảnh thứ hai (chỉ dùng khi đội mũ cùng bộ; mũ khác thì kính dựng ở dung-do-deo.py).
 'lan': dict(dau=[(0, 262), (1126, 262)], kinh=[(560, 50, 900, 215)], kinh_anh='lan-kinh', tay=[(345, 1120, 468, 1245), (984, 1120, 1092, 1250)], vo=[(570, 705, 2124), (925, 1065, 2126)], ao=(436, 450, 1005, 1455)),
 # Camille đeo băng tay ở tay cầm vợt như trong trận (tay kia có găng và vòng vàng, tay_bo giữ nguyên theo tranh gốc), nên băng tay dùng cách dựng chung.
 # Camille quàng khăn cổ ở ô Mũ: áo lấy từ ảnh không khăn, khăn là chỗ hai ảnh khác nhau.
 'camille': dict(dau=None, lo=3000, khan='camille-tron', kinh=[(755, 262, 1100, 405)], tay=[], tay_bo=(1200, 1215, 1410, 1430), vo=[(815, 915, 3056), (915, 1080, 3056)], giu_ao=.0006, vo_mep=165, ao=(460, 470, 1370, 2110),
   khan_da=[(856, 520), (835, 530), (828, 545), (830, 567), (819, 580), (815, 597), (820, 612), (835, 628), (855, 642), (880, 653), (905, 657), (935, 653), (966, 644), (955, 668), (944, 690), (935, 712), (932, 727), (938, 740), (956, 754), (957, 775), (957, 795), (962, 812), (975, 830), (990, 850), (1004, 880), (1007, 872), (1012, 845), (1021, 815), (1026, 790), (1028, 760), (1024, 725), (1016, 700), (1011, 668), (1024, 666), (1032, 690), (1036, 715), (1046, 740), (1060, 760), (1075, 782), (1083, 800), (1089, 825), (1094, 816), (1106, 790), (1107, 770), (1106, 740), (1110, 722), (1117, 700), (1114, 684), (1100, 663), (1085, 642), (1064, 627), (1064, 600), (1068, 578), (1066, 570), (1047, 548), (1043, 528), (1036, 519), (1018, 511), (1002, 512), (1005, 558), (995, 567), (975, 568), (964, 580), (962, 592), (935, 580), (905, 574), (875, 566), (862, 558), (858, 540)],
   # hai chân bắt chéo: khoanh sẵn phần vớ, còn lại là giày
   vo_da=[(842, 3050), (1034, 3050), (1036, 3125), (1022, 3162), (1012, 3166), (1012, 3206), (1006, 3226), (990, 3236), (992, 3292), (872, 3292), (880, 3206), (866, 3202), (864, 3166), (842, 3142)]),
}


PHEP = {}
def khop(k, anh=None):
    """Ảnh mặc đồ đặt khớp lên tranh gốc (nhân đôi). Trả về ảnh, độ đặc của ảnh mới, tranh gốc trên nền tím, độ đặc tranh gốc."""
    g = np.asarray(Image.open(GOC / f'site/full/{k}.webp').convert('RGBA')).astype(np.float32); al = g[..., 3:] / 255; H, W = al.shape[:2]
    goc = cv2.resize((g[..., :3] * al + NEN * (1 - al)).astype(np.uint8), (W * S, H * S), interpolation=cv2.INTER_CUBIC); m = np.asarray(Image.open(G / f'mau/mu/canh-mai/mac-{anh or k}.webp').convert('RGB'))
    sf = cv2.SIFT_create(6000); a, da = sf.detectAndCompute(m, None); b, db = sf.detectAndCompute(goc, None); q = [x for x, y in cv2.BFMatcher().knnMatch(da, db, k=2) if x.distance < .75 * y.distance]
    p, r = np.float32([a[x.queryIdx].pt for x in q]), np.float32([b[x.trainIdx].pt for x in q]); A, inl = cv2.estimateAffine2D(p, r, ransacReprojThreshold=8); lech = np.hypot(*(r - cv2.transform(p[None], A)[0])[inl[:, 0] > 0].T).mean()
    A = PHEP.setdefault(k, A)  # ảnh phụ cùng khung với ảnh chính nên dùng chung một phép đặt
    print(k, 'điểm khớp', int(inl.sum()), 'lệch', round(float(lech) / S, 2), 'điểm ảnh'); moi = cv2.warpAffine(m, A, (W * S, H * S), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    if n := NGUOI[k].get('dinh'):  # món cao hơn mép tranh một chút: ép nhẹ phần đỉnh xuống cho đủ nét viền
        y, x = np.mgrid[0:H * S, 0:W * S].astype(np.float32); A2 = A.copy(); t = np.clip(1 - y / 90, 0, 1) ** 2 * n; v = cv2.invertAffineTransform(A2); moi = cv2.remap(m, (v[0, 0] * x + v[0, 1] * (y - t) + v[0, 2]).astype(np.float32), (v[1, 0] * x + v[1, 1] * (y - t) + v[1, 2]).astype(np.float32), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    return moi, goc, cv2.resize(g[..., 3], (W * S, H * S), interpolation=cv2.INTER_LINEAR) > 110


def dac(moi, lo=260):
    """Phần có hình của ảnh mới: khác nền tím; lỗ nhỏ trong hình là vệt sáng của kính hay vải nên lấp lại."""
    f = moi.astype(np.float32); nen = cv2.GaussianBlur(f, (0, 0), 1); d = np.abs(nen - NEN).max(-1); v = (d > 26).astype(np.uint8)
    n, nh, st, _ = cv2.connectedComponentsWithStats(v); v = np.isin(nh, [i for i in range(1, n) if st[i, 4] > 4000]).astype(np.uint8)
    n, nh, st, _ = cv2.connectedComponentsWithStats(1 - v); return np.isin(nh, [i for i in range(1, n) if st[i, 4] > lo]) == 0


def sach_mep(moi, v):
    """Kéo màu nét viền ra ngoài mép để mép không ám nền tím."""
    trong = cv2.erode(v.astype(np.uint8), e(5)); _, nh = cv2.distanceTransformWithLabels(1 - trong, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    ys, xs = np.where(trong > 0); bang = np.zeros((nh.max() + 1, 2), int); bang[nh[ys, xs]] = np.stack([ys, xs], 1); o = moi.copy(); m = trong == 0; t = bang[nh[m]]; o[m] = moi[t[:, 0], t[:, 1]]; return o


def tach(k):
    n = NGUOI[k]; moi, goc, vg = khop(k); lo = n.get('lo', 260); vm = dac(moi, lo); H, W = vm.shape; mau = sach_mep(moi, vm)
    d = np.abs(cv2.GaussianBlur(moi.astype(np.float32), (0, 0), 1.6) - cv2.GaussianBlur(goc.astype(np.float32), (0, 0), 1.6)).max(-1)
    src = (GOC / 'site/portrait-shoe.mjs').read_text(encoding='utf-8'); x, y = map(int, re.search(rf' {k}:\[(\d+),(\d+)', src).groups()); p = np.asarray(Image.open(GOC / f'site/full/{k}-g.png').convert('RGB'))[..., 0] > 0
    giay = np.zeros((H // S, W // S), np.uint8); q = p[:H // S - y, :W // S - x]; giay[y:y + q.shape[0], x:x + q.shape[1]] = q; giay = cv2.morphologyEx(cv2.resize(giay, (W, H), interpolation=cv2.INTER_NEAREST), cv2.MORPH_CLOSE, e(7)); giay = cv2.GaussianBlur(giay.astype(np.float32), (0, 0), 1.5) > .5
    def khung(x0, y0, x1, y1): z = np.zeros((H, W), bool); z[max(0, y0):y1, max(0, x0):x1] = True; return z
    def vung(trong, nguong=20, giu=.03, d=d):
        """Chỗ khác tranh gốc trong khung: gộp, lấp lỗ, nới ra vài điểm cho trùm nét viền."""
        v = cv2.morphologyEx(((d > nguong) & trong).astype(np.uint8), cv2.MORPH_CLOSE, e(9)); v = cv2.morphologyEx(v, cv2.MORPH_OPEN, e(5)); c, nh, st, _ = cv2.connectedComponentsWithStats(v)
        if c < 2: return v > 0
        v = np.isin(nh, [i for i in range(1, c) if st[i, 4] > st[1:, 4].max() * giu]).astype(np.uint8); ds, _ = cv2.findContours(v, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); return cv2.dilate(cv2.drawContours(np.zeros_like(v), ds, -1, 1, -1), e(9)) > 0
    manh = {}; tay = np.zeros((H, W), bool)
    for o in n['tay']: tay |= vung(khung(*o))
    kinh = np.zeros((H, W), bool)
    khac = lambda a, b: np.abs(cv2.GaussianBlur(a.astype(np.float32), (0, 0), 1.6) - cv2.GaussianBlur(b.astype(np.float32), (0, 0), 1.6)).max(-1); anh = {}
    if 'kinh_anh' in n: m2 = khop(k, n['kinh_anh'])[0]; anh['kinh-canh-mai'] = m2; d2 = khac(m2, moi)
    else: d2 = d
    for o in n['kinh']: kinh |= vung(khung(*o), 24, d=d2)
    co_no = np.zeros((H, W), bool)
    if 'khan' in n:
        m2 = khop(k, n['khan'])[0]; anh['bo-tet'] = m2; khan = vung(khung(*n['ao']), 20, .05, d=khac(m2, moi)); d = khac(m2, goc); vung.__defaults__ = (20, .03, d)
        # nơ sẵn có trong tranh: áo chừa lại, khăn thì thay cả nơ
        M = np.asarray(Image.open(GOC / f'site/full/mu/{k}-m.png').convert('RGB')); v = re.search(rf'const DAT = \{{.*?{k}: \[(\d+), (\d+)', (GOC / 'site/portrait-mu.mjs').read_text(encoding='utf-8'), re.S); x0, y0 = map(int, v.groups()); no = np.zeros((H // S, W // S), np.uint8); no[y0:y0 + M.shape[0], x0:x0 + M.shape[1]] = (M[..., :2].max(-1) > 90); no = cv2.resize(no, (W, H), interpolation=cv2.INTER_NEAREST); no = cv2.morphologyEx(no, cv2.MORPH_CLOSE, e(9)); co_no = cv2.dilate(no, e(9)) > 0; manh['mu-canh-mai'] = khan | co_no
        # mặc áo khác: chỉ dán khăn (viền khoanh tay vì khăn trùng màu tay áo), chỗ nơ cũ còn hở thì lúc vẽ lấy màu vải quanh đó vá vào (portrait-ve.mjs)
        rieng = np.zeros((H, W), np.uint8); cv2.fillPoly(rieng, [np.int32(n['khan_da'])], 1)
        manh['mu-canh-mai-rieng'] = rieng > 0; manh['mu-canh-mai-va'] = cv2.dilate(co_no.astype(np.uint8), e(13)) > 0; anh['mu-canh-mai-va'] = m2
    manh['kinh-canh-mai'] = kinh; manh.update({'bang-canh-mai': tay} if n['tay'] else {}); manh['bo-tet'] = vung(khung(*n['ao']) & ~co_no & ~khung(*n.get('tay_bo', (0, 0, 0, 0))) & ~cv2.dilate(tay.astype(np.uint8), e(3)).astype(bool), giu=n.get('giu_ao', .03))
    chan = np.zeros((H, W), bool); giua = (n['vo'][0][1] + n['vo'][1][0]) // 2
    for (_, _, y0), a, b in zip(n['vo'], (0, giua), (giua, W)): chan |= khung(a, y0 + n.get('vo_mep', 105), b, H)
    them = chan & vm & ~vg & ~giay  # quai gót, bông mai nhô ra ngoài giày cũ
    them = cv2.morphologyEx(them.astype(np.uint8), cv2.MORPH_OPEN, e(5)); them = (cv2.dilate(them, e(7)) > 0) & chan & ~giay; vo = np.zeros((H, W), bool)
    for x0, x1, y0 in n['vo']: vo |= khung(x0, y0, x1, y0 + n.get('vo_mep', 105) * 2 + 5) & (vm | vg)
    if 'vo_da' in n: da = np.zeros((H, W), np.uint8); cv2.fillPoly(da, [np.int32(n['vo_da'])], 1); vo = (da > 0) & (vm | vg); them = cv2.dilate(((np.arange(H)[:, None] > 3166) & vm & ~vg & ~giay & (da == 0)).astype(np.uint8), e(5)) > 0; them &= ~giay & (da == 0)
    ong = vo & vg & ~giay; manh['vo-canh-mai'] = (cv2.dilate((vo & ~giay & ~them).astype(np.uint8), e(5)) > 0) & ~giay & ~(them & ~ong); manh['giay-canh-mai'] = giay | (them & ~ong) | ((cv2.dilate(giay.astype(np.uint8), e(9)) > 0) & ~vo)
    if n['dau']:
        yy, xx = np.mgrid[0:H, 0:W]; tren = yy < np.interp(xx, *np.array(n['dau']).T); kinh_mu = kinh if 'kinh_anh' not in n else np.zeros((H, W), bool)
        kinh_mu &= ~tren; manh['mu-canh-mai'] = vung(tren & ~kinh_mu, 16, .01) & ~kinh_mu & (yy < np.interp(xx, *np.array(n['dau']).T) + 3)
    ra = {}
    for ma, v in manh.items():
        vm_ = dac(anh[ma], lo) if ma in anh else vm; mau_ = sach_mep(anh[ma], vm_) if ma in anh else mau
        t = cv2.GaussianBlur(v.astype(np.float32), (0, 0), 1.3); a = cv2.GaussianBlur(vm_.astype(np.float32), (0, 0), .9); a = np.clip((a - .28) / .6, 0, 1) * t; ys, xs = np.where(t > .01); y0, x0 = ys.min() // S, xs.min() // S; y1, x1 = -(-(ys.max() + 1) // S), -(-(xs.max() + 1) // S)
        cat = (slice(y0 * S, y1 * S), slice(x0 * S, x1 * S)); nho = lambda z: cv2.resize(z, (x1 - x0, y1 - y0), interpolation=cv2.INTER_AREA); A = nho(a[cat]); C = nho(mau_[cat].astype(np.float32) * a[cat][..., None]) / np.maximum(A, 1e-3)[..., None]
        C[A < .004] = 0; ra[ma] = (np.dstack([np.clip(C, 0, 255), A * 255]).round().astype(np.uint8), (nho(t[cat]) * 255).round().astype(np.uint8), int(x0), int(y0))
    return ra


def gop(k, ra):
    """Xếp các mảnh vào một tờ: mảnh màu, và mặt nạ xoá (đen, chỉ có độ đặc) cho mảnh nào có mép khác mặt nạ."""
    o = []
    for ma, (im, t, x, y) in ra.items(): o += [(ma, 0, im, x, y), (ma, 1, np.dstack([np.zeros((*t.shape, 3), np.uint8), t]), x, y)]
    o.sort(key=lambda z: -z[2].shape[0]); R = 1024; X = Y = cao = 0; cho = {}; dat = []
    for ma, l, im, x, y in o:
        h, w = im.shape[:2]
        if X + w > R: X, Y, cao = 0, Y + cao + 2, 0
        cho[ma, l] = (X, Y, w, h, x, y); dat.append((X, Y, im)); X += w + 2; cao = max(cao, h)
    to = np.zeros((Y + cao, R, 4), np.uint8)
    for x, y, im in dat: to[y:y + im.shape[0], x:x + im.shape[1]] = im
    f = G / f'site/full/ve/{k}-mai.webp'; f.parent.mkdir(exist_ok=True); Image.fromarray(to).save(f, quality=93, alpha_quality=100, method=6, exact=True); print('  ', to.shape, f.stat().st_size // 1024, 'KB'); return {ma: [*cho[ma, 0], *cho[ma, 1][:2]] for ma in ra}


if __name__ == '__main__':
    f = G / 'site/portrait-ve.mjs'; bang = json.loads(re.search(r'const mai = (\{.*?\n\});', f.read_text(encoding='utf-8'), re.S).group(1)) if f.exists() else {}
    for k in sys.argv[1:] or NGUOI: bang[k] = gop(k, tach(k))
    dong = ',\n'.join(f' {json.dumps(k)}: {json.dumps(v)}' for k, v in bang.items()); s = f.read_text(encoding='utf-8') if f.exists() else 'const mai = {\n};\n'
    f.write_text(re.sub(r'const mai = \{.*?\n\};', lambda _: 'const mai = {\n' + dong + '\n};', s, flags=re.S), encoding='utf-8')
