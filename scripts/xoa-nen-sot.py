# Dọn tranh toàn thân site/full/*.webp: xóa nền trắng còn sót (kẽ tóc, kẽ tay, bụi quanh viền), lấp khe hở giữa da và nét viền.
# Chạy trên tranh mới tách nền, trước don-mat-na-ao.py. Cần numpy, scipy, pillow.
# Dùng: python3 scripts/xoa-nen-sot.py [nhân vật,…]
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

# Ô (x0, y0, x1, y1) chứa mảng nền sót của từng người, chọn tay.
O = {'moon': [(400, 200, 425, 262), (226, 568, 250, 610)], 'su': [(508, 728, 540, 770)],
     'ian': [(228, 190, 275, 275), (455, 195, 505, 300), (216, 534, 250, 620)],
     'minh': [(220, 440, 252, 560)], 'lan': [(208, 540, 250, 625), (240, 425, 284, 552), (503, 666, 530, 706), (440, 335, 475, 400), (224, 634, 243, 672)],
     'truu': [(452, 385, 495, 418)], 'lyn': [(250, 612, 262, 645)], 'kens': []}


def lon_nho(x, n):  # chỉ giữ mảng tối đa n điểm
    l, c = nd.label(x, np.ones((3, 3)))
    return np.isin(l, 1 + np.nonzero(nd.sum(x, l, range(1, c + 1)) <= n)[0]) if c else x


def gan(x):
    return nd.distance_transform_edt(~x, return_indices=True)


