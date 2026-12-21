# Xoá nét viền nâu đỏ Tripo vẽ sẵn trên da tay, chân (ảnh màu gốc của GLB), chỉ trong vùng UV thuộc xương tay/chân.
# python3 -I scripts/xoa-vach-da.py <site/x.glb> <ảnh màu gốc 2048.png> <ra.glb> <thư mục ảnh kiểm> <ảnh pháp tuyến gốc 2048.png>
# Ảnh gốc: tách từ coordination/ban-giao/giao-dien-21-12/nhan-vat/<x>-goc.glb (ảnh 1 = màu, ảnh 0 = pháp tuyến).
# Chỉ sửa ảnh màu và ảnh pháp tuyến; ảnh kim loại/nhám, lưới, xương giữ nguyên byte.
import json, struct, io, sys
import numpy as np, cv2
from PIL import Image

src, base_png, dst, dbg = sys.argv[1:5]; nrm_png = sys.argv[5]
b = open(src, 'rb').read(); l = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + l]); bin0 = 20 + l + 8
binlen = struct.unpack('<I', b[20 + l:24 + l])[0]; B = b[bin0:bin0 + binlen]
CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
def acc(i):
    a = j['accessors'][i]; bv = j['bufferViews'][a['bufferView']]; dt = np.dtype(CT[a['componentType']]); n = NC[a['type']]
    off = bv.get('byteOffset', 0) + a.get('byteOffset', 0); st = bv.get('byteStride', dt.itemsize * n)
    raw = np.frombuffer(B, dtype=np.uint8, count=st * (a['count'] - 1) + dt.itemsize * n, offset=off)
    out = np.lib.stride_tricks.as_strided(raw, shape=(a['count'], dt.itemsize * n), strides=(st, 1)).copy().view(dt).reshape(a['count'], n)
    if a.get('normalized') and dt.kind in 'ui': out = out.astype(np.float32) / np.iinfo(dt).max
    return out
pr = j['meshes'][0]['primitives'][0]; at = pr['attributes']
uv = acc(at['TEXCOORD_0']); J = acc(at['JOINTS_0']).astype(int); Wt = acc(at['WEIGHTS_0']); idx = acc(pr['indices']).reshape(-1, 3)
names = [j['nodes'][i]['name'].split(':')[-1] for i in j['skins'][0]['joints']]
LIMB = {'LeftShoulder', 'RightShoulder', 'LeftArm', 'LeftForeArm', 'RightArm', 'RightForeArm', 'LeftUpLeg', 'LeftLeg', 'RightUpLeg', 'RightLeg'}
lim = np.array([n in LIMB for n in names])
vlimb = (Wt * lim[J]).sum(1)  # trọng số thuộc tay/chân của mỗi đỉnh
base = np.asarray(Image.open(base_png).convert('RGB')); H, Wd = base.shape[:2]
mask = np.zeros((H, Wd), np.uint8)
for t in idx:
    if vlimb[t].min() < .5: continue  # cả 3 đỉnh gần như chỉ theo tay/chân: bỏ bàn tay, vai, hông, đầu gối giáp quần
    p = np.round(uv[t] * [Wd, H] - .5).astype(np.int32)
    cv2.fillConvexPoly(mask, p, 255)
mask = cv2.dilate(mask, np.ones((5, 5), np.uint8))
def pass_(img):
    hsv = cv2.cvtColor(img, cv2.COLOR_RGB2HSV).astype(np.int16)
    L = cv2.cvtColor(img, cv2.COLOR_RGB2LAB)[..., 0]
    skin = (((hsv[..., 0] <= 22) | (hsv[..., 0] >= 172)) & (hsv[..., 1] >= 35) & (hsv[..., 1] <= 190) & (hsv[..., 2] >= 120)).astype(np.uint8) * 255
    skinC = cv2.morphologyEx(skin, cv2.MORPH_CLOSE, np.ones((15, 15), np.uint8))  # lấp nét mảnh nằm giữa da
    skinC = cv2.erode(skinC, np.ones((3, 3), np.uint8))
    bh = cv2.morphologyEx(L, cv2.MORPH_BLACKHAT, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (19, 19)))  # nét tối mảnh
    ln = ((bh > 9) & (skinC > 0) & (mask > 0)).astype(np.uint8) * 255
    ln = cv2.dilate(ln, np.ones((7, 7), np.uint8)) & cv2.erode(mask, np.ones((3, 3), np.uint8))
    # lấp bằng màu da lân cận (chỉ lấy điểm da không thuộc nét), không kéo màu tối ở mép mảnh UV vào
    w = ((skin > 0) & (ln == 0) & (mask > 0)).astype(np.float32)
    num = cv2.GaussianBlur(img.astype(np.float32) * w[..., None], (0, 0), 5); den = cv2.GaussianBlur(w, (0, 0), 5)[..., None]
    fill = np.where(den > .03, num / np.maximum(den, 1e-6), img).clip(0, 255).astype(np.uint8)
    res = np.where((ln > 0)[..., None] & (den > .03), fill, img)
    return res, ln, skinC
