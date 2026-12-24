#!/bin/sh
# Dựng lại toàn bộ mảnh từ mau/avatar/. Cần Python 3 với numpy, scipy, opencv-python, pillow.
set -e
cd "$(dirname "$0")"
python3 xuat.py && python3 toc2.py && python3 sau.py && python3 phukien2.py && python3 goi.py
cd ../.. && node scripts/avatar.mjs && node scripts/tai-nguyen.mjs
