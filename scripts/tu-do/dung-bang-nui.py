#!/usr/bin/env python3
"""Băng đầu Sương Núi trên tranh (Trung duyệt 26/12/2026): mảnh đầu đã đeo băng cho bảy người, cắt từ mau/mu/suong-nui/ra-<mã>.png.
Lynh (băng lẩn trong tóc) và Camille (nơ cổ) dùng cơ chế mũ chung, không có mảnh riêng.
Ra site/full/mu/<mã>-nui.webp, <mã>-nui-m.png (chỉ kênh lam: chỗ xoá) và in DAT_NUI cho portrait-mu.mjs."""
from pathlib import Path
import cv2, numpy as np
from PIL import Image
G = Path(__file__).resolve().parents[2]; e = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n)); ra = []
for k in 'moon lan lyn truu kens minh su'.split():
    a, b = (np.asarray(Image.open(p).convert('RGBA')).astype(np.float32) for p in (G / f'mau/mu/suong-nui/ra-{k}.png', G / f'site/full/{k}.webp'))
    ph = lambda t: t[..., :3] * t[..., 3:] / 255 + 128 * (1 - t[..., 3:] / 255); lech = np.abs(ph(a) - ph(b)).max(-1); m = (cv2.GaussianBlur(lech, (0, 0), 1) > 16).astype(np.uint8); m[int(a.shape[0] * .3):] = 0
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, e(15)); n, nh, st, _ = cv2.connectedComponentsWithStats(m); i = 1 + st[1:, 4].argmax(); m = np.isin(nh, [j for j in range(1, n) if st[j, 4] > st[i, 4] * .02]).astype(np.uint8)
    ds, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); m = cv2.drawContours(np.zeros_like(m), ds, -1, 1, -1); t = np.clip((cv2.GaussianBlur(cv2.dilate(m, e(7)).astype(np.float32), (0, 0), 1.6) - .2) / .6, 0, 1)
    ys, xs = np.where(t > .004); x0, y0, x1, y1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1; o = a.copy(); o[..., 3] *= t
    Image.fromarray(np.clip(o[y0:y1, x0:x1] + .5, 0, 255).astype(np.uint8)).save(G / f'site/full/mu/{k}-nui.webp', quality=95, exact=True); z = np.zeros((y1 - y0, x1 - x0, 3), np.uint8); z[..., 2] = np.round(t[y0:y1, x0:x1] * 255); Image.fromarray(z).save(G / f'site/full/mu/{k}-nui-m.png', optimize=True); ra.append(f'{k}: [{x0}, {y0}]'); print(k, x1 - x0, y1 - y0)
print('const DAT_NUI = { ' + ', '.join(ra) + ' };')
