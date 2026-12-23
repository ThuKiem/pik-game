import sys,json,struct,io,re
import numpy as np
from PIL import Image
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
exec(open('mau/dau-lan/topo.py').read().split("import re\nroot=")[0])
D='mau/dau-lan/'
# ---- thân cũ
j,B=load(D+'lan-goc.glb');p=j['meshes'][0]['primitives'][0];A=p['attributes']
P=acc(j,B,A['POSITION']);N=acc(j,B,A['NORMAL']);UV=acc(j,B,A['TEXCOORD_0']);J=acc(j,B,A['JOINTS_0']).astype(int);W=acc(j,B,A['WEIGHTS_0']);W/=W.sum(1,keepdims=True)
F=acc(j,B,p['indices'])[:,0].astype(int).reshape(-1,3)
nm=[j['nodes'][k]['name'].split(':')[-1] for k in j['skins'][0]['joints']]
iH=nm.index('Head');hj=np.array(['Head' in n for n in nm]);wh=(W*hj[J]).sum(1)
def img(j,B,t):
    t=j['textures'][t];s=t.get('extensions',{}).get('EXT_texture_webp',{}).get('source',t.get('source'));v=j['bufferViews'][j['images'][s]['bufferView']];o=v.get('byteOffset',0);return Image.open(io.BytesIO(B[o:o+v['byteLength']])).convert('RGB')
OT=np.asarray(img(j,B,j['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']))
def weld(P,F):
    q=np.round((P-P.min(0))/np.ptp(P,0).max()*20000).astype(int);u,inv=np.unique(q,axis=0,return_inverse=True);return inv.reshape(-1)
inv=weld(P,F)
CUT=float(sys.argv[1]) if len(sys.argv)>1 else None
hd=wh>.5;fullh=hd[F].all(1)
# ---- đầu mới
j2,B2=load(D+'lan-dau-v1.glb');p2=j2['meshes'][0]['primitives'][0];A2=p2['attributes']
Q=acc(j2,B2,A2['POSITION']);NQ=acc(j2,B2,A2['NORMAL']);U2=acc(j2,B2,A2['TEXCOORD_0']);G=acc(j2,B2,p2['indices'])[:,0].astype(int).reshape(-1,3)
T2=np.asarray(img(j2,B2,0)).copy();h=T2.shape[0]
S=.2196;off=np.array([0,.8834-.555*S,-.014]);Q=Q*S+off
def samp(T,uv):
    H,Wd=T.shape[:2];return T[np.clip((uv[:,1]%1*H).astype(int),0,H-1),np.clip((uv[:,0]%1*Wd).astype(int),0,Wd-1)].astype(float)
cen=samp(T2,U2[G].mean(1));cc_=Q[G].mean(1);skinT=(cen.sum(1)>330)|((abs(cc_[:,0])<.036)&(cc_[:,1]>.872)&(cc_[:,1]<.8965)&(cc_[:,2]>.022))   # da sáng, tóc đen
e=lambda t:np.sort(np.concatenate([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]),1)
# vòng cổ của thân
ea=set(map(tuple,e(inv[F[fullh]])));eb=set(map(tuple,e(inv[F[~fullh]])));loop=np.unique(np.array(list(ea&eb)))
rep=np.zeros(inv.max()+1,int);rep[inv]=np.arange(len(P));LP=P[rep[loop]];print('vòng cổ thân',len(LP),'y',LP[:,1].min(),LP[:,1].max(),'x',np.ptp(LP[:,0]),'z',LP[:,2].min(),LP[:,2].max())
np.savez(D+'tam.npz',LP=LP);print('đầu mới y',Q.min(0),Q.max(0),'da',skinT.mean(),len(G))
# cỡ cổ mới ở độ cao vòng
yl=LP[:,1].mean();sv=np.unique(G[skinT]);n=Q[sv];n=n[abs(n[:,1]-yl)<.004];print('cổ mới ở y',yl,'x',np.ptp(n[:,0]),'z',n[:,2].min(),n[:,2].max(),len(n))
sk=(np.asarray(samp(OT,UV)));near=abs(P[:,1]-yl)<.008;near&=np.hypot(P[:,0],P[:,2]-LP[:,2].mean())<.05
print('màu cổ thân quanh vòng',np.median(sk[near],0),'mặt cũ',np.median(sk[(P[:,1]>.83)&(P[:,1]<.86)&(P[:,2]>.02)],0),'da mới',np.median(cen[skinT],0),'OT',OT.shape,'T2',T2.shape)
# ================= CẮT =================
Yc=.8145                                  # mặt cắt ngang cổ, ngay dưới cằm
def clip(V,F,keep_below,y):
    """cắt tam giác theo mặt y; V: ma trận thuộc tính, cột 0-2 là vị trí"""
    s=(V[:,1]-y)*(1 if keep_below else -1);ins=s<=0;out=[];V=list(V);mp={}
    def mid(a,b):
        k=(min(a,b),max(a,b))
        if k not in mp:t=s[a]/(s[a]-s[b]);V.append(V[a]*(1-t)+V[b]*t);mp[k]=len(V)-1
        return mp[k]
    for t in F:
        c=ins[t].sum()
        if c==3:out.append(t);continue
        if c==0:continue
        i=int(np.argmax(ins[t])) if c==1 else int(np.argmin(ins[t]));a,b,d=t[i],t[(i+1)%3],t[(i+2)%3]
        if c==1:out.append([a,mid(a,b),mid(a,d)])
        else:m,n=mid(a,b),mid(a,d);out+=[[m,b,d],[m,d,n]]
    return np.array(V),np.array(out),np.array(sorted(mp.values()))
