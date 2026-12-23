#!/usr/bin/env python3
"""Tất và cổ giày của Minh, Lan; khe hở quanh giày của Ian.

Minh, Lan: tất chui vào trong cổ giày, viền liền nét, không còn khe hở lộ nền.

Hai người được ghép giày sau (70e8358) nên cổ giày nghiêng đè lên tất và phần sau bỏ trống.
Chạy một lần trên tranh gốc: python3 scripts/sua-co-giay.py [thư mục nguồn] [thư mục ra]
Tọa độ đo trên tranh, điểm ảnh v chiếm khoảng [v, v+1].
"""
import sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from scipy.interpolate import PchipInterpolator

K = 8   # vẽ to 8 lần rồi thu nhỏ cho nét mịn
# trai, phai: tim nét viền tất từ cổ tất tới đáy; truoc: mép lưỡi giày và miệng giày nằm trước tất;
# giu: từ đây trở lên giữ nét cũ; mau: các hàng lấy mẫu màu tất; xoa: vụn giày cũ thừa; net: bề rộng nét
CHAN = {
    'minh': [
        dict(trai=[(245.9, 1049), (247.4, 1060), (248.8, 1077), (249.7, 1095), (248.8, 1115), (248.4, 1122), (248.4, 1147)],
             phai=[(303.8, 1049), (301.6, 1060), (299.8, 1070), (298, 1082), (296.9, 1095), (296.7, 1108), (297.3, 1118), (298.9, 1126), (299.6, 1132), (298, 1140), (294.4, 1147)],
             truoc=[(236, 1116), (248, 1115), (255.5, 1116), (263, 1119.5), (268, 1124.5), (271.6, 1130.5), (273, 1136.5), (273.4, 1140), (277, 1141.5), (281.5, 1144.6), (286.5, 1147), (291, 1147.4), (295, 1146.4), (299, 1150), (236, 1150)],
             giu=1067, mau=(1094, 1112), net=2.1, xoa=[], day=(1121, 1121)),
        dict(trai=[(433.6, 1059), (438.2, 1080), (441.4, 1096), (443.2, 1110), (443.6, 1120), (442.8, 1129), (441.8, 1137), (441, 1146)],
             phai=[(489.3, 1055), (489, 1062), (488, 1080), (486.9, 1096), (486.7, 1110), (488, 1122), (490, 1132), (491.8, 1140), (492.8, 1147)],
             truoc=[(434, 1151), (440, 1146.5), (446, 1142), (449, 1138), (453, 1134), (459, 1131.2), (467, 1130), (475, 1130.4), (482, 1133), (486.5, 1137), (489.5, 1142.5), (493, 1146), (499, 1151), (499, 1160), (434, 1160)],
             giu=1076, mau=(1100, 1118), net=2.1, xoa=[], day=(1143, 1144)),
    ],
    'lan': [
        dict(trai=[(295.8, 1075), (296.6, 1082), (298.2, 1091), (299.4, 1105), (299.2, 1118), (299, 1130), (299, 1158)],
             phai=[(342.5, 1074), (342.2, 1080), (341.3, 1090), (340.6, 1105), (340.6, 1118), (341.4, 1128), (343.4, 1135), (344.9, 1141), (344.8, 1147), (343.2, 1152), (340, 1158)],
             truoc=[(286, 1126), (298, 1125), (305, 1126.3), (310.5, 1129.6), (315.2, 1134.6), (318.6, 1140.3), (320.2, 1146.5), (320.4, 1149), (323, 1151.4), (328.4, 1155), (333.6, 1157.4), (338, 1158), (341, 1157), (346, 1161), (286, 1161)],
             giu=1081, mau=(1104, 1120), net=1.9, day=(1131, 1131),
             xoa=[[(341, 1122), (354, 1122), (354, 1139), (351, 1136.4), (348, 1133.6), (344.5, 1131.8), (341, 1131)]]),
        dict(trai=[(475.3, 1081), (477.2, 1092), (480.2, 1103), (483, 1115), (484.4, 1127), (483.8, 1137), (482.6, 1146), (482, 1151)],
             phai=[(520.6, 1078), (520.6, 1090), (520.3, 1102), (521.2, 1118), (523.6, 1130), (526, 1139), (528, 1146), (529, 1150)],
             truoc=[(478, 1152), (484.4, 1148), (487, 1144.4), (491, 1140.6), (497, 1137.4), (505, 1136.2), (513, 1136.7), (518, 1138.1), (522.6, 1140.8), (526.2, 1145), (529.4, 1149), (536, 1158), (478, 1158)],
             giu=1090, mau=(1112, 1130), net=1.9, day=(1143, 1146),
             xoa=[[(534.6, 1153), (546, 1153), (546, 1168), (543.8, 1167), (541.8, 1164.6), (538.4, 1161.2), (534.6, 1158.4)]],
             noi=[(534.6, 1160.3), (538.2, 1162.4), (541, 1165), (543.2, 1168.2)]),
    ],
}


