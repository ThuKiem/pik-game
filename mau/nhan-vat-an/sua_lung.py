"""Dọn nét sáng vẽ sót trên vải đầm của camille.glb (vệt như vết nứt ở lưng, eo): chỗ nào sáng hơn hẳn vải quanh nó thì lấy lại màu vải.
Đã chạy một lần ngày 26/12/2026 (chạy lại không đổi thêm đáng kể). Phần vệt lem lúc nhân vật nhỏ trên sân sửa ở site/index.html (LOD_DA). Dùng: python3 mau/nhan-vat-an/sua_lung.py [--xem ảnh.png]"""
import io, json, struct, sys
from pathlib import Path
import cv2, numpy as np
from PIL import Image
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
GOC = Path(__file__).resolve().parents[2]; sys.path.insert(0, str(GOC / 'scripts/tu-do')); from importlib import import_module
M = import_module('mat-na-vai'); S = M.S; TEP = GOC / 'site/camille.glb'
d = M.doc('camille'); tam, y, x, P = M.trai(d); goc = d['than']; ix = d['ix'].astype(int); n = len(d['pos'])
_, l = connected_components(coo_matrix((np.ones(2 * len(ix)), (np.r_[ix[:, 0], ix[:, 1]], np.r_[ix[:, 1], ix[:, 2]])), (n, n)), False); mh = l[ix[tam[y, x], 0]]
hsv = cv2.cvtColor(goc, cv2.COLOR_RGB2HSV); tim = (hsv[..., 0] > 118) & (hsv[..., 0] < 172) & (hsv[..., 1] > 50); f = np.bincount(mh, tim[y, x], n) / np.maximum(np.bincount(mh, minlength=n), 1)
vai = np.zeros((S, S), np.uint8); c = (f[mh] > .9) & (P[:, 1] > .49) & (P[:, 1] < .78); vai[y[c], x[c]] = 1  # các mảnh thân áo, chỉ toàn vải tím
nen = np.dstack([cv2.medianBlur(goc[..., i], 31) for i in range(3)]); L = lambda a: a.astype(np.float32) @ np.float32([.3, .59, .11])
sot = ((L(goc) - L(nen) > 9) & (vai > 0) & (cv2.erode(vai, np.ones((3, 3), np.uint8)) >= 0)).astype(np.uint8); sot = cv2.dilate(sot, np.ones((7, 7), np.uint8)) & cv2.dilate(vai, np.ones((5, 5), np.uint8)); ra = goc.copy(); print('điểm', int(sot.sum()))
kin = cv2.inpaint(np.where(vai[..., None] > 0, goc, nen).astype(np.uint8), sot, 5, cv2.INPAINT_TELEA); ra[sot > 0] = kin[sot > 0]
# đệm màu vải ra ngoài mép mảnh váy (chỗ ảnh không mảnh nào dùng) để khi thu nhỏ không lem màu da, nơ; mép mảnh có răng cưa sáng thì lấy màu từ trong 2 điểm
co = f[mh] > .7; v = np.zeros((S, S), np.uint8); v[y[co], x[co]] = 1; vh = cv2.cvtColor(ra, cv2.COLOR_RGB2HSV); la = v & ((vh[..., 0] > 118) & (vh[..., 0] < 172) & (vh[..., 1] > 50)).astype(np.uint8); trong = cv2.erode(la, np.ones((3, 3), np.uint8), iterations=2)
kc, nn = cv2.distanceTransformWithLabels(1 - trong, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); bang = np.zeros((nn.max() + 1, 3), np.uint8); bang[nn[trong > 0]] = ra[trong > 0]
phu = np.zeros((S, S), np.uint8); phu[y, x] = 1; dem = (kc > 0) & (kc < 9) & ((phu == 0) | ((v > 0) & (la == 0) & (kc < 4))); ra[dem] = bang[nn[dem]]; print('đệm', int(dem.sum()))
if '--xem' in sys.argv: Image.fromarray(np.concatenate([goc, ra, np.dstack([sot * 255] * 3)], 1)).resize((3000, 1000)).save(sys.argv[-1]); sys.exit()
b = TEP.read_bytes(); q = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + q]); B = b[28 + q:]; mat = next(m for m in j['materials'] if m['name'] == 'than'); im = j['images'][j['textures'][mat['pbrMetallicRoughness']['baseColorTexture']['index']]['extensions']['EXT_texture_webp']['source']]['bufferView']
g = io.BytesIO(); Image.fromarray(ra).save(g, 'WEBP', quality=92, method=6); moi = b''
for i, v in enumerate(j['bufferViews']): o = v.get('byteOffset', 0); k = g.getvalue() if i == im else B[o:o + v['byteLength']]; moi += b'\0' * (-len(moi) % 4); v['byteOffset'] = len(moi); v['byteLength'] = len(k); moi += k
moi += b'\0' * (-len(moi) % 4); j['buffers'][0]['byteLength'] = len(moi); js = json.dumps(j, separators=(',', ':'), ensure_ascii=False).encode(); js += b' ' * (-len(js) % 4)
TEP.write_bytes(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(moi)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(moi), 0x004E4942) + moi); print(len(b), '->', TEP.stat().st_size)
