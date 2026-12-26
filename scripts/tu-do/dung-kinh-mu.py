"""Kính gài trên mũ của Lan trong trận (3D): các món kính uốn theo mũ, càng ôm ra sau như cặp kính râm có sẵn.
Đọc site/lan.glb (đầu, kính râm có sẵn) và mau/deo/kinh-*.png. Ra: site/kinh-lan.glb, mỗi món một lưới mang đúng mã món, toạ độ cùng khung với lưới đầu;
đồng thời ghi scenes.extras.kinhMu vào lan.glb: các điểm màu của kính râm có sẵn, để game biết tam giác nào cần ẩn khi mang món khác.
Cần numpy, opencv, Pillow, trimesh, embreex, shapely, mapbox_earcut. Dùng: python3 scripts/tu-do/dung-kinh-mu.py, rồi node scripts/tai-nguyen.mjs
"""
import io, json, struct, sys
from pathlib import Path
import cv2, numpy as np, trimesh, mapbox_earcut
from PIL import Image
from shapely.geometry import Polygon, box
from shapely.ops import unary_union

GOC = Path(__file__).resolve().parents[2]; sys.path.insert(0, str(GOC / 'mau/dau-chung'))
from cauhinh import BU
sys.path.insert(0, str(Path(__file__).parent)); import kinh_mai, kinh_basic, gong_3d as G
LAN, RA = GOC / 'site/lan.glb', GOC / 'site/kinh-lan.glb'
# bề ngang, độ dẹt khi nhìn thẳng, mép dưới tròng, chỗ nối càng (tỷ lệ từ đỉnh xuống), màu càng (mặt ngoài, cạnh)
KINH = {'kinh-basic': (.124, .90, .9335, .18, (52, 53, 74), (30, 30, 44)), 'kinh-song': (.124, .88, .932, .42, (92, 190, 208), (24, 84, 116)), 'kinh-sao': (.127, .82, .932, .42, (46, 52, 92), (206, 150, 44)),
        'kinh-set': (.126, .90, .933, .25, (58, 50, 78), (120, 54, 190)), 'kinh-lua': (.129, .86, .932, .47, (226, 82, 28), (112, 28, 18)),
        'mu-hoang-hon': (.124, .94, .9335, .30, (236, 226, 208), (176, 160, 138)), 'kinh-vo-dich': (.126, .90, .9325, .30, (44, 56, 84), (26, 32, 50)), 'kinh-muc': (.126, .90, .9325, .30, (240, 236, 226), (92, 90, 88)), 'kinh-suong-nui': (.124, .92, .9365, .30, (62, 86, 110), (34, 48, 66)), 'kinh-canh-mai': (.130, .92, .9365, .24, (207, 96, 58), (112, 50, 32))}  # ba món World Tour
CT = {5120: np.int8, 5121: np.uint8, 5123: np.uint16, 5126: np.float32}
O, DAY, KHE = 512, .006, .0035  # cỡ một ô ảnh, bề dày gọng, khe hở với mũ


def doc_glb(p):
    b = p.read_bytes(); n = struct.unpack('<I', b[12:16])[0]; return json.loads(b[20:20 + n]), b[28 + n:]


def ghi_glb(p, j, B):
    js = json.dumps(j, separators=(',', ':'), ensure_ascii=False).encode(); js += b' ' * (-len(js) % 4); B = B + b'\0' * (-len(B) % 4)
    p.write_bytes(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(B)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(B), 0x004E4942) + B)


def lay(j, B, i):
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; t = np.dtype(CT[a['componentType']]); k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
    o = v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride') or k * t.itemsize; r = np.frombuffer(B, np.uint8, st * (a['count'] - 1) + k * t.itemsize, o)
    return np.lib.stride_tricks.as_strided(r, (a['count'], k * t.itemsize), (st, 1)).copy().view(t)


