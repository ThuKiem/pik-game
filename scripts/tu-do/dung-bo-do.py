"""Sáu bộ quần áo của Cửa hàng mặc trên tranh chín nhân vật, họa tiết theo đúng hình món (mau/cua-hang/02-trang-phuc.png).
Giữ nguyên nét vẽ, nếp gấp, bóng của tranh gốc; chỉ thay vải. Nguồn: site/full/<mã>.webp và mặt nạ <mã>-m.png.
Các bộ theo mùa lấy họa tiết từ hoa_tiet_mua.py. Ra: site/full/bo/<mã>-<bộ>.webp, cùng cỡ tranh, nền trong; portrait-205.mjs đặt chồng lên.
Dùng: python3 scripts/tu-do/dung-bo-do.py [mã ...] [--bo=<bộ> ...]
Mr.Pick nằm ở site/an/full. Camille mặc đầm liền có cổ đứng và nơ ngà: tranh ở site/full cao gấp rưỡi (TI), vải và bóng lấy thẳng từ tranh gốc bằng mau/nhan-vat-an/camille.py; nơ, găng, vòng giữ nguyên ở mọi bộ.
"""
import math, sys
from itertools import combinations
from pathlib import Path
import cv2, numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).parent)); sys.path.insert(1, str(Path(__file__).resolve().parents[2] / 'mau/nhan-vat-an'))
import hoa_tiet_mua as M

GOC = Path(__file__).resolve().parents[2]; FULL, RA = GOC / 'site/full', GOC / 'site/full/bo'; S = 3; BON = ('serene', 'ren', 'marcus', 'luiza'); TI = {k: 1.5 for k in ('camille',) + BON}
def thu_muc(k): return GOC / 'site/an/full' if (GOC / f'site/an/full/{k}.webp').exists() else FULL
def vai_net(k): import camille, bon; return bon.vai_net(k) if k in BON else camille.vai_net()  # vải và bóng lấy từ tranh gốc cỡ lớn
def mo_anh(k, duoi, kieu): a = Image.open(thu_muc(k) / f'{k}{duoi}'); return np.asarray((a.resize((round(a.width / TI[k]), round(a.height / TI[k])), kieu) if k in TI else a).convert('RGBA')).astype(np.float32)
# co: mép trong cổ áo, bề rộng viền cổ. vai: đường tay áo (vai xuống nách) trái, phải. rag: đường ráp-lăng. nach: áo ba lỗ, đường viền nách trái, phải.
D = {
 'moon': dict(co=[(340, 253), (327, 275), (323, 293), (335, 310), (355, 315), (380, 310), (400, 290), (415, 262), (418, 250)], w=9, nach=([(315, 260), (306, 278), (297, 296), (290, 310), (285, 320)], [(440, 255), (433, 275), (430, 300), (432, 322), (439, 342), (451, 361)])),
 'truu': dict(co=[(322, 205), (324, 220), (337, 235), (355, 239), (375, 235), (393, 220), (410, 200)], w=11, vai=([(246, 248), (247, 290), (252, 330), (263, 385)], [(488, 240), (462, 275), (455, 320), (456, 350), (462, 388)]), rag=([(316, 234), (292, 252), (270, 270), (258, 292), (254, 320), (258, 350), (263, 385)], [(398, 232), (420, 252), (436, 272), (447, 298), (454, 325), (462, 388)])),
 'lyn': dict(co=[(362, 258), (358, 268), (367, 280), (383, 284), (405, 279), (425, 266), (440, 250)], w=11, vai=([(312, 272), (303, 300), (303, 340), (299, 360), (300, 402)], [(492, 275), (472, 305), (462, 340), (466, 368), (468, 404)]), rag=([(349, 280), (325, 303), (309, 324), (300, 355), (298, 380), (300, 402)], [(427, 283), (447, 310), (460, 335), (466, 368), (468, 404)])),
 'su': dict(co=[(363, 350), (361, 360), (370, 372), (385, 376), (405, 373), (425, 364), (440, 350), (446, 344)], w=13, vai=([(297, 380), (298, 420), (298, 470), (295, 525)], [(505, 378), (482, 410), (473, 450), (476, 490), (484, 527)]), rag=([(350, 380), (320, 405), (303, 440), (297, 480), (295, 525)], [(446, 376), (466, 408), (474, 450), (478, 490), (484, 527)])),
 'ian': dict(co=[(290, 238), (292, 255), (302, 273), (345, 250), (362, 235)], w=14, vai=([(237, 258), (238, 285), (231, 320), (230, 362)], [(422, 255), (399, 275), (390, 300), (389, 330), (395, 370)]), rag=([(284, 262), (262, 278), (243, 297), (231, 322), (228, 345), (230, 362)], [(346, 264), (368, 285), (385, 308), (388, 330), (395, 370)])),
 'kens': dict(co=[(325, 215), (322, 238), (314, 252), (320, 270), (331, 284), (360, 262), (378, 243), (388, 222), (387, 205)], w=0, vai=([(234, 272), (237, 320), (246, 380), (249, 424)], [(478, 264), (456, 290), (438, 340), (441, 380), (449, 424)]), rag=([(296, 262), (264, 285), (246, 315), (245, 370), (249, 424)], [(398, 262), (425, 290), (438, 325), (441, 380), (449, 424)])),
 'minh': dict(co=[(303, 208), (302, 220), (310, 235), (325, 243), (335, 244), (355, 240), (375, 228), (395, 210), (400, 203)], w=11, vai=([(219, 252), (219, 300), (232, 345), (243, 385), (245, 404)], [(480, 250), (462, 280), (450, 320), (450, 355), (457, 400)]), rag=([(294, 238), (255, 262), (230, 290), (229, 325), (238, 370), (245, 404)], [(391, 236), (430, 265), (456, 293), (451, 325), (450, 360), (457, 400)])),
 'lan': dict(co=[(333, 245), (328, 260), (340, 275), (360, 280), (385, 274), (405, 255), (420, 237)], w=9, nach=([(301, 250), (294, 268), (288, 287), (282, 305), (278, 318)], [(453, 247), (446, 268), (443, 295), (446, 318), (452, 338), (461, 357)])),
 'mrpick': dict(co=[(270, 170), (275, 185), (290, 205), (310, 220), (330, 246), (340, 215), (346, 195), (343, 172)], w=0, vai=([(188, 228), (210, 260), (224, 300), (226, 340), (218, 372)], [(428, 232), (426, 280), (408, 330), (407, 358)]), rag=([(268, 236), (240, 262), (226, 300), (226, 340), (218, 372)], [(382, 232), (410, 262), (416, 300), (408, 330), (407, 358)]),
   da_co=[[(265, 168), (252, 193), (256, 207), (272, 235), (298, 217), (311, 221), (324, 240), (330, 250), (333, 240), (311, 218), (291, 203), (277, 185), (271, 166)], [(343, 168), (354, 180), (367, 200), (377, 230), (360, 221), (353, 220), (350, 228), (338, 240), (330, 250), (333, 236), (342, 215), (347, 195), (342, 176)], [(326, 246), (326, 296), (345, 296), (342, 250), (337, 238)]]),
 'camille': dict(co=[(275, 201.5), (280, 209.5), (293, 215.5), (308, 217.5), (318, 214.5), (336, 210.5), (354, 207.5), (372, 206.5)], w=0, vai=([(227, 218), (222, 236), (222, 258), (224, 275), (218, 291)], [(403, 217), (393, 236), (390, 258), (390, 280), (397, 298), (404, 306)]), rag=([(275, 206), (253, 222), (236, 243), (226, 266), (218, 291)], [(359, 212), (372, 228), (382, 250), (388, 276), (404, 306)])),
 'serene': dict(co=[(300, 190), (310, 219), (323, 229), (345, 233), (368, 229), (386, 218), (398, 195)], w=0, nach=([(285, 226), (277, 245), (270, 265), (262, 287), (254, 307)], [(412, 223), (409, 245), (410, 268), (414, 290), (424, 320)])),
 'ren': dict(co=[(287, 216), (292, 229), (302, 241.5), (320, 249), (340, 247.6), (358, 236.5), (368, 224), (373, 214)], w=13, vai=([(201, 257), (219, 284), (216.5, 320), (219, 355), (227.6, 403)], [(457, 257), (436, 284), (426, 320), (422, 355), (426, 400)]), rag=([(277, 234), (259, 259), (239, 294.5), (226.6, 340)], [(380.5, 234), (398, 259), (416, 294.5), (425, 340)])),
 'marcus': dict(co=[(283, 201.5), (286, 218), (298, 234), (316.7, 243.6), (337.8, 245), (361, 239), (375, 225), (382, 208.5), (384.6, 196.8)], w=13, nach=([(230, 226), (219.8, 264.7), (214.6, 297.5), (216, 325.6), (221.6, 339.6)], [(440.8, 222.5), (431.4, 255.3), (430, 292.8), (433.7, 330.3), (441.7, 363)])),
 'luiza': dict(co=[(302.4, 238.2), (293.7, 259), (292, 283.8), (301, 302.5), (321.9, 311.6), (344.7, 309.9), (365.5, 296.2), (377.9, 271.4), (383.3, 246.5), (384, 235)], w=9.5, nach=([(277, 249.8), (266, 279.7), (253.5, 308.7), (245.2, 333.6), (241, 346)], [(406, 245.7), (401.5, 275.5), (405.7, 308.7), (413, 337.7), (423.5, 355)]))
}
# Camille: đường may dưới của cạp; bốn bộ có họa tiết nằm đúng chỗ nơ rủ thì in lật ngang cho thấy trọn họa tiết
CAP = [(231, 419), (245, 424), (265, 427.5), (295, 429), (325, 428), (350, 424), (370, 420)]; LAT = {'camille': ('ao-nha-vo-dich', 'ao-tam-mien', 'ao-binh-minh-ho-tay', 'bo-mua-he')}
giua = lambda k: D[k]['co'][int(np.argmax([p[1] for p in D[k]['co']]))]
def rgb(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32)
def noi(ds):
    """Đường gấp khúc -> đường cong mượt."""
    p = np.array(ds, float)
    if len(p) < 3: return p
    q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); ra = []
    for i in range(1, len(q) - 2):
        for t in np.linspace(0, 1, 12, endpoint=False): ra.append(.5 * (2 * q[i] + (q[i + 1] - q[i - 1]) * t + (2 * q[i - 1] - 5 * q[i] + 4 * q[i + 1] - q[i + 2]) * t * t + (3 * q[i] - q[i - 1] - 3 * q[i + 1] + q[i + 2]) * t ** 3))
    return np.array(ra + [p[-1]])


