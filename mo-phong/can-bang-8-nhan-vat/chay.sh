#!/bin/bash
# Các đợt chạy của kiểm thử cân bằng 23/12. Kết quả ghi ở /tmp/sim rồi chép vào mo-phong/can-bang-8-nhan-vat/ket-qua/ (hard->kho-nhanh, mid->vua-nhanh, pro->pro-nhanh, dbl->doi-kho-nhanh). Sửa CHROME theo máy.
export CHROME=/home/user/ppt/chrome-headless-shell/linux-148.0.7778.97/chrome-headless-shell-linux64/chrome-headless-shell PLAYWRIGHT=/opt/node-tools/node_modules/playwright
cd /home/user/pik-game
RULES=fast DIFF=hard OUT=/tmp/sim/hard.jsonl SEED=11000 node scripts/mo-phong-nhan-vat.mjs 10 3 > /dev/null 2>/tmp/sim/hard.err
RULES=fast DIFF=mid OUT=/tmp/sim/mid.jsonl SEED=7000 node scripts/mo-phong-nhan-vat.mjs 4 3 > /dev/null 2>/tmp/sim/mid.err
RULES=fast DIFF=pro OUT=/tmp/sim/pro.jsonl SEED=8000 node scripts/mo-phong-nhan-vat.mjs 4 3 > /dev/null 2>/tmp/sim/pro.err
RULES=fast DBL=1 DIFF=hard OUT=/tmp/sim/dbl.jsonl SEED=9000 node scripts/mo-phong-nhan-vat.mjs 2 3 > /dev/null 2>/tmp/sim/dbl.err
echo DONE > /tmp/sim/done
