"""Dựng lại mặt nạ vải áo, quần cho áo quần trong trận (site/neon/<mã>.mask.png, neon-v2.mjs) ở 1024 điểm, kín tới sát mép vải.
Mặt nạ cũ 512 điểm bỏ sót viền cổ, viền nách, gấu tay, dây rút nên mặc bộ mới vẫn lòi màu áo cũ. Cách làm: trải từng tam giác của lưới thân ra ảnh da,
điểm nào nằm trong vùng áo quần (theo chiều cao và xương) mà không phải màu da thì là vải; áo hay quần thì theo điểm gần nhất đã biết trong không gian.
R là áo, G là quần hoặc váy. Dùng: python3 scripts/tu-do/mat-na-vai.py [mã...] [--xem thư_mục]"""
import io, json, struct, sys
from pathlib import Path
import cv2, numpy as np
from PIL import Image
from scipy.spatial import cKDTree
GOC = Path(__file__).resolve().parents[2]; S = 2048
GAU = {'truu': .515, 'lyn': .53, 'ian': .56, 'kens': .493, 'minh': .518, 'lan': .556, 'su': .482, 'mrpick': .486}  # gấu áo (fits trong neon-v2.mjs)
KEYS = 'moon truu lyn su ian kens minh lan mrpick'.split()


