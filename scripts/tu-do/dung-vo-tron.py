"""Vớ Cánh Mai của nhân vật nam: cổ trơn, không có viền ren (Trung 26/12/2026). Lấy tranh mặc đồ gốc mau/mu/canh-mai/goc/mac-<mã>-ren.webp, thay phần viền bằng cổ vớ gân kem,
ghi ra mau/mu/canh-mai/mac-<mã>.webp, và hình món mon-mai-vo-tron.webp. Sau đó chạy tach-mon-mai.py truu kens minh su và dung-do-canh-mai.py."""
from pathlib import Path
import numpy as np, cv2
from PIL import Image
G = Path(__file__).resolve().parents[2]; N = G / 'mau/mu/canh-mai'; NAU = np.array([104, 44, 34], np.float32)
e = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))
KHUNG = {'truu': (2195, 2295), 'kens': (2215, 2300), 'minh': (2178, 2270), 'su': (2145, 2240)}  # hàng có viền ren
def gach(f): return ((f[..., 0] > 150) & (f[..., 1] > 55) & (f[..., 1] < 140) & (f[..., 2] < 105) & (f[..., 0] - f[..., 1] > 62)).astype(np.uint8)
def nguoi(k):
    a = np.asarray(Image.open(N / f'goc/mac-{k}-ren.webp').convert('RGB')).astype(np.float32); o = a.copy(); H, W = a.shape[:2]; m = gach(a); m[:KHUNG[k][0]] = 0; m[KHUNG[k][1]:] = 0; m = cv2.morphologyEx(cv2.morphologyEx(m, cv2.MORPH_OPEN, e(5)), cv2.MORPH_CLOSE, e(9)); n, l, s, c = cv2.connectedComponentsWithStats(m)
    ds = sorted([i for i in range(1, n) if s[i, 4] > 1800 and s[i, 2] > 80], key=lambda i: -s[i, 4])[:2]; assert len(ds) == 2, (k, s.tolist())
    nen = np.median(a[int(H * .72):int(H * .8), 20:60].reshape(-1, 3), 0)
    for i in ds:
        x0, y0, w, h = s[i, :4]; y1 = y0 + h; X0, X1 = x0 - 40, x0 + w + 40
        def mep(y): q = np.where(a[y, X0:X1].mean(-1) < 150)[0]; assert len(q), (k, y, X0, X1); return X0 + q[0], X0 + q[-1] + 1  # nét viền sẫm hai bên
        tren, duoi = mep(y0 - 16), mep(y1 + 22)  # ống chân ngay trên viền, thân vớ ngay dưới viền
        # gân vớ: trung vị các hàng không vướng bông mai, trải theo bề ngang 0..1
        hang = []; f = a
        for y in range(y1 + 14, y1 + 80):
            L, R = mep(y); q = f[y, L:R]
            if abs((R - L) - (duoi[1] - duoi[0])) > 16: continue
            vang = ((q[:, 0] - q[:, 2]) > 95).sum(); hang.append((vang, cv2.resize(q[None], (200, 1), interpolation=cv2.INTER_LINEAR)[0]))
        it = sorted(hang, key=lambda q: q[0])[:max(8, len(hang) // 3)]; mau = np.median([q[1] for q in it], 0); v = np.arange(200) / 199; mau = np.where(((mau[:, 0] - mau[:, 2] > 58) | (np.abs(mau - np.median(mau[60:140], 0)).max(-1) > 46))[:, None] & ((v > .10) & (v < .90))[:, None], np.median(mau[60:140], 0), mau); mau = np.where((mau[:, 0] - mau[:, 2] > 70)[:, None] & (mau.mean(-1) > 130)[:, None], np.median(mau[60:140], 0) * .93, mau)
        lop = np.zeros_like(o); al = np.zeros((H, W), np.float32); tam = (tren[0] + tren[1]) / 2; dinh = y0 - 4
        for y in range(dinh - 12, y1 + 26):
            t = np.clip((y - dinh) / (y1 + 22 - dinh), 0, 1); L = tren[0] - 4 + (duoi[0] - tren[0] + 4) * t; R = tren[1] + 4 + (duoi[1] - tren[1] - 4) * t; xs = np.arange(int(L) - 3, int(R) + 4); u = (xs + .5 - L) / (R - L); cong = dinh + 7 * (1 - ((xs - (L + R) / 2) / ((R - L) / 2)) ** 2)  # mép trên hơi cong
            c = np.stack([np.interp(np.clip(u, 0, 1), v, mau[:, j]) for j in range(3)], 1); d = y - cong; net = np.clip(1 - np.abs(d - 2) / 3.2, 0, 1); c = c * (1 - net[:, None]) + NAU * net[:, None]; gap = np.clip(1 - np.abs(d - 34) / 1.6, 0, 1)[:, None] * .5 * ((u > .03) & (u < .97))[:, None]; c = c * (1 - gap) + (NAU + 60) * gap
            lop[y, xs] = c; al[y, xs] = np.clip((d + 1.5) / 2, 0, 1) * np.clip(np.minimum(xs + 1 - L, R - xs), 0, 1)
        cuoi = y1 + 24; vang = cv2.morphologyEx((((a[..., 0] - a[..., 2]) > 105) & (a[..., 1] > 135)).astype(np.uint8), cv2.MORPH_OPEN, e(9)); vang[:y1 + 6] = 0; hoa = cv2.dilate(vang, e(15)); hoa[:y1 + 1] = 0  # bông mai sát dưới viền thì giữ nguyên
        L, R = tren; q = a[y0 - 16]; nen_ = np.median(np.concatenate([a[y0 - 20:cuoi, X0 + 2:X0 + 14], a[y0 - 20:cuoi, X1 - 14:X1 - 2]], 1), (0, 1))
        for y in range(y0 - 15, cuoi):
            nut = np.clip((cuoi - y) / 10, 0, 1) if y > y1 + 8 else 1.; h_ = np.full((X1 - X0, 3), nen_); 
            if y < y0 + 5: h_[L - 2 - X0:R + 2 - X0] = q[L - 2:R + 2]
            al_ = al[y, X0:X1, None]; h_ = h_ * (1 - al_) + lop[y, X0:X1] * al_; b = (nut * (1 - cv2.GaussianBlur(hoa[y - 3:y + 4, X0:X1].astype(np.float32), (0, 0), 1.2)[3]))[:, None]; o[y, X0:X1] = o[y, X0:X1] * (1 - b) + h_ * b
    Image.fromarray(np.clip(o, 0, 255).astype(np.uint8)).save(N / f'mac-{k}.webp', quality=95, method=6)
def mon():
    """Hình món trong ô: đôi vớ mẫu, cổ gân kem trơn thay cho cổ có viền."""
    S = 3; im = Image.open(N / 'mon-mai-vo.webp').convert('RGBA'); a = np.asarray(im).astype(np.float32); H, W = a.shape[:2]; o = np.dstack([a[..., :3], a[..., 3:]])
    # [bốn góc thân: trên trái, trên phải, dưới phải, dưới trái], [các đỉnh viền cũ cần xoá]
    CO = [([(372, 26), (626, 76), (593, 284), (380, 296)], [(330, -5), (670, -5), (670, 250), (603, 250), (560, 200), (470, 230), (430, 262), (330, 262)], .90),
          ([(112, 34), (432, 88), (393, 300), (104, 240)], [(70, -5), (470, -5), (460, 262), (398, 262), (350, 205), (258, 250), (200, 170), (106, 204), (70, 204)], 1.)]
    big = lambda ps: np.int32(np.array(ps, float) * S * 16); m = np.zeros((H, W), np.uint8); [cv2.fillPoly(m, [np.int32(q[1])], 1) for q in CO]; f = a; vien_ = cv2.dilate((gach(a[..., :3]) | ((a[..., 0] - a[..., 2] > 95) & (a[..., 1] > 120)) | (a[..., :3].mean(-1) < 120)).astype(np.uint8), e(7)) * m
    o[..., 3] *= 1 - vien_
    for (tt, tp, dp, dt), _, sang in CO:
        lop = np.zeros((H * S, W * S, 3), np.float32); P = lambda u, v: (np.array(tt) * (1 - u) + np.array(tp) * u) * (1 - v) + (np.array(dt) * (1 - u) + np.array(dp) * u) * v
        tam = (np.array(tt) + tp) / 2; v_ = np.array(tp, float) - tt; dai = np.hypot(*v_) / 2; goc = np.degrees(np.arctan2(v_[1], v_[0])); cao = dai * .20; hop = ((tam[0] * S, tam[1] * S), (2 * dai * S, 2 * cao * S), goc)
        than = np.zeros((H * S, W * S), np.uint8); cv2.fillPoly(than, [big([tt, tp, dp, dt])], 255, cv2.LINE_AA, 4); cv2.ellipse(than, hop, 255, -1, cv2.LINE_AA)
        yy, xx = np.mgrid[:H * S, :W * S].astype(np.float32); u = (xx / S - tt[0]) / (tp[0] - tt[0]); nen = np.array([246, 226, 184] if sang == 1 else [236, 215, 175], np.float32); lop[:] = nen; bongt = np.clip((.22 - u) / .22, 0, 1)[..., None] * .55 + np.clip((u - .86) / .14, 0, 1)[..., None] * .2; lop = lop * (1 - bongt) + np.array([208, 168, 128], np.float32) * bongt
        gan = lop.copy(); [cv2.line(gan, *[tuple(int(q * S) for q in P(k / 17, t)) for t in (.10, 1.)], (210., 170., 128.), 2 * S, cv2.LINE_AA) for k in range(1, 17)]; lop = gan
        ps = [P(k / 30, .30) + np.array([0, cao * np.sqrt(max(0, 1 - (k / 15 - 1) ** 2)) * .9]) for k in range(31)]; cv2.polylines(lop, [big(ps)], False, (176, 118, 84), 2 * S, cv2.LINE_AA, 4)
        [cv2.line(lop, tuple(int(q * S) for q in p), tuple(int(q * S) for q in r), (122, 62, 36), 4 * S, cv2.LINE_AA) for p, r in ((tt, dt), (tp, dp))]
        cv2.ellipse(lop, hop, (196, 160, 118), -1, cv2.LINE_AA); cv2.ellipse(lop, hop, (122, 62, 36), 4 * S, cv2.LINE_AA)
        vien = cv2.dilate(than, e(4 * S + 1)); nho = lambda z: cv2.resize(z, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32); t, l = nho(vien)[..., None] / 255, nho(lop)
        Y, X = np.mgrid[:H, :W]; day = dt[1] + (dp[1] - dt[1]) * (X - dt[0]) / (dp[0] - dt[0]); t = t * np.clip((day - Y) / 26, 0, 1)[..., None]
        hoa = cv2.dilate((((a[..., 0] - a[..., 2]) > 120) & (a[..., 1] > 170)).astype(np.uint8), e(9))[..., None].astype(np.float32); hoa[:252] = 0; hoa[:, 320:] = 0; t = t * (1 - hoa)
        al = np.maximum(o[..., 3:] / 255 * (1 - t), 0); o[..., :3] = (o[..., :3] * al + l * t) / np.maximum(al + t, 1e-3); o[..., 3:] = (al + t).clip(0, 1) * 255
    Image.fromarray(o.clip(0, 255).astype(np.uint8)).save(N / 'mon-mai-vo-tron.webp', quality=95, method=6)
if __name__ == '__main__':
    mon()
    for k in ('truu', 'kens', 'minh', 'su'): nguoi(k)
