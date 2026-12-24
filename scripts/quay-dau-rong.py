"""Cầu Rồng ở tranh Đà Nẵng góc Sau lưng (ngang): bỏ con rồng quay phải, ghép con rồng quay trái của góc Sát người (ngang), cùng nét vẽ, cùng cỡ mặt cầu.
Trời mây, dừa, mái lá và mặt cầu giữ nguyên; rồng mới nằm sau tán dừa.
Chạy một lần: python3 scripts/quay-dau-rong.py <back-ngang gốc.webp> <close-ngang.webp> <ra.png>, rồi nen-tranh.py. Cần: pip install opencv-python-headless numpy
"""
import sys
import cv2
import numpy as np

back = cv2.imread(sys.argv[1]).astype(np.float32); close = cv2.imread(sys.argv[2]).astype(np.float32)
X0, Y0, X1, Y1 = 1960, 60, 2860, 260          # vùng cầu trong tranh back
CX, CY = 1820, 60                             # góc vùng cầu trong tranh close (780 x 200)
DX = 2088 - (CX + 37)                         # mõm rồng đặt ngay sau tán dừa bên trái
A = back[Y0:Y1, X0:X1].copy(); H, W = A.shape[:2]


def noi(diem, x):  # mép trên mặt cầu, nội suy theo cột
    return np.interp(x, [p[0] for p in diem], [p[1] for p in diem])


CAU_BACK = [(1960, 217), (2050, 214), (2130, 213), (2255, 212), (2340, 212), (2430, 214), (2502, 216), (2602, 223), (2690, 229), (2800, 238)]
CAU_CLOSE = [(1820, 196), (1900, 194), (2130, 194), (2240, 198), (2330, 203), (2460, 212), (2600, 225)]
sat = lambda im: im[..., 2] - im[..., 0]      # đỏ trừ lam: vàng và nét nâu cao, trời mây gần 0
xs = np.arange(X0, X1); cau = noi(CAU_BACK, xs) - Y0; yy = np.arange(H)[:, None]
tren = yy < cau[None] + 1

# 1. Xóa rồng cũ: điểm vàng và dây văng trên mặt cầu, lấp bằng màu trời quanh đó (không lấy màu lá)
b, g, r = [A[..., i] for i in range(3)]; sang = A.mean(2)
la = ((g - np.maximum(r, b) > 6) | (sang < 105)) & (sat(A) < 60)
xanh = cv2.morphologyEx((g - np.maximum(r, b) > 6).astype(np.uint8), cv2.MORPH_OPEN, np.ones((2, 2), np.uint8))
n, nhan, tk, _ = cv2.connectedComponentsWithStats(xanh, connectivity=8)
xanh = np.isin(nhan, [i for i in range(1, n) if tk[i, 4] > 40]).astype(np.uint8)
la &= cv2.dilate(xanh, np.ones((5, 5), np.uint8)) > 0   # nét viền tối chỉ là lá khi nằm sát phần xanh
vung_la = np.zeros((H, W), bool)              # chỉ ba cụm dừa mới là lá
vung_la[:, :2085 - X0] = True; vung_la[186 - Y0:, 2432 - X0:2550 - X0] = True; vung_la[174 - Y0:, 2690 - X0:] = True
la &= vung_la
nhamla = np.zeros((H, W), np.uint8)           # nét sống lưng rồng cũ chạm tán dừa bên trái, không phải lá
cv2.fillPoly(nhamla, [np.int32([(2036, 148), (2036, 139), (2056, 132), (2058, 126), (2058, 120), (2085, 112), (2085, 165), (2064, 157), (2047, 150)]) - [X0, Y0]], 1)
la &= (nhamla == 0) & ~((sat(A) > 14) & (g - r < 11) & (r > 95))
vang = sat(A) > 14
vung_rong = np.zeros((H, W), bool); vung_rong[:, 2000 - X0:2572 - X0] = True
vang &= vung_rong
day = np.zeros((H, W), bool)
bh = cv2.morphologyEx(sang.astype(np.uint8), cv2.MORPH_BLACKHAT, np.ones((1, 9), np.uint8)) > 7
for x0, x1, y0 in ((2030, 2245, 118), (2280, 2415, 150)): day[y0 - Y0:, x0 - X0:x1 - X0] = bh[y0 - Y0:, x0 - X0:x1 - X0]
k = lambda n: np.ones((n, n), np.uint8)
xoa = (cv2.dilate(vang.astype(np.uint8), k(11)) > 0) | (cv2.dilate(day.astype(np.uint8), k(5)) > 0)
la_day = la
tren_xoa = yy < cau[None] - 1
xoa &= tren_xoa & ~la_day
biet = ~xoa & (yy < cau[None] - 5) & ~(cv2.dilate(la.astype(np.uint8), k(5)) > 0)
nen, w = np.zeros_like(A), np.zeros((H, W), np.float32)
for s in (3, 6, 12, 24, 48):                      # gần trước, xa sau
    t = cv2.GaussianBlur(biet.astype(np.float32), (0, 0), s)
    c = cv2.GaussianBlur(A * biet[..., None], (0, 0), s) / np.maximum(t, 1e-4)[..., None]
    q = np.clip((t - .01) * 6, 0, 1) * (1 - w); nen += c * q[..., None]; w += q
