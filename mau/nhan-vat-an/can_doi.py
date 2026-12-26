"""Cân đối toàn thân camille.glb theo tranh sảnh đã duyệt và làm mịn lưới (Trung 26/12/2026).
Đo tranh và bản 3D ở cùng chiều cao rồi chỉnh một lượt: tay thuôn dần về cổ tay, bàn tay nhỏ lại, vai gọn, gấu váy hẹp lại, gối và cổ chân thon; đầu, ngực, eo, hông, đùi đã khớp nên giữ.
Cạnh lưới dài ở tay, vai, chân được chia đôi theo mặt cong (PN) nên khuỷu, vai, bắp chân hết gãy góc. Không đổi xương, khớp nào.
CHỈ CHẠY MỘT LẦN (tệp đã chỉnh có dấu asset.extras.canDoi). Dùng: python3 mau/nhan-vat-an/can_doi.py [tệp vào] [tệp ra]"""
import io, json, struct, sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.interpolate import BSpline, PchipInterpolator
from scipy.sparse import coo_matrix, diags
from scipy.spatial import cKDTree
GOC = Path(__file__).resolve().parents[2]; TEP = Path(sys.argv[1]) if len(sys.argv) > 1 else GOC / 'site/camille.glb'; RA = Path(sys.argv[2]) if len(sys.argv) > 2 else TEP
# ---- bảng tỉ lệ chung (1 là giữ nguyên). Tay: u = 0 vai, 1 khuỷu, 2 cổ tay. Chân, váy: độ cao tính theo chiều cao người
TAY = ([-.2, .05, .3, .55, .8, 1., 1.25, 1.6, 1.88, 2.05, 2.3], [1, .97, .95, .905, .875, .86, .805, .77, .775, .835, .89])
LONG, NGON = .86, .85  # bàn tay: hẹp lòng bàn tay, thon từng ngón; chiều dài và khớp ngón giữ nguyên để điểm cầm vợt, đường bóng không đổi
CHAN_NGANG = ([.055, .09, .12, .15, .18, .22, .26, .305, .35, .42], [1, .905, .85, .87, .93, .99, 1.005, .955, .985, 1.])
CHAN_DAY = ([.055, .09, .12, .15, .19, .24, .305, .36, .42, .47], [1, .895, .86, .87, .91, .915, .87, .89, .93, .98])
VAY_NGANG = ([.42, .45, .49, .53, .58], [.935, .945, .965, .985, 1]); VAY_DAY = ([.42, .46, .52, .57], [.96, .965, .98, 1])
VAI = ([.72, .76, .81, .835, .855], [1, .965, .945, .96, 1])
# cả người đầy đặn thêm một chút (Trung 26/12/2026): ngực, hông nở nhẹ, eo ít hơn để giữ đường cong
DAN_NGANG = ([.42, .50, .56, .62, .66, .72, .76, .80, .84], [1.02, 1.04, 1.045, 1.03, 1.025, 1.035, 1.035, 1.02, 1]); DAN_DAY = ([.42, .50, .56, .62, .66, .72, .76, .80, .84], [1.02, 1.045, 1.055, 1.03, 1.025, 1.05, 1.045, 1.015, 1])
CANH = {'tay': .0125, 'chan': .02, 'than': .021, 'vay': .037}  # cạnh dài hơn mức này thì chia đôi
f = lambda x, d: PchipInterpolator(*map(np.asarray, d))(np.clip(x, d[0][0], d[0][-1]))

b = TEP.read_bytes(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); B = b[28 + n:]
if j['asset'].get('extras', {}).get('canDoi'): sys.exit('Tệp này đã chỉnh rồi.')
def doc(i, kieu, k):
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); w = np.dtype(kieu).itemsize * k; s = v.get('byteStride') or w
    r = np.frombuffer(B, np.uint8, (a['count'] - 1) * s + w, o); return np.lib.stride_tricks.as_strided(r, (a['count'], w), (s, 1)).copy().view(kieu).reshape(-1, k)
