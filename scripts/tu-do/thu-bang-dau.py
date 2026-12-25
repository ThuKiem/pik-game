# Dựng thử băng đầu lên tranh thật: tách vải bằng hai ảnh khác màu, phủ họa tiết theo độ cong của băng, chỉ thay phần đầu quanh băng.
import numpy as np, cv2, sys
from PIL import Image
from pathlib import Path
GOC=Path(__file__).resolve().parents[2]; MAU=GOC/'mau/bang-dau'; P=str(GOC/'site/full')+'/'; NEN=np.array([220,216,237],np.float32); S=2
O={'moon':('a',0,224,-52,300,506),'lan':('a',1,220,-72,300,506),'lyn':('a',2,239,-52,300,506),'truu':('b',0,213,-91,300,506),'kens':('b',1,198,-65,300,506),'minh':('b',2,194,-93,300,506),'su':('d',2,196,-42,400,675),'mrpick':('d',1,158,-106,300,506),'ian':('d',0,166,-55,300,506)}
e=lambda n:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n,n)); mem=lambda m,s:cv2.GaussianBlur(m.astype(np.float32),(0,0),s)
def trang(n):
    # hai ảnh chụp ghép lại: 1 điểm khung = 1.4 css; ảnh 1344 css; đưa về 2688 x 1512 (chỉ có phần trên)
    k=1220/672/1.4; a=[np.asarray(Image.open(MAU/f'{n}-{i}.webp').convert('RGB')).astype(np.float32) for i in (0,1)]
    s=2/k; W=2688; ra=np.broadcast_to(NEN,(round(980*s),W,3)).copy()
    for i,v in enumerate(a):
        x0=round(i*672*1.4*2); w=cv2.warpAffine(v,np.float32([[s,0,x0],[0,s,0]]),(W,ra.shape[0]),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE); ra[:,x0:]=w[:,x0:]
    return np.clip(ra,0,255)
KHO={}
def o_anh(k):
    n,i,x0,y0,w,h=O[k]; a=np.asarray(Image.open(P+k+'.webp').convert('RGBA')).astype(np.float32); al=a[...,3:]/255; H,W=al.shape[:2]; s=896/w; phang=a[...,:3]*al+NEN*(1-al); cao=1378
    goc=cv2.warpAffine(phang,np.float32([[s,0,-x0*s],[0,s,-y0*s]]),(896,cao),flags=cv2.INTER_CUBIC,borderValue=[float(v) for v in NEN]); xam=lambda v:cv2.cvtColor(v.astype(np.float32),cv2.COLOR_RGB2GRAY); ra=[]
    for t in ('12' if n!='d' else '1'):
        KHO.setdefault(n+t,None)
        if KHO[n+t] is None: KHO[n+t]=trang(n+t)
        b=KHO[n+t][:cao,i*896:(i+1)*896]; b=np.concatenate([b,np.broadcast_to(NEN,(max(0,cao-len(b)),896,3))])
        m=np.zeros((cao,896),np.uint8); m[560:1300,40:856]=255; sc=.5; f=lambda v:cv2.resize(v,None,fx=sc,fy=sc,interpolation=cv2.INTER_AREA)
        _,E=cv2.findTransformECC(f(xam(goc)),f(xam(b)),np.eye(2,3,dtype=np.float32),cv2.MOTION_AFFINE,(3,200,1e-6),f(m),5); E[:,2]/=sc
        Y,X=np.mgrid[0:H*S,0:W*S].astype(np.float32)/S; X,Y=(X-x0)*s,(Y-y0)*s
        ra.append(np.clip(cv2.remap(b.astype(np.float32),(E[0,0]*X+E[0,1]*Y+E[0,2]).astype(np.float32),(E[1,0]*X+E[1,1]*Y+E[1,2]).astype(np.float32),cv2.INTER_CUBIC,borderValue=[float(v) for v in NEN]),0,255))
    if n=='d': # chỉ có một ảnh: vải xanh tách theo màu, bản thứ hai là chính nó với vải tối đi
        q=ra[0]; f=(np.clip((q[...,2]-q[...,0]-30)/16,0,1)*np.clip((q[...,0]-70)/16,0,1))[...,None]; ra.append(q*(1-f)+q*.33*f)
    return cv2.resize(a,(W*S,H*S),interpolation=cv2.INTER_CUBIC),*ra
