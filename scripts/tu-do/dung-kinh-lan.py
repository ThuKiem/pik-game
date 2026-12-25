"""Kính Lan đeo trong trận (3D): năm món kính uốn theo mặt, đeo ở mắt, càng chạy ra tai. Mang món nào thì cặp kính râm có sẵn trên mũ ẩn đi (Trung 25/12).
Đọc site/lan.glb (đầu, kính râm có sẵn, mí mắt) và mau/deo/kinh-*.png. Ra: site/kinh-lan.glb, mỗi món một lưới mang đúng mã món, toạ độ cùng khung với lưới đầu;
đồng thời ghi scenes.extras.kinhMu vào lan.glb: các điểm màu của cặp kính râm có sẵn trên mũ, để game biết tam giác nào cần ẩn.
Cần numpy, opencv, Pillow, trimesh, embreex, shapely, mapbox_earcut. Dùng: python3 scripts/tu-do/dung-kinh-lan.py, rồi node scripts/tai-nguyen.mjs
"""
import io, json, struct, sys
from pathlib import Path
import cv2, numpy as np, trimesh, mapbox_earcut
from PIL import Image
from shapely.geometry import Polygon, box

GOC = Path(__file__).resolve().parents[2]; sys.path.insert(0, str(GOC / 'mau/dau-chung'))
from cauhinh import BU
LAN, RA = GOC / 'site/lan.glb', GOC / 'site/kinh-lan.glb'
# bề ngang so với khoảng cách hai mắt, độ dẹt, chỗ ngang tầm mắt và chỗ nối càng (tỷ lệ từ đỉnh xuống), màu càng (mặt ngoài, cạnh)
KINH = {'kinh-basic': (2.12, 1, .5, .18, (52, 53, 74), (30, 30, 44)), 'kinh-song': (2.12, 1, .5, .42, (92, 190, 208), (24, 84, 116)), 'kinh-sao': (2.2, .95, .54, .42, (46, 52, 92), (206, 150, 44)),
        'kinh-set': (2.14, 1, .44, .25, (58, 50, 78), (120, 54, 190)), 'kinh-lua': (2.2, 1, .62, .47, (226, 82, 28), (112, 28, 18))}
TAI_X, TAI_Y, TAI_Z = .0655, .888, -.012  # chỗ càng gác lên tai
VANH = .9005  # mép dưới vành mũ ở hai bên thái dương
CA_TOC = False  # True: kính nằm ngoài cả tóc mái
CT = {5120: np.int8, 5121: np.uint8, 5123: np.uint16, 5126: np.float32}
O, DAY, KHE = 384, .0045, .0025  # cỡ một ô ảnh, bề dày gọng, khe hở với mặt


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
cu = np.isin(ix, list(mau.values()))
# tâm hai mắt lấy từ xương mí mắt (mí khép cao khoảng .022, xương nằm ở mép trên)
sk = j['skins'][0]; ten_x = [j['nodes'][k]['name'] for k in sk['joints']]; a_ = j['accessors'][sk['inverseBindMatrices']]; v_ = j['bufferViews'][a_['bufferView']]
ib = np.frombuffer(B, np.float32, a_['count'] * 16, v_.get('byteOffset', 0) + a_.get('byteOffset', 0)).reshape(-1, 4, 4); MAT = np.array([-ib[ten_x.index(n)][3, :3] for n in ('mi0', 'mi1')]); KC = abs(MAT[1, 0] - MAT[0, 0]); GX, MY = MAT[:, 0].mean(), MAT[:, 1].mean() - .0105
# da mặt tách khỏi tóc và mũ theo màu trên ảnh dán: kính tựa vào da, tóc mái phủ tự nhiên lên gọng
im_ = j['bufferViews'][j['images'][j['textures'][j['materials'][pr['material']]['pbrMetallicRoughness']['baseColorTexture']['index']]['extensions']['EXT_texture_webp']['source']]['bufferView']]
anh_ = np.asarray(Image.open(io.BytesIO(B[im_.get('byteOffset', 0):im_.get('byteOffset', 0) + im_['byteLength']])).convert('RGB')).astype(int); tu = U[F].mean(1)
mt = anh_[(tu[:, 1] * anh_.shape[0]).astype(int).clip(0, anh_.shape[0] - 1), (tu[:, 0] * anh_.shape[1]).astype(int).clip(0, anh_.shape[1] - 1)]; tg = P[F].mean(1)
la_mat = ~cu[F].any(1) & (abs(tg[:, 1] - MY) < .05) & (tg[:, 2] < .072) & ~((mt[:, 0] > 225) & (mt[:, 2] > 225)) if CA_TOC else ~cu[F].any(1) & (mt[:, 0] > 170) & (mt[:, 0] - mt[:, 2] > 45)
dau = trimesh.Trimesh(P, F[la_mat], process=False)


