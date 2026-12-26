"""Bộ Cánh Mai: tách nền tím cho mọi món từ ảnh Gemini chụp ở mau/mu/canh-mai/goc (quần áo và đồ đội đầu riêng chín người, năm món dùng chung). Mép mịn, màu mép lấy từ trong ra nên không ám tím.
Dùng: python3 scripts/tu-do/cat-mon-canh-mai.py mau/mu/canh-mai/goc"""
import sys, numpy as np, cv2
from PIL import Image
HOP = {  # tên món: (ảnh gốc, khung trái, trên, phải, dưới)
    'bo-moon': ('nu-1', 45, 85, 735, 1330), 'bo-lyn': ('nu-1', 785, 75, 1545, 1350), 'bo-ian': ('nu-2', 55, 70, 790, 1290), 'bo-lan': ('nu-3', 35, 78, 745, 1350), 'bo-camille': ('nu-3', 810, 105, 1500, 1355),
    'bo-truu': ('nam-1', 50, 52, 812, 1372), 'bo-su': ('nam-1', 840, 332, 1530, 1368), 'bo-kens': ('nam-2', 10, 98, 722, 1368), 'bo-minh': ('nam-2', 765, 52, 1545, 1372),
    'dau-moon': ('dau-moon', 322, 58, 1240, 698), 'dau-lan': ('dau-lan', 284, 74, 1288, 678), 'dau-lyn': ('dau-lyn', 270, 68, 1270, 686), 'dau-ian': ('dau-ian', 300, 58, 1284, 696), 'dau-camille': ('dau-camille', 516, 34, 1054, 722),
    'dau-truu': ('dau-truu', 326, 54, 1252, 712), 'dau-kens': ('dau-kens', 316, 20, 1244, 720), 'dau-minh': ('dau-minh', 314, 54, 1246, 722), 'dau-su': ('dau-su', 336, 72, 1234, 686),
    'giay': ('giay', 292, 8, 1276, 700), 'kinh': ('kinh', 124, 40, 1438, 712), 'bang-tay': ('bang-tay', 502, 24, 1064, 730), 'vo': ('vo', 484, 16, 1088, 732), 'vot-a': ('vot-ab', 40, 4, 708, 1395), 'vot-b': ('vot-ab', 876, 4, 1546, 1395), 'vot-c': ('vot-c', 776, 4, 1446, 1395)}
for ten, (goc, *hop) in HOP.items():
    a = np.asarray(Image.open(f'{sys.argv[1]}/{goc}.jpg').convert('RGB')); x0, y0, x1, y1 = hop; q = a[y0:y1, x0:x1]; Z = 3 if ten == 'vo' else 2; q = cv2.resize(q, None, fx=Z, fy=Z, interpolation=cv2.INTER_CUBIC).astype(np.float32); H, W = q.shape[:2]  # phóng lên rồi mới tách để nét viền mảnh không bị ăn mất
    hsv = cv2.cvtColor(q.astype(np.uint8), cv2.COLOR_RGB2LAB).astype(np.float32); nen = np.median(np.concatenate([hsv[:8].reshape(-1, 3), hsv[-8:].reshape(-1, 3)]), 0); d = np.linalg.norm((hsv - nen) * [.6, 1, 1.3], axis=-1); d = cv2.GaussianBlur(d, (0, 0), .7)
    f = (d < 13).astype(np.uint8); _, nh, st, _ = cv2.connectedComponentsWithStats(f, connectivity=4); ria = np.unique(np.concatenate([nh[0], nh[-1], nh[:, 0], nh[:, -1]])); ngoai = np.isin(nh, ria[ria > 0]) & (f > 0)
    ngoai |= np.isin(nh, [i for i in range(1, len(st)) if st[i, 4] > 160 * Z and np.median(d[nh == i]) < 10])  # khoảng hở kín giữa hai món, trong gọng kính
    vat = (~ngoai).astype(np.uint8); n, k, s, _ = cv2.connectedComponentsWithStats(vat); vat = np.isin(k, [i for i in range(1, n) if s[i, 4] > 9000 * Z * Z]).astype(np.uint8); vat = cv2.erode(vat, np.ones((3, 3), np.uint8), iterations=Z)
    loi = cv2.erode(vat, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))); _, lab = cv2.distanceTransformWithLabels(1 - loi, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); y, x = np.where(loi > 0); bang = np.zeros((lab.max() + 1, 3), np.float32); bang[lab[y, x]] = q[y, x]; mau = np.where(loi[..., None] > 0, q, bang[lab])
    al = np.clip((cv2.GaussianBlur(vat.astype(np.float32), (0, 0), 1.1) - .22) / .56, 0, 1); im = Image.fromarray(np.dstack([mau, al * 255]).clip(0, 255).astype(np.uint8)); im = im.crop(im.getbbox()); im = im.resize((round(im.width / Z * 1.0), round(im.height / Z * 1.0)), Image.LANCZOS) if Z == 2 else im.resize((round(im.width / 2), round(im.height / 2)), Image.LANCZOS); im.save(f'{sys.argv[1]}/../mon-mai-{ten}.webp', quality=95); print(ten, im.size)
