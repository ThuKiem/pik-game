"""Thay nền xanh phẳng quanh sân bằng gạch lát, đúng phối cảnh (docs/san-tranh.md).

Chạy: python3 scripts/lat-gach.py <tranh đã nắn.png> <góc> <ra.png>
Nền xanh được đổi theo tỷ lệ "độ xanh" của từng điểm ảnh, nên bóng đổ, nét mực và mép biển giữ nguyên, không sót viền.
Cần: pip install opencv-python-headless numpy
"""
import importlib.util, os, sys
import cv2
import numpy as np

_s = importlib.util.spec_from_file_location('khung', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'khung-tranh.py'))
khung = importlib.util.module_from_spec(_s); _s.loader.exec_module(khung)
XANH = np.array((145, 215, 178.))                # nền xanh trong tranh gốc (BGR)
GACH = np.array((182, 214, 231.))                # gạch lối đi công viên trong cùng tranh
MACH = np.array((118, 150, 172.))                # mạch gạch
CO, RONG = 1.15, .016                            # cạnh viên, nửa bề rộng mạch (mét)


def lat(tep, goc, dich):
    im = cv2.imread(tep).astype(np.float32)
    h, w = im.shape[:2]
    m = khung.May(goc)
    px, py = np.meshgrid((np.arange(w) + .5) * m.w / w, (np.arange(h) + .5) * m.h / h)
    d = ((px - m.cx) / m.f)[..., None] * m.X - ((py - m.cy) / m.f)[..., None] * m.Y + m.F
    t = np.where(d[..., 1] < -1e-3, -m.p[1] / np.minimum(d[..., 1], -1e-3), 1e4)
    x, z = m.p[0] + d[..., 0] * t, m.p[2] + d[..., 2] * t

    # gạch: lưới vuông, mỗi viên đậm nhạt khác nhau một chút, mạch tắt dần khi quá xa
    rng = np.random.default_rng(7)
    i, j = np.floor(x / CO).astype(int), np.floor(z / CO).astype(int)
    tile = GACH * (1 + (rng.random((64, 64)) - .5)[i % 64, j % 64] * .05)[..., None]
    mach = np.zeros((h, w))
    for v in (x, z):
        g = np.clip(np.maximum(np.abs(np.gradient(v, axis=0)), np.abs(np.gradient(v, axis=1))), 1e-4, 9)
        k = np.abs(v - np.round(v / CO) * CO)
        mach = np.maximum(mach, np.clip((RONG - k) / g + .5, 0, 1) * np.clip(2 * RONG / g, 0, 1))
    tile = tile + (MACH - tile) * (mach * .8)[..., None]

    hsv = cv2.cvtColor(im.astype(np.uint8), cv2.COLOR_BGR2HSV).astype(int)
    san = (np.abs(x) < khung.W / 2 + .6) & (np.abs(z) < khung.L / 2 + .6)
    dat = (np.abs(x) < khung.BX + .3) & (np.abs(z) < khung.BZ + .3) & ~san
    loi = dat & (np.abs(hsv[..., 0] - 46) < 9) & (hsv[..., 1] > 45)
    loi = cv2.morphologyEx(loi.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    gan = (cv2.dilate(loi, np.ones((9, 9), np.uint8)) > 0) & dat
    a = np.clip((im[..., 1] - (im[..., 0] + im[..., 2]) / 2) / (XANH[1] - (XANH[0] + XANH[2]) / 2), 0, 1.1) * gan
    cua = (np.abs(z) < khung.CUA + .5) & (np.abs(x) > khung.BX - .5)     # lối vào giáp gạch thật: chỉ đổi điểm còn xanh
    a = np.where(cua, a * np.clip((hsv[..., 0] - 26) / 8, 0, 1), a)
    ra = im + a[..., None] * (tile - XANH)
    cv2.imwrite(dich, np.clip(ra, 0, 255).astype(np.uint8))


if __name__ == '__main__':
    lat(*sys.argv[1:4])
