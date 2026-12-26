"""Gọng kính có sẵn dựng khối thật cho trong trận: vành tròn cạnh quét theo viền tròng, cầu, đệm mũi, bản lề và càng liền một dải, tròng hơi phồng. Trung yêu cầu trau chuốt 27/12/2026.
Phần mặt trước tính trên mặt phẳng món (x, y, d: d là khoảng nhô ra trước), nơi gọi uốn theo mặt (dung-kinh-mat.py) hoặc theo mũ (dung-kinh-mu.py) bằng uon(). Màu lấy từ dải đậm nhạt vẽ sẵn trong ảnh dán, sáng tối nướng theo hướng mặt.
"""
import cv2, numpy as np
from kinh_basic import tach_trong

DAI, BAC, DEM = 0, 1, 2          # dải màu: gọng đen, kim loại, đệm mũi
MAU_DAI = {DAI: ((16, 16, 20), (44, 45, 52), (226, 230, 242)), BAC: ((86, 90, 100), (160, 165, 176), (246, 248, 252)), DEM: ((172, 170, 172), (212, 211, 213), (246, 246, 248))}
SANG = np.array([-.30, .78, .55]); SANG = SANG / np.linalg.norm(SANG)
N_VANH, CANH = 44, 8


def _deu(p, n, kin=True):
    q = np.vstack([p, p[:1]]) if kin else np.asarray(p, float); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; t = np.linspace(0, s[-1], n + 1)[:-1] if kin else np.linspace(0, s[-1], n)
    return np.stack([np.interp(t, s, q[:, k]) for k in range(q.shape[1])], 1)


def _min(a, sigma):
    """làm mượt vòng kín"""
    n = len(a); k = np.arange(-n // 2, n // 2); w = np.exp(-.5 * (k / sigma) ** 2); w /= w.sum(); return np.real(np.fft.ifft(np.fft.fft(a, axis=0) * np.fft.fft(np.fft.ifftshift(w)).reshape((-1,) + (1,) * (a.ndim - 1)), axis=0))


class Khoi:
    """gom các khối: đỉnh, pháp tuyến, dải màu, tam giác"""
    def __init__(s): s.V, s.N, s.D, s.F, s.n = [], [], [], [], 0
    def them(s, V, N, F, dai): N = N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-12); s.V.append(V); s.N.append(N); s.D.append(np.full(len(V), dai)); s.F.append(F + s.n); s.n += len(V)
    def xong(s): return np.concatenate(s.V), np.concatenate(s.N), np.concatenate(s.D), np.concatenate(s.F)


def quet(k, P, U, W, a, b, dai, kin=False, vuong=2.6, bit=True):
    """Quét tiết diện bo tròn dọc đường P. U, W: hai trục của tiết diện tại từng điểm, a, b: nửa cỡ theo hai trục."""
    n = len(P); a, b = np.broadcast_to(a, n), np.broadcast_to(b, n); th = (np.arange(CANH) + .5) * 2 * np.pi / CANH; c, s = np.cos(th), np.sin(th); e = 2 / vuong
    cu, cw = np.sign(c) * abs(c) ** e, np.sign(s) * abs(s) ** e
    V = P[:, None] + U[:, None] * (a[:, None] * cu)[..., None] + W[:, None] * (b[:, None] * cw)[..., None]
    nu, nw = np.sign(c) * abs(c) ** (2 - e), np.sign(s) * abs(s) ** (2 - e); N = U[:, None] * (nu / a[:, None])[..., None] + W[:, None] * (nw / b[:, None])[..., None]
    i = np.arange(n if kin else n - 1); F = []
    for j in range(CANH):
        j2 = (j + 1) % CANH; p, q, r, t = i * CANH + j, i * CANH + j2, (i + 1) % n * CANH + j, (i + 1) % n * CANH + j2; F += [np.stack([p, r, q], 1), np.stack([q, r, t], 1)]
    F = np.concatenate(F); V, N = V.reshape(-1, 3), N.reshape(-1, 3); m = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    if np.einsum('ij,ij->i', m, N[F].mean(1)).sum() < 0: F = F[:, ::-1]
    k.them(V, N, F, dai)
    if not kin and bit:
        for d, h in ((0, P[0] - P[1]), (n - 1, P[-1] - P[-2])):
            v = V[d * CANH:(d + 1) * CANH]; h = h / np.linalg.norm(h); f = np.stack([np.zeros(CANH - 2, int), np.arange(1, CANH - 1), np.arange(2, CANH)], 1)
            if np.dot(np.cross(v[1] - v[0], v[2] - v[0]), h) < 0: f = f[:, ::-1]
            k.them(v, np.tile(h, (CANH, 1)), f, dai)