def sua(nguon, ra, k):
    im = np.asarray(Image.open(f'{nguon}/{k}.webp').convert('RGBA')).astype(float)
    mn = np.asarray(Image.open(f'{nguon}/{k}-m.png').convert('RGB')).copy(); H, W = im.shape[:2]
    for c in CHAN[k]:
        x0, y0 = int(min(p[0] for p in c['trai'])) - 12, c['trai'][0][1] - 4
        x1, y1 = int(max(p[0] for p in c['phai'])) + 24, int(max(p[1] for p in c['truoc'] + c['phai'])) + 10
        h, w = y1 - y0, x1 - x0; o = im[y0:y1, x0:x1].copy(); a = o[..., 3:] / 255; ys, xs = np.mgrid[y0:y1, x0:x1] + .5

        def phu(ve):                                           # độ phủ 0–1 của một hình vẽ
            b = Image.new('L', (w * K, h * K)); ve(ImageDraw.Draw(b)); return np.asarray(b, float).reshape(h, K, w, K).mean((1, 3)) / 255
        d = lambda ps: [((x - x0) * K, (y - y0) * K) for x, y in ps]

        def cong(ps):
            f = PchipInterpolator([p[1] for p in ps], [p[0] for p in ps]); y = np.arange(ps[0][1], ps[-1][1] + .05, .1); return f, list(zip(f(y), y))

        def lien(ps):                                          # làm mềm góc của mép lưỡi giày
            t = np.r_[0, np.cumsum(np.hypot(*np.diff(np.array(ps), axis=0).T))]; f = PchipInterpolator(t, np.array(ps)); return [tuple(p) for p in f(np.arange(0, t[-1], .2))]
        fT, T = cong(c['trai']); fP, P = cong(c['phai'])
        truoc = phu(lambda b: b.polygon(d(lien(c['truoc'][:-2]) + c['truoc'][-2:]), fill=255)); truoc[ys > c['truoc'][-1][1] - 1] = 1
        tat = phu(lambda b: b.polygon(d(T + P[::-1]), fill=255))

        def net(D):
            r = c['net'] / 2 * K; return phu(lambda b: [b.ellipse([x - r, y - r, x + r, y + r], fill=255) for x, y in d(D)])
        vien = np.maximum(net(T), net(P))
        # màu tất: trải mỗi hàng ra bề ngang 0–1, lấy trung vị dọc nên hết đốm và khe
        N = 48; u = (np.arange(N) + .5) / N; lum = o[..., :3].mean(2); tot = (o[..., 3] > 250) & (lum > 165) & (np.ptp(o[..., :3], axis=2) < 34) & (truoc < .01)
        hang = np.full((h, N, 3), np.nan)
        for i in range(h):
            y = y0 + i + .5
            if y < c['giu'] - 6 or y > c['mau'][1]: continue
            l, r = fT(min(y, T[-1][1])), fP(min(y, P[-1][1])); xi = np.floor(l + (r - l) * u - x0).astype(int); g = tot[i, xi]; hang[i][g] = o[i, xi, :3][g]
        with np.errstate(all='ignore'):
            import warnings; warnings.simplefilter('ignore')
            goc = np.nanmedian(hang[c['mau'][0] - y0:c['mau'][1] - y0], axis=0)
            m = np.stack([np.nanmedian(hang[max(0, i - 9):i + 10], axis=0) if np.isfinite(hang[max(0, i - 9):i + 10]).any() else goc for i in range(h)])
        bo = ~np.isfinite(goc[:, 0]); goc[bo] = goc[~bo][np.abs(np.where(~bo)[0][None] - np.where(bo)[0][:, None]).argmin(1)] if bo.any() else goc[bo]
        m = np.where(np.isfinite(m), m, goc[None]); m = nd.gaussian_filter(m, (4, .9, 0), mode='nearest')
        l = np.array([fT(min(y, T[-1][1])) for y in ys[:, 0]])[:, None]; r = np.array([fP(min(y, P[-1][1])) for y in ys[:, 0]])[:, None]
        U = np.clip((xs - l) / (r - l), 0, .999); nen = np.stack([nd.map_coordinates(m[..., j], [ys - y0 - .5, U * N - .5], order=1, mode='nearest') for j in range(3)], -1)
        # giữa tất giữ nếp vẽ cũ, hai bên dùng màu đã làm sạch
        giua = np.clip((.5 - np.abs(U - .5) - .2) / .1, 0, 1) * np.clip((c['mau'][1] - ys) / 5, 0, 1); giua = nd.gaussian_filter(giua * tot, .7)[..., None]
        ruot = o[..., :3] * giua + nen * (1 - giua)
        sau = nd.gaussian_filter(truoc, 2.6); ruot = ruot * (1 - .3 * np.clip(sau * 1.5, 0, 1) * (ys > c['mau'][1] - 4))[..., None]   # bóng mép giày hắt lên tất
        toi = tot * 0 + (lum < 90) * (o[..., 3] > 200) * (truoc < .01) * (vien > .5); mauv = np.median(o[..., :3][toi > 0], axis=0)
        # nền sau lưng: bỏ nét tất cũ và vụn giày ở hai bên
        ngoai = np.where(xs < (l + r) / 2, (l - xs) * (ys < c['day'][0]), (xs - r) * (ys < c['day'][1])); q = np.clip((ys - c['giu']) / 4, 0, 1)
        sach = (ngoai > 0) & (ngoai < 6) & (truoc < .5)
        xoa = np.zeros((h, w), bool)
        for z in c['xoa']: xoa |= phu(lambda b: b.polygon(d(z), fill=255)) > .5
        sach |= xoa
        A = a[..., 0] * np.where(sach, np.where(ys < c['giu'] + 4, 1 - q, 0), 1); C = o[..., :3]
        # chồng lớp: nền sau → tất → viền → giày phía trước
        def chong(C, A, lop, al): na = al + A * (1 - al); return np.where(na[..., None] > 1e-6, (lop * al[..., None] + C * (A * (1 - al))[..., None]) / np.maximum(na, 1e-6)[..., None], C), na
        C1, A1 = chong(C, A, ruot, tat); C1, A1 = chong(C1, A1, np.broadcast_to(mauv, C1.shape), vien)
        # vùng cổ tất phía trên: giữ nét cũ, chỉ lót màu tất ở dưới các khe
        C0, A0 = chong(nen, tat * (ys > c['trai'][0][1]), C, a[..., 0]); C1 = C0 * (1 - q[..., None]) + C1 * q[..., None]; A1 = A0 * (1 - q) + A1 * q
        t = truoc * a[..., 0] * ~xoa; C2, A2 = chong(C1, A1, C, t)
        if 'noi' in c: C2, A2 = chong(C2, A2, np.broadcast_to(mauv * .9, C2.shape), net(lien(c['noi'])) * .9)   # nối lại viền dây giày chỗ vừa bỏ nét thừa
        im[y0:y1, x0:x1, :3], im[y0:y1, x0:x1, 3] = C2, A2 * 255
        bo_mn = ((np.maximum(tat, vien) > .5) & (truoc < .5)) | (sach & (A2 < .5)); mn[y0:y1, x0:x1][bo_mn] = (0, 0, 128)
    Image.fromarray(np.clip(im + .5, 0, 255).astype('uint8')).save(f'{ra}/{k}.webp', quality=95, method=6, exact=False)
    Image.fromarray(mn).save(f'{ra}/{k}-m.png', optimize=True)


