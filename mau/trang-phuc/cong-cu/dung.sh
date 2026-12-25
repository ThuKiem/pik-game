#!/bin/sh
# Dựng lại mau/trang-phuc/mon từ bảy tờ Gemini ở to/. Cần: pip install pillow numpy opencv-python-headless scikit-image
# Dùng: sh mau/trang-phuc/cong-cu/dung.sh [thư mục ra, mặc định mau/trang-phuc/mon]
set -e
C=$(cd "$(dirname "$0")" && pwd); export GOC=$(cd "$C/../../.." && pwd); RA=${1:-$C/../mon}; mkdir -p "$RA"; RA=$(cd "$RA" && pwd); T=$(mktemp -d); cd "$T"; export PYTHONPATH="$C"
for n in 1 2 3 4 5 6 7; do python3 -c "from PIL import Image;Image.open('$C/../to/to-$n.webp').save('to-$n.png')"; done
python3 "$C/cat.py" to-1.png ao-dem-pho-hoi,ao-tuyen-viet-nam,ao-tia-chop-tokyo,ao-binh-minh-ho-tay; python3 "$C/sua1.py"          # tách nền; xóa vệt mờ ở gấu quần
python3 "$C/cat.py" to-2.png ao-rong-song-han,ao-hoang-hon-paris,ao-ngoc-vinh,ao-phuong-hoang; python3 "$C/sua2.py"    # thêm nét lá cọ, lông vũ trên quần nam
python3 "$C/cat.py" to-3.png ao-nha-vo-dich,ao-legend,ao-song-kiem,ao-tam-mien
python3 "$C/cat.py" to-4.png ao-vo-dich,ao-muc,bo-halloween,bo-mua-dong; python3 "$C/sua4.py"     # bỏ trăng khuyết trên quần Mèo Đêm
python3 "$C/cat.py" to-5.png bo-mua-he,bo-mua-xuan,bo-tet,bo-trung-thu; python3 "$C/sua5.py"   # họa tiết quần nam của bốn bộ mùa
cp -r mon mon-truoc-vien; python3 "$C/sua_vien.py"                             # cổ và viền tay áo nam, nữ cùng màu
python3 "$C/cat.py" to-6.png bo-giang-sinh,bo-nam-moi,bo-san-co-co-dien,bo-neon-dem; python3 "$C/sua6.py"   # khe quần nam của Neon
python3 "$C/cat.py" to-7.png bo-pho-den-long,bo-cipu,bo-retro-80,bo-mua-nhiet-doi; python3 "$C/sua7.py"   # viền tay áo nữ của Đèn lồng
python3 -c "
import glob,os
from PIL import Image
for p in glob.glob('mon/*.png'): Image.open(p).save('$RA/'+os.path.basename(p)[:-4]+'.webp',quality=95,method=4)"
