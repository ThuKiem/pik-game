"""Tranh Giải đấu 2.0. Từ thư mục gốc của kho:
  python3 mau/giai-dau-2/tach.py                     nén mọi hình trong mau/giai-dau-2 sang docs/giai-dau-2/tranh
  python3 mau/giai-dau-2/tach.py <ảnh nền hồng> <tên> [x0 y0 x1 y1]   tách nền một món mới rồi nén
Cần Pillow, numpy, opencv-python-headless."""
import importlib, sys
from pathlib import Path
import cv2, numpy as np
from PIL import Image

O = Path(__file__).resolve().parent; GOC = O.parents[1]; RA = GOC / 'docs/giai-dau-2/tranh'
NEN = np.array([217, 1, 112], np.float32)  # màu nền hồng Gemini trả về
CO = {'xuc-xac': (170, 170)}  # ô nhỏ


def tach(anh, ten, hop=None):
    sys.path.insert(0, str(GOC / 'scripts/tu-do')); mep = importlib.import_module('dung-hinh-o').mep_sach
    im = Image.open(anh).convert('RGB'); im = im.crop(hop) if hop else im
    a = np.asarray(im).astype(np.float32); vat = (np.abs(a - NEN).max(-1) >= 40).astype(np.uint8)
    n, nh, st, _ = cv2.connectedComponentsWithStats(cv2.morphologyEx(vat, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)))
    giu = [i for i in range(1, n) if st[i, 4] > 400 and st[i, 0] > 0 and st[i, 0] + st[i, 2] < a.shape[1]]  # bỏ món bên cạnh bị cắt ở mép
    c, al = mep(a, np.isin(nh, giu), 2); ys, xs = np.where(al > .04)
    r = np.dstack([np.clip(c, 0, 255), al * 255])[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    Image.fromarray(np.clip(r + .5, 0, 255).astype(np.uint8)).save(O / f'{ten}.webp', quality=94, method=6)


def nen():
    RA.mkdir(exist_ok=True)
    for f in sorted(O.glob('*.webp')):
        im = Image.open(f); nho = im.mode == 'RGBA'
        if nho: im.thumbnail(CO.get(f.stem, (400, 480) if f.stem.startswith('cup-') else (400, 360)), Image.LANCZOS)
        im.save(RA / f.name, quality=86 if nho else 79, method=6); print(f.stem, im.size, (RA / f.name).stat().st_size // 1024, 'KB')


if len(sys.argv) > 2: tach(sys.argv[1], sys.argv[2], tuple(map(int, sys.argv[3:7])) if len(sys.argv) > 6 else None)
nen()
