"""Đọc <mã>.glb: lưới thân, ảnh da, và với mỗi điểm ảnh da là vị trí trên người ở dáng gốc (y từ 0 ở đế giày tới 1 ở đỉnh đầu, x dương là bên trái người, z dương là phía trước)."""
import io, sys
from pathlib import Path
import numpy as np
from PIL import Image
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from importlib import import_module
L = import_module('lau-da'); SITE = L.SITE
KIEU = {5120: np.int8, 5122: np.int16, 5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}; SO = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}


class Nguoi:
    def __init__(s, ma, tep=None):
        s.ma = ma; s.p = Path(tep) if tep else SITE / f'{ma}.glb'; s.j, b = L.mo(s.p); s.khuc = [b[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']] for v in s.j['bufferViews']]
        s.dau = next(i for i, m in enumerate(s.j['materials']) if m['name'] == 'dau'); s.vai = 1 - s.dau
        pr = {q['material']: q for m in s.j['meshes'] for q in m['primitives']}; s.pr = pr[s.vai]; a = s.pr['attributes']
        s.P, s.N, s.UV, s.J, s.W = (s.doc(a[k]).copy() for k in ('POSITION', 'NORMAL', 'TEXCOORD_0', 'JOINTS_0', 'WEIGHTS_0')); s.F = s.doc(s.pr['indices']).reshape(-1, 3).astype(int); s.PD = s.doc(pr[s.dau]['attributes']['POSITION'])
        s.xuong = [s.j['nodes'][n]['name'].split(':')[-1].replace('mixamorig', '').strip('_') for n in s.j['skins'][0]['joints']]; s.nguoc = s.doc(s.j['skins'][0]['inverseBindMatrices']).reshape(-1, 4, 4)
        s.anh_i = s.j['images'][s.j['textures'][s.j['materials'][s.vai]['pbrMetallicRoughness']['baseColorTexture']['index']]['extensions']['EXT_texture_webp']['source']]['bufferView']
        s.A = np.asarray(Image.open(io.BytesIO(s.khuc[s.anh_i])).convert('RGB')).copy()

    def doc(s, i):
        a = s.j['accessors'][i]; v = s.j['bufferViews'][a['bufferView']]; n = SO[a['type']]; t = KIEU[a['componentType']]; b = s.khuc[a['bufferView']]; o = a.get('byteOffset', 0); r = v.get('byteStride')
        d = np.stack([np.frombuffer(b, t, n, o + k * r) for k in range(a['count'])]) if r and r != n * t().nbytes else np.frombuffer(b, t, a['count'] * n, o).reshape(a['count'], n)
        if a.get('normalized'): d = np.maximum(d.astype(np.float32) / np.iinfo(t).max, -1)
        return d if n > 1 else d[:, 0]

    def khop(s, ten): m = np.linalg.inv(s.nguoc[s.xuong.index(ten)].T.astype(float)); return m[:3, 3]

    def ban_do(s):
        """V: vị trí mỗi điểm ảnh, T: chỉ số tam giác (-1 là trống)."""
        H, W = s.A.shape[:2]; V = np.full((H, W, 3), np.nan, np.float32); T = np.full((H, W), -1, np.int32); uv = s.UV % 1 * [W, H]
        for t, f in enumerate(s.F):
            q = uv[f]; x0, y0 = np.floor(q.min(0) - 1).astype(int); x1, y1 = np.ceil(q.max(0) + 1).astype(int); x0, y0 = max(x0, 0), max(y0, 0); x1, y1 = min(x1, W - 1), min(y1, H - 1)
            if x1 - x0 > W / 2 or y1 - y0 > H / 2: continue
            D = (q[1, 1] - q[2, 1]) * (q[0, 0] - q[2, 0]) + (q[2, 0] - q[1, 0]) * (q[0, 1] - q[2, 1])
            if abs(D) < 1e-6: continue
            X, Y = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5); a = ((q[1, 1] - q[2, 1]) * (X - q[2, 0]) + (q[2, 0] - q[1, 0]) * (Y - q[2, 1])) / D; b = ((q[2, 1] - q[0, 1]) * (X - q[2, 0]) + (q[0, 0] - q[2, 0]) * (Y - q[2, 1])) / D; c = 1 - a - b
            e = 1.6 / np.sqrt(abs(D) + 1); trong = (a >= -e) & (b >= -e) & (c >= -e); ruot = (a >= 0) & (b >= 0) & (c >= 0); o = T[y0:y1 + 1, x0:x1 + 1]; ghi = (trong & (o < 0)) | ruot
            o[ghi] = t; V[y0:y1 + 1, x0:x1 + 1][ghi] = (a[..., None] * s.P[f[0]] + b[..., None] * s.P[f[1]] + c[..., None] * s.P[f[2]])[ghi]
        return V, T

    def ghi(s, tep=None, chat=90):
        f = io.BytesIO(); Image.fromarray(s.A).save(f, 'WEBP', quality=chat, method=6); s.khuc[s.anh_i] = f.getvalue(); L.ghi(Path(tep) if tep else s.p, s.j, s.khuc)
