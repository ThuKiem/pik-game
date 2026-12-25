"""Dọn ảnh da của camille.glb: nơ, hai dải lụa và vòng cổ ngà bị lem vệt màu da và màu tím từ bước dựng 3D. Tô lại một màu ngà, giữ nếp sáng tối.
Đã chạy một lần ngày 26/12/2026 trên site/camille.glb (chạy lại không đổi thêm đáng kể). Dùng: python3 mau/nhan-vat-an/sua_no.py [--xem ảnh.jpg]"""
import io, json, struct, sys
from pathlib import Path
import cv2, numpy as np
from PIL import Image
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
GOC = Path(__file__).resolve().parents[2]; sys.path.insert(0, str(GOC / 'scripts/tu-do'))
from importlib import import_module
M = import_module('mat-na-vai'); S = M.S; TEP = GOC / 'site/camille.glb'
d = M.doc('camille'); tam, y, x, P = M.trai(d); goc = d['than']; assert goc.shape[0] == S
pos, ix = d['pos'], d['ix'].astype(int); _, w = np.unique(np.round(pos * 1e5).astype(int), axis=0, return_inverse=True); T = w.ravel()[ix]; n = T.max() + 1; e = np.r_[T[:, :2], T[:, 1:]]
_, l = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)), False); tl = l[T[:, 0]]; no = np.zeros(len(tl), bool); than = no.copy()
for i in range(l.max() + 1):
    f = np.flatnonzero(tl == i); q = pos[ix[f]].reshape(-1, 3); a, b = q.min(0), q.max(0)
    if len(f) > 60 and a[1] > .72 and b[1] < .85 and a[0] > -.005 and b[0] < .07 and b[2] > .04: no[f] = True
    elif b[1] > .85 and a[1] < .5: than[f] = True
ti = tam[y, x]; k = np.arctan2(P[:, 0], P[:, 2] + .0146); g = .0105 * np.cos(k) + .0034 * np.cos(2 * k); r = np.hypot(P[:, 0], P[:, 2] + .0146)
co = than[ti] & (P[:, 1] > .8313 - g + .0006) & (P[:, 1] < .8420 - g - .0004) & (r < .040); chon = no[ti] | co
A = goc[y, x].astype(np.float32); s = A @ np.float32([.3, .59, .11]) / 255; hsv = cv2.cvtColor(goc, cv2.COLOR_RGB2HSV)[y, x]; nga = np.median(A[no[ti] & (hsv[:, 1] < 50) & (s > .85)], 0); print('ngà', nga, 'điểm', int(chon.sum()))
t = np.clip((s - .30) / .42, 0, 1); mo = .80 + .20 * t * t * (3 - 2 * t); ra = goc.copy(); m = np.zeros((S, S), np.uint8); sang = np.zeros((S, S), np.float32); m[y[chon], x[chon]] = 1; sang[y[chon], x[chon]] = mo[chon]
mm = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.6); sang = np.where(m > 0, cv2.GaussianBlur(sang, (0, 0), 1.6) / np.maximum(mm, 1e-3), 0)
phu = np.zeros((S, S), np.uint8); phu[y, x] = 1; kc, nn = cv2.distanceTransformWithLabels(1 - m, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); tra = np.zeros(nn.max() + 1, np.float32); tra[nn[m > 0]] = sang[m > 0]
lan = (kc > 0) & (kc < 10) & (phu == 0); sang[lan] = tra[nn[lan]]; m[lan] = 1; ra[m > 0] = np.clip(nga * sang[m > 0][:, None], 0, 255)
# gấu và mặt trong chân váy: vệt da, vệt cam do ảnh dựng sót lại, lấy màu vải tím gần nhất
n2 = len(pos); _, l2 = connected_components(coo_matrix((np.ones(2 * len(ix)), (np.r_[ix[:, 0], ix[:, 1]], np.r_[ix[:, 1], ix[:, 2]])), (n2, n2)), False); mh = l2[ix[ti, 0]]; tim = (hsv[:, 0] > 122) & (hsv[:, 0] < 168) & (hsv[:, 1] > 60)
dem = np.maximum(np.bincount(mh, minlength=n2), 1); vay = (np.bincount(mh, tim, n2) / dem)[mh] > .6; vay &= (np.bincount(mh, P[:, 1], n2) / dem)[mh] < .62; xau = np.zeros((S, S), np.uint8); xau[y[vay & ~tim], x[vay & ~tim]] = 1; xau = cv2.dilate(xau, np.ones((5, 5), np.uint8))
tot = np.zeros((S, S), np.uint8); tot[y[vay & tim], x[vay & tim]] = 1; tot &= 1 - xau; _, nn = cv2.distanceTransformWithLabels(1 - tot, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); mau = np.zeros((nn.max() + 1, 3), np.uint8); mau[nn[tot > 0]] = goc[tot > 0]
che = np.zeros((S, S), np.uint8); che[y[vay], x[vay]] = 1; xau &= cv2.dilate(che, np.ones((5, 5), np.uint8)); mem = cv2.GaussianBlur(mau[nn], (0, 0), 3); ra[xau > 0] = mem[xau > 0]; print('vệt trên váy', int(xau.sum()))
if '--xem' in sys.argv: Image.fromarray(np.concatenate([goc, ra], 1)).resize((2400, 1200)).save(sys.argv[-1]); sys.exit()
b = TEP.read_bytes(); q = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + q]); B = b[28 + q:]; mat = next(m_ for m_ in j['materials'] if m_['name'] == 'than'); im = j['images'][j['textures'][mat['pbrMetallicRoughness']['baseColorTexture']['index']]['extensions']['EXT_texture_webp']['source']]['bufferView']
f = io.BytesIO(); Image.fromarray(ra).save(f, 'WEBP', quality=92, method=6); khuc = []
for i, v in enumerate(j['bufferViews']): o = v.get('byteOffset', 0); khuc.append(f.getvalue() if i == im else B[o:o + v['byteLength']])
moi = b''
for v, c in zip(j['bufferViews'], khuc): moi += b'\0' * (-len(moi) % 4); v['byteOffset'] = len(moi); v['byteLength'] = len(c); moi += c
moi += b'\0' * (-len(moi) % 4); j['buffers'][0]['byteLength'] = len(moi); js = json.dumps(j, separators=(',', ':'), ensure_ascii=False).encode(); js += b' ' * (-len(js) % 4)
TEP.write_bytes(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(moi)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(moi), 0x004E4942) + moi); print(TEP.name, len(b), '->', TEP.stat().st_size)
