#!/bin/bash
export CHROME=/home/user/ppt/chrome-headless-shell/linux-148.0.7778.97/chrome-headless-shell-linux64/chrome-headless-shell PLAYWRIGHT=/opt/node-tools/node_modules/playwright
cd /home/user/pik-game
while [ ! -f /tmp/sim/abdone ]; do sleep 10; done
FOCUS=su RULES=fast DIFF=hard SITE=/tmp/site-sudk OUT=/tmp/sim/ab-sudk.jsonl SEED=21000 node scripts/mo-phong-nhan-vat.mjs 4 2 > /dev/null 2>/tmp/sim/ab-sudk.err
echo > /tmp/sim/sudkdone
