"""Cắt tờ kính Gemini vẽ (nền xám phẳng, mỗi cột một cặp: hàng trên nhìn chéo, hàng dưới nhìn thẳng) thành hình nền trong.
Dùng: python3 mau/kinh-basic/cat.py <tờ.png> <mã,mã,...> [thư mục ra]  (mã nhân vật theo thứ tự cột, dấu - là bỏ cột). Cần numpy, opencv, Pillow.
Ra: mau/trang-bi/kinh-basic/<mã>.png (hình món) và mau/deo/kinh-basic/<mã>.png (nhìn thẳng, để đeo lên người).
Ảnh nhìn thẳng: tròng vẽ lại thành màu chuyển sạch (bỏ càng kính Gemini vẽ sau tròng) và trong một phần, đeo lên vẫn thấy mắt (Trung: không che nhiều khuôn mặt)."""
import sys
from pathlib import Path
import cv2, numpy as np
from PIL import Image

MAU = Path(__file__).resolve().parents[1]
e = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))


def nen_cua(f):
    """Nền: màu xám phẳng loang từ mép tờ, cộng các ô nền bị món vây kín (giữa càng và gọng) nếu đúng màu nền và phẳng."""
    H, W = f.shape[:2]; bg = np.median(f[:12].reshape(-1, 3), 0); d = np.abs(f - bg).max(-1); m = cv2.morphologyEx((d < 16).astype(np.uint8), cv2.MORPH_OPEN, e(3))
    n, nh, st, _ = cv2.connectedComponentsWithStats(m, connectivity=4); ra = np.zeros((H, W), bool)
    for i in range(1, n):
        x, y, w, h, s = st[i]; o = nh == i
        if x == 0 or y == 0 or x + w == W or y + h == H or s > 150 and d[o].mean() < 5: ra |= o
    return ra, bg


def tim(nen):
    """Các cặp kính trên tờ: mỗi hàng là danh sách mặt nạ theo thứ tự trái sang phải (cột không cần đều nhau)."""
    vat = cv2.morphologyEx((~nen).astype(np.uint8), cv2.MORPH_OPEN, e(3)); n, nh, st, tam = cv2.connectedComponentsWithStats(vat); lon = [i for i in range(1, n) if st[i, 4] > st[1:, 4].max() * .3]
    return nh, st, [sorted((i for i in lon if (tam[i][1] > nen.shape[0] / 2) == r), key=lambda i: tam[i][0]) for r in (False, True)]


def mot(f, bg, nh, st, i):
    H, W = nh.shape; x, y, w, h = st[i, :4]; print('  ', w, h); ax, ay, bx, by = max(0, x - 8), max(0, y - 8), min(W, x + w + 8), min(H, y + h + 8); q = (nh[ay:by, ax:bx] == i).astype(np.uint8); o = f[ay:by, ax:bx]
    # mép: bỏ vòng điểm ảnh pha màu nền xám, lấy màu nét viền ngay bên trong rồi làm mịn
    trong = cv2.erode(q, e(3)) > 0; _, nl = cv2.distanceTransformWithLabels((~trong).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); ys, xs = np.where(trong); b = np.zeros((nl.max() + 1, 3), np.float32); b[nl[ys, xs]] = o[ys, xs]; F = b[nl]
    al = np.clip(cv2.GaussianBlur(q.astype(np.float32), (0, 0), 1.1) * 1.3 - .22, 0, 1)
    r = np.dstack([np.where(trong[..., None], o, F), al * 255]); ys, xs = np.where(al > .04)
    return Image.fromarray(np.clip(r[ys.min():ys.max() + 1, xs.min():xs.max() + 1] + .5, 0, 255).astype(np.uint8))