nj=len(nm);WD=np.zeros((len(P),nj));np.add.at(WD,(np.repeat(np.arange(len(P)),4),J.reshape(-1)),W.reshape(-1))
# giữ phần không thuộc đầu, rồi cắt cổ
FB=F[~hd[F].any(1)|(~fullh&(P[F][:,:,1].max(1)<Yc))]
near=np.hypot(P[FB][:,:,0].mean(1),P[FB][:,:,2].mean(1)+.02)<.055
hi=P[FB][:,:,1].max(1)>Yc
V=np.concatenate([P,N,UV,WD],1);V1,F1,r1=clip(V,FB,True,Yc)
ring=V1[r1];print('thân giữ',len(F1),'/',len(F),'vòng',len(ring),'x',ring[:,0].min(),ring[:,0].max(),'z',ring[:,2].min(),ring[:,2].max())
# đầu mới: tóc giữ cả, da cắt dưới Yc
isS=np.zeros(len(Q),bool);isS[np.unique(G[skinT])]=1
Vh=np.concatenate([Q,NQ,U2],1)
OV=.0012
VS,FS,r2=clip(Vh,G[skinT],False,Yc-OV)
FH=G[~skinT]
# tam giác tóc/lõi sẫm nằm trong cổ dưới mặt cắt thì bỏ
c=Q[FH].mean(1);FH=FH[~((c[:,1]<Yc)&(np.hypot(c[:,0],c[:,2]+.02)<.031))]
# ---- ép cổ mới khít cổ thân
c0=np.array([ring[:,0].mean(),(ring[:,2].min()+ring[:,2].max())/2]);ang=lambda X:np.arctan2(X[:,0]-c0[0],X[:,2]-c0[1])
ra=ang(ring);rr=np.hypot(ring[:,0]-c0[0],ring[:,2]-c0[1]);o=np.argsort(ra);ra,rr,rn=ra[o],rr[o],ring[o][:,3:6]
bins=np.linspace(-np.pi,np.pi,73);
def duong(pts):
    a=ang(pts);o_=np.argsort(a);q=pts[o_][:,[0,2]];q=np.concatenate([q,q[:1]]);t_=np.linspace(0,1,24,endpoint=False)[None,:,None];d_=(q[:-1,None]*(1-t_)+q[1:,None]*t_).reshape(-1,2)
    X=np.stack([d_[:,0],0*d_[:,0],d_[:,1]],1);a=ang(X);r_=np.hypot(X[:,0]-c0[0],X[:,2]-c0[1]);o_=np.argsort(a);return np.interp(bins,a[o_],r_[o_],period=2*np.pi)
bins=np.linspace(-np.pi,np.pi,181);RB=duong(ring)
h2=VS[r2];ha=ang(h2);hr=np.hypot(h2[:,0]-c0[0],h2[:,2]-c0[1]);HB=duong(h2)
print('bán kính thân',RB[::9].round(4),'đầu',HB[::9].round(4))
def ss(x):x=np.clip(x,0,1);return x*x*(3-2*x)
y=VS[:,1];a=ang(VS);r=np.hypot(VS[:,0]-c0[0],VS[:,2]-c0[1]);k=np.interp(a,bins,(RB+.0001)/HB);t=1-ss((y-Yc)/.026)
# chỉ kéo phần cổ, không kéo cằm và má
neck=r<np.interp(a,bins,HB)*1.25;t=t*np.where(neck,1,0);f=1+(k-1)*t
VS[:,0]=c0[0]+(VS[:,0]-c0[0])*f;VS[:,2]=c0[1]+(VS[:,2]-c0[1])*f
rt=cKDTree(ring[:,:3])
def nco(V,w):
    n_=np.stack([V[:,0]-c0[0],np.zeros(len(V)),V[:,2]-c0[1]],1);n_/=np.linalg.norm(n_,axis=1,keepdims=True).clip(1e-9);n_[:,1]=.12;V[:,3:6]=V[:,3:6]*(1-w[:,None])+n_*w[:,None];V[:,3:6]/=np.linalg.norm(V[:,3:6],axis=1,keepdims=True)
rv=np.hypot(VS[:,0]-c0[0],VS[:,2]-c0[1]);nco(VS,(1-ss((VS[:,1]-.842)/.02))*(1-ss((rv-.0285)/.005)))
rb_=np.hypot(V1[:,0]-c0[0],V1[:,2]-c0[1]);nco(V1,ss((V1[:,1]-.782)/.02)*(1-ss((rb_-.034)/.014)))
# ---- gộp đầu
used=np.unique(FH);m=-np.ones(len(Q),int);m[used]=np.arange(len(used));VA=np.concatenate([VS,Vh[used]]);FA=np.concatenate([FS,m[FH]+len(VS)]);nS=len(VS)
u=np.unique(FA);m=-np.ones(len(VA),int);m[u]=np.arange(len(u));skinV=(np.arange(len(VA))<nS)[u];VA=VA[u];FA=m[FA]
# ---- pháp tuyến hình học làm mịn
def pt_min(V,F,lap,chi=None):
    q=np.round(V[:,:3]*2e4).astype(int);_,iv=np.unique(q,axis=0,return_inverse=True);iv=iv.reshape(-1);n_=np.zeros((iv.max()+1,3));fn=np.cross(V[F[:,1],:3]-V[F[:,0],:3],V[F[:,2],:3]-V[F[:,0],:3])
    f=iv[F]
    for i in range(3):np.add.at(n_,f[:,i],fn)
    n_/=np.linalg.norm(n_,axis=1,keepdims=True).clip(1e-12)
    ed=np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]])
    if chi is not None:
        ok_=np.zeros(iv.max()+1,bool);ok_[iv]=chi;ed=ed[ok_[ed].all(1)]
    for _ in range(lap):
        m=n_.copy();np.add.at(m,ed[:,0],n_[ed[:,1]]);np.add.at(m,ed[:,1],n_[ed[:,0]]);n_=m/np.linalg.norm(m,axis=1,keepdims=True).clip(1e-12)
    return n_[iv]
