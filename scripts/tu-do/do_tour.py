"""Đồ World Tour: đo mốc áo và váy trên ảnh Gemini vẽ nhìn thẳng, để hoa_tiet_mua.py kéo tranh lên người mà không phải ghi mốc bằng tay.
Ảnh ở mau/world-tour/ao-*.webp: rộng 1306, áo cổ tròn ngắn tay ở trên, váy trơn ở dưới, nền tím nhạt phẳng, trục giữa x = 653."""
from pathlib import Path
import cv2, numpy as np
from PIL import Image

MAU = Path(__file__).resolve().parents[2] / 'mau/world-tour'
GIUA = 653


def ghep(ao, quan, lech, ra, tro=False):
    """Hai ảnh chụp phóng to (áo, váy) của cùng một hình, ảnh váy lệch xuống lech điểm ảnh -> một ảnh đủ bộ. tro: có con trỏ chuột lọt vào giữa khung thì vá."""
    a, b = (np.asarray(Image.open(p).convert('RGB'))[:, :1306].copy() for p in (ao, quan))
    for im in (a, b) if tro else ():
        m = np.zeros(im.shape[:2], np.uint8); cv2.rectangle(m, (652, 347), (672, 377), 255, -1); im[:] = cv2.inpaint(im, m, 5, cv2.INPAINT_TELEA)
    lech = round(lech); cat = lech + 60; o = np.empty((lech + b.shape[0], 1306, 3), np.uint8); o[:lech + 60] = a[:cat]; o[lech + 60:] = b[60:]
    MAU.mkdir(exist_ok=True); Image.fromarray(o[:-4]).save(MAU / f'{ra}.webp', quality=93, method=6); return o


def do_moc(p):
    a = np.asarray(Image.open(p).convert('RGB')).astype(np.float32); B = np.median(np.concatenate([a[:6].reshape(-1, 3), a[:, :6].reshape(-1, 3)]), 0); gan = (np.abs(a - B).max(-1) < 13).astype(np.uint8)
    _, nh = cv2.connectedComponents(gan, connectivity=4); ria = np.concatenate([nh[0], nh[:, 0], nh[:, -1], nh[-1]]); vat = ~np.isin(nh, np.unique(ria[ria > 0]))  # nền là vùng tím nhạt nối với mép ảnh: áo nhạt màu vẫn tính là vải
    vat = cv2.morphologyEx(vat.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)) > 0; H = len(a); L, R = np.zeros(H), np.zeros(H)
    for y in range(H):
        if not vat[y, GIUA - 3:GIUA + 4].any(): continue
        l = r = GIUA
        while l > 0 and vat[y, l - 1]: l -= 1
        while r < 1305 and vat[y, r + 1]: r += 1
        L[y], R[y] = l, r
    dinh = np.where(vat[:, 400:900].any(1))[0][0]                                        # chỗ cao nhất của cổ áo
    rong = R - L; nach = next(y for y in range(dinh + 200, dinh + 480) if 380 < rong[y] < 520 and 380 < rong[y + 4] < 520)   # hết tay áo, còn thân áo
    goc = next(y for y in range(nach + 150, nach + 480) if L[y + 6] - L[y] > 4 and R[y] - R[y + 6] > 4) + 2                   # góc gấu áo: váy hẹp vào
    than = np.arange(nach + 4, goc - 6); l0, r0 = L[than[:20]].mean(), R[than[:20]].mean()
    moc = [int(v) for v in np.linspace(than[0], than[-1], 6)]; tren = [(dinh + 78, 14), (dinh + 150, -3), (dinh + 230, -7)]
    ao = dict(L=[(y, l0 - k) for y, k in tren] + [(y, L[y - 3:y + 4].mean() + 3) for y in moc], R=[(y, r0 + k) for y, k in tren] + [(y, R[y - 3:y + 4].mean() - 3) for y in moc], co=int(dinh + 154), gau=int(goc + 2), vong=26, tay=[(GIUA - 285, int(dinh + 222)), (GIUA + 285, int(dinh + 222))],
              bo=[(GIUA + s * x, int(dinh + y)) for s, ds in ((-1, ((152, -20), (148, 30), (134, 74), (100, 118), (54, 146), (0, 158))), (1, ((54, 146), (100, 118), (134, 74), (148, 30), (152, -20)))) for x, y in ds])
    het = max(y for y in range(goc + 200, H) if L[y]); ve = next(y for y in range(goc + 280, het) if rong[y + 6] < rong[y] - 8)
    # cạp váy may rời: có một nét ngang đậm dưới gấu áo ở giữa thân
    cot = cv2.GaussianBlur(a[goc + 26:goc + 90, GIUA - 30:GIUA + 30].mean((1, 2))[:, None], (0, 0), 1.2)[:, 0]; nen = np.median(cot); net = np.where(cot < nen - 12)[0]; cap = int(goc + 26 + net[-1] + 8) if len(net) and net[-1] > 14 else int(goc + 34)
    mq = [int(v) for v in np.linspace(goc + 16, ve - 6, 6)]
    return dict(ao=ao, quan=dict(L=[(y, L[y - 2:y + 3].mean() + 3) for y in mq], R=[(y, R[y - 2:y + 3].mean() - 3) for y in mq], tren=cap, gau=int(het - 22), vong=(30, 40)), tep=str(p))


def ve_thu(p, ra):
    """Vẽ các mốc lên ảnh để xem đo đúng chưa."""
    a = np.asarray(Image.open(p).convert('RGB')).copy(); d = do_moc(p)
    for phan, mau in (('ao', (255, 0, 120)), ('quan', (0, 90, 255))):
        for k in 'LR': cv2.polylines(a, [np.int32([(x, y) for y, x in d[phan][k]])], False, mau, 3)
    cv2.polylines(a, [np.int32(d['ao']['bo'])], True, (0, 160, 0), 3)
    for x, y in d['ao']['tay']: cv2.circle(a, (int(x), int(y)), 9, (255, 120, 0), -1)
    for y, m in ((d['ao']['co'], (0, 160, 0)), (d['ao']['gau'], (255, 0, 120)), (d['quan']['tren'], (0, 90, 255)), (d['quan']['gau'], (0, 90, 255))): cv2.line(a, (560, y), (746, y), m, 3)
    Image.fromarray(a).save(ra)
