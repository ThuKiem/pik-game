"""Ghép đầu mới của Su (Tripo P2.0) vào thân cũ. Chạy: python3 mau/dau-su/ghep.py <thư mục tạm có su-goc.glb, su-dau-v1.glb> site/neon/su.mask.png site/su.glb
Cần numpy, scipy, opencv-python, Pillow và gói node meshoptimizer."""
import sys,json,struct,io,subprocess
import numpy as np,cv2
from PIL import Image
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.interpolate import griddata
from scipy.spatial.transform import Rotation as Ro
import os;DAY=os.path.dirname(os.path.abspath(__file__))
exec(open(DAY+'/../dau-lan/topo.py').read().split("import re\nroot=")[0])
D,MASK,RA=sys.argv[1].rstrip('/')+'/',sys.argv[2],sys.argv[3]
def ss(x):x=np.clip(x,0,1);return x*x*(3-2*x)
def img(j,B,t):
    t=j['textures'][t];s=t.get('extensions',{}).get('EXT_texture_webp',{}).get('source',t.get('source'));v=j['bufferViews'][j['images'][s]['bufferView']];o=v.get('byteOffset',0);return Image.open(io.BytesIO(B[o:o+v['byteLength']])).convert('RGB')
def samp(T,uv):
    H,Wd=T.shape[:2];return T[np.clip((uv[:,1]%1*H).astype(int),0,H-1),np.clip((uv[:,0]%1*Wd).astype(int),0,Wd-1)].astype(float)
def weld(P,s=2e4):
    _,iv=np.unique(np.round((P-P.min(0))*s).astype(int),axis=0,return_inverse=True);return iv.reshape(-1)
def edges(F):return np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]])
# ---- thân cũ
j,B=load(D+'su-goc.glb');p=j['meshes'][0]['primitives'][0];A=p['attributes'];M0=j['materials'][0];BC=M0['pbrMetallicRoughness']['baseColorTexture']['index']
P=acc(j,B,A['POSITION']);N=acc(j,B,A['NORMAL']);UV=acc(j,B,A['TEXCOORD_0']);J=acc(j,B,A['JOINTS_0']).astype(int);W=acc(j,B,A['WEIGHTS_0']);W=W/W.sum(1,keepdims=True)
F=acc(j,B,p['indices'])[:,0].astype(int).reshape(-1,3);nm=[j['nodes'][k]['name'].split(':')[-1] for k in j['skins'][0]['joints']];nj=len(nm);iH=nm.index('Head')
OT=np.asarray(img(j,B,BC));WD=np.zeros((len(P),nj));np.add.at(WD,(np.repeat(np.arange(len(P)),4),J.reshape(-1)),W.reshape(-1))
# ---- đầu mới
S,OFF,Yc=.2293,np.array([-.0042,.7582,float(sys.argv[4]) if len(sys.argv)>4 else -.0050]),.7645
j2,B2=load(D+'su-dau-v1.glb');p2=j2['meshes'][0]['primitives'][0];A2=p2['attributes'];Q=acc(j2,B2,A2['POSITION'])*S+OFF;NQ=acc(j2,B2,A2['NORMAL']);U2=acc(j2,B2,A2['TEXCOORD_0']);G=acc(j2,B2,p2['indices'])[:,0].astype(int).reshape(-1,3);T2=np.asarray(img(j2,B2,0))
k=(P[:,1].max()-OFF[1])/(Q[:,1].max()-OFF[1]);Q[:,1]=OFF[1]+(Q[:,1]-OFF[1])*k      # đỉnh đầu bằng bản cũ, để tỷ lệ thân không đổi
iv=weld(Q,8e4);f=iv[G];n=iv.max()+1;c=connected_components(coo_matrix((np.ones(2*len(f)),(np.r_[f[:,0],f[:,1]],np.r_[f[:,1],f[:,2]])),(n,n)),False)[1][f[:,0]];big=np.argsort(-np.bincount(c))
med=[np.median(samp(T2,U2[G[c==x]].mean(1)),0).sum() for x in big[:2]];da=big[int(np.argmax(med))];skinT=c==da;print('khối',np.bincount(c),'da',skinT.sum(),'tóc',(~skinT).sum())
# ================= THÂN: bỏ đầu cũ, cắt ngang cổ =================
def clip(V,F,y):
    s=V[:,1]-y;ins=s<=0;out=[];V=list(V);mp={}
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
cen=P[F].mean(1);col=samp(OT,UV[F].mean(1));lo=P[F][:,:,1].min(1)<Yc;toc=(col.sum(1)<330)&(col[:,2]/col[:,0].clip(1)>.42)&(cen[:,1]>.750)&(np.hypot(cen[:,0],cen[:,2])<.09);cam_=(cen[:,1]>.755)&(cen[:,2]>.022)
FB=F[lo&~toc&~cam_];V1,F1,r1=clip(np.concatenate([P,N,UV,WD],1),FB,Yc)
# giữ mảng thân lớn nhất, bỏ vụn tóc cũ
w_=weld(V1[:,:3]);f=w_[F1];n=w_.max()+1;c=connected_components(coo_matrix((np.ones(2*len(f)),(np.r_[f[:,0],f[:,1]],np.r_[f[:,1],f[:,2]])),(n,n)),False)[1];bc=np.bincount(c[f[:,0]]);F1=F1[c[f[:,0]]==bc.argmax()];print('thân giữ',len(F1),'/',len(F),'mảng',np.sort(bc)[::-1][:5])
r1=np.intersect1d(r1,np.unique(F1));ring=V1[r1];c0=np.array([0,(ring[:,2].min()+ring[:,2].max())/2]);print('vòng cổ',len(ring),'x',ring[:,0].min().round(4),ring[:,0].max().round(4),'z',ring[:,2].min().round(4),ring[:,2].max().round(4))
f=w_[F1];e=np.sort(edges(f),1);ue,cnt=np.unique(e,axis=0,return_counts=True);bd=ue[cnt==1];rp=np.zeros(n,int);rp[w_]=np.arange(len(V1));by=V1[rp[bd]][:,:,1];print('cạnh hở quanh cổ',((by>.74)&(by<Yc-1e-4)).any(1).sum(),'cạnh trên mặt cắt',(by>Yc-1e-4).all(1).sum())
ang=lambda X:np.arctan2(X[:,0]-c0[0],X[:,2]-c0[1]);rad_=lambda X:np.hypot(X[:,0]-c0[0],X[:,2]-c0[1]);bins=np.linspace(-np.pi,np.pi,181)
def duong(seg):
    t_=np.linspace(0,1,24)[None,:,None];d=(seg[:,None,0]*(1-t_)+seg[:,None,1]*t_).reshape(-1,3);a=ang(d);r=rad_(d);o=np.zeros(len(bins))
    for i,b in enumerate(bins):
        m=abs((a-b+np.pi)%(2*np.pi)-np.pi)<.035;o[i]=r[m].max() if m.any() else np.nan
    g=~np.isnan(o);return np.interp(bins,bins[g],o[g],period=2*np.pi)
