"""Kẻ lại mặt sân (ô giao bóng, khu bếp, viền, 8 vạch) đúng hình học 3D lên tranh đã nắn (docs/san-tranh.md).

Chạy: python3 scripts/ke-san.py <tranh đã nắn.png> <góc> <ra.png> <da-nang|tp-hcm>
Dùng khi Gemini vẽ thừa vạch kiểu tennis, hoặc để 8 góc có mặt sân giống hệt nhau. Màu lấy từ tranh Sau lưng ngang đã duyệt.
Cần: pip install opencv-python-headless numpy
"""
import importlib.util, os, sys
import cv2
import numpy as np

_s = importlib.util.spec_from_file_location('khung', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'khung-tranh.py'))
khung = importlib.util.module_from_spec(_s); _s.loader.exec_module(khung)
W, L, K, VIEN = khung.W, khung.L, khung.K, .75
MAU = {'da-nang': dict(san=(119, 109, 22), bep=(196, 222, 140), vien=(98, 134, 244)),
       'tp-hcm': dict(san=(110, 47, 58), bep=(40, 112, 238), vien=None),
       'new-york': dict(san=(136, 98, 57), bep=(145, 182, 107), vien=None)}


def ke(tep, goc, dich, ten):
    im = cv2.imread(tep).astype(np.float32)
    h, w = im.shape[:2]
    m, c = khung.May(goc), MAU[ten]
    px, py = np.meshgrid((np.arange(w) + .5) * m.w / w, (np.arange(h) + .5) * m.h / h)
    d = ((px - m.cx) / m.f)[..., None] * m.X - ((py - m.cy) / m.f)[..., None] * m.Y + m.F
    t = np.where(d[..., 1] < -1e-3, -m.p[1] / np.minimum(d[..., 1], -1e-3), 1e4)
    x, z = m.p[0] + d[..., 0] * t, m.p[2] + d[..., 2] * t
    gx, gz = (np.clip(np.maximum(np.abs(np.gradient(v, axis=0)), np.abs(np.gradient(v, axis=1))), 1e-4, 9) for v in (x, z))
    o = lambda x0, z0, nx, nz: (np.clip((nx - np.abs(x - x0)) / gx + .5, 0, 1) * np.clip((nz - np.abs(z - z0)) / gz + .5, 0, 1))[..., None]

    # đầu, vai trọng tài che lên sân (góc Ngang sân): trong ô quanh người, điểm khác hẳn màu sân thì giữ nguyên
    giu = np.zeros((h, w), np.float32)
    if m.cam((6.3, 2, 0))[2] > 1:
        q = np.array([m.chieu((u, y, v)) for u in (6, 6.6) for y in (.9, 4) for v in (-.5, .5)]) * [w / m.w, h / m.h]
        (x0, y0), (x1, y1) = np.clip(q.min(0), 0, None).astype(int), np.clip(q.max(0), 0, None).astype(int)
        lech = np.min([np.abs(im - np.array(v, float)).max(2) for v in (c['san'], c['bep'], c['vien'] or c['san'])], 0)
        o1 = np.zeros((h, w), np.uint8); o1[y0:y1, x0:x1] = (lech > 45)[y0:y1, x0:x1]
        giu = cv2.GaussianBlur(cv2.morphologyEx(o1, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8)).astype(np.float32), (0, 0), .7)
    giu = (giu * (np.abs(x) > W / 2 + .15))[..., None]           # không giữ gì trên vạch và mặt sân

    def son(a, mau):
        nonlocal im
        a = a * (1 - giu)
        im = im * (1 - a) + np.array(mau, float) * a
    if c['vien']:
        son(o(0, 0, W / 2 + VIEN, L / 2 + VIEN), c['vien'])
    son(o(0, 0, W / 2, L / 2), c['san']); son(o(0, 0, W / 2, K), c['bep'])
    # vạch dọc hẹp, vạch ngang dày hơn khi nhìn xiên (khớp vạch 3D trong setVenue)
    for (x0, z0), (x1, z1) in khung.VACH:
        son(o((x0 + x1) / 2, (z0 + z1) / 2, abs(x1 - x0) / 2 + .035, abs(z1 - z0) / 2 + .045), (250, 250, 250))
    cv2.imwrite(dich, np.clip(im, 0, 255).astype(np.uint8))


if __name__ == '__main__':
    ke(*sys.argv[1:5])