sk = j['skins'][0]; ten = [j['nodes'][i]['name'].split(':')[-1] for i in sk['joints']]; IB = doc(sk['inverseBindMatrices'], '<f4', 16).reshape(-1, 4, 4).transpose(0, 2, 1).astype(np.float64); BD = np.linalg.inv(IB); J = dict(zip(ten, BD[:, :3, 3].copy()))
mt = next(i for i, m in enumerate(j['materials']) if m['name'] == 'than'); pr = next(p for m in j['meshes'] for p in m['primitives'] if p['material'] == mt); A = pr['attributes']
P = doc(A['POSITION'], '<f4', 3).astype(np.float64); N = doc(A['NORMAL'], 'i1', 3) / 127.; U = doc(A['TEXCOORD_0'], '<f4', 2).astype(np.float64); sj = doc(A['JOINTS_0'], 'u1', 4); sw = doc(A['WEIGHTS_0'], 'u1', 4) / 255.
ai = j['accessors'][pr['indices']]; F0 = ai['count'] // 3; F = doc(pr['indices'], {5123: '<u2', 5125: '<u4'}[ai['componentType']], 1).astype(int).reshape(-1, 3)
W = np.zeros((len(P), len(ten))); np.add.at(W, (np.arange(len(P))[:, None], sj), sw); W /= W.sum(1, keepdims=True); N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
cot = lambda *k: [i for i, t in enumerate(ten) if any(t == x or (x.endswith('*') and t.startswith(x[:-1])) for x in k)]
def mau(U):
    im = j['images'][j['textures'][j['materials'][mt]['pbrMetallicRoughness']['baseColorTexture']['index']]['extensions']['EXT_texture_webp']['source']]['bufferView']; v = j['bufferViews'][im]
    a = np.asarray(Image.open(io.BytesIO(B[v.get('byteOffset', 0):][:v['byteLength']])).convert('RGB')).astype(int); s = a.shape[0]; return a[np.clip((U[:, 1] * s).astype(int), 0, s - 1), np.clip((U[:, 0] * s).astype(int), 0, s - 1)]
def han(P): _, i = np.unique(np.round(P, 5), axis=0, return_inverse=True); return i.ravel()
def phap(X, G):
    """Pháp tuyến trơn trên lưới đã hàn, cân theo góc."""
    o = np.zeros_like(X); a, b_, c = X[G[:, 0]], X[G[:, 1]], X[G[:, 2]]; m = np.cross(b_ - a, c - a); m /= np.maximum(np.linalg.norm(m, axis=1, keepdims=True), 1e-12)
    for k in range(3):
        p, q, r = X[G[:, k]], X[G[:, (k + 1) % 3]], X[G[:, (k + 2) % 3]]; u, v = q - p, r - p; g = np.arccos(np.clip((u * v).sum(1) / np.maximum(np.linalg.norm(u, axis=1) * np.linalg.norm(v, axis=1), 1e-12), -1, 1)); np.add.at(o, G[:, k], m * g[:, None])
    return o / np.maximum(np.linalg.norm(o, axis=1, keepdims=True), 1e-12)
NG = [k + s for s in ('Thumb', 'Index', 'Middle', 'Ring', 'Pinky') for k in ('LeftHand', 'RightHand')]
def vung(P, W, U):
    """0..1 cho từng đỉnh: da tay, da chân, vải (thân, tay áo)."""
    c = mau(U); tim = (c[:, 2] > c[:, 1] + 22) & (c[:, 0] > c[:, 1]); tay = W[:, cot('LeftArm', 'LeftForeArm', 'RightArm', 'RightForeArm')].sum(1); ban = W[:, cot('LeftHand', 'RightHand')].sum(1); ngon = W[:, cot(*[k + '*' for k in NG])].sum(1); chan = W[:, cot('LeftUpLeg', 'RightUpLeg', 'LeftLeg', 'RightLeg')].sum(1)
    return dict(tay=(tay + ban > .5) & ~tim, ngon=ngon > .4, chan=(chan > .55) & ~tim & (P[:, 1] < .475) & (P[:, 1] > .095), vai=tim & (P[:, 1] > .62), vay=tim & (P[:, 1] <= .62))

