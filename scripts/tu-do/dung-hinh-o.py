"""Hình của mọi món trong Cửa hàng, Tủ đồ và ô bên nhân vật: chỉ món đồ, nền trong, không bệ, không bóng đổ.
Ra: site/items/o/<mã>.webp (tối đa 330 x 270), shop-art.mjs đặt vào giữa khung kem. Dùng: python3 scripts/tu-do/dung-hinh-o.py [mua | kinh-basic | basic <mã> ...]
Nguồn: món vốn có dựng từ mau/trang-bi, Bộ Basic từ mau/bo-basic, giày và vệt bóng từ mau/o-do, quần áo và vợt thuê cắt từ
bảng tranh mau/cua-hang, Pock!, động tác và sticker từ site/shop/mon-4.webp, mon-5.webp. Món mới phải có hình ở đây.
"""
import importlib, sys
from pathlib import Path
import cv2, numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).parent))
T = importlib.import_module('dung-hinh-trang-bi')
RA = T.RA / 'o'


def luu(ma, c, al):
    ys, xs = np.where(al > .04); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    im = np.dstack([np.clip(c, 0, 255), al * 255])[y0:y1, x0:x1]
    im = Image.fromarray(np.clip(im + .5, 0, 255).astype(np.uint8)); im.thumbnail((330, 270), Image.LANCZOS)
    im.save(RA / f'{ma}.webp', quality=88, method=6)


def kinh_basic():
    # Kính có sẵn: mỗi nhân vật một kiểu (artMon trong site/index.html chọn theo người). Tệp không kèm mã người chỉ để dự phòng, lấy kiểu của Trung.
    import kinh_basic as K
    for ai in K.KIEU:
        p = T.GOC / 'mau/trang-bi/kinh-basic' / f'{K.MUON.get(ai, ai)}.png'; a = np.asarray(Image.open(p).convert('RGBA')).astype(np.float32)
        for ma in ['kinh-basic-' + ai] + ['kinh-basic'] * (ai == 'truu'): luu(ma, a[..., :3], a[..., 3] / 255)


def von_co():
    """Dựng mỗi món trên nền đen rồi nền trắng, không bóng: chênh lệch cho ra độ trong."""
    ra, ma = {}, None
    T.bong = lambda o, *a, **k: o; T.xuat = lambda ten, o, thap=False: ra.setdefault(ten, []).append(o.astype(np.float32))
    for ma, ve in T.tat_ca().items():
        for v in (0, 255):
            T.nen = lambda v=v: np.full((T.H0, T.W0, 3), v, np.float32); ve()
        den, trang = ra[ma]; al = np.clip(1 - (trang - den).mean(-1) / 255, 0, 1); luu(ma, den / np.maximum(al, .02)[..., None], al)


