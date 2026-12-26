"""Sửa đồ gốc trong trận của Su, Hân, Hưng, Trung cho đúng tranh sảnh: màu áo, quần, giày, băng tay tô lại trên ảnh da, Hân có thêm váy xếp ly.
Đọc bản mô hình trước khi sửa (commit TRUOC) nên chạy lại bao nhiêu lần cũng ra như nhau. Dùng: python3 scripts/bo-goc/da.py [su lyn kens truu] [--xem thư_mục]"""
import subprocess, sys, tempfile
from pathlib import Path
import cv2, numpy as np
from PIL import Image
sys.path.insert(0, str(Path(__file__).parent))
from luoi import Nguoi, SITE, SO
TRUOC = '08b63fcbd3c0214c81976988993d3e873d7d9055'; GOC = SITE.parent
cham = lambda h: np.float32([int(h[i:i + 2], 16) for i in (1, 3, 5)])
em = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def cu(tep): return subprocess.run(['git', '-C', str(GOC), 'show', f'{TRUOC}:{tep}'], capture_output=True, check=True).stdout


class To:
    def __init__(s, k):
        f = Path(tempfile.mkdtemp()) / 'm.glb'; f.write_bytes(cu(f'site/{k}.glb')); s.k = k; n = s.n = Nguoi(k, f); s.V, s.T = n.ban_do(); s.H = max(n.P[:, 1].max(), n.PD[:, 1].max()); s.co = s.T >= 0
        s.x, s.y, s.z = (np.nan_to_num(s.V[..., i]) / s.H for i in range(3)); s.A = n.A.astype(np.float32); s.lum = s.A @ np.float32([.3, .59, .11]); h = cv2.cvtColor(n.A, cv2.COLOR_RGB2HSV_FULL).astype(np.float32); s.h, s.s, s.v = h[..., 0] * 360 / 255, h[..., 1] / 255, h[..., 2] / 255
        f.write_bytes(cu(f'site/neon/{k}.mask.png')); m = np.asarray(Image.open(f)); s.mat = m.copy(); m = cv2.resize(m, s.co.shape[::-1], interpolation=cv2.INTER_LINEAR); s.ao, s.quan = (m[..., 0] > 110) & s.co, (m[..., 1] > 110) & s.co
        s.trong = np.zeros_like(s.co); s.da = (s.h > 8) & (s.h < 34) & (s.s > .2) & (s.s < .62) & (s.v > .62); xg = n.J[np.arange(len(n.J)), n.W.argmax(1)]; ten = np.array(n.xuong)[xg]; tay = np.array(['Arm' in t or 'Hand' in t for t in ten]); s.tay = tay[n.F].sum(1)[np.maximum(s.T, 0)] >= 2

    def bong(s, vung, lop=None, manh=1., san=.6, tran=1.08):
        """Bóng và nếp vải của ảnh cũ trong vùng: độ sáng chia cho mức chung của từng lớp màu, để màu cũ không in qua màu mới."""
        L = np.ones_like(s.lum); lop = np.zeros(s.lum.shape, int) if lop is None else lop
        for i in np.unique(lop[vung]):
            q = vung & (lop == i)
            if q.sum() > 60: w = q.astype(np.float32); nen = cv2.GaussianBlur(s.lum * w, (0, 0), 38) / np.maximum(cv2.GaussianBlur(w, (0, 0), 38), 1e-3); L[q] = (s.lum[q] / np.maximum(nen[q], 20)) ** manh
        return np.clip(L, san, tran)

    def to(s, vung, mau, bong):
        """mau: (3,) hoặc ảnh màu; mép vùng hòa nhẹ một điểm ảnh."""
        w = cv2.GaussianBlur(vung.astype(np.float32), (0, 0), .8)[..., None]; w = np.where(vung[..., None], np.maximum(w, .9), w * ~s.da[..., None]); s.A = s.A * (1 - w) + np.broadcast_to(np.asarray(mau, np.float32), s.A.shape) * bong[..., None] * w

    def giay(s, than, mang, de, giua='#f2f2f4', co=(.075, .055), mep=.018, de_cao=.0085, luoi=None):
        """Giày trắng có mảng màu: gót và vệt chéo ở má giày màu mang, đáy đế màu de, thân đế màu giua."""
        n = s.n; P = n.P / s.H; o = {}
        for c in (1, -1): q = (P[:, 1] < mep) & (P[:, 0] * c > 0); o[c] = P[q, 0].min(), P[q, 0].max(), P[q, 2].min(), P[q, 2].max()
        ben = np.where(s.x > 0, 1, -1); z0, z1 = (np.where(ben > 0, o[1][i], o[-1][i]) for i in (2, 3)); xg = np.where(ben > 0, sum(o[1][:2]) / 2, sum(o[-1][:2]) / 2); rong = np.where(ben > 0, o[1][1] - o[1][0], o[-1][1] - o[-1][0]) / 2
        zn = np.clip((s.z - z0) / (z1 - z0), 0, 1); dx = np.abs(s.x - xg) / rong; cao = co[0] + (co[1] - co[0]) * em(.4, .9, zn); up = (s.y - mep) / (cao - mep); trang = (s.s < .16) & (s.v > .55); tren = s.co & ~s.tay & (s.y >= cao) & (s.y < cao + .035) & (s.s > .22) & ~s.da   # lưỡi gà, cổ giày có màu
        V = s.co & ~s.tay & (s.y < cao) & ~(s.da & (s.y > cao - .012)) | tren; lop = np.where(s.y < mep, 1, 0) + np.where(s.s > .24, 2, np.where(s.v < .38, 4, 0)); B = s.bong(V, lop, .75, .42, 1.06); B = np.where(lop >= 4, np.clip(s.lum / 150, .28, 1), B)
        M = np.broadcast_to(cham(than), s.A.shape).copy(); got = em(.235, .222, zn - .10 * (1 - np.clip(up, 0, 1))); ve = np.abs(zn - (.56 - .30 * np.clip(up, 0, 1.1))) < .050 + .022 * (1 - np.clip(up, 0, 1)); ve = ve & (dx > .42) & (up > -.02) & (up < 1.02); W = np.maximum(got, cv2.GaussianBlur(ve.astype(np.float32), (0, 0), .9)); W = np.maximum(W, (tren & (zn < .30)).astype(np.float32)); M = M * (1 - W[..., None]) + cham(mang) * W[..., None]
        if luoi: q = tren & (zn > .34) & (zn < .6); M[q] = cham(luoi)
        q = s.y < mep; M[q] = cham(giua); q = (s.y < de_cao) | (s.y < mep * .95) & (zn > .86); M[q] = cham(de); s.to(V, M, B)

    def bang(s, ben, t0, t1, mau=None, da=False):
        """Dải băng tay trên cổ tay ben. da: xóa băng cũ thành màu da."""
        a, b = (s.n.khop(ben + q) / s.H for q in ('ForeArm', 'Hand')); u = b - a; L2 = u @ u; t = ((s.x - a[0]) * u[0] + (s.y - a[1]) * u[1] + (s.z - a[2]) * u[2]) / L2; c = 1 if ben == 'Left' else -1; V = s.co & s.tay & (s.x * c > 0) & (t > t0) & (t < t1)
        if da:
            nen = V & ~s.da; q = s.co & s.tay & (s.x * c > 0) & s.da & (t > .3) & (t < 1.3); s.to(cv2.dilate(nen.astype(np.uint8), np.ones((5, 5), np.uint8)).astype(bool) & V, np.median(s.A[q], 0), np.ones_like(s.lum)); return
        s.to(V, cham(mau), s.bong(V, np.where(s.da, 1, 0), .5, .75, 1.05) * (1 - .45 * ((t < t0 + .018) | (t > t1 - .018))))

    def xong(s, xem=None):
        # lan màu mép ra ngoài từng mảnh 14 điểm ảnh, để bản thu nhỏ không lem màu cũ thành vệt sáng ở đường ghép
        ruot = s.co | s.trong; d, nh = cv2.distanceTransformWithLabels((~ruot).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); ys, xs = np.where(ruot); bg = np.zeros((nh.max() + 1, 3), np.float32); bg[nh[ys, xs]] = s.A[ys, xs]; g = ~ruot & (d < 14); s.A[g] = bg[nh[g]]
        s.n.A = s.A.clip(0, 255).astype(np.uint8); dinh = s.n.j['accessors'][s.n.pr['attributes']['POSITION']]
        if dinh['count'] == len(s.n.P):  # lưới có chỗ đã ép gọn (chưa nối thêm đỉnh)
            assert dinh['componentType'] == 5126; v = s.n.j['bufferViews'][dinh['bufferView']]; b = bytearray(s.n.khuc[dinh['bufferView']]); o, buoc, d = dinh.get('byteOffset', 0), v.get('byteStride', 12), s.n.P.astype(np.float32)
            for i in range(len(d)): b[o + i * buoc:o + i * buoc + 12] = d[i].tobytes()
            s.n.khuc[dinh['bufferView']] = bytes(b)
        s.n.j['asset'].setdefault('extras', {})['boGoc'] = 1; s.n.ghi(SITE / f'{s.k}.glb', 88); Image.fromarray(s.mat).save(SITE / f'neon/{s.k}.mask.png', optimize=True)
        if xem: Image.fromarray(cv2.resize(s.n.A, (1100, 1100), interpolation=cv2.INTER_AREA)).save(Path(xem) / f'da-{s.k}.jpg')