def va_khe(nguon, ra, k, tu):
    """Lót màu vải gần nhất vào mọi khe nằm kín bên trong nét viền bàn chân (từ hàng tu trở xuống)."""
    im = np.asarray(Image.open(f'{nguon}/{k}.webp').convert('RGBA')).astype(float); mn = np.asarray(Image.open(f'{nguon}/{k}-m.png').convert('RGB')).copy()
    p = im[tu:]; q = mn[tu:]; a = p[..., 3] / 255; kin = nd.binary_fill_holes(np.pad(a > .35, ((1, 0), (0, 0)), constant_values=False))[1:]
    trong = nd.binary_erosion(kin, iterations=2, border_value=1); khe = trong & (a < .99)
    sang = (a > .99) & (p[..., :3].mean(2) > 185) & (np.ptp(p[..., :3], axis=2) < 30); i = nd.distance_transform_edt(~sang, return_distances=False, return_indices=True)
    lot = p[i[0], i[1], :3]; lot = np.stack([nd.gaussian_filter(lot[..., j], 1.5) for j in range(3)], -1)
    p[khe, :3] = (p[..., :3] * a[..., None] + lot * (1 - a[..., None]))[khe]; p[khe, 3] = 255
    # mặt nạ giày (R 255, G độ sáng): lấp cùng các khe đó để mang giày màu không ra chấm hay vệt tối
    lum = p[..., :3].mean(2); giay = nd.binary_fill_holes(q[..., 0] > 200) & (p[..., 3] > 250); doi = giay & ((q[..., 0] <= 200) | (lum - q[..., 1] > 50)); q[doi] = np.stack([np.full(lum.shape, 255), lum, np.full(lum.shape, 128)], -1)[doi]
    print(k, 'vá', int(khe.sum()), 'điểm'); Image.fromarray(np.clip(im + .5, 0, 255).astype('uint8')).save(f'{ra}/{k}.webp', quality=95, method=6, exact=False); Image.fromarray(mn).save(f'{ra}/{k}-m.png', optimize=True)


if __name__ == '__main__':
    n = sys.argv[1] if len(sys.argv) > 1 else 'site/full'
    for k in CHAN: sua(n, sys.argv[2] if len(sys.argv) > 2 else 'site/full', k)
    va_khe(n, sys.argv[2] if len(sys.argv) > 2 else 'site/full', 'ian', 975)
