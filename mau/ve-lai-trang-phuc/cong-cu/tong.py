from PIL import Image,ImageDraw
import trinh
from trinh import F,T,G
C,R=5,4;w,h=520,400;im=Image.new('RGB',(24+C*(w+16)+8,110+R*(h+16)+8),'#0d1733');d=ImageDraw.Draw(im)
d.text((40,56),'20 bộ trang phục vẽ lại (trái: nam, phải: nữ)',font=F(800,42),fill='#fff',anchor='lm')
for i,m in enumerate(sum(G,[])):
    x,y=24+i%C*(w+16),110+i//C*(h+16);d.rounded_rectangle((x,y,x+w,y+h),24,fill='#fdf8ea')
    for k,g in enumerate(('nam','nu')):
        a=Image.open(f'mon/{m}-{g}.png');s=320/a.height;a=a.resize((round(a.width*s),320),Image.LANCZOS);im.paste(a,(x+w//4+k*w//2-a.width//2,y+16),a)
    t=T[m].split(',')[0]+(' (mực nước)' if m=='ao-muc' else '');d.text((x+w//2,y+h-32),t,font=F(800,25),fill='#16213f',anchor='mm')
im.save('duyet-0.jpg',quality=93);print(im.size)
