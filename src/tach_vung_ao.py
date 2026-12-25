# Tách nền + tách vùng áo/quần/giày cho ảnh toàn thân (site/full/<key>.webp, <key>-m.png).
# Chạy: python3 src/tach_vung_ao.py <thư mục ảnh gốc Gemini> site/full   (ảnh gốc: <key>.png, 1752x2336, nền trắng)
# Mặt nạ: R = vùng (85 áo, 170 quần/váy, 255 giày), G = độ phủ 0..255 (mép mịn), B = 128 + độ sáng lệch so với màu gốc * 127.
import sys,json
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
SRC,OUT=sys.argv[1:3];ONLY=sys.argv[3].split(',') if len(sys.argv)>3 else None
OUT_H=1200
# hộp vùng và điểm lấy màu gốc, theo toạ độ ảnh cao 900 (bản cắt cũ, cùng khung cắt)
Z={
'moon':{'shirt':([(185,180,345,345)],[(270,280)]),'bottom':([(172,350,368,505)],[(260,430)]),'shoes':([(150,795,430,900)],[(215,835)])},
'truu':{'shirt':([(150,140,405,445)],[(280,300)]),'bottom':([(170,420,370,580)],[(270,500)]),'shoes':([(130,790,420,900)],[(200,820)])},
'lyn':{'shirt':([(185,185,348,413)],[(260,330)]),'bottom':([(175,413,395,538)],[(290,480)]),'shoes':([(160,792,440,900)],[(225,830)])},
'su':{'shirt':([(180,255,430,512)],[(300,420)]),'bottom':([(195,505,395,635)],[(300,560)]),'shoes':([(150,785,435,900)],[(190,835)])},
'ian':{'shirt':([(30,140,290,250),(66,250,222,386)],[(157,280)]),'bottom':([(20,380,290,480)],[(157,428)]),'shoes':([(60,800,280,900)],[(110,875)])},
'minh':{'shirt':([(135,150,405,460)],[(300,370),(262,245)]),'bottom':([(150,452,368,608)],[(260,525)]),'shoes':([(110,832,430,900)],[(205,880)])},
'lan':{'shirt':([(180,172,360,425)],[(272,300),(214,345)]),'bottom':([(155,412,378,536)],[(270,470)]),'shoes':([(170,838,425,900)],[(232,880)])},
'kens':{'shirt':([(150,150,400,425),(150,425,330,472)],[(250,270),(250,420),(250,355)]),'bottom':([(178,450,362,510),(155,510,362,600)],[(250,520)]),'shoes':([(120,795,400,900)],[(180,840)])},
# nhân vật ẩn (site/an/full): tranh mẫu ở mau/nhan-vat-an/, chuẩn bị bằng mau/nhan-vat-an/tranh.py. Camille mặc đầm liền: trên eo là áo, dưới eo là váy.
'serene':{'shirt':([(170,145,335,408)],[(230,280),(287,310)]),'bottom':([(160,398,352,440),(150,440,352,512)],[(250,450)]),'shoes':([(145,803,395,900)],[(200,835),(190,868)])},
'ren':{'shirt':([(125,150,382,302),(160,302,322,452)],[(230,230),(140,291),(240,335),(200,392),(262,372),(243,402),(222,432),(180,412),(300,420)]),'bottom':([(148,440,345,582)],[(240,520)]),'shoes':([(110,800,372,900)],[(170,840),(165,872)])},
'marcus':{'shirt':([(150,145,335,445)],[(240,260),(175,420)]),'bottom':([(145,430,355,592)],[(240,500)]),'shoes':([(100,798,385,900)],[(150,845),(190,872),(128,852),(165,835)])},
'luiza':{'shirt':([(165,180,320,420)],[(245,290),(205,375)]),'bottom':([(155,400,345,502)],[(250,450),(337,470)]),'shoes':([(140,803,385,900)],[(190,840),(200,870)])},
'camille':{'shirt':([(145,130,335,318)],[(230,240)]),'bottom':([(120,318,345,525)],[(230,420)]),'shoes':([(130,812,360,900)],[(190,850)])},
'camille-ck':{'shirt':([(142,130,262,180),(72,178,262,316)],[(170,240),(150,262),(150,285)]),'bottom':([(25,316,285,526)],[(150,420)]),'shoes':([(110,735,205,900)],[(150,870)])}}
def comps(sel,minpx):
    mm=Image.fromarray(sel.astype(np.uint8)*255).copy();keep=np.zeros_like(sel)
    while True:
        ys,xs=np.nonzero(np.asarray(mm)==255)
        if len(ys)==0:break
        ImageDraw.floodfill(mm,(int(xs[0]),int(ys[0])),100);arr=np.asarray(mm);reg=arr==100
        if reg.sum()>=minpx: keep|=reg
        mm=Image.fromarray(np.where(reg,50,arr).astype(np.uint8)).copy()
    return keep
