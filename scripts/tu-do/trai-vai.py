"""Trải hình vớ, băng tay vẽ nhìn thẳng (mau/deo) thành tấm vải phẳng để cuốn quanh chân tay trong trận (boc-da-3d.mjs), nên đồ trong trận đúng là món trên tranh.
Mỗi tấm là nửa vòng phía trước; nửa kia game lấy đối xứng. Ra: site/items/deo/<mã>.webp. Dùng: python3 scripts/tu-do/trai-vai.py [mã...]
"""
import sys
from pathlib import Path
import cv2, numpy as np
from PIL import Image
GOC = Path(__file__).resolve().parents[2]; MAU, RA = GOC / 'mau/deo', GOC / 'site/items/deo'
GOC_NHIN = np.radians(76)  # bỏ hai mép sát biên, nơi hình có nét viền
KHONG_MIENG = {'bang-tran'}  # ống dài vẽ không thấy miệng


def trai(ma):
    a = np.asarray(Image.open(MAU / f'{ma}.png').convert('RGBA')).astype(np.float32); H, W = a.shape[:2]; dac = a[..., 3] > 128; vo = ma.startswith('vo-') or ma == 'mu-song-bien'
    a[..., :3] = cv2.inpaint(a[..., :3].astype(np.uint8), (~dac).astype(np.uint8), 5, cv2.INPAINT_TELEA)
    hang = np.arange(H); co = dac.sum(1) > W * .3; trai_ = np.array([np.argmax(d) if c else 0 for d, c in zip(dac, co)], np.float32); phai = np.array([W - 1 - np.argmax(d[::-1]) if c else W - 1 for d, c in zip(dac, co)], np.float32)
    giua = slice(int(H * .15), int(H * .9)); k = np.polyfit(hang[giua], trai_[giua], 4 if vo else 2); t_ = np.clip(np.polyval(k, hang), 0, W); k = np.polyfit(hang[giua], phai[giua], 4 if vo else 2); p_ = np.clip(np.polyval(k, hang), 0, W - 1)
    w, h = 256, {True: 384, False: 200}[vo or ma in KHONG_MIENG]; g = (np.arange(w) + .5) / w * 2 - 1; th = g * (GOC_NHIN if not vo or trai_[H // 2] < 2 else np.radians(68)); cos = np.cos(th); X = np.zeros((h, w), np.float32); Y = np.zeros((h, w), np.float32)
    cot = np.clip(W / 2 + W / 2 * np.sin(th) * .97, 0, W - 1).astype(int); day = np.array([H - 1 - np.argmax(dac[::-1, c]) for c in cot], np.float32); day = np.polyval(np.polyfit(g, day, 4), g) - H * (.004 if vo else .022)
    if vo or ma in KHONG_MIENG:  # ống vẽ thẳng: mép trên, mép dưới nằm ngang
        g0, g1 = np.argmax(dac[:, W // 2]), H - 1 - np.argmax(dac[::-1, W // 2]); le = .004 if a[:4].mean() and trai_[H // 2] < 2 else .018; dinh, day = np.full(w, g0 + H * le), np.full(w, g1 - H * le)
    else: dinh = 282 * (.115 + .115 * cos)
    for j in range(w):
        y = dinh[j] + (np.arange(h) + .5) / h * (day[j] - dinh[j]); Y[:, j] = y; l, r = np.interp(y, hang, t_), np.interp(y, hang, p_); X[:, j] = (l + r) / 2 + (r - l) / 2 * np.sin(th[j])
    o = cv2.remap(a[..., :3], X, Y, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    # bớt bóng khối vẽ sẵn ở hai bên: game tự đánh bóng
    s = cv2.GaussianBlur(np.median(o.mean(-1), 0)[None], (0, 0), 14)[0]; o *= np.clip(np.median(s) / np.maximum(s, 1), .85, 1.35)[None, :, None]
    RA.mkdir(exist_ok=True); Image.fromarray(np.clip(o, 0, 255).astype(np.uint8)).save(RA / f'{ma}.webp', quality=88, method=6); return o


if __name__ == '__main__':
    ds = sys.argv[1:] or [p.stem for p in sorted(MAU.glob('*.png')) if (p.stem.startswith(('vo-', 'bang-', 'khan-')) or p.stem == 'mu-song-bien') and p.stem not in ('bang-suong-nui', 'bang-canh-mai')]  # hai băng tay này có tấm vải vẽ riêng: dung-do-suong-nui.py, dung-do-canh-mai.py
    for m in ds: trai(m)
    print(len(ds), 'tấm vải,', sum(p.stat().st_size for p in RA.glob('*.webp')) // 1024, 'KB')