rs=bd[(by>Yc-1e-4).all(1)];RB=duong(V1[rp[rs]][:,:,:3]);Rm=RB.max();print('bán kính cổ thân',RB[::18].round(4))
# ================= CỔ MỚI: bỏ nắp đáy, kéo mép đáy khít vòng cổ thân =================
Vh=np.concatenate([Q,NQ,U2],1);FS=G[skinT];fn=np.cross(Q[FS[:,1]]-Q[FS[:,0]],Q[FS[:,2]]-Q[FS[:,0]]);fn/=np.linalg.norm(fn,axis=1,keepdims=True).clip(1e-12);cs=Q[FS].mean(1)
nap=(fn[:,1]<-.8)&(np.hypot(cs[:,0],cs[:,2]+.005)<.033)&(cs[:,1]<.7695)&(cs[:,2]<.0225);print('nắp đáy cổ',nap.sum());FS=FS[~nap]
wq=weld(Q,8e4);f=wq[FS];ue,cnt=np.unique(np.sort(edges(f),1),axis=0,return_counts=True);bd2=ue[cnt==1];rq=np.zeros(wq.max()+1,int);rq[wq]=np.arange(len(Q));print('cạnh mép cổ mới',len(bd2),'y',Q[rq[bd2]][:,:,1].min().round(4),Q[rq[bd2]][:,:,1].max().round(4))
sg=Q[rq[bd2]];sg=sg[(sg[:,:,1]<.775).all(1)&(np.hypot(sg[:,:,0],sg[:,:,2]).max(1)<.05)];HB=duong(sg);t_=np.linspace(0,1,24)[None,:,None];d=(sg[:,None,0]*(1-t_)+sg[:,None,1]*t_).reshape(-1,3);a=ang(d);YB=np.array([np.median(d[abs((a-b+np.pi)%(2*np.pi)-np.pi)<.05,1]) if (abs((a-b+np.pi)%(2*np.pi)-np.pi)<.05).any() else np.nan for b in bins]);g=~np.isnan(YB);YB=np.interp(bins,bins[g],YB[g],period=2*np.pi);print('đáy cổ mới y',YB[::18].round(4),'r',HB[::18].round(4))
VS=Vh.copy();a=ang(VS);r=rad_(VS);hb=np.interp(a,bins,HB);yb=np.interp(a,bins,YB);rb=np.interp(a,bins,RB)
neck=1-ss((r/hb-1.12)/.18);h=VS[:,1]-yb;ty=(1-ss(h/.017))*neck;tr=(1-ss(h/.024))*neck
VS[:,1]+=(Yc-.0010-yb)*ty;f_=1+((rb+.0002)/hb-1)*tr;VS[:,0]=c0[0]+(VS[:,0]-c0[0])*f_;VS[:,2]=c0[1]+(VS[:,2]-c0[1])*f_
print('mép cổ mới sau khi kéo: y',VS[rq[bd2]][:,:,1].min().round(4),VS[rq[bd2]][:,:,1].max().round(4))
FH=G[~skinT]
iq=weld(Q,8e4);nq=iq.max()+1;sv_=np.unique(FS);X_,Y_,Z_=VS[:,0],VS[:,1],VS[:,2]
dm=np.hypot(X_/.0205,(Y_-.7950)/.0095);mk=np.zeros(len(VS),bool);mk[sv_]=1;vg=mk&(dm>1.25)&(dm<2.4)&(Z_>.03)&(abs(X_)<.036)     # khe miệng gấp vào trong: phủ phẳng theo mặt quanh nó
from scipy.interpolate import RBFInterpolator
_,u1=np.unique(iq[vg],return_index=True);gv_=np.flatnonzero(vg)[u1];rb_=RBFInterpolator(VS[gv_][:,:2],VS[gv_,2],smoothing=1e-7,kernel='thin_plate_spline');tr=mk&(dm<1.35)&(Z_>.015);wz=1-ss((dm[tr]-1.05)/.30);VS[tr,2]=VS[tr,2]*(1-wz)+rb_(VS[tr][:,:2])*wz;print('đỉnh miệng phủ phẳng',tr.sum())
tt=VS[FS][:,:,:3];nz=np.cross(tt[:,1]-tt[:,0],tt[:,2]-tt[:,0])[:,2];ng=tr_=np.zeros(len(VS),bool);tr_[tr]=1;ng=tr_[FS].any(1)&(nz<=1e-12);FS=FS[~ng];print('mặt gấp ngược bỏ',ng.sum())
sv_=np.unique(FS);tn=np.zeros((nq,3));tf=np.cross(VS[FS[:,1],:3]-VS[FS[:,0],:3],VS[FS[:,2],:3]-VS[FS[:,0],:3])
for i in range(3):np.add.at(tn,iq[FS[:,i]],tf)
tn/=np.linalg.norm(tn,axis=1,keepdims=True).clip(1e-12)
smp=np.concatenate([VS[sv_,:3],VS[FS][:,:,:3].mean(1)]);smn=np.concatenate([tn[iq[sv_]],tf/np.linalg.norm(tf,axis=1,keepdims=True).clip(1e-12)]);ks=cKDTree(smp);hv0=np.unique(FH);d_,i_=ks.query(Vh[hv0,:3]);sau_=((Vh[hv0,:3]-smp[i_])*smn[i_]).sum(1);sel=(sau_<.0010)&(sau_>-.0110)&(d_<.0125)&(Vh[hv0,1]<.880)&(Vh[hv0,2]>-.035);Vh[hv0[sel],:3]+=smn[i_[sel]]*(.0010-sau_[sel])[:,None];print('đỉnh tóc nhấc khỏi da',sel.sum())
# tóc gáy không để cổ xuyên qua
hv=np.unique(FH);X=Vh[hv];a=ang(X);r=rad_(X);need=np.interp(a,bins,RB)+.0035;w=1-ss((X[:,1]-.782)/.016);m=(r<need)&(abs(a)>1.2);k_=1+(need/r.clip(1e-6)-1)*w*m;Vh[hv,0]=c0[0]+(X[:,0]-c0[0])*k_;Vh[hv,2]=c0[1]+(X[:,2]-c0[1])*k_
def nco(V,w):
    n_=np.stack([V[:,0]-c0[0],np.zeros(len(V)),V[:,2]-c0[1]],1);n_/=np.linalg.norm(n_,axis=1,keepdims=True).clip(1e-9);n_[:,1]=.10;V[:,3:6]=V[:,3:6]*(1-w[:,None])+n_*w[:,None];V[:,3:6]/=np.linalg.norm(V[:,3:6],axis=1,keepdims=True)