# ---- 0. dọn ảnh da: viền kem, vệt tối lem quanh gấu tay áo và đốm nhỏ ở eo lấy lại màu của vải hoặc da gần nhất (theo khoảng cách 3D)
def don_anh():
    import cv2
    im = j['images'][j['textures'][j['materials'][mt]['pbrMetallicRoughness']['baseColorTexture']['index']]['extensions']['EXT_texture_webp']['source']]['bufferView']; v = j['bufferViews'][im]; a = np.asarray(Image.open(io.BytesIO(B[v.get('byteOffset', 0):][:v['byteLength']])).convert('RGB')).copy(); S = a.shape[0]
    y, x, X, T, M = [], [], [], [], []; tay = W[:, cot('LeftArm', 'RightArm')].sum(1); than = W[:, cot('Hips', 'Spine', 'Spine1', 'Spine2')].sum(1)
    for t in F:  # điểm ảnh của từng tam giác, kèm vị trí 3D
        if tay[t].mean() < .15 and not (than[t].mean() > .5 and .6 < P[t, 1].mean() < .74): continue
        q = U[t] * S - .5; lo, hi = np.floor(q.min(0)).astype(int), np.ceil(q.max(0)).astype(int); gx, gy = np.meshgrid(np.arange(lo[0], hi[0] + 1), np.arange(lo[1], hi[1] + 1)); D = np.stack([q[1] - q[0], q[2] - q[0]], 1); dt = np.linalg.det(D)
        if abs(dt) < 1e-9: continue
        bc = np.linalg.solve(D, np.stack([gx.ravel() - q[0, 0], gy.ravel() - q[0, 1]])); bc = np.stack([1 - bc.sum(0), *bc]); k = (bc > -.35 / max(abs(dt) ** .5, 1)).all(0); y.append(gy.ravel()[k]); x.append(gx.ravel()[k]); X.append(bc[:, k].T @ P[t]); T.append(np.full(k.sum(), tay[t].mean())); s = 'Left' if P[t, 0].mean() > 0 else 'Right'; v_ = J[s + 'ForeArm'] - J[s + 'Arm']; m = np.cross(P[t[1]] - P[t[0]], P[t[2]] - P[t[0]]); M.append(np.full(k.sum(), m @ v_ / max(np.linalg.norm(m) * np.linalg.norm(v_), 1e-12)))
    y, x, X, T, M = map(np.concatenate, (y, x, X, T, M)); k = (y >= 0) & (y < S) & (x >= 0) & (x < S); y, x, X, T, M = y[k], x[k], X[k], T[k], M[k]; c = a[y, x].astype(int)
    tim = (c[:, 2] > c[:, 1] + 30) & (c[:, 2] > c[:, 0] + 6) & (c[:, 0] > 70); da = (c[:, 0] > 236) & (abs(c[:, 1] - 203) < 14) & (abs(c[:, 2] - 174) < 16); ban = np.zeros((S, S), np.uint8); ban[y[~tim & ~da], x[~tim & ~da]] = 1; ban = cv2.dilate(ban, np.ones((5, 5), np.uint8))[y, x] > 0
    dai = X[:, 1]; o_tay = (T > .15) & (dai > .7) & (dai < .81) & (X[:, 2] < .022); mep = o_tay & (M > .5) & (dai > .715); tr, rr = np.zeros(len(X)), np.zeros(len(X))
    for s in ('Left', 'Right'): g_ = (X[:, 0] > 0) == (s == 'Left'); ax = J[s + 'ForeArm'] - J[s + 'Arm']; L_ = np.linalg.norm(ax); q_ = X[g_] - J[s + 'Arm']; t_ = q_ @ ax / L_ ** 2; tr[g_] = t_; rr[g_] = np.linalg.norm(q_ - t_[:, None] * ax, axis=1)
    la_vai = (rr > .0315) | (tr < .27); vung = o_tay & (ban | (da & la_vai)) | mep  # z < .022: chừa đuôi nơ; mep: mặt dưới gấu tay áo là vải
    eo = (T < .15) & ~tim; dom = np.zeros((S, S), np.uint8); dom[y[eo], x[eo]] = 1; n_, l, st, _ = cv2.connectedComponentsWithStats(dom); eo &= st[l[y, x], 4] < 90
    ro = ~ban & (T > .1) & ~mep; sv, sd = ro & tim, ro & da & ~la_vai; gan = lambda z, q, n_: cKDTree(X[z]).query(X[q], n_); dv, iv = gan(sv, vung, 12); dd, id_ = gan(sd, vung, 12)
    ma = (dd.mean(1) < dv.mean(1)) & ~mep[vung] & ~la_vai[vung]; a[y[vung], x[vung]] = np.where(ma[:, None], np.median(c[sd][id_], 1), np.median(c[sv][iv], 1)).round().astype(np.uint8)
    dt = cKDTree(X[tim & (T < .15)]); _, i = dt.query(X[eo], 12); a[y[eo], x[eo]] = np.median(c[tim & (T < .15)][i], 1).astype(np.uint8); print('dọn ảnh da:', int(vung.sum()), 'điểm tay áo,', int(eo.sum()), 'điểm eo'); g = io.BytesIO(); Image.fromarray(a).save(g, 'WEBP', quality=93, method=6); return im, g.getvalue()