j, B = doc_glb(LAN); pr = next(q for q in j['meshes'][0]['primitives'] if j['materials'][q['material']]['name'] == 'dau')
P, U, F = lay(j, B, pr['attributes']['POSITION']).astype(float), lay(j, B, pr['attributes']['TEXCOORD_0']), lay(j, B, pr['indices']).reshape(-1, 3).astype(int)
# kính râm có sẵn: mỗi bộ phận tô một điểm màu duy nhất trên ảnh. Gọng 420 đỉnh, tròng 82, loá 8 (mau/dau-chung/xuat.py)
uv, ix, dem = np.unique(U, axis=0, return_inverse=True, return_counts=True); ix = ix.ravel(); tren = P[:, 1] > .925
mau = {n: next(q for q in np.flatnonzero(dem == sl) if tren[ix == q].all()) for n, sl in (('gong', 420), ('trong', 82), ('loa', 8))}
cu = np.isin(ix, list(mau.values())); gong = P[ix == mau['gong']]
CANG = {-1: gong[160:196].reshape(4, 9, 3), 1: gong[356:392].reshape(4, 9, 3)}
assert CANG[-1][..., 0].mean() < -.05 and CANG[1][..., 0].mean() > .05
Fd = F[~cu[F].any(1)]; dau = trimesh.Trimesh(P, Fd, process=False)


def mat_mu(x, y):
    """độ sâu mặt trước của đầu, mũ tại (x, y); ngoài bóng đầu thì rất xa"""
    z = np.full(len(x), -9.)
    for a in (-.002, 0, .002):
        for b in (-.002, 0, .002):
            l, r, _ = dau.ray.intersects_location(np.stack([x + a, y + b, np.full(len(x), .5)], 1), np.tile([0, 0, -1.], (len(x), 1)), multiple_hits=False); z[r] = np.maximum(z[r], l[:, 2])
    return z


def luoi(ds, dai):
    """đa giác -> lưới tam giác nhỏ: cắt theo lưới ô vuông rồi tam giác hoá từng ô, đỉnh chung nên không hở"""
    g = ds if hasattr(ds, 'geom_type') else Polygon(ds).buffer(0); g = max(g.geoms, key=lambda q: q.area) if g.geom_type == 'MultiPolygon' else g
    x0, y0, x1, y1 = g.bounds; V, F = [], []; tim = {}
    def dinh(p):
        k = (round(p[0] * 1e6), round(p[1] * 1e6))
        if k not in tim: tim[k] = len(V); V.append(p)
        return tim[k]
    nx, ny = int(np.ceil((x1 - x0) / dai)), int(np.ceil((y1 - y0) / dai)); xs, ys = np.linspace(x0, x1, nx + 1), np.linspace(y0, y1, ny + 1)
    for a in range(nx):
        for b in range(ny):
            q = g.intersection(box(xs[a], ys[b], xs[a + 1], ys[b + 1]))
            for r in getattr(q, 'geoms', [q]):
                if r.geom_type != 'Polygon' or r.area < 1e-10: continue
                d = np.array(r.exterior.coords)[:-1]; t = mapbox_earcut.triangulate_float64(d, np.array([len(d)], np.uint32)).reshape(-1, 3); m = [dinh(tuple(p)) for p in d]
                for f in t:
                    f = [m[k] for k in f]
                    if len(set(f)) == 3: F.append(f)
    V, F = np.array(V), np.array(F); p, q = V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]; s = p[:, 0] * q[:, 1] - p[:, 1] * q[:, 0]; F[s < 0] = F[s < 0][:, ::-1]; return V, F[np.abs(s) > 1e-12]


