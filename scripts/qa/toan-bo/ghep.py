import sys,glob,os
from PIL import Image,ImageDraw,ImageFont
# ghep.py ra out.jpg H man1,man2.. co1,co2..  : mỗi màn một hàng (hoặc gói dòng)
ra,out,H,mans,cos=sys.argv[1:6];H=int(H);WR=int(sys.argv[6]) if len(sys.argv)>6 else 1900
f=ImageFont.load_default(13);cells=[]
for m in mans.split(','):
  for c in cos.split(','):
    p=f'{ra}/{m}@{c}.jpg'
    if not os.path.exists(p):continue
    i=Image.open(p).convert('RGB');w=int(i.width*H/i.height);mx=int(H*2.3)
    if w>mx:i=i.resize((mx,int(i.height*mx/i.width)),Image.LANCZOS)
    else:i=i.resize((w,H),Image.LANCZOS)
    cells.append((m+' '+c,i))
x=y=0;pos=[];rh=0
for t,i in cells:
  if x+i.width>WR:x=0;y+=rh+18;rh=0
  pos.append((x,y));x+=i.width+6;rh=max(rh,i.height)
W=max(p[0]+c[1].width for p,c in zip(pos,cells));S=Image.new('RGB',(W,y+rh+18),(60,20,60));d=ImageDraw.Draw(S)
for (x,y),(t,i) in zip(pos,cells):
  d.text((x+2,y+1),t[:int(i.width/7)],fill='white',font=f);S.paste(i,(x,y+16))
S.save(out,quality=80);print(out,S.size)
