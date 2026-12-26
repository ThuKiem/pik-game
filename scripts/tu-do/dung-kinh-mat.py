"""Kính đeo trong trận (3D) cho tám nhân vật không có kính sẵn trên mũ: tròng tựa vào mặt, cong theo mặt, càng chạy ra tai.
Lan có kính gài trên mũ nên dùng riêng scripts/tu-do/dung-kinh-mu.py.
Đọc site/<mã>.glb (đầu, xương mí mắt) và mau/deo/*.png. Ra: site/kinh-<mã>.glb, mỗi món một lưới mang đúng mã món, toạ độ cùng khung với lưới đầu. Mr.Pick có sẵn gọng kính: ghi scenes.extras.kinhMu vào mrpick.glb để game ẩn gọng đó khi mang món khác (như Lan). Các <mã>.glb khác không đổi.
Cần numpy, opencv, Pillow, trimesh, embreex, shapely, mapbox_earcut. Dùng: python3 scripts/tu-do/dung-kinh-mat.py [mã ...], rồi node scripts/tai-nguyen.mjs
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
AI = sys.argv[1:] or ['moon', 'truu', 'lyn', 'su', 'ian', 'kens', 'minh', 'mrpick', 'camille', 'serene', 'ren', 'marcus', 'luiza']
# bề ngang so với khoảng cách hai mắt, độ dẹt, chỗ ngang tầm mắt và chỗ nối càng (tỷ lệ từ đỉnh xuống), màu càng (mặt ngoài, cạnh)
KINH = {'kinh-basic': (2.12, 1, .5, .18, (52, 53, 74), (30, 30, 44)), 'kinh-song': (2.12, 1, .5, .42, (92, 190, 208), (24, 84, 116)), 'kinh-sao': (2.2, .95, .54, .42, (46, 52, 92), (206, 150, 44)),
        'kinh-set': (2.14, 1, .44, .25, (58, 50, 78), (120, 54, 190)), 'kinh-lua': (2.2, 1, .62, .47, (226, 82, 28), (112, 28, 18)),
        'mu-hoang-hon': (2.12, 1, .5, .30, (236, 226, 208), (176, 160, 138)), 'kinh-vo-dich': (2.14, 1, .5, .30, (44, 56, 84), (26, 32, 50)), 'kinh-suong-nui': (1.92, 1, .5, .30, (62, 86, 110), (34, 48, 66)), 'kinh-canh-mai': (2.06, 1, .52, .24, (207, 96, 58), (112, 50, 32))}  # hai món World Tour. Bật bộ dự phòng thì thêm 'kinh-muc': (2.14, 1, .5, .30, (240, 236, 226), (92, 90, 88))
# chỉnh riêng từng người: ha hạ kính (tính theo khoảng cách hai mắt), nho thu bề ngang, ra đẩy kính ra trước
RIENG = {}
CT = {5120: np.int8, 5121: np.uint8, 5123: np.uint16, 5126: np.float32}
O, DAY, KHE = 512, .0045, .0025  # cỡ một ô ảnh, bề dày gọng, khe hở với mặt


def tep(ai, dau=''):
    """Nhân vật ẩn nằm ở site/an/, mọi người khác ở site/."""
    return GOC / ('site/an' if (GOC / f'site/an/{ai}.glb').exists() else 'site') / f'{dau}{ai}.glb'


def doc_glb(p):
    b = p.read_bytes(); n = struct.unpack('<I', b[12:16])[0]; return json.loads(b[20:20 + n]), b[28 + n:]


def ghi_glb(p, j, B):
    js = json.dumps(j, separators=(',', ':'), ensure_ascii=False).encode(); js += b' ' * (-len(js) % 4); B = B + b'\0' * (-len(B) % 4)
    p.write_bytes(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(B)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(B), 0x004E4942) + B)


def lay(j, B, i):
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; t = np.dtype(CT[a['componentType']]); k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
    o = v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride') or k * t.itemsize; r = np.frombuffer(B, np.uint8, st * (a['count'] - 1) + k * t.itemsize, o)
    return np.lib.stride_tricks.as_strided(r, (a['count'], k * t.itemsize), (st, 1)).copy().view(t)


def dau_cua(ai):
    """lưới da mặt (tách khỏi tóc và mũ theo màu trên ảnh dán), tâm hai mắt lấy từ xương mí mắt"""
    j, B = doc_glb(tep(ai)); pr = next(q for m in j['meshes'] for q in m['primitives'] if j['materials'][q['material']]['name'] == 'dau')
    P, U, F = lay(j, B, pr['attributes']['POSITION']).astype(float), lay(j, B, pr['attributes']['TEXCOORD_0']), lay(j, B, pr['indices']).reshape(-1, 3).astype(int)
    sk = j['skins'][0]; ten_x = [j['nodes'][k]['name'] for k in sk['joints']]; a_ = j['accessors'][sk['inverseBindMatrices']]; v_ = j['bufferViews'][a_['bufferView']]
    ib = np.frombuffer(B, np.float32, a_['count'] * 16, v_.get('byteOffset', 0) + a_.get('byteOffset', 0)).reshape(-1, 4, 4); M = np.array([-ib[ten_x.index(n)][3, :3] for n in ('mi0', 'mi1')])
    im_ = j['bufferViews'][j['images'][j['textures'][j['materials'][pr['material']]['pbrMetallicRoughness']['baseColorTexture']['index']]['extensions']['EXT_texture_webp']['source']]['bufferView']]
    anh = np.asarray(Image.open(io.BytesIO(B[im_.get('byteOffset', 0):im_.get('byteOffset', 0) + im_['byteLength']])).convert('RGB')).astype(int); tu = U[F].mean(1)
    mt = anh[(tu[:, 1] * anh.shape[0]).astype(int).clip(0, anh.shape[0] - 1), (tu[:, 0] * anh.shape[1]).astype(int).clip(0, anh.shape[1] - 1)]; tg = P[F].mean(1); kc = np.linalg.norm(M[1] - M[0])
    # màu da lấy ở má và mũi, ngay dưới mắt
    g = M.mean(0); gan = (abs(tg[:, 0] - g[0]) < kc * .45) & (tg[:, 1] < g[1] - kc * .45) & (tg[:, 1] > g[1] - kc * .8) & (tg[:, 2] > g[2] - kc * .3); da = np.median(mt[gan], 0); xa = np.abs(mt - da).max(1)
    truoc_ = (tg[:, 1] > g[1] - kc * .5) & (tg[:, 2] > g[2] + kc * .18); xa = np.where(truoc_, 999, xa)  # vành mũ, tóc mái cùng tông da thò ra trước mắt: không tính là mặt
    if ai == 'mrpick':  # gọng sẵn có tô một điểm màu duy nhất, 420 đỉnh (mau/dau-chung/xuat.py)
        uv, dem = np.unique(U, axis=0, return_counts=True); q = uv[dem == 420]; assert len(q) == 1; j['scenes'][j.get('scene', 0)].setdefault('extras', {})['kinhMu'] = [[round(float(c), 6) for c in q[0]]]; ghi_glb(tep(ai), j, B)
    print(ai, 'mắt', M.round(4).tolist(), 'kc %.4f' % kc, 'da', da, int(gan.sum()), 'tam giác da', int((xa < 60).sum())); return P, F, M, trimesh.Trimesh(P, F[xa < 60], process=False), trimesh.Trimesh(P, F, process=False)


def mat_da(x, y):
    """độ sâu mặt trước của mặt tại (x, y); ngoài khuôn mặt thì rất xa"""
    z = np.full(len(x), -9.)
    for a in (-.002, 0, .002):
        for b in (-.002, 0, .002):
            l, r, _ = DA.ray.intersects_location(np.stack([x + a, y + b, np.full(len(x), .5)], 1), np.tile([0, 0, -1.], (len(x), 1)), multiple_hits=False); z[r] = np.maximum(z[r], l[:, 2])
    return z


def ma(y, z):
    """nửa bề ngang của mặt tại (y, z), nhìn từ hai bên"""
    ra = {}
    for sx in (-1, 1):
        l, r, _ = DA.ray.intersects_location(np.stack([np.full(len(y), sx * .5), y, z], 1), np.tile([-sx, 0, 0.], (len(y), 1)), multiple_hits=False); w = np.full(len(y), .05); w[r] = abs(l[:, 0] - GX); ra[sx] = w
    return ra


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


def ap_mat(XY, KC, day, rg):
    """độ ngả, độ cong và khoảng cách để món nằm sát mặt mà không chạm: thử vài độ cong, lấy độ cong hở ít nhất"""
    zm = mat_da(XY[:, 0], XY[:, 1]); co = zm > -1; tot = None
    for nga in (0., .06, .12):
        for cong in np.linspace(2, 6, 9):
            m = -cong * (XY[:, 0] - GX) ** 2 - nga * (XY[:, 1] - day); hv = zm[co] - m[co]; giua_ = abs(XY[co, 0] - GX) < KC * .2; z0 = max(hv[~giua_].max(), np.quantile(hv, .97)) + KHE + rg.get('ra', 0); ho = (z0 + m[co] - zm[co]).mean()
            if tot is None or ho < tot[0]: tot = (ho, nga, cong, z0)
    return tot


def dung_khoi(ai, al, q, tl, KC, MY, TAI_Y, TAI_Z, rg, dai, trong_uv):
    """Kính có sẵn: gọng khối thật (gong_3d.py) uốn theo mặt, càng liền một dải tới gốc tai."""
    k, tr, bl, (y1, cao) = G.gong(al, KC * tl * rg.get('nho', 1), q['noi'], kinh_basic.MUON.get(ai, ai) == 'mrpick'); V, N, D, F = k.xong(); dy = MY + q['giua'] * cao - y1; doi = lambda V: V + [GX, dy, 0]; V = doi(V); day = MY + q['giua'] * cao - cao
    vanh = V[abs(V[:, 2]) < .0016]; ho, nga, cong, z0 = ap_mat(vanh[:, :2], KC, day, rg); Zf = lambda x, y: z0 - cong * (x - GX) ** 2 - nga * (y - day); dZ = lambda x, y: (-2 * cong * (x - GX), np.full(len(x), -nga))
    k2 = G.Khoi(); P, M = G.uon(V, N, Zf, dZ); k2.V, k2.N, k2.D, k2.F, k2.n = [P], [M], [D], [F], len(P); tl_ = []
    for sx in (-1, 1):
        x, y = bl[0], bl[1] + dy; dau, _ = G.uon(np.array([[GX + sx * (x - .0002), y, 0], [GX + sx * (x + .0022), y, -.0004], [GX + sx * (x + .0034), y, -.0026]]), np.tile([0, 0, 1.], (3, 1)), Zf, dZ); g = dau[-1] - [0, 0, .0016]
        t = np.linspace(0, 1, 60); w_ = ma(y + (TAI_Y - y) * np.clip(t / .8, 0, 1), g[2] + (TAI_Z - g[2]) * t)[sx]; nhay = [i for i in range(27, 60) if w_[i] - w_[i - 3] > .0035]; het = min(t[nhay[0]] + .03 if nhay else .84, .87); tl_.append(round(float(het), 2))
        t = np.linspace(0, het, 12); z = g[2] + (TAI_Z - g[2]) * t; e = t / .8; yc = y + (TAI_Y - y) * np.clip(e, 0, 1) ** 1.15 - .010 * np.clip((t - .74) / .2, 0, 1) ** 2; x0 = abs(g[0] - GX); can_ = ma(yc, z)[sx] + .0019
        xe = np.clip(np.median(can_[-4:-1]), x0 * .86, x0 * 1.10); thang = x0 + (xe - x0) * t / het; giua_ = (t > .12) & (t < het * .92); phinh = np.quantile(np.maximum((can_ - thang)[giua_] / (4 * (t / het) * (1 - t / het))[giua_], 0), .8); rc = thang + min(phinh, .0045) * 4 * (t / het) * (1 - t / het); rc[-1] -= .0030; rc[-2] -= .0008
        G.cang(k2, dau, np.column_stack([GX + sx * rc, yc, z]), sx)
    V, N, D, F = k2.xong(); VV, NN, UU, FF = [V], [N], [G.dai_uv(N, D, dai)], [F]; n = len(V)
    for v, m, f, uv in tr: v, m = G.uon(doi(v), m, Zf, dZ); VV.append(v); NN.append(m); UU.append(trong_uv(uv)); FF.append(f + n); n += len(v)  # tròng vẽ sau cùng: nhìn xuyên thấy đệm mũi và càng
    print('kinh-basic cao %.3f ngả %.2f cong %.1f hở trung bình %.4f, tam giác' % (cao, nga, cong, ho), sum(map(len, FF)), 'càng tới', tl_); return np.concatenate(VV), np.concatenate(NN), np.concatenate(UU), np.concatenate(FF)


def dung(ai):
    global DA, GX
    rg = RIENG.get(ai, {}); P, F, M, DA, _ = dau_cua(ai); KC, GX = np.linalg.norm(M[1] - M[0]), M[:, 0].mean(); MY = M[:, 1].mean() - KC * (.165 + rg.get('ha', 0))
    TAI_Y, TAI_Z = MY + KC * .05, M[:, 2].mean() - KC * 1.25; TAI_X = 0  # chỗ càng gác lên tai
    HANG = len(KINH) // 3 + 1; W_, H_ = O * 3, O // 2 * HANG; tam = np.full((H_, W_, 3), (30, 30, 44), np.float32); trong = np.full((H_, W_), 255, np.float32); hinh = []; o_mau = {}
    for i, (ten, (tl, dep, giua, noi, ngoai, canh)) in enumerate(KINH.items()):
        if ten == 'kinh-basic' and ai in kinh_basic.KIEU: q = kinh_basic.KIEU[ai]; tl, giua, noi, ngoai, canh = q['rong'] + .04, q['giua'], q['noi'], q['ngoai'], q['canh']
        rong = KC * tl * rg.get('nho', 1)
        k = Image.open(kinh_mai.anh(ten, ai)).convert('RGBA'); k = k.resize((O - 16, round((O - 16) * k.height / k.width)), Image.LANCZOS); a = np.asarray(k).astype(np.float32); al = (a[..., 3] > 128).astype(np.uint8); rieng = kinh_basic.dung_goc(ten, ai)
        if rieng:  # gọng khối thật, tròng trong một phần
            assert i == 0; dai = G.ve_dai(tam, O + 20, 3 * (O // 2) + 20); mt, at_ = G.ve_trong(); h, w = at_.shape; tam[:O // 2, :O] = (238, 246, 255); tam[8:8 + h, 8:8 + w] = mt; trong[8:8 + h, 8:8 + w] = at_; chia = np.array([W_, H_])
            hinh.append((ten, *dung_khoi(ai, a[..., 3], q, tl, KC, MY, TAI_Y, TAI_Z, rg, lambda s, D: dai(s, D) / chia, lambda uv: (uv * [w - 4, h - 4] + 10) / chia))); continue
        rieng = kinh_mai.tron_trong(ten); tron, khe = [], []
        if rieng: al, tron, khe = kinh_mai.tach_trong(a[..., 3])  # gọng mảnh, tròng trong một phần
        # kéo màu mép ra ngoài để viền không dính nền
        rgb = a[..., :3].copy()
        tr = cv2.erode((al if rieng else a[..., 3] > 235).astype(np.uint8), np.ones((3, 3), np.uint8)); _, nh = cv2.distanceTransformWithLabels(1 - tr, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); ys, xs = np.where(tr > 0); bang = np.zeros((nh.max() + 1, 3), np.float32); bang[nh[ys, xs]] = rgb[ys, xs]; rgb = np.where((tr > 0)[..., None], rgb, bang[nh])
        ox, oy = (i % 3) * O + 8, (i // 3) * (O // 2) + 6; h, w = al.shape; assert h + 12 <= O // 2; tam[oy:oy + h, ox:ox + w] = rgb
        if tron: m_ = np.zeros((h, w), np.uint8); cv2.fillPoly(m_, [np.int32(np.round(d)) for d in tron], 1); trong[oy:oy + h, ox:ox + w] = np.where(cv2.dilate(m_, np.ones((3, 3), np.uint8)) > 0, a[..., 3], 255)
        for n, m in (('ngoai', ngoai), ('canh', canh)): c = (O * 2 + 20 + i % 5 * 70 + (0 if n == 'ngoai' else 34), H_ - 90 + i // 5 * 50); o_mau[ten, n] = c; tam[c[1] - 14:c[1] + 14, c[0] - 14:c[0] + 14] = m
        ds = max(cv2.findContours(cv2.copyMakeBorder(al, 1, 1, 1, 1, cv2.BORDER_CONSTANT), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], key=cv2.contourArea); ds = cv2.approxPolyDP(ds, .9, True)[:, 0].astype(float) - .5
        ty = rong / w; V2, F2, sau_ = hai_lop(ds, tron, khe, lambda d: np.stack([(d[:, 0] - w / 2) * ty, -d[:, 1] * ty * dep], 1)); cao = np.ptp(V2[:, 1]); V2[:, 1] += MY + giua * cao - V2[:, 1].max(); V2[:, 0] += GX; dinh_ = V2[:, 1].max(); day = dinh_ - cao
        if ten == 'kinh-lua': TR = MY + KC * .40; cham = V2[:, 1] > TR; V2[cham, 1] = TR + (V2[cham, 1] - TR) * .25  # ngọn lửa hai bên thu lại, không chọc qua mũ và tóc
        uvm = np.stack([((V2[:, 0] - GX) / ty + w / 2 + ox) / W_, ((dinh_ - V2[:, 1]) / ty / dep + oy) / H_], 1)
        # đặt sát mặt: thử vài độ cong, lấy độ cong hở ít nhất; hơi ngả theo mặt
        zm = mat_da(V2[:, 0], V2[:, 1]); co = zm > -1; tot = None
        for nga in (0., .06, .12):
            for cong in np.linspace(2, 6, 9):
                m = -cong * (V2[:, 0] - GX) ** 2 - nga * (V2[:, 1] - day); hv = zm[co] - m[co]; giua_ = abs(V2[co, 0] - GX) < KC * .2; z0 = max(hv[~giua_].max(), np.quantile(hv, .97)) + KHE + rg.get('ra', 0); ho = (z0 + m[co] - zm[co]).mean()
                if tot is None or ho < tot[0]: tot = (ho, nga, cong, z0)
        ho, nga, cong, z0 = tot; Zf = lambda x, y: z0 - cong * (x - GX) ** 2 - nga * (y - day); print(ten, 'cao %.3f ngả %.2f cong %.1f hở trung bình %.4f, tam giác' % (cao, nga, cong, ho), end=' ')
        n0 = len(V2); truoc = np.column_stack([V2, Zf(V2[:, 0], V2[:, 1])]); nn = np.column_stack([2 * cong * (V2[:, 0] - GX), np.full(n0, nga), np.ones(n0)]); nn /= np.linalg.norm(nn, axis=1, keepdims=True); day_g = .0030 if rieng else DAY; sau = truoc - nn * day_g; nt = nn * .5 + np.array([0, .10, .5]); nt /= np.linalg.norm(nt, axis=1, keepdims=True)
        c_uv = lambda n: np.array([o_mau[ten, n][0] / W_, o_mau[ten, n][1] / H_]); VV, NN, UU, FF = [truoc, sau], [nt, -nn], [uvm, np.tile(c_uv('canh'), (n0, 1))], [F2, F2[:sau_, ::-1] + n0]; dau_ = 2 * n0
        # thành quanh mép
        G2 = F2[:sau_]; e = np.concatenate([G2[:, [0, 1]], G2[:, [1, 2]], G2[:, [2, 0]]]); s = np.sort(e, 1); _, iv, c = np.unique(s, axis=0, return_inverse=True, return_counts=True); mep = e[c[iv.ravel()] == 1]
        for a_, b_ in mep:
            q = np.stack([truoc[a_], truoc[b_], sau[a_], sau[b_]]); nw = np.cross(q[1] - q[0], q[2] - q[0]); nw = -nw / (np.linalg.norm(nw) + 1e-12); f = np.array([[0, 2, 1], [1, 2, 3]]); nw = nw if np.dot(np.cross(q[2] - q[0], q[1] - q[0]), nw) > 0 else -nw
            VV.append(q); NN.append(np.tile(nw * .6 + [0, .1, .4], (4, 1))); UU.append(np.tile(c_uv('canh'), (4, 1))); FF.append(f + dau_); dau_ += 4
        # càng: từ bản lề chạy thẳng ra tai, ôm ngoài da, hết ở gốc tai
        cu = []
        for sx in (-1, 1):
            yb = dinh_ - noi * cao; g = np.abs(V2[:, 1] - yb) < .004; xb = GX + sx * (np.abs(V2[g, 0] - GX).max() - .003); bl = np.array([xb, yb, Zf(np.array(xb), np.array(yb)) - DAY * .6]); t = np.linspace(0, 1, 60)
            # càng dừng ở gốc tai rồi khuất sau vành tai: chỗ bề ngang của da phình ra đột ngột là vành tai
            w_ = ma(yb + (TAI_Y - yb) * np.clip(t / .8, 0, 1), bl[2] + (TAI_Z - bl[2]) * t)[sx]; nhay = [i for i in range(27, 60) if w_[i] - w_[i - 3] > .0035]; het_ = t[nhay[0]] + .02 if nhay else .82; t = np.linspace(0, min(het_, .86), 9); cu.append(round(float(t[-1]), 2))
            zc = bl[2] + (TAI_Z - bl[2]) * t; yc = yb + (TAI_Y - yb) * np.clip(t / .8, 0, 1) - .012 * np.clip((t - .8) / .2, 0, 1); rc = np.maximum(ma(yc, zc)[sx] + .003, 0); rc = np.maximum(rc, np.interp(t, [0, 1], [abs(xb - GX), TAI_X])); rc = np.where(t < .7, np.minimum(rc, abs(xb - GX) * 1.08), rc) if rieng else rc; rc[0] = abs(xb - GX)  # rieng: lọn tóc màu gần da (Camille) không đẩy càng phình ra
            tam_c = np.stack([GX + sx * rc, yc, zc], 1); hd = np.array([0, .0014 if rieng else .0021, 0]); nd = np.array([.0011, 0, 0]); R = np.stack([tam_c + hd + nd, tam_c - hd + nd, tam_c - hd - nd, tam_c + hd - nd])
            for a_ in range(4):
                p, q = R[a_], R[(a_ + 1) % 4]; ho_ = ((p + q) / 2 - tam_c); hg = ho_.mean(0); ngoai_ = a_ % 2 == 0 and hg[0] * sx > 0
                v = np.concatenate([p, q]); nv = np.concatenate([ho_, ho_]); nv /= np.linalg.norm(nv, axis=1, keepdims=True) + 1e-12; f = np.array([[x, x + 9, x + 1] for x in range(8)] + [[x + 1, x + 9, x + 10] for x in range(8)]); s = np.einsum('ij,ij->i', np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]), nv[f].mean(1)); f[s < 0] = f[s < 0][:, ::-1]
                VV.append(v); NN.append(nv * .5 + [0, .12, .1]); UU.append(np.tile(c_uv('ngoai' if ngoai_ else 'canh'), (18, 1))); FF.append(f + dau_); dau_ += 18
        V, N, T, Fa = np.concatenate(VV), np.concatenate(NN), np.concatenate(UU), np.concatenate(FF); N /= np.linalg.norm(N, axis=1, keepdims=True); print(len(Fa), 'càng tới', cu); hinh.append((ten, V, N, T, Fa))

    tam = np.clip(BU(tam), 0, 255).astype(np.uint8); tam = Image.fromarray(np.dstack([tam, trong.astype(np.uint8)]) if trong.min() < 255 else tam); f = io.BytesIO(); tam.save(f, 'WEBP', quality=88, method=6, exact=True); blob = b''; bv, ac = [], []
    def cho(d, target=None):
        nonlocal blob; blob += b'\0' * (-len(blob) % 4); v = {'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(d)}; v.update({'target': target} if target else {}); blob += d; bv.append(v); return len(bv) - 1
    def acc(x, ct, ty, target=34962, mm=False, norm=False):
        a = {'bufferView': cho(x.tobytes(), target), 'componentType': ct, 'count': len(x), 'type': ty}; a.update({'min': x.min(0).tolist(), 'max': x.max(0).tolist()} if mm else {}); a.update({'normalized': True} if norm else {}); ac.append(a); return len(ac) - 1
    ms = []
    for ten, V, N, T, Fa in hinh:
        n8 = np.zeros((len(N), 4), np.int8); n8[:, :3] = np.round(N * 127); an = acc(n8, 5120, 'VEC3', norm=True); bv[-1]['byteStride'] = 4
        p16 = np.zeros((len(V), 4), np.int16); p16[:, :3] = np.round(V * 32767); ap = acc(p16, 5122, 'VEC3', norm=True); bv[-1]['byteStride'] = 8; ac[ap].update({'min': p16[:, :3].min(0).tolist(), 'max': p16[:, :3].max(0).tolist()}); at = acc(np.round(np.clip(T, 0, 1) * 65535).astype(np.uint16), 5123, 'VEC2', norm=True)
        ms.append({'name': ten, 'primitives': [{'attributes': {'POSITION': ap, 'NORMAL': an, 'TEXCOORD_0': at}, 'indices': acc(Fa.astype(np.uint16).reshape(-1), 5123, 'SCALAR', 34963), 'material': 0}]})
    im = cho(f.getvalue()); g = {'asset': {'version': '2.0', 'generator': 'dung-kinh-mat.py'}, 'extensionsUsed': ['EXT_texture_webp', 'KHR_mesh_quantization'], 'extensionsRequired': ['EXT_texture_webp', 'KHR_mesh_quantization'], 'scene': 0, 'scenes': [{'nodes': list(range(len(ms)))}], 'nodes': [{'name': m['name'], 'mesh': i} for i, m in enumerate(ms)], 'meshes': ms,
        'materials': [{'name': 'kinh', 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': .5}}], 'textures': [{'sampler': 0, 'extensions': {'EXT_texture_webp': {'source': 0}}}], 'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 33071, 'wrapT': 33071}], 'images': [{'mimeType': 'image/webp', 'bufferView': im}], 'accessors': ac, 'bufferViews': bv}
    blob += b'\0' * (-len(blob) % 4); g['buffers'] = [{'byteLength': len(blob)}]; RA = tep(ai, 'kinh-'); ghi_glb(RA, g, blob); print(RA.name, RA.stat().st_size, 'byte')


for ai in AI: dung(ai)
