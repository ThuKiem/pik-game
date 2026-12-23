#!/bin/bash
export CHROME=/home/user/ppt/chrome-headless-shell/linux-148.0.7778.97/chrome-headless-shell-linux64/chrome-headless-shell PLAYWRIGHT=/opt/node-tools/node_modules/playwright
cd /home/user/pik-game
while [ ! -f /tmp/sim/run9done ]; do sleep 10; done
for v in ndS3 ndP20; do FOCUS=su RULES=fast DIFF=hard SITE=/tmp/site-$v OUT=/tmp/sim/kiem-$v.jsonl SEED=31000 node scripts/mo-phong-nhan-vat.mjs 4 2 > /dev/null 2>/tmp/sim/kiem-$v.err; done
FOCUS=su RULES=fast DIFF=mid SITE=/tmp/site-ndS3 OUT=/tmp/sim/kiem-vua-ndS3.jsonl SEED=32000 node scripts/mo-phong-nhan-vat.mjs 3 2 > /dev/null 2>&1
echo > /tmp/sim/run10done