cok=lambda V:(1-ss((V[:,1]-Yc-.012)/.012))*(1-ss((rad_(V)/np.interp(ang(V),bins,RB)-1.04)/.12))
nco(VS,cok(VS));m=samp(OT,V1[:,6:8]);cl=(m[:,0]>200)&(m[:,2]<100);nco(V1,ss((V1[:,1]-Yc+.022)/.014)*(1-ss((rad_(V1)/np.interp(ang(V1),bins,RB)-1.05)/.15))*(~cl))
# ---- gộp đầu
K,KH=1024,1536;PX=4000.;MX0,MY1=-.1,.899                   # ảnh 1024×1536: 1024 hàng trên là mảnh cũ, 512 hàng dưới là mặt chiếu thẳng
VS[:,7]=VS[:,7]%1*K/KH;Vh[:,7]=Vh[:,7]%1*K/KH;tt=VS[FS][:,:,:3];fz=np.cross(tt[:,1]-tt[:,0],tt[:,2]-tt[:,0]);fz=fz[:,2]/np.linalg.norm(fz,axis=1).clip(1e-12);tm=tt.mean(1)
mat_=(fz>.12)&(tm[:,2]>.016)&(tt[:,:,1].min(1)>.7725)&(tt[:,:,1].max(1)<.897)&(abs(tt[:,:,0]).max(1)<.058);print('mặt chiếu thẳng',mat_.sum(),'tam giác')
def gom(V,F):
    u=np.unique(F);m=-np.ones(len(V),int);m[u]=np.arange(len(u));return V[u],m[F]
VM=VS.copy();VM[:,6]=(VM[:,0]-MX0)*PX/K;VM[:,7]=(K+(MY1-VM[:,1])*PX)/KH;parts=[gom(VM,FS[mat_]),gom(VS,FS[~mat_]),gom(Vh,FH)];VA=[];FA=[];b0=0
for v,f in parts:VA.append(v);FA.append(f+b0);b0+=len(v)
VA=np.concatenate(VA);FA=np.concatenate(FA);nM=len(parts[0][0]);nh=len(VA);skinV=np.arange(nh)<nM+len(parts[1][0])
def pt_min(V,F,lap,chi=None):
    iv=weld(V[:,:3],4e4);n_=np.zeros((iv.max()+1,3));fn=np.cross(V[F[:,1],:3]-V[F[:,0],:3],V[F[:,2],:3]-V[F[:,0],:3]);f=iv[F]
    for i in range(3):np.add.at(n_,f[:,i],fn)
    n_/=np.linalg.norm(n_,axis=1,keepdims=True).clip(1e-12);ed=edges(f)
    if chi is not None:
        ok=np.zeros(iv.max()+1,bool);ok[iv]=chi;ed=ed[ok[ed].all(1)]
    for _ in range(lap):
        m=n_.copy();np.add.at(m,ed[:,0],n_[ed[:,1]]);np.add.at(m,ed[:,1],n_[ed[:,0]]);n_=m/np.linalg.norm(m,axis=1,keepdims=True).clip(1e-12)
    return n_[iv]
