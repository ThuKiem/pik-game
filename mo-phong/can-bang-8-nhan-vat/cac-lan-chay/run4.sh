#!/bin/bash
export CHROME=/home/user/ppt/chrome-headless-shell/linux-148.0.7778.97/chrome-headless-shell-linux64/chrome-headless-shell PLAYWRIGHT=/opt/node-tools/node_modules/playwright
cd /home/user/pik-game
while [ ! -f /tmp/sim/sudkdone ]; do sleep 10; done
for v in diag2 sunosp; do FOCUS=su RULES=fast DIFF=hard SITE=/tmp/site-$v OUT=/tmp/sim/ab-$v.jsonl SEED=21000 node scripts/mo-phong-nhan-vat.mjs 4 2 > /dev/null 2>/tmp/sim/ab-$v.err; done
echo > /tmp/sim/run4done
