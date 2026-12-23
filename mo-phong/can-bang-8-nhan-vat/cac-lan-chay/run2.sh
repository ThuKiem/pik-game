#!/bin/bash
export CHROME=/home/user/ppt/chrome-headless-shell/linux-148.0.7778.97/chrome-headless-shell-linux64/chrome-headless-shell PLAYWRIGHT=/opt/node-tools/node_modules/playwright
cd /home/user/pik-game
while pgrep -f "OUT=/tmp/sim/hard.jsonl" >/dev/null || pgrep -f "mo-phong-nhan-vat.mjs 10 3" >/dev/null; do sleep 10; done
/home/user/tools/day.sh
for v in diag susp suh; do FOCUS=su RULES=fast DIFF=hard SITE=/tmp/site-$v OUT=/tmp/sim/ab-$v.jsonl SEED=21000 node scripts/mo-phong-nhan-vat.mjs 4 3 > /dev/null 2>/tmp/sim/ab-$v.err; done
echo ABDONE > /tmp/sim/abdone
RULES=fast DIFF=mid SITE=/tmp/site-diag OUT=/tmp/sim/mid.jsonl SEED=7000 node scripts/mo-phong-nhan-vat.mjs 4 3 > /dev/null 2>/tmp/sim/mid.err
/home/user/tools/day.sh
RULES=fast DIFF=pro SITE=/tmp/site-diag OUT=/tmp/sim/pro.jsonl SEED=8000 node scripts/mo-phong-nhan-vat.mjs 4 3 > /dev/null 2>/tmp/sim/pro.err
/home/user/tools/day.sh
RULES=fast DBL=1 DIFF=hard SITE=/tmp/site-diag OUT=/tmp/sim/dbl.jsonl SEED=9000 node scripts/mo-phong-nhan-vat.mjs 2 3 > /dev/null 2>/tmp/sim/dbl.err
/home/user/tools/day.sh
echo DONE > /tmp/sim/done
