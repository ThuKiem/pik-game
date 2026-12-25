"""Ảnh Camille với cúp ở World Tour: python3 mau/nhan-vat-an/thang.py (chạy tại gốc kho).
Tách nền trắng của tranh/camille-cup.webp (Gemini, Trung chọn ảnh 2 ngày 25/12/2026), thu còn 960 (gấp đôi ảnh của chín người kia cho nét trên điện thoại), chân và cột đá mờ dần. Ra: site/an/san/wt-thang-camille.webp"""
import os
import cv2, numpy as np
from PIL import Image
from scipy.ndimage import label, binary_dilation
C = np.asarray(Image.open('mau/nhan-vat-an/tranh/camille-cup.webp').convert('RGB')).astype(np.float32); H, W = C.shape[:2]; m = C.min(2)
nen, _ = label(m >= 243); bien = set(np.unique(np.r_[nen[0], nen[:, 0], nen[:, -1]])) - {0}; B = np.isin(nen, list(bien))
kin, n = label((m >= 243) & ~B)  # ô nền nằm kín: hai quai cúp, khe giữa tay, cột đá và váy, lọn tóc, kẽ chân. Găng tay, đá cẩm thạch, bóng sáng không trắng tinh hoặc rất nhỏ
for i in range(1, n + 1):
    q = kin == i
    if q.sum() > 1000 and np.median(C[q], 0).min() >= 253: B |= q
gan = binary_dilation(B, iterations=6) & ~B; a = np.where(B, 0, 1.).astype(np.float32); sang = 1 - m / 255; a[gan] = np.clip(sang[gan] / .55, 0, 1)
F = C.copy(); i = gan & (a > .02); F[i] = np.clip((C[i] - 255 * (1 - a[i, None])) / a[i, None], 0, 255)
# nhân vật to hơn trong khung: bỏ bớt lề trống trên và hai bên
ys, xs = np.where(a > .5); x0, x1, y0 = xs.min(), xs.max(), ys.min(); canh = min(H - y0 + 24, W); g = (x0 + x1) // 2; l = int(np.clip(g - canh // 2, 0, W - canh)); t = H - canh
N = 960; P = np.dstack([F * a[..., None], a * 255]).astype(np.float32)[t:, l:l + canh]; P = cv2.resize(P, (N, N), interpolation=cv2.INTER_AREA)
y = np.arange(N) / N; mo = np.interp(y, [.865, .985], [1, 0])[:, None]; vot = np.interp(y, [.695, .725], [0, 1])[None]  # cây vợt nằm trọn trong khung nên không mờ
P *= (mo * (1 - vot) + vot)[..., None]; al = P[..., 3:]
O = np.dstack([np.where(al > .5, P[..., :3] * 255 / np.maximum(al, .5), 0), al]).round().clip(0, 255).astype(np.uint8)
os.makedirs('site/an/san', exist_ok=True); ra = 'site/an/san/wt-thang-camille.webp'; Image.fromarray(O).save(ra, quality=92, method=6); print(canh, l, t, os.path.getsize(ra) // 1024, 'KB')
