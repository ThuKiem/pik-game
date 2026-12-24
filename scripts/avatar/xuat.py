# Bước 1: xuất mặt trống (f), áo (t), tóc (h), bóng tóc (o), mắt (e), miệng (m) về cùng khuôn đầu 512.
import cv2, numpy as np, os, json, sys
from tach import *
K=.92;Q=1.125;N=int(512*Q)
S0=np.array([196,221,255],np.float32) # da gốc BGR
EYE=[3,12,8.6,13,9,12.6,14.8,13,10.5,7,7,7]
MO=[65,72,100.5,96,90,100,103,105,94.7,97,91,105]       # y khóe miệng so với mép tai
MB=[(55,120),(58,104),(90,122),(87,122),(82,127),(88,130),(93,125),(96,122),(85,121),(94,130),(83,118),(97,116)]
HW=[54,54,47,42,50,56,46,57,50,60,52,58]
k=lambda i:K*236/SK[i]
def M(i,dy=0): s=k(i)*Q;return np.float32([[s,0,(256*Q-CX[i]*s)],[0,s,240*Q-EAR[i]*s+dy*Q]])
def warp(a,i,dy=0,rep=False): return cv2.warpAffine(a,M(i,dy),(N,N),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE if rep else cv2.BORDER_CONSTANT)
def warpA(rgb,a,i,dy=0,rep=False):
    c=C-6;rgb=np.concatenate([rgb[:c],np.repeat(rgb[c-1:c],70,0)]);a=np.concatenate([a[:c],np.repeat(a[c-1:c],70,0)]).astype(np.float32)
    p=np.dstack([rgb*a[...,None],a*255]).astype(np.float32);p=warp(p,i,dy,rep);al=np.clip(p[...,3:]/255,0,1)
    return np.dstack([np.clip(p[...,:3]/np.maximum(al,1e-3),0,255),al*255]).clip(0,255)