gs=pt_min(VA,FA,6,skinV);kk=(skinV*(1-cok(VA)))[:,None];VA[:,3:6]=VA[:,3:6]*(1-kk)+gs*kk
# ---- trọng số xương: cả đầu theo Head, sát vòng cắt theo đúng trọng số cổ thân
W2=np.zeros((nh,nj));W2[:,iH]=1;rt=cKDTree(ring[:,:3]);d,ix=rt.query(VA[:,:3],k=4);w=1/(d+2e-4);w/=w.sum(1,keepdims=True);WT=(ring[ix][:,:,8:]*w[:,:,None]).sum(1);b=(skinV*(1-ss((VA[:,1]-Yc)/.012))*(1-ss((rad_(VA)/np.interp(ang(VA),bins,RB)-1.06)/.10)))[:,None];W2=W2*(1-b)+WT*b;W2/=W2.sum(1,keepdims=True)
# ================= MÀU =================
FL=np.array([255,199,151.]);Tn=np.zeros((KH,K,3),np.float32);Tn[:K]=cv2.resize(T2,(K,K),interpolation=cv2.INTER_AREA);KT=np.array([K,KH])
SM=4;MAT=((-.0322,.8332),(.0322,.8332))          # tâm mắt
def ve_mat():
    """mặt vẽ bằng nét, theo tranh Su đã duyệt; đơn vị nét: 12200 điểm trên một đơn vị mô hình"""
    H,Wd=KH-K,K;q=PX*SM;im=np.empty((H*SM,Wd*SM,3),np.float32);im[:]=FL;yy,xx=np.mgrid[0:H*SM,0:Wd*SM].astype(np.float32);mx=xx/q+MX0;my=MY1-yy/q
    def to(a):a=np.asarray(a,float);return np.round(np.stack([(a[:,0]-MX0)*q,(MY1-a[:,1])*q],1)*16).astype(np.int32)
    def poly(a,c,al=1.):
        m=np.zeros(im.shape[:2],np.uint8);cv2.fillPoly(m,[to(a)],255,cv2.LINE_AA,4);k=(m/255.*al)[:,:,None].astype(np.float32);im[:]=im*(1-k)+np.array(c,np.float32)*k;return m
    def net(pts,w,c,al=1.):
        """nét thon: đường cong qua các điểm, bề rộng w theo từng điểm"""
        pts=np.asarray(pts,float);t=np.linspace(0,1,len(pts));T=np.linspace(0,1,80);from scipy.interpolate import CubicSpline as CS
        P_=CS(t,pts)(T);w_=np.interp(T,np.linspace(0,1,len(w)),w);d=np.gradient(P_,axis=0);d/=np.linalg.norm(d,axis=1,keepdims=True);n_=np.stack([-d[:,1],d[:,0]],1);poly(np.concatenate([P_+n_*w_[:,None]/2,(P_-n_*w_[:,None]/2)[::-1]]),c,al)
    def mo(cx,cy,rx,ry,c,al):
        k=np.exp(-(((mx-cx)/rx)**2+((my-cy)/ry)**2))[:,:,None]*al;im[:]=im*(1-k)+np.array(c,np.float32)*k
    th=np.linspace(0,2*np.pi,120,endpoint=False);U=1/12200.
    for sx,(cx,cy) in zip((-1,1),MAT):
        L=lambda a:np.stack([cx+sx*np.asarray(a,float)[:,0]*U,cy+np.asarray(a,float)[:,1]*U],1)      # a: x dương là phía đuôi mắt
        E=lambda x,y,rx,ry:L(np.stack([x+rx*np.cos(th),y+ry*np.sin(th)],1))
        R=lambda x,y,rx,ry:np.stack([cx+(x+rx*np.cos(th))*U,cy+(y+ry*np.sin(th))*U],1)          # không lật, cho đốm sáng
        mo(cx+sx*30*U,cy-300*U,190*U,95*U,(250,160,122),.42)
        for i in range(3):x=-10+i*52;net(L([[x-18,-285],[x+22,-240]]),[.5*U,6*U,.5*U],(232,134,108),.75)
        cung=[(-190,48),(-146,128),(-70,180),(20,196),(108,172),(176,98),(208,2),(178,-78)]
        # tròng trắng, bóng mí
        ts=np.linspace(0,2*np.pi,160,endpoint=False);sc=np.stack([5+186*np.cos(ts),-4+np.where(np.sin(ts)>0,182,172)*np.sin(ts)],1);m0=poly(L(sc),(247,244,245))
        k=(m0/255.)[:,:,None].astype(np.float32);g=ss((my-(cy+(78-60*((mx-cx)/U/190)**2)*U))/(26*U))[:,:,None]*k*.9;im[:]=im*(1-g)+np.array([203,190,206],np.float32)*g
        # mống mắt
        m1=poly(E(-8,-14,119,166),(58,34,30));m2=poly(E(-8,-14,109,156),(84,52,42));k=(m2/255.)[:,:,None].astype(np.float32);v=ss((cy-14*U-my)/(150*U)+.42)[:,:,None]*k;im[:]=im*(1-v)+np.array([140,92,66],np.float32)*v
        k3=np.exp(-(((mx-cx+sx*8*U)/(74*U))**2+((my-cy+112*U)/(46*U))**2)**2)[:,:,None]*k*.75;im[:]=im*(1-k3)+np.array([190,138,100],np.float32)*k3
        poly(E(-8,-6,45,76),(52,30,28));poly(R(-52,72,39,40),(255,255,255));poly(R(44,-88,15,17),(255,246,236),.85)
        # mí trên, đuôi mắt, mí dưới, nếp mí
        net(L(cung),[4*U,30*U,50*U,60*U,60*U,58*U,42*U,3*U],(52,31,28))
        net(L([(-84,-178),(-8,-184),(70,-178)]),[2*U,9*U,2*U],(104,60,48))
        net(L([(-205,190),(-140,238),(-60,256)]),[2*U,8*U,2*U],(196,128,98))
        # lông mày
        net(L([(-215,368),(-120,412),(0,425),(105,402),(200,352)]),[34*U,52*U,46*U,30*U,3*U],(96,60,47))
    ym=MIENG;net([(-.0152,ym+.0036),(-.0085,ym+.0006),(0,ym-.0002),(.0085,ym+.0006),(.0152,ym+.0036)],[.0004,.00115,.00075,.00115,.0004],(128,62,50));net([(-.0036,ym-.0052),(.0036,ym-.0052)],[.0001,.0006,.0001],(226,160,124),.8)
    mo(0,MUI-.0028,.0034,.0020,(238,160,124),.55);net([(-.0014,MUI-.0012),(-.0004,MUI-.0040)],[.0002,.0009,.0002],(150,86,66))
    return cv2.resize(im,(Wd,H),interpolation=cv2.INTER_AREA)
