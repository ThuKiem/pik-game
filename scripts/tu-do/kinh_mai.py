"""Kính Cánh Mai: chọn ảnh nhìn thẳng theo người và tách gọng với tròng. Dùng chung cho dung-do-deo.py (tranh), dung-kinh-mat.py và dung-kinh-mu.py (trong trận). Ảnh do ve-kinh-mai.py vẽ."""
from pathlib import Path
import cv2, numpy as np
import kinh_basic

MAU = Path(__file__).resolve().parents[2] / 'mau/deo'
NU = ('moon', 'lyn', 'lan', 'camille', 'ian', 'serene', 'luiza')  # dáng nữ: cánh mai hơi vểnh
RIENG = {'su': '-su', 'lyn': '-lyn'}  # mắt to: tròng cao hơn


def anh(ten, ai): return MAU / f"{ten}{RIENG.get(ai, '-nu' if ai in NU else '')}.png" if ten == 'kinh-canh-mai' else kinh_basic.anh(ten, ai)  # món khác: kinh_basic lo


def tron_trong(ten): return ten == 'kinh-canh-mai'  # gọng mảnh, tròng trong một phần: dựng tròng thành lớp riêng để còn thấy mắt


def tach_trong(al):
    """Từ kênh trong suốt của ảnh nhìn thẳng: hình bao món và hai đa giác tròng, theo toạ độ điểm ảnh."""
    ngoai = max(cv2.findContours((al > 60).astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], key=cv2.contourArea); bao = np.zeros(al.shape, np.uint8); cv2.fillPoly(bao, [ngoai], 1)
    ho = cv2.morphologyEx(((al < 200) & (cv2.erode(bao, np.ones((5, 5), np.uint8)) > 0)).astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    tron = [cv2.approxPolyDP(cv2.convexHull(c), .5, True)[:, 0].astype(float) for c in cv2.findContours(ho, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0] if cv2.contourArea(c) > al.size * .05]
    assert len(tron) == 2, len(tron); return bao, tron, []