gs=pt_min(VA,FA,7,skinV);rn0=np.hypot(VA[:,0]-c0[0],VA[:,2]-c0[1]);nk=(1-ss((VA[:,1]-.842)/.02))*(1-ss((rn0-.0285)/.005));kk=(skinV*(1-nk))[:,None];VA[:,3:6]=VA[:,3:6]*(1-kk)+gs*kk;VA[:,3:6]/=np.linalg.norm(VA[:,3:6],axis=1,keepdims=True).clip(1e-9)
# ---- trọng số
W2=np.zeros((len(VA),nj));W2[:,iH]=1
ocol=samp(OT,UV);ok=(ocol.sum(1)>330)&(abs(P[:,0])<.035)&(P[:,1]>.79)&(P[:,1]<.87);tr=cKDTree(P[ok]);d,ix=tr.query(VA[:,:3],k=8);w=1/(d+1e-4);w/=w.sum(1,keepdims=True)
WT=(WD[ok][ix]*w[:,:,None]).sum(1);rnA=np.hypot(VA[:,0]-c0[0],VA[:,2]-c0[1]);b=(skinV*(1-ss((VA[:,1]-.822)/.02))*(1-ss((rnA-.0262)/.006)))[:,None]
# sát vòng cắt thì lấy đúng trọng số của vòng thân
_,ni=rt.query(VA[:,:3]);cl=ss(1-(VA[:,1]-Yc)/.008)[:,None];WT=WT*(1-cl)+ring[ni][:,8:]*cl
W2=W2*(1-b)+WT*b;W2/=W2.sum(1,keepdims=True)
print('đỉnh đầu mới',len(VA),'tam giác',len(FA))
# ---- màu: hòa da gần cổ theo màu cổ thân
rc=samp(OT,ring[:,6:8]);g=rc.sum(1)>420;print('màu vòng cổ thân',np.median(rc[g],0),g.mean());ra2=ang(ring[g]);RC=np.array([np.median(rc[g][abs((ra2-b+np.pi)%(2*np.pi)-np.pi)<.5],0) if (abs((ra2-b+np.pi)%(2*np.pi)-np.pi)<.5).any() else np.median(rc[g],0) for b in bins])
K=1024;Tn=np.asarray(Image.fromarray(T2).resize((K,K),Image.LANCZOS)).astype(np.float32).copy()

FL=np.array([246,194,152.])
# ================= MẶT, TÓC, MŨ, KÍNH =================
# pháp tuyến mặt: tròn đều như mặt vẽ, để bóng toon không loang
fy,fc=VA[:,1],np.array([0,.872,-.018]);d0=VA[:,:3]-fc;front=ss((VA[:,2]-.004)/.018)*skinV*ss((fy-.816)/.006)*np.maximum(ss((VA[:,4]+.85)/.5),ss((fy-.830)/.006))*(abs(VA[:,0])<.055)
nf=np.stack([d0[:,0]*.75,d0[:,1]*.22+.010,np.full(len(VA),.075)],1);nf/=np.linalg.norm(nf,axis=1,keepdims=True)
VA[:,3:6]=VA[:,3:6]*(1-front[:,None])+nf*front[:,None];VA[:,3:6]/=np.linalg.norm(VA[:,3:6],axis=1,keepdims=True)
# pháp tuyến tóc: pha hướng tỏa từ tâm đầu cho mảng sáng liền
hc=np.array([0,.895,-.018]);dh=VA[:,:3]-hc;dh/=np.linalg.norm(dh,axis=1,keepdims=True);hv=~skinV
VA[hv,3:6]=VA[hv,3:6]*.45+dh[hv]*.55;VA[:,3:6]/=np.linalg.norm(VA[:,3:6],axis=1,keepdims=True)
def bake(faces,fn):
    cov=np.zeros((K,K),bool)
    for t3 in faces:
        uv=VA[t3][:,6:8]*K;x0,y0=np.floor(uv.min(0)-2).astype(int);x1,y1=np.ceil(uv.max(0)+2).astype(int)
        X,Y=np.meshgrid(np.arange(max(x0,0),min(x1+1,K)),np.arange(max(y0,0),min(y1+1,K)));M=np.array([uv[1]-uv[0],uv[2]-uv[0]]).T;D=abs(np.linalg.det(M))
        if D<1e-6 or not X.size:continue
        l1,l2=np.linalg.solve(M,np.stack([X.ravel()+.5-uv[0,0],Y.ravel()+.5-uv[0,1]]));l0=1-l1-l2;e_=1.5*np.linalg.norm(uv.max(0)-uv.min(0))/D;q=(l0>-e_)&(l1>-e_)&(l2>-e_)
        if not q.any():continue
        pt=(l0[:,None]*VA[t3[0],:3]+l1[:,None]*VA[t3[1],:3]+l2[:,None]*VA[t3[2],:3])[q];I=(Y.ravel()[q],X.ravel()[q]);cov[I]=1
        if fn:Tn[I]=fn(pt,Tn[I])
    return cov
