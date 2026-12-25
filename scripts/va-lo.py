"""Vá lỗ thủng nhỏ trong lưới thân nhân vật (.glb): qua lỗ nhìn thấy mặt trong của nét viền nên hiện mảng đen (cổ áo Trung, vai Lan, gáy Hưng và Minh...).
Mỗi vòng cạnh hở nhỏ được lấp bằng các tam giác tổng diện tích bé nhất. Đỉnh ở miệng lỗ được chép thêm một bản, cùng lấy màu ở một điểm để không kéo lem ảnh da.
Ở lưới đầu chỉ bỏ vài mẩu tóc cụt nằm rời sau gáy (LON_ROI). Không đụng miệng cổ (nằm dưới đầu), xương, ảnh. Dùng: python3 scripts/va-lo.py [mã...]   Chạy lại lần nữa thì không còn gì để vá. Xong chạy lại scripts/tu-do/mat-na-vai.py."""
import importlib.util, io, json, sys
from collections import defaultdict
from pathlib import Path
import numpy as np
from PIL import Image
DAY = Path(__file__).resolve().parent; sp = importlib.util.spec_from_file_location('lau', DAY / 'lau-da.py'); lau = importlib.util.module_from_spec(sp); sp.loader.exec_module(lau); SITE = lau.SITE
KEYS = 'moon truu lyn su ian kens minh lan mrpick'.split(); LOAI = {5120: 'i1', 5121: 'u1', 5122: '<i2', 5123: '<u2', 5125: '<u4', 5126: '<f4'}; SO = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}


def lap(X):
    """Chia đa giác trong không gian thành tam giác, tổng diện tích bé nhất."""
    n = len(X); dt = lambda a, b, c: np.linalg.norm(np.cross(X[b] - X[a], X[c] - X[a])) / 2; G = np.zeros((n, n)); K = np.zeros((n, n), int)
    for d in range(2, n):
        for i in range(n - d):
            j = i + d; c = [G[i, k] + G[k, j] + dt(i, k, j) for k in range(i + 1, j)]; k = int(np.argmin(c)); G[i, j] = c[k]; K[i, j] = i + 1 + k
    ra, q = [], [(0, n - 1)]
    while q:
        i, j = q.pop()
        if j - i >= 2: k = K[i, j]; ra.append((i, k, j)); q += [(i, k), (k, j)]
    return ra


LON_ROI = {'lyn': ((-.034, .034), (.815, .843), (-.056, -.033)), 'ian': ((-.029, .029), (.844, .863), (-.041, -.026)), 'moon': ((-.027, -.007), (.824, .848), (-.020, -.002))}   # khung chứa mẩu tóc rời, theo chiều cao đầu


def bo_lon(ma):
    p = SITE / f'{ma}.glb'; j, b = lau.mo(p); khuc = [bytes(b[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]) for v in j['bufferViews']]
    dau = next(i for i, m in enumerate(j['materials']) if m['name'] == 'dau'); q = next(q for m in j['meshes'] for q in m['primitives'] if q['material'] == dau); P = mang(j, khuc, q['attributes']['POSITION']).astype(np.float64); I = mang(j, khuc, q['indices']).reshape(-1, 3).astype(int); P /= P[:, 1].max()
    _, w = np.unique(np.round(P, 5), axis=0, return_inverse=True); w = w.ravel(); cha = np.arange(w.max() + 1)
    def goc(x):
        while cha[x] != x: cha[x] = cha[cha[x]]; x = cha[x]
        return x
    for t in w[I]: cha[goc(t[0])] = goc(t[1]); cha[goc(t[1])] = goc(t[2])
    g = np.array([goc(x) for x in w]); k = np.array(LON_ROI[ma]); trong = ((P > k[:, 0]) & (P < k[:, 1])).all(1); bo = [r for r in np.unique(g) if trong[g == r].all()]; giu = ~np.isin(g[I[:, 0]], bo)
    if giu.all(): return
    a = j['accessors'][q['indices']]; khuc[a['bufferView']] = I[giu].astype(LOAI[a['componentType']]).tobytes(); a['count'] = int(giu.sum()) * 3; a.pop('byteOffset', None); lau.ghi(p, j, khuc); print(ma, 'bỏ', len(bo), 'mẩu tóc rời,', int((~giu).sum()), 'tam giác')


def mang(j, khuc, i):
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; t = np.dtype(LOAI[a['componentType']]); k = SO[a['type']]; s = v.get('byteStride') or t.itemsize * k; off = a.get('byteOffset', 0); d = np.frombuffer(khuc[a['bufferView']], np.uint8)
    r = np.stack([d[off + c:off + c + (a['count'] - 1) * s + 1:s] for c in range(t.itemsize * k)], 1).copy().view(t).reshape(a['count'], k); return r / np.iinfo(t).max if a.get('normalized') else r