def doc(ma):
    b = (GOC / f'site/{ma}.glb').read_bytes(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); o = 28 + n
    def acc(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[a['type']]; t = {5121: 'u1', 5123: '<u2', 5125: '<u4', 5126: '<f4', 5120: 'i1', 5122: '<i2'}[a['componentType']]
        w = np.dtype(t).itemsize * k; s = v.get('byteStride') or w; off = o + v.get('byteOffset', 0) + a.get('byteOffset', 0); r = np.frombuffer(b, np.uint8, (a['count'] - 1) * s + w, off)
        r = np.lib.stride_tricks.as_strided(r, (a['count'], w), (s, 1)).copy().view(t).reshape(a['count'], k).astype(np.float32 if 'f' in t or a.get('normalized') else np.int64); return r / np.iinfo(np.dtype(t)).max if a.get('normalized') else r
    dau = next(i for i, m in enumerate(j['materials']) if m['name'] == 'dau'); P = {p['material']: (p, m, k) for k, m in enumerate(j['meshes']) for p in m['primitives']}; p, _, km = P[1 - dau]; A = p['attributes']
    nut = next(x for x in j['nodes'] if x.get('mesh') == km); xuong = [j['nodes'][i]['name'].split(':')[-1].replace('mixamorig', '') for i in j['skins'][nut['skin']]['joints']]
    anh = lambda i: np.asarray(Image.open(io.BytesIO((lambda v: b[o + v.get('byteOffset', 0):o + v.get('byteOffset', 0) + v['byteLength']])(j['bufferViews'][j['images'][j['textures'][j['materials'][i]['pbrMetallicRoughness']['baseColorTexture']['index']]['extensions']['EXT_texture_webp']['source']]['bufferView']]))).convert('RGB'))
    cao = max(acc(q['attributes']['POSITION'])[:, 1].max() for q, _, _ in P.values())
    return dict(pos=acc(A['POSITION']) / cao, uv=acc(A['TEXCOORD_0']), ix=acc(p['indices']).reshape(-1, 3), sj=acc(A['JOINTS_0']), sw=acc(A['WEIGHTS_0']), xuong=xuong, than=anh(1 - dau), mat=anh(dau))


def trai(d):
    """Mỗi điểm ảnh da: thuộc tam giác nào, nằm ở đâu trên người."""
    tam = np.full((S, S), -1, np.int32); T = d['uv'][d['ix']]; T = (T - np.floor(T.min(1, keepdims=True) + 1e-4)) * S
    for i, t in enumerate(T): cv2.fillConvexPoly(tam, np.round(t * 16).astype(np.int32), i, lineType=cv2.LINE_8, shift=4)
    y, x = np.nonzero(tam >= 0); i = tam[y, x]; t = T[i]; p = np.stack([x + .5, y + .5], 1); a, b, c = t[:, 0], t[:, 1], t[:, 2]; D = (b[:, 1] - c[:, 1]) * (a[:, 0] - c[:, 0]) + (c[:, 0] - b[:, 0]) * (a[:, 1] - c[:, 1]); D = np.where(np.abs(D) < 1e-6, 1e-6, D)
    u = ((b[:, 1] - c[:, 1]) * (p[:, 0] - c[:, 0]) + (c[:, 0] - b[:, 0]) * (p[:, 1] - c[:, 1])) / D; v = ((c[:, 1] - a[:, 1]) * (p[:, 0] - c[:, 0]) + (a[:, 0] - c[:, 0]) * (p[:, 1] - c[:, 1])) / D; w = np.clip(np.stack([u, v, 1 - u - v], 1), 0, 1); w /= w.sum(1, keepdims=True)
    P = (d['pos'][d['ix'][i]] * w[..., None]).sum(1); return tam, y, x, P


def lam(ma, xem=None):
    d = doc(ma); tam, y, x, P = trai(d); a = d['than']; a = a if a.shape[0] == S else cv2.resize(a, (S, S), interpolation=cv2.INTER_AREA)
    cu = np.asarray(Image.open(GOC / f'site/neon/{ma}.mask.png').convert('RGB')); cu = cv2.resize(cu, (S, S), interpolation=cv2.INTER_LINEAR); r0, g0 = cu[y, x, 0] > 127, cu[y, x, 1] > 127
    # vùng xương được phép có áo quần: thân, vai, bắp tay, hông, đùi
    ten = np.array([1 if any(k in n for k in ('Spine', 'Shoulder', 'Hips', 'UpLeg')) or n.endswith('Arm') and 'Fore' not in n else 0 for n in d['xuong']], np.float32); nang = (ten[d['sj'].astype(int)] * d['sw']).sum(1) / np.maximum(d['sw'].sum(1), 1e-6); nw = nang[d['ix'][tam[y, x]]].mean(1)
    Y = P[:, 1]; ao0, ao1 = np.percentile(Y[r0], [.5, 99.7]); q0, q1 = np.percentile(Y[g0], [.3, 99.7]); h, s, v = [c.astype(np.float32) / 255 for c in cv2.split(cv2.cvtColor(a, cv2.COLOR_RGB2HSV_FULL))]
    m = cv2.cvtColor(d['mat'], cv2.COLOR_RGB2HSV_FULL).astype(np.float32) / 255; k = (m[..., 0] * 360 > 14) & (m[..., 0] * 360 < 34) & (m[..., 1] > .2) & (m[..., 1] < .62) & (m[..., 2] > .6); hd, sd, vd = [np.median(m[..., i][k]) for i in range(3)]
    H, Sa, Va = h[y, x], s[y, x], v[y, x]; da = (np.abs(H - hd) * 360 < 13) & (Sa > sd - .16) & (Sa < sd + .17) & (Va > vd - .30)
    cho = (nw > .5) & (Y > q0 - .006) & (Y < ao1 + .012); biet = r0 | g0; cay = cKDTree(P[biet][::3]); xa, gan = cay.query(P, distance_upper_bound=.022, workers=-1); gan_ = np.isfinite(xa)
    vai = np.zeros((S, S), np.uint8)
    if ma == 'moon':  # áo vàng viền cam sát da: chỉ da thật đều màu mới là da, và chỉ nhận vải ngay cạnh áo cũ
        da = (np.abs(H - hd) * 360 < 8) & (np.abs(Sa - sd) < .10) & (Va > vd - .10); gan_ = xa < .011
    bong = (H * 360 > 4) & (H * 360 < 36) & (Sa > .3) & (Sa < .62) & (Va < vd * .86) & (xa > (.0085 if ma == 'moon' else .003))   # bóng nâu trên da dưới mép áo, không phải vải
    vai[y, x] = (cho & ~da & ~bong & gan_) | (biet & ~(da & (Va > vd - .12))); phu = np.zeros((S, S), np.uint8); phu[y, x] = 1
    # vá lỗ nhỏ, bỏ đốm lẻ giữa da
    vai = cv2.morphologyEx(vai, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))) & phu; vai = cv2.morphologyEx(vai, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3)))
    if ma == 'moon': e = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n)); vai = cv2.dilate(cv2.morphologyEx(cv2.morphologyEx(vai, cv2.MORPH_CLOSE, e(17)), cv2.MORPH_OPEN, e(13)), e(5)) & phu
    n, nh, tk, _ = cv2.connectedComponentsWithStats(vai); lb = np.zeros(n); np.maximum.at(lb, nh[y, x], biet.astype(float)); sx = nh[y, x]; tb = np.bincount(sx, np.minimum(xa, .1), n) / np.maximum(np.bincount(sx, minlength=n), 1); vai[(lb[nh] == 0) & ((tk[nh, 4] < 400) | (tb[nh] > .005))] = 0
    n, nh, tk, _ = cv2.connectedComponentsWithStats((phu & (1 - vai)).astype(np.uint8)); lo = np.zeros((S, S), bool)   # lỗ nằm gọn giữa vải (đốm bóng, cúc áo): vá lại
    for i in range(1, n):
        if tk[i, 4] >= 1400: continue
        x0, y0, w0, h0 = tk[i, :4]; o = np.s_[max(0, y0 - 4):y0 + h0 + 4, max(0, x0 - 4):x0 + w0 + 4]; z = nh[o] == i; vong = (cv2.dilate(z.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0) & ~z
        trong = vong & (phu[o] > 0)
        if trong.any() and vai[o][trong].mean() > .86 and trong.sum() > vong.sum() * (.06 if tk[i, 4] < 90 else .35 if tk[i, 4] < 200 else .6): lo[o] |= z
    vai[lo] = 1; V = vai[y, x] > 0
    # vuốt trơn mép vải ngay trên người (qua cả chỗ nối các mảnh ảnh): lấy ý kiến đa số của các điểm da, vải chung quanh
    tatca = np.flatnonzero(cho); k3 = tatca[::4]; tay = np.array([n.endswith('Arm') for n in d['xuong']], np.float32); tay = ((tay[d['sj'].astype(int)] * d['sw']).sum(1))[d['ix'][tam[y, x]]].mean(1)
    if ma in ('moon', 'lan'): V &= (tay < .55) | r0 & (tay < .72)
    cay3 = cKDTree(P[k3]); bk = .0075 if ma in ('moon', 'lan') else .004; dv, da_ = cKDTree(P[tatca[V[tatca]]][::4]), cKDTree(P[tatca[~V[tatca]]][::4]); gd = tatca[(np.where(V[tatca], da_.query(P[tatca], distance_upper_bound=bk, workers=-1)[0], dv.query(P[tatca], distance_upper_bound=bk, workers=-1)[0]) < bk)]
    kc3, i3 = cay3.query(P[gd], k=48, distance_upper_bound=bk, workers=-1); co3 = np.isfinite(kc3); V[gd] = (np.where(co3, V[k3][np.minimum(i3, len(k3) - 1)], 0).sum(1) / np.maximum(co3.sum(1), 1)) > .5
    nhan = np.where(g0, 2, np.where(r0, 1, 0)); con = V & (nhan == 0); _, gi = cay.query(P[con], k=7, workers=-1); goc = np.where(g0, 2, 1)[biet][::3]; nhan[con] = np.where((goc[gi] == 2).mean(1) > .5, 2, 1)
    if ma == 'lan': tr = Sa < .16; nhan[V & tr & (Y < .572)] = 2; nhan[V & ~tr & (Y > .50)] = 1   # váy trắng, áo san hô và tím: viền trắng của áo nằm cao hơn cạp váy
    if ma in GAU:  # đường gấu áo: tìm độ cao tách áo với quần theo từng hướng quanh người rồi vuốt trơn, hết răng cưa và vệt chảy
        g = GAU[ma]; than = V & (nw > .5) & (np.abs(Y - g) < .045); o = ((np.arctan2(P[:, 0], P[:, 2] - np.median(P[than, 2])) / (2 * np.pi) % 1) * 40).astype(int) % 40; cao = np.linspace(g - .03, g + .025, 45); hem = np.full(40, g)
        for i in range(40):
            k = than & (o == i)
            if k.sum() > 200: yk, tren = Y[k], nhan[k] == 1; hem[i] = cao[np.argmax([(tren == (yk > c)).mean() for c in cao])]
        hem = np.median([np.roll(hem, q) for q in range(-3, 4)], 0); hem = np.mean([np.roll(hem, q) for q in (-1, 0, 0, 1)], 0); f = (np.arctan2(P[:, 0], P[:, 2] - np.median(P[than, 2])) / (2 * np.pi) % 1) * 40 - .5; hh = np.interp(f % 40, np.arange(41), np.r_[hem, hem[0]]); nhan[than] = np.where(Y[than] > hh[than], 1, 2)
    ra = np.zeros((S, S, 3), np.uint8); ra[y, x, 0] = V & (nhan == 1); ra[y, x, 1] = V & (nhan == 2)
    # loang ra ngoài mảnh ảnh để mép mảnh không lộ màu cũ
    _, nn = cv2.distanceTransformWithLabels(1 - phu, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); kc = cv2.distanceTransform(1 - phu, cv2.DIST_L2, 5); tra = np.zeros((nn.max() + 1, 3), np.uint8); tra[nn[y, x]] = ra[y, x]; ra = np.where((kc[..., None] > 0) & (kc[..., None] < 44), tra[nn], ra)
    o = cv2.resize(cv2.GaussianBlur(ra.astype(np.float32) * 255, (0, 0), 1.1), (1024, 1024), interpolation=cv2.INTER_AREA); o = np.clip((o - 127.5) * 1.5 + 127.5, 0, 255).astype(np.uint8); o[..., 2] = 0; p = GOC / f'site/neon/{ma}.mask.png'; Image.fromarray(o // 17 * 17).save(p, optimize=True)
    print(ma, 'vải cũ', int(biet.sum()), 'mới', int(V.sum()), p.stat().st_size // 1024, 'KB', 'áo', round(float(ao0), 3), round(float(ao1), 3), 'quần', round(float(q0), 3), round(float(q1), 3))
    if xem:
        z = a.copy(); z[ra[..., 0] > 0] = z[ra[..., 0] > 0] // 3 + np.array([170, 0, 0], np.uint8); z[ra[..., 1] > 0] = z[ra[..., 1] > 0] // 3 + np.array([0, 150, 0], np.uint8); Image.fromarray(np.concatenate([a, z], 1)).resize((2400, 1200)).save(Path(xem) / f'mn-{ma}.jpg')


if __name__ == '__main__':
    xem = sys.argv[sys.argv.index('--xem') + 1] if '--xem' in sys.argv else None
    for k in [x for x in sys.argv[1:] if x in KEYS] or KEYS: lam(k, xem)