def mat_da(x, y):
    """độ sâu mặt trước của mặt tại (x, y); ngoài khuôn mặt thì rất xa"""
    z = np.full(len(x), -9.)
    for a in (-.002, 0, .002):
        for b in (-.002, 0, .002):
            l, r, _ = dau.ray.intersects_location(np.stack([x + a, y + b, np.full(len(x), .5)], 1), np.tile([0, 0, -1.], (len(x), 1)), multiple_hits=False); z[r] = np.maximum(z[r], l[:, 2])
    return z


def ma(y, z):
    """nửa bề ngang của mặt tại (y, z), nhìn từ hai bên"""
    ra = {}
    for sx in (-1, 1):
        l, r, _ = dau.ray.intersects_location(np.stack([np.full(len(y), sx * .5), y, z], 1), np.tile([-sx, 0, 0.], (len(y), 1)), multiple_hits=False); w = np.full(len(y), .05); w[r] = abs(l[:, 0] - GX); ra[sx] = w
    return ra


def luoi(ds, dai):
    """đa giác -> lưới tam giác nhỏ: cắt theo lưới ô vuông rồi tam giác hoá từng ô, đỉnh chung nên không hở"""
    g = Polygon(ds).buffer(0); g = max(g.geoms, key=lambda q: q.area) if g.geom_type == 'MultiPolygon' else g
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