ANH = don_anh()

# ---- 1. làm trơn nhẹ da tay, da chân (Taubin: bớt gồ ghề, không teo), rồi chia cạnh dài theo mặt cong
def tron(P, F, chon, lan):
    h = han(P); m = h.max() + 1; X = np.zeros((m, 3)); X[h] = P; G = h[F]; e = np.unique(np.sort(np.r_[G[:, :2], G[:, 1:], G[:, ::2]], 1), axis=0); e = e[e[:, 0] != e[:, 1]]; M = coo_matrix((np.ones(2 * len(e)), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (m, m)).tocsr(); M = diags(1 / np.maximum(np.asarray(M.sum(1)).ravel(), 1)) @ M
    c = np.ones(m); np.minimum.at(c, h, chon.astype(float)); c = np.minimum(c, np.asarray(M @ c).ravel() ** 2)[:, None]
    for _ in range(lan):
        for l in (.5, -.52): X = X + l * c * (M @ X - X)
    return X[h]
v = vung(P, W, U); P0 = P.copy(); P = tron(P, F, (v['tay'] & ~v['ngon']) | v['chan'], 4)
for _ in range(2):
    v = vung(P, W, U); h = han(P); X = np.zeros((h.max() + 1, 3)); X[h] = P; NX = phap(X, h[F]); han_muc = np.where(v['tay'] & ~v['ngon'], CANH['tay'], np.where(v['chan'], CANH['chan'], np.where(v['vai'], CANH['than'], np.where(v['vay'], CANH['vay'], 9.))))
    mh = np.full(len(X), 9.); np.minimum.at(mh, h, han_muc); G = h[F]; moi = {}; them = [[], [], [], []]; dinh = len(P); FF = []
    def giua(p, q):
        """Đỉnh giữa cạnh p-q (theo đỉnh chưa hàn, nên đường ghép ảnh da giữ nguyên), None nếu cạnh đủ ngắn."""
        global dinh
        a, c = h[p], h[q]; l = np.linalg.norm(X[a] - X[c])
        if l <= max(mh[a], mh[c]) or a == c: return None
        k = (min(p, q), max(p, q))
        if k not in moi:
            if a > c: a, c = c, a
            d = X[c] - X[a]; t = (X[a] + X[c]) / 2 - ((d @ NX[a]) * NX[a] - (d @ NX[c]) * NX[c]) / 8 * .9; moi[k] = dinh; dinh += 1; them[0].append(t); them[1].append(N[p] + N[q]); them[2].append((U[p] + U[q]) / 2); them[3].append((W[p] + W[q]) / 2)
        return moi[k]
    for a, c, d in F.tolist():
        x, y, z = giua(a, c), giua(c, d), giua(d, a); s = (x is not None) + (y is not None) + (z is not None)
        if s == 0: FF.append((a, c, d)); continue
        if s == 3: FF += [(a, x, z), (x, c, y), (z, y, d), (x, y, z)]; continue
        while not (x is not None and (s == 1 or y is not None)): a, c, d, x, y, z = c, d, a, y, z, x
        if s == 1: FF += [(a, x, d), (x, c, d)]
        else: FF += [(x, c, y)] + ([(a, x, y), (a, y, d)] if np.linalg.norm(P[a] - P[d]) and np.linalg.norm(X[h[a]] - X[h[c]]) > 0 else [])
    if not moi: break
    P = np.r_[P, np.array(them[0])]; N = np.r_[N, np.array(them[1])]; N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9); U = np.r_[U, np.array(them[2])]; W = np.r_[W, np.array(them[3])]; F = np.array(FF)
