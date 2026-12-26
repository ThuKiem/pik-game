"""Ảnh cầm cúp ở World Tour của chín người và Serene, Ren, Marcus, Luiza: python3 mau/nhan-vat-an/thang.py [mã ...] (chạy tại gốc kho).
Tách nền trắng của tranh/<mã>-cup.webp (Gemini; Camille: Trung chọn ảnh 2 ngày 25/12/2026), thu còn 960 cho nét trên điện thoại, chân (và cột đá) mờ dần.
Ra: site/san/wt-thang-<mã>.webp, bốn người ẩn ở site/an/san/"""
import os, sys
import cv2, numpy as np
from PIL import Image
from scipy.ndimage import label, binary_dilation
# cây vợt nằm trọn trong khung thì không mờ: từ cột nào (phần bề ngang ảnh nguồn). Camille ghi theo ảnh đã cắt.
VOT = {'camille': None, 'ren': (.655, .685), 'marcus': (.655, .69), 'serene': (2, 3), 'luiza': (2, 3)}
CU = ['moon', 'truu', 'lyn', 'su', 'ian', 'kens', 'minh', 'lan']; VOT |= {k: (2, 3) for k in CU}  # tám người cũ, vẽ lại 26/12/2026: mỗi người một dáng, không cầm vợt
KHE = {'lan': [(1084, 1104), (1018, 867), (1022, 1179)], 'truu': [(1121, 836)], 'minh': [(300, 842), (989, 1576)], 'serene': [(1275, 815)], 'kens': [(985, 674)],
       'ian': [(507, 782), (604, 1177)], 'moon': [(428, 1495), (551, 902), (632, 457), (639, 923), (646, 880), (660, 1296), (684, 1216), (714, 1210), (715, 1266), (767, 1193), (771, 567), (811, 1306), (868, 777)]}  # ô nền nhỏ chỉ rõ từng chỗ: (hàng, cột) một điểm trong ô, trên ảnh nguồn
def lam(k):
    C = np.asarray(Image.open(f'mau/nhan-vat-an/tranh/{k}-cup.webp').convert('RGB')).astype(np.float32); H, W = C.shape[:2]; m = C.min(2)
    nen, _ = label(m >= 243); bien = set(np.unique(np.r_[nen[0], nen[:, 0], nen[:, -1]])) - {0}; B = np.isin(nen, list(bien))
    kin, n = label((m >= 243) & ~B)  # ô nền nằm kín: hai quai cúp, khe giữa tay, cột đá và váy, lọn tóc, kẽ chân. Găng tay, đá cẩm thạch, bóng sáng không trắng tinh hoặc rất nhỏ
    for i in range(1, n + 1):
        q = kin == i
        nho = k in ('ren', 'luiza') and np.where(q)[0].mean() < .6 * H and q.sum() > 70 and np.median(C[q], 0).min() >= 250  # khe nhỏ giữa cúp, tóc và cổ
        if nho or q.sum() > 1000 * (W / 2048) ** 2 and np.median(C[q], 0).min() >= (252 if k in CU else 253): B |= q
    for y, x in KHE.get(k, []): B |= kin == (kin[y, x] or np.bincount(kin[y - 12:y + 13, x - 12:x + 13].ravel(), minlength=n + 1)[1:].argmax() + 1)
    if k != 'camille':  # chấm rời rất nhỏ trên nền
        vat, n = label(~B); co = np.bincount(vat.ravel()); B |= np.isin(vat, [i for i in range(1, n + 1) if co[i] < 90])
    gan = binary_dilation(B, iterations=6) & ~B; a = np.where(B, 0, 1.).astype(np.float32); sang = 1 - m / 255; a[gan] = np.clip(sang[gan] / .55, 0, 1)
    F = C.copy(); i = gan & (a > .02); F[i] = np.clip((C[i] - 255 * (1 - a[i, None])) / a[i, None], 0, 255)
    # nhân vật to hơn trong khung: bỏ bớt lề trống trên và hai bên
    ys, xs = np.where(a > .5); x0, x1, y0 = xs.min(), xs.max(), ys.min(); canh = min(H - y0 + 24, W); g = (x0 + x1) // 2; l = int(np.clip(g - canh // 2, 0, W - canh)); t = H - canh
    N = 960; P = np.dstack([F * a[..., None], a * 255]).astype(np.float32)[t:, l:l + canh]; P = cv2.resize(P, (N, N), interpolation=cv2.INTER_AREA)
    y = np.arange(N) / N; mo = np.interp(y, [.865, .985], [1, 0])[:, None]; v = VOT[k]; vot = np.interp(y, [.695, .725] if v is None else [(q * W - l) / canh for q in v], [0, 1])[None]  # cây vợt nằm trọn trong khung nên không mờ
    P *= (mo * (1 - vot) + vot)[..., None]; al = P[..., 3:]
    O = np.dstack([np.where(al > .5, P[..., :3] * 255 / np.maximum(al, .5), 0), al]).round().clip(0, 255).astype(np.uint8)
    ra = ('site/san' if k == 'camille' or k in CU else 'site/an/san') + f'/wt-thang-{k}.webp'; Image.fromarray(O).save(ra, quality=92, method=6); print(k, canh, l, t, os.path.getsize(ra) // 1024, 'KB')
for k in sys.argv[1:] or VOT: lam(k)