def hair(pt,c):
    a=np.arctan2(pt[:,0],pt[:,2]+.018);y=pt[:,1]
    st=.5+.5*np.sin(a*46+3*np.sin(a*9));st2=.5+.5*np.sin(a*23+1.7)
    base=np.array([46,42,50.]);deep=np.array([27,25,32.]);hi=np.array([112,106,128.])
    low=1-ss((y-.80)/.09);o=base*(1-.55*low[:,None])+deep*(.55*low[:,None]);o=o*(1-.16*(st2>.62)[:,None])
    r=np.exp(-((y-(.9555+.0045*st+.002*st2))/.0052)**2);r=np.clip((r-.35)*2.4,0,1)*(.55+.45*st)
    r2=np.exp(-((y-(.862+.006*st))/.007)**2)*(np.hypot(pt[:,0],pt[:,2]+.018)>.055);r=np.maximum(r,.38*np.clip((r2-.4)*2.2,0,1)*st)
    dark=(c.sum(1)<360)[:,None];n=o*(1-r[:,None])+hi*r[:,None];return np.where(dark,n,c)
covS=bake(FA[skinV[FA].all(1)],None);covH=bake(FA[~skinV[FA].any(1)],hair)
def mat(pt,c):
    c=c*FL/np.array([251,201,157.]);m=(abs(pt[:,0])<.040)&(pt[:,1]>.868)&(pt[:,1]<.906)&(pt[:,2]>.018);l=c.sum(1);k=(1-ss((l-230)/330))*m
    mm=(abs(pt[:,0])<.0235)&(pt[:,1]>.834)&(pt[:,1]<.850)&(pt[:,2]>.02);km=(ss((560-c.sum(1))/110)*mm)[:,None];c=c*(1-km)+np.array([92,44,46.])*km
    kc=((1-ss((pt[:,1]-.834)/.012))*(1-ss((np.hypot(pt[:,0],pt[:,2]+.019)-.030)/.006)))[:,None];return (c*(1-.45*k[:,None]))*(1-kc)+FL*kc
_seen=FA[skinV[FA].all(1)];_o=Tn.copy();_t=Tn;Tn=_o;_cv=np.zeros((K,K),bool)
_src=_t.copy();bake(_seen,lambda pt,c:c*0-1);_m=(Tn<0).all(2);Tn[:]=_src
_pos=np.zeros((K,K,3));_sv=Tn.copy();bake(_seen,lambda pt,c:pt);_pos=Tn.copy();Tn[:]=_sv;_yy,_xx=np.nonzero(_m);Tn[_yy,_xx]=mat(_pos[_yy,_xx].astype(float),_sv[_yy,_xx])
# ô màu phẳng cho mũ, kính: tìm chỗ trống trong ảnh màu
import cv2
free=~(covS|covH);free[:14]=free[-14:]=0;free[:,:14]=free[:,-14:]=0;free=cv2.erode(free.astype(np.uint8),np.ones((22,22),np.uint8));sw=[]
COL=dict(da=tuple(FL),trang=(247,247,250),xam=(206,210,222),gong=(38,36,48),kinh=(74,62,84),loa=(150,140,166),duoi=(176,182,198))
for n_ in COL:
    yy,xx=np.unravel_index(np.argmax(free),free.shape);assert free[yy,xx],'hết chỗ trống';Tn[yy-10:yy+10,xx-10:xx+10]=COL[n_];free[max(0,yy-24):yy+24,max(0,xx-24):xx+24]=0;sw.append(((xx+.0)/K,(yy+.0)/K))
SW=dict(zip(COL,sw))
# vành mũ ôm theo tóc thật
Hh=VA[~skinV]
def rad(y,b,w=.0045):
    q=Hh[abs(Hh[:,1]-y)<w];a=np.arctan2(q[:,0],q[:,2]+.018);r=np.hypot(q[:,0],q[:,2]+.018);return np.array([r[abs((a-t+np.pi)%(2*np.pi)-np.pi)<.16].max(initial=.05) for t in b])
XV=[];XF=[]
def add(P_,F_,col,fl=False):
    P_=np.asarray(P_,float);F_=np.asarray(F_,int)
    n=np.zeros_like(P_);fn_=np.cross(P_[F_[:,1]]-P_[F_[:,0]],P_[F_[:,2]]-P_[F_[:,0]])
    for i in range(3):np.add.at(n,F_[:,i],fn_)
    n/=np.linalg.norm(n,axis=1,keepdims=True).clip(1e-12);b0=sum(len(v) for v in XV)
    c=np.array([SW[col]] if isinstance(col,str) else [SW[x] for x in col]);XV.append(np.concatenate([P_,n,np.broadcast_to(c,(len(P_),2))],1));XF.append(F_+b0)
nb_=48;an=np.linspace(-np.pi,np.pi,nb_,endpoint=False)
def smooth(r):
    f=np.fft.rfft(r);f[7:]=0;return np.maximum(np.fft.irfft(f,len(r)),r-.0008)