def lam(ma):
    if ma in LON_ROI: bo_lon(ma)
    p = SITE / f'{ma}.glb'; j, b = lau.mo(p); khuc = [bytes(b[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]) for v in j['bufferViews']]
    dau = next(i for i, m in enumerate(j['materials']) if m['name'] == 'dau'); q = next(q for m in j['meshes'] for q in m['primitives'] if q['material'] != dau); A = j['accessors']
    doc = lambda i: mang(j, khuc, i)
    P = doc(q['attributes']['POSITION']).astype(np.float64); I = doc(q['indices']).reshape(-1, 3).astype(int); UV = doc(q['attributes']['TEXCOORD_0']).astype(np.float64); cao = max(doc(r['attributes']['POSITION'])[:, 1].max() for m in j['meshes'] for r in m['primitives'])
    anh = np.asarray(Image.open(io.BytesIO(khuc[j['images'][j['textures'][j['materials'][q['material']]['pbrMetallicRoughness']['baseColorTexture']['index']]['extensions']['EXT_texture_webp']['source']]['bufferView']])).convert('RGB')).astype(float)
    _, d1, w = np.unique(np.round(P, 5), axis=0, return_index=True, return_inverse=True); w = w.ravel(); W = w[I]; dem = defaultdict(int)
    for t in W:
        if len(set(t)) < 3: continue
        for a, c in ((0, 1), (1, 2), (2, 0)): dem[(t[a], t[c])] += 1
    tiep = defaultdict(list)
    for a, c in list(dem):
        tiep[c] += [a] * max(0, dem[(a, c)] - dem.get((c, a), 0))   # đi ngược chiều cạnh hở thì mặt vá cùng chiều với quanh nó
    cac_vong = []
    for s in list(tiep):   # tách các cạnh hở thành từng vòng đơn, kể cả khi hai lỗ chạm nhau ở một đỉnh
        while tiep[s]:
            duong = [s]
            while tiep[duong[-1]]:
                v = tiep[duong[-1]].pop()
                if v in duong: k = duong.index(v); cac_vong.append(duong[k:]); duong = duong[:k + 1]
                else: duong.append(v)
    them, chi, so = [], [], 0
    for vong in cac_vong:
        if not 3 <= len(vong) <= 30: continue
        X = P[d1[vong]]
        if np.ptp(X, 0).max() > .075 * cao: continue
        goc = [int(d1[v]) for v in vong]; mau = np.array([anh[int(UV[g, 1] % 1 * (anh.shape[0] - 1)), int(UV[g, 0] % 1 * (anh.shape[1] - 1))] for g in goc]); uv = goc[int(np.argmin(np.abs(mau - np.median(mau, 0)).sum(1)))]
        n0 = len(P) + len(them); them += [(g, uv) for g in goc]; chi += [(n0 + a, n0 + b_, n0 + c) for a, b_, c in lap(X)]; so += 1
    if not so: print(ma, 'không có lỗ'); return
    N = len(P); theo = defaultdict(list)
    for ten, i in q['attributes'].items(): theo[A[i]['bufferView']].append((ten, i))
    for bv, ds in theo.items():   # nối thêm cả hàng vào cuối, kể cả khi các thuộc tính nằm xen kẽ
        v = j['bufferViews'][bv]; a0 = A[ds[0][1]]; s = v.get('byteStride') or np.dtype(LOAI[a0['componentType']]).itemsize * SO[a0['type']]; dung = {i for m in j['meshes'] for r in m['primitives'] for i in [*r['attributes'].values(), r['indices']] if A[i]['bufferView'] == bv}
        assert dung == {i for _, i in ds}, 'lưới dùng chung vùng dữ liệu'
        d = khuc[bv]; d += b'\0' * (N * s - len(d)); hang = [d[k * s:(k + 1) * s] for k in range(N)]; moi = []
        for g, uv in them:
            h = bytearray(hang[g])
            for ten, i in ds:
                if ten.startswith('TEXCOORD'): o = A[i].get('byteOffset', 0); l = np.dtype(LOAI[A[i]['componentType']]).itemsize * 2; h[o:o + l] = hang[uv][o:o + l]
            moi.append(bytes(h))
        khuc[bv] = d[:N * s] + b''.join(moi)
        for _, i in ds: A[i]['count'] = N + len(them)
    a = A[q['indices']]; t = LOAI[a['componentType']]; assert N + len(them) < 65535 or t == '<u4'; m = np.concatenate([I.ravel(), np.array(chi).ravel()]); khuc[a['bufferView']] = m.astype(t).tobytes(); a['count'] = len(m); a.pop('byteOffset', None)
    lau.ghi(p, j, khuc); print(ma, 'vá', so, 'lỗ,', len(chi), 'tam giác,', len(them), 'đỉnh')


if __name__ == '__main__':
    for m in [x for x in sys.argv[1:] if x in KEYS] or KEYS: lam(m)
