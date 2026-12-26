"""Kính Cánh Mai (Trung yêu cầu sửa 27/12/2026): gọng nửa trên đỏ gạch có nhành mai, nửa dưới kem, tròng vàng nhạt trong thấy mắt, một bông mai ở góc gọng.
Hai dáng: nam chữ nhật bo góc, nữ (đuôi -nu) hình cánh mai hơi vểnh. Vẽ bằng véc-tơ, không cần ảnh nguồn.
Ra: mau/deo/kinh-canh-mai[-nu].png (nhìn thẳng) và site/items/o/kinh-canh-mai[-nu].webp (hình món). Cần cairocffi, shapely, opencv.
Dùng: python3 scripts/tu-do/ve-kinh-mai.py, rồi dung-do-deo.py, dung-kinh-mat.py, dung-kinh-mu.py, node scripts/tai-nguyen.mjs"""
import math
from pathlib import Path
import cairocffi as C, cv2, numpy as np
from PIL import Image
from shapely.affinity import scale, translate
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union
G = Path(__file__).resolve().parents[2]; W, H, CX, CY = 1800, 760, 900, 400
NET, GACH, GACH_S, GACH_T, KEM, KEM_T, NAU = (78, 36, 26), (207, 96, 58), (236, 142, 96), (160, 66, 40), (252, 234, 198), (224, 190, 140), (122, 66, 30)
DANG = {  # tròng bên phải tranh, so với tâm tròng; hoa: chỗ, bán kính, góc xoay; tam: nửa khoảng cách hai tâm tròng
    '': dict(tam=405, trong=[(-292, -132), (-130, -160), (110, -166), (288, -150), (334, -56), (318, 70), (232, 150), (50, 168), (-140, 152), (-258, 76), (-312, -34)], hoa=(752, -122, 84, 8)),
    '-nu': dict(tam=405, trong=[(-286, -104), (-120, -156), (90, -186), (268, -214), (360, -176), (348, -44), (262, 104), (108, 180), (-70, 182), (-226, 100), (-304, -14)], hoa=(764, -184, 104, -6)),
}

# mắt to (Su, Hân): cùng dáng, tròng cao hơn để gọng không cắt ngang mắt
for goc_, ma_, k_ in (('', '-su', 1.34), ('-nu', '-lyn', 1.24)): q_ = DANG[goc_]; DANG[ma_] = dict(tam=q_['tam'], trong=[(x, y * k_) for x, y in q_['trong']], hoa=(q_['hoa'][0], q_['hoa'][1] * k_ + 6, *q_['hoa'][2:]))


def cong(ds, kin=True, n=14):
    """Đường cong trơn qua các điểm (Catmull-Rom)."""
    p = np.array(ds, float); m = len(p); ra = []; t = np.linspace(0, 1, n, endpoint=False)[:, None]
    for i in range(m if kin else m - 1):
        a, b, c, d = (p[(i + k) % m] if kin else p[min(max(i + k, 0), m - 1)] for k in (-1, 0, 1, 2)); ra.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    return np.concatenate(ra + ([] if kin else [p[-1:]]))


class But:
    def __init__(s, w, h): s.f = C.ImageSurface(C.FORMAT_ARGB32, w, h); s.c = C.Context(s.f); s.c.set_line_join(C.LINE_JOIN_ROUND); s.c.set_line_cap(C.LINE_CAP_ROUND)
    def duong(s, g):
        for q in getattr(g, 'geoms', [g]):
            for r in [q.exterior, *q.interiors]:
                s.c.new_sub_path(); [s.c.line_to(*p) for p in r.coords]; s.c.close_path()
    def nguon(s, m, a=1.): s.c.set_source_rgba(*(v / 255 for v in m), a) if not isinstance(m, C.Pattern) else s.c.set_source(m)
    def to(s, g, m, a=1.):
        if g.is_empty: return
        s.c.set_fill_rule(C.FILL_RULE_EVEN_ODD); s.duong(g); s.nguon(m, a); s.c.fill()
    def net(s, ds, r, m, a=1.): s.c.new_path(); [s.c.line_to(*p) for p in ds]; s.nguon(m, a); s.c.set_line_width(r); s.c.stroke()
    def anh(s): s.f.flush(); a = np.frombuffer(s.f.get_data(), np.uint8).reshape(s.f.get_height(), -1, 4).astype(np.float32); al = a[..., 3:]; return np.dstack([np.where(al > 0, a[..., :3] * 255 / np.maximum(al, 1), 0)[..., ::-1], al])


def doc_(y0, y1, *m): g = C.LinearGradient(0, y0, 0, y1); [g.add_color_stop_rgba(t, *(v / 255 for v in c), a) for t, c, a in m]; return g