tilt=lambda a:.007*np.cos(a)     # trước cao hơn sau một chút
y0_,y1_=.911,.932
R0=smooth(rad(y0_,an))+.0022;R1=smooth(rad(y1_,an))+.0022
def ringp(R,y,dr):return np.stack([(R+dr)*np.sin(an),y+tilt(an),-.018+(R+dr)*np.cos(an)],1)
pr=[ringp(R0,y0_,-.004),ringp(R0,y0_,.0006),ringp((R0+R1)/2,(y0_+y1_)/2,.0014),ringp(R1,y1_,.0006),ringp(R1,y1_,-.004)]
P_=np.concatenate(pr);F_=[]
for k in range(len(pr)-1):
    for i in range(nb_):
        a_,b_=k*nb_+i,k*nb_+(i+1)%nb_;c_,d_=a_+nb_,b_+nb_;F_+=[[a_,b_,d_],[a_,d_,c_]]
add(P_,F_,'trang')
# lưỡi trai
nu,nv=17,6;ua=np.linspace(-1.12,1.12,nu);Rb=np.interp(ua,an,R0)+.0004;top=[];
for v_ in np.linspace(0,1,nv):
    cw_=np.cos(ua/1.12*np.pi/2)**.6;ln=.031952*v_*cw_;dr=(-.010*v_**1.3+.0045*np.sin(v_*np.pi))*cw_
    x=Rb*np.sin(ua)*(1+.10*v_*np.cos(ua/1.12*np.pi/2));z=-.018+Rb*np.cos(ua)+ln
    top.append(np.stack([x,y0_+.004+tilt(ua)+dr-.009*(x/.06)**2*v_*cw_,z],1))
top=np.array(top);th=.0016;bot=top.copy();bot[:,:,1]-=th
Fg=[]
for i in range(nv-1):
    for k in range(nu-1):
        a_,b_=i*nu+k,i*nu+k+1;Fg+=[[a_,a_+nu,b_],[b_,a_+nu,b_+nu]]
Fg=np.array(Fg);add(top.reshape(-1,3),Fg,'trang');add(bot.reshape(-1,3),Fg[:,::-1],'duoi')
ed=np.concatenate([top[-1],bot[-1]]);add(ed,[f for k in range(nu-1) for f in([k,nu+k,k+1],[k+1,nu+k,nu+k+1])],'xam')
# kính râm gác trên vành
def lens(sx):
    m=20;t_=np.linspace(0,2*np.pi,m,endpoint=False);sq=lambda c,e_:np.sign(c)*abs(c)**e_
    lx=.0205*sq(np.cos(t_),.62);ly=.0118*sq(np.sin(t_),.62)-.0012*np.cos(t_)*sx*0
    cx=sx*.0232
    def P3(k_,dz):
        x=cx+lx*k_;y=.9472+ly*k_;rr=np.interp(np.arctan2(x,.09),an,(R1+R0)/2);z=-.018+np.sqrt(np.maximum(rr**2-x**2,1e-6))+.0075-(y-.9472)*.42+dz;return np.stack([x,y,z],1)
    o1,o2,i1,i2=P3(1,-.0035),P3(1,.0012),P3(.80,.0016),P3(.80,-.0002)
    def st(a_,b_,c_):
        q_=np.concatenate([a_,b_]);add(q_,[f for k in range(m) for f in([k,(k+1)%m,m+k],[(k+1)%m,m+(k+1)%m,m+k])],c_)
    st(o1,o2,'gong');st(o2,i1,'gong');st(i1,i2,'gong')
    ctr=P3(np.zeros(m),0)[:1]+[0,0,.0010];add(np.concatenate([i2,ctr]),[[k,(k+1)%m,m] for k in range(m)],'kinh')
    # vệt loá
    g_=np.array([[-.006,.0062],[-.001,.0062],[-.0062,-.0055],[-.0098,-.0040]]);gx=cx+g_[:,0];gy=.9472+g_[:,1]
    k_=np.concatenate([i2,ctr]);tz=cKDTree(k_[:,:2]);
    rr=np.interp(np.arctan2(gx,.09),an,(R1+R0)/2);gz=-.018+np.sqrt(rr**2-gx**2)+.0075-(gy-.9472)*.42+.0016;add(np.stack([gx,gy,gz],1),[[0,2,1],[0,3,2]],'loa')
    # gọng ôm về sau
    tt=np.linspace(0,1,7);aa=sx*(.40+tt*1.15);R_=np.interp(aa,an,smooth(rad(.9465,an)))+.0016+.004*(1-tt)**3;yc=.9465+tilt(aa)*.3-.004*tt
    c1=np.stack([R_*np.sin(aa),yc+.0022,-.018+R_*np.cos(aa)],1);c2=c1-[0,.0044,0];q_=np.concatenate([c1,c2]);f_=[f for k in range(6) for f in([k,7+k,k+1],[k+1,7+k,8+k])];add(q_,np.array(f_)[:,::(1 if sx>0 else -1)],'gong')
lens(1);lens(-1)
rr=(R0+R1).max()/2;zb=-.018+np.interp(0,an,(R1+R0)/2)+.0078
bx=np.array([[-.005,0.0475,0],[.005,.0475,0],[.005,.0440,0],[-.005,.0440,0]])+[0,.9,zb+.0008];add(bx,[[0,3,1],[1,3,2]],'gong')
kbat=sum(len(v) for v in XV[:4]);XV=np.concatenate(XV);XF=np.concatenate(XF);print('mũ và kính',len(XF),'tam giác')
FA=np.concatenate([FA,XF+len(VA)]);VA=np.concatenate([VA,XV]);wx=np.zeros((len(XV),nj));wx[:,iH]=1;W2=np.concatenate([W2,wx]);skinV=np.concatenate([skinV,np.zeros(len(XV),bool)])
buf=io.BytesIO();Image.fromarray(Tn.clip(0,255).astype(np.uint8)).save(buf,'WEBP',quality=88,method=6)
# ================= GHI GLB =================