def quan_xam(s): return s.co & ~s.tay & ~s.da & (s.s < .30)


def su():
    s = To('su'); q = (s.quan | quan_xam(s) & (s.y > .315) & (s.y < .50)) & ~((s.s > .5) & (s.h < 40)); q = cv2.morphologyEx(q.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)).astype(bool) & s.co & ~s.da
    lop = np.where(s.lum < 135, 1, np.where(s.lum > 225, 2, 0)); s.to(q, cham('#39435f'), s.bong(q, lop, 1.1, .66, 1.12)); s.giay('#f6f3ee', '#ef7a2c', '#323a55', co=(.085, .065), mep=.026, de_cao=.013, luoi='#f6f3ee'); return s


def kens():
    s = To('kens'); q = (s.quan | quan_xam(s) & (s.y > .325) & (s.y < .488)) & ~s.da & (s.y < .50); lop = np.where(s.lum < 150, 1, 0); s.to(q, cham('#2f3956'), s.bong(q, lop, 1.1, .66, 1.12))
    P = s.n.P / s.H; ngoai = np.abs(s.x); w = np.interp(s.y, np.linspace(.33, .49, 9), [np.abs(P[(np.abs(P[:, 1] - y) < .012) & (np.abs(P[:, 2]) < .03) & (np.abs(P[:, 0]) < .125), 0]).max() for y in np.linspace(.33, .49, 9)]); soc = q & (np.abs(np.abs(s.z + .004) - .012) < .0028) & (ngoai > w - .03); s.to(soc, cham('#a9d3f1'), np.ones_like(s.lum))
    a = s.ao & ~s.da; t = em(.50, .735, s.y)[..., None]; M = cham('#3587d3') * (1 - t) + cham('#fbfcfe') * t; M = np.where(s.tay[..., None], cham('#fbfcfe'), M); xanh = (s.h > 190) & (s.h < 250) & (s.s > .28); lop = np.where(s.tay, 3, np.where(s.y > .74, 2, 0)) + np.where(xanh, 10, 0); B = s.bong(a, lop, .8, .72, 1.05)
    s.to(a, M, B); co = s.n.khop('Neck') / s.H if 'Neck' in s.n.xuong else np.float32([0, .83, 0]); r = np.hypot(s.x - co[0], (s.z - co[2]) * 1.05); return s, a, r, B


