import sys
from PIL import Image,ImageDraw,ImageFont
F=lambda w,s:ImageFont.truetype(f'/home/user/lam/bv{w}.ttf',s)
T={'ao-dem-pho-hoi':'Bộ Đêm Phố Hội','ao-tuyen-viet-nam':'Bộ tuyển Việt Nam','ao-tia-chop-tokyo':'Bộ Tia Chớp Tokyo','ao-binh-minh-ho-tay':'Bộ Bình Minh Hồ Tây','ao-rong-song-han':'Bộ Rồng Sông Hàn','ao-hoang-hon-paris':'Bộ Hoàng Hôn Paris','ao-ngoc-vinh':'Bộ Ngọc Vịnh','ao-phuong-hoang':'Bộ Phượng Hoàng','ao-nha-vo-dich':'Bộ Nhà vô địch','ao-legend':'Bộ LEGEND','ao-song-kiem':'Bộ Song Kiếm','ao-tam-mien':'Bộ Tám Miền','ao-vo-dich':'Bộ Nữ Thần Tự Do','ao-muc':'Bộ Nữ Thần Tự Do, mẫu mực nước (dự phòng, đang tắt)','bo-halloween':'Bộ Mèo Đêm (Halloween)','bo-mua-dong':'Bộ Sương Núi (mùa đông)','bo-mua-he':'Bộ Cá Đuối (mùa hè)','bo-mua-xuan':'Bộ Cúc Dại (mùa xuân)','bo-tet':'Bộ Cánh Mai (Tết)','bo-trung-thu':'Bộ Trăng Rằm (Trung Thu)'}
W,CH=1320,640
def to(ra,so,ms):
    im=Image.new('RGB',(W,96+CH*len(ms)),'#0d1733');d=ImageDraw.Draw(im)
    d.text((40,48),f'Trang phục vẽ lại, tờ {so}/5',font=F(800,38),fill='#fff',anchor='lm')
    for i,m in enumerate(ms):
        y=96+i*CH;d.rounded_rectangle((24,y,W-24,y+CH-24),28,fill='#fdf8ea')
        d.text((56,y+44),T[m],font=F(800,34),fill='#16213f',anchor='lm')
        g='/home/user/pik-game/mau/'+('world-tour/' if m[0]=='a' else 'theo-mua/')+m+'.png'
        for k,(f,t,cx) in enumerate(((g,'Cũ',230),(f'mon/{m}-nam.png','Mới, nam',650),(f'mon/{m}-nu.png','Mới, nữ',1070))):
            a=Image.open(f).convert('RGBA');h=390 if k==0 else 480;s=min(h/a.height,370/a.width);a=a.resize((round(a.width*s),round(a.height*s)),Image.LANCZOS)
            im.paste(a,(cx-a.width//2,y+80+(480-a.height)//2),a);d.text((cx,y+586),t,font=F(500,26),fill='#6b7285' if k==0 else '#1c57c9',anchor='mm')
        d.line((440,y+90,440,y+CH-50),fill='#e2d9c0',width=3)
    im.save(ra,quality=93)
G=[['ao-dem-pho-hoi','ao-tuyen-viet-nam','ao-tia-chop-tokyo','ao-binh-minh-ho-tay'],['ao-rong-song-han','ao-hoang-hon-paris','ao-ngoc-vinh','ao-phuong-hoang'],['ao-nha-vo-dich','ao-legend','ao-song-kiem','ao-tam-mien'],['ao-vo-dich','ao-muc','bo-halloween','bo-mua-dong'],['bo-mua-he','bo-mua-xuan','bo-tet','bo-trung-thu']]
for n in map(int,sys.argv[1:]): to(f'duyet-{n}.jpg',n,G[n-1])
