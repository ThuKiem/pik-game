"""Tách nền tím cho bảy món Cánh Mai (hoa mai vàng Tết) chụp từ ảnh Gemini. Giữ món lớn nhất ở giữa khung, mép mịn, màu mép lấy từ trong ra nên không ám tím."""
import sys, numpy as np, cv2
from PIL import Image
for ten, hop in {'ao': (300, 30, 1240, 1370), 'vot': (310, 30, 1260, 1370), 'mu': (285, 65, 1280, 625), 'giay': (235, 40, 1345, 700), 'bang-tay': (415, 15, 1155, 730), 'vo': (420, 15, 1150, 738), 'kinh': (130, 80, 1430, 660)}.items():
    a = np.asarray(Image.open(f'{sys.argv[1]}/mai-{ten}.jpg').convert('RGB')); x0, y0, x1, y1 = hop; q = a[y0:y1, x0:x1].astype(np.float32); H, W = q.shape[:2]
    hsv = cv2.cvtColor(q.astype(np.uint8), cv2.COLOR_RGB2LAB).astype(np.float32); nen = np.median(np.concatenate([hsv[:8].reshape(-1, 3), hsv[-8:].reshape(-1, 3)]), 0); d = np.linalg.norm((hsv - nen) * [.6, 1, 1.3], axis=-1); d = cv2.GaussianBlur(d, (0, 0), .7)
    f = (d < 13).astype(np.uint8); _, nh, st, _ = cv2.connectedComponentsWithStats(f, connectivity=4); ria = np.unique(np.concatenate([nh[0], nh[-1], nh[:, 0], nh[:, -1]])); ngoai = np.isin(nh, ria[ria > 0]) & (f > 0)
    ngoai |= np.isin(nh, [i for i in range(1, len(st)) if st[i, 4] > 500 and np.median(d[nh == i]) < 5])  # khoảng hở kín giữa hai món, trong gọng kính
    vat = (~ngoai).astype(np.uint8); n, k, s, _ = cv2.connectedComponentsWithStats(vat); vat = np.isin(k, [i for i in range(1, n) if s[i, 4] > 6000]).astype(np.uint8); vat = cv2.erode(vat, np.ones((3, 3), np.uint8))
    loi = cv2.erode(vat, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))); _, lab = cv2.distanceTransformWithLabels(1 - loi, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); y, x = np.where(loi > 0); bang = np.zeros((lab.max() + 1, 3), np.float32); bang[lab[y, x]] = q[y, x]; mau = np.where(loi[..., None] > 0, q, bang[lab])
    al = np.clip((cv2.GaussianBlur(vat.astype(np.float32), (0, 0), 1.1) - .22) / .56, 0, 1); im = Image.fromarray(np.dstack([mau, al * 255]).clip(0, 255).astype(np.uint8)); im = im.crop(im.getbbox()); im.save(f'{sys.argv[1]}/mon-mai-{ten}.webp', quality=95); print(ten, im.size)