KB=OT.shape[0];OB=OT.astype(np.float32).copy();MK=np.asarray(Image.open('site/neon/lan.mask.png').convert('RGB').resize((KB,KB),Image.BILINEAR)).max(2);WM=np.zeros((KB,KB),np.float32);YM=np.zeros((KB,KB),np.float32)
for t3 in F1:
    if V1[t3,1].max()<.60:continue
    uv=V1[t3][:,6:8]*KB;x0,y0=np.floor(uv.min(0)-3).astype(int);x1,y1=np.ceil(uv.max(0)+3).astype(int);X,Y=np.meshgrid(np.arange(max(x0,0),min(x1+1,KB)),np.arange(max(y0,0),min(y1+1,KB)));M=np.array([uv[1]-uv[0],uv[2]-uv[0]]).T;De_=abs(np.linalg.det(M))
    if De_<1e-6 or not X.size:continue
    l1,l2=np.linalg.solve(M,np.stack([X.ravel()+.5-uv[0,0],Y.ravel()+.5-uv[0,1]]));l0=1-l1-l2;e_=2*np.linalg.norm(uv.max(0)-uv.min(0))/De_;q=(l0>-e_)&(l1>-e_)&(l2>-e_)
    if not q.any():continue
    yy=(l0*V1[t3[0],1]+l1*V1[t3[1],1]+l2*V1[t3[2],1])[q];I=(Y.ravel()[q],X.ravel()[q]);WM[I]=np.maximum(WM[I],ss((yy-.63)/.09));YM[I]=np.maximum(YM[I],yy)
c_=OB;su=c_.sum(2);sk_=(MK<40)&(c_[:,:,0]>=c_[:,:,1])&(c_[:,:,1]>=c_[:,:,2]-6)&(c_[:,:,0]-c_[:,:,2]>12)&((c_[:,:,1]>.5*c_[:,:,0])|(su<300));nau=(YM>.770)&(c_[:,:,0]>c_[:,:,1]+14)&(c_[:,:,1]>=c_[:,:,2]-10)&(su<470)&(c_[:,:,0]-c_[:,:,2]>16);nau=cv2.dilate(nau.astype(np.uint8),np.ones((5,5),np.uint8))>0;nau&=(YM>.768)&(su<560)&(c_[:,:,2]<c_[:,:,0]+6);nau|=(YM>.745)&(YM<=.772)&(c_[:,:,0]>c_[:,:,1]+14)&(c_[:,:,1]>=c_[:,:,2]-10)&(su<345);print('điểm nâu',nau.sum());sk_=sk_|nau;wk=cv2.GaussianBlur((WM*sk_).astype(np.float32),(0,0),1.2)*sk_
rt_=su/FL.sum();dt=np.where(rt_>.86,np.clip(.80+.20*rt_,0,1),1)[:,:,None];OB=c_*(1-wk[:,:,None])+FL*dt*wk[:,:,None]
NM=np.asarray(img(j,B,j['materials'][0]['normalTexture']['index'])).astype(np.float32);wn=cv2.resize(wk,(NM.shape[1],NM.shape[0]),interpolation=cv2.INTER_AREA)[:,:,None];NM=NM*(1-wn)+np.array([128,128,255.])*wn
def web(a,q):
    f=io.BytesIO();Image.fromarray(a.clip(0,255).astype(np.uint8)).save(f,'WEBP',quality=q,method=6);return f.getvalue()
