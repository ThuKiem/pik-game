# Bước 1b: 12 kiểu tóc đợt hai (h13–h24, o13–o24) từ mau/avatar/toc-2.webp, vẽ thẳng lên bản đầu trọc.
from xuat import *
O2=cv2.imread(MAU+'toc-2.webp').astype(np.float32)
STOP={0:26,2:26,7:22,9:26,11:22}   # tóc ngắn: dừng ở tai
def toc(i):
    yyy=np.arange(C)[:,None]*np.ones((1,C));xxx=np.arange(C)[None]*np.ones((C,1))
    o,b,m,d=hair(i,cell(O2,i));e=EAR[i];L=lum(o);bs=sharp(b);hsv=cv2.cvtColor(o.astype(np.uint8),cv2.COLOR_BGR2HSV)
    bg=np.median(b[4:40,4:60].reshape(-1,3),0)
    # bóng áo và cổ sát tóc: có màu rõ, không phải tóc
    vai=((hsv[...,1]>150)&(L>75) if i==4 else (hsv[...,1]>(88 if i==10 else 70))&(L>46))&(yyy>e+95)
    if i==4: # bím vắt vai: lấp ruột, bỏ nét áo
        bim=(np.abs(o-b).max(2)>30)&(yyy>e+90)&(yyy<C-4)&(xxx>CX[i]-140)&(xxx<CX[i]-35)&~vai&(np.abs(o-bg).max(2)>40)&~((hsv[...,1]>105)&(L>62))&~((o[...,2]>150)&(o[...,2]-o[...,0]>45))
        bim=fill(cv2.morphologyEx(bim.astype(np.uint8),cv2.MORPH_CLOSE,E(4))>0,900);bim=cv2.morphologyEx(bim.astype(np.uint8),cv2.MORPH_OPEN,E(4))>0;m=np.where(yyy>e+90,bim|(m&(xxx>CX[i])),m)
    m&=~vai|(i==4)&cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_OPEN,E(6)).astype(bool)
    # chân mày có sẵn ở bản trọc không phải tóc; giữ chỗ lọn tóc thật vắt qua
    may=np.zeros((C,C),bool);may[e-66:e+36,196:384]=1;may&=dil(lum(b)<140,3)
    m2=m&~may;qua=cv2.morphologyEx(m2.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((27,1),np.uint8))>0;m=m2|(may&m&qua)
    m=cc(m,150)
    if i==3: # nơ tím: cho vào lớp tóc, tô cùng màu tóc
        no=(yyy<e-150)&(np.abs(o-bg).max(2)>30)&(np.abs(xxx-CX[i])<90);m|=no
    if i in STOP: m[e+STOP[i]:]=0
    m&=(cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_OPEN,E(1))>0)|(yyy<e+90);m=cc(m,70 if i not in STOP else 200)
    m[:8]=0
    if i==3: m&=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_OPEN,E(3)).astype(bool)|(yyy<e+20)|(np.abs(xxx-CX[i])<118);m=cc(m,400) # bỏ sợi bay quá mảnh
    body=np.abs(b-bg).max(2)>40;body=ero(fill(cc(body,2000),99999),3);sk_b=(b[...,2]>175)&(b[...,2]-b[...,0]>30)
    drop=cv2.GaussianBlur((b-o)/np.maximum(b,1),(0,0),1.1).mean(2);near=dil(m,30)&~dil(m,1)
    s=sm(drop,.05,.16)*near*sk_b*body;s[e+95:]=0
    lines=np.zeros((C,C),bool);lines[e-60:e+36,198:382]=lum(b)[e-60:e+36,198:382]<150;s*=~dil(lines,2)
    ks=cc(s>.35,70);s*=dil(ks,2);under=dil(ks,7)&m;s=cv2.GaussianBlur(np.maximum(s,under*.9).astype(np.float32),(0,0),.8)
    a=m.astype(np.float32);ring=dil(m,2)&~ero(m,1);ink=cv2.erode(o,np.ones((3,3)))
    t=((b-o)*(b-ink)).sum(2)/np.maximum(((b-ink)**2).sum(2),1);big=np.abs(b-ink).max(2)>60
    a[ring&big]=np.clip(t,0,1)[ring&big];a[ring&~big&~m]=0
    if i in STOP: a[e+STOP[i]+1:]=0
    if i==4: a[e+95:]=np.minimum(a,cv2.GaussianBlur(m.astype(np.float32),(0,0),.7))[e+95:]
    hc=np.where((ring&~ero(m,2))[...,None],np.minimum(o,ink+18),o)
    if i==7: # chân tóc cạo mờ dần vào da
        z=(yyy>e-66)&(np.abs(xxx-CX[i])>84)&m;f=np.clip((lum(bs)-L)/np.maximum(lum(bs)-34,1),0,1)
        a[z]=np.minimum(a,sm(f,.12,.95))[z];hc=np.where(z[...,None],np.minimum(hc,46),hc)
    if i==3: hc=np.where((no&~ero(m&~no,1))[...,None]&(hsv[...,1:2]>25),hc*.62,hc)
    if i==4: hc=np.where((ring&(yyy>e+95))[...,None],np.minimum(hc,40),hc)
    g=lum(hc);md=np.median(g[ero(m,3)]);hi=np.percentile(g[ero(m,3)],98)
    g=np.interp(g,[14,md,max(hi,md+30),230],[.03,.42,.86,1])*255
    return warpA(np.dstack([g]*3),a,i),warpA(np.zeros_like(o),np.clip(s,0,1),i),m,o
if __name__=='__main__':
    V=[]
    for i in range(12):
        h,s,m,o=toc(i);cv2.imwrite(f'manh/h{i+13}.png',h.astype(np.uint8));cv2.imwrite(f'manh/o{i+13}.png',s.astype(np.uint8))
        v=o.copy();v[~m]=v[~m]*.25+np.array([200,60,200])*.75;V.append(v)
    cv2.imwrite('/tmp/toc2.jpg',cv2.resize(np.vstack([np.hstack(V[r*4:r*4+4]) for r in range(3)]),None,fx=.72,fy=.72,interpolation=cv2.INTER_AREA).astype(np.uint8))