def hoa(b, x, y, r, xoay):
    """Bông mai năm cánh, đầu cánh khuyết nhẹ, vàng tươi ngày Tết."""
    canh = Polygon(cong([(0, -.06), (.20, -.26), (.45, -.55), (.46, -.82), (.26, -1.0), (0, -.99), (-.26, -1.0), (-.46, -.82), (-.45, -.55), (-.20, -.26)])); bien = []
    for i in range(5):
        a = math.radians(xoay + 72 * i); co, si = math.cos(a), math.sin(a); bien.append((Polygon([(x + r * (u * co - v * si), y + r * (u * si + v * co)) for u, v in canh.exterior.coords]), co, si))
    b.to(unary_union([g for g, *_ in bien]).buffer(r * .085), NET)
    for g, co, si in bien:
        m = C.RadialGradient(x, y, 0, x, y, r * 1.02); [m.add_color_stop_rgb(t, *(v / 255 for v in c)) for t, c in ((0, (240, 150, 26)), (.42, (255, 200, 40)), (1, (255, 230, 96)))]
        b.to(g, m); b.c.new_path(); b.duong(g); b.nguon((190, 108, 22)); b.c.set_line_width(r * .045); b.c.stroke()
        b.net([(x + r * (-u * si), y + r * (u * co)) for u in (-.36, -.70)], r * .03, (232, 150, 30))
    for i in range(10):
        a = math.radians(xoay + 36 * i + 18); d = r * (.40 if i % 2 else .32); q = (x + d * math.sin(a), y - d * math.cos(a)); b.net([(x, y), q], r * .035, (176, 84, 24)); b.to(Point(q).buffer(r * .058), (150, 62, 22))
    b.to(Point(x, y).buffer(r * .13), (196, 96, 26))


def nu_hoa(b, x, y, r, a):
    g = scale(Point(0, 0).buffer(r), .78, 1.1); co, si = math.cos(math.radians(a)), math.sin(math.radians(a)); g = Polygon([(x + u * co - v * si, y + u * si + v * co) for u, v in g.exterior.coords]); b.to(g.buffer(r * .24), NET); b.to(g, (255, 212, 60)); b.to(translate(g, -r * .2, -r * .25).intersection(g).buffer(-r * .25), (255, 238, 150))


def thang(duoi):
    """Kính nhìn thẳng. Trả về ảnh RGBA (tròng trong một phần)."""
    q = DANG[duoi]; b = But(W, H); phai = Polygon(cong(q['trong'])); trong = [translate(scale(phai, s, 1, origin=(0, 0)), CX + s * q['tam'], CY) for s in (-1, 1)]
    vanh = [unary_union([t.buffer(27), translate(t, 0, -26).buffer(35)]) for t in trong]; trong_ = unary_union(trong)
    mep = q['tam'] - 300; cau = LineString(cong([(CX - mep - 14, CY - 74), (CX - mep * .45, CY - 122), (CX + mep * .45, CY - 122), (CX + mep + 14, CY - 74)], False)).buffer(27)
    yb = q['hoa'][1] + 26; tai = [LineString([(CX + s * (q['tam'] + 300), CY + yb), (CX + s * 772, CY + yb)]).buffer(30) for s in (-1, 1)]
    gong = unary_union([*vanh, cau, *tai]).buffer(6).buffer(-6); mat = gong.difference(trong_)
    # đệm mũi
    for s in (-1, 1): d = LineString(cong([(CX + s * (mep - 12), CY - 20), (CX + s * (mep - 34), CY + 40), (CX + s * (mep - 8), CY + 100)], False)).buffer(15).difference(trong_); b.to(d.buffer(7).difference(trong_), NET, .9); b.to(d, KEM)
    # tròng: vàng nhạt, trên đậm hơn dưới, hai vệt sáng
    tr = trong_.buffer(6); b.to(tr, doc_(CY - 230, CY + 220, (0, (240, 146, 10), .30), (.5, (255, 178, 20), .19), (1, (255, 200, 50), .13)))
    for t in trong:
        x0 = t.bounds[0]; k = box(x0, CY - 300, x0 + 90, CY + 300); v = lambda a, r: Polygon([(x0 + a, CY - 260), (x0 + a + r, CY - 260), (x0 + a + r - 210, CY + 240), (x0 + a - 210, CY + 240)]).intersection(t.buffer(-12)); b.to(v(300, 74), (255, 255, 246), .24); b.to(v(408, 24), (255, 255, 246), .20)
    # gọng: nét, nửa dưới kem, nửa trên đỏ gạch; mép giao chạy chéo xuống phía mũi
    b.to(mat.buffer(8).difference(trong_.buffer(-5)), NET); b.to(mat, doc_(CY, CY + 260, (0, KEM, 1), (1, KEM_T, 1)))
    ngan = Polygon([(0, 0), (W, 0), (W, CY - 10), (CX + q['tam'] + 200, CY - 10), (CX + mep, CY + 26), (CX - mep, CY + 26), (CX - q['tam'] - 200, CY - 10), (0, CY - 10)]); tren = mat.intersection(ngan)
    b.to(tren.buffer(5).intersection(mat), NET); b.to(tren, doc_(CY - 290, CY, (0, GACH_S, 1), (.30, GACH, 1), (1, GACH_T, 1)))
    b.to(tren.buffer(-7).difference(translate(tren.buffer(-7), 0, 9)).buffer(.5), (255, 196, 150), .75)
    # nhành mai vàng nâu chạy trên thanh gọng phía có hoa, kèm nụ
    tx, ty_ = q['trong'][3], q['trong'][1]; x, y, r, g = q['hoa']; hx = lambda u, d=0: (CX + q['tam'] + u, CY + np.interp(u, [p[0] for p in q['trong'][0:4]], [p[1] for p in q['trong'][0:4]]) - 30 + d)
    n = cong([hx(300, 4), hx(190, -5), hx(80, 5), hx(-40, -3)], False); b.net(n, 13, NET); b.net(n, 7, (232, 178, 86))
    for u, d, k in ((150, -14, 30), (40, -12, -24)): p = hx(u, d); nu_hoa(b, *p, 15, k)
    hoa(b, CX + x, CY + y, r, g); return b.anh()