def sharp(b): return np.clip(b+1.1*(b-cv2.GaussianBlur(b,(0,0),1.6)),0,255)
def sm(x,a,b): t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
CAT={0:18,2:26,5:22,9:30,11:22}  # tóc ngắn: dừng ở tai, bỏ nét hàm dính theo
def parts(i):
    yyy=np.arange(C)[:,None]*np.ones((1,C));xxx=np.arange(C)[None]*np.ones((C,1))
    o,b,m,d=hair(i);e=EAR[i];L=lum(o);bs=sharp(b)
    hsv=cv2.cvtColor(o.astype(np.uint8),cv2.COLOR_BGR2HSV)
    if i in(1,3):   # bóng áo cạnh tóc không phải tóc
        sh=(hsv[...,1]>62)&(L>(58 if i==1 else 74))
        if i==1: sh=((hsv[...,0]>75)&(hsv[...,0]<105)&(hsv[...,1]>70)&(L>52)); sh[502:530]&=~cv2.morphologyEx((m&~sh).astype(np.uint8),cv2.MORPH_CLOSE,E(8))[502:530].astype(bool)
        sh[:e+95]=0;m&=~sh;m&=(cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_OPEN,E(1))>0)|(yyy<e+95);m=cc(m,60)
    if i==8: m[e+165:]=0
    if i in CAT: m[e+CAT[i]:]=0;m=cc(m,200)
    bg=np.median(b[4:40,4:60].reshape(-1,3),0)
    face=np.median(o[e+45:e+62,232:262].reshape(-1,3),0) if i not in(1,) else np.median(o[e-20:e-5,272:300].reshape(-1,3),0)
    skin=np.median(b[e-85:e-65,250:330].reshape(-1,3),0)
    # --- bóng tóc: phần da tối đi so với bản trọc, sát tóc
    body=np.abs(b-bg).max(2)>40;body=ero(fill(cc(body,2000),99999),3)
    sk_b=(b[...,2]>175)&(b[...,2]-b[...,0]>30)
    drop=cv2.GaussianBlur((b-o)/np.maximum(b,1),(0,0),1.1).mean(2)
    near=dil(m,30)&~dil(m,1)
    s=sm(drop,.05,.16)*near*sk_b*body;s[e+95:]=0
    lines=np.zeros((C,C),bool);lines[e-60:e+36,198:382]=lum(b)[e-60:e+36,198:382]<150;s*=~dil(lines,2)
    ks=cc(s>.35,70);s*=dil(ks,2)
    # kéo bóng vào dưới tóc để không hở khi đổi mặt
    under=dil(ks,7)&m;s=np.maximum(s,under*.9);s=cv2.GaussianBlur(s.astype(np.float32),(0,0),.8)
    # --- nền da sắc nét: ảnh gốc ở chỗ không bị tóc che
    w=cv2.GaussianBlur((dil(m,3)|dil(s>.1,3)).astype(np.float32),(0,0),1.5)[...,None]
    if i==6: w[e+95:e+190]=np.where((np.abs(xxx-CX[i])>46)[e+95:e+190][...,None],1,w[e+95:e+190])
    if i in(1,3,4): w[e+128:]=1 # áo dưới bím, tóc dài: lấy trọn từ bản trọc cho phẳng
    P=o*(1-w)+bs*w
    # --- tóc: viền mực bán trong suốt
    a=m.astype(np.float32);ring=dil(m,2)&~ero(m,1)
    ink=cv2.erode(o,np.ones((3,3)));t=((b-o)*(b-ink)).sum(2)/np.maximum(((b-ink)**2).sum(2),1)
    big=np.abs(b-ink).max(2)>60
    a[ring&big]=np.clip(t,0,1)[ring&big];a[ring&~big&~m]=0
    hc=np.where((ring&~ero(m,2))[...,None],np.minimum(o,ink+18),o)
    if i==5:
        z=(yyy>e-70)&(np.abs(xxx-CX[i])>78)&m;f=np.clip((lum(bs)-L)/np.maximum(lum(bs)-34,1),0,1)
        a[z]=np.minimum(a,sm(f,.12,.95))[z];hc=np.where(z[...,None],np.minimum(hc,46),hc)
    g=lum(hc);md=np.median(g[ero(m,3)]);hi=np.percentile(g[ero(m,3)],98)
    g=np.interp(g,[14,md,max(hi,md+30),230],[.03,.42,.86,1])*255
    hairL=np.dstack([g]*3)
    # --- áo
    yy=np.arange(C)[:,None]*np.ones((1,C));sc=np.median(o[C-22:C-8,225:255].reshape(-1,3),0) if i!=1 else np.median(o[C-22:C-8,280:300].reshape(-1,3),0)
    ch=lambda c:c/np.maximum(c.sum(-1,keepdims=True),1)
    ds=np.abs(ch(P)-ch(sc)).sum(2);dk=np.abs(ch(P)-ch(skin)).sum(2);isb=np.abs(P-bg).max(2)<26
    nk=(dk<ds)&(lum(P)>88)&~isb&(P[...,2]>P[...,0]+18)&(yy>e+60);nk=cv2.morphologyEx(nk.astype(np.uint8),cv2.MORPH_OPEN,E(2))>0
    l,_=nd.label(nk);q=np.unique(l[e+90:e+(212 if i!=9 else 235),int(CX[i])-62:int(CX[i])+62]);bot=np.unique(l[C-14:C-6]);z_=np.bincount(l.ravel())
    nk=np.isin(l,[j for j in q if j and z_[j]>90 and not(j in bot and i not in(2,6,8,9))])
    nk=fill(cv2.morphologyEx(nk.astype(np.uint8),cv2.MORPH_CLOSE,E(4))>0,900)
    body0=fill(cc(np.abs(P-bg).max(2)>34,3000),99999)
    # hàng bắt đầu áo ở mỗi cột: dưới đường viền cằm/cổ
    top=e+(118 if i in(0,1) else 128);sh=body0&~nk&(yy>top)
    jaw=dil(nk,2)&(np.abs(xxx-CX[i])<70)&(yy<top+20);sh&=~jaw
    sh=cv2.morphologyEx(sh.astype(np.uint8),cv2.MORPH_OPEN,E(3))>0;l,_=nd.label(sh);sh=np.isin(l,np.unique(l[C-20:C-10][l[C-20:C-10]>0]))
    sh|=dil(sh,2)&(lum(P)<120)&(yy>top)&body0
    alp=np.clip(np.abs(P-bg).max(2)/55,0,1);bod=fill(cc(np.abs(P-bg).max(2)>34,3000),99999)
    A=np.where(ero(bod,2),1,alp*dil(bod,1)).astype(np.float32)
    # viền ngoài: giữ màu mực, bỏ ám nền
    edge=~ero(bod,2)&dil(bod,1);P2=np.where(edge[...,None],np.minimum(P,cv2.erode(P,np.ones((3,3)))+14),P)
    sa=cv2.GaussianBlur(sh.astype(np.float32),(0,0),.6)
    sg=lum(P2);sm_=np.median(sg[ero(sh,4)&(yy>C-60)]);shirt=np.interp(sg,[18,sm_*.62,sm_,min(sm_*1.25,235),245],[.03,.27,.5,.68,1])*255
    # --- xóa mắt, miệng để có mặt trống
    F=P2.copy()
    ok=(np.abs(ch(F)-ch(face)).sum(2)<.075)&(np.abs(lum(F)-lum(face))<17)&bod;ok=ero(ok,1)
    G=lambda q:cv2.GaussianBlur(q.astype(np.float32),(0,0),13)
    den=G(ok);base=np.dstack([G(F[...,j]*ok)/np.maximum(den,1e-3) for j in range(3)])
    eb=np.zeros((C,C),bool);eb[e-64:e+37,194:386]=1
    if i!=5: eb[e-8:e+37,274:307]=0
    if i in(2,5,7,9,10,11): eb[e-(4 if i!=5 else 2):e+37,268:306]=0
    if i==6: eb[e+37:e+46,205:376]=1
    if i==9: eb[:,:206]=0;eb[:,374:]=0
    y0,y1=MB[i];mb=((xxx-CX[i])/HW[i])**2+((yyy-e-(y0+y1)/2)/((y1-y0)/2*1.12))**2<1
    def feat(box,th,r):
        z=cc((np.abs(F-base).max(2)>th)&box,16);z=cv2.morphologyEx(z.astype(np.uint8),cv2.MORPH_CLOSE,E(r))>0
        return fill(z,6000)&box
    ze,zm=feat(eb,14,6),feat(mb,17 if i!=11 else 60,6)
    if i==11: zm=mb&(yyy>e+96)&(yyy<e+113)
    if i==7: zm=mb&(yyy>e+98)&(yyy<e+114)&(np.abs(xxx-CX[i])<47)
    hole=(dil(ze,5)&dil(eb,3))|(dil(zm,5)&dil(mb,3))
    if i in(0,1,3,4,8): hole[e-64:e-12,200:382]=1
    if i==11:
        blank=np.where((dil(ze,5)&dil(eb,3))[...,None],base,F);zz=dil(zm,2);blank=np.where(zz[...,None],cv2.inpaint(F.astype(np.uint8),zz.astype(np.uint8),9,cv2.INPAINT_NS).astype(np.float32),blank)
    else: blank=np.where(hole[...,None],base,F)
    fw=cv2.GaussianBlur(hole.astype(np.float32),(0,0),1.6)[...,None];blank=blank if i==11 else blank*1
    edge2=dil(hole,3)&~ero(hole,2);blank=np.where(edge2[...,None],cv2.GaussianBlur(blank,(0,0),2),blank)
    def matte(z,src):
        z2=dil(z,2);f=src;p=np.where(f<blank,(blank-f)/np.maximum(blank,1),(f-blank)/np.maximum(255-blank,1)).max(2)
        p=np.where(z2,p,0);p=np.clip((p-.05)/.9,0,1)
        solid=(p>.42)|((src.min(2)>205)&(p>.3));solid=cv2.morphologyEx((solid&z2).astype(np.uint8),cv2.MORPH_CLOSE,E(3))>0
        solid=fill(cc(solid,8),3000)&z2;inn=ero(solid,1);p=np.where(inn,1,p)
        c=np.clip((f-(1-p[...,None])*blank)/np.maximum(p[...,None],.02),0,255);return c,cv2.GaussianBlur(p.astype(np.float32),(0,0),.35)
    if i==11: # áo đối xứng, lấy nửa trái
        c0=int(CX[i]);n=min(C-c0,c0);
        for q in(shirt,sa,A): q[e+168:,c0+118:c0+n]=q[e+168:,c0-n:c0-118][:,::-1]
    ec,ea=matte(ze,P2);mc,ma=matte(zm,P2)
    if i in(7,11): # chỉ giữ nét môi, bỏ vụn râu
        q=cc(ma>(.5 if i==7 else .33),30);ma*=cv2.GaussianBlur(dil(q,1 if i==7 else 2).astype(np.float32),(0,0),.6)
    ea*=~dil(zm,1);
    # da về một tông gốc, râu và nét mực giữ màu
    f2=np.median(base[ero(bod,8)&(yyy>e-90)&(yyy<e+70)&(np.abs(xxx-CX[i])<80)],0)
    mx=blank.max(2);sat=(mx-blank.min(2))/np.maximum(mx,1);wt=sm(sat,.1,.26)[...,None]
    skinN=np.clip(blank*(1+(S0/f2-1)*wt),0,255)
    # nét mép ngoài vùng da: phần da của f gồm cả phần dưới áo để không hở
    out=dict(f=warpA(skinN,A*(1-ero(sh,3)),i,rep=True),t=warpA(np.dstack([shirt]*3),A*sa,i,rep=True),
        h=warpA(hairL,a,i),o=warpA(np.zeros_like(o),np.clip(s,0,1),i),
        e=warpA(ec,ea,i,240-(240+EYE[i]*k(i))+0),m=warpA(mc,ma,i,360-(240+MO[i]*k(i))))
    out['f'][:int(200*Q)]=out['f'][:int(200*Q)]
    meta=dict(eye=240+EYE[i]*k(i),mouth=240+MO[i]*k(i),face=face[::-1].round().tolist())
    return out,meta
if __name__=='__main__':
    os.makedirs('manh',exist_ok=True);metas=[]
    for i in range(12):
        out,me=parts(i);metas.append(me)
        for n,v in out.items(): cv2.imwrite(f'manh/{n}{i+1}.png',v.astype(np.uint8))
        print(i+1,me)
    json.dump(metas,open('manh/meta.json','w'))
