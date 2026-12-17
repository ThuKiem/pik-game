"""Tạo biểu tượng và màn chờ (splash) cho bản Android/iOS từ site/icons.
Chạy lại sau khi đổi biểu tượng: python3 app/scripts/tao-anh.py (từ gốc kho).
Biểu tượng iOS cần ảnh 1024 px; hiện chỉ có 512 px nên phải phóng to (xem docs/capacitor.md)."""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
ICONS = ROOT / 'site' / 'icons'
RES = ROOT / 'app' / 'android' / 'app' / 'src' / 'main' / 'res'
IOS = ROOT / 'app' / 'ios' / 'App' / 'App' / 'Assets.xcassets'
BG = (0x1f, 0x2a, 0x44)  # background_color trong manifest.webmanifest

full = Image.open(ICONS / 'icon-maskable-512.png').convert('RGBA')  # tràn viền, chữ nằm trong vùng an toàn
plain = Image.open(ICONS / 'icon-512.png').convert('RGBA')

def fit(im, n):
    return im.resize((n, n), Image.LANCZOS)

def round_mask(im):
    m = Image.new('L', im.size, 0)
    ImageDraw.Draw(m).ellipse((0, 0, im.size[0] - 1, im.size[1] - 1), fill=255)
    out = Image.new('RGBA', im.size, (0, 0, 0, 0))
    out.paste(im, (0, 0), m)
    return out

# Android: biểu tượng thường, tròn, và lớp trước của biểu tượng thích ứng (108dp, phần thấy được 72dp ở giữa).
for d, scale in {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}.items():
    n, fg = round(48 * scale), round(108 * scale)
    fit(plain, n).save(RES / f'mipmap-{d}' / 'ic_launcher.png')
    round_mask(fit(full, n)).save(RES / f'mipmap-{d}' / 'ic_launcher_round.png')
    # vùng an toàn của ảnh maskable (80%) phải nằm gọn trong phần thấy được 72dp: ảnh rộng 90dp giữa khung 108dp
    canvas = Image.new('RGBA', (fg, fg), (0, 0, 0, 0))
    k = round(fg * 90 / 108)
    canvas.paste(fit(full, k), ((fg - k) // 2, (fg - k) // 2))
    canvas.save(RES / f'mipmap-{d}' / 'ic_launcher_foreground.png')
# nền của biểu tượng thích ứng: màu cam ở mép dưới ảnh maskable
r, g, b, _ = full.getpixel((256, 505))
(RES / 'values' / 'ic_launcher_background.xml').write_text(
    '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#%02X%02X%02X</color>\n</resources>\n' % (r, g, b))

def splash(w, h):
    im = Image.new('RGB', (w, h), BG)
    n = round(min(w, h) * 0.32)
    ic = fit(plain, n)
    im.paste(ic, ((w - n) // 2, (h - n) // 2), ic)
    return im

for p in RES.glob('drawable*/splash.png'):
    w, h = Image.open(p).size
    splash(w, h).save(p, optimize=True)
for p in (IOS / 'Splash.imageset').glob('*.png'):
    splash(2732, 2732).save(p, optimize=True)
# iOS: 1024 px, không trong suốt
fit(full, 1024).convert('RGB').save(IOS / 'AppIcon.appiconset' / 'AppIcon-512@2x.png')
print('xong')
