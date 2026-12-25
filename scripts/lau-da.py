"""Lau ảnh da của nhân vật: xóa vết loang nâu hằn trong ảnh gốc của Tripo trên tay, chân, bàn tay, cổ, đưa da thân về đúng tông da mặt (ảnh của lưới đầu).
Chỉ sửa điểm ảnh màu da trong ảnh thân, giữ nguyên lưới, xương và mọi ảnh khác. Dùng: python3 scripts/lau-da.py minh lan kens [--xem thư_mục]
Chạy lại nhiều lần được: da đã sạch thì gần như không đổi.
"""
import io, json, struct, sys
from pathlib import Path
import cv2, numpy as np
from PIL import Image
SITE = Path(__file__).resolve().parents[1] / 'site'


def mo(p):
    b = p.read_bytes(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); o = 20 + n; m = struct.unpack('<I', b[o:o + 4])[0]; return j, b[o + 8:o + 8 + m]


def ghi(p, j, khuc):
    b = b''
    for v, k in zip(j['bufferViews'], khuc): b += b'\0' * (-len(b) % 4); v['byteOffset'] = len(b); v['byteLength'] = len(k); b += k
    b += b'\0' * (-len(b) % 4); j['buffers'][0]['byteLength'] = len(b); t = json.dumps(j, separators=(',', ':'), ensure_ascii=False).encode(); t += b' ' * (-len(t) % 4)
    p.write_bytes(struct.pack('<4sII', b'glTF', 2, 28 + len(t) + len(b)) + struct.pack('<I4s', len(t), b'JSON') + t + struct.pack('<I4s', len(b), b'BIN\0') + b)


def mau_da(a):  # hue 8..36 độ, đủ no màu
    h = cv2.cvtColor(a, cv2.COLOR_RGB2HSV_FULL).astype(np.float32); return h[..., 0] * 360 / 255, h[..., 1] / 255, h[..., 2] / 255


def lau(ma, xem=None):
    p = SITE / f'{ma}.glb'; j, b = mo(p); khuc = [b[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']] for v in j['bufferViews']]
    nguon = lambda i: j['images'][j['textures'][j['materials'][i]['pbrMetallicRoughness']['baseColorTexture']['index']]['extensions']['EXT_texture_webp']['source']]['bufferView']
    dau = next(i for i, m in enumerate(j['materials']) if m['name'] == 'dau'); than = 1 - dau
    anh = lambda i: np.asarray(Image.open(io.BytesIO(khuc[nguon(i)])).convert('RGB'))
    d = anh(dau); h, s, v = mau_da(d); m = (h > 14) & (h < 34) & (s > .25) & (s < .62) & (v > .6); nen = np.median(d[m], 0)                                    # tông da mặt
    a = anh(than); h, s, v = mau_da(a); sang = (h > 10) & (h < 36) & (s > .27) & (s < .75) & (v > .55)
    vung = cv2.morphologyEx(sang.astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5), np.uint8)); vung = cv2.morphologyEx(vung, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (41, 41)))
    toi = ((h < 40) | (h > 350)) & (s > .25) & (v > .13) & (cv2.dilate(vung, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (57, 57))) > 0) & ((vung > 0) | (v < .6))                                                                                        # vệt nâu sẫm nằm lọt trong vùng da
    da = cv2.morphologyEx((sang | toi).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8)); n, nhan, tk, _ = cv2.connectedComponentsWithStats(da); da = (tk[nhan, 4] > 1500) & (da > 0); n, nhan, tk, _ = cv2.connectedComponentsWithStats((~da).astype(np.uint8)); vt = np.bincount(nhan.ravel(), v.ravel(), n) / np.maximum(tk[:, 4], 1); da |= (~da) & (tk[nhan, 4] < 2600) & (vt[nhan] < .62)   # đốm sẫm nằm lọt giữa da
    lum = a.astype(np.float32) @ np.float32([.3, .59, .11]); w = da.astype(np.float32); mo_ = lambda x, k: cv2.GaussianBlur(x, (0, 0), k); muot = mo_(lum * w, 26) / np.maximum(mo_(w, 26), 1e-3); giua = np.median(lum[da])
    khoi = np.clip((muot / giua) ** .35, .93, 1.04)[..., None]; moi = nen[None, None] * khoi; mem = np.clip(mo_(w, .8), 0, 1)[..., None]; o = np.clip(a * (1 - mem) + moi * mem, 0, 255).astype(np.uint8)
    f = io.BytesIO(); Image.fromarray(o).save(f, 'WEBP', quality=86, method=6); khuc[nguon(than)] = f.getvalue(); truoc = p.stat().st_size; ghi(p, j, khuc); print(ma, 'da mặt', nen.astype(int), 'vùng da', round(float(da.mean()), 3), truoc // 1024, '->', p.stat().st_size // 1024, 'KB')
    if xem: Image.fromarray(np.concatenate([a, o], 1)).resize((2000, 1000)).save(Path(xem) / f'lau-{ma}.jpg')


if __name__ == '__main__':
    xem = sys.argv[sys.argv.index('--xem') + 1] if '--xem' in sys.argv else None
    for m in [x for x in sys.argv[1:] if x != '--xem' and x != xem]: lau(m, xem)
