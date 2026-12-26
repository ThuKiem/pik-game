#!/usr/bin/env python3
"""Mặt Vợt Cánh Mai (kiểu B, Trung duyệt 26/12/2026) trải sẵn theo hệ toạ độ chung của portrait-paddle.mjs: cành mai mọc từ cán, nét cao gấp đôi tranh món thường.
Nguồn: mau/mu/canh-mai/mon-mai-vot-b.webp. Ra: site/items/mat/vot-li-xi.webp (512 x 512, tâm mặt vợt ở giữa, 1.08 điểm ảnh mỗi đơn vị)."""
import re
from pathlib import Path
import cv2, numpy as np
from PIL import Image
G = Path(__file__).resolve().parents[2]
face = np.array(eval(re.search(r'const face=(\[[\d,]+\])', (G / 'site/portrait-paddle.mjs').read_text(encoding='utf-8')).group(1)), float)
TRONG = np.float32([(30, 250), (40, 170), (70, 105), (120, 60), (190, 38), (300, 31), (400, 29), (480, 37), (535, 60), (573, 110), (589, 180), (591, 300), (591, 480), (584, 580), (560, 640), (522, 682), (500, 700), (488, 730), (455, 765), (400, 797), (370, 830), (346, 886), (255, 886), (233, 838), (195, 797), (150, 767), (118, 732), (100, 692), (62, 640), (40, 590), (31, 500)])
C = np.array([311, 419], float); CAN = -50; N, TI = 512, 1.08  # tâm mặt vợt mẫu; hướng cán trong hệ chung; cỡ ra
a = np.asarray(Image.open(G / 'mau/mu/canh-mai/mon-mai-vot-b.webp').convert('RGB'))
g = np.linspace(0, 2 * np.pi, 720, endpoint=False); q = TRONG - C; P = np.concatenate([np.linspace(q[i], q[(i + 1) % len(q)], 40, endpoint=False) for i in range(len(q))]); t = np.arctan2(P[:, 1], P[:, 0]); s = np.argsort(t)
r_nguon = np.interp(g, t[s], np.hypot(*P.T)[s], period=2 * np.pi); r_nguon = cv2.GaussianBlur(np.tile(r_nguon, 3)[None].astype(np.float32), (0, 0), 3)[0][720:1440]
y, x = np.mgrid[0:N, 0:N]; u, v = (x + .5 - N / 2) / TI, (y + .5 - N / 2) / TI; R, goc = np.hypot(u, v), np.arctan2(v, u); toi = np.interp(goc % (2 * np.pi), np.arange(48) / 48 * 2 * np.pi, face, period=2 * np.pi)
goc2 = goc + np.radians(90 - CAN); rn = np.interp(goc2 % (2 * np.pi), g, r_nguon, period=2 * np.pi); m = np.minimum(R / toi, .985) * rn
# Sát mép và ngoài mép mẫu chỉ còn hai màu vải trơn, không kéo theo bóng viền của khung.
KEM, GACH = np.array([245, 231, 199], float), np.array([207, 102, 61], float); trong = np.zeros(a.shape[:2], np.uint8); cv2.fillPoly(trong, [TRONG.astype(int)], 1); trong = cv2.erode(trong, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (43, 43)))
_, nh = cv2.distanceTransformWithLabels(1 - trong, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); ys, xs = np.where(trong > 0); bang = np.zeros((nh.max() + 1, 2), int); bang[nh[ys, xs]] = np.stack([ys, xs], 1); t = bang[nh]; gan = a[t[..., 0], t[..., 1]].astype(float)
phang = np.where((np.abs(gan - KEM).sum(-1) < np.abs(gan - GACH).sum(-1))[..., None], KEM, GACH); xa = cv2.distanceTransform(1 - trong, cv2.DIST_L2, 5); lech = np.minimum(np.abs(a.astype(float) - KEM).max(-1), np.abs(a.astype(float) - GACH).max(-1)); hoa = ((a[..., 1] > 120) & (a[..., 2] < 110)) | ((a[..., 1] > a[..., 0]) & (a[..., 2] < 140)); hoa = cv2.dilate(cv2.morphologyEx(hoa.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)), np.ones((7, 7), np.uint8)) > 0
yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]]; canh = (yy > 780) & (np.abs(xx - (265 + (yy - 780) * .27)) < 32); w = np.clip(xa / 3, 0, 1); w[hoa & (xa < 22)] = 0; w[canh & (xa < 34)] = 0; w = cv2.GaussianBlur(w.astype(np.float32), (0, 0), .8)[..., None]
a = np.clip(a * (1 - w) + phang * w, 0, 255).astype(np.uint8)
b = cv2.remap(cv2.GaussianBlur(a, (0, 0), .7), (C[0] + m * np.cos(goc2)).astype(np.float32), (C[1] + m * np.sin(goc2)).astype(np.float32), cv2.INTER_CUBIC)
f = G / 'site/items/mat/vot-li-xi.webp'; f.parent.mkdir(exist_ok=True); Image.fromarray(b).save(f, quality=93, method=6); print(f.stat().st_size // 1024, 'KB')