def hai_lop(ds, tron, khe, doi):
    """Lưới mặt trước. Món có tròng trong: gọng là hình bao khoét tròng (có mặt sau, có thành), tròng là một lớp mỏng riêng để nhìn xuyên thấy mắt. Trả về đỉnh, tam giác, số tam giác có mặt sau."""
    if not tron: V, F = luoi(doi(ds), .0125); return V, F, len(F)
    lo = [Polygon(doi(d)).buffer(0) for d in tron]; V, F = luoi(Polygon(doi(ds)).buffer(0).difference(unary_union(lo + [Polygon(doi(d)).buffer(0) for d in khe])), .0125); n = len(F)
    for g in lo: v, f = luoi(g, .0125); F = np.concatenate([F, f + len(V)]); V = np.concatenate([V, v])
    return V, F, n


def ap_mu(XY, day):
    """đặt sát mũ: thử nhiều độ ngả, lấy độ ngả hở ít nhất. Cong ngang theo trán mũ."""
    zm = mat_mu(XY[:, 0], XY[:, 1]); co = zm > -1; tot = None
    for nga in np.linspace(.2, 1.5, 27):
        for cong in np.linspace(2.5, 6.5, 9):
            m = -cong * XY[:, 0] ** 2 - nga * (XY[:, 1] - day); z0 = (zm[co] - m[co]).max() + KHE; ho = (z0 + m[co] - zm[co]).mean()
            if tot is None or ho < tot[0]: tot = (ho, nga, cong, z0)
    return tot


def dung_khoi(al, rong, day, noi, dai, trong_uv):
    """Kính có sẵn: gọng khối thật (gong_3d.py) uốn theo mặt mũ, càng đi theo càng của cặp kính râm có sẵn."""
    k, tr, bl, (y1, cao) = G.gong(al, rong, noi); V, N, D, F = k.xong(); dy = day + cao - y1; doi = lambda V: V + [0, dy, 0]; V = doi(V); vanh = V[abs(V[:, 2]) < .0016]
    ho, nga, cong, z0 = ap_mu(vanh[:, :2], day); z0 += .0010; Zf = lambda x, y: z0 - cong * x ** 2 - nga * (y - day); dZ = lambda x, y: (-2 * cong * x, np.full(len(x), -nga)); k2 = G.Khoi(); P, M = G.uon(V, N, Zf, dZ); k2.V, k2.N, k2.D, k2.F, k2.n = [P], [M], [D], [F], len(P)
    for sx in (-1, 1):
        x, y = bl[0], bl[1] + dy; dau, _ = G.uon(np.array([[sx * (x - .0002), y, 0], [sx * (x + .0022), y, -.0004], [sx * (x + .0034), y, -.0026]]), np.tile([0, 0, 1.], (3, 1)), Zf, dZ)
        c = CANG[sx].mean(0); c[:, 0] -= sx * np.array([0, 0, 0, 0, 0, 0, .001, .004, .010]); dau = dau[:2]; a, b = dau[1], c[4]; h = a + [sx * .0022, (b[1] - a[1]) * .25, (b[2] - a[2]) * .30]; t = np.linspace(.09, 1, 8)[:, None]  # vòng êm từ bản lề vào đường càng cũ, đuôi chìm vào tóc
        c = np.vstack([a * (1 - t) ** 2 + h * 2 * t * (1 - t) + b * t * t, c[5:]])
        G.cang(k2, dau, c, sx)
    V, N, D, F = k2.xong(); VV, NN, UU, FF = [V], [N], [G.dai_uv(N, D, dai)], [F]; n = len(V)
    for v, m, f, uv in tr: v, m = G.uon(doi(v), m, Zf, dZ); VV.append(v); NN.append(m); UU.append(trong_uv(uv)); FF.append(f + n); n += len(v)
    print('kinh-basic cao %.3f ngả %.2f cong %.1f hở trung bình %.4f, tam giác' % (cao, nga, cong, ho), sum(map(len, FF))); return np.concatenate(VV), np.concatenate(NN), np.concatenate(UU), np.concatenate(FF)


