"""Đồ World Tour: đo mốc áo và váy trên ảnh Gemini vẽ nhìn thẳng, để hoa_tiet_mua.py kéo tranh lên người mà không phải ghi mốc bằng tay.
Ảnh ở mau/world-tour/ao-*.webp: rộng 1306, áo cổ tròn ngắn tay ở trên, váy trơn ở dưới, nền tím nhạt phẳng, trục giữa x = 653."""
from pathlib import Path
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont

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


# ===== Cắt 42 món khỏi các ảnh chụp Gemini. Mỗi dòng: ảnh, khung x0 y0 x1 y1. Ảnh chụp để ngoài kho; bản đã tách nền nằm ở mau/world-tour/*.png. =====
CAT = {
 'vot-binh-minh-ho-tay': ('vot-a', 100, 85, 455, 665), 'vot-anh-kim-paris': ('vot-a', 880, 85, 1235, 665),
 'vot-su-tu-bien': ('vot-b', 48, 110, 338, 610), 'vot-world-tour': ('vot-b', 340, 110, 628, 610), 'vot-bon-mua': ('vot-b', 628, 110, 918, 610), 'vot-ban-do-sao': ('vot-b', 918, 110, 1208, 610),
 # Trung chọn 25/12/2026 từ bảng ba phương án: 9C, 10B, 11C
 'vot-legend': ('vot-9', 874, 94, 1234, 659), 'vot-phuong-hoang': ('vot-10', 522, 118, 824, 646), 'vot-thu-khoa': ('vot-11', 878, 61, 1240, 695),
 'vot-ba-muoi-ngay': ('vot-d', 185, 50, 585, 650), 'vot-trang-luoi': ('vot-d', 665, 50, 1062, 650),
 'nhan-ho-guom': ('ky-a', 70, 125, 402, 422), 'nhan-hoa-dang': ('ky-a', 435, 145, 768, 402), 'nhan-vinh-sang': ('ky-a', 800, 128, 1138, 420), 'nhan-thap-eiffel': ('ky-a', 1182, 108, 1482, 435),
 'buu-thiep-cau-rong': ('ky-b', 52, 360, 420, 645), 'buu-thiep-bach-dang': ('ky-b', 420, 360, 785, 645), 'buu-thiep-tokyo-dem': ('ky-b', 785, 360, 1150, 645), 'buu-thiep-dai-lo': ('ky-b', 1150, 360, 1516, 645),
 'bang-co-tay-la-sau': ('pk-a', 118, 125, 348, 370), 'bang-tran-sao-vang': ('pk-a', 485, 125, 715, 370), 'khan-ngoc-bich': ('pk-a', 850, 125, 1088, 370), 'mu-hoang-hon': ('pk-a', 1172, 165, 1502, 330),
 'mu-song-bien': ('pk-b', 90, 310, 375, 625), 'tui-vot-rong-song-han': ('pk-b', 478, 308, 724, 628), 'cup-vang': ('pk-b', 842, 318, 1096, 624), 'huy-chuong-dau-tien': ('pk-b', 1252, 310, 1420, 624),
 'khung-den-long': ('kh-a', 82, 102, 396, 418), 'khung-neon': ('kh-a', 442, 102, 752, 405), 'khung-anh-den': ('kh-a', 812, 102, 1120, 405), 'khung-song-hanh': ('kh-a', 1182, 102, 1488, 432),
 'hao-quang-legend': ('kh-b', 72, 342, 396, 666), 'ho-chieu-bac': ('kh-b', 485, 355, 718, 650), 'huy-hieu-nguoc-dong': ('kh-b', 822, 355, 1114, 648), 'danh-hieu-legend': ('kh-b', 1172, 430, 1496, 574),
 'mu-hoang-hon-kinh': ('kinh-vo', 66, 262, 574, 444), 'mu-song-bien-ong': ('kinh-vo', 814, 102, 1066, 602),
}


