"""Băng tay, vớ, kính đeo trên tranh nhân vật: dựng sẵn từng mảnh nền trong cho chín người, portrait-205.mjs chỉ việc đặt vào.
Chạy sau dung-hinh-o.py. Nguồn: mau/deo/*.png (nhìn thẳng), site/items/o (bóng Mr.Pick cầm), site/full/<mã>.webp, <mã>-m.png, <mã>-g.png.
Ra: site/full/deo/<mã>.webp (mọi mảnh của một người) và site/portrait-deo.mjs (vị trí). Dùng: python3 scripts/tu-do/dung-do-deo.py [mã nhân vật...], không ghi mã thì dựng cả chín người và Camille.
Mr.Pick nằm ở site/an/full. Camille: tranh ở site/full cao gấp rưỡi. Mọi phép đo vẫn làm trên lưới 1200, mảnh xuất ra theo cỡ tranh thật (Z).
"""
import json, math, re, sys
from pathlib import Path
import cv2, numpy as np
sys.path.insert(0, str(Path(__file__).parent)); import kinh_mai
from PIL import Image
import kinh_basic

GOC = Path(__file__).resolve().parents[2]
MAU, FULL, RA = GOC / 'mau/deo', GOC / 'site/full', GOC / 'site/full/deo'
S = 3  # dựng to gấp ba rồi thu lại cho mép mịn
TI, Z = {'camille': 1.5, 'serene': 1.5, 'ren': 1.5, 'marcus': 1.5, 'luiza': 1.5}, 1
def thu_muc(k): return GOC / 'site/an/full' if (GOC / f'site/an/full/{k}.webp').exists() else FULL
def chan(v): return int(v) if Z == 1 else int(v) // 2 * 2  # góc mảnh rơi đúng điểm ảnh khi phóng gấp rưỡi
# mat: tâm hai mắt. tay: từng cổ tay (tâm x, y, rộng, cao, góc độ). chan: hai ống chân (x trong ống, y mép vớ sẵn có).
NGUOI = {
 'moon': dict(mat=(336, 152, 396, 150), tay=[(511, 577, 46, 47, -7), (220.5, 571.5, 47, 45, 20)], chan=[(320, 1017), (500, 1026)]),
 'truu': dict(mat=(330, 112, 380.5, 110.5), tay=[(501.5, 574, 49, 47, 9)], chan=[(300, 994), (470, 1003)]),
 'lyn': dict(mat=(346, 154, 416.5, 142.5), tay=[(536.5, 582, 49, 48, -12)], chan=[(340, 999), (508, 1006)]),
 'su': dict(mat=(340, 229, 436, 226), tay=[(545, 661, 58, 50, 0)], chan=[(332, 1004), (501, 1012)]),
 'ian': dict(mat=(279, 151.5, 337, 143.5), tay=[(466.5, 571, 36, 38, -15)], chan=[(258, 1001), (440, 1010)]),
 'kens': dict(mat=(311, 140, 369, 135), tay=[(488, 600, 50, 49, 7)], chan=[(288, 1015), (454, 1021)]),
 'minh': dict(mat=(311, 111, 360, 108), tay=[(508.5, 576, 56, 57, 5)], chan=[(274, 1047), (450, 1057)]),
 'lan': dict(mat=(333, 132, 390, 128), tay=[(518, 598, 44, 47, -4), (203.5, 593.5, 44, 43, 18)], chan=[(319, 1073), (492, 1081)]),
 'mrpick': dict(mat=(278, 100, 321, 94), tay=[(135, 546.5, 50, 50, 8)], chan=[(189, 983), (361, 980)]),
 'camille': dict(mat=(280, 108.9, 328, 106.9), tay=[(150.3, 520, 29, 27, 18)], chan=[(290, 1046), (313, 1057)],  # tay kia đã có găng và vòng vàng
   # hai chân bắt chéo, không có khe hở giữa hai ống: mép ngoài từng ống đo sẵn (y, trái, phải), chân sau trước, chân trước vẽ đè lên
   ong=[(1066, [(950, 268, 332), (970, 273.5, 335), (990, 279.2, 337), (1000, 281.7, 337), (1010, 284.2, 337), (1020, 286.6, 336.8), (1030, 288.5, 336.4), (1040, 289.6, 337), (1046, 289.3, 338.3), (1055, 289.4, 338.6), (1068, 289.4, 340)]),
        (1083, [(950, 284, 351), (960, 285.5, 348.7), (970, 288, 346), (980, 290, 343.8), (990, 291.2, 341.5), (1000, 292.5, 339.3), (1010, 293.5, 337), (1020, 294.5, 335), (1030, 295, 333), (1040, 295.4, 331.4), (1050, 295, 331.5), (1058, 294, 331.8), (1070, 292.6, 331), (1080, 292, 331.6), (1095, 292.6, 330.6)])]),
 'serene': dict(mat=(308.8, 114.7, 367.5, 113.7), tay=[(187, 547, 45, 53, 15)], chan=[(297, 1053), (467, 1058)]),
 'ren': dict(mat=(291.5, 126.8, 344.8, 125.4), tay=[(166, 574, 38, 40, 13)], chan=[(258, 1018), (437, 1019)]),
 'marcus': dict(mat=(302, 109.6, 350, 109.6), tay=[(489, 560, 49, 50, 3)], chan=[(251, 998), (440, 998)]),
 'luiza': dict(mat=(304.4, 141.7, 361.2, 140.7), tay=[(479, 575, 41, 46, -3)], chan=[(288, 1057), (458, 1062)]),
}
BANG = {'bang-basic': (46, 20), 'bang-song': (47, 24), 'bang-sao': (3, 3), 'bang-set': (46, 24), 'bang-lua': (42, 16), 'bang-tay': (33, 14), 'bang-tran': (4, 8), 'bang-co-tay-la-sau': (58, 38), 'bang-tran-sao-vang': (58, 38), 'khan-ngoc-bich': (64, 38), 'bang-tho-ngoc': (58, 38), 'bang-suong-nui': (64, 40), 'bang-canh-mai': (72, 60), 'bang-vo-dich': (62, 40), 'bang-muc': (62, 40)}
# phần thêm phía trên mép vớ sẵn có, đậm nét viền
VO = {'vo-basic': 6, 'vo-song': 6, 'vo-sao': 34, 'vo-set': 92, 'vo-lua': 12, 'vo-tuan-loc': 78, 'mu-song-bien': 70, 'vo-hoa-cuc': 74, 'vo-phu-thuy': 74, 'vo-vo-dich': 74, 'vo-muc': 74, 'vo-suong-nui': 74, 'vo-canh-mai': 20}
KINH = {'kinh-basic': (.49, 1.95, .5), 'kinh-song': (.5, 1.98, .5), 'kinh-sao': (.55, 2.08, .5), 'kinh-set': (.43, 1.96, .5), 'kinh-lua': (.63, 2.02, .5), 'mu-hoang-hon': (.5, 1.98, .5), 'kinh-vo-dich': (.5, 2.0, .5), 'kinh-muc': (.5, 2.0, .5), 'kinh-suong-nui': (.5, 2.0, .5), 'kinh-canh-mai': (.52, 2.02, .5)}
# Kính gài trên mũ của Lan, đo trên mau/deo/lan/mu-khong-kinh.png: tên, tâm, bề rộng, độ dẹt vì kính ngả ra sau, màu càng (nét, thân, vệt sáng)
VE_RIENG = ('mrpick', 'camille', 'serene', 'ren', 'marcus', 'luiza')  # Camille vẫn dựng sẵn vì băng tay của cô dùng cách chung
KINH_MU = {'kinh-basic': ('Kính', (628, 218), 500, .92, ((24, 24, 38), (52, 53, 74), (104, 106, 134))), 'kinh-song': ('Sóng', (628, 222), 490, .86, ((22, 62, 92), (92, 190, 208), (196, 244, 246))),
        'kinh-sao': ('Sao', (628, 214), 512, .84, ((22, 24, 48), (46, 52, 92), (246, 196, 70))), 'kinh-set': ('Sét', (628, 224), 500, .84, ((20, 18, 30), (46, 42, 58), (176, 84, 240))),
        'kinh-lua': ('Lửa', (628, 206), 520, .88, ((84, 22, 18), (226, 82, 28), (255, 190, 60))),
        'mu-hoang-hon': ('Hoàng hôn', (628, 218), 500, .94, ((92, 78, 64), (236, 226, 208), (252, 248, 240))), 'kinh-vo-dich': ('Bến Thành', (628, 220), 506, .92, ((20, 24, 40), (44, 56, 84), (232, 226, 210))),
        'kinh-muc': ('Bến Thành mực', (628, 220), 506, .92, ((40, 38, 38), (240, 236, 226), (255, 255, 252))),
        'kinh-canh-mai': ('Cánh Mai', (628, 212), 520, .90, ((78, 36, 26), (207, 96, 58), (250, 214, 170))),
        'kinh-suong-nui': ('Sương Núi', (628, 220), 506, .92, ((30, 42, 58), (62, 86, 110), (178, 198, 212)))}