nen /= np.maximum(w, 1e-4)[..., None]
nen = cv2.GaussianBlur(nen, (0, 0), 1.2)
m = cv2.GaussianBlur(xoa.astype(np.float32), (0, 0), .8)[..., None] * (tren_xoa & ~la_day)[..., None]
m = np.maximum(m, xoa[..., None])
sach = A * (1 - m) + nen * m
# trời hai bên vòm cũ lệch màu nhẹ: làm mịn dải quanh vòm trái (chỗ đó không có mây)
dai = vang & tren_xoa; dai[:, 2205 - X0:] = False
dai = cv2.GaussianBlur(cv2.dilate(dai.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (41, 41))).astype(np.float32), (0, 0), 9)
troi = ((yy < cau[None] - 5) & ~(cv2.dilate(la.astype(np.uint8), k(5)) > 0)).astype(np.float32)
min_ = cv2.GaussianBlur(sach * troi[..., None], (0, 0), 13) / np.maximum(cv2.GaussianBlur(troi, (0, 0), 13), 1e-3)[..., None]
dai = (dai * troi)[..., None]; sach = sach * (1 - dai) + min_ * dai
# mép mặt cầu: bỏ chân rồng và chân dây cũ, mỗi hàng lấy trung vị theo chiều ngang
for x in range(2040 - X0, 2700 - X0):
    for j in range(-3, 4):
        y = int(round(cau[x])) + j
        if la_day[y, x]: continue
        ds = [A[int(round(cau[u])) + j, u] for u in range(x - 45, x + 46, 2) if u >= 90 and u < W and not la[int(round(cau[u])) + j, u] and sat(A[int(round(cau[u])) + j, u]) < 12]
        if ds: sach[y, x] = np.median(ds, axis=0)

# 2. Tách rồng mới khỏi tranh close
C = close[CY:CY + 200, CX:CX + 780].copy(); hc, wc = C.shape[:2]
xc = np.arange(CX, CX + wc); cauc = noi(CAU_CLOSE, xc) - CY
for y in range(171, 184):                     # đầu lá dừa chạm chân vòm lớn: chép thân rồng ngay phía trên, dời theo độ nghiêng
    C[y - CY, 2163 - CX:2182 - CX] = close[y - 13, 2163 + 8:2182 + 8]
af = np.clip((sat(C) - 16) / 34, 0, 1); la_c = (C[..., 1] - C[..., 2] > 4)
af[la_c] = 0; af[np.arange(hc)[:, None] > cauc[None] + 1] = 0
n, nhan, tk, _ = cv2.connectedComponentsWithStats((af > .3).astype(np.uint8), connectivity=8)
giu = np.isin(nhan, [i for i in range(1, n) if tk[i, 4] > 150]); af *= cv2.dilate(giu.astype(np.uint8), k(3))
# lấy nguyên điểm ảnh kể cả nét viền: hai tranh cùng màu trời nên mép không bị quầng
mau = C; af = cv2.GaussianBlur(cv2.dilate((af > .25).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_CROSS, (3, 3))).astype(np.float32), (0, 0), .55)
af[np.arange(hc)[:, None] > cauc[None] + 1] = 0
# từng đoạn: (trái, phải trong vùng close, chỗ đặt). Vòm nhỏ sau dùng lại vòm nhỏ trước vì vòm gốc bị lá dừa che.
DOAN = [(30, 142, 30), (166, 314, 166), (322, 500, 322), (166, 314, 508)]
lop_a, lop_m = np.zeros((H, W), np.float32), np.zeros_like(A)
for t0, t1, dat in DOAN:
    for i in range(t1 - t0):
        x = CX + dat + i + DX - X0
        if not 0 <= x < W: continue
        dy = cau[x] - cauc[t0 + i]
        M = np.float32([[1, 0, 0], [0, 1, dy]])
        ca = cv2.warpAffine(af[:, t0 + i:t0 + i + 1], M, (1, H))[:, 0]; cm = cv2.warpAffine(mau[:, t0 + i:t0 + i + 1], M, (1, H), borderMode=cv2.BORDER_REPLICATE)
        lop_a[:, x] = np.maximum(lop_a[:, x], ca); lop_m[:, x] = np.where((ca > .01)[:, None], cm.reshape(H, 3), lop_m[:, x])
lop_a *= np.clip(cau[None] + 1 - yy, 0, 1)

# 3. Dây văng: kẻ lại, mảnh và đều như tranh cũ, từ mặt cầu lên tới thân rồng
ra = sach.copy(); MAU_DAY = np.float32([158, 138, 116])
for t0, t1, buoc in ((166, 314, 14.6), (322, 500, 14.6), (508, 656, 14.6)):
    giua = (t0 + t1) / 2 + CX + DX - X0
    for j in range(-8, 9):
        x = giua + j * buoc; xi = int(round(x))
        cot = np.where(lop_a[:, xi] > .6)[0]
        if not len(cot) or abs(x - giua) > (t1 - t0) / 2 - 12: continue
        day_vom = cot.max()
        if cau[xi] - day_vom < 7: continue
        for xx in (int(np.floor(x)), int(np.floor(x)) + 1):
            p = max(0, 1 - abs(xx - x)) * .95
            ra[day_vom - 1:int(cau[xi]) + 1, xx] = ra[day_vom - 1:int(cau[xi]) + 1, xx] * (1 - p) + MAU_DAY * p
ra = ra * (1 - lop_a[..., None]) + lop_m * lop_a[..., None]
truoc = cv2.GaussianBlur((la_day & (yy >= 0)).astype(np.float32), (0, 0), .6)[..., None]
truoc = np.where(la_day[..., None], 1, truoc * (vung_la[..., None]))
ra = ra * (1 - truoc) + np.where((xoa & (sat(A) > 14))[..., None], sach, A) * truoc
ra = np.where((~tren)[..., None], A, ra)
back[Y0:Y1, X0:X1] = ra
cv2.imwrite(sys.argv[3], np.clip(back, 0, 255).astype(np.uint8))