def cat_nen(o, sang=150):
    """Bỏ nền kem, bệ và bóng: loang từ mép ảnh qua các điểm màu kem, dừng ở nét viền của món."""
    o = cv2.resize(o, None, fx=3, fy=3, interpolation=cv2.INTER_CUBIC).clip(0, 255); r, g, b = o[..., 0], o[..., 1], o[..., 2]
    kem = (r - b > 7) & (r - b < 62) & (np.abs(r - g) < 26) & (g > b) & (g > sang)
    kem = cv2.morphologyEx(kem.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    h, w = kem.shape; loang = np.zeros((h + 2, w + 2), np.uint8); m = kem.copy()
    for x, y in [(x, y) for x in range(0, w, 6) for y in (0, h - 1)] + [(x, y) for y in range(0, h, 6) for x in (0, w - 1)]:
        if m[y, x] == 1: cv2.floodFill(m, loang, (x, y), 2, flags=4)
    vat = (m != 2).astype(np.uint8); vat = cv2.morphologyEx(vat, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
    n, nh, st, _ = cv2.connectedComponentsWithStats(vat); lon = st[1:, 4].max()
    giu = np.isin(nh, [i for i in range(1, n) if st[i, 4] > lon * .004 and st[i, 2] < 4.5 * st[i, 3]])
    return o, giu


def mep_sach(o, giu, vao=3):
    """Lùi mép vào trong nét viền rồi lan màu viền ra ngoài, để mép không còn dính màu nền cũ."""
    e = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n)); u = giu.astype(np.uint8)
    trong = cv2.erode(u, e(2 * vao + 3)).astype(bool)
    _, nh = cv2.distanceTransformWithLabels((~trong).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    ys, xs = np.where(trong); b = np.zeros((nh.max() + 1, 3), np.float32); b[nh[ys, xs]] = o[ys, xs]
    al = cv2.GaussianBlur((cv2.GaussianBlur(cv2.erode(u, e(2 * vao - 1)) * 255, (0, 0), 1.6) > 127).astype(np.float32), (0, 0), .9)
    return np.where(trong[..., None], o, b[nh]), al


def cat(o, sang=150):
    return mep_sach(*cat_nen(o, sang))


def o_tranh(tep, x, y, h, w=None):
    s = np.asarray(Image.open(T.GOC / 'mau/cua-hang' / tep).convert('RGB')).astype(np.float32); w = w or h * 1.32
    return s[max(0, int(y - h / 2)):int(y + h / 2), max(0, int(x - w / 2)):int(x + w / 2)]


def danh_muc():
    # tâm và cỡ ô như paintArt trong site/shop-art.mjs. Sáu bộ quần áo lấy từ mau/trang-phuc (theo_mua)
    for i, ma in enumerate('vot-gach-bong vot-den-long vot-la-dua vot-guong-bac vot-song-dien vot-dai-ngan-ha'.split()):
        luu(ma, *cat(o_tranh('03-vot-giay.png', [251, 532, 813, 1094][i % 4], [163, 403][i // 4], [232, 228][i // 4], 262)))


def dong_tac():
    # ô 256 x 256 trong bảng nền trong, cùng thứ tự với effects, poses của site/portrait-205.mjs
    o = [('mon-4.webp', 3, 'pock')] + [('mon-5.webp', i, m) for i, m in enumerate('an-mung-xoay-vot an-mung-nhay-cang giao-bong-tung-cao intro-buoc-ra-san sticker-bieu-cam-6-nhan-vat sticker-cau-cua-mieng-san-pickleball'.split())]
    for tep, i, ma in o:
        a = np.asarray(Image.open(T.GOC / 'site/shop' / tep).convert('RGBA').crop((i % 4 * 256, i // 4 * 256, i % 4 * 256 + 256, i // 4 * 256 + 256))).astype(np.float32); luu(ma, a[..., :3], a[..., 3] / 255)


def theo_mua():
    # đồ theo mùa Gemini vẽ, đã tách nền bằng dung-do-mua.py (tệp -ong là ống vớ để đeo, không phải hình món)
    # Bộ quần áo World Tour, theo mùa và sáu bộ Cửa hàng có hình riêng ở mau/trang-phuc/mon: <mã>-nam -> <mã>.webp, <mã>-nu -> <mã>-nu.webp
    bo = sorted((T.GOC / 'mau/trang-phuc/mon').glob('*.webp')); co = {p.stem.rsplit('-', 1)[0] for p in bo}
    for p in bo: a = np.asarray(Image.open(p).convert('RGBA')).astype(np.float32); luu(p.stem.removesuffix('-nam'), a[..., :3], a[..., 3] / 255)
    for p in [*(T.GOC / 'mau/theo-mua').glob('*.png'), *(T.GOC / 'mau/world-tour').glob('*.png')]:
        if p.stem.endswith('-ong') or p.stem in co: continue
        a = np.asarray(Image.open(p).convert('RGBA')).astype(np.float32); luu(p.stem, a[..., :3], a[..., 3] / 255)


if __name__ == '__main__':
    RA.mkdir(exist_ok=True)
    if 'kinh-basic' in sys.argv[1:]: kinh_basic(); sys.exit()   # chỉ dựng Kính có sẵn
    if 'basic' in sys.argv[1:]:  # chỉ dựng Bộ Basic của các mã ghi sau
        for k in sys.argv[sys.argv.index('basic') + 1:]: a = np.asarray(Image.open(T.GOC / f'mau/bo-basic/{k}.png').convert('RGBA')).astype(np.float32); luu('bo-basic-' + k, a[..., :3], a[..., 3] / 255)
        sys.exit()
    theo_mua()
    if 'mua' in sys.argv[1:]: sys.exit()   # chỉ dựng đồ theo mùa
    danh_muc(); dong_tac()
    # Bộ Basic, bốn đôi giày và ba vệt bóng của Cửa hàng có tranh nền trong riêng
    for thu_muc, dau in (('bo-basic', 'bo-basic-'), ('o-do', '')):
        for p in (T.GOC / 'mau' / thu_muc).glob('*.png'):
            a = np.asarray(Image.open(p).convert('RGBA')).astype(np.float32); luu(dau + p.stem, a[..., :3], a[..., 3] / 255)
    von_co(); kinh_basic()   # sau von_co: thay hình kinh-basic cũ