mk=skinV&(abs(VA[:,0])<.004)&(VA[:,1]>.79)&(VA[:,1]<.83);MUI=VA[mk][np.argmax(VA[mk][:,2]),1];MIENG=.7952;print('mũi y',MUI)
def bake(faces,fn):
    cov=np.zeros((KH,K),bool)
    for t3 in faces:
        uv=VA[t3][:,6:8]*KT;x0,y0=np.floor(uv.min(0)-2).astype(int);x1,y1=np.ceil(uv.max(0)+2).astype(int);X,Y=np.meshgrid(np.arange(max(x0,0),min(x1+1,K)),np.arange(max(y0,0),min(y1+1,K)));M=np.array([uv[1]-uv[0],uv[2]-uv[0]]).T;De=abs(np.linalg.det(M))
        if De<1e-6 or not X.size:continue
        l1,l2=np.linalg.solve(M,np.stack([X.ravel()+.5-uv[0,0],Y.ravel()+.5-uv[0,1]]));l0=1-l1-l2;e_=1.5*np.linalg.norm(uv.max(0)-uv.min(0))/De;q=(l0>-e_)&(l1>-e_)&(l2>-e_)
        if not q.any():continue
        I=(Y.ravel()[q],X.ravel()[q]);cov[I]=1
        if fn:Tn[I]=fn((l0[:,None]*VA[t3[0],:3]+l1[:,None]*VA[t3[1],:3]+l2[:,None]*VA[t3[2],:3])[q],Tn[I])
    return cov
FSk=FA[(skinV[FA]&(FA>=nM)).all(1)];FHa=FA[~skinV[FA].any(1)];covS=bake(FSk,None);covH=bake(FHa,None);goc=Tn.copy()
hz=-.012+OFF[2]
def hair(pt,c):
    a=np.arctan2(pt[:,0],pt[:,2]-hz);y=pt[:,1];r=np.hypot(pt[:,0],pt[:,2]-hz)
    st=.5+.5*np.sin(a*34+1.1*np.sin(a*5+1));st2=.5+.5*np.sin(a*17+.6)
    base=np.array([118,79,61.]);deep=np.array([92,58,49.]);hi=np.array([182,139,105.])
    sau=ss((abs(a)-1.75)/.25);low=(1-ss((y-.792)/.026))*sau                     # lớp tóc trong ở gáy, sẫm và mép răng cưa như tranh
    o=base*(1-low[:,None])+deep*low[:,None];o=o*(1-.035*(st2>.72))[:,None]
    am=np.clip((.5+.5*np.sin(a*4.+1.1)-.22)*2.6,0,1);yb=.914+.005*st+.005*st2-.006*np.cos(a)+.004*np.sin(a*3);h=np.clip((np.exp(-((y-yb)/.0058)**2)-.42)*3.2,0,1)*np.clip((st-.62+.30*am)*3.6,0,1);h=h*(r>.055)
    o=o*(1-.85*h[:,None])+hi*.85*h[:,None];lum=np.clip(c.sum(1)/219,.86,1.10)[:,None];return o*lum
_d=Tn.copy();bake(FHa,lambda pt,c:c*0-1);mH=(Tn<0).all(2);bake(FHa,lambda pt,c:pt);pH=Tn.copy();Tn[:]=_d;yy,xx=np.nonzero(mH);Tn[yy,xx]=hair(pH[yy,xx].astype(float),goc[yy,xx])
ref=np.median(goc[covS&(goc[:,:,0]>235)],0);print('màu da Tripo',ref)
def mat(pt,c):
    br=c[:,2]/c[:,0].clip(1);w=ss((c[:,0]-185)/40)*(1-ss((br-.74)/.10));s=c*FL/ref;l=np.clip(c.sum(1)/ref.sum(),0,1.02);l=np.where(l>.93,1,l/.93)
    o=c*(1-w[:,None])+(s*.2+FL*l[:,None]*.8)*w[:,None]
    trang=ss((br-.80)/.08)*ss((c[:,0]-190)/30);o=o*(1-trang[:,None])+np.clip(c*1.06,0,255)*trang[:,None]
    sam=1-ss((c.sum(1)-150)/260);o=o*(1-.18*sam[:,None])
    kd=(ss((.792-pt[:,1])/.006)*ss((pt[:,2]+.030)/.012))[:,None];o=o*(1-kd)+FL*kd
    kc=((1-ss((pt[:,1]-Yc-.010)/.012))*(1-ss((np.hypot(pt[:,0]-c0[0],pt[:,2]-c0[1])/Rm-1.02)/.15)))[:,None];return o*(1-kc)+FL*kc
