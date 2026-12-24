"""Hình Bộ Basic của từng nhân vật: chỉ có quần áo, không có người, cùng nền và bệ với các bộ trong site/shop/02-trang-phuc.png.
Nguồn: mau/bo-basic/<mã>.png (nền trong). Quần áo tách từ site/full/<mã>.webp, Gemini vẽ lại nét, giữ kiểu và màu của từng người.
Ra: site/items/bo-basic-<mã>.webp, 459 x 348.  Dùng: python3 scripts/tu-do/dung-bo-basic.py [mã ...]
"""
import importlib, sys
from pathlib import Path
import cv2, numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).parent))
T = importlib.import_module('dung-hinh-trang-bi')
MAU = T.GOC / 'mau/bo-basic'


def bo(k):
    b = np.asarray(Image.open(MAU / f'{k}.png').convert('RGBA')).astype(np.float32) / 255; b = np.concatenate([b[..., :3] * b[..., 3:], b[..., 3:]], -1)
    # khung theo ô trang phục của bảng tranh: ô cao 310, tâm bệ ở 122 dưới tâm ô
    k1 = T.H / 310; f = k1 / T.K; o = T.nen()
    kem = o[4:60].reshape(-1, 3).mean(0); mep = np.minimum(np.arange(T.W0), np.arange(T.W0)[::-1]); mep = np.clip(mep / 26, 0, 1)[None, :, None]
    o = o * mep + kem * (1 - mep); bx, by = T.W / 2, T.H / 2 + 122 * k1
    n = cv2.warpAffine(o.astype(np.float32), np.float32([[f, 0, bx - T.BX * f], [0, f, by - T.BY * f]]), (T.W, T.H), flags=cv2.INTER_AREA,
                       borderMode=cv2.BORDER_CONSTANT, borderValue=tuple(map(float, kem)))
    s = min(240 * k1 / b.shape[0], 214 * k1 / b.shape[1]); b = np.clip(cv2.resize(b, None, fx=s, fy=s, interpolation=cv2.INTER_AREA), 0, 1)
    yy, xx = np.mgrid[0:T.H, 0:T.W].astype(np.float32); m = np.clip((1 - np.hypot((xx - bx) / (b.shape[1] * .3), (yy - by) / 11)) * 3, 0, 1)
    n = n * (1 - cv2.GaussianBlur(m, (0, 0), 6)[..., None] * .45 * np.array([.42, .5, .62], np.float32))
    g = np.clip(cv2.warpAffine(b, np.float32([[1, 0, bx - b.shape[1] / 2], [0, 1, by - 9 - b.shape[0]]]), (T.W, T.H)), 0, 1)
    n = n * (1 - g[..., 3:]) + g[..., :3] * 255
    Image.fromarray(np.clip(n + .5, 0, 255).astype(np.uint8)).save(T.RA / f'bo-basic-{k}.webp', quality=90, method=6)


if __name__ == '__main__':
    for k in sys.argv[1:] or sorted(p.stem for p in MAU.glob('*.png')): bo(k)