def vung_trong(a):
    """Mặt nạ hai tròng: loang từ giữa tròng tới nét viền trong của gọng, rồi lấy bao lồi (tròng nào cũng lồi)."""
    h, w = a.shape[:2]; c = cv2.GaussianBlur(a[..., :3].astype(np.float32), (0, 0), .8); g = np.hypot(cv2.Sobel(c, cv2.CV_32F, 1, 0), cv2.Sobel(c, cv2.CV_32F, 0, 1)).max(-1) / 4; ra = []
    di = ((g < NGUONG) & (a[..., 3] > 250)).astype(np.uint8); di = cv2.erode(di, np.ones((2, 2), np.uint8))
    n, nh, st, _ = cv2.connectedComponentsWithStats(di, connectivity=4)
    for x0, x1 in ((0, w // 2), (w // 2, w)):
        q = nh[int(h * .25):int(h * .8), x0 + int(w * .08):x1 - int(w * .08)]; i = np.bincount(q[q > 0]).argmax(); v = (nh == i).astype(np.uint8); v = cv2.morphologyEx(v, cv2.MORPH_OPEN, e(5))
        ra.append(v)
    # vệt loáng của Gemini chặn vùng loang ở góc trên trái mỗi tròng: lấy thêm phần soi gương của tròng kia
    tr, ph = ra; d = [cv2.boundingRect(q) for q in ra]; lech = d[0][0] + d[1][0] + d[1][2]; ra = []
    M = np.float32([[-1, 0, lech - 1], [0, 1, 0]])
    for v, kia in ((tr, ph), (ph, tr)):
        u = v | cv2.warpAffine(kia, M, (w, h), flags=cv2.INTER_NEAREST); hull = cv2.convexHull(np.concatenate(cv2.findContours(u, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0])); m = np.zeros((h, w), np.uint8); cv2.fillPoly(m, [hull], 1); m = cv2.dilate(m, e(3)); ra.append(m); print('   tròng', cv2.boundingRect(m), 'loang/bao lồi %.2f' % (v.sum() / m.sum()))
    return ra


NGUONG, DAM = 9., (.60, .40)  # ngưỡng nét viền; độ đậm của tròng ở đỉnh và ở đáy


def trong_sach(im):
    a = np.asarray(im).astype(np.float32); h, w = a.shape[:2]; X, Y = np.meshgrid(np.arange(w), np.arange(h)); ra = a.copy()
    for k, m in enumerate(vung_trong(a)):
        ys, xs = np.where(m); y0, y1 = ys.min(), ys.max(); hang = []
        for y in range(y0, y1 + 1):
            x = np.where(m[y])[0]; r = x[-1] - x[0]; f = (.56, .84) if k == 0 else (.46, .68); hang.append(np.median(a[y, x[0] + int(r * f[0]):x[0] + int(r * f[1]) + 1, :3], 0))
        hang = np.array(hang); b = min(8, len(hang) // 5); hang[:b] = hang[b]; hang[-b:] = hang[-b - 1]; hang = cv2.GaussianBlur(np.pad(hang, ((20, 20), (0, 0)), 'edge').astype(np.float32), (1, 0), sigmaX=.01, sigmaY=5)[20:-20]
        v = np.clip((Y - y0) / (y1 - y0), 0, 1); mau = hang[np.clip(Y - y0, 0, y1 - y0)]; al = DAM[0] + (DAM[1] - DAM[0]) * v
        # một vệt loáng chéo ở góc trên trái, mờ dần xuống dưới
        u = (X - xs.min()) / (xs.max() - xs.min()) + v * .42; loa = np.clip(1 - np.abs(u - .40) / .13, 0, 1) ** .35 * np.clip(1.05 - v * 1.15, 0, 1) * .42
        xam = mau.mean(-1, keepdims=True); mau = np.clip(xam + (mau - xam) * 1.35, 0, 255); mau = mau * (1 - loa[..., None]) + 255 * loa[..., None]; al = al + (1 - al) * loa * .35
        mm = cv2.GaussianBlur(m.astype(np.float32), (0, 0), .8)[..., None]; ra[..., :3] = ra[..., :3] * (1 - mm) + mau * mm; ra[..., 3:] = ra[..., 3:] * (1 - mm) + al[..., None] * 255 * mm
    return Image.fromarray(np.clip(ra + .5, 0, 255).astype(np.uint8))


def ro(im, thang):
    """Gọng đen, mắt kính trong (tờ den-*): trong tròng, chỗ sáng hơn nền thành loáng trắng mờ, chỗ tối hơn (đệm mũi, nét) giữ lại theo độ đậm. thang: ảnh nhìn thẳng, hai tròng đối xứng."""
    a = np.asarray(im).astype(np.float32); h, w = a.shape[:2]; m = np.zeros((h, w), np.uint8)
    for q in (vung_trong(a) if thang else [cv2.erode(q, e(3)) for q in vung_cheo(a)]): m |= q
    v = a[..., :3].mean(-1); nen_ = np.percentile(v[m > 0], 12); sang = np.clip((v - nen_) / (255 - nen_), 0, 1) * 1.15; toi = np.clip((nen_ - 10 - v) / nen_, 0, 1) * 1.5; al = np.clip(.06 + sang * .9 + toi, 0, .92); mau = np.where((toi > sang)[..., None], a[..., :3] * .6, np.float32([226, 238, 248]) + np.clip(sang * 6, 0, 1)[..., None] * np.float32([29, 17, 7]))
    mm = cv2.GaussianBlur(m.astype(np.float32), (0, 0), .7)[..., None]; r = a.copy(); r[..., :3] = a[..., :3] * (1 - mm) + mau * mm; r[..., 3:] = a[..., 3:] * (1 - mm) + al[..., None] * 255 * mm; return Image.fromarray(np.clip(r + .5, 0, 255).astype(np.uint8))


def vung_cheo(a):
    """Hai tròng ở ảnh nhìn chéo: hai vùng kín lớn nhất sau khi bỏ nét tối của gọng."""
    v = cv2.GaussianBlur(a[..., :3].mean(-1), (0, 0), .7); di = ((v > 104) & (a[..., 3] > 250)).astype(np.uint8); n, nh, st, _ = cv2.connectedComponentsWithStats(di, connectivity=4); ra = []
    for i in sorted(range(1, n), key=lambda i: -st[i, 4])[:2]:
        hull = cv2.convexHull(np.concatenate(cv2.findContours((nh == i).astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0])); m = np.zeros(v.shape, np.uint8); cv2.fillPoly(m, [hull], 1); ra.append(cv2.dilate(m, e(3))); print('   tròng chéo', cv2.boundingRect(m))
    return ra


if __name__ == '__main__':
    f = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(np.float32); H, W = f.shape[:2]; ma = sys.argv[2].split(','); nen, bg = nen_cua(f); nh, st, hang = tim(nen); print(W, H, 'nền', bg, 'số cặp', [len(q) for q in hang]); assert all(len(q) == len(ma) for q in hang)
    for i, k in enumerate(ma):
        if k == '-': continue
        for r, thu_muc in enumerate(('trang-bi', 'deo')):
            ra = Path(sys.argv[3] if len(sys.argv) > 3 else MAU) / thu_muc / 'kinh-basic' / f'{k}.png'; ra.parent.mkdir(exist_ok=True, parents=True); print(k, thu_muc); im = mot(f, bg, nh, st, hang[r][i]); im = ro(im, r) if 'den' in Path(sys.argv[1]).stem else trong_sach(im) if r else im; im.save(ra, optimize=True)