def cheo(a, duoi):
    """Hình món nhìn chếch: uốn tấm nhìn thẳng theo mặt cong rồi thêm hai càng."""
    q = DANG[duoi]; th, ph, c = math.radians(-34), math.radians(10), .00028; WW, HH, OX, OY = 2500, 1300, 900, 760
    chieu = lambda x, y, z: (OX + x * math.cos(th) + z * math.sin(th), OY + y * math.cos(ph) + (x * math.sin(-th) * -1 + z * math.cos(th)) * math.sin(ph))
    x = np.linspace(-CX, W - CX, 3000); X, _ = chieu(x, 0, -c * x * x); u = np.interp(np.arange(WW), X, x, left=9e3, right=9e3); _, Y0 = chieu(u, 0, -c * u * u); yy = (np.arange(HH)[:, None] - Y0[None]) / math.cos(ph)
    p = np.dstack([a[..., :3] * a[..., 3:] / 255, a[..., 3]]); mat = cv2.remap(p, np.broadcast_to((u + CX)[None], (HH, WW)).astype(np.float32), (yy + CY).astype(np.float32), cv2.INTER_CUBIC, borderValue=0).clip(0, 255)
    def cang(s, ra):
        b = But(WW, HH); xh, yh = s * 780, q['hoa'][1] + 26; zh = -c * xh * xh; t = np.linspace(0, 1, 60); z = zh - 900 * t; cy = yh + 120 * np.clip((t - .72) / .28, 0, 1) ** 1.6; hw = np.interp(t, [0, .12, .55, .75, 1], [34, 40, 30, 25, 19]); xx = xh - s * 60 * t ** 2
        tr, du = np.stack(chieu(xx, cy - hw, z), 1), np.stack(chieu(xx, cy + hw, z), 1); g = Polygon(np.concatenate([tr, du[::-1]])).buffer(0).buffer(9).buffer(-3); b.to(g.buffer(8), NET)
        lop = GACH if ra else GACH_T; b.to(g, lop); m = slice(0, 34); k = Polygon(np.concatenate([tr[m], du[m][::-1]])).buffer(0); k = k.buffer(-7); b.to(k.buffer(3), NAU); b.to(k, KEM if ra else KEM_T)
        if ra:
            tc = (tr + du) / 2; b.net(tc[4:30] + np.stack([np.zeros(26), 7 * np.sin(np.linspace(0, 9, 26))], 1), 7, (190, 116, 48)); [nu_hoa(b, *(tc[i] + (0, -13)), 13, 40) for i in (15, 24)]
            b.net(tr[36:58] + (0, 11), 7, GACH_S)
        o = b.anh(); return np.dstack([o[..., :3] * o[..., 3:] / 255, o[..., 3]])
    de = lambda duoi_, tren: tren + duoi_ * (1 - tren[..., 3:] / 255); o = de(de(cang(-1, False), cang(1, True)), mat); al = o[..., 3:]; o = np.dstack([np.where(al > 0, o[..., :3] * 255 / np.maximum(al, 1), 0), al]); ys, xs = np.where(al[..., 0] > 8); return o[ys.min() - 4:ys.max() + 5, xs.min() - 4:xs.max() + 5]


if __name__ == '__main__':
    for duoi in DANG:
        a = thang(duoi); ys, xs = np.where(a[..., 3] > 8); x0 = min(xs.min(), W - 1 - xs.max()) - 2; c = a[ys.min() - 2:ys.max() + 3, x0:W - x0]; P = lambda z: Image.fromarray(np.clip(z + .5, 0, 255).astype(np.uint8))
        im = P(c); im.resize((900, round(900 * im.height / im.width)), Image.LANCZOS).save(G / f'mau/deo/kinh-canh-mai{duoi}.png'); print(duoi or 'nam', im.size)
        if duoi in ('-su', '-lyn'): continue   # hình món dùng chung hai dáng nam, nữ
        m = P(cheo(a, duoi)); m.thumbnail((1200, 900), Image.LANCZOS); m = m.crop(m.getbbox()); m.thumbnail((330, 270), Image.LANCZOS); m.save(G / f'site/items/o/kinh-canh-mai{duoi}.webp', quality=92, method=6)