# tâm và bán kính quả bóng trong site/items/o, góc xoay để vệt sáng hướng lên
BONG = {'bong-sang': ((113, 121), 67.9, 0), 'vet-sao-bang': ((79.5, 190.5), 63, -52), 'vet-lua': ((83.6, 186.3), 64.8, -48), 'vet-phao-hoa': ((63.2, 196.6), 61.9, -56), 'vet-hoa-giay': ((42.3, 226.4), 47.8, -50), 'vet-bang-tuyet': ((62.7, 206.4), 63.5, -48), 'vet-hoa-dao': ((62.8, 206.4), 63.5, -48), 'bong-dua-hau': ((127.5, 127), 127.5, 0), 'bong-vo-dich': ((129.5, 130), 129, 0), 'bong-muc': ((130, 129.5), 129, 0)}
VIEN = np.array([38, 32, 44], np.float32)


def doc(p): return np.asarray(Image.open(p).convert('RGBA')).astype(np.float32)
def lay(t, x, y): return cv2.remap(t, x.astype(np.float32), y.astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
def thu(t, rong): return cv2.resize(t, None, fx=rong / t.shape[1], fy=rong / t.shape[1], interpolation=cv2.INTER_AREA) if t.shape[1] > rong else t
def muot(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


class Tranh:
    def __init__(s, k):
        s.k = k; s.a = doc(thu_muc(k) / f'{k}.webp'); s.a = s.a if Z == 1 else cv2.resize(s.a, None, fx=1 / Z, fy=1 / Z, interpolation=cv2.INTER_AREA); s.H, s.W = s.a.shape[:2]; s.duc = s.a[..., 3] > 128
        o = json.loads(re.search(r" %s:\[(\d+,\d+)," % k, (GOC / 'site/portrait-shoe.mjs').read_text(encoding='utf-8')).group(1).join('[]'))
        g = np.asarray(Image.open(thu_muc(k) / f'{k}-g.png').convert('RGB'))[..., 0] > 12; o = [round(v / Z) for v in o]; g = g if Z == 1 else cv2.resize(g.astype(np.uint8), None, fx=1 / Z, fy=1 / Z, interpolation=cv2.INTER_NEAREST) > 0; s.giay = np.zeros((s.H, s.W), bool); s.giay[o[1]:o[1] + g.shape[0], o[0]:o[0] + g.shape[1]] = g[:s.H - o[1], :s.W - o[0]]
        toi = s.a[..., :3].max(-1) < 120; gan = cv2.dilate(s.giay.astype(np.uint8), np.ones((9, 9), np.uint8)).astype(bool)
        s.giay |= toi & gan & s.duc

    def va(s):
        """Tranh Mr.Pick đã bỏ gọng kính, kèm mặt nạ chỗ vá. Toạ độ đo trên ảnh cắt (240, 70) phóng 12 lần."""
        net = [[(222, 410), (245, 455), (285, 520), (340, 542), (440, 532), (560, 500), (615, 460), (640, 400), (645, 300)], [(780, 290), (795, 360), (815, 410), (855, 448), (930, 460), (1050, 440), (1140, 405), (1172, 340), (1190, 215)], [(215, 335), (300, 300), (420, 278), (600, 282), (660, 298), (750, 285), (850, 225), (1000, 190), (1180, 190)]]
        m = np.zeros((s.H * 4, s.W * 4), np.uint8)
        for d, day in zip(net, (15, 15, 17)): cv2.polylines(m, [np.int32([((x / 12 + 240) * 4, (y / 12 + 70) * 4) for x, y in d])], False, 255, day)
        m = cv2.resize(m, (s.W, s.H), interpolation=cv2.INTER_AREA); a = cv2.inpaint(s.a[..., :3].astype(np.uint8), (m > 20).astype(np.uint8), 3, cv2.INPAINT_TELEA).astype(np.float32)
        return a, np.clip(m / 255 * 1.6, 0, 1)


def manh(im, x0, y0):
    """Ảnh gấp S lần, đã nhân alpha -> mảnh cắt sát, kèm vị trí."""
    h, w = round(im.shape[0] / S * Z), round(im.shape[1] / S * Z); x0, y0 = round(x0 * Z), round(y0 * Z); b = cv2.resize(im, (w, h), interpolation=cv2.INTER_AREA); al = b[..., 3]
    ys, xs = np.where(al > .01); t, d, l, r = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1; b = b[t:d, l:r]
    c = np.where(b[..., 3:] > .003, b[..., :3] / np.maximum(b[..., 3:], .003), 0)
    return Image.fromarray(np.clip(np.dstack([c, b[..., 3] * 255]) + .5, 0, 255).astype(np.uint8)), x0 + int(l), y0 + int(t)


def mang_vo(T, ten):
    them = VO[ten]; tex = thu(doc(MAU / f"{ten}{'-nu' if ten == 'vo-canh-mai' and T.k in ('camille', 'serene', 'luiza') else ''}.png"), 200); day_ = np.where((tex[:, 24:-24, 3] > 250).all(1))[0].max(); tex = tex[:day_ - 9]; th, tw = tex.shape[:2]; y0, y1 = chan(min(c[1] for c in NGUOI[T.k]['chan']) - them - 16), T.H
    W, H = T.W * S, (y1 - y0) * S; ra = np.zeros((H, W, 4), np.float32); xoa = np.zeros((H, W), np.float32)
    ong = NGUOI[T.k].get('ong'); truoc = None
    if ong: Yt = (np.arange(H) + .5) / S + y0; q = np.array(ong[1][1]).T; Xt = (np.arange(W)[None] + .5) / S; truoc = np.clip((Xt - np.interp(Yt, q[0], q[1])[:, None]) * 1.6 + .5, 0, 1) * np.clip((np.interp(Yt, q[0], q[2])[:, None] - Xt) * 1.6 + .5, 0, 1)
    for thu_tu, (xg, ym) in enumerate(NGUOI[T.k]['chan']):
        hang = np.arange(ym - them - 14, min(T.H, ym + 130)); L, R = {}, {}
        if ong: q = np.array(ong[thu_tu][1]).T; L, R = [{y: np.interp(y, q[0], v) for y in hang if y <= ong[thu_tu][0]} for v in q[1:]]
        for y in [] if ong else hang:
            d = T.duc[y]; x = xg + (y - ym) * 0
            # ống chân nghiêng: bám theo tâm hàng trước
            if L: x = int((L[max(L)] + R[max(R)]) / 2)
            if not d[x]: continue
            a = x; b = x
            while a > 0 and d[a - 1]: a -= 1
            while b < T.W - 1 and d[b + 1]: b += 1
            if T.giay[y, a:b + 1].any(): break
            L[y], R[y] = a, b + 1
        ys = np.array(sorted(L)); l = np.array([L[y] for y in ys], float); r = np.array([R[y] for y in ys], float); cham = ys[-1]
        if them > 20 and not ong:  # vớ cao: nối thẳng qua gờ mép vớ cũ
            g = (ys < ym - 5) | (ys > ym + 16); l, r = np.interp(ys, ys[g], l[g]), np.interp(ys, ys[g], r[g])
        lam = lambda v: cv2.GaussianBlur(np.pad(v, 12, 'edge')[None].astype(np.float32), (0, 0), 2.2)[0][12:-12]
        l, r = lam(l), lam(r); m = min(18, len(ys) // 2); kl, kr = np.polyfit(ys[-m:], l[-m:], 1), np.polyfit(ys[-m:], r[-m:], 1)
        day = cham + 46; Y, X = np.mgrid[0:H, 0:W].astype(np.float32); Y = (Y + .5) / S + y0; X = (X + .5) / S
        yy = np.arange(int(ys[0]), T.H + 1); Lf = np.where(yy <= cham, np.interp(yy, ys, l), l[-1] + np.clip(kl[0], -.3, .3) * (yy - cham)); Rf = np.where(yy <= cham, np.interp(yy, ys, r), r[-1] + np.clip(kr[0], -.3, .3) * (yy - cham))
        lx, rx = np.interp(Y, yy, Lf), np.interp(Y, yy, Rf); tren = ym - them; go = 1.6 * (1 - muot(tren + 6, tren + 14, Y)); lx, rx = lx - go, rx + go
        u = (X - lx) / (rx - lx); vong = 5.5 * (1 - np.clip(2 * u - 1, -1, 1) ** 2); song = 1.6 * np.sin(u * math.pi * 7) if ten == 'vo-song' else 0
        dinh = tren + vong + song; v = (Y - dinh) / (cham + 16 - tren)
        mau = lay(tex[..., :3], (.05 + np.clip(u, 0, 1) * .9) * tw, (.012 + np.clip(v, 0, .985)) * th)
        sang = 1 - .20 * muot(.66, .84, u) - .07 * (1 - muot(.04, .2, u)); mau = mau * sang[..., None]
        # nét viền quanh mép
        dx = np.minimum(X - lx, rx - X); dt = Y - dinh; net = np.clip(2.5 - np.minimum(dx, dt * 1.05), 0, 1)[..., None]; mau = mau * (1 - net) + VIEN * net
        phu = np.clip(dx * 1.6 + .5, 0, 1) * np.clip(dt * 1.6 + .5, 0, 1) * (Y < day)
        if ong and thu_tu == 0: phu = phu * (1 - truoc)  # chân trước che chân sau
        if them > 20 and not ong:  # xoá gờ mép vớ cũ thò ra ngoài ống vớ mới
            xoa = np.maximum(xoa, np.clip(-dx * 1.6 + .3, 0, 1) * (dx > -12) * (Y > ym - 9) * (Y < min(ym + 22, cham - 4)))
        ra = ra * (1 - phu[..., None]) + np.dstack([mau, np.ones_like(phu)]) * phu[..., None]
    giay = cv2.resize(T.giay[y0:y1].astype(np.float32), (W, H), interpolation=cv2.INTER_LINEAR); ngoai = cv2.resize(T.duc[y0:y1].astype(np.float32), (W, H), interpolation=cv2.INTER_LINEAR)
    duoi = np.arange(H)[:, None] / S + y0 > min(c[1] for c in NGUOI[T.k]['chan']) + 25
    ra *= np.clip(1.4 - giay * 1.9, 0, 1)[..., None] * np.where(duoi, np.clip(ngoai * 2, 0, 1), 1)[..., None]
    ket = [manh(ra, 0, y0)]
    if xoa.any(): ket.append(manh(np.dstack([xoa * 0] * 3 + [xoa]), 0, y0))
    return ket


def mep_tay(T, cx, cy, ux, uy):
    """Đo hai mép cánh tay theo phương ngang của băng: từ giữa ra tới hết màu da rồi hết nét viền."""
    a = T.a; ra = []
    for d in (-1, 1):
        n = 0; het = None
        while n < 60:
            x, y = int(round(cx + d * ux * n)), int(round(cy + d * uy * n))
            if not (0 <= x < T.W and 0 <= y < T.H) or a[y, x, 3] < 128: break
            r, g, b = a[y, x, :3]; da = r > 150 and r > g > b * .95
            if het is None and not da: het = n
            if het is not None and n - het >= 3: break
            n += 1
        ra.append(n)
    return ra


def deo_tay(T, ten):
    luu = []
    for cx, cy, w, h, goc in NGUOI[T.k]['tay']:
        tex = thu(doc(MAU / f'{ten}.png'), 150); th, tw = tex.shape[:2]; f = th / (385 if ten == 'bang-tran' else 282); g = math.radians(goc)
        x0, y0 = chan(cx - 80), chan(cy - 130); N = 200; Y, X = np.mgrid[0:N * S, 0:160 * S].astype(np.float32); X = (X + .5) / S + x0 - cx; Y = (Y + .5) / S + y0 - cy
        p, q = X * math.cos(g) + Y * math.sin(g), -X * math.sin(g) + Y * math.cos(g)  # p ngang, q dọc theo tay
        tren, duoi = -h / 2, h / 2; trai = np.full_like(p, -w / 2); phai = np.full_like(p, w / 2)
        if ten == 'bang-tran':  # ống dài: bám theo hai mép cẳng tay phía trên băng
            tren = -h / 2 - 1.05 * h; qs = np.arange(-h / 2 - 4, tren - 4, -3.); do = [mep_tay(T, cx + math.sin(g) * -s_ * 1 + 0, cy + math.cos(g) * s_, math.cos(g), math.sin(g)) for s_ in qs]
            l = np.array([-d[0] for d in do], float); r = np.array([d[1] for d in do], float); kl, kr = np.polyfit(qs, l, 2), np.polyfit(qs, r, 2)
            m = muot(-h / 2 + 10, -h / 2 - 12, q) if False else 1 - muot(-h / 2 - 10, -h / 2 + 14, q)
            trai = trai * (1 - m) + (np.polyval(kl, np.clip(q, tren - 6, -h / 2)) - 1.2) * m; phai = phai * (1 - m) + (np.polyval(kr, np.clip(q, tren - 6, -h / 2)) + 1.2) * m
        u = (p - trai) / (phai - trai); cung = 5.2 * w / 46 * (1 - np.clip(2 * u - 1, -1, 1) ** 2); t0, b0 = tren + 3 - cung, duoi + 2 - cung * .85; v = (q - t0) / (b0 - t0)
        e = np.sqrt(np.clip(1 - (2 * np.clip(u, 0, 1) - 1) ** 2, 0, 1)); mieng, canh = BANG[ten]; yt = (canh + (mieng - canh) * e) * f; yb = th - (3 + 15 * (1 - e)) * f
        mau = lay(tex[..., :3], (.03 + np.clip(u, 0, 1) * .94) * tw, yt + np.clip(v, 0, 1) * (yb - yt)); bong = 1 - .16 * muot(.7, .95, u) - .06 * (1 - muot(.03, .16, u)); mau = mau * bong[..., None]
        dm = np.minimum(np.minimum(p - trai, phai - p), np.minimum(q - t0, b0 - q)); goc_tron = np.hypot(np.clip(4 - np.minimum(p - trai, phai - p), 0, 4), np.clip(4 - np.minimum(q - t0, b0 - q), 0, 4)); dm = np.minimum(dm, 4 - goc_tron)
        net = np.clip(2.4 - dm, 0, 1)[..., None]; mau = mau * (1 - net) + VIEN * net; phu = np.clip(dm * 1.6 + .5, 0, 1)
        luu.append(manh(np.dstack([mau, np.ones_like(phu)]) * phu[..., None], x0, y0))
    return luu


def deo_kinh(T, ten):
    x1, y1, x2, y2 = NGUOI[T.k]['mat']; giua, ti, _ = KINH[ten]; q = kinh_basic.KIEU.get(T.k) if ten == 'kinh-basic' else None; giua, ti = (q['giua'], q['rong']) if q else (giua, ti); kc = math.hypot(x2 - x1, y2 - y1); rong = kc * ti; g = math.atan2(y2 - y1, x2 - x1)
    t = doc(kinh_mai.anh(ten, T.k)); t = np.dstack([t[..., :3] * t[..., 3:] / 255, t[..., 3] / 255]); th, tw = t.shape[:2]; s = rong * S / tw
    cx, cy = (x1 + x2) / 2, (y1 + y2) / 2 + kc * .02; N = chan(rong * 1.3); x0, y0 = chan(cx - N / 2), chan(cy - N / 2)
    t = cv2.GaussianBlur(t, (0, 0), max(.01, .42 / s)) if s < .8 else t
    M = np.float32([[s * math.cos(g), -s * math.sin(g), 0], [s * math.sin(g), s * math.cos(g), 0]]); c = M[:, :2] @ np.array([tw / 2, th * giua]); M[:, 2] = [(cx - x0) * S - c[0], (cy - y0) * S - c[1]]
    k = np.clip(cv2.warpAffine(t, M, (N * S, N * S), flags=cv2.INTER_LINEAR), 0, 255); k[..., 3] = np.clip(k[..., 3], 0, 1)
    # bóng mờ của gọng trên da
    b = cv2.GaussianBlur(np.roll(k[..., 3], int(2.2 * S), 0), (0, 0), 1.6 * S) * .3; da = cv2.resize(T.a[max(0, y0):y0 + N, max(0, x0):x0 + N, 3] / 255, (N * S, N * S)) if y0 >= 0 and x0 >= 0 and x0 + N <= T.W else 1
    b = b * da * (1 - k[..., 3]); ra = k.copy(); ra[..., :3] += np.array([92, 44, 34]) * b[..., None]; ra[..., 3] += b
    if T.k == 'mrpick':  # gọng kính sẵn có của Mr.Pick: vá bằng màu da rồi mới đặt kính mới lên
        va, m = T.va(); v = np.dstack([va * m[..., None], m])[y0:y0 + N, x0:x0 + N]; v = cv2.resize(v, (N * S, N * S), interpolation=cv2.INTER_LINEAR); ra = v * (1 - ra[..., 3:]) + ra
    return manh(ra, x0, y0)


def kinh_tren_mu(T, ten):
    """Lan gài kính trên mũ, không đeo vào mắt (Trung 25/12): bỏ cặp kính râm có sẵn trong tranh, đặt món đang mang vào đúng chỗ đó.
    mau/deo/lan/mu-khong-kinh.png: đầu Lan không kính (Gemini Pro vẽ), đã khớp với tranh gốc, phóng 4 lần từ góc (200, 0). Ra: mảnh đè lên tranh, mảnh xoá phần kính cũ thò ra ngoài tóc, và vùng vải mũ trong mảnh."""
    Z, x0, y0 = 4, 200, 0; moi = np.asarray(Image.open(MAU / 'lan/mu-khong-kinh.png').convert('RGB')).astype(np.float32); H, W = moi.shape[:2]
    X, Y = np.meshgrid(np.arange(W) + .5, np.arange(H) + .5)
    def da_giac(ds, mo=0.): m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [np.int32(np.array(ds) * 16)], 255, cv2.LINE_AA, 4); m = m.astype(np.float32) / 255; return cv2.GaussianBlur(m, (0, 0), mo) if mo else m
    # nền tím hồng của ảnh vẽ -> trong suốt
    hong = np.clip((np.minimum(moi[..., 0], moi[..., 2]) - moi[..., 1] - 60) / 110, 0, 1); an = 1 - cv2.GaussianBlur(cv2.dilate(hong, np.ones((3, 3))), (0, 0), 1.2)
    # viền tóc lẫn hồng: kéo về màu nét
    lan_ = (np.minimum(moi[..., 0], moi[..., 2]) - moi[..., 1]).clip(0, None); gan = cv2.dilate(hong, np.ones((9, 9))) > .05; moi = np.where(gan[..., None], np.dstack([moi[..., 0] - lan_, moi[..., 1], moi[..., 2] - lan_ * .92]), moi)
    vung = da_giac([(355, 135), (470, 128), (610, 122), (800, 112), (900, 170), (965, 265), (988, 330), (985, 392), (945, 392), (900, 330), (850, 322), (700, 300), (610, 262), (500, 300), (430, 318), (372, 308), (355, 230)], 5)
    ten_mau, tam, rong, dep, (net, than, sang) = KINH_MU.get(ten, KINH_MU['kinh-basic'])  # món mới chưa đo riêng: dùng số đo của Kính Basic
    if kinh_basic.dung_goc(ten, 'lan'): q = kinh_basic.KIEU['lan']; net, than, sang = q['canh'], q['ngoai'], tuple(min(255, c + 46) for c in q['ngoai'])
    # càng kính bên phải, chạy theo thành mũ như kính cũ
    cang = np.array([(872, 196), (905, 222), (930, 262), (948, 310), (962, 388)], np.float32); t = np.linspace(0, 1, 40); q = np.linspace(0, 1, 5); xc, yc = (np.polyval(np.polyfit(q, cang[:, i], 3), t) for i in (0, 1)); d = np.stack([np.gradient(xc), np.gradient(yc)], 1); d /= np.linalg.norm(d, axis=1, keepdims=True); n = np.stack([-d[:, 1], d[:, 0]], 1)
    def dai(r0, r1, lech=0.): r = np.linspace(r0, r1, 40)[:, None]; c = np.stack([xc, yc], 1) + n * lech; return da_giac(np.concatenate([c + n * r, (c - n * r)[::-1]]))
    lop = np.zeros((H, W, 4), np.float32)
    def phu(m, mau):
        nonlocal lop; m = m[..., None]; lop = lop * (1 - m) + np.dstack([np.broadcast_to(np.float32(mau), (H, W, 3)), np.ones((H, W))]) * m
    phu(dai(13, 10), net); phu(dai(9, 6.4), than); phu(dai(1.7, 1.1, 4), sang)
    # mặt kính: nghiêng theo mũ, bên trái xa hơn nên nhỏ hơn chút
    k = doc(kinh_mai.anh(ten, T.k)); k = np.dstack([k[..., :3] * k[..., 3:] / 255, k[..., 3] / 255]); kh, kw = k.shape[:2]; cao = rong * kh / kw * dep; g = math.radians(-3.2); cx, cy = tam
    goc = np.float32([(-rong * .49, -cao * .455), (rong * .5, -cao * .5), (rong * .5, cao * .5), (-rong * .49, cao * .455)]) @ np.float32([[math.cos(g), math.sin(g)], [-math.sin(g), math.cos(g)]]) + (cx, cy)
    kinh = np.clip(cv2.warpPerspective(k, cv2.getPerspectiveTransform(np.float32([(0, 0), (kw, 0), (kw, kh), (0, kh)]), np.float32(goc)), (W, H), flags=cv2.INTER_AREA if rong < kw else cv2.INTER_CUBIC), 0, 255); kinh[..., 3] = np.clip(kinh[..., 3], 0, 1)
    lop = lop * (1 - kinh[..., 3:]) + kinh
    # bóng của kính in xuống mũ
    b = cv2.GaussianBlur(np.roll(np.roll(lop[..., 3], 11, 0), 3, 1), (0, 0), 6) * .34 * (1 - lop[..., 3]) * an
    nen = moi * (1 - b[..., None]) + np.float32([70, 62, 104]) * b[..., None]; m = np.maximum(vung, cv2.GaussianBlur(cv2.dilate((b > .02).astype(np.uint8), np.ones((9, 9), np.uint8)).astype(np.float32), (0, 0), 3)); am = m * an
    ra = np.dstack([nen * am[..., None], am]); ra = ra * (1 - lop[..., 3:]) + lop; xoa = vung * (1 - an) * (1 - lop[..., 3])
    def thu4(im): return cv2.resize(im, (W * S // Z, H * S // Z), interpolation=cv2.INTER_AREA)
    # vải mũ lộ ra quanh kính: để nhuộm theo món Mũ đang đội (portrait-mu.mjs)
    lo, hi = moi.min(-1), moi.max(-1); v = ((lo > 122) & (hi - lo < 62)).astype(np.uint8); v = cv2.morphologyEx(v, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15))); v = cv2.morphologyEx(v, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    n_, nh_, tk_, _ = cv2.connectedComponentsWithStats(v); v = np.isin(nh_, [i for i in range(1, n_) if tk_[i, 4] > 1500]).astype(np.float32); v = cv2.GaussianBlur(v, (0, 0), 1.6) * (1 - lop[..., 3]) * (am > .01)
    rieng = np.dstack([lop[..., :3] + np.float32([48, 26, 20]) * (b * (1 - lop[..., 3]))[..., None], np.maximum(lop[..., 3], b * (1 - lop[..., 3]) + lop[..., 3])])  # chỉ cặp kính và bóng của nó: đặt lên chiếc mũ vẽ riêng (portrait-ve.mjs)
    return manh(thu4(ra), x0, y0), manh(thu4(np.dstack([xoa * 0] * 3 + [xoa])), x0, y0), manh(thu4(np.dstack([v * 0] * 3 + [v])), x0, y0), manh(thu4(rieng), x0, y0)


def cam_bong(T, ten, tam, r, xoay):
    """Mr.Pick cầm bóng sẵn: thay đúng quả trong tay, ngón tay vẫn ở trước; vệt sáng bay thẳng lên từ lòng bàn tay."""
    bx, by, br = 516.3, 341, 29.6; t = doc(GOC / f'site/items/o/{ten}.webp'); t = np.dstack([t[..., :3] * t[..., 3:] / 255, t[..., 3] / 255]); s = br / r * S; g = math.radians(xoay)
    N = 340; x0, y0 = int(bx - N / 2), int(by - N / 2 - 40); M = np.float32([[s * math.cos(g), -s * math.sin(g), 0], [s * math.sin(g), s * math.cos(g), 0]]); c = M[:, :2] @ np.array(tam); M[:, 2] = [(bx - x0) * S - c[0], (by - y0) * S - c[1]]
    k = np.clip(cv2.warpAffine(t, M, (N * S, N * S), flags=cv2.INTER_LINEAR), 0, 255); k[..., 3] = np.clip(k[..., 3], 0, 1)
    a = np.zeros((s_ := T.H, T.W + 200, 4), np.float32); a[:, :T.W] = T.a; o = a[y0:y0 + N, x0:x0 + N]; Y, X = np.mgrid[0:N, 0:N]; tr = np.hypot(X + x0 + .5 - bx, Y + y0 + .5 - by)
    # điểm thuộc quả bóng cũ: xanh chanh trong vòng tròn, cộng nét viền và lỗ bóng không dính ngón tay
    chanh = (o[..., 1] > o[..., 0] * .93) & (o[..., 1] > o[..., 2] * 1.25) & (tr < br + 1.5); da = (o[..., 0] > o[..., 1] * 1.12) & (o[..., 0] > 130); tay = cv2.dilate(da.astype(np.uint8), np.ones((5, 5), np.uint8)).astype(bool) & (o[..., :3].max(-1) < 130) | da
    qua = ((tr < br + 1.5) & ~tay) | chanh; qua = cv2.morphologyEx(qua.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)); ngoai = o[..., 3] < 128
    m = np.where(ngoai, 1 - o[..., 3] / 255, qua).astype(np.float32); m = np.where(qua > 0, 1, m); m = cv2.GaussianBlur(cv2.resize(m.astype(np.float32), (N * S, N * S), interpolation=cv2.INTER_LINEAR), (0, 0), 1)
    return manh(k * m[..., None], x0, y0)


def dung(chon):
    global Z; RA.mkdir(exist_ok=True); tep = GOC / 'site/portrait-deo.mjs'; cu = tep.read_text(encoding='utf-8') if tep.exists() else ''
    vi_tri = {k: json.loads(v) for k, v in re.findall(r'^ (\w+): (\{.*\}),?$', cu, re.M)}
    for k in chon or NGUOI:
        Z = TI.get(k, 1); ra_ = thu_muc(k) / 'deo'; ra_.mkdir(exist_ok=True); T = Tranh(k); L = []
        # Bộ Cánh Mai có tranh vẽ riêng cho từng người (tach-mon-mai.py): ở đây chỉ dựng cho nhân vật ẩn. Kính dựng ở đây cho mọi người (dáng mới 27/12/2026).
        mai = lambda ds, co: [t for t in ds if not t.endswith('canh-mai') or k in co]
        for t in mai(VO, VE_RIENG): L += [(n, *m) for n, m in zip((t, 'xoa-' + t), mang_vo(T, t))]
        for t in mai(BANG, VE_RIENG): L += [(t, *m) for m in deo_tay(T, t)]
        for t in KINH: L += [(n, *m) for n, m in zip((t, 'xoa-' + t, 'vai-' + t, 'rieng-' + t), kinh_tren_mu(T, t))] if k == 'lan' else [(t, *deo_kinh(T, t))]
        if k == 'mrpick': L += [(t, *cam_bong(T, t, *v)) for t, v in BONG.items()]
        # xếp mảnh vào một tấm
        L.sort(key=lambda m: -m[1].height); W = 640; x = y = cao = 0; dat = []
        for ten, im, px, py in L:
            if x + im.width > W: x, y, cao = 0, y + cao + 2, 0
            dat.append((ten, im, px, py, x, y)); x += im.width + 2; cao = max(cao, im.height)
        tam = Image.new('RGBA', (W, y + cao)); v = {}
        for ten, im, px, py, x, y in dat: tam.paste(im, (x, y)); v.setdefault(ten, []).append([x, y, im.width, im.height, px, py])
        tam.save(ra_ / f'{k}.webp', quality=90 if Z == 1 else 94, method=6, exact=False); vi_tri[k] = v; print(k, tam.size, (ra_ / f'{k}.webp').stat().st_size // 1024, 'KB')
    tep.write_text('// Sinh bằng scripts/tu-do/dung-do-deo.py. Mỗi mảnh: chỗ cắt trong full/deo/<mã>.webp (x, y, rộng, cao) rồi chỗ đặt trên tranh (x, y).\nexport const deo = {\n' + ',\n'.join(' ' + k + ': ' + json.dumps(v, separators=(',', ':')) for k, v in vi_tri.items()) + '\n};\n', encoding='utf-8')


if __name__ == '__main__': dung(sys.argv[1:])
