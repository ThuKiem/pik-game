"""Hình ô vẽ tay theo tranh sảnh: dây buộc tóc của Hân, vớ kèm ống chân của Ren, gọng kính của Mr.Pick, kính râm của Lan. Ra: site/items/o/. Dùng: python3 scripts/bo-goc/mu_kinh.py (chạy sau hinh_o.py)"""
import cairocffi as cr, numpy as np
from PIL import Image
from hinh_o import SITE, luu
NET = (.15, .13, .19)


def nen(w, h): s = cr.ImageSurface(cr.FORMAT_ARGB32, w, h); g = cr.Context(s); g.set_line_join(cr.LINE_JOIN_ROUND); g.set_line_cap(cr.LINE_CAP_ROUND); return s, g
def anh(s): a = np.frombuffer(s.get_data(), np.uint8).reshape(s.get_height(), s.get_width(), 4)[..., [2, 1, 0, 3]].astype(np.float32); a[..., :3] /= np.maximum(a[..., 3:] / 255, .004); return Image.fromarray(a.clip(0, 255).astype(np.uint8))
rgb = lambda h, f=1.: tuple(min(1, int(h[i:i + 2], 16) / 255 * f) for i in (1, 3, 5))


def buoc_toc():  # hai vòng vải xanh bạc hà có nếp nhún
    s, g = nen(1000, 620)
    for cx, cy, q in ((290, 250, -.22), (700, 360, .18)):
        g.save(); g.translate(cx, cy); g.rotate(q); n = 11; R = lambda a, r, k: ((r + k * np.cos(a * n)) * np.cos(a), (r + k * np.cos(a * n)) * np.sin(a) * .74); vong = np.linspace(0, 2 * np.pi, 361)
        g.set_fill_rule(cr.FILL_RULE_EVEN_ODD); [g.line_to(*R(a, 216, 10)) for a in vong]; g.close_path(); g.new_sub_path(); [g.line_to(*R(a, 92, -7)) for a in vong]; g.close_path(); l = cr.LinearGradient(-60, -170, 60, 170); [l.add_color_stop_rgb(p, *rgb('#84d6bd', f)) for p, f in ((0, 1.13), (.45, 1), (1, .74))]; g.set_source(l); g.fill_preserve(); g.set_source_rgb(*NET); g.set_line_width(15); g.stroke()
        for i in range(n * 2):
            a = (i + .5) / (n * 2) * 2 * np.pi; r0, r1 = (108, 150) if i % 2 else (158, 202); x0, y0 = R(a, r0, 0); x1, y1 = R(a + .06, r1, 0); g.move_to(x0, y0); g.line_to(x1, y1); g.set_source_rgba(.10, .33, .30, .55); g.set_line_width(7); g.stroke()
        g.restore()
    luu('mu-basic-lyn', anh(s), (360, 270))


def kinh_gong():  # gọng mảnh, tròng trong
    s, g = nen(1100, 420); hop = lambda x, y, w, h, r: (g.new_sub_path(), g.arc(x + w - r, y + r, r, -np.pi / 2, 0), g.arc(x + w - r * 1.3, y + h - r * 1.3, r * 1.3, 0, np.pi / 2), g.arc(x + r * 1.3, y + h - r * 1.3, r * 1.3, np.pi / 2, np.pi), g.arc(x + r, y + r, r, np.pi, 1.5 * np.pi), g.close_path())
    for x in (120, 590):
        hop(x, 90, 390, 230, 46); l = cr.LinearGradient(x, 90, x + 390, 320); [l.add_color_stop_rgba(p, .80, .90, .96, o) for p, o in ((0, .62), (.35, .30), (.5, .72), (.62, .28), (1, .5))]; g.set_source(l); g.fill_preserve(); g.set_source_rgb(.17, .18, .22); g.set_line_width(25); g.stroke(); g.move_to(x + 40, 92); g.line_to(x + 350, 92); g.set_line_width(33); g.stroke()
    g.set_source_rgb(.17, .18, .22); g.set_line_width(24); g.move_to(510, 150); g.curve_to(530, 118, 570, 118, 590, 150); g.stroke()
    for a, b in ((118, 40), (982, 1060)): g.move_to(a, 128); g.line_to(b, 104); g.set_line_width(28); g.stroke()
    luu('kinh-basic-mrpick', anh(s))


def kinh_lan():  # kính râm gọng sẫm, tròng nâu khói như cặp gài trên mũ
    a = np.asarray(Image.open(SITE / 'items/o/kinh-basic.webp').convert('RGBA')).astype(np.float32); c = a[..., :3]; L = c.mean(-1, keepdims=True); xanh = np.clip((c[..., 2:] - c[..., :1] - 14) / 30, 0, 1); o = L * np.float32([1.04, .92, .93]) * .9 * xanh + c * np.float32([1.05, .94, .98]) * (1 - xanh); luu('kinh-basic-lan', Image.fromarray(np.dstack([o.clip(0, 255), a[..., 3]]).astype(np.uint8)))


def ong_chan():  # ống chân xanh tím bên phải của Ren
    v = Image.open(SITE / 'items/o/vo-basic-su.webp').convert('RGBA'); v = v.resize((v.width * 2, v.height * 2), Image.LANCZOS); s, g = nen(260, 600)
    g.move_to(34, 40); g.curve_to(90, 18, 170, 18, 226, 40); g.curve_to(238, 200, 216, 380, 200, 560); g.curve_to(160, 580, 100, 580, 60, 560); g.curve_to(46, 380, 22, 200, 34, 40); g.close_path(); l = cr.LinearGradient(20, 0, 240, 0); [l.add_color_stop_rgb(p, *rgb('#3d3b6b', f)) for p, f in ((0, .95), (.35, 1.28), (.7, 1), (1, .7))]; g.set_source(l); g.fill_preserve(); g.set_source_rgb(*NET); g.set_line_width(12); g.stroke()
    for y in (78, 526): g.move_to(36 if y < 99 else 58, y - 10); g.curve_to(90, y + 10, 170, y + 10, 226 if y < 99 else 202, y - 10); g.set_source_rgba(.1, .09, .2, .8); g.set_line_width(6); g.stroke()
    B = Image.new('RGBA', (v.width + 290, max(v.height, 600))); B.alpha_composite(anh(s), (0, B.height - 600)); B.alpha_composite(v, (280, B.height - v.height)); luu('vo-basic-ren', B)


if __name__ == '__main__': buoc_toc(); kinh_gong(); kinh_lan(); ong_chan()
