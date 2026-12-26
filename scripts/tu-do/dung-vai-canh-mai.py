#!/usr/bin/env python3
"""Bộ Cánh Mai trong trận: mỗi người một tấm vải riêng theo đúng kiểu áo Trung duyệt 26/12/2026 (mau/mu/canh-mai/bo-canh-mai.png).
Khổ như vai_3d trong dung-do-mua.py: rộng 544, cao 992. 512 cột đầu từ đường may sườn này sang sườn kia (trái tranh là tay cầm vợt), 640 hàng trên là áo, 352 hàng dưới là quần hoặc váy;
32 cột cuối là tay áo: 16 cột cho tay bên trái tranh, 16 cột cho tay bên phải. Mảng màu vẽ phẳng, cành mai cắt từ mau/mu/canh-mai/mon-mai-bo-*.webp.
Ra: site/neon/vai-bo-tet-<mã>.webp và vai-bo-tet.webp (nhân vật khác). Dùng: python3 scripts/tu-do/dung-vai-canh-mai.py [thư mục xem thử]"""
import sys
from pathlib import Path
import cv2, numpy as np
from PIL import Image
G = Path(__file__).resolve().parents[2]; S = 2; W, A, Q, T = 512, 640, 352, 32
KEM, GACH, DO, NET, CAP = (250, 241, 222), (209, 104, 65), (160, 72, 46), (104, 44, 26), (186, 84, 52)
elip = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))


