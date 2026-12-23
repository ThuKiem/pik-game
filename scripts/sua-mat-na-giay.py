# Sửa vùng giày trong mặt nạ màu site/full/*-m.png: màu giày dừng ở mép giày, không tràn lên tất.
# Mặt nạ: R = vùng × 85 (3 là giày), G = độ phủ, B = độ sáng quanh 128. Chạy lại không đổi kết quả.
# Dùng: python3 scripts/sua-mat-na-giay.py   (cần numpy, scipy, pillow)
import numpy as np
from PIL import Image
from scipy import ndimage as nd

# Hàng ngang cắt qua tất, ngay trên lưỡi giày cao nhất, và hai khoảng ngang của tất ở hàng đó.
TAT = {'moon': (1054, (299, 341), (483, 524)), 'truu': (1047, (277, 320), (462, 501)), 'lyn': (1050, (318, 361), (503, 542)),
       'su': (1040, (319, 354), (480, 528)), 'ian': (1054, (301, 336), (472, 505)), 'kens': (1054, (264, 308), (439, 480)),
       'minh': (1103, (252, 294), (445, 485)), 'lan': (1110, (303, 337), (485, 518))}

for k, (hang, *chan) in TAT.items():
    a = np.asarray(Image.open(f'site/full/{k}.webp').convert('RGBA')).astype(float)
    p = f'site/full/{k}-m.png'; m = np.array(Image.open(p).convert('RGB'))
    lum = a[..., :3].mean(2); giay = (np.round(m[..., 0] / 85) == 3) & (m[..., 1] > 0)
    sang = (lum > 168) & (a[..., 3] > 150) & (np.ptp(a[..., :3], axis=2) < 60); sang[:hang - 3] = False
    lab, _ = nd.label(nd.binary_erosion(sang, iterations=2)); tat = np.zeros_like(giay)
    for x0, x1 in chan:
        for q in np.unique(lab[hang:hang + 4, x0:x1]):
            if q: tat |= lab == q
    # Nới ra sát nét viền tối. Minh và Lan có nét mảnh nên nới ít hơn để không lọt sang lưỡi giày.
    tat = nd.binary_dilation(tat, iterations=3) | nd.binary_dilation(tat, iterations=4 if k in ('minh', 'lan') else 8, mask=lum > 125)
    # Viền cổ chân nằm ngoài hai bên tất: trả về màu gốc.
    vien = nd.binary_dilation(tat, iterations=8) & (lum < 165); cot = np.zeros_like(giay)
    for y in np.nonzero(tat.any(1))[0]:
        for x0, x1 in chan:
            x = np.nonzero(tat[y, x0 - 25:x1 + 25])[0] + x0 - 25
            if len(x) and x[-1] - x[0] > .85 * (x1 - x0): cot[y, x[0] - 9:x[0]] = cot[y, x[-1]:x[-1] + 10] = True
    bo = giay & (tat | (vien & cot)); m[bo] = [0, 0, 128]
    giay &= ~bo
    if k == 'ian':  # mặt nạ cũ loang lổ: lấy cả chiếc giày
        y, x = np.mgrid[:a.shape[0], :a.shape[1]]
        ban = (a[..., 3] > 60) & (y > 1068) & ~tat & ~(vien & cot)
        l2, n = nd.label(ban); co = nd.sum(ban, l2, range(1, n + 1)); ban = np.isin(l2, 1 + np.nonzero(co > 2000)[0])
        l2, n = nd.label((lum > 150) & (a[..., 3] > 200) & (y > 1040) & ~tat)
        luoi = np.isin(l2, [q for q in np.unique(l2[ban]) if q and np.nonzero(l2 == q)[0].min() > 1041])
        them = (ban | luoi) & ~giay
        c = np.polyfit(lum[giay], m[giay][:, 2].astype(float), 1)
    else:           # đầu lưỡi giày bị cắt phẳng ở hàng đầu của mặt nạ cũ
        dau = np.nonzero(giay.any(1))[0].min(); vung = (lum > 120) & (a[..., 3] > 200) & ~tat
        vung[:hang - 20] = False; vung[1060 if dau < 1060 else dau + 6:] = False
        l2, _ = nd.label(vung); them = np.zeros_like(giay)
        for q in np.unique(l2[giay & vung]):
            v = l2 == q
            if q and v.sum() < 900 and np.nonzero(v.any(1))[0].min() > hang - 19: them |= v & (m[..., 1] < 200)
        c = np.polyfit(lum[giay], m[giay][:, 2].astype(float), 1)
    # Lấp khe một, hai điểm ảnh giữa các mảng (đốm trắng dọc đường may).
    het = giay | them; them |= nd.binary_closing(het, iterations=1) & ~het & ~tat & (a[..., 3] > 200) & (m[..., 1] == 0) & (lum < 205)
    m[them] = np.c_[np.full(them.sum(), 255), np.full(them.sum(), 255), np.clip(np.polyval(c, lum[them]), 0, 255)].astype('uint8')
    Image.fromarray(m).save(p, optimize=True); print(k, 'bỏ', int(bo.sum()), 'thêm', int(them.sum()), np.round(c, 2))
