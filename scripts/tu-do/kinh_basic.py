"""Kính có sẵn (mã kinh-basic): mỗi nhân vật một kiểu riêng, hợp ngoại hình (Trung yêu cầu 26/12/2026). Một mã món, không cộng chỉ số, chỉ hình là theo người.
Ảnh nhìn thẳng ở mau/deo/kinh-basic/<nhân vật>.png, hình món ở mau/trang-bi/kinh-basic/<nhân vật>.png (Gemini Pro vẽ, cắt bằng mau/kinh-basic/cat.py).
Dùng chung cho dung-do-deo.py (tranh), dung-kinh-mat.py và dung-kinh-mu.py (trong trận), dung-hinh-o.py (hình ô). Nhân vật mới: thêm hai ảnh và một dòng ở KIEU.
"""
from pathlib import Path
import numpy as np

MAU = Path(__file__).resolve().parents[2] / 'mau'
# giua: chỗ ngang tầm mắt (tỷ lệ từ đỉnh xuống). rong: bề ngang so với khoảng cách hai mắt. noi: chỗ nối càng (tỷ lệ từ đỉnh xuống). ngoai, canh: màu càng mặt ngoài và cạnh.
KIEU = {
    'moon': dict(giua=.5, rong=1.78, noi=.33, ngoai=(214, 158, 92), canh=(120, 72, 34)),
    'lyn': dict(giua=.5, rong=1.68, noi=.39, ngoai=(140, 196, 172), canh=(52, 98, 84)),
    'lan': dict(giua=.5, rong=1.90, noi=.32, ngoai=(140, 108, 160), canh=(72, 46, 92)),
    'camille': dict(giua=.5, rong=1.86, noi=.32, ngoai=(224, 184, 136), canh=(134, 92, 54)),
    'truu': dict(giua=.46, rong=1.84, noi=.38, ngoai=(140, 126, 128), canh=(66, 52, 56)),
    'kens': dict(giua=.5, rong=1.84, noi=.32, ngoai=(84, 120, 200), canh=(34, 54, 118)),
    'minh': dict(giua=.5, rong=1.88, noi=.32, ngoai=(108, 124, 76), canh=(48, 58, 30)),
    'su': dict(giua=.5, rong=1.66, noi=.32, ngoai=(222, 150, 86), canh=(132, 74, 32)),
    'mrpick': dict(giua=.5, rong=1.92, noi=.18, ngoai=(60, 68, 80), canh=(30, 34, 42)),
    'ian': dict(giua=.5, rong=1.74, noi=.32, ngoai=(52, 76, 112), canh=(24, 36, 60)),
}


def anh(ten, ai):
    """Ảnh nhìn thẳng của món trên người này."""
    p = MAU / 'deo/kinh-basic' / f'{ai}.png'
    return p if ten == 'kinh-basic' and p.exists() else MAU / 'deo' / f'{ten}.png'


def dung_goc(ten, ai): return ten == 'kinh-basic' and ai in KIEU


def tach_trong(al):
    """Gọng mảnh, tròng trong: từ kênh trong suốt của ảnh nhìn thẳng trả về hình bao món và các đường viền tròng (đa giác, toạ độ điểm ảnh). Món tròng đặc thì không có đường nào."""
    import cv2
    bao = (al > 60).astype(np.uint8); bao = cv2.morphologyEx(bao, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8)); tr = ((al > 60) & (al < 232)).astype(np.uint8); tr = cv2.morphologyEx(tr, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
    ds = [cv2.convexHull(c) for c in cv2.findContours(tr, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0] if cv2.contourArea(c) > al.size * .05]
    return bao, [cv2.approxPolyDP(c, .5, True)[:, 0].astype(float) for c in ds]