def go_go(s, ben, t0, t1):
    """Ép gờ băng tay cũ trên lưới về đúng cỡ cổ tay."""
    n = s.n; a, b = n.khop(ben + 'ForeArm'), n.khop(ben + 'Hand'); u = b - a; P = n.P; t = ((P - a) @ u) / (u @ u); tay = np.array(['ForeArm' in n.xuong[j] or n.xuong[j] == ben + 'Hand' for j in n.J[np.arange(len(P)), n.W.argmax(1)]]) & (P[:, 0] * (1 if ben == 'Left' else -1) > 0)
    def vong(c): q = tay & (np.abs(t - c) < .035); m = P[q].mean(0); m = m + u * (c - ((m - a) @ u) / (u @ u)); d = P[q] - m; d = d - np.outer(d @ u / (u @ u), u); return m, d, np.linalg.norm(d, axis=1)
    e1 = np.cross(u, [0, 0, 1.]); e1 /= np.linalg.norm(e1); e2 = np.cross(u, e1); e2 /= np.linalg.norm(e2); goc = lambda d: np.arctan2(d @ e2, d @ e1); ds = []
    for c in (t0, t1): m, d, R = vong(c); g = goc(d); ds.append((m, lambda x, g=g, R=R: np.array([np.average(R, weights=np.exp(-((np.angle(np.exp(1j * (g - y)))) / .35) ** 2) + 1e-6) for y in x])))
    i = np.where(tay & (t > t0) & (t < t1))[0]; f = (t[i] - t0) / (t1 - t0); m = ds[0][0] + f[:, None] * (ds[1][0] - ds[0][0]); d = P[i] - m; d = d - np.outer(d @ u / (u @ u), u); R = np.linalg.norm(d, axis=1); g = goc(d); dich = ds[0][1](g) * (1 - f) + ds[1][1](g) * f; k = np.minimum(1, dich * 1.02 / np.maximum(R, 1e-6)); n.P[i] = P[i] + d * (k - 1)[:, None]


