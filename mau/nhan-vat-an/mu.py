"""Món mũ trên tranh của Serene, Ren, Marcus, Luiza (site/portrait-mu.mjs): vải trắng trơn để game nhuộm màu theo món.
Serene, Luiza: băng đô sẵn có. Marcus: băng trán. Ren: mũ lưỡi trai, đuôi tóc thò ra sau. Hai món sau lấy ở tranh/<mã>-tron.webp.
Dùng: python3 mau/nhan-vat-an/mu.py (chạy tại gốc kho). Ra: site/an/full/mu/<mã>.webp, <mã>-m.png (đỏ vải, lục viền, lam chỗ xoá); in các dòng DAT cho portrait-mu.mjs."""
import json
import cv2, numpy as np
from PIL import Image
from scipy.spatial import cKDTree
import bon
from bon import TI, RA, e, mo, lon
# ảnh trơn -> tranh gốc quanh mặt (ECC, lưới 1800)
ECC = {'marcus': np.float32([[1.004, 0, -1.802], [0, 1, -.31]]), 'ren': np.float32([[1.003, 0, -1.384], [0, 1.003, -5.764]])}
# mép trên, mép dưới của băng (lưới 1200), đi liền qua chỗ tóc che: viền nằm song song hai mép
MEP = {
 'serene': ([(272, 76), (290, 59), (312, 50), (337, 46.5), (358, 48.5), (383, 55), (398, 67), (412, 84)], [(275, 95), (292, 84), (305, 77.5), (337, 72.5), (355, 74.5), (370, 78), (392, 89), (412, 104)]),
 'luiza': ([(271, 132), (272.5, 104), (277, 87), (286, 71), (300, 56.5), (312, 50), (325, 47.4), (337, 47), (350, 49), (362, 54), (373, 62), (381, 72), (389, 84), (395, 97), (399.5, 108), (400, 132)],
           [(275, 132), (277, 110), (282, 95), (291, 82), (303, 73), (318, 68.5), (332, 67.5), (347, 69.5), (362, 76), (374, 87), (384, 101), (391, 116), (395.5, 132)]),
 'marcus': ([(275, 78), (281, 68.5), (298, 60), (314, 56.5), (325, 55.2), (340, 55.2), (355, 59), (368, 65), (383, 76)], [(275, 98), (281, 92.5), (290, 86.7), (305, 82.5), (320, 80.3), (335, 80.3), (350, 83), (363.3, 88.3), (373.3, 95), (383, 102.5)]),
}
LUOI = [(241.3, 100.4), (253.3, 91), (262, 85.5), (278.9, 79), (296, 76.8), (309.6, 78), (321.6, 81.6), (331.8, 86.2), (342, 93), (348.9, 96.5), (355.7, 97.8), (366, 95.6), (376.2, 89.1)]  # mép trước lưỡi trai của Ren
VUNG_MU = [(236, 107), (235, 96), (254, 82), (257, 52), (267, 32), (299, 14), (318, 13), (321, 7), (337, 7), (341, 13), (373, 27), (392, 56), (396, 100), (378, 92), (356, 101), (340, 97), (318, 84), (290, 80), (262, 90), (258, 99), (250, 106)]  # quanh mũ của Ren


def cong(ds):  # đường gãy -> đường cong mịn, dày điểm (lưới 1800)
    p = np.float32(ds) * TI; t = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]; u = np.linspace(0, t[-1], int(t[-1] * 2)); q = np.stack([np.interp(u, t, p[:, i]) for i in (0, 1)]); return cv2.GaussianBlur(q.astype(np.float32), (85, 1), 14, borderType=cv2.BORDER_REPLICATE).T
def cach(ds, H, W):  # khoảng cách tới đường cong, tính cho phần đầu
    q = cong(ds); q = np.concatenate([q, (q[1:] + q[:-1]) / 2]); h = 210; Y, X = np.mgrid[0:h, 0:W]; m = np.full((H, W), 1e3, np.float32); m[:h] = cKDTree(q).query(np.c_[X.ravel(), Y.ravel()], workers=-1)[0].reshape(h, W); return m