_d=Tn.copy();bake(FSk,lambda pt,c:c*0-1);mS=(Tn<0).all(2);bake(FSk,lambda pt,c:pt);pS=Tn.copy();Tn[:]=_d;yy,xx=np.nonzero(mS&~mH);Tn[yy,xx]=mat(pS[yy,xx].astype(float),goc[yy,xx]);Tn[K:]=ve_mat()
free=~(covS|covH);free[K:]=0;free[:14]=free[-14:]=0;free[:,:14]=free[:,-14:]=0;free=cv2.erode(free.astype(np.uint8),np.ones((22,22),np.uint8));SW={}
for n_,c_ in dict(da=tuple(FL),mi=(52,31,28)).items():
    yy,xx=np.unravel_index(np.argmax(free),free.shape);assert free[yy,xx],'hết chỗ trống';Tn[yy-10:yy+10,xx-10:xx+10]=c_;free[max(0,yy-24):yy+24,max(0,xx-24):xx+24]=0;SW[n_]=(xx/K,yy/KH)
# ================= PHÁP TUYẾN MẶT VÀ TÓC =================
X,Y,Z=VA[:,0],VA[:,1],VA[:,2]
front=ss((Z-.012)/.020)*skinV*ss((Y-.7665)/.006)*np.maximum(ss((VA[:,4]+.85)/.5),ss((Y-.781)/.006))*(1-ss((abs(X)-.050)/.008))
nf=np.stack([X*.75,(Y-.822)*.22+.010,np.full(nh,.075)],1);nf/=np.linalg.norm(nf,axis=1,keepdims=True);VA[:,3:6]=VA[:,3:6]*(1-front[:,None])+nf*front[:,None]
dh=VA[:,:3]-np.array([0,.868,hz]);dh/=np.linalg.norm(dh,axis=1,keepdims=True);hv=~skinV;VA[hv,3:6]=VA[hv,3:6]*.5+dh[hv]*.5;VA[:,3:6]/=np.linalg.norm(VA[:,3:6],axis=1,keepdims=True).clip(1e-9)
# ================= THÂN: đưa da về cùng màu với mặt =================
KB=OT.shape[0];c_=OT.astype(np.float32);MK=cv2.dilate(np.asarray(Image.open(MASK).convert('RGB').resize((KB,KB),Image.BILINEAR)).max(2),np.ones((9,9),np.uint8));WM=np.zeros((KB,KB),np.float32)
for t3 in F1:
    uv=V1[t3][:,6:8]*KB;yy=V1[t3,1]
    if yy.max()<.12:continue
    cv2.fillConvexPoly(WM,np.round(uv).astype(np.int32),float(ss((yy.mean()-.125)/.02)))
WM=cv2.dilate(WM,np.ones((5,5),np.uint8));br=c_[:,:,2]/c_[:,:,0].clip(1);sk_=(MK<40)&(c_[:,:,0]>=c_[:,:,1])&(c_[:,:,1]>=c_[:,:,2]-6)&(c_[:,:,0]-c_[:,:,2]>12)&(br>.50)&(c_[:,:,0]>150);wk=(cv2.GaussianBlur((WM*sk_).astype(np.float32),(0,0),1.2)*sk_)[:,:,None]
l=c_.sum(2)/690.;dt=np.clip(.72+.28*l/.93,.80,1.02)[:,:,None];OB=c_*(1-wk*.92)+FL*dt*wk*.92;print('điểm da thân',(wk>.5).sum())
cm=samp(OT,V1[F1][:,:,6:8].mean(1));tc=V1[F1][:,:,:3].mean(1);ck=(tc[:,1]>.742)&(np.hypot(tc[:,0],tc[:,2]-c0[1])<.0315)&(cm[:,2]/cm[:,0].clip(1)>.50);CO=np.zeros((KB,KB),np.uint8)
for t3 in F1[ck]:cv2.fillConvexPoly(CO,np.round(V1[t3][:,6:8]*KB).astype(np.int32),255);cv2.polylines(CO,[np.round(V1[t3][:,6:8]*KB).astype(np.int32)],True,255,3)
RG=np.zeros((KB,KB),np.uint8)
for t3 in F1[(tc[:,1]>.733)&(np.hypot(tc[:,0],tc[:,2]-c0[1])<.047)]:cv2.fillConvexPoly(RG,np.round(V1[t3][:,6:8]*KB).astype(np.int32),255)
RG=cv2.dilate(RG,np.ones((5,5),np.uint8));CO=np.maximum(CO,np.where((RG>0)&(br>.50)&(c_.sum(2)>380),255,0).astype(np.uint8));CO=(cv2.GaussianBlur(CO,(0,0),1.0)/255.)[:,:,None];OB=OB*(1-CO)+FL*CO;wk=np.maximum(wk,CO.astype(np.float32));print('tam giác cổ',ck.sum())
NM=np.asarray(img(j,B,M0['normalTexture']['index'])).astype(np.float32);wn=cv2.resize(wk,(NM.shape[1],NM.shape[0]),interpolation=cv2.INTER_AREA)[:,:,None];NM=NM*(1-wn)+np.array([128,128,255.])*wn
def web(a,q):
    f=io.BytesIO();Image.fromarray(a.clip(0,255).astype(np.uint8)).save(f,'WEBP',quality=q,method=6);return f.getvalue()