def ngoai_cung(s, vung, sau=.007):
    """Trong vùng, chỉ lớp nằm ngoài cùng ở phía trước (lá cổ áo), không lấy áo bên dưới."""
    i = np.round(s.x * 400).astype(int) + 200, np.round(s.y * 400).astype(int); q = np.full((400, 420), -9., np.float32); np.maximum.at(q, (i[0][vung], i[1][vung]), s.z[vung]); q = cv2.dilate(q, np.ones((3, 3))); return vung & (s.z > q[np.clip(i[0], 0, 399), np.clip(i[1], 0, 419)] - sau)


def lyn():
    s = To('lyn'); a = s.ao & ~s.da; r = np.hypot(s.x, s.z); mint = (s.h > 140) & (s.h < 185) & (s.s > .2); lop = np.where(mint, 1, 0) + np.where(s.tay, 2, 0); B = s.bong(a, lop, .9, .7, 1.05)
    # đường ráp tay raglan: từ nách chếch lên cổ
    vai = np.abs(s.x) - (.050 + (.800 - s.y) * .43); tay = vai > 0; M = np.where(tay[..., None], cham('#86d8bf'), cham('#fdfdfe')); s.to(a, M, B); net = a & (np.abs(vai) < .0016) & (s.y > .68); s.to(net, cham('#4a9a86'), np.ones_like(s.lum))
    cao = np.nanpercentile(s.y[a], 99.5); co = a & (s.y > cao - .020) & (r < .078); s.to(co, cham('#6fc9ae'), np.clip(B, .85, 1.03))
    q = (s.quan | s.co & ~s.tay & ~s.da & (s.y > .36) & (s.y < .535) & (s.h > 195) & (s.h < 260) & (s.s > .2)) & ~(a & (s.y > .53)); trang = (s.s < .16) & (s.v > .7); s.to(q, cham('#f3f4f8'), s.bong(q, np.where(trang, 1, 0), .8, .72, 1.04))
    # váy phủ ngoài: phần quần soóc thò dưới gấu váy thành màu chân, và không tính là vải khi mặc bộ khác
    chan = s.co & ~s.tay & s.da & (s.y > .30) & (s.y < .355); d = s.co & ~s.tay & (s.y > .350) & (s.y < .418); mau = np.median(s.A[chan], 0); s.to(d, mau, np.ones_like(s.lum)); s.A[d] = mau; m2 = cv2.resize(d.astype(np.uint8), s.mat.shape[1::-1], interpolation=cv2.INTER_AREA) > 0; s.mat[m2, :3] = 0
    vo = s.co & ~s.tay & (s.s < .16) & (s.v > .6) & (s.y > .085) & (s.y < .15); tren = np.percentile(s.y[vo], 99); print('mép vớ', round(float(tren), 3)); s.to(vo & ((np.abs(s.y - tren + .010) < .0024) | (np.abs(s.y - tren + .019) < .0024)), cham('#8edcc6'), np.ones_like(s.lum))
    s.giay('#f8fafa', '#8edcc6', '#8edcc6', co=(.075, .06), mep=.020, de_cao=.010, luoi='#a9e6d5'); s.bang('Left', .79, 1.14, '#8adcc0'); return s