v = vung(P, W, U); P = tron(P, F, (v['tay'] & ~v['ngon']) | v['chan'], 2)
def ong(P, chon, goc, truc, d0, d1, nut, K=3):
    """Khớp ống (tay, chân) vào mặt cong liên tục r(t, góc): spline bậc 3 dọc trục, vài sóng quanh trục; hai đầu nhạt dần về hình cũ."""
    x = truc / np.linalg.norm(truc); e1 = np.cross(x, [0, 0, 1.]) if abs(x[2]) < .9 else np.array([1., 0, 0]); e1 /= np.linalg.norm(e1); e2 = np.cross(x, e1); q = P - goc; t = (q @ x) / np.linalg.norm(truc); s = chon & (t > d0) & (t < d1)
    tam = np.array([[(q[s] @ e).min(), (q[s] @ e).max()] for e in (e1, e2)]).mean(1); a, c = q @ e1 - tam[0], q @ e2 - tam[1]; g = np.arctan2(c, a); ra = np.hypot(a, c); k = np.r_[[d0] * 3, np.linspace(d0, d1, nut), [d1] * 3]; m = len(k) - 4
    T = BSpline.design_matrix(np.clip(t[s], d0 + 1e-9, d1 - 1e-9), k, 3).toarray(); S = [np.ones(s.sum())] + [h(i * g[s]) for i in range(1, K + 1) for h in (np.cos, np.sin)]; M = np.concatenate([T * z[:, None] for z in S], 1); cs = np.linalg.solve(M.T @ M + 1e-3 * np.eye(M.shape[1]), M.T @ ra[s]); moi = M @ cs
    w = np.clip((t[s] - d0) / .1, 0, 1) * np.clip((d1 - t[s]) / .1, 0, 1); w = w * w * (3 - 2 * w); print('  khớp ống: lệch tb', np.abs(moi - ra[s]).mean().round(5)); rr = ra[s] * (1 - w) + moi * w; P = P.copy(); P[s] += ((rr - ra[s]) / np.maximum(ra[s], 1e-6))[:, None] * (a[s][:, None] * e1 + c[s][:, None] * e2); return P
for S in ('Left', 'Right'):
    P = ong(P, v['tay'] & ~v['ngon'] & (W[:, cot(S + 'Arm', S + 'ForeArm', S + 'Hand')].sum(1) > .5), J[S + 'Arm'], J[S + 'Hand'] - J[S + 'Arm'], .3, .86 if S == 'Left' else .97, 6)
    P = ong(P, v['chan'] & (W[:, cot(S + 'UpLeg', S + 'Leg')].sum(1) > .5), J[S + 'Foot'], np.array([0, .4, 0]) , .07, 1.03, 9)

# ---- 2. chỉnh tỉ lệ
v = vung(P, W, U); doi = np.zeros_like(P); tong = np.zeros(len(P))
def tam(P, chon, t, moc, e1, e2, rong):
    """Đường tâm của ống tay, chân theo tham số t."""
    o = []
    for q in moc:
        s = chon & (abs(t - q) < rong); o.append([(P[s] @ e).min() / 2 + (P[s] @ e).max() / 2 if s.sum() > 5 else np.nan for e in (e1, e2)])
    o = np.array(o); k = ~np.isnan(o[:, 0]); moc = np.asarray(moc)[k]; c = [np.polyfit(moc, o[k, i], min(3, len(moc) - 2)) for i in (0, 1)]; return lambda x: np.stack([np.polyval(q, np.clip(x, moc[0], moc[-1])) for q in c], 1)  # đường cong bậc 3 cho khỏi gợn