RE={j['textures'][j['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']]['extensions']['EXT_texture_webp']['source']:web(OB,88),j['textures'][j['materials'][0]['normalTexture']['index']]['extensions']['EXT_texture_webp']['source']:web(NM,80)}
# ================= XƯƠNG TÓC, MÍ MẮT =================
from scipy.interpolate import griddata
nt=10;ta=(np.arange(nt)+.5)*2*np.pi/nt-np.pi;hc2=np.array([0,-.018]);Hy=.880
bp=np.stack([.062*np.sin(ta),np.full(nt,Hy),hc2[1]+.062*np.cos(ta)],1)
W2=np.concatenate([W2,np.zeros((len(W2),nt+2))],1);nh=len(skinV)-len(XV);hairV=np.zeros(len(VA),bool);hairV[:nh]=~skinV[:nh]
a_=np.arctan2(VA[:,0],VA[:,2]-hc2[1]);r_=np.hypot(VA[:,0],VA[:,2]-hc2[1]);sw_=np.where(hairV,.92*ss((Hy-VA[:,1])/.062)**1.3*ss((r_-.030)/.016),0)
g_=((a_+np.pi)/(2*np.pi)*nt-.5);i0=np.floor(g_).astype(int);f_=ss(g_-i0)
W2[:,iH]-=sw_*W2[:,iH];ix_=np.arange(len(VA));W2[ix_,nj+i0%nt]+=sw_*(1-f_);W2[ix_,nj+(i0+1)%nt]+=sw_*f_
mp_=[];fs_=skinV&(VA[:,2]>.0)&(VA[:,1]>.86)&(VA[:,1]<.91);FX=VA[fs_].copy()
for si,sx in enumerate((-1,1)):
    cx,cy=sx*.0257,.8832;nu_,nv_=13,6;u_=np.linspace(-1,1,nu_);el=np.sqrt(np.clip(1-.93*u_**2,0,1));tp=cy+.0098*el-.0006;bt=cy-.0072*el+.0012*0
    pts=[]
    for v_ in np.linspace(0,1,nv_):pts.append(np.stack([cx+.0172*u_,tp*(1-v_)+bt*v_],1))
    g2=np.concatenate(pts);z=griddata(FX[:,:2],FX[:,2],g2,method='linear');z=np.where(np.isnan(z),griddata(FX[:,:2],FX[:,2],g2,method='nearest'),z)+.0014
    P3_=np.column_stack([g2,z]);lash=P3_[-nu_:].copy();l2_=lash.copy();l2_[:,1]+=.0016*np.sqrt(np.clip(1-.8*u_**2,0,1));lash[:,2]+=.0004;l2_[:,2]+=.0004
    n_=np.array([0,.12,.99])
    def them(P_,F_,col):
        global VA,FA,W2
        X_=np.concatenate([P_,np.broadcast_to(n_,P_.shape),np.broadcast_to(np.array(SW[col]),(len(P_),2))],1);FA=np.concatenate([FA,np.asarray(F_)+len(VA)]);VA=np.concatenate([VA,X_]);w_=np.zeros((len(P_),nj+nt+2));w_[:,nj+nt+si]=1;W2=np.concatenate([W2,w_])
    gf=[f for a in range(nv_-1) for b in range(nu_-1) for f in([a*nu_+b,(a+1)*nu_+b,a*nu_+b+1],[a*nu_+b+1,(a+1)*nu_+b,(a+1)*nu_+b+1])]
    them(P3_,gf,'da');them(np.concatenate([l2_,lash]),[f for b in range(nu_-1) for f in([b,nu_+b,b+1],[b+1,nu_+b,nu_+b+1])],'gong');mp_.append([cx,cy+.0092,float(z.mean())])
bp=np.concatenate([bp,np.array(mp_)]);V1=np.concatenate([V1,np.zeros((len(V1),nt+2))],1)
# ---- giảm lưới thân, giữ mép cổ và mép ảnh
import subprocess,os
np.concatenate([V1[:,:8]]).astype(np.float32).tofile(D+'v.bin');F1.astype(np.uint32).tofile(D+'f.bin');open(D+'gon.mjs','w').write('''import {MeshoptSimplifier as S} from 'meshoptimizer';import fs from 'node:fs';await S.ready;const b=n=>{const x=fs.readFileSync(n);return x.buffer.slice(x.byteOffset,x.byteOffset+x.length)};const V=new Float32Array(b(process.argv[2]+'v.bin')),I=new Uint32Array(b(process.argv[2]+'f.bin'));const n=V.length/8,P=new Float32Array(n*3),A=new Float32Array(n*5);for(let i=0;i<n;i++){for(let k=0;k<3;k++)P[i*3+k]=V[i*8+k];for(let k=0;k<5;k++)A[i*5+k]=V[i*8+3+k]}const lock=new Uint8Array(n);for(let i=0;i<n;i++)if(P[i*3+1]>.79)lock[i]=1;const [ix,e]=S.simplifyWithAttributes(I,P,3,A,5,[.3,.3,.3,1,1],lock,+process.argv[3]*3,.02,[]);console.log('thân',I.length/3,'->',ix.length/3,'sai số',e);fs.writeFileSync(process.argv[2]+'g.bin',Buffer.from(ix.buffer,ix.byteOffset,ix.byteLength))''')
print(subprocess.run(['node',D+'gon.mjs',D,'10400'],capture_output=True,text=True).stdout);F1=np.fromfile(D+'g.bin',np.uint32).reshape(-1,3).astype(int)
bv=[];blob=b''
def put(b,target=None):
    global blob
    blob+=b'\0'*(-len(blob)%4);v={'buffer':0,'byteOffset':len(blob),'byteLength':len(b)}
    if target:v['target']=target
    blob+=b;bv.append(v);return len(bv)-1
ac=[]
def ACC(x,ct,ty,target=34962,norm=False,mm=False):
    a={'bufferView':put(x.tobytes(),target),'componentType':ct,'count':len(x),'type':ty}
    if norm:a['normalized']=True
    if mm:a['min']=x.min(0).tolist();a['max']=x.max(0).tolist()
    ac.append(a);return len(ac)-1
def prim(V,F,Wd,mat):
    ex=V[:,8:11] if mat==1 else None
    u=np.unique(F);m=-np.ones(len(V),int);m[u]=np.arange(len(u));F=m[F];V=V[u];Wd=Wd[u];o=np.argsort(-Wd,1)[:,:4];w=np.take_along_axis(Wd,o,1);w/=w.sum(1,keepdims=True);w8=np.round(w*255).astype(int);w8[:,0]+=255-w8.sum(1);o=np.where(w8>0,o,0)
    n=V[:,3:6]/np.linalg.norm(V[:,3:6],axis=1,keepdims=True).clip(1e-9);i8=np.zeros((len(V),4),np.int8);i8[:,:3]=np.round(n*127)
    v=put(i8.tobytes(),34962);bv[v]['byteStride']=4;ac.append({'bufferView':v,'componentType':5120,'normalized':True,'count':len(V),'type':'VEC3'});na=len(ac)-1;XT={}
    if ex is not None:
        e8=np.zeros((len(V),4),np.int8);e8[:,:3]=np.round(ex[u].clip(-1,1)*127);v=put(e8.tobytes(),34962);bv[v]['byteStride']=4;ac.append({'bufferView':v,'componentType':5120,'normalized':True,'count':len(V),'type':'VEC3'});XT={'_VIEN':len(ac)-1}
    return {'attributes':{**XT,'POSITION':ACC(V[:,:3].astype(np.float32),5126,'VEC3',mm=True),'NORMAL':na,'TEXCOORD_0':ACC(V[:,6:8].astype(np.float32),5126,'VEC2'),'JOINTS_0':ACC(o.astype(np.uint8),5121,'VEC4'),'WEIGHTS_0':ACC(w8.astype(np.uint8),5121,'VEC4',norm=True)},'indices':ACC(F.astype(np.uint16).reshape(-1),5123,'SCALAR',34963),'material':mat}