def bien_ten(p, chu='LEGEND'):
    """Chữ khắc trên biển tên, màu đồng như hai cành nguyệt quế."""
    im = Image.open(p).convert('RGBA'); f = ImageFont.truetype('/usr/share/fonts/truetype/google-fonts/Poppins-Bold.ttf', round(im.height * .30)); g = im.height * .035; w = sum(f.getlength(c) + g for c in chu) - g; d = ImageDraw.Draw(im)
    for dx, dy, m in ((0, 1.6, '#15161c'), (0, 0, '#b89b6c')):
        x = (im.width - w) / 2
        for c in chu: d.text((x + dx, im.height * .49 + dy), c, font=f, fill=m, anchor='lm'); x += f.getlength(c) + g
    im.save(p)


def dat_vot(D, ds):
    """Gemini dựng vợt nghiêng 13 tới 25 độ, hình vợt của game nghiêng 28 độ: xoay thêm cho đủ rồi đặt mặt vợt vào khung chung."""
    for ma in ds:
        q = Image.open(MAU / f'{ma}.png').rotate({'vot-a': -11.3, 'vot-b': -15.1, 'vot-9': -5.6, 'vot-10': -15.1, 'vot-11': -15.1, 'vot-d': -3.6}[CAT[ma][0]], Image.BICUBIC, expand=True); q.crop(q.getbbox()).save(MAU / f'{ma}.png'); D.mat_vot(ma, None)


def vot_dac_biet(nguon):
    """Chỉ năm vợt đặc biệt mới (vot-dac-biet.mjs), không đụng tới các món đã dựng. nguon: thư mục có vot-9.png, vot-10.png, vot-11.png, vot-d.png."""
    import importlib, sys
    sys.path.insert(0, str(Path(__file__).parent)); D = importlib.import_module('dung-do-mua'); D.MAU = MAU; ds = [k for k in CAT if CAT[k][0] in ('vot-9', 'vot-10', 'vot-11', 'vot-d')]
    for ma in ds: D.cat(Path(nguon) / f'{CAT[ma][0]}.png', ma, *CAT[ma][1:])
    dat_vot(D, ds)


def cat_het(nguon):
    """Tách nền mọi món rồi dựng đồ đeo. nguon: thư mục có vot-a.jpg, vot-b.jpg, ky-a.jpg…"""
    import importlib, sys
    sys.path.insert(0, str(Path(__file__).parent)); D = importlib.import_module('dung-do-mua'); D.MAU = MAU; deo = MAU.parent / 'deo'
    for ma, (tep, *o) in CAT.items(): D.cat(Path(nguon) / f'{tep}.jpg', ma, *o)
    for p in sorted(MAU.glob('ao-*.webp')):
        im = Image.open(p).convert('RGB'); Image.fromarray(np.asarray(im)).save('/tmp/ao.png'); D.cat('/tmp/ao.png', p.stem, 236, 0, 1072, im.height)
        q = Image.open(MAU / f'{p.stem}.png'); q.thumbnail((760, 1100), Image.LANCZOS); q.save(MAU / f'{p.stem}.png')
    for ma in ('bang-co-tay-la-sau', 'bang-tran-sao-vang', 'khan-ngoc-bich'): q = Image.open(MAU / f'{ma}.png'); q.resize((round(q.width * 282 / q.height), 282), Image.LANCZOS).save(deo / f'{ma}.png')
    q = Image.open(MAU / 'mu-hoang-hon-kinh.png'); q.resize((640, round(q.height * 640 / q.width)), Image.LANCZOS).save(deo / 'mu-hoang-hon.png'); (MAU / 'mu-hoang-hon-kinh.png').unlink()
    dat_vot(D, [k for k in CAT if k.startswith('vot-')])
    bien_ten(MAU / 'danh-hieu-legend.png')
    D.ong_vo('mu-song-bien')


# ===== Bộ vô địch (Trung chọn 25/12/2026): mẫu C xanh đêm đang dùng, mẫu B mực nước giữ dự phòng (mã đuôi -muc). Ảnh nguồn ở mau/world-tour/vo-dich. =====
VO_DICH = {
 'vo': ('bo', 58, 452, 310, 690), 'mu': ('bo', 990, 116, 1276, 340), 'bang': ('bo', 404, 456, 610, 668), 'kinh': ('bo', 668, 488, 1000, 648), 'giay': ('bo', 656, 138, 984, 336),
 'vo-ong': ('manh', 150, 62, 328, 372), 'bang-deo': ('manh', 540, 92, 790, 348), 'kinh-deo': ('manh', 898, 150, 1270, 296),
}


