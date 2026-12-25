"""Mặt nạ vải 3D cho đầm Camille (site/neon/camille.mask.png, neon-v2.mjs): R là thân đầm, G là chân váy, 1024 điểm.
Vải là màu tím mận trên ảnh thân; nơ, vòng cổ ngà và da để nguyên. Các vệt màu da còn sót ở mặt trong gấu váy cũng tính là vải. Dùng: python3 mau/nhan-vat-an/vai3d.py"""
import sys
from pathlib import Path
import cv2, numpy as np
from PIL import Image
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
GOC = Path(__file__).resolve().parents[2]; sys.path.insert(0, str(GOC / 'scripts/tu-do'))
from importlib import import_module
M = import_module('mat-na-vai'); S = M.S; EO = .633
d = M.doc('camille'); tam, y, x, P = M.trai(d); a = d['than']; a = a if a.shape[0] == S else cv2.resize(a, (S, S), interpolation=cv2.INTER_AREA)
h, s, v = cv2.split(cv2.cvtColor(a, cv2.COLOR_RGB2HSV)); tim = ((h > 122) & (h < 168) & (s > 48))[y, x] & (P[:, 1] > .40)
ix = d['ix'].astype(int); n = len(d['pos']); e = np.r_[ix[:, :2], ix[:, 1:]]; _, l = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)), False)
manh = l[ix[tam[y, x], 0]]; tong = np.bincount(manh, minlength=n); ti = np.bincount(manh, tim, n) / np.maximum(tong, 1); cao = np.bincount(manh, P[:, 1], n) / np.maximum(tong, 1)
V = tim | (ti[manh] > .6) & (cao[manh] < .62)          # mảnh ảnh của chân váy: lấy trọn, kể cả vệt da ở gấu
V &= ~((ti[manh] < .3) & (P[:, 1] < .75))              # vệt tím lem trên đùi, giày
vai, phu = np.zeros((S, S), np.uint8), np.zeros((S, S), np.uint8); vai[y, x] = V; phu[y, x] = 1
vai = cv2.morphologyEx(vai, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)) & phu; vai = cv2.morphologyEx(vai, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)); V = vai[y, x] > 0
ra = np.zeros((S, S, 3), np.uint8); ra[y, x, 0] = V & (P[:, 1] > EO); ra[y, x, 1] = V & (P[:, 1] <= EO)
kc, nn = cv2.distanceTransformWithLabels(1 - phu, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); tra = np.zeros((nn.max() + 1, 3), np.uint8); tra[nn[y, x]] = ra[y, x]; ra = np.where((kc[..., None] > 0) & (kc[..., None] < 24), tra[nn], ra)
o = cv2.resize(cv2.GaussianBlur(ra.astype(np.float32) * 255, (0, 0), 1.1), (1024, 1024), interpolation=cv2.INTER_AREA); o = np.clip((o - 127.5) * 1.5 + 127.5, 0, 255).astype(np.uint8)
p = GOC / 'site/neon/camille.mask.png'; Image.fromarray(o // 17 * 17).save(p, optimize=True); print('vải', int(V.sum()), 'áo', P[V & (P[:, 1] > EO), 1].max().round(3), 'váy', P[V, 1].min().round(3), p.stat().st_size // 1024, 'KB')
if len(sys.argv) > 1: z = a // 3 + (ra * np.array([170, 150, 0], np.uint8)); Image.fromarray(np.concatenate([a, z], 1)).resize((2400, 1200)).save(sys.argv[1])
