"""Hình món Bộ Basic của Serene, Ren, Marcus, Luiza (mau/bo-basic/<mã>.png): cắt thẳng bộ đồ từ tranh gốc nét cao, vá chỗ bàn tay che, thêm mặt trong cổ áo phía sau.
Dùng: python3 mau/nhan-vat-an/bo_basic_bon.py, rồi python3 scripts/tu-do/dung-hinh-o.py basic serene ren marcus luiza"""
from pathlib import Path
import cv2, numpy as np
from PIL import Image
import bon
from bon import TI, e, mo, lon
GOC = Path(__file__).resolve().parents[2]
# lưới 1200. va: mảng quần bị bàn tay che; bo: vệt cán vợt, ngón tay dính vào
VA = {'ren': [(424, 575), (431, 577), (438, 640), (446, 700), (452, 752), (436, 758), (420, 700)], 'marcus': [(434, 565), (440, 568), (446, 620), (456, 690), (467, 760), (450, 772), (430, 690)], 'luiza': [(424, 530), (433, 535), (441, 570), (449, 605), (450, 621), (443, 632), (432, 640), (424, 600)]}
BO = {'serene': [(190, 585), (207, 585), (205.5, 620), (190, 632)], 'luiza': [(434, 643), (445, 632), (451, 620), (462, 612), (462, 660), (434, 660)]}
def hinh(k):
    al, c = bon.duc(k); ao, quan, _, _, _ = bon.vai_net(k); m = (ao + quan > .5) & (al > .5); H, W = m.shape; Y, X = np.mgrid[0:H, 0:W]
    ve = lambda ds: cv2.fillPoly(np.zeros((H, W), np.uint8), [np.int32(np.float32(ds) * TI)], 1) > 0
    if k in BO: m &= ~ve(BO[k])
    co = lon(m, 3000); vai = cv2.erode(co.astype(np.uint8), e(9)) > 0
    if k in VA:  # màu vải lấy từ cùng hàng ngay bên trong
        v = ve(VA[k]); them = v & ~vai; c = c.copy(); trong = vai & ~v
        for y in np.where(them.any(1))[0]:
            xs = np.where(trong[y] & (np.arange(W) < np.where(v[y])[0].max()))[0]
            if len(xs) > 30: c[y, them[y]] = np.median(c[max(0, y - 6):y + 7, xs[-26]:xs[-4]].reshape(-1, 3), 0)
        g = mo(c, 2.2); c = np.where((cv2.dilate(them.astype(np.uint8), e(3)) > 0)[..., None], g, c); co |= v
    co = mo(cv2.morphologyEx(co.astype(np.uint8), cv2.MORPH_CLOSE, e(7)), 3.2) > .5; co = lon(co, 3000)
    # cổ áo phía sau: vòng cung nối hai đỉnh cổ
    tren = np.where(co.any(0), co.argmax(0), H); cot = np.arange(W); day = int(np.median(np.where(co[:int(330 * TI)].any(0))[0]))
    L = cot[(cot > day - 110) & (cot < day)]; R = cot[(cot >= day) & (cot < day + 110)]; xl, xr = L[tren[L].argmin()] + 3, R[tren[R].argmin()] - 3; yl, yr = tren[xl], tren[xr]
    u = (X - (xl + xr) / 2) / ((xr - xl) / 2); cung = yl + (yr - yl) * (u + 1) / 2 + {'serene': 7, 'luiza': 16}.get(k, 11) * np.clip(1 - u * u, 0, 1); ho = ((X > xl - 60) & (X < xr + 60) & (Y >= cung) & (Y < 340 * TI) & ~co).astype(np.uint8); g_ = (xl + xr) // 2; sau = cv2.connectedComponents(ho, connectivity=4)[1]; sau = sau == sau[tren[g_] - 4, g_]
    toi = np.median(c[vai & (Y < 420 * TI)], 0) * .42; c = np.where(sau[..., None], toi + (np.float32([10, 8, 12]) if k == 'marcus' else 0), c); ca = co | sau; ca = mo(ca, 1.6) > .5
    # nét viền đều quanh món và giữa cổ trước với mặt trong
    trong = cv2.distanceTransform(ca.astype(np.uint8), cv2.DIST_L2, 5); muc = np.float32([30, 22, 34]); vien = np.clip(5.2 - trong, 0, 1); giap = np.clip(1.9 - np.minimum(cv2.distanceTransform((~sau).astype(np.uint8), cv2.DIST_L2, 5), 9), 0, 1) * co
    t = np.maximum(vien, giap)[..., None]; c = c * (1 - t) + muc * t; a = np.clip((mo(ca, 1.) - .3) / .4, 0, 1); c = np.where((trong < 2)[..., None], muc, c); o = np.dstack([c, a * 255]).clip(0, 255).astype(np.uint8); ys, xs = np.where(a > .02)
    o = Image.fromarray(o[ys.min():ys.max() + 1, xs.min():xs.max() + 1]); o.thumbnail((640, 700), Image.LANCZOS); o.save(GOC / f'mau/bo-basic/{k}.png'); return o
if __name__ == '__main__':
    for k in bon.BON: print(k, hinh(k).size)