def cat_vo_dich():
    import importlib, sys
    sys.path.insert(0, str(Path(__file__).parent)); D = importlib.import_module('dung-do-mua'); D.MAU = MAU; deo = MAU.parent / 'deo'; N = MAU / 'vo-dich'
    for mau, duoi in (('c', 'vo-dich'), ('b', 'muc')):
        for mon, (tep, *o) in VO_DICH.items():
            loai, _, phu = mon.partition('-'); ma = f'{loai}-{duoi}' + (f'-{phu}' if phu else ''); im = np.asarray(Image.open(N / f'{tep}-{mau}.webp').convert('RGB')); Image.fromarray(im).save('/tmp/vd.png'); D.cat('/tmp/vd.png', ma, *o)
        Image.open(N / 'bong-cb.webp').convert('RGB').save('/tmp/vd.png'); D.cat('/tmp/vd.png', f'bong-{duoi}', *((36, 166, 453, 584) if mau == 'c' else (458, 166, 874, 584))); q = Image.open(MAU / f'bong-{duoi}.png'); q.thumbnail((260, 260), Image.LANCZOS); q.save(MAU / f'bong-{duoi}.png')
        ma = f'vot-{duoi}'; Image.open(N / 'vot-cb.webp').convert('RGB').save('/tmp/vd.png'); D.cat('/tmp/vd.png', ma, *((135, 55, 640, 692) if mau == 'c' else (690, 55, 1195, 692)))
        q = Image.open(MAU / f'{ma}.png').rotate(4.4, Image.BICUBIC, expand=True); q = q.crop(q.getbbox()); q.thumbnail((620, 620), Image.LANCZOS); q.save(MAU / f'{ma}.png')
        im = Image.open(MAU / f'ao-{duoi}.webp').convert('RGB'); im.save('/tmp/vd.png'); D.cat('/tmp/vd.png', f'ao-{duoi}', 236, 0, 1072, im.height); q = Image.open(MAU / f'ao-{duoi}.png'); q.thumbnail((760, 1100), Image.LANCZOS); q.save(MAU / f'ao-{duoi}.png')
        q = Image.open(MAU / f'bang-{duoi}-deo.png'); q.resize((round(q.width * 282 / q.height), 282), Image.LANCZOS).save(deo / f'bang-{duoi}.png'); (MAU / f'bang-{duoi}-deo.png').unlink()
        q = Image.open(MAU / f'kinh-{duoi}-deo.png'); q.resize((640, round(q.height * 640 / q.width)), Image.LANCZOS).save(deo / f'kinh-{duoi}.png'); (MAU / f'kinh-{duoi}-deo.png').unlink()
    # hình in lên bóng trong trận và lên mũ bộ dự phòng: lan, rồng
    for mau, duoi in (('c', 'vo-dich'), ('b', 'muc')):
        Image.open(N / f'manh-{mau}.webp').convert('RGB').save('/tmp/vd.png'); D.cat('/tmp/vd.png', 'tam', 524, 428, 806, 688); q = Image.open(MAU / 'tam.png'); q.thumbnail((170, 170), Image.LANCZOS); q.save(MAU.parents[1] / f'site/items/bong-{duoi}-hinh.webp', quality=88, method=6)
        if mau == 'b': D.cat('/tmp/vd.png', 'tam', 62, 474, 384, 664); Image.open(MAU / 'tam.png').save(MAU.parents[1] / 'site/items/mu/mu-muc.webp', quality=90, method=6)
    (MAU / 'tam.png').unlink()
    D.mat_vot('vot-vo-dich', None); D.ong_vo('vo-vo-dich'); D.mat_vot('vot-muc', None); D.ong_vo('vo-muc')


if __name__ == '__main__':
    import sys
    if sys.argv[1] == 'vo-dich': cat_vo_dich()
    else: (vot_dac_biet if sys.argv[2:] == ['vot'] else cat_het)(sys.argv[1])