class Ao:
    def __init__(s, k):
        s.k, s.d = k, D[k]; s.art = mo_anh(k, '.webp', Image.LANCZOS); m = mo_anh(k, '-m.png', Image.NEAREST); s.H, s.W = m.shape[:2]
        v, g, b = m[..., 0], m[..., 1], m[..., 2]; duc = s.art[..., 3] > 0; s.xn, s.yn = giua(k)
        ao = (v == 85) & (g > 0) | (v == 20); trim = np.isin(v, (42, 60)); phu = np.where(ao, np.where(v == 20, np.maximum(g, 255 * (g == 0)), g), 0) / 255
        if k == 'moon':  # viền cam của cổ và nách: cũng là vải của bộ đồ
            R, G, B = [s.art[..., i] for i in range(3)]; cam = (R > 130) & (R - G > 62) & (R - B > 75) & (G < 150) & duc; gan = cv2.dilate(ao.astype(np.uint8), np.ones((19, 19), np.uint8)) > 0
            Y = np.mgrid[0:s.H, 0:s.W][0]; L, Q = [noi(p) for p in s.d['nach']]; X = np.mgrid[0:s.H, 0:s.W][1]; cam &= (X > np.interp(Y, L[:, 1], L[:, 0]) - 1) & (X < np.interp(Y, Q[:, 1], Q[:, 0]) + 1); cam &= gan & (Y < 372) & (Y > 246) & ~ao; n, nh, st, _ = cv2.connectedComponentsWithStats(cam.astype(np.uint8), connectivity=8); cam = np.isin(nh, [i for i in range(1, n) if st[i, 4] > 60]); s.cam = cam; trim |= cam
        quan = (v == 170) & (g > 0); dong = cv2.morphologyEx(quan.astype(np.uint8), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))) > 0
        sang = s.art[..., :3].min(-1) > 135; bu = dong & ~quan & duc & (v == 0) & sang & (s.art[..., 0] - s.art[..., 2] < 40)  # sọc trắng, chữ trên quần
        # vải trắng của tranh gốc ngoài mặt nạ (cổ, viền tay của Trưu và Lan): phủ luôn, bóng lấy theo độ sáng của chính nó
        lum = s.art[..., :3].mean(-1); nho = s.art[..., :3].min(-1); trung = (nho > 105) & (s.art[..., 0] - s.art[..., 2] < 34) & duc & (v == 0); Y = np.mgrid[0:s.H, 0:s.W][0]; day = np.where(ao.sum(1) > 40)[0].max(); trang = np.zeros_like(ao)
        if k in ('truu', 'lan'): trang = trung & (cv2.dilate(ao.astype(np.uint8), np.ones((25, 25), np.uint8)) > 0) & (Y < day - 24); trang = cv2.dilate(trang.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool) & (v == 0) & duc & (s.art[..., 0] - s.art[..., 2] < 40)
        kin = cv2.morphologyEx((ao | trim | trang).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)); lo = (kin > 0) & ~(ao | trim | trang) & (v == 0) & duc; n, nh, st, _ = cv2.connectedComponentsWithStats(lo.astype(np.uint8)); trim |= np.isin(nh, [i for i in range(1, n) if st[i, 4] < 14]) & lo & (s.art[..., 0] - s.art[..., 2] < 60)
        if k == 'su': X0 = np.mgrid[0:s.H, 0:s.W][1]; trim |= (np.abs(X0 - 426) < 24) & (np.abs(Y - 444) < 24) & duc  # sao trên ngực áo
        if k == 'mrpick': X0 = np.mgrid[0:s.H, 0:s.W][1]; song = (v == 42) & (Y > 385) & (X0 < 420); trim |= (cv2.dilate(song.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (17, 17))) > 0) & ao; s.song = song; s.song_ao = ao
        s.trang = trang
        # hình in sáng nằm trong mặt nạ (sao áo Su, vạch và chữ váy Ian)
        if np.median(nho[v == 85]) < 110: trim |= (v == 85) & (nho > 140) & (cv2.dilate((v == 42).astype(np.uint8), np.ones((9, 9), np.uint8)) > 0)
        if np.median(nho[quan]) < 90: bu |= quan & (nho > 95)
        s.song_ao = getattr(s, 'song_ao', ao)
        s.phu = np.where(trim | trang, 1, phu); s.phuq = np.where(bu, 1, np.where(quan, g / 255, 0))
        s.bong = s.va(b, ao, trim, 5 if k in ('ian', 'mrpick', 'moon') else 1); s.bongq = s.va(b, quan, bu, 5); s.bong = np.where(trang, 128 + 127 * np.clip((lum / 246 - 1) / .94, -1, 0), s.bong); s.ao, s.quan = ao | trim | trang, quan | bu; s.mau20 = np.isin(v, (20, 60))
        # thân áo theo hàng, bỏ tay áo
        Y, X = np.mgrid[0:s.H * S, 0:s.W * S].astype(np.float32); s.Y, s.X = (Y + .5) / S, (X + .5) / S; s.tay = [np.zeros_like(s.X, bool)] * 2
        if 'vai' in s.d:
            L, R = [noi(p) for p in s.d['vai']]; s.tay = [s.X < np.interp(s.Y, L[:, 1], L[:, 0]), s.X > np.interp(s.Y, R[:, 1], R[:, 0])]
            for i, q in enumerate((L, R)): s.tay[i] &= s.Y < q[-1, 1] + 3
        than = s.ao & ~(s.tay[0] | s.tay[1])[1::S, 1::S]; ys = [y for y in range(s.H) if than[y].sum() > 40]; l = np.array([np.where(than[y])[0].min() for y in ys], float); r = np.array([np.where(than[y])[0].max() + 1 for y in ys], float)
        s.y1 = np.percentile(ys, 99.5); lam = lambda a: cv2.GaussianBlur(cv2.medianBlur(a.astype(np.float32)[None], 5), (0, 0), 7, borderType=cv2.BORDER_REPLICATE)[0]
        yy = np.array(ys, float); ok = yy > s.yn + (s.y1 - s.yn) * .12; l, r = lam(l[ok]), lam(r[ok]); yy = yy[ok]; ln, rn = np.interp(s.yn + (s.y1 - s.yn) * .3, yy, l), np.interp(s.yn + (s.y1 - s.yn) * .3, yy, r); f = np.clip((s.xn - ln) / (rn - ln), .4, .6)
        s.lr = yy, l, r, f; s.u, s.v = s.uv(s.X, s.Y)
        # quần: bề ngang theo hàng, mép gấu theo cột
        yq = np.where(s.quan.sum(1) > 20)[0]; s.q0, s.q1 = np.percentile(yq, 1), np.percentile(yq, 99.5); xq = np.where(s.quan.sum(0) > 8)[0]; hq = [np.where(s.quan[y])[0] for y in yq]; lq, rq = np.array([h.min() for h in hq], float), np.array([h.max() + 1 for h in hq], float)
        def thang(a, ngoai):  # mép ngoài của quần, bỏ qua chỗ bị bàn tay che và đường xẻ
            c = np.ones(len(a), bool)
            for _ in range(8): h = np.polyfit(yq[c], a[c], 1); e = (np.polyval(h, yq) - a) * ngoai; c = e < max(3, np.median(np.abs(e[c])) * 2)
            return np.polyval(h, yq)
        lq, rq = thang(lq, -1), thang(rq, 1)
        a, b_ = np.interp(s.Y, yq, lq), np.interp(s.Y, yq, rq); s.uq = (s.X - (a + b_) / 2) / (b_ - a) * 2; s.vq = (s.Y - s.q0) / (s.q1 - s.q0); s.a_q, s.b_q = (yq, lq), (yq, rq)
        s.gau_q = s.kc(s.mep(s.quan, .30)); s.eo = s.kc(s.mep(s.quan, .30, tren=True)); s.co = s.kc([noi(s.d['co']) if len(s.d['co']) > 5 else np.array(s.d['co'], float)]); s.gau_ao = s.kc(s.mep(than, .16))
        s.tay_gau = np.full_like(s.X, 99)
        if 'vai' in s.d:
            for i in (0, 1): s.tay_gau = np.where(s.tay[i], s.kc(s.mep(s.ao & s.tay[i][1::S, 1::S], .55, doc=1.3)), s.tay_gau)
        else:  # áo ba lỗ: viền nách, nhọn dần ở đuôi
            for ds, ben in zip(s.d['nach'], (s.X < s.xn, s.X >= s.xn)): y1 = ds[-1][1]; s.tay_gau = np.where(ben & (s.Y < y1 + 5), s.kc([noi(ds)]) + np.maximum(0, s.Y - (y1 - 13)) * .55, s.tay_gau)
        # cổ áo
        w = s.d['w']; s.vien_co = (s.co < w) & (s.Y < s.yn + w + 2)
        if k == 'kens':
            R, G, B = [s.art[..., i] for i in range(3)]; Y0, X0 = np.mgrid[0:s.H, 0:s.W]; c = (B - R > 52) & (Y0 < 346) & (Y0 > 200) & (X0 > 275) & (X0 < 416); c = cv2.morphologyEx(c.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8)); c = cv2.dilate(c, np.ones((3, 3), np.uint8)); s.vien_co = cv2.resize(c.astype(np.float32), (s.W * S, s.H * S), interpolation=cv2.INTER_LINEAR) > .5
        if k == 'mrpick':
            c = np.zeros_like(s.X, np.uint8)
            for p in s.d['da_co']: cv2.fillPoly(c, [np.int32(np.array(p) * S)], 1)
            s.vien_co = c > 0
        if k == 'ian': s.vien_co &= cv2.resize(s.mau20.astype(np.float32), (s.W * S, s.H * S), interpolation=cv2.INTER_LINEAR) > .4
        if k in TI: s.net = vai_net(k)
        if k in ('camille', 'serene'): s.vien_co = cv2.resize(s.net[2], (s.W * S, s.H * S), interpolation=cv2.INTER_LINEAR) > .5
        if k == 'camille': s.eo = np.where(s.Y < np.interp(s.X, *np.array(CAP).T), 3, 99).astype(np.float32)  # nẹp eo tô trọn cạp váy
        s.polo = k in ('kens', 'mrpick', 'camille', 'serene')

    def va(s, b, co, bu, no):
        """Bóng vải (128 là trung tính), vá ở chỗ viền trắng, hình in."""
        a = np.where(co, b, 128).astype(np.uint8)
        if not bu.any(): return a.astype(np.float32)
        m = cv2.dilate(bu.astype(np.uint8), np.ones((no, no), np.uint8)); m[~(co | bu)] = 0; ngoai = cv2.distanceTransform((co | bu).astype(np.uint8), cv2.DIST_L2, 5) < 4; m[ngoai & co & (b < 70)] = 0; hat = cv2.inpaint(np.where(co, b, cv2.blur(np.where(co, b, 0), (15, 15)) / np.maximum(cv2.blur(co.astype(np.float32), (15, 15)), .02)).clip(0, 255).astype(np.uint8), m, 4, cv2.INPAINT_TELEA).astype(np.float32)
        ra = np.where(m > 0, np.maximum(hat, 96), a)
        if s.k == 'mrpick' and no == 5 and hasattr(s, 'song') and co.sum() > 0 and (co & s.song_ao).any(): mem_ = cv2.GaussianBlur(ra.astype(np.float32), (0, 0), 7); k = cv2.GaussianBlur((m > 0).astype(np.float32), (0, 0), 2.5) * (~ngoai); ra = ra * (1 - k) + mem_ * k
        return ra

    def uv(s, X, Y):
        yy, l, r, f = s.lr; a, b = np.interp(Y, yy, l), np.interp(Y, yy, r); c = a + (b - a) * f; return np.where(X < c, (X - c) / (c - a), (X - c) / (b - c)), (Y - s.yn) / (s.y1 - s.yn)

    def xy(s, u, v):
        yy, l, r, f = s.lr; y = s.yn + v * (s.y1 - s.yn); a, b = np.interp(y, yy, l), np.interp(y, yy, r); c = a + (b - a) * f; return (c + u * (c - a if u < 0 else b - c), y)

    def xyq(s, u, v):
        y = s.q0 + v * (s.q1 - s.q0); a, b = np.interp(y, *s.a_q), np.interp(y, *s.b_q); return ((a + b) / 2 + u * (b - a) / 2, y)

    def mep(s, m, sau, tren=False, doc=1.0):
        """Mép dưới (hoặc trên) của mảng vải theo từng cột, bỏ chỗ dốc đứng và chỗ bị tay che."""
        xs = np.where(m.sum(0) > 3)[0]
        if not len(xs): return []
        y = np.array([np.where(m[:, x])[0].min() if tren else np.where(m[:, x])[0].max() + 1 for x in xs], float); y = cv2.medianBlur(y.astype(np.float32)[None], 5)[0]; cao = np.where(m.sum(1) > 3)[0]; h = cao.max() - cao.min(); d = np.abs(np.gradient(cv2.GaussianBlur(y[None], (0, 0), 2, borderType=cv2.BORDER_REPLICATE)[0]))
        ok = (d < doc) & ((y < cao.min() + sau * h) if tren else (y > cao.max() - sau * h)); doan, ra = [], []
        for x, yy, o in zip(xs, y, ok):
            if o and (not doan or x - doan[-1][0] == 1 and abs(yy - doan[-1][1]) < 4): doan.append((x + .5, yy)); doan[-1] = (x, yy)
            else:
                if len(doan) > 7: ra.append(np.array(doan, float))
                doan = [(x, yy)] if o else []
        if len(doan) > 7: ra.append(np.array(doan, float))
        for a in ra: a[:, 1] = cv2.GaussianBlur(a[:, 1].astype(np.float32)[None], (0, 0), 3, borderType=cv2.BORDER_REPLICATE)[0]
        return ra

    def kc(s, duong):
        """Khoảng cách (điểm ảnh tranh) tới các đường cong."""
        m = np.full((s.H * S, s.W * S), 255, np.uint8)
        for p in duong: cv2.polylines(m, [np.int32(np.array(p) * S * 8)], False, 0, 1, cv2.LINE_8, 3)
        return cv2.distanceTransform(m, cv2.DIST_L2, 5) / S if (m == 0).any() else np.full_like(s.X, 99)