def cau(k, tam, co, truc, dai, n1=8, n2=5):
    """khối trứng: tâm, ba nửa cỡ, ba trục"""
    V = []
    for i in range(n2 + 1):
        a = np.pi * i / n2
        for j in range(n1): b = 2 * np.pi * j / n1; V.append([np.sin(a) * np.cos(b), np.cos(a), np.sin(a) * np.sin(b)])
    V = np.array(V); F = []
    for i in range(n2):
        for j in range(n1):
            p, q, r, t = i * n1 + j, i * n1 + (j + 1) % n1, (i + 1) * n1 + j, (i + 1) * n1 + (j + 1) % n1; F += ([[p, q, r]] if i else []) + ([[q, t, r]] if i < n2 - 1 else [])
            if not i: F += [[q, t, r]] if [q, t, r] not in F else []
    F = np.array(F); T = np.array(truc); N = (V / co) @ T; P = tam + (V * co) @ T; m = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); d = np.linalg.norm(m, axis=1) > 1e-13; F, m = F[d], m[d]
    x = np.einsum('ij,ij->i', m, N[F].mean(1)) < 0; F[x] = F[x][:, ::-1]; k.them(P, N, F, dai)


def do_anh(al):
    """Từ ảnh nhìn thẳng (kênh trong suốt): viền tròng phải (đã cân hai bên, mượt), bề dày vành tại từng điểm, các cầu nối (đường tâm, bề dày). Đơn vị điểm ảnh, gốc ở giữa bề ngang."""
    _, tron = tach_trong(al); h, w = al.shape; gx = (min(t[:, 0].min() for t in tron) + max(t[:, 0].max() for t in tron)) / 2; ds = []
    for t in tron:
        p = t - [gx, 0]; p = p * [-1, 1] if p[:, 0].mean() < 0 else p; p = _deu(p, 720); g = p.mean(0); ds.append((p, g))
    g = np.mean([d[1] for d in ds], 0); goc = np.linspace(-np.pi, np.pi, 720, endpoint=False); r = 0
    for p, _ in ds: q = p - g; a = np.arctan2(q[:, 1], q[:, 0]); o = np.argsort(a); r = r + np.interp(goc, a[o], np.linalg.norm(q, axis=1)[o], period=2 * np.pi) / 2
    vien = _min(np.stack([g[0] + r * np.cos(goc), g[1] + r * np.sin(goc)], 1), 5)
    def day(p, n, dau):  # đi từ mép tròng ra ngoài tới khi hết gọng
        x, y = (p[:, 0] * dau + gx), p[:, 1]; s = np.arange(0, 60, .5); X, Y = x[:, None] + n[:, :1] * dau * s, y[:, None] + n[:, 1:] * s; m = al[np.clip(np.round(Y).astype(int), 0, h - 1), np.clip(np.round(X).astype(int), 0, w - 1)] > 110; m &= (Y > 0) & (Y < h - 1) & (X > 0) & (X < w - 1)
        co = m.any(1) & (m.argmax(1) < 12); bd = np.where(co, m.argmax(1), 0); sau = np.array([np.argmin(np.r_[mm[b:], False]) for mm, b in zip(m, bd)]); return np.where(co, sau * .5, 0)
    t = np.roll(vien, -1, 0) - np.roll(vien, 1, 0); n = np.stack([t[:, 1], -t[:, 0]], 1); n /= np.linalg.norm(n, axis=1, keepdims=True); n = n if (n * (vien - g)).sum() > 0 else -n; d = np.minimum(day(vien, n, 1), day(vien, n, -1))
    # cầu nối: các vạch gọng cắt qua cột giữa, lần theo sang phải tới vành
    cot = al[:, int(round(gx))] > 110; i = 0; cac = []
    while i < h:
        if cot[i]:
            j = i
            while j < h and cot[j]: j += 1
            y0, y1 = i, j; duong = []; x = gx
            while x < w - 1:
                c = al[:, int(round(x))] > 110; m = int(round((y0 + y1) / 2))
                if not c[m]: break
                a = b = m
                while a > 0 and c[a - 1]: a -= 1
                while b < h - 1 and c[b + 1]: b += 1
                if duong and (b + 1 - a) > 2.2 * duong[0][2]: break
                y0, y1 = a, b + 1; duong.append((x - gx, (y0 + y1) / 2, y1 - y0)); x += 1
            if j - i > 2 and len(duong) > 3: cac.append(np.array(duong, float))
            i = j
        i += 1
    return vien, n, d, cac