for S in ('Left', 'Right'):
    a, c, d = J[S + 'Arm'], J[S + 'ForeArm'], J[S + 'Hand']; x1 = c - a; L1 = np.linalg.norm(x1); x1 /= L1; x2 = d - c; L2 = np.linalg.norm(x2); x2 /= L2
    wa, wf, wh = W[:, cot(S + 'Arm')].sum(1), W[:, cot(S + 'ForeArm')].sum(1), W[:, cot(S + 'Hand')].sum(1)
    for w, g, x, L, u0, chon, moc in ((wa, a, x1, L1, 0, v['tay'] & (wa > .5), np.arange(.55, 1.06, .1)), (wf + wh, c, x2, L2, 1, v['tay'] & (wf > .5), np.arange(-.05, .95, .1))):
        t = (P - g) @ x / L; e1 = np.cross(x, [0, 0, 1.]); e1 /= np.linalg.norm(e1); e2 = np.cross(x, e1); q = tam(P, chon, t, moc, e1, e2, .09)(t); r = np.stack([P @ e1, P @ e2], 1) - q; k = f(u0 + t, TAY) - 1; doi += (w * k)[:, None] * (r[:, :1] * e1 + r[:, 1:] * e2); tong += w
    # lòng bàn tay: hẹp lại quanh đường cổ tay - ngón giữa; ngón: thon quanh xương từng đốt
    m_ = J[S + 'HandMiddle1'] - d; Lm = np.linalg.norm(m_); m_ /= Lm; r = P - d; tm = r @ m_; r = r - tm[:, None] * m_; giua_ = (J[S + 'HandIndex1'] + J[S + 'HandPinky1']) / 2 - d; giua_ = giua_ - (giua_ @ m_) * m_; r = r - np.clip(tm / Lm, 0, 1)[:, None] * giua_
    k = np.clip((tm / Lm + .05) / .3, 0, 1); k = k * k * (3 - 2 * k); rong = np.interp(k, [0, 1], [.9, LONG]); doi += (wh * (rong - 1) - wh * np.clip((tm / Lm + .1) / .2, 0, 1) * (f(1 + (P - c) @ x2 / L2, TAY) - 1))[:, None] * r
    for g_ in [x for x in ten if x.startswith(S + 'Hand') and x[-1] in '123']:
        a_, b_ = J[g_], J[g_[:-1] + str(int(g_[-1]) + 1)]; x_ = b_ - a_; x_ /= np.linalg.norm(x_); r = P - a_; r = r - (r @ x_)[:, None] * x_; doi += (W[:, ten.index(g_)] * (NGON - 1))[:, None] * r
    # chân
    w = W[:, cot(S + 'UpLeg', S + 'Leg', S + 'Foot')].sum(1) * (~v['vay']); y = P[:, 1]; q = tam(P, v['chan'] & (w > .6), y, np.arange(.1, .46, .02), np.array([1., 0, 0]), np.array([0, 0, 1.]), .022)(y); doi[:, 0] += w * (f(y, CHAN_NGANG) - 1) * (P[:, 0] - q[:, 0]); doi[:, 2] += w * (f(y, CHAN_DAY) - 1) * (P[:, 2] - q[:, 1])
g = np.clip(1 - tong, 0, 1); y = P[:, 1]; cx = J['Hips'][0]; vay = v['vay'] & (tong < .3); doi[:, 0] += np.where(vay, f(y, VAY_NGANG) - 1, 0) * (P[:, 0] - cx) + np.where(y > .7, g * (f(y, VAI) - 1), 0) * (P[:, 0] - cx); doi[:, 2] += np.where(vay, f(y, VAY_DAY) - 1, 0) * (P[:, 2] - J['Hips'][2]); th = g * (v['vay'] | (y > .5)) * (y < .86); doi[:, 0] += th * (f(y, DAN_NGANG) - 1) * (P[:, 0] - cx); doi[:, 2] += th * (f(y, DAN_DAY) - 1) * (P[:, 2] - J['Hips'][2])
h = han(P); m = h.max() + 1; D = np.zeros((m, 3)); C = np.zeros(m); np.add.at(D, h, doi); np.add.at(C, h, 1); P = P + (D / C[:, None])[h]

# ---- 3. khuỷu, gối: chuyển trọng số thoải hơn để gập không gãy góc
for S in ('Left', 'Right'):
    for tr, duoi, cuoi, r in (('Arm', 'ForeArm', 'Hand', .026), ('UpLeg', 'Leg', 'Foot', .036)):
        i, k = ten.index(S + tr), ten.index(S + duoi); s = W[:, i] + W[:, k]; x = J[S + cuoi] - J[S + tr]; x /= np.linalg.norm(x); t = np.clip(((P - J[S + duoi]) @ x) / r * .5 + .5, 0, 1); t = t * t * (3 - 2 * t); gan = (abs((P - J[S + duoi]) @ x) < r * 1.6) & (s > .5) & ~v['vay']; W[gan, k] = (s * t)[gan]; W[gan, i] = (s * (1 - t))[gan]