mem = lambda d, w: np.clip((w - d) * S / 1.5 + .5, 0, 1)[..., None]
def to(nen, mau, k): return nen * (1 - k) + mau * k
def son(A, h): return np.broadcast_to(rgb(h), A.X.shape + (3,)).astype(np.float32).copy()
def neo(o, d, mau, w=1.5):
    """Dải sáng neon: lõi sáng, quầng mờ hai bên."""
    o = to(o, rgb(mau), (np.exp(-(d / 5.5) ** 2) * .38)[..., None]); return to(to(o, rgb(mau), mem(d, w)), rgb('#d6fffb'), mem(d, w * .3) * .55)
def tru(A, o, mau, cuc):
    """Nẹp cổ có hai khuy cho áo cổ tròn (áo polo có sẵn nẹp)."""
    if A.polo or A.d.get('nach'): return o
    cao = A.yn + (A.y1 - A.yn) * .2; k = ((np.abs(A.X - A.xn - (A.Y - A.yn) * .02) < 6.5) & (A.Y > A.yn) & (A.Y < cao)); o = to(o, rgb(mau), k[..., None]); vien = ((np.abs(np.abs(A.X - A.xn - (A.Y - A.yn) * .02) - 6.5) < .55) & (A.Y > A.yn + 4) & (A.Y < cao)) | ((np.abs(A.Y - cao) < .55) & (np.abs(A.X - A.xn) < 6.9)); o = to(o, rgb(mau) * .5, vien[..., None] * .8)
    for t in (.42, .75): o = to(o, rgb(cuc), mem(np.hypot(A.X - A.xn, A.Y - A.yn - (cao - A.yn) * t), 2))
    return o


