# Dựng lại vùng áo và quần/váy trong mặt nạ màu site/full/*-m.png cho nét. Vùng giày giữ nguyên.
# Mặt nạ: R = vùng × 85 (1 áo, 2 quần/váy, 3 giày), G = độ phủ, B = độ sáng quanh 128.
#   R = 20: vải khác màu trong tranh gốc (tay áo Lyn, mảng trắng áo Minh). Đổi màu lẻ thì giữ nguyên, mặc bộ thì tính là áo.
#   R = 42: sọc trắng trên áo và mép của nó: G = độ sáng của sọc, B = phần trắng, còn lại là màu áo (tintPixels trong site/outfit.mjs).
# Cách làm: nhận màu vải -> loang tới giữa nét viền (watershed) -> độ sáng = tranh / màu vải -> mép giáp sọc trắng chuyển mềm.
# Dùng: python3 scripts/don-mat-na-ao.py [nhân vật,…]   (cần numpy, scipy, pillow, scikit-image, opencv-python-headless)
import sys
import cv2
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from skimage.segmentation import watershed

TRANG = (250, 249, 250)
# 1, 2: màu vải áo, quần/váy; 4: vải khác màu của áo; k: màu không phải vải (viền, sọc, da), ngoài da lấy chung.
MAU = {
    'moon': {1: [(248, 209, 86)], 2: [(51, 49, 55)], 'k': [(214, 104, 70)]},
    'truu': {1: [(140, 57, 72)], 2: [(54, 53, 58)], 'k': [TRANG]},
    'lyn': {1: [(249, 250, 246)], 2: [(246, 247, 245)], 4: [(160, 218, 196)], 'k': []},
    'su': {1: [(244, 135, 70)], 2: [(61, 69, 89), (112, 112, 128)], 'k': [TRANG]},
    'ian': {1: [(247, 246, 244)], 2: [(83, 90, 110)], 'k': [(58, 66, 92)]},
    'kens': {1: [(247, 249, 251), (190, 219, 238), (120, 178, 222), (62, 138, 205)], 2: [(55, 62, 83)], 'k': []},
    'minh': {1: [(120, 140, 91)], 2: [(48, 48, 48)], 4: [(238, 238, 236)], 'k': []},
    'lan': {1: [(247, 123, 120), (252, 158, 144), (145, 82, 180), (92, 52, 128)], 2: [(246, 245, 244)], 'k': [TRANG]},
}
DA = {'moon': (250, 208, 172), 'truu': (240, 186, 143), 'lyn': (253, 224, 202), 'su': (252, 208, 170), 'ian': (253, 218, 196),
      'kens': (249, 205, 168), 'minh': (206, 158, 112), 'lan': (246, 206, 164)}


def lon(x, n):
    l, c = nd.label(x)
    return np.isin(l, 1 + np.nonzero(nd.sum(x, l, range(1, c + 1)) >= n)[0]) if c else x


def lech(a, c):  # khác màu c bao nhiêu, bỏ qua sáng tối của nếp vải
    c = np.array(c, float); s = np.clip((a @ c) / (c @ c), .5, 1.12)
    return np.sqrt(((a - s[..., None] * c) ** 2).sum(-1))


def sac(a, c):  # như lech nhưng tính cả chỗ rất tối
    c = np.array(c, float); s = np.clip((a @ c) / (c @ c), .12, 1.12)
    return np.sqrt(((a - s[..., None] * c) ** 2).sum(-1))


def gan(x):  # chỉ số điểm gần nhất thuộc x
    return tuple(nd.distance_transform_edt(~x, return_distances=False, return_indices=True))


