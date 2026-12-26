"""Hình ô Bộ Basic do Gemini vẽ lại theo tranh sảnh (Trung 27/12/2026): tách nền phẳng, chia từng món.
Nguồn: mau/bo-basic/goc/<mã>.webp, một hàng món trên nền một màu, thứ tự ghi ở MON. Ra: site/items/o/<món>-basic-<mã>.webp.
Dùng: python3 scripts/bo-goc/cat_gemini.py [mã...] [--xem tệp.png]     Ghép hai ảnh chụp thành nguồn: cat_gemini.py ghep <mã> <trái> <phải>"""
import sys
from pathlib import Path
import cv2, numpy as np
from PIL import Image
GOC = Path(__file__).resolve().parents[2]; NGUON, RA = GOC / 'mau/bo-basic/goc', GOC / 'site/items/o'
V = ['vot', 'giay', 'vo']; T = V + ['bang']; M = T + ['mu']
MON = {'su': T, 'moon': M, 'lan': M, 'lyn': M, 'minh': M, 'kens': T, 'ian': V, 'truu': T, 'camille': M, 'serene': M, 'ren': V, 'luiza': M, 'marcus': T, 'mrpick': T, 'mrpick-kinh': ['kinh']}


def ghep(k, trai, phai):
    a, b = (np.asarray(Image.open(p).convert('RGB')) for p in (trai, phai)); x = round(800 * a.shape[1] / 1920); B = np.zeros((a.shape[0], x + b.shape[1], 3), np.uint8); B[:, x:] = b; B[:, :a.shape[1] - 40] = a[:, :-40]; Image.fromarray(B).save(NGUON / f'{k}.webp', quality=94, method=6)


def tach(k):
    q = np.asarray(Image.open(NGUON / f'{k}.webp').convert('RGB')).astype(np.float32); nen = np.median(np.concatenate([q[:12].reshape(-1, 3), q[-12:].reshape(-1, 3)]), 0)
    d = cv2.GaussianBlur(np.linalg.norm(q - nen, axis=-1), (0, 0), .6); la_nen = (d < 90).astype(np.uint8)  # nền là màu thuần, không món nào có màu này (đo bằng RGB: trắng và xanh lơ sát nhau trong LAB)
    vat = (1 - la_nen).astype(np.uint8); n, nh, st, _ = cv2.connectedComponentsWithStats(vat); lon = [i for i in range(1, n) if st[i, 4] > 5000]; bo = np.isin(nh, lon)
    # hai chiếc vớ, hai dây buộc tóc là một món: gộp dần hai mảnh gần nhau nhất cho tới khi đủ số món
    nhom = [[0, 0, [i]] for i in lon]; xa = {}
    for i in lon: D = cv2.distanceTransform((nh != i).astype(np.uint8), cv2.DIST_L2, 5); xa.update({(i, t): float(D[nh == t].min()) for t in lon})
    while len(nhom) > len(MON[k]):
        _, a, b = min((min(xa[i, t] for i in nhom[a][2] for t in nhom[b][2]), a, b) for a in range(len(nhom)) for b in range(a)); nhom[b][2] += nhom.pop(a)[2]
    nhom.sort(key=lambda g: np.mean([st[i, 0] + st[i, 2] / 2 for i in g[2]]))
    loi = cv2.erode(bo.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (6, 6)))
    _, lb = cv2.distanceTransformWithLabels(1 - loi, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); ys, xs = np.where(loi > 0); bang = np.zeros((lb.max() + 1, 3), np.float32); bang[lb[ys, xs]] = q[ys, xs]; trong = np.where(loi[..., None] > 0, q, bang[lb])
    # độ đục ở mép: phần còn lại khi trừ màu nền, so với màu viền ngay bên trong; màu mép lấy từ trong ra nên không ám màu nền
    v = trong - nen; al = ((q - nen) * v).sum(-1) / np.maximum((v * v).sum(-1), 1); al = np.clip((al - .3) / .6, 0, 1); al[loi > 0] = 1; al *= cv2.dilate(bo.astype(np.uint8), np.ones((3, 3), np.uint8)); mau = np.where(al[..., None] < .999, trong, q)
    # viền món còn ám màu nền (hồng cánh sen hoặc xanh lơ): bớt đúng phần ám, chỉ trong dải sát mép
    kenh = [c for c in range(3) if nen[c] > 128]; con = [c for c in range(3) if nen[c] <= 128][0]; am = np.clip(mau[..., kenh].min(-1) - mau[..., con], 0, None); dai = np.clip(1.6 - cv2.distanceTransform(bo.astype(np.uint8), cv2.DIST_L2, 5) / 10, 0, 1)
    if con == 1: dai[:] = 1   # nền hồng cánh sen: không món nào có màu này nên bớt cả trong lòng món (kẽ dây giày)
    for c in kenh: mau[..., c] -= am * dai
    ra = []
    for a, b, ids in nhom:
        m = cv2.dilate(np.isin(nh, ids).astype(np.uint8), np.ones((5, 5), np.uint8)); y = np.where(m.any(1))[0]; x = np.where(m.any(0))[0]; s = np.s_[y[0]:y[-1] + 1, x[0]:x[-1] + 1]; ra.append(Image.fromarray(np.dstack([mau, al * m * 255])[s].clip(0, 255).astype(np.uint8)))
    return ra


def trong_mat(im):  # tròng kính trong: phần sáng của tròng cho nhìn xuyên một nửa
    a = np.asarray(im).astype(np.float32).copy(); L = a[..., :3].mean(-1); a[..., 3] *= 1 - .5 * np.clip((L - 120) / 60, 0, 1) * np.clip((250 - L) / 22, .4, 1); return Image.fromarray(a.clip(0, 255).astype(np.uint8))


def kinh_lan():  # kính râm gọng sẫm, tròng nâu khói như cặp gài trên mũ của Lan: nhuộm từ kinh-basic.webp (cũng là hình Gemini)
    a = np.asarray(Image.open(RA / 'kinh-basic.webp').convert('RGBA')).astype(np.float32); c = a[..., :3]; L = c.mean(-1, keepdims=True); xanh = np.clip((c[..., 2:] - c[..., :1] - 14) / 30, 0, 1); o = L * np.float32([1.04, .92, .93]) * .9 * xanh + c * np.float32([1.05, .94, .98]) * (1 - xanh)
    Image.fromarray(np.dstack([o.clip(0, 255), a[..., 3]]).astype(np.uint8)).save(RA / 'kinh-basic-lan.webp', quality=90, method=6)


if __name__ == '__main__':
    if sys.argv[1:2] == ['ghep']: ghep(*sys.argv[2:5]); sys.exit()
    xem = sys.argv[sys.argv.index('--xem') + 1] if '--xem' in sys.argv else None; ks = [k for k in sys.argv[1:] if k in MON] or list(MON); B = Image.new('RGB', (5 * 300, len(ks) * 240), (38, 60, 104))
    for r, k in enumerate(ks):
        ds = tach(k); assert len(ds) == len(MON[k]), (k, len(ds), [i.size for i in ds])
        for c, (m, im) in enumerate(zip(MON[k], ds)):
            im.thumbnail((360, 300) if m != 'vot' else (330, 300), Image.LANCZOS); im = trong_mat(im) if m == 'kinh' else im; im.save(RA / f'{m}-basic-{k.split("-")[0]}.webp', quality=90, method=6)
            if xem: im = im.copy(); im.thumbnail((290, 230)); B.paste(im, (c * 300 + (300 - im.width) // 2, r * 240 + (240 - im.height) // 2), im)
    if 'lan' in ks: kinh_lan()
    if xem: B.save(xem)
