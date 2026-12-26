"""Kính có sẵn (mã kinh-basic): mỗi nhân vật một kiểu riêng, hợp ngoại hình (Trung yêu cầu 26/12/2026). Một mã món, không cộng chỉ số, chỉ hình là theo người. Trung chọn gọng đen mảnh, mắt kính trong.
Ảnh nhìn thẳng ở mau/deo/kinh-basic/<nhân vật>.png, hình món ở mau/trang-bi/kinh-basic/<nhân vật>.png (Gemini Pro vẽ, cắt bằng mau/kinh-basic/cat.py).
Dùng chung cho dung-do-deo.py (tranh), dung-kinh-mat.py và dung-kinh-mu.py (trong trận), dung-hinh-o.py (hình ô). Nhân vật mới: thêm hai ảnh và một dòng ở KIEU.
"""
from pathlib import Path
import numpy as np

MAU = Path(__file__).resolve().parents[2] / 'mau'
# giua: chỗ ngang tầm mắt (tỷ lệ từ đỉnh xuống). rong: bề ngang so với khoảng cách hai mắt. noi: chỗ nối càng (tỷ lệ từ đỉnh xuống).
KIEU = {
    'moon': dict(giua=.5, rong=1.78, noi=.33),
    'lyn': dict(giua=.5, rong=1.86, noi=.39),
    'lan': dict(giua=.5, rong=1.90, noi=.32),
    'camille': dict(giua=.5, rong=1.86, noi=.32),
    'truu': dict(giua=.46, rong=1.84, noi=.38),
    'kens': dict(giua=.5, rong=1.84, noi=.32),
    'minh': dict(giua=.5, rong=1.88, noi=.32),
    'su': dict(giua=.5, rong=1.84, noi=.32),
    'mrpick': dict(giua=.5, rong=1.92, noi=.18),
    'ian': dict(giua=.5, rong=1.74, noi=.32),
}
# Bốn người chưa ra mắt mượn kiểu của người khác; muốn riêng thì thêm hai ảnh rồi chuyển dòng lên KIEU.
MUON = {'serene': 'moon', 'ren': 'kens', 'marcus': 'mrpick', 'luiza': 'lyn'}
KIEU.update({k: dict(KIEU[v]) for k, v in MUON.items()})
for q in KIEU.values(): q.update(ngoai=(56, 58, 64), canh=(24, 24, 28))  # màu càng trong trận: gọng đen, mặt ngoài và cạnh


def anh(ten, ai):
    """Ảnh nhìn thẳng của món trên người này."""
    p = MAU / 'deo/kinh-basic' / f'{MUON.get(ai, ai)}.png'
    return p if ten == 'kinh-basic' and p.exists() else MAU / 'deo' / f'{ten}.png'


def dung_goc(ten, ai): return ten == 'kinh-basic' and ai in KIEU


def tach_trong(al):
    """Gọng mảnh, mắt kính trong: từ kênh trong suốt của ảnh nhìn thẳng trả về hình bao món, các đường viền tròng và các khe hở thật (giữa hai cầu gọng phi công). Đa giác theo toạ độ điểm ảnh."""
    import cv2
    ngoai = max(cv2.findContours((al > 60).astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], key=cv2.contourArea); bao = np.zeros(al.shape, np.uint8); cv2.fillPoly(bao, [ngoai], 1)
    ho = cv2.morphologyEx(((al < 200) & (cv2.erode(bao, np.ones((5, 5), np.uint8)) > 0)).astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)); tron, khe = [], []
    for c in cv2.findContours(ho, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0]:
        s = cv2.contourArea(c)
        if s > al.size * .05: tron.append(cv2.approxPolyDP(cv2.convexHull(c), .5, True)[:, 0].astype(float))
        elif s > al.size * .003: khe.append(cv2.approxPolyDP(c, .7, True)[:, 0].astype(float))
    assert len(tron) == 2, len(tron); return bao, tron, khe