def lon(m,ti=.05):
    n,nh,st,_=cv2.connectedComponentsWithStats(m.astype(np.uint8)); return np.isin(nh,[i for i in range(1,n) if st[i,4]>st[1:,4].max()*ti]) if n>1 else m
def nui(W,C,mau=None):
    """núi mực: trời xanh lam đậm, ba lớp núi, mỗi lớp đậm ở sống núi rồi tan thành sương phía dưới"""
    Z=2; W0,C0=W,C; W,C=W*Z,C*Z; x=np.linspace(0,W0/C0,W); y=(np.arange(C)+.5)[:,None]/C; mm=lambda c:np.array(c,np.float32)
    T=mm((86,117,143))*(1-y[...,None])+mm((120,149,172))*y[...,None]; T=np.broadcast_to(T,(C,W,3)).copy()
    def on(q,n): k=int(x[-1]*n)+3; p=q.uniform(-1,1,k); g=x*n; a=g.astype(int); f=g-a; f=f*f*(3-2*f); return p[a]*(1-f)+p[a+1]*f
    def song(dinh,sd,tho):
        q=np.random.RandomState(sd); h=np.zeros(W)
        for c,a,b,l in dinh: d=(x-c)/np.where(x<c,b*l,b*(2-l)); h=np.maximum(h,a*np.exp(-np.abs(d)**1.25*1.5))
        for n,a in ((3,.09),(7,.05),(16,.026),(37,.012)): h+=on(q,n)*a*tho
        return h
    for dinh,c,s2,sd,do in (([(1.2,.62,1.3,.9),(4.0,.70,1.5,1.1),(8.6,.66,1.5,.9),(11.0,.70,1.2,1.1)],(92,122,147),(150,175,193),1,.9),
                            ([(2.2,.52,1.2,1.2),(5.35,.90,1.75,.82),(8.2,.58,1.3,1.1),(10.8,.66,1.3,1)],(50,75,101),(134,161,182),5,1),
                            ([(.6,.34,1.3,1),(3.5,.40,1.4,.9),(7.0,.46,1.7,1.1),(10.0,.36,1.3,1)],(36,57,80),(80,109,135),9,1)):
        t=1-song(dinh,sd,1.); m=np.clip((y-t)*C/2.4+.5,0,1); g=np.clip((y-t)/.42,0,1)[...,None]**.8; q=np.random.RandomState(sd+20); loang=on(q,2)[None,:,None]*.06
        L=mm(c)*(1-np.clip(g+loang,0,1))+mm(s2)*np.clip(g+loang,0,1); T=T*(1-(m*do)[...,None])+L*(m*do)[...,None]
    return cv2.resize(T.astype(np.float32),(W0,C0),interpolation=cv2.INTER_AREA)