dai = lambda t, a, b: np.clip(t - a + .5, 0, 1) * np.clip(b - t + .5, 0, 1)  # dải từ a tới b, mép mịn một điểm ảnh
def day_net(v, T, o):  # thêm nét may nằm trong vải và phần chuyển màu ở mép nét viền, để nhuộm không sót viền xám
    v = lon(v, 60); xam = T.max(-1) - T.min(-1) < 44; k = cv2.morphologyEx(v.astype(np.uint8), cv2.MORPH_CLOSE, e(7)) > 0; return (v | k & xam | (cv2.dilate(v.astype(np.uint8), e(5)) > 0) & xam & (T.min(-1) > 40)) & o
def dung(k):
    al, c = bon.duc(k); H, W = al.shape; Y, X = np.mgrid[0:H, 0:W] / np.float32(TI)
    if k in ECC: T = cv2.warpAffine(bon.hai(k)[1], ECC[k], (W, H), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP, borderValue=(255, 255, 255)).astype(np.float32)
    if k in MEP: t_, d_ = (cach(m, H, W) for m in MEP[k]); giua = (Y > 40) & (Y < 134) & (X > 268) & (X < 416)
    if k in ('serene', 'luiza'):
        r, g, b = c[..., 0], c[..., 1], c[..., 2]; v = giua & (r - g > (55 if k == 'serene' else 60)) & (b > g + (-5 if k == 'serene' else 14)); v = lon(cv2.morphologyEx(v.astype(np.uint8), cv2.MORPH_CLOSE, e(5)), 120)
        L = c @ np.float32([.3, .59, .11]); chuan = np.percentile(L[v], 70); tr = np.clip(238 * (L / chuan) ** .8, 0, 255); nhuom = (r - g > 12) & (b > g - 4)
        ria = cv2.dilate(v.astype(np.uint8), e(9)) > 0; P = np.where(v[..., None], tr[..., None], np.where((ria & nhuom)[..., None], L[..., None] * .8, c)); A = al
        vung = cv2.dilate(v.astype(np.uint8), e(7)); thay = mo(vung, 1.) * (ria | (vung > 0)); vai = mo(v, .6)
    elif k == 'marcus':
        v = (Y > 52) & (Y < 104) & (X > 273) & (X < 385) & (T.min(-1) > 118) & (T.max(-1) - T.min(-1) < 34); ngoai = bon.nen_ngoai(T.astype(np.uint8)); v &= ~cv2.dilate(np.isin(ngoai[0], list(ngoai[2])).astype(np.uint8), e(5)).astype(bool); v = day_net(v, T, v | (Y > 52) & (Y < 104))
        # vùng thay: chỗ băng, trán ngay dưới, mai tóc và lọn tóc quanh băng (tranh gốc không có băng)
        gan = (cv2.dilate(cv2.morphologyEx(v.astype(np.uint8), cv2.MORPH_CLOSE, e(41)), e(27)) > 0); vung = gan & (Y > 46) & (Y < 108); nen = np.isin(ngoai[0], list(ngoai[2])); mn = T.min(-1); ganen = cv2.dilate(nen.astype(np.uint8), e(5)) > 0
        A = np.where(nen | ganen, np.clip((246 - mn) / 190, 0, 1), 1).astype(np.float32); A[A < .04] = 0; a = np.maximum(A, .05)[..., None]; P = np.where((A < 1)[..., None], np.minimum(np.clip((T - 255 * (1 - a)) / a, 0, 255), cv2.erode(T, e(5)) + 12), T)
        L = P @ np.float32([.3, .59, .11]); P = np.where(cv2.dilate(v.astype(np.uint8), e(3))[..., None] > 0, np.clip(L * 238 / np.percentile(L[v], 60), 0, 255)[..., None], P); thay = mo(vung, 2.2); vai = mo(v, .6)
    else:
        vm = cv2.fillPoly(np.zeros((H, W), np.uint8), [np.int32(np.float32(VUNG_MU) * TI)], 1) > 0; v = vm & (T.min(-1) > 120) & (T.max(-1) - T.min(-1) < 40); ng = bon.nen_ngoai(T.astype(np.uint8)); nen = np.isin(ng[0], list(ng[2]))
        n, l, s, tam = cv2.connectedComponentsWithStats((T.min(-1) >= 238).astype(np.uint8), connectivity=4)  # khe nền giữa các lọn tóc
        for i in range(1, n):
            x, y = tam[i] / TI
            if s[i, 4] > 12 and y > 98 and y < 206 and (x > 372 or x < 258): nen |= l == i
        v &= ~cv2.dilate(nen.astype(np.uint8), e(3)).astype(bool); v = day_net(v, T, vm); mn = T.min(-1); ganen = cv2.dilate(nen.astype(np.uint8), e(5)) > 0
        A = np.where(nen | ganen, np.clip((246 - mn) / 190, 0, 1), 1).astype(np.float32); A[A < .04] = 0; a = np.maximum(A, .05)[..., None]; P = np.where((A < 1)[..., None], np.minimum(np.clip((T - 255 * (1 - a)) / a, 0, 255), cv2.erode(T, e(5)) + 12), T)
        L = P @ np.float32([.3, .59, .11]); P = np.where(cv2.dilate(v.astype(np.uint8), e(3))[..., None] > 0, np.clip(L * 238 / np.percentile(L[v], 60), 0, 255)[..., None], P)
        mat = cv2.fillPoly(np.zeros((H, W), np.uint8), [np.int32(np.float32([(256, 124), (258, 150), (276, 172), (286, 190), (286, 230), (367, 230), (365, 172), (392, 150), (388, 124), (356, 122), (352, 108), (330, 112), (318, 108), (300, 112), (282, 108), (276, 122)]) * TI)], 1) > 0
        thay = mo((Y < 206) & ~mat, 1.2); thay = np.where(Y > 204, 0, thay); vai = mo(v, .6)
    if k == 'ren': d = cach(LUOI, H, W); q = cong(LUOI); tren = Y * TI < np.interp(X * TI, q[:, 0], q[:, 1]); vien = tren * dai(d, 1.2, 6.4) * (X > 241) * (X < 377)
    else: r = t_ + d_; vien = np.maximum(dai(t_, .09 * r, .2 * r), dai(d_, .09 * r, .2 * r))
    vien = np.float32(vien) * vai * (1 if k == 'ren' else np.clip((t_ + d_ - 13) / 7, 0, 1)); vai = vai - vien; O = np.dstack([P * (A * thay)[..., None], A * thay * 255]); ys, xs = np.where((thay > .01) & ((A > .01) | (al > .01))); s = np.s_[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    o = O[s]; o = np.dstack([np.where(o[..., 3:] > .5, o[..., :3] * 255 / np.maximum(o[..., 3:], .5), 0), o[..., 3:]]); (RA / 'mu').mkdir(exist_ok=True)
    Image.fromarray(np.clip(o + .5, 0, 255).astype(np.uint8)).save(RA / f'mu/{k}.webp', quality=93, method=6); Image.fromarray(np.clip(np.dstack([vai, vien, thay])[s] * 255 + .5, 0, 255).astype(np.uint8)).save(RA / f'mu/{k}-m.png', optimize=True)
    ys_, xs_ = np.where(vai > .5); return [int(xs.min()), int(ys.min()), *[int(z) for z in (xs_.min() - xs.min(), ys_.min() - ys.min(), xs_.max() - xs.min(), ys_.max() - ys.min())]], o.shape[1::-1]
if __name__ == '__main__':
    for k in bon.BON: d, co = dung(k); print(f' {k}: {json.dumps(d)},', co, (RA / f'mu/{k}.webp').stat().st_size // 1024 + (RA / f'mu/{k}-m.png').stat().st_size // 1024, 'KB')
