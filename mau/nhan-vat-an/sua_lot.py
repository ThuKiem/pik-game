"""Tô liền dải váy lót ở đầu đùi trên ảnh da camille.glb: trước đây dải này lẫn vệt màu da nên nhấc đùi cao thì mép trông rách.
Mép dưới là đường thẳng quanh đùi ở độ cao LOT (theo chiều cao người), khuất dưới gấu váy lúc đứng. Màu theo bộ đồ do mặt nạ vải lo (vai3d.py dùng cùng hàm dai_lot).
Đã chạy ngày 26/12/2026, chạy lại không đổi gì thêm. Dùng: python3 mau/nhan-vat-an/sua_lot.py, rồi python3 mau/nhan-vat-an/vai3d.py"""
import io, json, struct, sys
from pathlib import Path
import cv2, numpy as np
from PIL import Image
GOC = Path(__file__).resolve().parents[2]; sys.path.insert(0, str(GOC / 'scripts/tu-do')); LOT = .4535


def dai_lot(d, tam, y, x, P, manh, ti):
    """Điểm ảnh thuộc dải lót: mảnh ảnh của đùi (phần lớn là da, theo xương đùi), từ mép LOT trở lên."""
    goc = d['ix'].astype(int)[tam[y, x], 0]; dui = np.isin(np.array(d['xuong'])[d['sj'][np.arange(len(d['sj'])), d['sw'].argmax(1)]], ['LeftUpLeg', 'RightUpLeg'])[goc]
    n = len(ti); tong = np.maximum(np.bincount(manh, minlength=n), 1); cd = np.bincount(manh, dui, n) / tong; day = np.full(n, 9.); np.minimum.at(day, manh, P[:, 1])
    return (ti[manh] < .3) & (cd[manh] > .5) & (day[manh] < .40) & (P[:, 1] > LOT) & (P[:, 1] < .60)


if __name__ == '__main__':
    from importlib import import_module
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    M = import_module('mat-na-vai'); S = M.S; TEP = GOC / 'site/camille.glb'; d = M.doc('camille'); tam, y, x, P = M.trai(d); a = d['than']; assert a.shape[0] == S
    ix = d['ix'].astype(int); n = len(d['pos']); _, l = connected_components(coo_matrix((np.ones(2 * len(ix)), (np.r_[ix[:, 0], ix[:, 1]], np.r_[ix[:, 1], ix[:, 2]])), (n, n)), False); manh = l[ix[tam[y, x], 0]]
    h, s, _ = cv2.split(cv2.cvtColor(a, cv2.COLOR_RGB2HSV)); tim = ((h > 122) & (h < 168) & (s > 48))[y, x]; ti = np.bincount(manh, tim, n) / np.maximum(np.bincount(manh, minlength=n), 1); q = dai_lot(d, tam, y, x, P, manh, ti)
    m, phu = np.zeros((S, S), np.uint8), np.zeros((S, S), np.uint8); m[y[q], x[q]] = 1; phu[y, x] = 1; mau = np.median(a[y[q & tim], x[q & tim]], 0)
    # phần tím dưới mép LOT của cùng mảnh đùi trả về màu da bên cạnh; đệm màu ra 8 điểm ngoài mép mảnh cho khỏi lem lúc thu nhỏ
    mm = np.isin(manh, np.unique(manh[q])); kd = mm & (P[:, 1] < LOT) & (P[:, 1] > LOT - .05); da, du = np.zeros((S, S), np.uint8), np.zeros((S, S), np.uint8); mda = np.median(a[y[kd], x[kd]].astype(int), 0)
    lech = np.abs(a.astype(int) - mda).max(-1); k = mm & (P[:, 1] > LOT - .03) & (P[:, 1] <= LOT); du[y[k], x[k]] = 1; lem = (du > 0) & (cv2.dilate((lech > 16).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0); da[y[kd], x[kd]] = 1; da[lem | (lech > 10)] = 0
    _, nn = cv2.distanceTransformWithLabels(1 - da, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); bang = np.zeros((nn.max() + 1, 3), np.uint8); bang[nn[da > 0]] = a[da > 0]; ra = a.copy(); ra[lem] = bang[nn[lem]]
    ra[m > 0] = mau; ra[(cv2.dilate(m, np.ones((17, 17), np.uint8)) > 0) & (phu == 0)] = mau; print('dải lót', int(m.sum()), 'màu', mau, 'trả màu da', int(lem.sum()), 'điểm đổi', int((ra != a).any(-1).sum()))
    if '--xem' in sys.argv: Image.fromarray(np.concatenate([a, ra], 1)).save(sys.argv[-1]); sys.exit()
    b = TEP.read_bytes(); c = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + c]); B = b[28 + c:]; mat = next(t for t in j['materials'] if t['name'] == 'than'); im = j['images'][j['textures'][mat['pbrMetallicRoughness']['baseColorTexture']['index']]['extensions']['EXT_texture_webp']['source']]['bufferView']
    g = io.BytesIO(); Image.fromarray(ra).save(g, 'WEBP', quality=93, method=6); moi = b''
    for i, v in enumerate(j['bufferViews']): o = v.get('byteOffset', 0); k = g.getvalue() if i == im else B[o:o + v['byteLength']]; moi += b'\0' * (-len(moi) % 4); v['byteOffset'] = len(moi); v['byteLength'] = len(k); moi += k
    moi += b'\0' * (-len(moi) % 4); j['buffers'][0]['byteLength'] = len(moi); js = json.dumps(j, separators=(',', ':'), ensure_ascii=False).encode(); js += b' ' * (-len(js) % 4)
    TEP.write_bytes(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(moi)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(moi), 0x004E4942) + moi); print(len(b), '->', TEP.stat().st_size)