def dil(m,n):return np.asarray(Image.fromarray(m.astype(np.uint8)*255).filter(ImageFilter.MaxFilter(2*n+1)))>0
for k,zs in Z.items():
    if ONLY and k not in ONLY:continue
    im=Image.open(f'{SRC}/{k}.png').convert('RGB');a=np.asarray(im).astype(float)
    # ---- nền: tô loang từ góc, thêm các khoảng trắng kín
    near=np.abs(a-255).sum(2)<40
    m=Image.fromarray(np.pad(near,1,constant_values=True).astype(np.uint8)*255).copy()
    ImageDraw.floodfill(m,(0,0),128);bg=(np.asarray(m)==128)[1:-1,1:-1]
    H0=a.shape[0];tw=(a.min(2)>=252)&~bg
    # khoảng nền trắng tinh bị kẹp kín (giữa tay và người, giữa tóc và cổ, trong tay cầm vợt); quần áo trắng trong ảnh không trắng tinh
    bg|=comps(tw,600)
    bb=Image.fromarray(np.where(bg,0,255).astype(np.uint8)).getbbox()
    # khung cắt giống bản 900 cũ: (bao + 8px) rồi thu nhỏ; bản cũ cắt từ ảnh đã làm mòn 1px nên lệch không đáng kể
    cx0,cy0,cx1,cy1=max(0,bb[0]-8),max(0,bb[1]-8),min(im.width,bb[2]+8),min(im.height,bb[3]+8)
    cw,ch=cx1-cx0,cy1-cy0;s900=min(520/cw,900/ch)   # tỉ lệ của bản 900
    a=a[cy0:cy1,cx0:cx1];bg=bg[cy0:cy1,cx0:cx1]
    # ---- alpha mịn ở mép: điểm sát nền pha trắng -> tách độ phủ theo độ tối, khử màu trắng lẫn vào
    edge=dil(bg,3)&~bg
    mn=a.min(2);alpha=np.where(bg,0.,1.);ea=np.clip((255-mn)/170,0,1);alpha=np.where(edge,np.minimum(alpha,ea),alpha)
    al3=np.maximum(alpha,1e-3)[...,None];rgb=np.where(edge[...,None],np.clip((a-(1-al3)*255)/al3,0,255),a)
    # ---- vùng áo/quần/giày
    f=a/255;r,g,b=f[...,0],f[...,1],f[...,2];mx=f.max(2);mi=f.min(2);L=(mx+mi)/2;C=mx-mi;d=np.where(C==0,1,C)
    Hh=np.where(mx==r,((g-b)/d)%6,np.where(mx==g,(b-r)/d+2,(r-g)/d+4))/6
    zone=np.zeros(L.shape,np.uint8);cov=np.zeros(L.shape);dl=np.zeros(L.shape)
    for zi,(z,(boxes,pts)) in enumerate(zs.items()):
        box=np.zeros(L.shape,bool)
        for x0,y0,x1,y1 in boxes:box[int(y0/s900):int(y1/s900),int(x0/s900):int(x1/s900)]=True
        sel=np.zeros(L.shape,bool);near_=np.zeros(L.shape,bool);bases=[]
        for (px,py) in pts:
            X,Y=int(px/s900),int(py/s900);c=np.median(f[Y-6:Y+7,X-6:X+7].reshape(-1,3),0)
            cmx,cmn=c.max(),c.min();bl=(cmx+cmn)/2;bc=cmx-cmn
            dd=np.where(bc==0,1,bc);bh=(((c[1]-c[2])/dd)%6 if cmx==c[0] else ((c[2]-c[0])/dd+2 if cmx==c[1] else (c[0]-c[1])/dd+4))/6
            if bc<.14:
                sel|=(C<.16)&(np.abs(L-bl)<(.5 if bl<.5 else .32));near_|=(C<.22)&(np.abs(L-bl)<(.55 if bl<.5 else .45))
            else:
                dh=np.abs(Hh-bh);dh=np.minimum(dh,1-dh)
                sel|=(dh<.045)&(C>max(.12,bc*.75))&(np.abs(L-bl)<.35);near_|=(dh<.09)&(C>.1)
            bases.append(bl)
        sel&=box&~bg
        sel=comps(sel,int(120/s900**2))
        # khép lỗ nhỏ (đường may, nếp) rồi nới 3px vào điểm tối (viền) hoặc cùng màu nhạt hơn (mép pha)
        closed=np.asarray(Image.fromarray(sel.astype(np.uint8)*255).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(5)))>0
        sel=sel|(closed&box&(near_|(L<.45)))
        grow=dil(sel,3)&box&~bg&~sel&((L<.42)|near_)
        sel=sel|grow
        # độ sáng gốc tại chỗ: trộn trung vị vùng với trung bình cục bộ (giữ nếp, bỏ dải chuyển màu như áo Kens)
        base=float(np.median(L[sel])) if len(bases)==1 else None
        Ls=Image.fromarray((L*sel*255).astype(np.uint8)).filter(ImageFilter.BoxBlur(int(40/s900/2)))
        Ws=Image.fromarray((sel*255).astype(np.uint8)).filter(ImageFilter.BoxBlur(int(40/s900/2)))
        loc=np.asarray(Ls).astype(float)/np.maximum(np.asarray(Ws).astype(float),1)
        ref=loc if base is None else .6*base+.4*loc
        take=sel&(zone==0);zone[take]=zi+1;dl[take]=(L-ref)[take]
        cov[take]=1
    # độ phủ mép theo alpha; nét viền đen (rất tối) giữ nguyên để quần màu vẫn có viền
    cov=cov*alpha*np.clip((L-.06)/.1,0,1)
    # ---- xuất ở cao OUT_H
    sc=OUT_H/ch;W2,H2=round(cw*sc),OUT_H
    rgba=np.dstack([rgb,alpha*255]).astype(np.uint8)
    img=Image.fromarray(rgba,'RGBA').resize((W2,H2),Image.LANCZOS)
    img.save(f'{OUT}/{k}.webp',quality=90,method=6)
    zr=Image.fromarray((zone*85).astype(np.uint8)).resize((W2,H2),Image.NEAREST)
    cg=Image.fromarray((cov*255).astype(np.uint8)).resize((W2,H2),Image.BOX)
    num=Image.fromarray(np.clip(128+dl*cov*127,0,255).astype(np.uint8))
    # trung bình độ lệch theo độ phủ
    dsum=np.asarray(Image.fromarray(np.clip((dl*cov+1)*100,0,255).astype(np.uint8)).resize((W2,H2),Image.BOX)).astype(float)/100-1
    cfl=np.asarray(cg).astype(float)/255;dav=np.where(cfl>0,(dsum+1-1)/np.maximum(cfl,1e-3),0)
    dav=np.clip(dsum/np.maximum(cfl,1e-3),-1,1)
    Bc=np.clip(128+dav*127,0,255).astype(np.uint8)
    Image.merge('RGB',(zr,cg,Image.fromarray(Bc))).save(f'{OUT}/{k}-m.png',optimize=True)
    print(k,W2,H2)
