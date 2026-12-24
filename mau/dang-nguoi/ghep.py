import json,base64,io
from PIL import Image,ImageDraw,ImageFont
import sys
a=json.load(open(sys.argv[1]));b=json.load(open(sys.argv[2])) # ghep.py <trước.json> <sau.json> <ra.jpg>
im=lambda u:Image.open(io.BytesIO(base64.b64decode(u.split(',')[1])))
ten=dict(moon='Moon',lyn='Hân',kens='Hưng',truu='Trung',minh='Minh',lan='Lan',su='Su',ian='Lynh',mrpick='Mr.Pick')
f=lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',s)
H=[('Vừa đập bóng','smash 1.3',0),('Đập xong, chạy tiếp','xong 0',0),('Đứng chờ bóng','ready 0.3',0)]
w,h=150,215;L=90;W=L+w*9+10;o=Image.new('RGB',(W,len(H)*(2*h+46)+34),'white');d=ImageDraw.Draw(o)
for i,k in enumerate(ten):d.text((L+i*w+w//2,8),ten[k],fill='#222',font=f(15),anchor='ma')
y=30
for t,q,v in H:
    d.text((8,y+4),t,fill='#0b5394',font=f(17));y+=28
    for j,(D,c,n) in enumerate(((a,'#b00020','Trước'),(b,'#0a7d33','Sau'))):
        d.text((8,y+h//2),n,fill=c,font=f(17))
        for i,k in enumerate(ten):
            u=D.get(f'{k} {q}')
            if u:
                m=im(u[v]).convert('RGB');m=m.crop((8,0,232,320)).resize((w-4,int(320*(w-4)/224)),Image.LANCZOS).crop((0,0,w-4,207)) ;o.paste(m,(L+i*w,y))
            else:print('thiếu',n,k,q)
        y+=h
    y+=18
o=o.crop((0,0,W,y));o.save(sys.argv[3],quality=92);print(o.size)