for k in sys.argv[1].split(',') if len(sys.argv) > 1 else O:
    cac = O[k]
    p = f'site/full/{k}.webp'; a = np.array(Image.open(p).convert('RGBA')); vai = np.asarray(Image.open(f'site/full/{k}-m.png').convert('RGB'))[..., 1] > 0
    if k == 'lan':                                                               # mép váy và tất trắng từng bị tẩy nhầm cùng nền: bù tới sát nét viền
        q = a[..., :3].astype(float); dac = a[..., 3] > 150; tr = np.ptp(q, axis=2); o = np.zeros_like(vai); o[565:690, 440:492] = True; o[658:735, 212:492] = True; o[1072:1140, 322:346] = True
        vay = dac & (tr < 45) & o; r_ = np.hypot(*np.mgrid[-7:8, -7:8]) <= 7
        ho0 = nd.binary_closing(vay, r_) & ~dac & o; ho0 = nd.binary_opening(ho0 | vay, np.ones((2, 2))) & ho0
        quanh = nd.binary_dilation(ho0, iterations=3) & vay & (q.min(2) > 175); loi0 = vay & (q.min(2) > 170) & ~nd.binary_dilation(ho0, iterations=6) & nd.binary_erosion(vay, iterations=2)
        g0 = nd.distance_transform_edt(~loi0, return_distances=False, return_indices=True); t = ho0 | quanh; a[t, :3] = a[..., :3][tuple(g0)][t]; a[t, 3] = 255; vai = vai | t
    c = a[..., :3].astype(float); al = a[..., 3] / 255.; lum = c.mean(2); mn = c.min(2); sat = np.ptp(c, axis=2)
    # 1. nền trắng sót: mảng trắng chạm nền trong suốt, mảng trong ô chọn tay, và bụi trắng bám ngoài nét viền (trên tất)
    trang = (mn >= 222) & (sat < 16) & (al > 0) & ~vai; bo = np.zeros_like(trang); cao = np.zeros_like(trang); cao[:int(a.shape[0] * .8)] = True
    ngoai = nd.binary_dilation(al < .25, iterations=2); o = np.zeros_like(trang)
    for x0, y0, x1, y1 in cac: o[y0:y1, x0:x1] = True
    da = (al > .78) & (lum > 140) & (sat > 45) & (sat < 115) & (c[..., 0] > c[..., 1]) & (c[..., 1] > c[..., 2])
    chua = nd.binary_dilation(nd.binary_opening(da, iterations=2), iterations=7 if k in ('ian', 'lan', 'minh') else 4) & ~o   # da và vải kề nền: không phải nền sót
    if k in ('lan', 'truu', 'minh'): y = np.nonzero(vai.sum(1) > 20)[0][0]; v9 = nd.binary_dilation(vai, iterations=9) & ~o; v9[y + 70:] = False; chua |= v9
    if k == 'ian': chua[560:625, 465:525] = True                                                # đồng hồ
    if k == 'minh': chua[420:602, 408:462] = True                                               # mảng trắng bên sườn áo
    if k == 'lan': chua[560:665, 440:503] = True                                                # mép váy trắng
    trang &= ~chua | o; sat_vai = nd.binary_dilation(vai, iterations=2); ho = k in ('ian', 'lan', 'minh')   # ba người có khe hở dọc tay
    l, n = nd.label(trang & cao)
    for q, sl in enumerate(nd.find_objects(l), 1):
        v = l[sl] == q
        # nền thật trắng gần tuyệt đối (trung bình từ 246,5), vải và sọc trắng đều có bóng nên thấp hơn
        nen = mn[sl][v].mean(); o_, vai_, ng_ = o[sl][v].mean(), sat_vai[sl][v].mean(), (ngoai[sl] & v).sum() / v.sum()
        if v.sum() < 1000 and vai_ < .6 and (o_ > .6 and (nen > 246.5 or v.sum() < 25) or ng_ > .15 and nen > 246.5): bo[sl] |= v
    for _ in range(3):
        bo |= nd.binary_dilation((al < .25) | bo) & cao & ~vai & ~chua & (al > 0) & (mn > 165) & (sat < 46)
    bo |= lon_nho(nd.binary_dilation((al < .25) | bo) & cao & ~vai & (al > 0) & (mn > (200 if ho else 150)) & (sat < (20 if ho else 60)) & ~(chua & ho) & ~nd.binary_dilation(nd.binary_opening(da, iterations=2), iterations=2), 14)
    # mảnh sáng nhỏ nằm ngoài nét viền: tách khỏi thân và chạm nền trong suốt
    sg = (lum > 130) & (al > 0) & cao & ~vai & ~bo; l, n = nd.label(sg); cham = nd.binary_dilation((al == 0) | bo)
    if n:
        co_ = nd.sum(sg, l, range(1, n + 1)); ch = nd.sum(cham & sg, l, range(1, n + 1)); bo |= np.isin(l, 1 + np.nonzero((co_ <= 60) & (ch >= .25 * co_))[0])
    giu = np.zeros_like(bo)
    if k == 'lan': giu[555:735, 243:503] = nd.binary_dilation(vai, iterations=3)[555:735, 243:503]    # váy trắng
    vot = np.zeros_like(bo); vot[int(a.shape[0] * .53):, :190] = True; giu |= vot                   # mặt và vành vợt
    bo &= ~giu; l, n = nd.label((lum > 100) & (al > 0) & cao & ~bo & ~giu); cham = nd.binary_dilation((al < .1) | bo)      # chấm sáng bám ngoài nét viền, kể cả trên vải
    if n: co_ = nd.sum(l > 0, l, range(1, n + 1)); ch = nd.sum(cham, l, range(1, n + 1)); bo |= np.isin(l, 1 + np.nonzero((co_ <= 14) & (ch >= 1))[0])
    al[bo] = 0
    vien = nd.binary_dilation(bo) & ~bo & (mn > 120) & (sat < 60) & ~vai & ~chua & cao; al[vien] *= .4
    # 2. khe giữa mảng sáng (da, tất, vải) và nét viền: lấp bằng màu của mảng sáng cạnh đó, nét viền giữ nguyên
    duc = al > .78; net = (lum < 125) & (al > .2); sang = duc & (lum > 125)
    trong = nd.binary_closing(np.pad(al > .16, 6), np.ones((3, 3)), iterations=3)[6:-6, 6:-6]
    khe = nd.binary_dilation(sang, iterations=5, mask=~duc & ~net & trong & ~nd.binary_dilation(bo, iterations=2)) & ~duc & nd.binary_dilation(net, iterations=5)
    khe |= net & ~duc & nd.binary_dilation(khe) & ~nd.binary_dilation((al < .16) & ~khe)
    tat = nd.binary_opening((mn > 175) & (sat < 45) & duc & ~vai, iterations=6)     # mảng trắng dày (tất) cũng là màu nguồn, vệt trắng mảnh thì không
    loi = nd.binary_erosion(sang, iterations=3) & ~((mn > 205) & (sat < 60) & ~vai & ~tat); g = gan(loi)[1]; mau = c[tuple(g)]
    c[khe] = c[khe] * al[khe][:, None] + mau[khe] * (1 - al[khe][:, None]); al[khe] = 1
    kem = duc & ~vai & (mn > 165) & (sat < 90) & nd.binary_dilation(khe, iterations=4) & (mau[..., 0] - mau[..., 2] > 40) & (lum > mau.mean(2) + 3)
    c[kem] = mau[kem]
    # điểm nửa trong suốt nằm bên trong nét viền: cho đặc lại, không để nền lọt qua thành hàng chấm
    ho_ = nd.binary_propagation(al < .1, mask=al < .8); sau = (al < 1) & (al > 0) & (nd.distance_transform_edt(~ho_) > 1.6) & cao
    c[sau] = c[sau] * al[sau][:, None] + mau[sau] * (1 - al[sau][:, None]); al[sau] = 1
    if k == 'ian':                                                               # vệt trắng dọc cẳng tay phải: lấp bằng da tới sát nét viền
        for y in range(486, 556):
            v = np.nonzero((al[y, 494:512] > .85) & (lum[y, 494:512] < 110))[0]
            if len(v):
                x = np.arange(494, 494 + v[0]); u = x[c[y, x].mean(1) > 230]; c[y, u] = np.median(c[y - 2:y + 3, 488:493].reshape(-1, 3), 0)
                h = x[al[y, x] < .97]; c[y, h] = c[y, h] * al[y, h][:, None] + np.median(c[y, 488:493], 0) * (1 - al[y, h][:, None]); al[y, x] = 1
    ra = np.dstack([np.clip(c, 0, 255), al * 255]).round().astype('uint8')
    Image.fromarray(ra).save(p, quality=95, method=6, exact=False); print(k, 'vá', int(khe.sum()), 'xóa', int(bo.sum()))