out, line, skinC = pass_(base)
out, l2, _ = pass_(out)
line = line | l2
print('điểm ảnh sửa', int((line > 0).sum()), 'vùng tay chân', int((mask > 0).sum()))
cv2.imwrite(dbg + '/mask.png', mask); cv2.imwrite(dbg + '/line.png', line)
Image.fromarray(out).save(dbg + '/base-moi.png')
# bản đồ pháp tuyến: Tripo khắc rãnh theo đúng các nét này, ánh sáng toon biến rãnh thành vạch tối. Làm phẳng rãnh trên da tay chân.
nrm = np.asarray(Image.open(nrm_png).convert('RGB').resize((1024, 1024), Image.LANCZOS))
skin1 = cv2.resize(((skinC > 0) & (mask > 0)).astype(np.uint8) * 255, (1024, 1024), interpolation=cv2.INTER_NEAREST)
nx = nrm[..., 0].astype(np.int16) - 128; ny = nrm[..., 1].astype(np.int16) - 128
dev = np.sqrt(nx * nx + ny * ny)
dl = cv2.GaussianBlur(dev.astype(np.float32), (0, 0), 6)
groove = ((dev > 22) & (dev > dl + 12) & (skin1 > 0)).astype(np.uint8) * 255
line1 = cv2.dilate(cv2.resize(line, (1024, 1024), interpolation=cv2.INTER_AREA), np.ones((5, 5), np.uint8))
groove = (cv2.dilate(groove, np.ones((3, 3), np.uint8)) | ((line1 > 0) & (dev > 10)).astype(np.uint8) * 255) & cv2.erode(skin1, np.ones((3, 3), np.uint8))
groove = cv2.dilate(groove, np.ones((3, 3), np.uint8)) & skin1
nout = cv2.inpaint(nrm, groove, 3, cv2.INPAINT_TELEA)
print('pháp tuyến sửa', int((groove > 0).sum()))
cv2.imwrite(dbg + '/groove.png', groove); Image.fromarray(nout).save(dbg + '/nrm-moi.png')
# đóng gói lại: chỉ thay ảnh màu và pháp tuyến, giữ nguyên byte ảnh kim loại/nhám
m = j['materials'][0]; pbr = m['pbrMetallicRoughness']
tsrc = lambda t: j['textures'][t['index']].get('source', j['textures'][t['index']].get('extensions', {}).get('EXT_texture_webp', {}).get('source'))
bi = tsrc(pbr['baseColorTexture']); bview = j['images'][bi]['bufferView']; nview = j['images'][tsrc(m['normalTexture'])]['bufferView']
o2 = io.BytesIO(); Image.fromarray(nout).save(o2, 'WEBP', quality=80, method=6); nd2 = o2.getvalue()
o = io.BytesIO(); Image.fromarray(out).save(o, 'WEBP', quality=82, method=6); nd = o.getvalue()
new = bytearray()
for vi, bv in enumerate(j['bufferViews']):
    d = B[bv.get('byteOffset', 0):bv.get('byteOffset', 0) + bv['byteLength']]
    if vi == bview: d = nd
    if vi == nview: d = nd2
    while len(new) % 4: new += b'\0'
    bv['byteOffset'] = len(new); bv['byteLength'] = len(d); new += d
while len(new) % 4: new += b'\0'
j['buffers'][0]['byteLength'] = len(new)
js = json.dumps(j, separators=(',', ':'), ensure_ascii=False).encode()
while len(js) % 4: js += b' '
res = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(new)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(new), 0x004E4942) + bytes(new)
open(dst, 'wb').write(res); print(dst, len(b), '->', len(res))