def san_co(A):
    o = tru(A, son(A, '#f9faf9'), '#2f9861', '#f4fff8'); G = rgb('#2f9861'); o = to(o, G, mem(A.tay_gau, 12 if 'vai' in A.d else 7)); o = to(o, G, A.vien_co[..., None])
    q = son(A, '#f9faf9'); q = to(q, G, mem(A.gau_q, 9)); return o, to(q, G, mem(np.abs(A.gau_q - 14.5), 1.9))


def neon(A):
    N, C = '#29395f', '#57efe2'; o = son(A, N); w = A.d['w'] or 11
    if A.polo: o = neo(o, np.where(A.vien_co, 99, cv2.distanceTransform((~A.vien_co).astype(np.uint8), cv2.DIST_L2, 5) / S), C)
    else: o = neo(o, np.abs(A.co - w), C); o = neo(o, np.abs(A.co - 1.2), C, 1)
    if 'rag' in A.d: o = neo(o, np.where((A.co < w + 1) | A.vien_co, 99, A.kc([noi(p) for p in A.d['rag']])), C, 1.4); o = neo(o, np.abs(A.tay_gau - 9), C)
    else: o = neo(o, np.abs(A.tay_gau - 7), C, 1.2)
    than = ~(A.tay[0] | A.tay[1]); ben = [noi([A.xy(i * u, v) for u, v in ((.98, .30), (.82, .42), (.70, .56), (.70, .72), (.76, 1.02))]) for i in (-1, 1)]; nhanh = [np.array([A.xy(i * .71, .56), A.xy(i * .98, .47)]) for i in (-1, 1)]
    o = neo(o, np.where(than, A.kc(ben), 99), C, 1.3); o = neo(o, np.where(than, A.kc(nhanh), 99), C, 1)
    for i in (-1, 1):
        for v in (.80, .87): x, y = A.xy(i * .88, v); o = to(o, rgb(C), mem(np.hypot((A.X - x) * 1.5, A.Y - y), 2.6))
    q = son(A, N); q = neo(q, np.abs(A.gau_q - 9), C)
    for i in (-1, 1):
        x, y = A.xyq(i * .74, .72); t = 8.5; tg = [np.array([(x, y - t), (x + t * .8, y + t * .6), (x - t * .8, y + t * .6), (x, y - t)]), np.array([(x, y - t * .1), (x + t * .32, y + t * .55)])]; q = neo(q, np.where(A.gau_q > 11, A.kc(tg), 99), C, .9)
    return o, q


def den_long(A):
    R, V = '#d63532', '#f0b34a'; o = son(A, R); o = o * (1 - .05 * np.clip(A.v, 0, 1)[..., None]); vang = lambda o, d, w=1.5: to(to(o, rgb('#a5621f'), mem(d, w + .8) * .5), rgb(V), mem(d, w)); w = A.d['w'] or 11
    if A.polo: o = vang(o, np.where(A.vien_co, cv2.distanceTransform(A.vien_co.astype(np.uint8), cv2.DIST_L2, 5) / S, 99) - 1.4, .9)
    else: o = vang(vang(o, np.abs(A.co - w)), np.abs(A.co - 1.4), 1)
    than = ~(A.tay[0] | A.tay[1]); y0 = A.yn + (w if not A.polo else 6); v0 = (y0 - A.yn) / (A.y1 - A.yn); p = np.array([A.xy(0, v0), A.xy(-.42, v0 + .10), A.xy(-.80, v0 + .24), A.xy(-.93, v0 + .42)]); p[0] = (A.xn, y0); c = noi(p); nam = A.kc([c])
    che = than & ~A.vien_co & ((A.co > w - 1) if not A.polo else True); o = vang(o, np.where(che, nam, 99))
    if 'vai' in A.d: o = vang(o, np.abs(A.tay_gau - 7))
    else: o = vang(o, np.abs(A.tay_gau - 5), 1.2)
    for i in (13, 21):  # khuy tết
        x, y = c[i]; g = c[i + 1] - c[i - 1]; g = g / np.hypot(*g); n = np.array([-g[1], g[0]])
        for e in (-1, 1): a = np.array([x, y]) + g * e * 2.6; d = A.kc([np.array([a - n * 9, a + n * 9])]); o = vang(o, np.where(che, d, 99), 1.6)
        for e in (-1, 1): z = np.array([x, y]) + n * e * 10; o = vang(o, np.where(che, np.hypot(A.X - z[0], A.Y - z[1]), 99), 3.1)
    for e in (-1, 1): o = vang(o, np.where(A.ao3, np.hypot((A.X - A.xn - e * 6) / 1.7, A.Y - y0), 99), 2.5)
    q = son(A, R); q = vang(vang(q, np.abs(A.gau_q - 6)), np.abs(A.gau_q - 11.5), .9); vay = A.k in ('lyn', 'ian', 'lan', 'camille', 'serene'); net = []
    for i in (-1, 1):
        u = .52 if vay else .80
        net += [np.array([A.xyq(i * u * (.86 if vay else 1), .12), A.xyq(i * u, .95)])]
        x, y = A.xyq(i * u, 0); y = A.q1 - (24 if vay else 30); m = -i
        for a, b in (((2, 0), (14, 0)), ((14, 0), (14, 10)), ((7, -7), (7, 5)), ((7, 5), (20, 5)), ((20, 5), (20, 11)), ((2, -7), (7, -7))): x_, _ = A.xyq(i * u, (y - A.q0) / (A.q1 - A.q0)); net.append(np.array([(x_ + m * a[0], y + a[1]), (x_ + m * b[0], y + b[1])]))
    return o, vang(q, np.where(A.gau_q > 10.5, A.kc(net), 99), 1.05)


