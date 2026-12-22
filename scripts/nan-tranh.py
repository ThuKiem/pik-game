"""Kiểm và nắn tranh sân cho khớp vạch 3D (dùng với site/san-tranh.mjs).

Chạy: python3 scripts/nan-tranh.py <tranh.png> <góc> <ra.png>   (góc: khóa của KHUNG, ví dụ top-doc)
Dò 8 vạch trắng quanh vị trí đúng, in độ lệch (điểm ảnh ảo). Lệch thì dời nhẹ vùng sân và quanh sân, tắt dần ra xa,
nên cảnh ngoài sân không bị méo. Trả mã lỗi 1 nếu nắn xong vẫn lệch quá 4 điểm.
"""
import importlib.util, os, sys
import cv2
import numpy as np

_s = importlib.util.spec_from_file_location('khung', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'khung-tranh.py'))
khung = importlib.util.module_from_spec(_s); _s.loader.exec_module(khung)


def do(im, m, rong):
    """Độ lệch theo phương vuông góc tại các điểm mẫu trên vạch: [(điểm, pháp tuyến, lệch)] theo điểm ảnh của tranh."""
    h, w = im.shape[:2]
    k = np.array([w / m.w, h / m.h])
    trang = im.min(2).astype(np.float32)
    ra = []
    for (x0, z0), (x1, z1) in khung.VACH:
        a, b = np.array(m.chieu((x0, 0, z0))) * k, np.array(m.chieu((x1, 0, z1))) * k
        t = (b - a) / np.linalg.norm(b - a); n = np.array([-t[1], t[0]])
        d = np.arange(-rong, rong + .25, .25)
        ds = []
        for u in np.linspace(.08, .92, 40):
            p = a + (b - a) * u
            q = (p + n * d[:, None]).astype(np.float32)
            v = cv2.remap(trang, q[None, :, 0], q[None, :, 1], cv2.INTER_LINEAR)[0]
            nen = np.median(v)
            if v.max() < nen + 45:
                continue
            c = np.clip(v - (nen + v.max()) / 2, 0, None)
            i = int(v.argmax()); c[np.abs(d - d[i]) > 6] = 0
            ds.append((p, n, float((c * d).sum() / c.sum())))
        if len(ds) >= 8:
            g = np.median([x[2] for x in ds])
            ra += [x for x in ds if abs(x[2] - g) < 4]
    return ra, k


def nan(tep, goc, dich):
    m, im = khung.May(goc), cv2.imread(tep)
    for lan in range(4):
        mau, k = do(im, m, 26 if lan == 0 else 10)
        lech = np.array([x[2] for x in mau]) / k.mean()
        print(goc, 'lần', lan, 'mẫu', len(mau), 'lệch lớn nhất', round(float(np.abs(lech).max()), 1), 'trung bình', round(float(np.abs(lech).mean()), 1))
        if lan == 3 or np.abs(lech).max() < 1.5:
            break
        # dời theo đa thức bậc hai của tọa độ sân, giải bình phương tối thiểu trên các vạch
        P = np.array([x[0] for x in mau]); N = np.array([x[1] for x in mau]); D = np.array([x[2] for x in mau])
        c, r = P.mean(0), np.abs(P - P.mean(0)).max(0)
        B = lambda q: np.stack([np.ones(len(q)), q[:, 0], q[:, 1], q[:, 0] * q[:, 1], q[:, 0] ** 2, q[:, 1] ** 2], 1)
        b = B((P - c) / r)
        A = np.hstack([b * N[:, :1], b * N[:, 1:]])
        s = np.linalg.lstsq(np.vstack([A, .3 * np.eye(12)]), np.concatenate([D, np.zeros(12)]), rcond=None)[0]
        h, w = im.shape[:2]
        yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
        q = np.stack([(xx.ravel() - c[0]) / r[0], (yy.ravel() - c[1]) / r[1]], 1)
        kep = np.clip(q, -1.1, 1.1)
        f = np.exp(-(((np.abs(q) - 1.1).clip(0) / .5) ** 2).sum(1))
        bb = B(kep)
        dx, dy = (bb @ s[:6] * f).reshape(h, w), (bb @ s[6:] * f).reshape(h, w)
        im = cv2.remap(im, xx + dx.astype(np.float32), yy + dy.astype(np.float32), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)
    cv2.imwrite(dich, im)
    return np.abs(lech).max() <= 4


if __name__ == '__main__':
    sys.exit(0 if nan(*sys.argv[1:4]) else 1)