def lam(k):
    im = np.array(Image.open(f'site/full/{k}.webp').convert('RGBA'))
    if k == 'ian':                                                               # khe trắng rộng 2 điểm giữa lọn tóc: vẽ liền thành tóc
        o = np.zeros(im.shape[:2], bool); o[228:272, 408:426] = True; l, _ = nd.label(im[..., :3].mean(2) > 92); q = np.unique(l[o & (l > 0)]); q = [i for i in q if (l == i).sum() < 400]
        o &= nd.binary_dilation(np.isin(l, q), iterations=2) & ~nd.binary_dilation((l > 0) & ~np.isin(l, q), iterations=3); im[..., :3] = cv2.inpaint(im[..., :3].copy(), o.astype('uint8'), 3, cv2.INPAINT_TELEA)
    a = im[..., :3].astype(float); co = im[..., 3] > 0; dac = im[..., 3] > 120
    p = f'site/full/{k}-m.png'; m = np.array(Image.open(p).convert('RGB')); mau = MAU[k]
    mem = cv2.bilateralFilter(im[..., :3].copy(), 5, 14, 2).astype(float)        # bớt hạt nén ảnh, giữ nét
    toi_ = nd.gaussian_filter(im[..., :3].astype(float).mean(2), 3) < 70; ky = cv2.bilateralFilter(im[..., :3].copy(), 9, 16, 4).astype(float)
    mem = np.where(toi_[..., None], ky, mem)                                     # vải tối nhiều hạt nén hơn
    lum = mem.mean(2); Z = np.where(m[..., 1] > 127, np.round(m[..., 0] / 85), 0).astype(int); giay = np.round(m[..., 0] / 85) == 3
    vung = [z for z in (1, 2, 4) if z in mau]
    d = {z: np.min([lech(mem, c) for c in mau[z]], 0) for z in vung}; dk = np.min([lech(mem, c) for c in mau['k'] + [DA[k]]], 0)
    toi = {z: lum < .5 * min(np.mean(c) for c in mau[z]) + 3 for z in vung}
    cu = {z: lon(Z == z, 60) for z in (1, 2)}; cu[4] = np.zeros_like(giay)
    if 4 in mau:
        y = np.nonzero(cu[1].sum(1) > 20)[0]; hop = nd.binary_dilation(cu[1], iterations=75 if k == 'lyn' else 45); hop[y.max() + (0 if k == 'minh' else -40):] = False; hop[:max(0, y.min() - 40)] = False
        s = hop & dac & ~toi[4] & (d[4] < 22) & (d[4] < dk) & (d[4] < d[1]) & ~cu[2] & (mem.min(2) < 249); cu[4] = lon(s, 60)
        cu[1] &= ~cu[4]
    # hạt giống: vải chắc chắn, và chỗ chắc chắn không phải vải
    hat = np.zeros(giay.shape, int); ca = cu[1] | cu[2] | cu[4]
    for i, z in enumerate(vung, 1):
        hat[cu[z] & ~toi[z] & (d[z] < 26) & (d[z] < dk)] = i
        if np.ptp(mau[z][0]) > 60:                                                # dải vải hẹp bị mặt nạ cũ bỏ sót
            hat[lon(nd.binary_dilation(cu[z], iterations=20) & dac & ~toi[z] & (d[z] < 16) & (d[z] < dk - 8) & ~giay, 25)] = i
    n = len(vung) + 1; xa = ~nd.binary_dilation(ca, iterations=16)
    la = dac & ~ca & (lum > 90) & (dk < 20) & (np.min([d[z] for z in vung], 0) > dk + 6)
    if k in ('truu', 'su', 'lan'): la |= dac & (lum > 150) & (np.ptp(mem, axis=2) < 30) & (mem.min(2) > 165) & ~nd.binary_dilation(cu[2], iterations=14 if k == 'lan' else 1)
    if k in ('ian', 'su'): la &= ~nd.binary_dilation(cu[2], iterations=12)
    hat[la] = n; hat[xa | giay | ~co] = n
    if k == 'ian':                                                               # hai lọn tóc trước ngực
        o = np.zeros_like(co); o[215:345, 340:425] = True; t = o & (lum < 100) & (mem[..., 2] - mem[..., 0] < 14)
        t = nd.binary_propagation(nd.binary_opening(t, iterations=4), mask=nd.binary_opening(t, np.ones((2, 2)))); hat[t] = n
    if k == 'ian': hat[lon(nd.binary_opening((lum < 95) & (np.ptp(mem, axis=2) < 40), iterations=2), 60) & ~nd.binary_dilation(cu[2], iterations=3) & (np.arange(len(co))[:, None] < 528)] = n
    if k == 'kens':
        xe = np.zeros_like(co); xe[550:618, 425:460] = True; hat[xe & (mem[..., 2] - mem[..., 0] > 60) & dac] = 1   # mẩu áo cạnh xẻ gấu
    # nét viền là sống núi: hai bên gặp nhau ở giữa nét
    L = watershed(nd.gaussian_filter(255 - lum, .6), hat, mask=co)
    # làm trơn ranh giới chạy trong nét viền
    phieu = np.stack([nd.gaussian_filter((L == i).astype(float), 1.2) for i in range(1, n + 1)]); L = np.where((lum < 105) & co, phieu.argmax(0) + 1, L)
    v = {z: L == i for i, z in enumerate(vung, 1)}
    for z in vung:
        x = v[z] & nd.binary_dilation(cu[z], iterations=16)
        x &= nd.binary_dilation(nd.binary_opening(x, iterations=2), iterations=2)  # bỏ gai nhọn
        x |= v[z] & (d[z] < 22) & ~toi[z] & (dk > d[z])
        v[z] = lon(x, 12)
    # Áo trắng giáp tóc, viền sẫm: điểm pha nghiêng về áo thì thuộc áo, nghiêng về bên kia thì lấy hẳn màu bên kia.
    if k == 'ian':
        kia = nd.binary_erosion(L == n) & dac & (lum < 95); g = gan(kia); lk = lum[g]
        la_ = (L == n) & dac & (np.ptp(mem, axis=2) < 40) & (dk > 12) & ~giay & nd.binary_dilation(v[1], iterations=4) & ~v[2] & (lk < 110) & (lum > lk + 14)
        la_ &= nd.distance_transform_edt(~kia) < 6
        khe = np.zeros_like(co); khe[215:345, 340:430] = True; khe &= dac & (lum > 105) & (np.ptp(mem, axis=2) < 40) & (mem[..., 0] - mem[..., 2] < 12) & ~v[1]
        khe &= (mem.min(2) > 185) | nd.binary_dilation(nd.binary_dilation(v[1]) | (mem.min(2) > 185), iterations=2); v[1] |= khe   # áo lộ giữa các lọn tóc
        w = (lum - lk) / (246 - lk); v[1] |= la_ & (w >= .3) & nd.binary_dilation(v[1], iterations=2); doi = la_ & ~v[1]
        im = im.copy(); im[doi, :3] = im[g][doi, :3]; Image.fromarray(im).save(f'site/full/{k}.webp', quality=95, method=6, exact=False)
    if k == 'lan': v[1] &= ~((mem[..., 1] - mem[..., 2] > 14) & (lum > 60))       # da sát áo
    # vải còn sót ngoài sọc, nhận theo sắc (đỏ rượu, san hô, tím, cam)
    R, G, B = mem[..., 0], mem[..., 1], mem[..., 2]; day = np.zeros_like(co); y1 = np.nonzero(v[1].sum(1) > 20)[0]; day[y1.min():y1.max() + 2] = True
    sot = {'truu': (R - G > 24) & (B - G > -4), 'lan': (np.maximum(R, B) - G > 28) & (B - G > -6) | (R - G > 60) & (B - G > -20), 'su': (R - G > 72) | nd.binary_fill_holes(v[1]) & (np.ptp(mem, axis=2) > 45)}.get(k)
    if sot is not None: v[1] |= sot & dac & day & ~giay & ~v[2] & nd.binary_dilation(v[1], iterations=3 if k == 'su' else 22)
    # Sọc trắng trên áo: phần trắng của mỗi điểm tính theo độ sáng giữa vải và lõi sọc cạnh đó.
    bao = np.ptp(mem, axis=2); soc = None
    if k in ('truu', 'su', 'lan', 'minh'):
        loi = nd.binary_erosion(v[1], iterations=2) & ~toi[1] & (d[1] < 20); F = mem[gan(loi)]; lF = F.mean(2); bF = np.ptp(F, axis=2)
        P = dac & (lum > lF + (26 if k == 'lan' else 38)) & (bao < (.72 if k == 'lan' else .62) * bF) & (mem[..., 1] - mem[..., 2] < (45 if k == 'su' else 16)) & nd.binary_dilation(v[1], iterations=8) & ~giay & ~v[2]
        P = lon(P, 12)
        if k == 'su': P &= nd.binary_fill_holes(v[1])
        lW = nd.maximum_filter(np.where(P, lum, 0), 5); lW = np.maximum(lW, lF + 40)
        w = np.clip((lum - lF) / (lW - lF), 0, 1)
        soc = nd.binary_dilation(P, iterations=2) & nd.binary_dilation(v[1], iterations=3) & dac & (lum > .8 * lF) & (P | v[1] | (w > .1) & (mem[..., 1] - mem[..., 2] < 20)) & ~v[2] & ~giay
        if k == 'minh':                                                           # cả dải giáp hai màu vải, để mặc bộ không còn vệt nối
            soc |= nd.binary_dilation(v[1], iterations=3) & nd.binary_dilation(v[4], iterations=3) & (v[1] | v[4]) & (lum > .5 * lF); w = np.where(v[4] & (w > .8), 1, w)
        else: soc &= ~(v[1] & (w < .06))
        v[1] &= ~soc | (w < .5)
        if 4 in v: v[4] &= ~soc | (w >= .5)
    if k == 'lan': v[1] = lon(v[1], 90)                                           # mảnh vải lẻ giữa viền trắng và da
    # độ sáng theo màu vải tại chỗ
    ra = np.zeros_like(m); ra[..., 2] = 128; ra[giay] = m[giay]
    for z in vung:
        x = v[z]; ds = np.stack([lech(mem, c) for c in mau[z]]); Lc = np.array([np.mean(c) for c in mau[z]])
        if k == 'lan' and z == 1: Lc = Lc[[0, 0, 2, 2]]                            # hai sắc của cùng một thứ vải
        if k == 'su' and z == 2: Lc = Lc[[0, 0]]                                    # nẹp sườn sáng hơn
        nen = Lc[ds.argmin(0)]
        if k == 'kens' and z == 1:                                               # áo loang trắng sang xanh: màu nền theo độ đậm
            dam = (mem[..., 2] - mem[..., 0]) / np.maximum(mem[..., 2], 1); t = [(c[2] - c[0]) / c[2] for c in mau[z]]; nen = np.interp(dam, t, Lc)
        ro = x & ~toi[z] & (d[z] < 30); g = gan(ro); nen = np.where(ro, nen, nen[g])
        phang = np.median((lum / nen)[ro]); ti = (lum - 12) / (nen * phang - 12)
        ti = np.where(ti > 1, 1 + (ti - 1) * (.9 if k == 'su' and z == 2 else .45), ti)
        if np.mean(mau[z][0]) < 75: ti = np.where(ti > .8, .8 + (ti - .8) * .8 + .04, ti)            # vải tối: bớt loang lổ
        if k == 'ian' and z == 2: ti = np.interp(lum, [10, 34, 60, 93, 150], [.08, .62, .82, 1, 1.18])  # váy kẻ: giữ ô kẻ nhẹ
        if np.mean(mau[z][0]) < 95:                                               # vải tối: mép không được sáng hơn thân
            ti = np.where(x & nd.binary_dilation(~x, iterations=2), np.minimum(ti, .9), ti); ti = np.where(x & nd.binary_dilation(~dac, iterations=2), np.minimum(ti, .45), ti)
        ra[x] = np.c_[np.full(x.sum(), {1: 85, 2: 170, 4: 20}[z]), np.full(x.sum(), 255), np.clip(128 + 123 * (ti[x] - 1), 0, 150)].astype('uint8')
    if k == 'minh':                                                              # nách phải: nếp vẽ rối giữa hai màu vải, làm mịn độ sáng
        o = np.zeros_like(co); o[285:372, 420:462] = True; o &= (v[1] | v[4]) & ~lon(lum <= 48, 30); ra[o, 2] = cv2.medianBlur(ra[..., 2].copy(), 7)[o]
    if soc is not None: ra[soc] = np.c_[np.full(soc.sum(), 42), np.clip(lW[soc], 1, 255), 255 * w[soc]].astype('uint8')
    Image.fromarray(ra).save(p, optimize=True)
    print(k, *[f'vùng {z}: {int(v[z].sum())}' for z in vung], flush=True)


for k in sys.argv[1].split(',') if len(sys.argv) > 1 else MAU: lam(k)