def cipu(A):
    X, L, T = rgb('#2b62c4'), rgb('#72bdec'), rgb('#fafcfe'); u, v = A.u, A.v; o = son(A, '#fafcfe'); trai = u < 0; doc_ = 170 if A.k in TI else 60; am = lambda d: np.clip(d * doc_ + .5, 0, 1)[..., None]
    a = np.where(trai[..., None], to(np.broadcast_to(X, o.shape), L, am(v - .44 + .22 * u)), to(np.broadcast_to(T, o.shape), X, am(v - .44 - .30 * u))); vai = am((-.02 + .30 * (u - .42)) * 1.6 - (v - .0)) * (~trai)[..., None]; a = to(a, L, vai * (u > .3)[..., None])
    a = to(a, T, mem(np.where(v < .44, np.abs(u) * 60, 99), .9)); a = to(a, L, A.tay[0][..., None]); a = to(a, X, A.tay[1][..., None]); a = to(a, T, mem(A.tay_gau, 10 if 'vai' in A.d else 7))
    if not A.polo and 'vai' in A.d: a = tru(A, a, '#2b62c4', '#dff0ff')
    a = to(a, L, (A.vien_co & (A.X < A.xn))[..., None]); a = to(a, X, (A.vien_co & (A.X >= A.xn))[..., None])
    q = son(A, '#fafcfe'); uq, vq = A.uq, A.vq; q = to(q, X, am(vq - .42 - .32 * (uq + 1)) * np.clip((-.30 - uq) * doc_ + .5, 0, 1)[..., None]); q = to(q, L, np.clip((uq - .32) * doc_ + .5, 0, 1)[..., None]); return a, to(q, X, mem(A.eo, 8))


def retro(A):
    CA, VA, HO, TI = [rgb(h) for h in ('#f57d3d', '#f8ae43', '#dc5583', '#8d4489')]; am = lambda d: np.clip(d * (190 if A.k in TI else 70) + .5, 0, 1)[..., None]
    s = (A.Y - A.yn + .62 * (A.X - A.xn)) / (A.y1 - A.yn); o = son(A, '#f57d3d')
    for x, m in ((.10, VA), (.29, HO), (.49, TI), (.67, CA)): o = to(o, m, am(s - x))
    o = to(o, CA, A.tay[0][..., None]); o = to(o, VA, A.tay[1][..., None]); o = to(o, TI, mem(A.tay_gau, 10 if 'vai' in A.d else 7)); o = to(o, TI, A.vien_co[..., None])
    s = A.vq + .34 * A.uq; q = son(A, '#f8ae43')
    for x, m in ((.42, CA), (.62, TI), (.84, HO)): q = to(q, m, am(s - x))
    return o, to(q, TI, mem(A.eo, 8))


def la_cay(n=1100):
    """Vải lá nhiệt đới: lá monstera và lá cọ, lặp liền mạch."""
    k = 2; N = n * k; o = np.empty((N, N, 3), np.uint8); o[:] = (230, 246, 239); rng = np.random.default_rng(8)
    def ve(p, m):
        p = np.asarray(p)
        for dx in (-N, 0, N):
            for dy in (-N, 0, N):
                q = p + (dx, dy)
                if q[:, 0].max() > 0 and q[:, 1].max() > 0 and q[:, 0].min() < N and q[:, 1].min() < N: cv2.fillPoly(o, [np.int32(q * 8)], m, cv2.LINE_AA, 3)
    def bien(p, x, y, r, g): c, s = math.cos(g), math.sin(g); p = np.asarray(p, float) * r * k; return np.stack([x * k + p[:, 0] * c - p[:, 1] * s, y * k + p[:, 0] * s + p[:, 1] * c], 1)
    def mons(x, y, r, g, m, gan):
        th = np.linspace(0, 2 * math.pi, 90); R = 1; p = []
        for t in th:  # hình tim, mũi hướng xuống
            a = 16 * math.sin(t) ** 3 / 17; b = -(13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) / 17; p.append((a * .92, b + .1))
        ve(bien(p, x, y, r, g), m)
        for i in (-1, 1):
            for b0, a1, b1, w in ((-.42, 1.05, -.62, .055), (-.12, 1.05, -.12, .06), (.16, .95, .30, .055), (.42, .7, .68, .045)):
                d = np.array([i * a1, b1 - b0]); n_ = np.array([-d[1], d[0]]) / np.hypot(*d); a = np.array([i * .26 * (1 - max(b0, 0) * .6), b0 + (b1 - b0) * .25]); e = np.array([i * a1, b1]); ve(bien([a, e + n_ * w * 1.7, e - n_ * w * 1.7], x, y, r, g), (230, 246, 239))
                ve(bien([(0, b0 - .12), (i * .52, (b0 + b1) / 2 - .16), (i * .52, (b0 + b1) / 2 - .135), (0, b0 - .08)], x, y, r, g), gan)
        ve(bien([(-.022, -.55), (.022, -.55), (.008, .92), (-.008, .92)], x, y, r, g), gan)
    def co(x, y, r, g, m):
        for i in range(-9, 10):
            t = abs(i) / 9.5; b0 = -.85 + t * 1.6; s = 1 if i > 0 else -1
            if i == 0: continue
            l = .72 * math.sin(math.pi * min(1, .28 + .72 * (1 - t) ** .8)) + .14; e = np.array([s * l * .86, b0 - l * .55 + .1]); a = np.array([0, b0 + .18]); mi = (a + e) / 2; d = e - a; n_ = np.array([-d[1], d[0]]) / np.hypot(*d) * .058; ve(bien([a, mi + n_, e, mi - n_], x, y, r, g), m)
        ve(bien([(-.018, 1.0), (.018, 1.0), (.008, -1.0), (-.008, -1.0)], x, y, r, g), m)
    nhat, lot = (190, 228, 210), (172, 221, 200)
    for x, y, r, g in ((560, 120, 150, .5), (140, 560, 160, -.7), (860, 520, 150, 1.0), (520, 880, 150, 2.4)): mons(x, y, r, g, nhat, (214, 240, 226))
    for x, y, r, g in ((330, 330, 170, 2.2), (800, 900, 160, -2.5)): co(x, y, r, g, lot)
    for x, y, r, g in ((200, 190, 165, -.5), (640, 470, 170, .55), (980, 830, 165, -.25), (330, 860, 160, .9)): mons(x, y, r, g, (74, 163, 96), (150, 209, 150))
    for x, y, r, g, m in ((760, 190, 210, .7, (92, 173, 92)), (400, 560, 185, -.9, (120, 188, 108)), (70, 900, 190, .35, (92, 173, 92)), (640, 760, 170, -1.9, (128, 193, 112)), (1000, 420, 180, -.5, (106, 181, 102))): co(x, y, r, g, m)
    return cv2.resize(o, (n, n), interpolation=cv2.INTER_AREA).astype(np.float32)


LA = None
def mua(A):
    global LA
    if LA is None: LA = la_cay()
    M = rgb('#74c6a6'); z = 1100 / ((A.lr[2] - A.lr[1]).mean() * 1.25); lay = lambda dx, dy: cv2.remap(cv2.GaussianBlur(LA, (0, 0), max(.1, z / S * .35)), np.mod((A.X - A.xn) * z + dx, 1099).astype(np.float32), np.mod((A.Y - A.yn) * z + dy, 1099).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP)
    o = lay(520, 60); o = np.where(A.tay[0][..., None], lay(300, 420), np.where(A.tay[1][..., None], lay(820, 700), o)); o = to(o, M, mem(A.tay_gau, 10 if 'vai' in A.d else 7)); o = to(o, M, A.vien_co[..., None]); return o, to(lay(120, 380), M, mem(A.eo, 8))


def giang_sinh(A):
    """Đỏ dâu, viền trắng bông, dải hoa tuyết dệt len ngang ngực, quần hoặc váy xanh thông."""
    o = son(A, M.DO); o = o * (1 - .10 * np.clip(A.v, 0, 1)[..., None]); trang, go = M.bong_len(A.X.shape, S)
    rong = float((A.lr[2] - A.lr[1]).mean()); c = max(2.2, rong / 70); cong = np.arcsin(np.clip(A.u, -.985, .985)) * rong / 2 * .92
    giua = A.yn + (A.y1 - A.yn) * (.50 if A.polo else .47); than = ~(A.tay[0] | A.tay[1])
    k = M.dai_len(cong + 7.5 * c, A.Y - giua - 5.5 * (1 - A.u ** 2), c); o = to(o, rgb(M.BONG), (k * than * .97)[..., None])
    tay = mem(A.tay_gau - go * (1 if 'vai' in A.d else .35), 12.5 if 'vai' in A.d else 7.5); gau = mem(A.gau_q - go, 11.5)
    o = to(o, trang, tay); o = to(o, trang, A.vien_co[..., None]); A.nhe = np.maximum(tay[..., 0], A.vien_co * (1.45 if A.k == 'ian' else 1)), gau[..., 0]
    q = son(A, M.THONG); q = q * (1 - .08 * np.clip(A.vq, 0, 1)[..., None]); q = to(q, trang, gau); return o, to(q, rgb(M.THONG) * .72, mem(A.eo, 7))


