# BẢN CŨ, chỉ để tham khảo: không ghi được vào site/ nữa (khoa_ban_cu.py). Sửa game thì sửa thẳng site/index.html.
# Ghép bản live của Artifact chơi thử chung (index.html) với phần đợt 2 -> site/index.html
# Cách dùng: python3 ghep.py live.html p_dot2.js ../site/index.html
import sys
live,dot2,out=sys.argv[1:4]
from khoa_ban_cu import chan;chan(out)
s=open(live).read()
def rep(a,b):
    global s
    assert s.count(a)==1,(a[:60],s.count(a)); s=s.replace(a,b)
rep("const TARGET=11;","let TARGET=11;\nconst HOOKS={},onHook=(e,f)=>(HOOKS[e]=HOOKS[e]||[]).push(f),fire=(e,...a)=>(HOOKS[e]||[]).forEach(f=>f(...a));")
rep("B.special=special;B.tHit=now;meterUI();","B.special=special;B.tHit=now;meterUI();fire('hit',A,kind,n,gr,special);")
rep("dlog('PT',w,why,","fire('point',w,why);dlog('PT',w,why,")
rep("if(st>best){prefs.drills[drill.id]=st;savePrefs()}","if(st>best){prefs.drills[drill.id]=st;savePrefs()}fire('drill',drill.id,st);")
a=" $('hud').hidden=false;$('pads').hidden=autoP;$('pads').classList.toggle('kids',diff==='easy');$('joyzone').hidden=autoP||diff==='easy';\n setupServe();meterUI();\n}"
rep(a,a.replace(" setupServe();"," TARGET=11;fire('start');\n setupServe();"))
rep(" $('oTip').innerHTML='<b>Gợi ý lần sau:</b> '+tip();\n}"," $('oTip').innerHTML='<b>Gợi ý lần sau:</b> '+tip();\n fire('over',w);\n}")
k="\nif(!HASH.startsWith('#test')){(function frame"
rep(k,"\n"+open(dot2).read().rstrip('\n')+k)
import re
s=re.sub(r"file:'/_blob/[0-9a-f]+'",lambda m:m.group(0),s)
for n in ['moon','truu','lyn','su']:
    s=re.sub(r"(%s:\{name:[^}]*?file:')/_blob/[0-9a-f]+'"%n,r"\g<1>%s.glb'"%n,s)
assert '/_blob/' not in s
open(out,'w').write(s)
print('ok',len(s))
