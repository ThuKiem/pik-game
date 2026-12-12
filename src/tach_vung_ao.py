import json,colorsys
from PIL import Image, ImageFilter, ImageDraw
import numpy as np
# vùng: danh sách hộp (x0,y0,x1,y1) và điểm lấy màu gốc
Z={
'moon':{'shirt':([(185,180,345,345)],[(270,280)]),'bottom':([(172,350,368,505)],[(260,430)]),'shoes':([(150,795,430,900)],[(215,835)])},
'truu':{'shirt':([(150,140,405,445)],[(280,300)]),'bottom':([(170,420,370,580)],[(270,500)]),'shoes':([(130,790,420,900)],[(200,820)])},
'lyn':{'shirt':([(185,185,348,413)],[(260,330)]),'bottom':([(175,413,395,538)],[(290,480)]),'shoes':([(160,792,440,900)],[(225,830)])},
'su':{'shirt':([(180,255,430,512)],[(300,420)]),'bottom':([(195,505,395,635)],[(300,560)]),'shoes':([(150,785,435,900)],[(190,835)])},
'ian':{'shirt':([(165,175,385,418)],[(260,330)]),'bottom':([(168,405,350,512)],[(250,460)]),'shoes':([(140,795,415,900)],[(190,835)])},
'kens':{'shirt':([(150,150,400,425),(150,425,330,472)],[(250,270),(250,420),(250,355)]),'bottom':([(155,450,362,600)],[(250,520)]),'shoes':([(120,795,400,900)],[(180,840)])}}
def hsl(c):
    h,l,s=colorsys.rgb_to_hls(*[v/255 for v in c]);return h,s,l
out={}
for k,zs in Z.items():
    im=Image.open(f'/home/user/pik-game/site/full/{k}.png').convert('RGBA');a=np.asarray(im).astype(float)/255
    r,g,b,al=a[...,0],a[...,1],a[...,2],a[...,3]
    mx=np.maximum(np.maximum(r,g),b);mn=np.minimum(np.minimum(r,g),b);L=(mx+mn)/2;C=mx-mn
    H=np.zeros_like(L);d=np.where(C==0,1,C)
    H=np.where(mx==r,((g-b)/d)%6,np.where(mx==g,(b-r)/d+2,(r-g)/d+4))/6
    M=np.zeros(L.shape,np.uint8);bases={}
    for zi,(z,(boxes,pts)) in enumerate(zs.items()):
        box=np.zeros(L.shape,bool)
        for x0,y0,x1,y1 in boxes:box[y0:y1,x0:x1]=True
        sel=np.zeros(L.shape,bool);bl=[]
        for (px,py) in pts:
            # màu gốc = trung vị quanh điểm
            p=a[py-3:py+4,px-3:px+4,:3].reshape(-1,3);c=np.median(p,0)
            bh,bs,bll=hsl(c*255);bc=(max(c)-min(c));bl.append((bh,bc,bll))
            if bc<.14: m=(C<.16)&(np.abs(L-bll)<(.5 if bll<.5 else .32))
            else:
                dh=np.abs(H-bh);dh=np.minimum(dh,1-dh);m=(dh<.045)&(C>max(.12,bc*.75))&(np.abs(L-bll)<.35)
            sel|=m
        sel&=box&(al>.5)
        # bỏ đốm nhỏ (<120 px): da, tóc lẫn màu
        mm=Image.fromarray(sel.astype(np.uint8)*255).copy();keep=np.zeros_like(sel)
        while True:
            ys,xs=np.nonzero(np.asarray(mm)==255)
            if len(ys)==0:break
            ImageDraw.floodfill(mm,(int(xs[0]),int(ys[0])),100);arr=np.asarray(mm);reg=arr==100
            if reg.sum()>=120: keep|=reg
            mm=Image.fromarray(np.where(reg,50,arr).astype(np.uint8)).copy()
        sel=keep
        # nới 1px để lấy viền răng cưa
        sm=Image.fromarray(sel.astype(np.uint8)*255).filter(ImageFilter.MaxFilter(3));sel=sel|((np.asarray(sm)>0)&box&(al>.1)&(L<.4))
        M[sel&(M==0)]=zi+1;bases[z]=[round(x[2],3) for x in bl] if len(bl)>1 else [round(float(np.median(L[sel&(L>.25 if bl[0][2]>.5 else L<.6)])),3)]
    out[k]=bases
    mi=np.zeros(L.shape+(3,),np.uint8)
    for zi in range(3):mi[...,zi]=np.where(M==zi+1,255,0)
    Image.fromarray(mi).save(f'/home/user/pik-game/site/full/{k}-m.png',optimize=True)
print(json.dumps(out))