def nam_moi(A):
    """Xanh đêm, kim tuyến bạc đổ từ vai xuống, viền vàng sâm panh."""
    vang = lambda o, d, w: to(to(o, rgb('#8a6424'), mem(d, w + .9) * .55), rgb(M.SAM), mem(d, w)); o = son(A, M.DEM); w = A.d['w'] or 11
    v = np.clip(A.v, -.3, 1.3); song = .10 * np.sin(A.X / 23.) + .07 * np.sin(A.X / 11. + 2)
    mat = np.clip(1.02 - (v + song) * 1.62, 0, 1) ** 1.5; m, p = M.kim_tuyen(A.X.shape, mat, S, 11, n=int(A.X.size / 95)); quang = np.clip(mat, 0, 1) * .20
    o = to(o, rgb('#6f7fc0'), quang[..., None]); o = to(o, m, p[..., None])
    o = to(o, rgb(M.SAM), A.vien_co[..., None]); A.nhe = np.maximum(A.vien_co * .8, (A.tay_gau < 9) * .8), np.maximum(A.gau_q < 15, A.eo < 6) * .8
    if not A.polo: o = vang(o, np.abs(A.co - w), .5)
    o = vang(o, np.abs(A.tay_gau - (6 if 'vai' in A.d else 4)), 3.2 if 'vai' in A.d else 2.2)
    q = son(A, M.DEM); mq = np.clip((A.vq - .52) * 1.5, 0, 1) ** 1.6 * .62; m, p = M.kim_tuyen(A.X.shape, mq, S, 12, n=int(A.X.size / 95)); q = to(q, m, p[..., None])
    q = vang(vang(q, np.abs(A.gau_q - 7), 3.1), np.abs(A.gau_q - 14.5), .9); return o, vang(q, A.eo, 6)


def in_tranh(A, ma, neo_=.5, sang=1.0, hep=.82, ben=0, giu=0.):
    """Kéo tranh in trên bộ đồ Gemini vẽ sang áo, tay áo, quần của nhân vật. neo_: áo ngắn thì giữ phần nào của tranh (0 trên, 1 dưới).
    giu: người cao thì tranh bị kéo dọc, nên bớt bề ngang theo (0 không, 1 giữ đúng hình) và bám về phía ben (-1 trái, 1 phải) là phía có họa tiết."""
    lat = -1 if ma in LAT.get(A.k, ()) else 1; Au, Av, Auq, Avq = A.u * lat, A.v, A.uq * lat, A.vq
    if A.k in TI: Av, Avq = Av * .95, Avq * .955  # đầm liền: không lấy đường may gấu của tranh mẫu
    d, q = M.VAI[ma]['ao'], M.VAI[ma]['quan']; rong = float((A.lr[2] - A.lr[1]).mean()); y_ = np.linspace(d['co'], d['gau'], 60); tr = float((M.noi_moc(d['R'], y_) - M.noi_moc(d['L'], y_)).mean()); z = tr / rong
    cao = d['gau'] - d['co']; doc = (A.y1 - A.yn) * z / cao; dung = cao if doc >= hep else cao * doc / hep; f = max(1., doc) ** -giu; ua = Au * f + ben * (1 - f)
    y = d['co'] + neo_ * (cao - dung) + Av * dung - d['vong'] * np.clip(ua, -1.1, 1.1) ** 2 * np.clip(Av, 0, 1); l, r = M.noi_moc(d['L'], y), M.noi_moc(d['R'], y); x = (l + r) / 2 + np.clip(ua, -1.15, 1.15) * (r - l) / 2 * .965
    o = M.lay_vai(ma, 'ao', x, y, z / S)
    for t, (tx, ty) in zip(A.tay, d['tay']):
        if t.any():
            ys, xs = np.where(t & A.ao3); ta = M.lay_vai(ma, 'ao', tx + (A.X - A.X[0, xs].mean()) * z * .97, ty + (A.Y - A.Y[ys, 0].mean()) * z * .97, z / S)
            if A.k in TI: ta = np.broadcast_to(np.median(ta[t & A.ao3], 0), ta.shape)  # tay áo rất ngắn: lấy màu trơn, bỏ đường may của tranh mẫu
            o = np.where(t[..., None], ta, o)
    v = np.clip(Avq, -.05, 1.05); yq = q['tren'] + v * (q['gau'] - q['tren']) - np.clip(Auq, -1.1, 1.1) ** 2 * (q['vong'][0] + (q['vong'][1] - q['vong'][0]) * v); l, r = M.noi_moc(q['L'], yq), M.noi_moc(q['R'], yq); xq = (l + r) / 2 + np.clip(Auq, -1.1, 1.1) * (r - l) / 2 * .965
    return o * sang, M.lay_vai(ma, 'quan', xq, yq, z / S) * sang


def mua_dong(A):
    """Sương Núi: áo trắng sương gần như để trống, vài lớp núi mờ dâng lệch một bên, ba cánh chim; quần hoặc váy sẫm dần về xanh đá."""
    o, q = in_tranh(A, 'bo-mua-dong', .8, 1.02); o = to(o, rgb('#9fb6c9' if A.k == 'ian' else M.SUONG), A.vien_co[..., None]); A.nhe = np.full(A.X.shape, .8), np.full(A.X.shape, .5); return o, q


def tet(A):
    """Cánh Mai: áo trắng ngà, một bông mai rất lớn bị cắt ở sườn áo, hai cánh bay lên vai; quần hoặc váy đất nung, một cánh hoa cùng tông."""
    o, q = in_tranh(A, 'bo-tet', .7, 1.01); o = to(o, rgb('#dda488' if A.k == 'ian' else M.NGA), A.vien_co[..., None]); A.nhe = np.full(A.X.shape, .8), np.full(A.X.shape, .5); return o, q


def tour(ma, neo_, ben, giu):
    """Bộ World Tour: tranh lớn của từng giải kéo từ mau/world-tour/<mã>.webp. Cổ áo cùng màu vải; Lynh giữ cổ sẫm hơn một chút."""
    def ve(A):
        o, q = in_tranh(A, ma, neo_, 1.01, .82, ben, giu); d = M.VAI[ma]['ao']; m = np.median(M.vai(ma, 'ao')[d['co'] + 20:d['gau'] - 30, 560:640].reshape(-1, 3), 0)
        o = to(o, m, (np.clip((np.abs(A.u) - 1.0) / .035, 0, 1) * A.ao3)[..., None])  # ngoài đường ráp nách là tay áo: họa tiết bị cắt ở sườn không tràn sang
        o = to(o, m * .82 if A.k == 'ian' else m, A.vien_co[..., None]); A.nhe = np.full(A.X.shape, .8), np.full(A.X.shape, .55); return o, q
    return ve


BO = {**{k: tour(k, *v) for k, v in M.TOUR.items() if k in M.VAI}, 'bo-mua-dong': mua_dong, 'bo-tet': tet, 'bo-giang-sinh': giang_sinh, 'bo-nam-moi': nam_moi, 'bo-san-co-co-dien': san_co, 'bo-neon-dem': neon, 'bo-pho-den-long': den_long, 'bo-cipu': cipu, 'bo-retro-80': retro, 'bo-mua-nhiet-doi': mua}


def vot_la_dua():
    """Mặt Vợt Lá dừa trên tranh nhân vật: cùng vải lá, nền bạc hà như hình món. Khung ảnh như site/items/<vợt vốn có>.webp."""
    t = np.tile(la_cay(), (2, 3, 1))[100:1780, 40:2140]; o = np.empty((348, 459, 3), np.float32); o[:] = (223, 243, 234); m = cv2.resize(t, (375, 300), interpolation=cv2.INTER_AREA); o[6:306, 73:448] = m
    Image.fromarray(np.clip(o, 0, 255).astype(np.uint8)).save(GOC / 'site/items/vot-la-dua.webp', quality=90, method=6)