nguon=lambda t:j['textures'][t].get('extensions',{}).get('EXT_texture_webp',{}).get('source',j['textures'][t].get('source'));RE={nguon(BC):web(OB,88),nguon(M0['normalTexture']['index']):web(NM,80)}
# ================= XƯƠNG TÓC, MÍ MẮT =================
nt=10;ta=(np.arange(nt)+.5)*2*np.pi/nt-np.pi;Hy=.872;bp=np.stack([.070*np.sin(ta),np.full(nt,Hy),hz+.070*np.cos(ta)],1);W2=np.concatenate([W2,np.zeros((nh,nt+2))],1)
a_=np.arctan2(X,Z-hz);r_=np.hypot(X,Z-hz);sw_=np.where(~skinV,.62*ss((Hy-Y)/.085)**1.2*ss((r_-.046)/.024),0);g_=((a_+np.pi)/(2*np.pi)*nt-.5);i0=np.floor(g_).astype(int);f_=ss(g_-i0);W2[:,iH]-=sw_*W2[:,iH];ix_=np.arange(nh);W2[ix_,nj+i0%nt]+=sw_*(1-f_);W2[ix_,nj+(i0+1)%nt]+=sw_*f_
FX=VA[skinV&(Z>.02)&(Y>.80)&(Y<.865)].copy();mp_=[]
MIM=[(x,y+.0010,.0172,.0172) for x,y in MAT]          # tâm mí, nửa rộng, nửa cao
for si,(cx,cy,rx,ry) in enumerate(MIM):
    nu,nv=13,7;u=np.linspace(-1,1,nu);el=np.sqrt(np.clip(1-.93*u**2,0,1));tp=cy+ry*el;bt=cy-ry*.92*el;g2=np.concatenate([np.stack([cx+rx*1.08*u,tp*(1-v)+bt*v],1) for v in np.linspace(0,1,nv)])
    z=griddata(FX[:,:2],FX[:,2],g2,method='linear');z=np.where(np.isnan(z),griddata(FX[:,:2],FX[:,2],g2,method='nearest'),z)+.0016;P3=np.column_stack([g2,z]);lash=P3[-nu:].copy();l2=lash.copy();l2[:,1]+=.0021*np.sqrt(np.clip(1-.8*u**2,0,1));lash[:,2]+=.0005;l2[:,2]+=.0005;n_=np.array([0,.12,.99])
    def them(P_,F_,c):
        global VA,FA,W2
        FA=np.concatenate([FA,np.asarray(F_)+len(VA)]);VA=np.concatenate([VA,np.concatenate([P_,np.broadcast_to(n_,P_.shape),np.broadcast_to(np.array(SW[c]),(len(P_),2))],1)]);w=np.zeros((len(P_),nj+nt+2));w[:,nj+nt+si]=1;W2=np.concatenate([W2,w])
    them(P3,[f for a in range(nv-1) for b in range(nu-1) for f in([a*nu+b,(a+1)*nu+b,a*nu+b+1],[a*nu+b+1,(a+1)*nu+b,(a+1)*nu+b+1])],'da');them(np.concatenate([l2,lash]),[f for b in range(nu-1) for f in([b,nu+b,b+1],[b+1,nu+b,nu+b+1])],'mi');mp_.append([cx,cy+ry,float(z.mean())])
bp=np.concatenate([bp,np.array(mp_)]);V1=np.concatenate([V1,np.zeros((len(V1),nt+2))],1)
# ================= VIỀN RIÊNG CHO ĐẦU =================
n=len(VA);gv=pt_min(VA,FA,1);X,Y,Z=VA[:,0],VA[:,1],VA[:,2];isk=np.zeros(n,bool);isk[:nh]=skinV;th=np.where(isk,.8,.95);gan=lambda cx,cy,rx,ry:np.exp(-(((X-cx)/rx)**2+((Y-cy)/ry)**2)**2);mt=isk&(Z>.025)
t2=th*(1-.6*gan(0,MUI-.002,.012,.010))
for cx,cy,rx,ry in MIM:t2=t2*(1-gan(cx,cy,rx*1.35,ry*1.2))
th=np.where(mt,t2,th);tv=np.zeros(n,bool);tv[:nh]=~skinV;gv[tv]=gv[tv]*.6+VA[tv,3:6]*.4;gv/=np.linalg.norm(gv,axis=1,keepdims=True).clip(1e-9);dr=VA[:,:3]-np.array([0,.855,hz]);dr/=np.linalg.norm(dr,axis=1,keepdims=True);rc=(gv*dr).sum(1);them_=np.where(tv,np.maximum(.28-rc,0),0);gv=gv+dr*them_[:,None];k_=isk*(1-ss((Y-Yc)/.010))*(1-ss((rad_(VA)/Rm-1.1)/.2));gv=gv*(1-k_[:,None])+VA[:,3:6]*k_[:,None];gv/=np.linalg.norm(gv,axis=1,keepdims=True).clip(1e-9);th=th*(1-k_)+k_;th[nh:]=0;VI=gv*th[:,None]
# ================= GIẢM LƯỚI THÂN =================
V1[:,:8].astype(np.float32).tofile(D+'v.bin');F1.astype(np.uint32).tofile(D+'f.bin');sl=F1.shape[0];muc=len(F)-len(FA)
open(D+'gon.mjs','w').write('''import {MeshoptSimplifier as S} from 'meshoptimizer';import fs from 'node:fs';await S.ready;const D=process.argv[2],b=n=>{const x=fs.readFileSync(D+n);return x.buffer.slice(x.byteOffset,x.byteOffset+x.length)};const V=new Float32Array(b('v.bin')),I=new Uint32Array(b('f.bin')),n=V.length/8,P=new Float32Array(n*3),A=new Float32Array(n*5),L=new Uint8Array(n);for(let i=0;i<n;i++){for(let k=0;k<3;k++)P[i*3+k]=V[i*8+k];for(let k=0;k<5;k++)A[i*5+k]=V[i*8+3+k];if(P[i*3+1]>.742&&Math.hypot(P[i*3],P[i*3+2])<.06)L[i]=1}const [ix,e]=S.simplifyWithAttributes(I,P,3,A,5,[.3,.3,.3,1,1],L,+process.argv[3]*3,.02,[]);console.log('thân',I.length/3,'->',ix.length/3,'sai số',e);fs.writeFileSync(D+'g.bin',Buffer.from(ix.buffer,ix.byteOffset,ix.byteLength))''')
print(subprocess.run(['node',D+'gon.mjs',D,str(muc)],capture_output=True,text=True).stdout.strip());F1=np.fromfile(D+'g.bin',np.uint32).reshape(-1,3).astype(int)
# ================= GHI GLB =================
bv=[];blob=b'';ac=[]
def put(b,target=None):
    global blob
    blob+=b'\0'*(-len(blob)%4);v={'buffer':0,'byteOffset':len(blob),'byteLength':len(b)}
    if target:v['target']=target
    blob+=b;bv.append(v);return len(bv)-1
