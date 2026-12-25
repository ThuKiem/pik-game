#!/bin/bash
# Dựng lại mô hình nhân vật ẩn: bash mau/nhan-vat-an/dung.sh [mã…]   (mặc định cả sáu tệp; camille-ck là bộ chung kết của Camille)
# Cần MESHOPT=<thư mục có gói meshoptimizer> như mau/dau-chung. Ra: site/an/<mã>.glb và site/an/neon/<mã>.mask.png (đỏ áo, lục quần váy)
set -e
D=$(cd "$(dirname "$0")" && pwd);R=$(cd "$D/../.." && pwd);cd "$D/.."
for M in ${@:-serene ren marcus luiza camille camille-ck};do
 G=${M%%-ck};T=$(mktemp -d);ln -s "$D/nguon/$G"/* "$T/"
 python3 nhan-vat-an/than.py $M "$T" "$T/mask.png" "$T/goc.glb" >/dev/null
 python3 dau-chung/ghep.py $G "$T" "$T/mask.png" "$R/site/an/$M.glb" | tail -1
 python3 -c "import sys,numpy as n;from PIL import Image;m=n.array(Image.open(sys.argv[1]).convert('RGB'));m[...,2]=0;Image.fromarray(m).save(sys.argv[2],optimize=True)" "$T/mask.png" "$R/site/an/neon/$M.mask.png"
 rm -rf "$T"
done