# ===== Bóng vải và nét viền (Trung 24/12: sảnh hiện nhân vật rất rõ nên phải thật nét) =====
# Tách tranh gốc thành bóng s × màu vải: s là một trường liên tục, không vá, không đứt ở chỗ sọc hay hình in cũ. Rìa giáp nền trống luôn có nét viền liền.
MAUGOC={ # màu vải gốc của áo: mỗi điểm ảnh = bóng × pha trộn các màu này
 'moon':[(251,214,92),(232,122,84)],'truu':[(141,58,73),(246,243,246)],'lyn':[(252,251,247),(160,226,203)],'su':[(245,138,71),(253,250,240)],
 'kens':[(243,244,243),(66,140,205)],'minh':[(124,143,93),(240,240,235)],'lan':[(250,126,120),(140,80,190),(247,244,250)],'mrpick':[(29,105,103),(240,242,242)],'ian':[(246,244,242),(50,54,72)]}
MAUQUAN={'ian':[(50,54,72),(245,245,250)],'kens':[(55,63,83),(245,245,250)]}
def tach(rgb,mau,tran=9):
    """Bóng s sao cho màu = s × (pha trộn không âm của các màu vải)."""
    P=rgb.reshape(-1,3).astype(np.float64);best=np.full(len(P),1e18);S=np.zeros(len(P))
    for n in (1,2):
        for bo in combinations(mau,n):
            M=np.array(bo,float).T;x=np.linalg.lstsq(M,P.T,rcond=None)[0];ok=(x>=-1e-6).all(0)&((x.sum(0)<tran)|(n==1))
            e=((M@x-P.T)**2).sum(0)+(0 if n==1 else 4);d=ok&(e<best);best[d]=e[d];S[d]=x.sum(0)[d]
    return S.reshape(rgb.shape[:2]).astype(np.float32)
def e(n):return cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n,n))
def cach(mang):
    """Khoảng cách tới mép ngoài của mảng, mép đã làm trơn, đo ở lưới gấp bốn để nét không bậc thang."""
    n=4;h,w=mang.shape;to=cv2.resize(mang.astype(np.float32),(w*n,h*n),interpolation=cv2.INTER_CUBIC);to=cv2.GaussianBlur(to,(0,0),1.1*n)>.5
    return cv2.resize(cv2.distanceTransform(to.astype(np.uint8),cv2.DIST_L2,5)/n,(w,h),interpolation=cv2.INTER_AREA)
def truong(k,c,m):
    v,g,b=m[...,0],m[...,1],m[...,2];art=c['art'];duc=art[...,3]>0;out=[];R,G_,B_=[art[...,i] for i in range(3)]
    da=(R-B_>45)&(R>140)&(R-G_>18)                       # da: không bao giờ phủ vải
    vung=[(p>0)&duc for p in (c['phu'],c['phuq'])]
    if k=='ian':                                         # váy: sọc trắng, chữ, nếp trong cũng là vải
        q=cv2.morphologyEx(vung[1].astype(np.uint8),cv2.MORPH_CLOSE,e(21))>0;vung[1]=q&duc&~vung[0]&~da&(np.mgrid[0:q.shape[0],0:q.shape[1]][0]>505);c=dict(c,phuq=np.where(vung[1],1,0).astype(np.float32))
        q=cv2.morphologyEx(vung[0].astype(np.uint8),cv2.MORPH_CLOSE,e(9))>0;vung[0]=q&duc&~vung[1]&~da;c['phu']=np.where(vung[0],np.maximum(c['phu'],1*(~((c['phu']>0)&(c['phu']<1)))),0).astype(np.float32)
    if k=='moon':                                        # viền cam ở cổ, nách: phủ tới sát nét nâu, không lọt đốm đỏ
        cam=(R>118)&(R-G_>52)&(R-B_>62)&(G_<150)&duc&(cv2.dilate(vung[0].astype(np.uint8),e(5))>0)&~vung[1];vung[0]=vung[0]|cam;c=dict(c,phu=np.where(cam,1,c['phu']).astype(np.float32))
    U=vung[0]|vung[1];kin=(cv2.morphologyEx(U.astype(np.uint8),cv2.MORPH_CLOSE,e(5))>0)&duc
    lo=kin&~U&~(da if k not in ('su','moon','lan') else da&False)
    if k in ('moon','lan','su'):lo&=art[...,:3].mean(-1)<110
    U2=U|lo;dU=cv2.distanceTransform(U2.astype(np.uint8),cv2.DIST_L2,5)
    gan_ao=cv2.distanceTransform((~vung[0]).astype(np.uint8),cv2.DIST_L2,3)<=cv2.distanceTransform((~vung[1]).astype(np.uint8),cv2.DIST_L2,3)
    net_ngoai=cach(duc)                                  # mép giáp nền trống: luôn có nét viền
    vien_=cv2.findContours(cv2.morphologyEx(U2.astype(np.uint8),cv2.MORPH_CLOSE,e(9)),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0];dac=np.zeros(U2.shape,np.uint8);cv2.drawContours(dac,vien_,-1,1,-1)
    net_U=cach(dac>0)
    muc_ngoai=cv2.dilate(((art[...,:3].mean(-1)<62)&~U2&duc).astype(np.uint8),e(7))>0   # sát mép đã có nét viền sẵn: không kẻ thêm
    muc_ngoai=cv2.GaussianBlur(muc_ngoai.astype(np.float32),(0,0),1)
    for i,(ten,phu,bong) in enumerate((('ao',c['phu'],c['bong']),('quan',c['phuq'],c['bongq']))):
        goc=vung[i]|(lo&(gan_ao if i==0 else ~gan_ao));phu=np.where(lo&goc,1,phu)
        s=1+np.where(bong<128,.94*(bong-128)/127,(bong-128)/127*.5)
        if (ten=='ao' and k in MAUGOC) or (ten=='quan' and k=='ian'):
            s=tach(cv2.bilateralFilter(art[...,:3].astype(np.float32),5,14,1.2),(MAUGOC if ten=='ao' else MAUQUAN)[k],1.03 if k=='ian' else 9);s=np.where(s>1,1+np.minimum(s-1,.3)*.5,s)
            if k=='moon':cam=cv2.dilate(((R-G_>52)&(G_<150)&(R>118)).astype(np.uint8),e(3))>0;s=np.where(cam,cv2.medianBlur(np.minimum(s,1).astype(np.float32),5),s)
            if k=='ian':
                s=np.minimum(s,1);lum=art[...,:3].mean(-1)
                vet=((lum<100)&(B_-R>9)) if ten=='ao' else (lum>120)      # áo trắng: viền, chữ xanh đen. Váy xanh đen: sọc, chữ trắng.
                vet=cv2.morphologyEx((vet&goc).astype(np.uint8),cv2.MORPH_OPEN,np.ones((2,2),np.uint8));in_=(cv2.dilate(vet,e(9))>0)&(net_U>3.2)
                t=np.where(goc,s,1).astype(np.float32);dong=np.minimum(1,cv2.GaussianBlur(cv2.morphologyEx(t,cv2.MORPH_CLOSE,e(11)),(0,0),1.3))
                kv=in_&(dong-s<(.62 if ten=='ao' else .5));n,nh,st,_=cv2.connectedComponentsWithStats((in_&(t<.9)).astype(np.uint8),connectivity=8);kv|=cv2.dilate((np.isin(nh,[q for q in range(1,n) if st[q,4]<60])&in_).astype(np.uint8),e(3))>0
                kv=cv2.GaussianBlur(kv.astype(np.float32),(0,0),.8);s=s*(1-kv)+dong*kv
                s=cv2.bilateralFilter(s.astype(np.float32),5,.12,1.5)
            if k in ('minh','mrpick','su'):       # hình in, sọc không có nét viền: xóa dấu mép mảnh còn sót, giữ nét mực đậm
                r=15 if k=='mrpick' else 13
                in_=np.isin(v,(42,20)) if k=='mrpick' else v==42
                in_=cv2.dilate(in_.astype(np.uint8),e(9 if k=='mrpick' else 5))>0
                s=np.minimum(s,1);t=np.where(goc,s,1).astype(np.float32);dong=cv2.morphologyEx(t,cv2.MORPH_CLOSE,e(r));dong=np.minimum(1,cv2.GaussianBlur(dong,(0,0),1.2))
                kv=in_&((dong-s<.42)|((dU>5) if k=='mrpick' else False))
                n,nh,st,_=cv2.connectedComponentsWithStats((in_&(t<.93)).astype(np.uint8),connectivity=8);nho=np.isin(nh,[q for q in range(1,n) if st[q,4]<(320 if k=='minh' else 130)])&(dU>4);kv|=cv2.dilate(nho.astype(np.uint8),e(3))>0
                kv=cv2.GaussianBlur(kv.astype(np.float32),(0,0),.7);s=s*(1-kv)+dong*kv
                if k=='mrpick':                  # chỗ con sóng: giữ mảng bóng lớn, bỏ vệt vụn
                    song=in_&(np.mgrid[0:s.shape[0],0:s.shape[1]][0]>400)&(dU>6);tr=cv2.medianBlur(np.clip(np.where(goc,s,1)*255,0,255).astype(np.uint8),21).astype(np.float32)/255
                    kv=cv2.GaussianBlur(song.astype(np.float32),(0,0),2.5);s=s*(1-kv)+tr*kv
                for x0,y0,rx,ry in {'mrpick':[(302,478,44,34)],'minh':[(346,374,34,18)]}.get(k,[]):   # dấu móc sóng, dấu sọc còn mờ
                    kv=np.zeros(s.shape,np.uint8);cv2.ellipse(kv,(x0,y0),(rx,ry),0,0,360,1,-1);kv=cv2.GaussianBlur(kv.astype(np.float32),(0,0),4);s=s*(1-kv)+np.maximum(s,1)*kv
        else:
            s=np.where(lo&goc,np.clip(art[...,:3].mean(-1)/np.median(art[...,:3].mean(-1)[vung[i]&(dU>5)]),0,1),s)
            s=cv2.bilateralFilter(s.astype(np.float32),9,.10,3)
        # nét viền ở rìa: phía ngoài nét luôn là mực, không hở vải sáng
        t=np.where(goc,s,9).astype(np.float32);s=np.where(dU<1.6,cv2.erode(t,e(5)),np.where(dU<2.6,cv2.erode(t,e(3)),s))
        s=np.where((s<1)&(s>.94),1-(1-s)*np.clip((1-s)/.06,0,1),s) # vệt loang rất nhạt: bỏ
        muc=np.clip(2.7-net_ngoai+.5,0,1)
        if ten=='quan' and k not in ('lyn','lan'):muc=np.maximum(muc,np.clip(2.7-net_U+.5,0,1)*(1-muc_ngoai)) # quần tối: nét viền chìm vào vải, kẻ lại theo mép
        s=s*(1-muc)+np.minimum(s,.09)*muc
        out.append([s,goc,phu])
    return out