def gong(al, rong, noi, nua=False):
    """Trả về (Khoi trên mặt phẳng món, hai tròng, điểm bản lề bên phải (x, y), cao). rong: bề ngang món. nua: nửa gọng trên, phần dưới là sợi kim loại."""
    vien, n, d, cac = do_anh(al); h, w = al.shape; ty = rong / w; bay = np.where(d > 0, d, np.median(d[d > 0])); giua = np.median(bay)
    doi = lambda p: np.stack([p[:, 0] * ty, -p[:, 1] * ty], 1); k = Khoi(); b = _deu(np.column_stack([vien, n]), N_VANH); vien_, n_ = b[:, :2], b[:, 2:] / np.linalg.norm(b[:, 2:], axis=1, keepdims=True); chi = np.array([np.argmin(((vien - p) ** 2).sum(1)) for p in vien_])
    if nua:
        y = vien_[:, 1]; cao_ = (y - y.min()) / np.ptp(y); tren = np.clip((.50 - cao_) / .16, 0, 1); tren = tren * tren * (3 - 2 * tren); day = .0013 + tren * (.0041 - .0013); day_z = .0011 + tren * (.0036 - .0011)
    else:
        q = np.clip(bay, giua * .85, giua * 1.12); q = _min(q[:, None], 26)[:, 0][chi] * ty * .8; day = np.clip(q, .0018, .0025); tren = np.ones(N_VANH); day_z = np.full(N_VANH, .0030)
    tam = doi(vien_) + n_ * [1, -1] * (day / 2)[:, None]; nn = n_ * [1, -1]; Z = np.tile([0, 0, 1.], (N_VANH, 1))
    for sx in (1, -1):
        P = np.column_stack([tam * [sx, 1], np.zeros(N_VANH)]); U = np.column_stack([nn * [sx, 1], np.zeros(N_VANH)])
        if not nua: quet(k, P, U, Z, day / 2, day_z / 2, DAI, kin=True)
        else:
            co = np.where(tren > .02)[0]; bd = co[np.argmax(np.diff(np.r_[co[-1] - N_VANH, co]))]; ds = (bd + np.arange(len(co))) % N_VANH; quet(k, P[ds], U[ds], Z[ds], day[ds] / 2, day_z[ds] / 2, DAI); con = (ds[-1] + np.arange(N_VANH - len(co) + 2)) % N_VANH; quet(k, P[con], U[con], Z[con], day[con] / 2, day_z[con] / 2, BAC)
    # cầu
    for c in cac:
        x, y, day_c = c[:, 0], c[:, 1], c[:, 2]; m = 11; e = np.column_stack([vien_[:, 0], vien_[:, 1]]) + n_ * giua / 2; e = e[np.argmin(np.where(e[:, 0] > x[-1] - giua * .5, 4 * abs(e[:, 1] - y[-1]) + abs(e[:, 0] - x[-1]), 1e9))]  # hai đầu cầu nằm đúng trên tâm vành
        giu = x < e[0] - giua * .3; x, y = np.r_[x[giu], e[0]], np.r_[y[giu], e[1]]; he = np.polyfit(x / e[0], y, 2 if len(x) < 6 else 3, w=np.r_[np.ones(len(x) - 1), 30]); xs = np.linspace(-1, 1, m); ys = np.polyval(he, abs(xs)); ys[m // 2] = ys[m // 2] * .4 + (ys[m // 2 - 1] + ys[m // 2 + 1]) * .3; xs = xs * e[0]; P = np.column_stack([doi(np.column_stack([xs, ys])), np.full(m, .0004)])
        t = np.gradient(P, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); U = np.column_stack([-t[:, 1], t[:, 0], np.zeros(m)]); a = np.clip(np.median(day_c) * ty * (1 if nua else .8), .0017, .0034 if nua else .0024) / 2; quet(k, P, U, np.tile([0, 0, 1.], (m, 1)), a, .0013, DAI, bit=False)
    V2 = doi(vien); cao = np.ptp(V2[:, 1]); y1 = V2[:, 1].max()
    # đệm mũi: hai giọt nhỏ phía sau vành, mỗi giọt một cọng nối
    trong_ = V2[:, 0] < np.quantile(V2[:, 0], .5); yd = y1 - cao * .60; i = np.where(trong_)[0][np.argmin(abs(V2[trong_, 1] - yd))]; p = V2[i]; huong = np.array([.34, -1, 0]) / np.hypot(.34, 1)
    for sx in (1, -1):
        s = np.array([sx, 1, 1]); tr = np.array([huong, np.cross([0, 0, 1.], huong), [0, 0, 1.]]); tr = np.array([tr[1], tr[0], tr[2]]) * s; tam_d = np.array([p[0] - .0030, p[1], -.0040]) * s; cau(k, tam_d, np.array([.0011, .0034, .0019]), tr, DEM)
        a, b_ = np.array([p[0] - .0008, p[1] + .0030, -.0012]) * s, tam_d + np.array([0, .0006, -.0004]); g = (a + b_) / 2 + np.array([-.0004 * sx, .0010, -.0014]); P = np.array([a, g, b_]); t = np.gradient(P, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); U = np.cross(t, [0, 0, 1.]); U /= np.linalg.norm(U, axis=1, keepdims=True); quet(k, P, U, np.cross(t, U), .00045, .00045, BAC, bit=False)
    # tròng: ba vòng, giữa phồng nhẹ
    tr_ = []; q = doi(_deu(vien, 28)); g = q.mean(0)
    for sx in (1, -1):
        V = [np.r_[g, .0012]]; N = [[0, 0, 1.]]
        for r in (.55, 1.01): v = g + (q - g) * r; V += np.column_stack([v, np.full(28, .0012 * (1 - min(r, 1) ** 2))]).tolist(); N += np.column_stack([(q - g) / np.linalg.norm(q - g, axis=1).max() * r * .35, np.ones(28)]).tolist()
        j = np.arange(28); j2 = (j + 1) % 28; F = np.concatenate([np.stack([0 * j, 1 + j, 1 + j2], 1), np.stack([1 + j, 29 + j, 29 + j2], 1), np.stack([1 + j, 29 + j2, 1 + j2], 1)]); V, N = np.array(V) * [sx, 1, 1], np.array(N) * [sx, 1, 1]
        F = F if (np.cross(V[F[0, 1]] - V[F[0, 0]], V[F[0, 2]] - V[F[0, 0]])[2] > 0) else F[:, ::-1]; tr_.append((V, N / np.linalg.norm(N, axis=1, keepdims=True), F, np.array([(V[:, 0] - V[:, 0].min()) / np.ptp(V[:, 0]), (V[:, 1].max() - V[:, 1]) / np.ptp(V[:, 1])]).T))
    # bản lề: điểm ngoài cùng của vành ở độ cao nối càng
    yb = y1 - noi * cao; ngoai = tam[:, 0] > np.quantile(tam[:, 0], .6); i = np.where(ngoai)[0][np.argmin(abs(tam[ngoai, 1] - yb))]
    return k, tr_, (tam[i, 0], tam[i, 1]), (y1, cao)


def cang(k, dau, duong, sx, day0=.0036, day1=.0023):
    """Càng liền một dải. dau: ba điểm từ vành vòng ra sau (đã uốn), duong: đường tâm chạy về tai. sx: bên. Thon dần, đuôi dày lại một chút, có đai kim loại ở bản lề."""
    P = np.vstack([dau, duong]); n = len(P); t = np.gradient(P, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True)
    U = np.tile([0, 1., 0], (n, 1)); U = U - t * np.einsum('ij,ij->i', U, t)[:, None]; U /= np.linalg.norm(U, axis=1, keepdims=True); W = np.cross(t, U); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; s /= s[-1]
    a = np.interp(s, [0, .12, .35, .8, 1], [day0, day0 * .92, day1, day1, day1 * 1.12]) / 2; b = np.interp(s, [0, .1, .3, 1], [.0024, .0022, .0017, .0017]) / 2; quet(k, P, U, W, a, b, DAI)
    i = len(dau); g = P[i] * .7 + P[i - 1] * .3; h = P[i + 1] - P[i]; h /= np.linalg.norm(h); quet(k, np.array([g, g + h * .0016]), U[[i, i]], W[[i, i]], a[i] + .00022, b[i] + .00022, BAC)


def dai_uv(N, D, cho):
    """toạ độ ảnh dán: ngang theo độ sáng nướng sẵn, dọc theo dải màu. cho: hàm (sáng 0..1, dải) -> uv"""
    s = np.clip(N @ SANG, 0, 1); s = .08 + .40 * s + .52 * s ** 9; return cho(np.clip(s, 0, 1), D)


def ve_dai(tam, x, y, rong=200, cao=14):
    """vẽ ba dải đậm nhạt vào ảnh dán, trả về hàm đổi (sáng, dải) -> điểm ảnh"""
    t = np.linspace(0, 1, rong)[:, None]
    for d, (a, b, c) in MAU_DAI.items():
        a, b, c = (np.array(q, np.float32) for q in (a, b, c)); tam[y + d * cao:y + (d + 1) * cao, x:x + rong] = np.where(t < .5, a + (b - a) * t * 2, b + (c - b) * (t * 2 - 1))
    return lambda s, D: np.column_stack([x + 3 + s * (rong - 7), y + D * cao + cao / 2])


def ve_trong(cao=150, rong=190):
    """mặt tròng: gần như trong suốt, trên hơi sáng, hai vệt phản chiếu chéo mềm ở góc trên. Trả về (rgb, độ trong 0..255)"""
    Y, X = np.mgrid[0:cao, 0:rong].astype(np.float32); u, v = X / rong, Y / cao; c = u * .80 + v * .62
    vet = lambda g, r, m: np.clip((r - abs(c - g)) / m, 0, 1); a = .055 + .07 * np.clip(1 - v * 1.9, 0, 1) + (.34 * vet(.36, .062, .022) + .22 * vet(.505, .020, .014)) * np.clip(1.22 - v * 1.05, 0, 1)
    return np.dstack([np.full_like(a, 238), np.full_like(a, 246), np.full_like(a, 255)]), np.clip(a, 0, 1) * 255


def uon(V, N, Zf, dZ):
    """uốn khối trên mặt phẳng món theo mặt cong z = Zf(x, y); dZ trả về đạo hàm theo x, y"""
    gx, gy = dZ(V[:, 0], V[:, 1]); n = np.column_stack([-gx, -gy, np.ones(len(V))]); n /= np.linalg.norm(n, axis=1, keepdims=True); tx = np.column_stack([np.ones(len(V)), 0 * gx, gx]); ty = np.column_stack([0 * gx, np.ones(len(V)), gy])
    P = np.column_stack([V[:, 0], V[:, 1], Zf(V[:, 0], V[:, 1])]) + n * V[:, 2:]; M = tx * N[:, :1] + ty * N[:, 1:2] + n * N[:, 2:]; return P, M / np.linalg.norm(M, axis=1, keepdims=True)