def ACC(x,ct,ty,target=34962,norm=False,mm=False):
    a={'bufferView':put(x.tobytes(),target),'componentType':ct,'count':len(x),'type':ty}
    if norm:a['normalized']=True
    if mm:a['min']=x.min(0).tolist();a['max']=x.max(0).tolist()
    ac.append(a);return len(ac)-1
def V8(x):
    i8=np.zeros((len(x),4),np.int8);i8[:,:3]=np.round(x.clip(-1,1)*127);v=put(i8.tobytes(),34962);bv[v]['byteStride']=4;ac.append({'bufferView':v,'componentType':5120,'normalized':True,'count':len(x),'type':'VEC3'});return len(ac)-1
def prim(V,F,Wd,mat,ex=None):
    u=np.unique(F);m=-np.ones(len(V),int);m[u]=np.arange(len(u));F=m[F];V=V[u];Wd=Wd[u];o=np.argsort(-Wd,1)[:,:4];w=np.take_along_axis(Wd,o,1);w/=w.sum(1,keepdims=True);w8=np.round(w*255).astype(int);w8[:,0]+=255-w8.sum(1);o=np.where(w8>0,o,0);at={}
    if ex is not None:at['_VIEN']=V8(ex[u])
    at.update({'POSITION':ACC(V[:,:3].astype(np.float32),5126,'VEC3',mm=True),'NORMAL':V8(V[:,3:6]/np.linalg.norm(V[:,3:6],axis=1,keepdims=True).clip(1e-9)),'TEXCOORD_0':ACC(V[:,6:8].astype(np.float32),5126,'VEC2'),'JOINTS_0':ACC(o.astype(np.uint8),5121,'VEC4'),'WEIGHTS_0':ACC(w8.astype(np.uint8),5121,'VEC4',norm=True)});return {'attributes':at,'indices':ACC(F.astype(np.uint16).reshape(-1),5123,'SCALAR',34963),'material':mat}
prims=[prim(V1,F1,V1[:,8:],0),prim(VA,FA,W2,1,VI)];imgs=[]
for ii,im in enumerate(j['images']):v=j['bufferViews'][im['bufferView']];o=v.get('byteOffset',0);imgs.append({'mimeType':'image/webp' if ii in RE else im['mimeType'],'bufferView':put(RE.get(ii) or B[o:o+v['byteLength']])})
imgs.append({'mimeType':'image/webp','bufferView':put(web(Tn,90))});Image.fromarray(Tn.clip(0,255).astype(np.uint8)).save(D+'tn.png')
sk=dict(j['skins'][0]);ib=acc(j,B,sk['inverseBindMatrices']).astype(np.float32);Mh=np.linalg.inv(ib[iH].reshape(4,4).T.astype(float));sc=np.linalg.norm(Mh[:3,:3],axis=0);Rh=Mh[:3,:3]/sc;nodes=json.loads(json.dumps(j['nodes']));hn=sk['joints'][iH];ch=[]
for i,p_ in enumerate(bp):
    lt=np.linalg.inv(Mh)@np.array([*p_,1]);nd={'name':('toc%d'%i if i<nt else 'mi%d'%(i-nt)),'translation':lt[:3].tolist(),'rotation':Ro.from_matrix(Rh.T).as_quat().tolist(),'scale':((1 if i<nt else .001)/sc).tolist()};nodes.append(nd);ch.append(len(nodes)-1);I4=np.eye(4);I4[:3,3]=-p_;ib=np.concatenate([ib,I4.T.reshape(1,16).astype(np.float32)])
nodes[hn]['children']=nodes[hn].get('children',[])+ch;sk['joints']=sk['joints']+ch;sk['inverseBindMatrices']=ACC(ib.astype(np.float32),5126,'MAT4',None)
out={k:v for k,v in j.items() if k not in('buffers','bufferViews','accessors','meshes','images','skins')};tx={'extensions':{'EXT_texture_webp':{'source':len(imgs)-1}}}
if j.get('samplers'):tx['sampler']=0
for kk in ('extensionsUsed','extensionsRequired'):
    if 'EXT_texture_webp' not in out.get(kk,[]):out[kk]=out.get(kk,[])+['EXT_texture_webp']
out['textures']=j['textures']+[tx];out['nodes']=nodes;out['materials']=[M0,{'name':'dau','doubleSided':True,'pbrMetallicRoughness':{'baseColorTexture':{'index':len(out['textures'])-1},'metallicFactor':0,'roughnessFactor':.8}}];out['meshes']=[{'name':'su','primitives':prims}];out['images']=imgs;out['skins']=[sk];out['accessors']=ac;out['bufferViews']=bv;blob+=b'\0'*(-len(blob)%4);out['buffers']=[{'byteLength':len(blob)}]
js=json.dumps(out,separators=(',',':')).encode();js+=b' '*(-len(js)%4);open(RA,'wb').write(struct.pack('<III',0x46546C67,2,28+len(js)+len(blob))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(blob),0x004E4942)+blob);print('ghi',28+len(js)+len(blob),'byte, tam giác',len(F1)+len(FA),'(cũ %d)'%len(F),'đỉnh cao nhất',VA[:nh,1].max(),'z',VA[:nh,2].min(),VA[:nh,2].max())