def phu_vai(c,P,vai):
    rgb=np.zeros_like(c['art'][...,:3]);A=np.zeros(rgb.shape[:2],np.float32)
    for (s,co,phu),vv in zip(P,vai):
        s=s[...,None];mau=np.where(s<1,vv*s,vv+(s-1)*2*(55+(255-vv)*.56)).clip(0,255)
        w=(phu*(1-A))[...,None];rgb=np.where(w>0,(rgb*A[...,None]+mau*w)/np.maximum(A[...,None]+w,1e-4),rgb);A=np.maximum(A,phu)
    return rgb,A


def dam_lien(A, ao, vay, nhe, ra):
    """Camille, Serene, Ren, Marcus, Luiza: vải mới nhân với bóng của tranh gốc, nét mực giữ màu mực. Dựng ở cỡ tranh thật (gấp rưỡi lưới đo) cho họa tiết nét."""
    import camille, bon; MUC = bon.MUC if A.k in BON else camille.MUC; pa, pv, _, s, _ = A.net; H, W = pa.shape; to_ = lambda x: cv2.resize(np.asarray(x, np.float32), (W, H), interpolation=cv2.INTER_AREA); al = np.clip(pa + pv, 0, 1); w = (pa / np.maximum(al, 1e-3))[..., None]; mau = to_(ao) * w + to_(vay) * (1 - w)
    n = np.clip(sum(to_(x) * y for x, y in zip(nhe, (w[..., 0], 1 - w[..., 0])) if x is not None) if any(x is not None for x in nhe) else 0, 0, 1); sang = mau.mean(-1) / 255; s = np.where(s < 1, 1 - (1 - s) * (1 - (.25 * np.clip(sang * 1.6 - .6, 0, 1) + .30 * n) * np.clip((s - .35) / .25, 0, 1)), s)[..., None]
    o = np.where(s < 1, mau * np.power(np.clip(s, .02, 1), np.float32([1.03, 1.08, .90])), mau + (s - 1) * 2 * (50 + (255 - mau) * .5)); muc = np.clip((.42 - s) / .22, 0, 1); o = o * (1 - muc) + (MUC * .82 + mau * .10) * muc
    goc = np.asarray(Image.open(thu_muc(A.k) / f'{A.k}.webp').convert('RGB')).astype(np.float32); o = np.where(al[..., None] > .004, o, goc); Image.fromarray(np.clip(np.dstack([o, al * 255]) + .5, 0, 255).astype(np.uint8)).save(ra, quality=94, method=6, use_sharp_yuv=True, exact=True)


def dung(k, chi=()):
    A = Ao(k); A.ao3 = cv2.resize(A.ao.astype(np.uint8), (A.W * S, A.H * S), interpolation=cv2.INTER_NEAREST) > 0
    m = mo_anh(k, '-m.png', Image.NEAREST); c = dict(art=A.art, phu=A.phu, phuq=A.phuq, bong=A.bong, bongq=A.bongq); P = None if k in TI else truong(k, c, m)
    for ten, ham in BO.items():
        if chi and ten not in chi: continue
        A.nhe = None; o, q = ham(A); nhe = A.nhe or (None, None); thu_ = lambda x: cv2.resize(np.asarray(x, np.float32), (A.W, A.H), interpolation=cv2.INTER_AREA)
        if k in TI: (thu_muc(k) / 'bo').mkdir(exist_ok=True); dam_lien(A, o, q, nhe, thu_muc(k) / 'bo' / f'{k}-{ten}.webp'); continue
        if k == 'ian': d = np.abs(cv2.distanceTransform((~A.vien_co).astype(np.uint8), cv2.DIST_L2, 5) / S - .6); o = to(o, o * .3, mem(np.where(A.co > 7, d, 99), .55) * .8)
        Q = [[s if sg is None else np.where(s < 1, 1 - (1 - s) * (1 - .62 * np.clip(thu_(sg), 0, 1) * np.clip((s - .3) / .2, 0, 1)), s), co, phu] for (s, co, phu), sg in zip(P, nhe)]  # nhe: chỗ viền sáng màu lấy bóng nhạt hơn cho khỏi xỉn, nét mực giữ nguyên
        ra, al = phu_vai(c, Q, [thu_(o), thu_(q)])
        # nền trong là độ phủ của vải; portrait-205.mjs đặt chồng bằng source-atop nên mép nhân vật giữ nguyên độ mịn của tranh gốc
        ra = np.where(al[..., None] > 0, ra, A.art[..., :3]); Image.fromarray(np.clip(np.dstack([ra, al * 255]) + .5, 0, 255).astype(np.uint8)).save(thu_muc(k) / 'bo' / f'{k}-{ten}.webp', quality=94, method=6, use_sharp_yuv=True, exact=True)
    print(k, sum(f.stat().st_size for f in (thu_muc(k) / 'bo').glob(k + '-*')) // 1024, 'KB', flush=True)


if __name__ == '__main__':
    RA.mkdir(exist_ok=True)
    chi = [a[5:] for a in sys.argv[1:] if a.startswith('--bo=')]; ng = [a for a in sys.argv[1:] if not a.startswith('--')]
    if not sys.argv[1:]: vot_la_dua()
    from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor(2) as e2: list(e2.map(dung, ng or list(D), [chi] * len(ng or list(D))))