def canh(k, x0, y0, x1, y1):
    """Cắt cành mai khỏi áo mẫu nền kem: cánh vàng, lá xanh, cành nâu, giữ nét viền."""
    a = np.asarray(Image.open(G / f'mau/mu/canh-mai/mon-mai-bo-{k}.webp').convert('RGBA'))[y0:y1, x0:x1, :3]; a = cv2.resize(a, None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC); f = a.astype(np.float32); r, g, b = f[..., 0], f[..., 1], f[..., 2]
    vang = (r > 195) & (g > 140) & (b < 150) & (r - b > 95) & (g - b > 55); xanh = (g > r) & (g - b > 22); nau = cv2.morphologyEx(((f.max(-1) < 150) & (r > g) & (r - b < 85)).astype(np.uint8), cv2.MORPH_OPEN, elip(5)); nau = cv2.dilate(nau, elip(3)) > 0
    v = cv2.dilate(cv2.morphologyEx((vang | xanh).astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5))), elip(9)) > 0; m = ((v | nau) & ~((r > 215) & (b > 165))).astype(np.uint8); m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, elip(5))
    n, nh, st, _ = cv2.connectedComponentsWithStats(m); m = np.isin(nh, [i for i in range(1, n) if st[i, 4] > 500 and (v & (nh == i)).sum() > 200]).astype(np.uint8); n, nh, st, _ = cv2.connectedComponentsWithStats(1 - m); m |= np.isin(nh, [i for i in range(1, n) if st[i, 4] < 900]).astype(np.uint8)
    al = np.clip((cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.1) - .35) / .5, 0, 1); ys, xs = np.where(al > .1); o = np.dstack([a, al * 255]).astype(np.uint8)[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; return Image.fromarray(o)


class Vai:
    def __init__(s, mau, C): s.C = C; s.a = np.empty((C * S, W * S, 3), np.float32); s.a[:] = mau; s.lop = []
    def p(s, ds): return np.int32([((u + 1) / 2 * W * S * 16, v * s.C * S * 16) for u, v in ds])
    def cong(s, ds, n=60):  # đường cong mềm qua các mốc
        d = np.array(ds, float); t = np.linspace(0, 1, len(d)); q = np.linspace(0, 1, n); m = np.gradient(d, axis=0) * (len(d) - 1); i = np.clip(np.searchsorted(t, q, 'right') - 1, 0, len(d) - 2); h = t[1]; z = ((q - t[i]) / h)[:, None]
        return ((2 * z ** 3 - 3 * z ** 2 + 1) * d[i] + (z ** 3 - 2 * z ** 2 + z) * h * m[i] + (-2 * z ** 3 + 3 * z ** 2) * d[i + 1] + (z ** 3 - z ** 2) * h * m[i + 1])
    def to(s, ds, mau, vien=True):
        m = np.zeros(s.a.shape[:2], np.uint8); q = s.p(ds); cv2.fillPoly(m, [q], 255, cv2.LINE_AA, 4); k = m[..., None] / 255.; s.a = s.a * (1 - k) + np.float32(mau) * k
        if vien: s.net(ds + ds[:1] if isinstance(ds, list) else np.concatenate([ds, ds[:1]]), 1.6, .55)
    def net(s, ds, day=1.6, dam=.5, mau=NET):
        m = np.zeros(s.a.shape[:2], np.uint8); cv2.polylines(m, [s.p(ds)], False, 255, max(1, round(day * S)), cv2.LINE_AA, 4); k = m[..., None] / 255. * dam; s.a = s.a * (1 - k) + np.float32(mau) * k
    def bong(s, ds, dam=.12, mo=14): m = np.zeros(s.a.shape[:2], np.uint8); cv2.fillPoly(m, [s.p(ds)], 255, cv2.LINE_AA, 4); s.a *= 1 - cv2.GaussianBlur(m, (0, 0), mo * S)[..., None] / 255. * dam
    def dat(s, im, u, v, rong, lat=False, doc=False, xoay=0, dan=0):
        """Đặt cành mai: tâm (u, v), rộng tính theo bề ngang tấm vải. dan: tấm bên dưới nối tiếp, dịch xuống bấy nhiêu hàng."""
        q = im.transpose(Image.FLIP_LEFT_RIGHT) if lat else im; q = q.transpose(Image.FLIP_TOP_BOTTOM) if doc else q; w = round(rong * W * S); q = q.resize((w, round(q.height * w / q.width)), Image.LANCZOS).rotate(xoay, Image.BICUBIC, expand=True)
        nen = Image.fromarray(np.clip(s.a, 0, 255).astype(np.uint8)).convert('RGBA'); lop = Image.new('RGBA', nen.size); lop.paste(q, (round((u + 1) / 2 * W * S - q.width / 2), round((v * s.C - dan) * S - q.height / 2))); s.a = np.asarray(Image.alpha_composite(nen, lop).convert('RGB')).astype(np.float32)
    def ra(s): return cv2.resize(s.a, (W, s.C), interpolation=cv2.INTER_AREA)


def tay(trai, phai):
    """Hai dải tay áo, mỗi dải là các mốc (hàng 0..1, màu)."""
    y = (np.arange(A) + .5) / A; cot = lambda ds: np.dstack([np.interp(y, [d[0] for d in ds], [d[1][i] for d in ds]) for i in range(3)])[0]
    return np.concatenate([np.repeat(cot(t)[:, None], T // 2, 1) for t in (trai, phai)], 1).astype(np.float32)


mot = lambda m: [(0, m), (1, m)]; hai = lambda s, f: (f(-1), f(1))
def xep_ly(q, n=9, dam=.34):
    for i in range(1, n): u = i / n * 2 - 1; q.net([(u * .97, .05), (u * 1.02, 1)], 1.5, dam); q.bong([(u - .02, .05), (u + .05, .25), (u + .06, 1), (u - .01, 1)], .10, 5)


def dung():
    M = canh('moon', 195, 95, 495, 340); L = canh('lan', 210, 60, 540, 295); X = canh('truu', 100, 415, 415, 860); C_ = canh('camille', 300, 505, 452, 760); Y = canh('lyn', 275, 545, 553, 765); N = canh('ian', 515, 925, 605, 1150) if 0 else canh('truu', 140, 520, 235, 730); R = {}
    def vien_vai(o, s, u0, u1): o.net(o.cong([(s * u0, 0), (s * (u0 + u1) / 2 * 1.06, .16), (s * u1, .42)]), 1.6, .5)

    a = Vai(KEM, A)  # Moon: áo hai mảng sườn gạch cong, cành mai vắt ngang ngực; áo ngắn nên cả hình nằm gọn trong phần thấy được
    for s in (-1, 1): a.to(np.concatenate([a.cong([(s * 1.02, .20), (s * .80, .42), (s * .66, .64), (s * .64, 1)]), [(s * 1.1, 1), (s * 1.1, .2)]]), GACH)
    a.dat(M, .02, .54, .62); q = Vai(GACH, Q); q.to([(-1.1, 0), (1.1, 0), (1.1, .13), (-1.1, .13)], CAP); q.dat(N, -.62, .60, .14); q.net([(-1, .93), (1, .93)], 1.4, .4); R['moon'] = a, q, tay(mot(KEM), mot(KEM))

    a = Vai(KEM, A)  # Hân: tay raglan gạch, nẹp gấu gạch, cành mai mọc từ sườn; váy kem xếp ly
    for s in (-1, 1): a.to(np.concatenate([a.cong([(s * .40, 0), (s * .66, .14), (s * .80, .28), (s * .86, .38)]), [(s * 1.1, .38), (s * 1.1, 0)]]), GACH)
    a.dat(Y, .50, .72, .56); a.to([(-1.1, .945), (1.1, .945), (1.1, 1.1), (-1.1, 1.1)], GACH); q = Vai(KEM, Q); xep_ly(q); t = [(0, GACH), (.452, GACH), (.458, KEM), (1, KEM)]; R['lyn'] = a, q, tay(t, t)

    a = Vai(KEM, A)  # Lynh: nửa gạch nửa kem chéo thân; váy gạch xẻ một bên
    a.to(np.concatenate([a.cong([(-.92, -.02), (-.74, .20), (-.30, .42), (.16, .54), (.62, .64), (1.05, .74)]), [(1.1, 1.1), (-1.1, 1.1), (-1.1, -.02)]]), GACH); a.dat(L, -.06, .42, .74, lat=True, xoay=-22)
    q = Vai(GACH, Q); q.to([(.55, .42), (.44, 1.1), (.70, 1.1)], (132, 58, 36)); q.net([(.55, 0), (.55, .42)], 1.8, .6); q.net([(-1, .93), (.44, .93)], 1.4, .4); q.net([(.69, .93), (1, .93)], 1.4, .4); q.dat(N, .84, .58, .15); R['ian'] = a, q, tay(mot(GACH), mot(KEM))

    a = Vai(KEM, A)  # Lan: sườn lưới gạch viền kem, cành mai ngang ngực; váy gạch xếp ly viền kem
    for s in (-1, 1):
        d = a.cong([(s * 1.0, .16), (s * .76, .36), (s * .70, .60), (s * .74, 1)]); a.to(np.concatenate([d, [(s * 1.1, 1), (s * 1.1, .16)]]), GACH); a.net(d - np.array([s * .045, 0]), 1.2, .4)
        y, x = np.mgrid[0:A * S, 0:W * S]; d2 = np.interp((np.arange(A * S) + .5) / A / S, d[:, 1], d[:, 0])[:, None]; u = (x + .5) / W / S * 2 - 1; m = (s * u > s * d2 + .03) & ((np.arange(A * S) / A / S)[:, None] > .2); r = np.hypot((x + (y // 14 % 2) * 7) % 14 - 7, y % 14 - 7); a.a *= 1 - (m * np.clip(3.2 - r, 0, 1) * .22)[..., None]
    a.dat(L, .14, .28, .68); a.net([(-1, .965), (1, .965)], 1.3, .35); q = Vai(GACH, Q); xep_ly(q, 9, .5); q.to([(-1.1, .90), (1.1, .90), (1.1, 1.1), (-1.1, 1.1)], KEM); R['lan'] = a, q, tay(mot(KEM), mot(KEM))

    a, q = Vai(KEM, A), Vai(KEM, Q)  # Camille: đầm kem, vai và hai tà gạch, cành mai chạy từ tà lên eo
    for s in (-1, 1): a.to(np.concatenate([a.cong([(s * .44, 0), (s * .66, .14), (s * .84, .34)]), [(s * 1.1, .40), (s * 1.1, 0)]]), GACH); a.net(a.cong([(s * .84, .34), (s * .62, .62), (s * .60, 1)]), 1.3, .4); q.to(np.concatenate([q.cong([(s * 1.0, -.02), (s * .62, .22), (s * .54, 1.05)]), [(s * 1.1, 1.05), (s * 1.1, -.02)]]), GACH)
    z = X.crop((round(X.width * .0), 0, X.width, X.height)); a.dat(z, .46, .93, .66, lat=True); q.dat(z, .46, .93 * A / Q, .66, lat=True, dan=A); q.net([(.56, .55), (.55, 1)], 2, .6); R['camille'] = a, q, tay(mot(GACH), mot(GACH))

    a = Vai(KEM, A)  # Trung: áo kem, sọc raglan gạch, cành mai vươn từ gấu; quần gạch, hai vạt kem
    for s in (-1, 1): a.to(np.concatenate([a.cong([(s * .32, 0), (s * .47, .13), (s * .60, .26), (s * .74, .40)]), a.cong([(s * .90, .40), (s * .76, .25), (s * .62, .12), (s * .46, 0)])]), GACH)
    a.dat(X, -.24, .68, .62); a.net([(-1, .965), (1, .965)], 1.3, .35); q = Vai(GACH, Q)
    for s in (-1, 1): q.to(np.concatenate([q.cong([(s * 1.03, .40), (s * .88, .62), (s * .78, .82), (s * .77, 1.05)]), [(s * 1.1, 1.05), (s * 1.1, .40)]]), KEM)
    q.net([(-1, .95), (1, .95)], 1.3, .4); R['truu'] = a, q, tay(mot(KEM), mot(KEM))

    a = Vai(KEM, A)  # Hưng: polo gạch chéo sang kem, một sọc gạch chạy theo; quần kem nẹp gạch
    a.to(np.concatenate([a.cong([(.56, -.02), (.50, .20), (.26, .42), (-.36, .60), (-1.05, .86)]), [(-1.1, -.02)]]), GACH); a.to(np.concatenate([a.cong([(.10, .52), (-.44, .68), (-.78, 1.05)]), a.cong([(-.96, 1.05), (-.62, .70), (.10, .52)])]), GACH, False); a.dat(L, .06, .36, .78, xoay=6)
    q = Vai(KEM, Q); q.to([(-1.1, .90), (1.1, .90), (1.1, 1.1), (-1.1, 1.1)], GACH); R['kens'] = a, q, tay(mot(GACH), mot(KEM))

    a = Vai(GACH, A); y = np.clip(((np.arange(A * S) + .5) / A / S - .42) / .40, 0, 1); y = (y * y * (3 - 2 * y))[:, None, None]; a.a = a.a * (1 - y) + np.float32(KEM) * y  # Minh: gạch chuyển dần sang kem, viền raglan kem, cành mai buông từ vai; quần gạch đậm
    for s in (-1, 1): a.to(np.concatenate([a.cong([(s * .34, 0), (s * .49, .13), (s * .62, .26), (s * .76, .40)]), a.cong([(s * .88, .40), (s * .74, .25), (s * .60, .12), (s * .43, 0)])]), KEM)
    a.dat(X, -.46, .33, .50, doc=True, xoay=8); a.net([(-1, .965), (1, .965)], 1.3, .35); q = Vai(DO, Q); q.net([(-1, .95), (1, .95)], 1.3, .5); R['minh'] = a, q, tay(mot(GACH), mot(GACH))

    a = Vai(KEM, A)  # Su: thân gạch lượn xuống gấu kem, thêm một sọc gạch; quần kem sọc sườn gạch
    a.to(np.concatenate([a.cong([(-1.05, .76), (-.40, .79), (.30, .72), (.72, .60), (1.05, .44)]), [(1.1, -.02), (-1.1, -.02)]]), GACH); a.to(np.concatenate([a.cong([(-1.05, .83), (-.40, .855), (.20, .79), (.62, .68)]), a.cong([(.62, .68), (.24, .84), (-.38, .91), (-1.05, .885)])]), GACH, False); a.dat(L, .20, .32, .72); a.net([(-1, .965), (1, .965)], 1.3, .35)
    q = Vai(KEM, Q); [q.to([(s * .80, -.02), (s * .84, 1.05), (s * 1.1, 1.05), (s * 1.1, -.02)], GACH) for s in (-1, 1)]; q.net([(-1, .94), (1, .94)], 1.3, .4); R['su'] = a, q, tay(mot(GACH), mot(GACH))
    return R


if __name__ == '__main__':
    R = dung(); xem = []
    for k, (a, q, t) in R.items():
        o = np.concatenate([np.concatenate([a.ra(), t], 1), np.concatenate([q.ra(), np.repeat(np.median(q.ra()[:, 8:70], 1)[:, None], T, 1)], 1)]); im = Image.fromarray(np.clip(o + .5, 0, 255).astype(np.uint8)); xem.append(im)
        for ten in (f'bo-tet-{k}',) + (('bo-tet',) if k == 'truu' else ()): f = G / f'site/neon/vai-{ten}.webp'; im.save(f, quality=90, method=6); print(ten, f.stat().st_size // 1024, 'KB')
    if len(sys.argv) > 1: c = Image.new('RGB', (560 * len(xem), 992), '#445'); [c.paste(i, (n * 560, 0)) for n, i in enumerate(xem)]; c.save(Path(sys.argv[1]) / 'vai-canh-mai.png')