h = han(P); X = np.zeros((h.max() + 1, 3)); X[h] = P; WX = np.zeros((len(X), W.shape[1])); C = np.zeros(len(X)); np.add.at(WX, h, W); np.add.at(C, h, 1); W = (WX / C[:, None])[h]

# ---- 4. pháp tuyến mới cho chỗ đã chỉnh, chỗ khác giữ
G = h[F]; NX = phap(X, G)[h]; v = vung(P, W, U); k = ((v['tay'] & ~v['ngon']) | v['chan']).astype(float); kx = np.ones(len(X)); np.minimum.at(kx, h, k); k = kx[h][:, None]; dung = (NX * N).sum(1, keepdims=True) > 0; k = k * dung; N = N * (1 - k) + NX * k; N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)

# ---- 5. ghi
o = np.argsort(-W, 1)[:, :4]; w4 = np.take_along_axis(W, o, 1); w4 /= w4.sum(1, keepdims=True); q = np.floor(w4 * 255).astype(int); du = 255 - q.sum(1); q[:, 0] += du
o = np.where(q > 0, o, 0); n4 = np.zeros((len(P), 4), 'i1'); n4[:, :3] = np.round(N * 127)
moi = {A['POSITION']: (P.astype('<f4'), None), A['NORMAL']: (n4, 4), A['TEXCOORD_0']: (U.astype('<f4'), None), A['JOINTS_0']: (o.astype('u1'), None), A['WEIGHTS_0']: (q.astype('u1'), None), pr['indices']: (F.astype('<u2' if len(P) < 65535 else '<u4').reshape(-1), None), sk['inverseBindMatrices']: (np.linalg.inv(BD).transpose(0, 2, 1).astype('<f4').reshape(-1, 16), None)}
dung_bv = {}
for i, a in enumerate(j['accessors']): dung_bv.setdefault(a['bufferView'], []).append(i)
ra = b''; ds = []; chuyen = {}
def ghi(k, **t):
    global ra
    ra += b'\0' * (-len(ra) % 4); ds.append(dict(buffer=0, byteOffset=len(ra), byteLength=len(k), **t)); ra += k; return len(ds) - 1
for i, bv in enumerate(j['bufferViews']):
    if any(a in moi for a in dung_bv.get(i, [])) and all(a in moi for a in dung_bv[i]): continue
    chuyen[i] = ghi(ANH[1] if i == ANH[0] else B[bv.get('byteOffset', 0):][:bv['byteLength']], **{k: x for k, x in bv.items() if k in ('byteStride', 'target')})
for i, a in enumerate(j['accessors']):
    if i in moi:
        d, s = moi[i]; a['bufferView'] = ghi(d.tobytes(), **({'byteStride': s} if s else {})); a.pop('byteOffset', None); a['count'] = len(d)
        if i == pr['indices']: a['componentType'] = 5123 if d.dtype.itemsize == 2 else 5125
        if 'min' in a: e = d.reshape(len(d), -1)[:, :3 if a['type'] == 'VEC3' else None]; a['min'], a['max'] = [float(x) for x in e.min(0)], [float(x) for x in e.max(0)]
    else: a['bufferView'] = chuyen[a['bufferView']]
for im in j['images']: im['bufferView'] = chuyen[im['bufferView']]
ra += b'\0' * (-len(ra) % 4); j['bufferViews'] = ds; j['buffers'][0]['byteLength'] = len(ra); j['asset'].setdefault('extras', {})['canDoi'] = 1; js = json.dumps(j, separators=(',', ':'), ensure_ascii=False).encode(); js += b' ' * (-len(js) % 4)
RA.write_bytes(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(ra)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(ra), 0x004E4942) + ra); print('đỉnh', len(P0), '->', len(P), 'tam giác', F0, '->', len(F), 'tệp', len(b), '->', RA.stat().st_size)