MAU_NUI=[(52,76,100),(150,176,196),(104,136,162),(74,104,132)]
def dung(k,tam=None):
    goc,t1,t2=o_anh(k); H,W=goc.shape[:2]; lech=np.abs(t1-t2).max(-1); lech=cv2.GaussianBlur(lech,(0,0),1.2); _,_,x0,y0,w,h=O[k]; u=w/300*S
    trong=np.zeros((H,W),bool); trong[:int((y0+h*.62)*S),max(0,int((x0+12)*S)):int((x0+w-12)*S)]=True; vai=lon((lech>26)&trong,.06)
    if k=='minh': vai[int((y0+h*.36)*S):]=False; vai=lon(vai,.3)
    vai=cv2.morphologyEx(vai.astype(np.uint8),cv2.MORPH_CLOSE,e(int(3*u)|1))>0
    # tóc và phần đầu đổi theo băng: quanh băng, cộng cả phần tóc trên băng; Lan và Moon bỏ lưỡi mũ, Minh bỏ mũ
    ys,xs=np.where(vai); day=ys.max(); khac=np.abs(t2-(goc[...,:3]*goc[...,3:]/255+NEN*(1-goc[...,3:]/255))).max(-1)>30; vung=np.zeros((H,W),bool); vung[:int(np.percentile(ys,99)+6*u)]=True
    thay=(cv2.dilate(vai.astype(np.uint8),e(int(5*u)|1))>0)|(vung&(np.arange(H)[:,None]<np.percentile(ys,70)))
    if k in('moon','lan','minh'): vung[:int(np.percentile(ys,99)+(26 if k!='moon' else 12)*u)]=True; thay|=vung
    
    if k in('kens','truu','su','mrpick'): vung[:int(np.percentile(ys,99)+4*u)]=True; thay|=vung
    thay&=trong; tm=np.clip((mem(thay,1.5*S)-.25)/.5,0,1)[...,None]
    # nền tím thành trong
    lanen=(np.abs(t2-NEN).max(-1)<13).astype(np.uint8); _,nh=cv2.connectedComponents(lanen,connectivity=4); ria=np.setdiff1d(np.unique(np.concatenate([nh[0],nh[:,0],nh[:,-1]])),[0]); ngoai=np.isin(nh,ria); st=np.bincount(nh.ravel()); ngoai|=np.isin(nh,[i for i in range(1,len(st)) if st[i]>90*S]); ngoai&=~vai
    vat=(~ngoai).astype(np.uint8); vat=lon(vat,.02).astype(np.uint8); loi=cv2.erode(vat,e(5))>0; _,lab=cv2.distanceTransformWithLabels((~loi).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); yy,xx=np.where(loi); bang=np.zeros((lab.max()+1,3),np.float32); bang[lab[yy,xx]]=t2[yy,xx]
    mau=np.where(loi[...,None],t2,bang[lab]); a=np.clip((mem(cv2.erode(vat,e(3)),1.)-.3)/.5,0,1)
    # họa tiết: u theo chiều ngang, v từ mép trên xuống mép dưới; mép vuốt bằng đa thức để tóc rủ không làm lệch
    X=np.arange(W); tren=np.full(W,np.nan); duoi=tren.copy()
    for x in range(xs.min(),xs.max()+1):
        q=np.where(vai[:,x])[0]
        if len(q)>4: tren[x],duoi[x]=q[0],q[-1]
    ok=~np.isnan(tren); xm,xn=X[ok].min(),X[ok].max(); g=lambda x:(x-xm)/(xn-xm)*2-1
    def vuot(v,huong,bac=4):
        m=ok.copy(); 
        for _ in range(12):
            p=np.polyfit(g(X[m]),v[m],bac); d=(v-np.polyval(p,g(X)))*huong; m=ok&(d<3*S) ; m&=~np.isnan(v)
        return np.polyval(p,np.clip(g(X),-1,1))
    T0,D0=vuot(tren,1),vuot(duoi,-1)
    if k=='minh': T0=D0-(np.nanmax(D0)-ys.min())*.66
    v=(np.arange(H)[:,None]-T0[None])/np.maximum(D0-T0,4)[None]; ug=np.arcsin(np.clip(g(X),-1,1)*.94)/np.pi+.5; TW,TC=1800,150; t=nui(TW,TC) if tam is None else tam; TC,TW=t.shape[:2]
    # u kéo theo tỉ lệ để núi không bị bẹt
    ti=(xn-xm)*1.2/np.median((D0-T0)[ok])*TC; mx=np.broadcast_to((TW/2+(ug-.5)*min(ti,TW*.98))[None],(H,W)).astype(np.float32); my=np.clip(v*TC,0,TC-1).astype(np.float32); hoa=cv2.remap(t.astype(np.float32),mx,my,cv2.INTER_AREA if 0 else cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    sang=(t1*[.3,.59,.11]).sum(-1); chuan=np.percentile(sang[vai],72); bong=np.clip(sang/chuan,.35,1.12)[...,None]**1.05; mv=mem(vai,.8)[...,None]; mau=mau*(1-mv)+np.clip(hoa*bong,0,255)*mv
    R=np.dstack([mau,a*255]); A=goc[...,3:]/255; ra_a=A*(1-tm)+a[...,None]*tm; ra=(goc[...,:3]*A*(1-tm)+mau*a[...,None]*tm)/np.maximum(ra_a,1e-3)
    return Image.fromarray(np.clip(np.dstack([ra,ra_a*255])+.5,0,255).astype(np.uint8)).resize((W//S,H//S),Image.LANCZOS)
if __name__=='__main__':
    ks=sys.argv[1].split(','); c=Image.new('RGB',(len(ks[:3])*560,((len(ks)+2)//3)*620),(226,232,240))
    for i,k in enumerate(ks):
        im=dung(k); im.save(f'ra-{k}.png'); _,_,x0,y0,w,h=O[k]; q=Image.new('RGBA',(w,int(h*.62)),(226,232,240,255)); q.alpha_composite(im.crop((x0,0,x0+w,int(y0+h*.62))),(0,-y0)); q=q.resize((560,round(q.height*560/w)),Image.LANCZOS); c.paste(q.convert('RGB'),(i%3*560,i//3*620))
    c.save('thu.png')