def truu():
    s = To('truu'); s.giay('#f5f3f4', '#7b2f42', '#3a3541', co=(.07, .055), luoi='#f5f3f4'); s.bang('Left', .60, 1.09, '#3d3a45'); return s


def vay(s):
    """Váy xếp ly của Hân: vòng vải từ cạp quần xuống giữa đùi, trọng số xương theo hông và đùi như váy của Lan, Lynh. Màu lấy từ một ô vải vẽ sẵn ở chỗ trống của ảnh da."""
    n, H = s.n, s.H; X0, Y0, C = 1700, 994, 160; gx, gy = np.meshgrid((np.arange(C) + .5) / C, (np.arange(C) + .5) / C)   # một nếp: u ngang nếp, v từ cạp xuống gấu
    sang = 1.0 - .20 * em(.62, 1, gx) - .10 * em(.10, 0, gx); o = cham('#fcfcfe') * sang[..., None]; o[..., 2] += 5 * (1 - sang); o = o * (1 - .16 * em(.10, 0, gy))[..., None]; s.A[Y0:Y0 + C, X0:X0 + C] = o; s.trong[Y0:Y0 + C, X0:X0 + C] = True; m = s.mat; m[(Y0 - 4) // 2:(Y0 + C + 4) // 2, (X0 - 4) // 2:(X0 + C + 4) // 2, :3] = [0, 255, 0]
    ten = n.xuong; hong, trai, phai = (ten.index(t) for t in ('Hips', 'LeftUpLeg', 'RightUpLeg')); P = n.P / H; tay = np.array(['Arm' in ten[j] or 'Hand' in ten[j] for j in n.J[np.arange(len(P)), n.W.argmax(1)]]); q = ~tay
    # quần soóc rộng thu vào sát đùi để không chọc qua váy
    G = n.P.copy(); g = q & (P[:, 1] > .335) & (P[:, 1] < .53)
    for c, b in ((1, 'LeftUpLeg'), (-1, 'RightUpLeg')):
        a = n.khop(b) / H; d = n.khop(b.replace('Up', '')) / H; tim = lambda i: a + ((P[i, 1] - a[1]) / (d[1] - a[1]))[:, None] * (d - a); i = np.where(q & (np.abs(P[:, 1] - .345) < .012) & (P[:, 0] * c > 0))[0]; t = tim(i); lech = P[i][:, [0, 2]].mean(0) - t[:, [0, 2]].mean(0); r0 = np.median(np.hypot(*(P[i][:, [0, 2]] - t[:, [0, 2]] - lech).T))
        i = np.where(g & (P[:, 0] * c > 0))[0]; t = tim(i)[:, [0, 2]] + lech * em(.47, .36, P[i, 1])[:, None]; v = P[i][:, [0, 2]] - t; R = np.hypot(*v.T); dich = np.minimum(R, r0 * (1.0 + 2.3 * np.maximum(P[i, 1] - .345, 0))); k = np.where(R > 0, dich / R, 1); k = 1 - (1 - k) * em(.53, .46, P[i, 1]); G[i, 0], G[i, 2] = ((t + v * k[:, None]) * H).T
    n.P = G.astype(np.float32); K, D, hang = 20, 6, 9; goc = np.linspace(0, 2 * np.pi, K * D + 1); y0, y1 = .545, .388
    def vong(y):  # nửa bề ngang, nửa bề dày, tâm z của thân ở độ cao y
        e = q & (np.abs(P[:, 1] - y) < .010) & (np.abs(P[:, 0]) < .14); return np.array([np.abs(P[e, 0]).max(), (P[e, 2].max() - P[e, 2].min()) / 2, (P[e, 2].max() + P[e, 2].min()) / 2])
    eo = vong(y0); mo = np.maximum(vong(.50), vong(.47)); L = []; pos, uv, J, W = [], [], [], []
    for r in range(hang):
        v = r / (hang - 1); y = y0 + (y1 - y0) * v; co = eo[:2] * 1.03 + .002; hb = np.array([max(mo[0], .098), max(mo[1], .080)]) + [.030, .030]; rr = co + (hb - co) * (v ** .8); cz = eo[2] * (1 - v) + (-.002) * v
        for i, g_ in enumerate(goc):
            f = i % D / D; u = f if i % D or i == 0 else 0; nep = (.0 + .011 * v ** .7) * (1 - f if i % D else 1); k = 1 + (nep - .004 * v) / rr.mean(); x_, z_ = np.sin(g_) * rr[0] * k, np.cos(g_) * rr[1] * k + cz; pos.append([x_, y - .006 * v * (1 - abs(np.cos(g_))) * 0, z_])
            uv.append([(X0 + 4 + (C - 8) * (i % (2 * D) / D if i % (2 * D) <= D else 2 - i % (2 * D) / D) * 0 + (C - 8) * f) / 2048, (Y0 + 4 + (C - 8) * v) / 2048]); w = .82 * em(.10, .75, v); l = float(em(-.55, .55, x_ / rr[0])); J.append([hong, trai, phai, 0]); W.append([1 - w, w * l, w * (1 - l), 0])
    # đỉnh cuối mỗi nếp cần u = 1: nhân đôi cột ở ranh giới nếp
    pos, uv, J, W = map(np.array, (pos, uv, J, W)); N = K * D + 1; ps, us, js, ws, F = [], [], [], [], []
    for r in range(hang - 1):
        for i in range(K * D):
            p = i // D; key = lambda rr_, ii: (rr_, ii, p)
    chi, ds = {}, []
    def dinh(r, i, p):
        if (r, i, p) not in chi:
            chi[r, i, p] = len(ds); j = r * N + i; u = uv[j].copy(); f = (i - p * D) / D; u[0] = (X0 + 4 + (C - 8) * f) / 2048; k0 = 0 if f < 1 else 1; a = pos[j].copy()
            if k0:  # mép khuất của nếp nằm sâu hơn, nếp kế tiếp phủ lên: tạo bậc gấp
                v = r / (hang - 1); g_ = goc[i]; d = .010 * v ** .7; a[0] -= np.sin(g_) * d; a[2] -= np.cos(g_) * d
            ds.append((a, u, J[j], W[j]))
        return chi[r, i, p]
    for r in range(hang - 1):
        for i in range(K * D):
            p = i // D; a, b, c, d = dinh(r, i, p), dinh(r + 1, i, p), dinh(r, i + 1, p), dinh(r + 1, i + 1, p); F += [[a, b, c], [b, d, c]]
        for p in range(K):  # thành gấp giữa hai nếp
            i = (p + 1) * D; q2 = (p + 1) % K; i2 = 0 if q2 == 0 else i; a, b, c, d = dinh(r, i, p), dinh(r + 1, i, p), dinh(r, i2, q2), dinh(r + 1, i2, q2); F += [[a, b, c], [b, d, c]]
    pp = np.array([d[0] for d in ds], np.float32) * H; F = np.array(F); e = np.cross(pp[F[:, 1]] - pp[F[:, 0]], pp[F[:, 2]] - pp[F[:, 0]]); tam = pp[F].mean(1); huong = (e[:, 0] * tam[:, 0] + e[:, 2] * tam[:, 2]).sum()
    if huong < 0: F = F[:, [0, 2, 1]]; e = -e
    nn = np.zeros_like(pp); [np.add.at(nn, F[:, i], e) for i in range(3)]; nn /= np.linalg.norm(nn, axis=1, keepdims=True) + 1e-9; b = len(n.P)
    F2 = np.vstack([F, F[:, [0, 2, 1]]])   # mặt trong, để nhìn từ dưới lên không thủng
    them(n, pp, nn.astype(np.float32), np.array([d[1] for d in ds], np.float32), np.array([d[2] for d in ds]), np.array([d[3] for d in ds], np.float32), F + b, F[:, [0, 2, 1]])


def them(n, P, N, UV, J, W, F, Ftrong):
    """Nối thêm đỉnh và tam giác vào lưới thân rồi ghi lại các mảng. Mặt trong là một lớp đỉnh riêng lùi vào 1 mm, pháp tuyến quay ngược."""
    m = len(P); tam = P.copy(); tam[:, 1] = 0; r = tam / (np.linalg.norm(tam, axis=1, keepdims=True) + 1e-9); P2 = P - r * .0012; b = len(n.P); a = n.pr['attributes']; ct = n.j['accessors']; bv = n.j['bufferViews']
    P_, N_, U_, J_, W_ = np.vstack([n.P, P, P2]), np.vstack([n.N, N, -N]), np.vstack([n.UV, UV, UV]), np.vstack([n.J, J, J]), np.vstack([n.W, W, W]); I = np.vstack([n.F, F, Ftrong + b + m]).reshape(-1)
    def dat(i, d, ct_, kieu):
        d = np.ascontiguousarray(d); q = ct[i]; v = q['bufferView']; assert sum(x.get('bufferView') == v for x in ct) == 1; n.khuc[v] = d.tobytes(); bv[v].pop('byteStride', None); q.clear(); q.update({'bufferView': v, 'componentType': ct_, 'count': len(d), 'type': kieu})
        if kieu == 'VEC3' and ct_ == 5126: q.update(min=d.min(0).tolist(), max=d.max(0).tolist())
    dat(a['POSITION'], P_.astype(np.float32), 5126, 'VEC3'); dat(a['NORMAL'], N_.astype(np.float32), 5126, 'VEC3'); dat(a['TEXCOORD_0'], U_.astype(np.float32), 5126, 'VEC2'); dat(a['JOINTS_0'], J_.astype(np.uint8), 5121, 'VEC4'); dat(a['WEIGHTS_0'], W_.astype(np.float32), 5126, 'VEC4'); dat(n.pr['indices'], I.astype(np.uint16), 5123, 'SCALAR')


if __name__ == '__main__':
    xem = sys.argv[sys.argv.index('--xem') + 1] if '--xem' in sys.argv else None; ks = [k for k in sys.argv[1:] if k in ('su', 'lyn', 'kens', 'truu')] or ['su', 'lyn', 'kens', 'truu']
    for k in ks:
        if k == 'kens':
            s, a, r, B = kens(); X = np.abs(s.x); la = a & (s.z > .0) & (s.y > .765) & (X < .062) & (s.y > .765 + np.maximum(0, .040 - X) * .55) & (s.y > .765 + np.maximum(0, X - .046) * 2.6); co = a & (s.y > .800) & (r < .072) & ~s.tay & (s.z < .012) | cv2.medianBlur(cv2.morphologyEx(ngoai_cung(s, la, .012).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((13, 13), np.uint8)), 9).astype(bool) & a; truoc = a & (np.abs(s.x) < .0085) & (s.z > 0) & (s.y > .735); s.to(co | truoc, cham('#2f72bd'), np.clip(B, .85, 1.03)); s.giay('#f7f8fa', '#2f78c4', '#323c58', co=(.07, .055)); s.bang('Right', .66, 1.08, da=True); go_go(s, 'Right', .60, 1.10)
        else: s = globals()[k]()
        if k == 'lyn': vay(s)
        s.xong(xem); print(k, 'xong', (SITE / f'{k}.glb').stat().st_size // 1024, 'KB')