nAll=len(VA);nSk=nh;gv=pt_min(VA,FA,1);th_=np.full(nAll,.85);X,Y,Z=VA[:,0],VA[:,1],VA[:,2]
isk=np.zeros(nAll,bool);isk[:nh]=skinV[:nh];th_[isk]=.8
gan=lambda cx,cy,rx,ry:np.exp(-(((X-cx)/rx)**2+((Y-cy)/ry)**2)**2)
mt=isk&(Z>.012)
th_=np.where(mt,(th_-(th_+.45)*gan(0,.8425,.0255,.0085))*(1-.55*gan(0,.8585,.012,.010))*(1-gan(.0257,.8832,.022,.013))*(1-gan(-.0257,.8832,.022,.013)),th_)
tv=np.zeros(nAll,bool);tv[:nh]=~skinV[:nh];tv[nh:nh+kbat]=1;gv[tv]=VA[tv,3:6];th_[tv]=.95
k_=isk*(1-ss((Y-Yc)/.012));gv=gv*(1-k_[:,None])+VA[:,3:6]*k_[:,None];gv/=np.linalg.norm(gv,axis=1,keepdims=True).clip(1e-9);th_=th_*(1-k_)+k_
th_[nh:nh+kbat]=.8;th_[nh+kbat:nh+len(XV)]=.45;th_[nh+len(XV):]=0
VI=gv*th_[:,None]
prims=[prim(V1,F1,V1[:,8:],0),prim(np.concatenate([VA,VI],1),FA,W2,1)]
imgs=[]
for ii,im in enumerate(j['images']):
    v=j['bufferViews'][im['bufferView']];o=v.get('byteOffset',0);imgs.append({'mimeType':im['mimeType'],'bufferView':put(RE.get(ii) or B[o:o+v['byteLength']])})
imgs.append({'mimeType':'image/webp','bufferView':put(buf.getvalue())})
sk=dict(j['skins'][0]);ib=acc(j,B,sk['inverseBindMatrices']).astype(np.float32);
from scipy.spatial.transform import Rotation as Ro
Mh=np.linalg.inv(ib[iH].reshape(4,4).T.astype(float));sc=np.linalg.norm(Mh[:3,:3],axis=0);Rh=Mh[:3,:3]/sc;print('co xương đầu',sc);nodes=json.loads(json.dumps(j['nodes']));hn=sk['joints'][iH];ch=[]
for i,p_ in enumerate(bp):
    lt=np.linalg.inv(Mh)@np.array([*p_,1]);q=Ro.from_matrix(Rh.T).as_quat();nd={'name':('toc%d'%i if i<nt else 'mi%d'%(i-nt)),'translation':lt[:3].tolist(),'rotation':q.tolist(),'scale':(1/sc).tolist()}
    if i>=nt:nd['scale']=(.001/sc).tolist()
    nodes.append(nd);ch.append(len(nodes)-1);I4=np.eye(4);I4[:3,3]=-p_;ib=np.concatenate([ib,I4.T.reshape(1,16).astype(np.float32)])
nodes[hn]['children']=nodes[hn].get('children',[])+ch;sk['joints']=sk['joints']+ch;sk['inverseBindMatrices']=ACC(ib.astype(np.float32),5126,'MAT4',None)
out={k:v for k,v in j.items() if k not in('buffers','bufferViews','accessors','meshes','images','skins')}
out['textures']=j['textures']+[{'extensions':{'EXT_texture_webp':{'source':len(imgs)-1}},'sampler':0}] if j.get('samplers') else j['textures']+[{'extensions':{'EXT_texture_webp':{'source':len(imgs)-1}}}]
out['nodes']=nodes;out['materials']=[j['materials'][0],{'name':'dau','doubleSided':True,'pbrMetallicRoughness':{'baseColorTexture':{'index':len(out['textures'])-1},'metallicFactor':0,'roughnessFactor':.8}}]
out['meshes']=[{'name':'lan','primitives':prims}];out['images']=imgs;out['skins']=[sk];out['accessors']=ac;out['bufferViews']=bv;blob+=b'\0'*(-len(blob)%4);out['buffers']=[{'byteLength':len(blob)}]
js=json.dumps(out,separators=(',',':')).encode();js+=b' '*(-len(js)%4)
open(D+'lan-moi.glb','wb').write(struct.pack('<III',0x46546C67,2,28+len(js)+len(blob))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(blob),0x004E4942)+blob);print('ghi',28+len(js)+len(blob),'byte · tam giác',len(F1)+len(FA))