HANG = len(KINH) // 3 + 1; anh = Image.new('RGB', (O * 3, O // 2 * HANG), (30, 30, 44)); tam = np.asarray(anh).copy().astype(np.float32); W_, H_ = O * 3, O // 2 * HANG; trong = np.full((H_, W_), 255, np.float32); hinh = []; o_mau = {}
for i, (ten, (rong, dep, day, noi, ngoai, canh)) in enumerate(KINH.items()):
    if ten == 'kinh-basic' and 'lan' in kinh_basic.KIEU: noi, ngoai, canh = (kinh_basic.KIEU['lan'][n] for n in ('noi', 'ngoai', 'canh'))
    k = Image.open(kinh_mai.anh(ten, 'lan')).convert('RGBA'); k = k.resize((O - 16, round((O - 16) * k.height / k.width)), Image.LANCZOS); a = np.asarray(k).astype(np.float32); al = (a[..., 3] > 128).astype(np.uint8); rieng = kinh_basic.dung_goc(ten, 'lan')
    if rieng:  # gọng khối thật, tròng trong một phần
        assert i == 0; dai = G.ve_dai(tam, O + 20, 3 * (O // 2) + 20); mt, at_ = G.ve_trong(); h, w = at_.shape; tam[:O // 2, :O] = (238, 246, 255); tam[8:8 + h, 8:8 + w] = mt; trong[8:8 + h, 8:8 + w] = at_; chia = np.array([W_, H_])
        hinh.append((ten, *dung_khoi(a[..., 3], rong, day, noi, lambda s, D: dai(s, D) / chia, lambda uv: (uv * [w - 4, h - 4] + 10) / chia))); continue
    rieng = kinh_mai.tron_trong(ten); tron, khe = [], []
    if rieng: al, tron, khe = kinh_mai.tach_trong(a[..., 3])  # gọng mảnh, tròng trong một phần
    # kéo màu mép ra ngoài để viền không dính nền
    rgb = a[..., :3].copy()
    tr = cv2.erode((al if rieng else a[..., 3] > 235).astype(np.uint8), np.ones((3, 3), np.uint8)); _, nh = cv2.distanceTransformWithLabels(1 - tr, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); ys, xs = np.where(tr > 0); bang = np.zeros((nh.max() + 1, 3), np.float32); bang[nh[ys, xs]] = rgb[ys, xs]; rgb = np.where((tr > 0)[..., None], rgb, bang[nh])
    ox, oy = (i % 3) * O + 8, (i // 3) * (O // 2) + 6; h, w = al.shape; assert h + 12 <= O // 2; tam[oy:oy + h, ox:ox + w] = rgb
    if tron: m_ = np.zeros((h, w), np.uint8); cv2.fillPoly(m_, [np.int32(np.round(d)) for d in tron], 1); trong[oy:oy + h, ox:ox + w] = np.where(cv2.dilate(m_, np.ones((3, 3), np.uint8)) > 0, a[..., 3], 255)
    for n, m in (('ngoai', ngoai), ('canh', canh)): c = (O * 2 + 20 + i % 5 * 70 + (0 if n == 'ngoai' else 34), O // 2 * HANG - 90 + i // 5 * 50); o_mau[ten, n] = c; tam[c[1] - 14:c[1] + 14, c[0] - 14:c[0] + 14] = m
    ds = max(cv2.findContours(cv2.copyMakeBorder(al, 1, 1, 1, 1, cv2.BORDER_CONSTANT), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], key=cv2.contourArea); ds = cv2.approxPolyDP(ds, .9, True)[:, 0].astype(float) - .5
    ty = rong / w; V2, F2, sau_ = hai_lop(ds, tron, khe, lambda d: np.stack([(d[:, 0] - w / 2) * ty, -d[:, 1] * ty * dep], 1)); V2[:, 1] += day - V2[:, 1].min(); dinh_ = V2[:, 1].max(); cao = dinh_ - day
    uvm = np.stack([(V2[:, 0] / ty + w / 2 + ox) / W_, ((dinh_ - V2[:, 1]) / ty / dep + oy) / H_], 1)
    # đặt sát mũ: thử nhiều độ ngả, lấy độ ngả hở ít nhất. Cong ngang theo trán mũ.
    zm = mat_mu(V2[:, 0], V2[:, 1]); co = zm > -1; tot = None
    for nga in np.linspace(.2, 1.5, 27):
        for cong in np.linspace(2.5, 6.5, 9):
            m = -cong * V2[:, 0] ** 2 - nga * (V2[:, 1] - day); z0 = (zm[co] - m[co]).max() + KHE; ho = (z0 + m[co] - zm[co]).mean()
            if tot is None or ho < tot[0]: tot = (ho, nga, cong, z0)
    ho, nga, cong, z0 = tot; Zf = lambda x, y: z0 - cong * x ** 2 - nga * (y - day); print(ten, 'cao %.3f ngả %.2f cong %.1f hở trung bình %.4f, tam giác' % (cao, nga, cong, ho), end=' ')
    n0 = len(V2); truoc = np.column_stack([V2, Zf(V2[:, 0], V2[:, 1])]); nn = np.column_stack([2 * cong * V2[:, 0], np.full(n0, nga), np.ones(n0)]); nn /= np.linalg.norm(nn, axis=1, keepdims=True); sau = truoc - nn * (.0035 if rieng else DAY); nt = nn * .5 + np.array([0, .10, .5]); nt /= np.linalg.norm(nt, axis=1, keepdims=True)
    c_uv = lambda n: np.array([o_mau[ten, n][0] / W_, o_mau[ten, n][1] / H_]); VV, NN, UU, FF = [truoc, sau], [nt, -nn], [uvm, np.tile(c_uv('canh'), (n0, 1))], [F2, F2[:sau_, ::-1] + n0]; dau_ = 2 * n0
    # thành quanh mép
    G2 = F2[:sau_]; e = np.concatenate([G2[:, [0, 1]], G2[:, [1, 2]], G2[:, [2, 0]]]); s = np.sort(e, 1); _, iv, c = np.unique(s, axis=0, return_inverse=True, return_counts=True); mep = e[c[iv.ravel()] == 1]
    for a_, b_ in mep:
        q = np.stack([truoc[a_], truoc[b_], sau[a_], sau[b_]]); nw = np.cross(q[1] - q[0], q[2] - q[0]); nw = -nw / (np.linalg.norm(nw) + 1e-12); f = np.array([[0, 2, 1], [1, 2, 3]]); nw = nw if np.dot(np.cross(q[2] - q[0], q[1] - q[0]), nw) > 0 else -nw
        VV.append(q); NN.append(np.tile(nw * .6 + [0, .1, .4], (4, 1))); UU.append(np.tile(c_uv('canh'), (4, 1))); FF.append(f + dau_); dau_ += 4
    # càng: theo càng của kính râm có sẵn, đoạn đầu nối về bản lề của món này
    for sx in (-1, 1):
        R = CANG[sx]; tim_ = R.mean(0); yb = dinh_ - noi * cao; g = np.abs(V2[:, 1] - yb) < .004; xb = sx * (np.abs(V2[g, 0]).max() - .003); bl = np.array([xb, yb, Zf(np.array(xb), np.array(yb)) - DAY * .6]); t = np.clip(1 - np.arange(9) / 4., 0, 1)[:, None] ** 1.5; R = R + (bl - tim_[0]) * t; tam_c = R.mean(0); lun = np.array([1, 1, 1, 1, 1, 1, .92, .7, .35])[:, None]; R = tam_c + (R - tam_c) * lun; R[:, :, 0] -= sx * np.array([0, 0, 0, 0, 0, 0, .001, .004, .010]); tam_c = R.mean(0)  # đuôi càng thon lại, chìm vào tóc
        for a_ in range(4):
            p, q = R[a_], R[(a_ + 1) % 4]; ho_ = ((p + q) / 2 - tam_c); hg = ho_.mean(0); ngoai_ = abs(hg[0]) > abs(hg[1]) and hg[0] * sx > 0
            v = np.concatenate([p, q]); nv = np.concatenate([ho_, ho_]); nv /= np.linalg.norm(nv, axis=1, keepdims=True) + 1e-12; f = np.array([[x, x + 9, x + 1] for x in range(8)] + [[x + 1, x + 9, x + 10] for x in range(8)]); s = np.einsum('ij,ij->i', np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]), nv[f].mean(1)); f[s < 0] = f[s < 0][:, ::-1]
            VV.append(v); NN.append(nv * .5 + [0, .12, .1]); UU.append(np.tile(c_uv('ngoai' if ngoai_ else 'canh'), (18, 1))); FF.append(f + dau_); dau_ += 18
    V, N, T, Fa = np.concatenate(VV), np.concatenate(NN), np.concatenate(UU), np.concatenate(FF); N /= np.linalg.norm(N, axis=1, keepdims=True); print(len(Fa)); hinh.append((ten, V, N, T, Fa))

tam = np.clip(BU(tam), 0, 255).astype(np.uint8); tam = Image.fromarray(np.dstack([tam, trong.astype(np.uint8)]) if trong.min() < 255 else tam); f = io.BytesIO(); tam.save(f, 'WEBP', quality=88, method=6, exact=True); blob = b''; bv, ac = [], []
def cho(d, target=None):
    global blob; blob += b'\0' * (-len(blob) % 4); v = {'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(d)}; v.update({'target': target} if target else {}); blob += d; bv.append(v); return len(bv) - 1
def acc(x, ct, ty, target=34962, mm=False, norm=False):
    a = {'bufferView': cho(x.tobytes(), target), 'componentType': ct, 'count': len(x), 'type': ty}; a.update({'min': x.min(0).tolist(), 'max': x.max(0).tolist()} if mm else {}); a.update({'normalized': True} if norm else {}); ac.append(a); return len(ac) - 1
ms = []
for ten, V, N, T, Fa in hinh:
    n8 = np.zeros((len(N), 4), np.int8); n8[:, :3] = np.round(N * 127); an = acc(n8, 5120, 'VEC3', norm=True); bv[-1]['byteStride'] = 4
    ms.append({'name': ten, 'primitives': [{'attributes': {'POSITION': acc(V.astype(np.float32), 5126, 'VEC3', mm=True), 'NORMAL': an, 'TEXCOORD_0': acc(T.astype(np.float32), 5126, 'VEC2')}, 'indices': acc(Fa.astype(np.uint16).reshape(-1), 5123, 'SCALAR', 34963), 'material': 0}]})
im = cho(f.getvalue()); g = {'asset': {'version': '2.0', 'generator': 'dung-kinh-mu.py'}, 'extensionsUsed': ['EXT_texture_webp'], 'extensionsRequired': ['EXT_texture_webp'], 'scene': 0, 'scenes': [{'nodes': list(range(len(ms)))}], 'nodes': [{'name': m['name'], 'mesh': i} for i, m in enumerate(ms)], 'meshes': ms,
    'materials': [{'name': 'kinh', 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': .5}}], 'textures': [{'sampler': 0, 'extensions': {'EXT_texture_webp': {'source': 0}}}], 'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 33071, 'wrapT': 33071}], 'images': [{'mimeType': 'image/webp', 'bufferView': im}], 'accessors': ac, 'bufferViews': bv}
blob += b'\0' * (-len(blob) % 4); g['buffers'] = [{'byteLength': len(blob)}]; ghi_glb(RA, g, blob); print(RA.name, RA.stat().st_size, 'byte')
ex = j['scenes'][j.get('scene', 0)].setdefault('extras', {}); ex['kinhMu'] = [[round(float(c), 6) for c in uv[q]] for q in mau.values()]; ghi_glb(LAN, j, B); print('lan.glb kinhMu', ex['kinhMu'])