anh = Image.new('RGB', (O * 3, O), (30, 30, 44)); tam = np.asarray(anh).copy().astype(np.float32); W_, H_ = O * 3, O; hinh = []; o_mau = {}
for i, (ten, (tl, dep, giua, noi, ngoai, canh)) in enumerate(KINH.items()):
    rong = KC * tl
    k = Image.open(GOC / f'mau/deo/{ten}.png').convert('RGBA'); k = k.resize((O - 16, round((O - 16) * k.height / k.width)), Image.LANCZOS); a = np.asarray(k).astype(np.float32); al = (a[..., 3] > 128).astype(np.uint8)
    # kéo màu mép ra ngoài để viền không dính nền
    rgb = a[..., :3].copy()
    tr = cv2.erode((a[..., 3] > 235).astype(np.uint8), np.ones((3, 3), np.uint8)); _, nh = cv2.distanceTransformWithLabels(1 - tr, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); ys, xs = np.where(tr > 0); bang = np.zeros((nh.max() + 1, 3), np.float32); bang[nh[ys, xs]] = rgb[ys, xs]; rgb = np.where((tr > 0)[..., None], rgb, bang[nh])
    ox, oy = (i % 3) * O + 8, (i // 3) * (O // 2) + 6; h, w = al.shape; assert h + 12 <= O // 2; tam[oy:oy + h, ox:ox + w] = rgb
    for n, m in (('ngoai', ngoai), ('canh', canh)): c = (O * 2 + 20 + i * 70 + (0 if n == 'ngoai' else 34), O // 2 + 150); o_mau[ten, n] = c; tam[c[1] - 14:c[1] + 14, c[0] - 14:c[0] + 14] = m
    ds = max(cv2.findContours(cv2.copyMakeBorder(al, 1, 1, 1, 1, cv2.BORDER_CONSTANT), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], key=cv2.contourArea); ds = cv2.approxPolyDP(ds, .9, True)[:, 0].astype(float) - .5
    ty = rong / w; V2, F2 = luoi(np.stack([(ds[:, 0] - w / 2) * ty, -ds[:, 1] * ty * dep], 1), .0125); cao = np.ptp(V2[:, 1]); V2[:, 1] += MY + giua * cao - V2[:, 1].max(); V2[:, 0] += GX; dinh_ = V2[:, 1].max(); day = dinh_ - cao
    uvm = np.stack([((V2[:, 0] - GX) / ty + w / 2 + ox) / W_, ((dinh_ - V2[:, 1]) / ty / dep + oy) / H_], 1)
    cham = (V2[:, 1] > VANH) & (ten == 'kinh-lua'); V2[cham, 1] = VANH + (V2[cham, 1] - VANH) * .25  # ngọn lửa hai bên thu lại, không chọc qua vành mũ
    # đặt sát mặt: thử vài độ cong, lấy độ cong hở ít nhất; hơi ngả theo mặt
    zm = mat_da(V2[:, 0], V2[:, 1]); co = zm > -1; tot = None
    for nga in (0., .06, .12):
        for cong in np.linspace(2, 6, 9):
            m = -cong * (V2[:, 0] - GX) ** 2 - nga * (V2[:, 1] - day); z0 = (zm[co] - m[co]).max() + KHE; ho = (z0 + m[co] - zm[co]).mean()
            if tot is None or ho < tot[0]: tot = (ho, nga, cong, z0)
    ho, nga, cong, z0 = tot; Zf = lambda x, y: z0 - cong * (x - GX) ** 2 - nga * (y - day); print(ten, 'cao %.3f ngả %.2f cong %.1f hở trung bình %.4f, tam giác' % (cao, nga, cong, ho), end=' ')
    n0 = len(V2); truoc = np.column_stack([V2, Zf(V2[:, 0], V2[:, 1])]); nn = np.column_stack([2 * cong * (V2[:, 0] - GX), np.full(n0, nga), np.ones(n0)]); nn /= np.linalg.norm(nn, axis=1, keepdims=True); sau = truoc - nn * DAY; nt = nn * .5 + np.array([0, .10, .5]); nt /= np.linalg.norm(nt, axis=1, keepdims=True)
    c_uv = lambda n: np.array([o_mau[ten, n][0] / W_, o_mau[ten, n][1] / H_]); VV, NN, UU, FF = [truoc, sau], [nt, -nn], [uvm, np.tile(c_uv('canh'), (n0, 1))], [F2, F2[:, ::-1] + n0]; dau_ = 2 * n0
    # thành quanh mép
    e = np.concatenate([F2[:, [0, 1]], F2[:, [1, 2]], F2[:, [2, 0]]]); s = np.sort(e, 1); _, iv, c = np.unique(s, axis=0, return_inverse=True, return_counts=True); mep = e[c[iv.ravel()] == 1]
    for a_, b_ in mep:
        q = np.stack([truoc[a_], truoc[b_], sau[a_], sau[b_]]); nw = np.cross(q[1] - q[0], q[2] - q[0]); nw = -nw / (np.linalg.norm(nw) + 1e-12); f = np.array([[0, 2, 1], [1, 2, 3]]); nw = nw if np.dot(np.cross(q[2] - q[0], q[1] - q[0]), nw) > 0 else -nw
        VV.append(q); NN.append(np.tile(nw * .6 + [0, .1, .4], (4, 1))); UU.append(np.tile(c_uv('canh'), (4, 1))); FF.append(f + dau_); dau_ += 4
    # càng: từ bản lề chạy thẳng ra tai, ôm ngoài da, đuôi cụp xuống sau tai
    for sx in (-1, 1):
        yb = dinh_ - noi * cao; g = np.abs(V2[:, 1] - yb) < .004; xb = GX + sx * (np.abs(V2[g, 0] - GX).max() - .003); bl = np.array([xb, yb, Zf(np.array(xb), np.array(yb)) - DAY * .6]); t = np.linspace(0, 1, 9)
        zc = bl[2] + (TAI_Z - bl[2]) * t; yc = yb + (TAI_Y - yb) * np.clip(t / .8, 0, 1) - .012 * np.clip((t - .8) / .2, 0, 1); rc = np.maximum(ma(yc, zc)[sx] + .003, 0); rc = np.maximum(rc, np.interp(t, [0, 1], [abs(xb - GX), TAI_X])); rc[0] = abs(xb - GX)
        tam_c = np.stack([GX + sx * rc, yc, zc], 1); hd = np.array([0, .0021, 0]); nd = np.array([.0011, 0, 0]); R = np.stack([tam_c + hd + nd, tam_c - hd + nd, tam_c - hd - nd, tam_c + hd - nd])
        for a_ in range(4):
            p, q = R[a_], R[(a_ + 1) % 4]; ho_ = ((p + q) / 2 - tam_c); hg = ho_.mean(0); ngoai_ = a_ % 2 == 0 and hg[0] * sx > 0
            v = np.concatenate([p, q]); nv = np.concatenate([ho_, ho_]); nv /= np.linalg.norm(nv, axis=1, keepdims=True) + 1e-12; f = np.array([[x, x + 9, x + 1] for x in range(8)] + [[x + 1, x + 9, x + 10] for x in range(8)]); s = np.einsum('ij,ij->i', np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]), nv[f].mean(1)); f[s < 0] = f[s < 0][:, ::-1]
            VV.append(v); NN.append(nv * .5 + [0, .12, .1]); UU.append(np.tile(c_uv('ngoai' if ngoai_ else 'canh'), (18, 1))); FF.append(f + dau_); dau_ += 18
    V, N, T, Fa = np.concatenate(VV), np.concatenate(NN), np.concatenate(UU), np.concatenate(FF); N /= np.linalg.norm(N, axis=1, keepdims=True); print(len(Fa)); hinh.append((ten, V, N, T, Fa))

tam = Image.fromarray(np.clip(BU(tam), 0, 255).astype(np.uint8)); f = io.BytesIO(); tam.save(f, 'WEBP', quality=88, method=6); blob = b''; bv, ac = [], []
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
