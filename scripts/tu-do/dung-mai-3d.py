"""Mảnh tranh dùng cho đồ Cánh Mai trong trận (site/mai-3d.mjs): bông mai, bông hồng và đuôi khăn của Camille, đôi nơ tua của Hân.
Nguồn: mau/mu/canh-mai (món Trung duyệt 26/12/2026). Ra site/items/mu/mai-3d.webp, 1024 × 1024. Sửa chỗ đặt thì sửa cả bảng O trong mai-3d.mjs."""
from pathlib import Path
import numpy as np, cv2
from PIL import Image
G = Path(__file__).resolve().parents[2]; N = G / 'mau/mu/canh-mai'
def dan(o, a, x, y, w, h):
    """Đặt vừa khung, giữa khung, và loang màu viền ra vùng trong suốt để mép không ám nền."""
    k = min((w - 8) / a.shape[1], (h - 8) / a.shape[0]); c, r = round(a.shape[1] * k), round(a.shape[0] * k); p = a.astype(np.float32); p[..., :3] *= p[..., 3:] / 255; p = cv2.resize(p, (c, r), interpolation=cv2.INTER_AREA if k < 1 else cv2.INTER_CUBIC); p = np.clip(p, 0, 255); p[..., :3] = np.where(p[..., 3:] > 0, p[..., :3] / np.maximum(p[..., 3:], 1) * 255, 0)
    dx, dy = x + (w - c) // 2, y + (h - r) // 2; o[dy:dy + r, dx:dx + c] = np.clip(p, 0, 255); print([dx, dy, c, r])
def anh(ten): return np.asarray(Image.open(N / ten).convert('RGBA')).copy()
def hoa():
    im = np.asarray(Image.open(N / 'goc/hoa-mau.png').convert('RGB'))[60:950, 170:1080]; f = im.astype(int); v = ((f[..., 0] > 200) & (f[..., 1] > 150) & (f[..., 2] < 160)).astype(np.uint8)
    n, l, s, _ = cv2.connectedComponentsWithStats(cv2.morphologyEx(v, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))); m = (l == 1 + s[1:, 4].argmax()).astype(np.uint8); ds, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); m = cv2.drawContours(np.zeros_like(m), ds, -1, 1, -1)
    m = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15))); a = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.6) * 255; ys, xs = np.where(m); q = np.dstack([im, a.astype(np.uint8)])[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; r = max(q.shape[:2]); o = np.zeros((r, r, 4), np.uint8); y, x = (r - q.shape[0]) // 2, (r - q.shape[1]) // 2; o[y:y + q.shape[0], x:x + q.shape[1]] = q; return o
if __name__ == '__main__':
    o = np.zeros((1024, 1024, 4), np.uint8); dan(o, hoa(), 0, 0, 384, 384)
    k = anh('mon-mai-dau-camille.webp'); yy, xx = np.mgrid[:k.shape[0], :k.shape[1]]; r = np.hypot(xx - 346, yy - 243); hong = k.copy(); hong[..., 3] = np.minimum(k[..., 3], np.clip((95 - r) * 255, 0, 255)); hong[..., :3] = np.where((np.abs(r - 91.5) < 2.6)[..., None], (110, 44, 34), hong[..., :3]); dan(o, hong[148:339, 251:442], 384, 0, 256, 256)
    d = k.copy(); d[..., 3] = np.where((yy > 286) & (r > 60) & ~((yy < 318) & (xx < 262)) & ~((yy < 300) & (xx > 452)), k[..., 3], 0); d = d[286:, 190:]; dan(o, d, 640, 0, 384, 430)
    b = anh('mon-mai-dau-lyn.webp'); f = b.astype(int); n = (f[..., :3].min(-1) > 175) & (f[..., 2] >= f[..., 1] - 6); n = cv2.dilate(n.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0; b[n, 3] = 0
    dan(o, b[:, :473], 0, 436, 460, 584); dan(o, b[:, 505:], 470, 436, 460, 584)
    Image.fromarray(o).save(G / 'site/items/mu/mai-3d.webp', quality=92, method=6, exact=True)
