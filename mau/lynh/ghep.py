"""Dựng Lynh: thân và đầu Tripo P2.0 (gói Pro). Chạy: python3 mau/lynh/ghep.py <thư mục có lynh-than-v1.glb, lynh-dau-v1.glb> <mặt nạ trang phục ra .png> <tệp .glb ra>"""
import sys,json,struct,io,os
import numpy as np,cv2
from PIL import Image
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.interpolate import griddata
from scipy.ndimage import distance_transform_edt
from scipy.spatial.transform import Rotation as Ro
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from matve import ve_mat
from tocve import toc as ve_toc
D,MASK,RA=sys.argv[1].rstrip('/')+'/',sys.argv[2],sys.argv[3]
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def load(p):b=open(p,'rb').read();L=struct.unpack('<I',b[12:16])[0];return json.loads(b[20:20+L]),b[28+L:]
def acc(j,B,i):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];t=CT[a['componentType']];n=NC[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);sz=np.dtype(t).itemsize*n;st=v.get('byteStride') or sz
    x=np.lib.stride_tricks.as_strided(np.frombuffer(B,np.uint8,offset=o,count=st*(a['count']-1)+sz),(a['count'],sz),(st,1)).copy().reshape(-1).view(t).reshape(a['count'],n).astype(np.float64)
    return x/np.iinfo(t).max if a.get('normalized') else x
def ss(x):x=np.clip(x,0,1);return x*x*(3-2*x)
def img(j,B,k=0):v=j['bufferViews'][j['images'][k]['bufferView']];o=v.get('byteOffset',0);return np.asarray(Image.open(io.BytesIO(B[o:o+v['byteLength']])).convert('RGB'))
def samp(T,uv):H,Wd=T.shape[:2];return T[np.clip((uv[...,1]%1*H).astype(int),0,H-1),np.clip((uv[...,0]%1*Wd).astype(int),0,Wd-1)].astype(float)
def weld(P,s=8e4):return np.unique(np.round((P-P.min(0))*s).astype(int),axis=0,return_inverse=True)[1].reshape(-1)
def edges(F):return np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]])
def manh(P,F):iv=weld(P);f=iv[F];n=iv.max()+1;return connected_components(coo_matrix((np.ones(2*len(f)),(np.r_[f[:,0],f[:,1]],np.r_[f[:,1],f[:,2]])),(n,n)),False)[1][f[:,0]]
def gom(V,F):u=np.unique(F);m=-np.ones(len(V),int);m[u]=np.arange(len(u));return V[u],m[F]
def ptmin(P,F,lap=1,chi=None):
    iv=weld(P,4e4);n_=np.zeros((iv.max()+1,3));fn=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]);f=iv[F]
    for i in range(3):np.add.at(n_,f[:,i],fn)
    n_/=np.linalg.norm(n_,axis=1,keepdims=True).clip(1e-12);ed=edges(f)
    if chi is not None:ok=np.zeros(len(n_),bool);ok[iv]=chi;ed=ed[ok[ed].all(1)]
    for _ in range(lap-1):
        m=n_.copy();np.add.at(m,ed[:,0],n_[ed[:,1]]);np.add.at(m,ed[:,1],n_[ed[:,0]]);n_=m/np.linalg.norm(m,axis=1,keepdims=True).clip(1e-12)
    return n_[iv]
FL=np.array([255,197,164.]);TRANG=np.array([250,250,252.]);NAVY=np.array([47,50,78.])
S,OFF,Yc=.203,np.array([0,.7962,-.014]),.8175
rng=np.random.default_rng(1);BC=np.concatenate([rng.dirichlet([1,1,1],24),np.eye(3)*.9+.0333])
# ================= THÂN =================
j,B=load(D+'lynh-than-v1.glb');p=j['meshes'][0]['primitives'][0];A=p['attributes'];P=acc(j,B,A['POSITION']);N=acc(j,B,A['NORMAL']);UV=acc(j,B,A['TEXCOORD_0']);F=acc(j,B,p['indices'])[:,0].astype(int).reshape(-1,3)
J=acc(j,B,A['JOINTS_0']).astype(int);W=acc(j,B,A['WEIGHTS_0']);W/=W.sum(1,keepdims=True);nm=[j['nodes'][k]['name'].split(':')[-1] for k in j['skins'][0]['joints']];nj=len(nm);iH=nm.index('Head');WD=np.zeros((len(P),nj));np.add.at(WD,(np.repeat(np.arange(len(P)),4),J.reshape(-1)),W.reshape(-1));OT=img(j,B)
c=manh(P,F);cen=P[F].mean(1);mu=samp(OT,np.einsum('kc,fcd->fkd',BC,UV[F]));L=np.median(mu.sum(2),1);vai=np.full(len(F),'?',dtype=object)   # vai trò từng mảng
for k in range(c.max()+1):
    m=c==k;q=P[F[m]].reshape(-1,3);lo,hi=q.min(0),q.max(0);w=hi-lo
    vai[m]='ao' if hi[1]>.80 and lo[1]<.5 else 'co' if hi[1]>.95 and lo[1]<.76 else 'tay' if lo[1]<.5 and abs(q[:,0]).max()>.2 else 'chan' if hi[1]>.55 and lo[1]<.1 else 'giay' if hi[1]<.12 else 'toc' if lo[1]>.80 else '?'
print({str(k):int((vai==k).sum()) for k in set(vai)});assert not (vai=='?').any()
def clip(V,F,y,tren=False):
    s=(V[:,1]-y)*(-1 if tren else 1);ins=s<=0;out=[];V=list(V);mp={}
    def mid(a,b):
        k=(min(a,b),max(a,b))
        if k not in mp:t=s[a]/(s[a]-s[b]);V.append(V[a]*(1-t)+V[b]*t);mp[k]=len(V)-1
        return mp[k]
    for t in F:
        n=ins[t].sum()
        if n==3:out.append(t);continue
        if n==0:continue
        i=int(np.argmax(ins[t])) if n==1 else int(np.argmin(ins[t]));a,b,d=t[i],t[(i+1)%3],t[(i+2)%3]
        if n==1:out.append([a,mid(a,b),mid(a,d)])
        else:m,n_=mid(a,b),mid(a,d);out+=[[m,b,d],[m,d,n_]]
    return np.array(V),np.array(out),np.array(sorted(mp.values()),int)
V=np.concatenate([P,N,UV,WD],1);VC,FC,r1=clip(V,F[vai=='co'],Yc);fg=(vai!='co')&(vai!='toc');FB=np.concatenate([F[fg],FC]);VB=VC;vb=np.concatenate([vai[fg],np.full(len(FC),'co',dtype=object)])
import trimesh
def khuat(P,F,vF,oF,kc=.035):
    """tỉ lệ bị lớp ngoài che theo từng đỉnh và từng mặt của vF"""
    ms=trimesh.Trimesh(P,oF,process=False);n_=ptmin(P,vF,3);u=np.unique(vF);h=np.zeros(len(P),bool);tn=trimesh.ray.ray_pyembree.RayMeshIntersector(ms) if hasattr(trimesh.ray,'ray_pyembree') and trimesh.ray.ray_pyembree is not None else ms.ray
    def ban(o,d):
        loc,ir,_=tn.intersects_location(o,d,multiple_hits=False);r=np.zeros(len(o),bool);r[ir]=np.linalg.norm(loc-o[ir],axis=1)<kc;return r
    h[u]=ban(P[u],n_[u]);c_=P[vF].mean(1);fn=np.cross(P[vF[:,1]]-P[vF[:,0]],P[vF[:,2]]-P[vF[:,0]]);fn/=np.linalg.norm(fn,axis=1,keepdims=True).clip(1e-12);return h,ban(c_,fn)
Fao=FB[vb=='ao'];kA=cKDTree(VB[np.unique(Fao)][:,:3]);bo_=np.zeros(len(FB),bool)
for ten in('co','tay'):
    m=vb==ten;hV,hF=khuat(VB[:,:3],FB,FB[m],Fao);u=np.unique(FB[m]);iv=weld(VB[:,:3]);k=np.zeros(iv.max()+1);np.maximum.at(k,iv[u],hV[u].astype(float));ed=edges(iv[FB[m]])
    for _ in range(3):
        a_=k.copy();b_=np.ones(len(k));np.add.at(a_,ed[:,0],k[ed[:,1]]);np.add.at(b_,ed[:,0],1);np.add.at(a_,ed[:,1],k[ed[:,0]]);np.add.at(b_,ed[:,1],1);k=np.maximum(a_/b_,k*(k>=1))
    kv=k[iv[u]]
    if ten=='co':kv=np.maximum(kv,1-ss((VB[u,1]-.795)/.018))
    d_,i_=kA.query(VB[u,:3],k=4);w_a=1/(d_+1e-4);w_a/=w_a.sum(1,keepdims=True);WT_=(VB[np.unique(Fao)[i_]][:,:,8:]*w_a[:,:,None]).sum(1);VB[u,8:]=VB[u,8:]*(1-kv[:,None])+WT_*kv[:,None]
    sau=np.zeros(len(VB));sau[u]=kv;n_=ptmin(VB[:,:3],FB[m],3);VB[u,:3]-=n_[u]*(.0022*np.clip(kv*1.2-.2,0,1))[:,None]
    bo_[np.flatnonzero(m)]=hF&hV[FB[m]].all(1)&(sau[FB[m]].min(1)>.93)
print('mặt khuất dưới áo bỏ',bo_.sum());FB=FB[~bo_];vb=vb[~bo_];FC=FB[vb=='co']
ring=VB[r1];c0=np.array([(ring[:,0].min()+ring[:,0].max())/2,(ring[:,2].min()+ring[:,2].max())/2]);print('vòng cổ thân: x',ring[:,0].min().round(4),ring[:,0].max().round(4),'z',ring[:,2].min().round(4),ring[:,2].max().round(4),len(ring))
ang=lambda X:np.arctan2(X[...,0]-c0[0],X[...,2]-c0[1]);rad=lambda X:np.hypot(X[...,0]-c0[0],X[...,2]-c0[1]);bins=np.linspace(-np.pi,np.pi,181)
def duong(seg,gt=None):
    """bán kính (hoặc cao độ) của đường mép theo góc quanh cổ"""
    t=np.linspace(0,1,24)[None,:,None];d=(seg[:,None,0]*(1-t)+seg[:,None,1]*t).reshape(-1,3);a=ang(d);v=rad(d) if gt is None else d[:,1];o=np.full(len(bins),np.nan)
    for i,b in enumerate(bins):
        m=abs((a-b+np.pi)%(2*np.pi)-np.pi)<.05
        if m.any():o[i]=v[m].max() if gt is None else np.median(v[m])
    g=~np.isnan(o);return np.interp(bins,bins[g],o[g],period=2*np.pi)
w_=weld(VB[:,:3]);f=w_[FC];ue,cn=np.unique(np.sort(edges(f),1),axis=0,return_counts=True);rp=np.zeros(w_.max()+1,int);rp[w_]=np.arange(len(VB));bd=VB[rp[ue[cn==1]]][:,:,:3];RB=duong(bd[(bd[:,:,1]>Yc-1e-5).all(1)]);print('bán kính cổ thân',RB[::20].round(4))
# ================= ĐẦU =================
j2,B2=load(D+'lynh-dau-v1.glb');p2=j2['meshes'][0]['primitives'][0];A2=p2['attributes'];H0=acc(j2,B2,A2['POSITION']);NQ=acc(j2,B2,A2['NORMAL']);U2=acc(j2,B2,A2['TEXCOORD_0']);G=acc(j2,B2,p2['indices'])[:,0].astype(int).reshape(-1,3);T2=img(j2,B2)
c=manh(H0,G);bo=np.zeros(len(G),bool);duoi=np.zeros(len(G),bool)
for k in range(c.max()+1):
    m=c==k;q=H0[G[m]].reshape(-1,3);lo,hi=q.min(0),q.max(0)
    if lo[2]>.27 and hi[1]<.60:bo|=m                      # lông mày, con ngươi, đốm sáng rời: vẽ lại bằng nét
    if hi[1]>.99:duoi|=m
    if hi[0]>.36 and lo[0]>.2 and lo[1]>.5:bo|=m          # vòng tóc tơ thừa bên trái
print('mảnh bỏ',bo.sum(),'đuôi tóc',duoi.sum());G=G[~bo];duoi=duoi[~bo]
C=samp(T2,np.einsum('kc,fcd->fkd',BC,U2[G]));sd=((C[...,0]>195)&(C.sum(2)>430)&(C[...,0]-C[...,2]>22)).mean(1);tr=((C.min(2)>170)&(C.max(2)-C.min(2)<34)).mean(1);cg=H0[G].mean(1)
buoc=duoi&(tr>.5);da=~duoi&(sd>.45)
# mi và viền mắt: mảng lưới liền với da, nằm trong khung mắt và sát mặt da
from scipy.interpolate import NearestNDInterpolator,LinearNDInterpolator
sk=H0[np.unique(G[da&(cg[:,2]>.15)])];_,u1=np.unique(np.round(sk[:,:2],4),axis=0,return_index=True);zs=NearestNDInterpolator(sk[u1][:,:2],sk[u1][:,2])
KH_=lambda x,y:((abs(abs(x)-.149)/.090)**2+((y-.440)/.076)**2)<1
da|=~duoi&~da&KH_(cg[:,0],cg[:,1])&(cg[:,2]>.24)&(cg[:,2]-zs(cg[:,:2])<.024)
da|=~duoi&(cg[:,1]<.30)&(np.hypot(cg[:,0],cg[:,2])<.17)&(np.median(C.sum(2),1)>300)     # cổ áo trắng trên cổ: thành da
print('da',da.sum(),'tóc',(~da&~duoi).sum(),'đuôi',(duoi&~buoc).sum(),'dây buộc',buoc.sum())
Q=H0*S+OFF;VH=np.concatenate([Q,NQ,U2,H0],1)
FS=G[da];cs=Q[FS].mean(1);fn=np.cross(Q[FS[:,1]]-Q[FS[:,0]],Q[FS[:,2]]-Q[FS[:,0]]);fn/=np.linalg.norm(fn,axis=1,keepdims=True).clip(1e-12);nap=(fn[:,1]<-.75)&(rad(cs)<.021)&(cs[:,1]<.8345)&(cs[:,2]<.012);print('nắp đáy cổ',nap.sum());FS=FS[~nap]
wq=weld(Q);ue,cn=np.unique(np.sort(edges(wq[FS]),1),axis=0,return_counts=True);rq=np.zeros(wq.max()+1,int);rq[wq]=np.arange(len(Q));sg=Q[rq[ue[cn==1]]];sg=sg[(sg[:,:,1]<.8345).all(1)&(rad(sg).max(1)<.034)&(sg[:,:,2]<.016).all(1)];print('mép cổ mới',len(sg),'y',sg[:,:,1].min().round(4),sg[:,:,1].max().round(4),'r',rad(sg).min().round(4),rad(sg).max().round(4));HB=duong(sg);YB=duong(sg,1);print('  y',YB[::20].round(4),'\n  r',HB[::20].round(4))
# ================= CỔ MỚI: bỏ nắp đáy, kéo mép đáy khít vòng cổ thân =================
VS=VH.copy();a=ang(VS);r=rad(VS);hb=np.interp(a,bins,HB);yb=np.interp(a,bins,YB);rb=np.interp(a,bins,RB)
neck=(1-ss((r/hb-1.12)/.20))*(1-ss((VS[:,1]-.846)/.010));h=VS[:,1]-yb;ty=(1-ss(h/.016))*neck;tr_=(1-ss(h/.020))*neck
VS[:,1]+=(Yc-.0010-yb)*ty;f_=1+((rb+.0002)/hb-1)*tr_;VS[:,0]=c0[0]+(VS[:,0]-c0[0])*f_;VS[:,2]=c0[1]+(VS[:,2]-c0[1])*f_
print('mép cổ sau khi kéo y',np.round([VS[np.isin(wq,np.unique(wq[FS])),1].min()],4))
# khe môi gấp vào trong: phủ phẳng theo mặt quanh nó, để nét miệng vẽ không bị đứt
from scipy.interpolate import RBFInterpolator
mk=np.zeros(len(VS),bool);mk[np.unique(FS)]=1;hx,hy,hz_=VS[:,8],VS[:,9],VS[:,10];dm=np.hypot(hx/.082,(hy-.247)/.040);vg=mk&(dm>1.25)&(dm<2.3)&(hz_>.25)&(abs(hx)<.17);_,u1=np.unique(wq[vg],return_index=True);gv_=np.flatnonzero(vg)[u1];rb_=RBFInterpolator(VS[gv_][:,:2]*50,VS[gv_,2],smoothing=1e-6,kernel='thin_plate_spline',neighbors=80);tr_=mk&(dm<1.35)&(hz_>.2);wz=1-ss((dm[tr_]-1.05)/.30);VS[tr_,2]=VS[tr_,2]*(1-wz)+rb_(VS[tr_][:,:2]*50)*wz;tt=VS[FS][:,:,:3];nz=np.cross(tt[:,1]-tt[:,0],tt[:,2]-tt[:,0])[:,2];ng=tr_[FS].any(1)&(nz<=1e-12);FS=FS[~ng];print('miệng: phủ phẳng',tr_.sum(),'đỉnh, bỏ mặt gấp ngược',ng.sum())
FH=G[~da&~duoi];FD=G[duoi&~buoc];FT=G[buoc]
# tóc gáy không để cổ xuyên qua
hv=np.unique(FH);X=VH[hv];a=ang(X);r=rad(X);need=np.interp(a,bins,RB)+.0030;w=1-ss((X[:,1]-.838)/.014);m=(r<need)&(abs(a)>1.2);k_=1+(need/r.clip(1e-6)-1)*w*m;VH[hv,0]=c0[0]+(X[:,0]-c0[0])*k_;VH[hv,2]=c0[1]+(X[:,2]-c0[1])*k_
cok=lambda V:(1-ss((V[:,1]-Yc-.010)/.012))*(1-ss((rad(V)/np.interp(ang(V),bins,RB)-1.04)/.14))
def nco(V,w):
    n_=np.stack([V[:,0]-c0[0],np.zeros(len(V)),V[:,2]-c0[1]],1);n_/=np.linalg.norm(n_,axis=1,keepdims=True).clip(1e-9);n_[:,1]=.10;V[:,3:6]=V[:,3:6]*(1-w[:,None])+n_*w[:,None];V[:,3:6]/=np.linalg.norm(V[:,3:6],axis=1,keepdims=True)
VS[:,3:6]=np.where(np.isfinite(VS[:,3:6]),VS[:,3:6],0);nco(VS,cok(VS));coV=np.zeros(len(VB),bool);coV[np.unique(FC)]=1;nco(VB,coV*ss((VB[:,1]-Yc+.016)/.011)*(1-ss((rad(VB)/np.interp(ang(VB),bins,RB)-1.05)/.15)))
# ================= GỘP ĐẦU: mặt chiếu thẳng xuống nửa dưới ảnh =================
K,KH=1024,1536;q0=1080.;MX0,MY1=-.474,.645          # q0 điểm trên một đơn vị đầu Tripo
VS[:,7]=VS[:,7]%1*K/KH;VH[:,7]=VH[:,7]%1*K/KH
t0=VS[FS][:,:,8:11];tt=VS[FS][:,:,:3];fz=np.cross(tt[:,1]-tt[:,0],tt[:,2]-tt[:,0]);fz=fz[:,2]/np.linalg.norm(fz,axis=1).clip(1e-12);kh=KH_(t0[:,:,0].mean(1),t0[:,:,1].mean(1))&(t0[:,:,2].mean(1)>.24)
mat_=((fz>.12)|(kh&(fz>-.6)))&(t0[:,:,2].mean(1)>.12)&(t0[:,:,1].min(1)>.176)&(t0[:,:,1].max(1)<.641)&(abs(t0[:,:,0]).max(1)<.30);print('mặt chiếu thẳng',mat_.sum())
VM=VS.copy();VM[:,6]=(VM[:,8]-MX0)*q0/K;VM[:,7]=(K+(MY1-VM[:,9])*q0)/KH
parts=[gom(VM,FS[mat_]),gom(VS,FS[~mat_]),gom(VH,FH),gom(VH,FD),gom(VH,FT)];VA=np.concatenate([v for v,_ in parts]);b=np.cumsum([0]+[len(v) for v,_ in parts]);FA=np.concatenate([f+b[i] for i,(_,f) in enumerate(parts)]);nM=b[1];nh=len(VA);lo_=np.zeros(nh,int)
for i in range(5):lo_[b[i]:b[i+1]]=i
skinV=lo_<2;fl=lo_[FA[:,0]];H0A=VA[:,8:11].copy()
gs=ptmin(VA[:,:3],FA,7,skinV);kk=(skinV*(1-cok(VA)))[:,None];VA[:,3:6]=VA[:,3:6]*(1-kk)+gs*kk
W2=np.zeros((nh,nj));W2[:,iH]=1;rt=cKDTree(ring[:,:3]);d,ix=rt.query(VA[:,:3],k=4);w=1/(d+2e-4);w/=w.sum(1,keepdims=True);WT=(ring[ix][:,:,8:]*w[:,:,None]).sum(1);bb=(skinV*(1-ss((VA[:,1]-Yc)/.012))*(1-ss((rad(VA)/np.interp(ang(VA),bins,RB)-1.06)/.12)))[:,None];W2=W2*(1-bb)+WT*bb;W2/=W2.sum(1,keepdims=True)
# ================= MÀU ĐẦU =================
Tn=np.zeros((KH,K,3),np.float32);Tn[:K]=cv2.resize(T2,(K,K),interpolation=cv2.INTER_AREA);KT=np.array([K,KH])
def vetu(V,F,H,Wd,at,nen=1.5):
    """ảnh vị trí theo UV: trả (đã phủ, giá trị at nội suy, chỉ số tam giác)"""
    cov=np.zeros((H,Wd),bool);O=np.zeros((H,Wd,at.shape[1]),np.float32);I_=-np.ones((H,Wd),np.int32);sz=np.array([Wd,H])
    for lap in(0,1):          # lượt đầu nới mép, lượt sau ghi đúng phần trong
        for k,t3 in enumerate(F):
            uv=V[t3][:,6:8]*sz;x0,y0=np.floor(uv.min(0)-2).astype(int);x1,y1=np.ceil(uv.max(0)+2).astype(int);X,Y=np.meshgrid(np.arange(max(x0,0),min(x1+1,Wd)),np.arange(max(y0,0),min(y1+1,H)));M=np.array([uv[1]-uv[0],uv[2]-uv[0]]).T;De=M[0,0]*M[1,1]-M[0,1]*M[1,0]
            if abs(De)<1e-7 or not X.size:continue
            dx,dy=X.ravel()+.5-uv[0,0],Y.ravel()+.5-uv[0,1];l1=(M[1,1]*dx-M[0,1]*dy)/De;l2=(-M[1,0]*dx+M[0,0]*dy)/De;l0=1-l1-l2;e=0 if lap else nen*np.linalg.norm(uv.max(0)-uv.min(0))/abs(De);q=(l0>=-e)&(l1>=-e)&(l2>=-e)
            if not q.any():continue
            I=(Y.ravel()[q],X.ravel()[q])
            if not lap:
                g=~cov[I];I=(I[0][g],I[1][g]);l0,l1,l2=l0[q][g],l1[q][g],l2[q][g]
            else:l0,l1,l2=l0[q],l1[q],l2[q]
            cov[I]=1;O[I]=l0[:,None]*at[t3[0]]+l1[:,None]*at[t3[1]]+l2[:,None]*at[t3[2]];I_[I]=k
    return cov,O,I_
goc=Tn.copy()
for i in(2,3):
    m=fl==i;cv_,ps,_=vetu(VA,FA[m],KH,K,H0A,2.5);g=cv_.nonzero();Tn[g]=ve_toc(ps[g].astype(float),np.full(len(g[0]),i==3))
cv_,_,_=vetu(VA,FA[fl==4],KH,K,H0A);l=np.clip(goc.sum(2)/690,.80,1.03)[:,:,None];Tn=np.where(cv_[:,:,None],np.array([243,243,248.])*l,Tn)
cv_,ps,_=vetu(VA,FA[fl==1],KH,K,H0A);cs_=goc.sum(2);ref=np.median(goc[cv_&(goc[:,:,0]>225)],0);l=np.clip(goc.sum(2)/ref.sum(),.62,1);l=np.where(l>.93,1,l/.93);tai=(abs(ps[...,0])>.17)&(ps[...,1]>.25)&(ps[...,1]<.56)&(ps[...,2]<.15);sh=np.where(tai,.35+.65*l,1)[:,:,None];o=FL*sh+(np.array([214,128,104.])-FL)*(1-sh)*.9;Tn=np.where(cv_[:,:,None],o,Tn)
Tn[K:]=ve_mat(MX0,MY1,q0,K,KH-K,FL);phu=vetu(VA,FA,KH,K,H0A,2.5)[0];phu[K:]=1
free=~phu;free[:14]=0;free[:,:14]=free[:,-14:]=0;free=cv2.erode(free.astype(np.uint8),np.ones((22,22),np.uint8));SW={}
g=distance_transform_edt(~phu[:K],return_distances=False,return_indices=True);Tn[:K]=Tn[:K][g[0],g[1]]
for n_,c_ in dict(da=tuple(FL),mi=(28,20,19)).items():
    yy,xx=np.unravel_index(np.argmax(free),free.shape);assert free[yy,xx],'hết chỗ trống';Tn[yy-10:yy+10,xx-10:xx+10]=c_;free[max(0,yy-24):yy+24,max(0,xx-24):xx+24]=0;SW[n_]=(xx/K,yy/KH)
# ================= PHÁP TUYẾN MẶT, TÓC =================
hx,hy,hz_=H0A.T;X,Y,Z=VA[:,0],VA[:,1],VA[:,2]
front=ss((hz_-.13)/.09)*skinV*ss((hy-.125)/.03)*np.maximum(ss((VA[:,4]+.85)/.5),ss((hy-.17)/.03))*(1-ss((abs(hx)-.225)/.04))
nf=np.stack([hx*.75,(hy-.40)*.22+.045,np.full(nh,.33)],1);nf/=np.linalg.norm(nf,axis=1,keepdims=True);VA[:,3:6]=VA[:,3:6]*(1-front[:,None])+nf*front[:,None]
tam=np.array([0,.60,.06])*S+OFF;dh=VA[:,:3]-tam;dh/=np.linalg.norm(dh,axis=1,keepdims=True);NG=ptmin(VA[:,:3],FA,2);g=(lo_==2)&((NG*dh).sum(1)>.1);VA[g,3:6]=VA[g,3:6]*.5+dh[g]*.5
yt=np.clip(hy,0,.95);zc=np.interp(yt,[0,.2,.4,.6,.8,.93,1],[-.40,-.375,-.335,-.315,-.300,-.255,-.235]);dd=np.stack([hx,(hy-yt)*1.,hz_-zc],1);dd/=np.linalg.norm(dd,axis=1,keepdims=True).clip(1e-6);g=(lo_==3)&((NG*dd).sum(1)>.1);VA[g,3:6]=VA[g,3:6]*.5+dd[g]*.5;VA[:,3:6]/=np.linalg.norm(VA[:,3:6],axis=1,keepdims=True).clip(1e-9)
# ================= XƯƠNG TÓC (toc0..9 mái và lọn, toc10 đuôi tóc), MÍ MẮT =================
nt=11;Hy=.62*S+OFF[1];hz=.03*S+OFF[2];ta=(np.arange(10)+.5)*2*np.pi/10-np.pi;bp=np.stack([.30*S*np.sin(ta),np.full(10,Hy),hz+.30*S*np.cos(ta)],1);bp=np.concatenate([bp,[np.array([0,.905,-.205])*S+OFF]]);W2=np.concatenate([W2,np.zeros((nh,nt+2))],1);ix_=np.arange(nh)
from tocve import ranh
a_=np.arctan2(X,Z-hz);sw_=np.where(lo_==2,.66*ss((.60-hy)/.42)**1.1*ss((ranh(H0A)+.03)/.05)*ss((np.hypot(hx,hz_-.03)-.17)/.08),0);g_=((a_+np.pi)/(2*np.pi)*10-.5);i0=np.floor(g_).astype(int);f_=ss(g_-i0);W2[:,iH]-=sw_*W2[:,iH];W2[ix_,nj+i0%10]+=sw_*(1-f_);W2[ix_,nj+(i0+1)%10]+=sw_*f_
dt=np.linalg.norm(H0A-np.array([0,.905,-.205]),axis=1);sd_=np.where(lo_==3,ss((dt-.04)/.30)*.9+.1*ss((dt-.02)/.05),0);W2[:,iH]-=sd_*W2[:,iH];W2[:,nj+10]+=sd_
FX=VA[skinV&(hz_>.2)&(hy>.33)&(hy<.56)&(abs(hx)<.28)].copy();mp_=[];MIM=[(s*.1515*S+OFF[0],.4435*S+OFF[1],.0830*S,.0640*S) for s in(-1,1)]
_,u1=np.unique(np.round(FX[:,:2],5),axis=0,return_index=True);FX=FX[u1];nz=NearestNDInterpolator(FX[:,:2],FX[:,2]);nl=LinearNDInterpolator(FX[:,:2],FX[:,2])
for si,(cx,cy,rx,ry) in enumerate(MIM):
    nu,nv=13,7;u=np.linspace(-1,1,nu);el=np.sqrt(np.clip(1-.93*u**2,0,1));tp=cy+ry*el;bt=cy-ry*.92*el;g2=np.concatenate([np.stack([cx+rx*1.06*u,tp*(1-v)+bt*v],1) for v in np.linspace(0,1,nv)])
    z=nl(g2);z=np.where(np.isnan(z),nz(g2),z);zz=z.reshape(nv,nu);zz=cv2.GaussianBlur(np.maximum(zz,cv2.GaussianBlur(zz,(3,3),0)).astype(np.float32),(3,3),0);zz=np.maximum(zz,z.reshape(nv,nu));z=zz.reshape(-1)+.0014;P3=np.column_stack([g2,z]);lash=P3[-nu:].copy();l2=lash.copy();l2[:,1]+=.0020*np.sqrt(np.clip(1-.8*u**2,0,1));lash[:,2]+=.0004;l2[:,2]+=.0004;n_=np.array([0,.12,.99])
    def them(P_,F_,c):
        global VA,FA,W2
        FA=np.concatenate([FA,np.asarray(F_)+len(VA)]);VA=np.concatenate([VA,np.concatenate([P_,np.broadcast_to(n_,P_.shape),np.broadcast_to(np.array(SW[c]),(len(P_),2)),np.zeros((len(P_),3))],1)]);w=np.zeros((len(P_),nj+nt+2));w[:,nj+nt+si]=1;W2=np.concatenate([W2,w])
    them(P3,[f for a in range(nv-1) for b in range(nu-1) for f in([a*nu+b,(a+1)*nu+b,a*nu+b+1],[a*nu+b+1,(a+1)*nu+b,(a+1)*nu+b+1])],'da');them(np.concatenate([l2,lash]),[f for b in range(nu-1) for f in([b,nu+b,b+1],[b+1,nu+b,nu+b+1])],'mi');mp_.append([cx,cy+ry,float(z.mean())])
bp=np.concatenate([bp,np.array(mp_)])
# ================= VIỀN RIÊNG CHO ĐẦU =================
# mặt dưới của lọn tóc áp sát lọn khác: không bao giờ thấy, nhưng vỏ viền của nó chọc ra ngoài thành đốm đen; bỏ
g=(FA<nh).all(1);g[g]=(lo_[FA[g]]==3).all(1);hf=np.flatnonzero(g);ms=trimesh.Trimesh(VA[:nh,:3],FA[(FA<nh).all(1)],process=False);cF=VA[FA[hf]][:,:,:3];nF=np.cross(cF[:,1]-cF[:,0],cF[:,2]-cF[:,0]);nF/=np.linalg.norm(nF,axis=1,keepdims=True).clip(1e-12);kq=[]
for w3 in((1/3,1/3,1/3),(.7,.15,.15),(.15,.7,.15),(.15,.15,.7)):
    o_=np.einsum('k,fkd->fd',np.array(w3),cF)+nF*.00005;loc,ir,it=ms.ray.intersects_location(o_,nF,multiple_hits=False);k=np.zeros(len(hf),bool);k[ir]=(np.linalg.norm(loc-o_[ir],axis=1)<.0045)&((ms.face_normals[it]*nF[ir]).sum(1)<-.3);kq.append(k)
ap=hf[np.sum(kq,0)>=3];print('mặt dưới lọn tóc áp sát bỏ',len(ap));FA=np.delete(FA,ap,0)
n=len(VA);gv=ptmin(VA[:,:3],FA,2);X,Y,Z=VA[:,0],VA[:,1],VA[:,2];isk=np.zeros(n,bool);isk[:nh]=skinV;th=np.where(isk,.72,.88);gan=lambda cx,cy,rx,ry:np.exp(-(((X-cx)/rx)**2+((Y-cy)/ry)**2)**2);mt=isk&(Z>.03)
t2=th*(1-.65*gan(0,.332*S+OFF[1],.05*S,.05*S))*(1-.97*gan(0,.250*S+OFF[1],.115*S,.045*S))
for cx,cy,rx,ry in MIM:t2=t2*(1-gan(cx,cy,rx*1.25,ry*1.25))
th=np.where(mt,t2,th);tv=np.zeros(n,bool);tv[:nh]=lo_>=2;mx_=(.35*ss(((gv*VA[:,3:6]).sum(1)-.2)/.4))[:,None]*tv[:,None];gv=gv*(1-mx_)+VA[:,3:6]*mx_;gv/=np.linalg.norm(gv,axis=1,keepdims=True).clip(1e-9);k_=isk*(1-ss((Y-Yc)/.010))*(1-ss((rad(VA)/RB.max()-1.1)/.2));gv=gv*(1-k_[:,None])+VA[:,3:6]*k_[:,None];gv/=np.linalg.norm(gv,axis=1,keepdims=True).clip(1e-9);th=th*(1-k_)+k_;th[nh:]=0
# khe hẹp giữa các lọn: viền mỏng lại để không đọng thành đốm đen
u=np.flatnonzero(tv);ms=trimesh.Trimesh(VA[:nh,:3],FA[(FA<nh).all(1)],process=False);nr=40;q=rng.normal(size=(nr,3));q/=np.linalg.norm(q,axis=1,keepdims=True);dirs=(gv[u][:,None]*1.05+q[None]);dirs/=np.linalg.norm(dirs,axis=2,keepdims=True);o_=(VA[u,:3]+gv[u]*.0009)[:,None]+dirs*.0003;loc,ir,it=ms.ray.intersects_location(o_.repeat(1,0).reshape(-1,3),dirs.reshape(-1,3),multiple_hits=False);dl=np.linalg.norm(loc-o_.reshape(-1,3)[ir],axis=1);hit=np.zeros(len(u)*nr,bool);hit[ir]=dl<.030;ra_=np.zeros(len(u)*nr);ra_[ir]=((ms.face_normals[it]*dirs.reshape(-1,3)[ir]).sum(1)>0)&(dl<.05);chim=ra_.reshape(-1,nr).mean(1);print('đỉnh tóc chìm trong lọn khác',(chim>.45).sum());mo_=1-hit.reshape(-1,nr).mean(1);print('độ thoáng viền tóc',np.percentile(mo_,[5,25,50,75]).round(2));th[u]*=(.10+.75*ss((mo_-.30)/.55))*(1-.97*ss((chim-.30)/.25))
VI=gv*th[:,None]
# mặt trong nhìn thấy qua khe tóc: thêm lớp lật để không lộ viền đen (game chỉ vẽ mặt trước)
hf=np.flatnonzero((FA<nh).all(1));hf=hf[tv[FA[hf]].all(1)];cF=VA[FA[hf]][:,:,:3].mean(1);nF=np.cross(VA[FA[hf,1],:3]-VA[FA[hf,0],:3],VA[FA[hf,2],:3]-VA[FA[hf,0],:3]);nF/=np.linalg.norm(nF,axis=1,keepdims=True).clip(1e-12);nr=240;q=rng.normal(size=(nr,3));q/=np.linalg.norm(q,axis=1,keepdims=True);dirs=-nF[:,None]*1.02+q[None];dirs/=np.linalg.norm(dirs,axis=2,keepdims=True);o_=cF[:,None]-nF[:,None]*.0002+dirs*.0001;loc,ir,_=ms.ray.intersects_location(o_.reshape(-1,3),dirs.reshape(-1,3),multiple_hits=False);hit=np.zeros(len(hf)*nr,bool);hit[ir]=1;thoat=1-hit.reshape(-1,nr).mean(1);lat=hf[thoat>.10];print('mặt tóc lật thêm',len(lat),'/',len(hf))
FL2=FA[lat][:,::-1];u=np.unique(FL2);m_=-np.ones(len(VA),int);m_[u]=np.arange(len(u))+len(VA);v2=VA[u].copy();v2[:,3:6]*=-1;VA=np.concatenate([VA,v2]);W2=np.concatenate([W2,W2[u]]);VI=np.concatenate([VI,-gv[u]*.30]);FA=np.concatenate([FA,m_[FL2]])
# ================= SƠN THÂN theo vị trí 3D, giữ cổ áo, gấu tay, váy của Tripo =================
KB=2048;cv_,ps,ti=vetu(VB,FB,KB,KB,VB[:,:3],2.5);ps=ps.astype(np.float64);r_=np.full((KB,KB),'',dtype='<U5');r_[cv_]=vb[ti[cv_]].astype(str);c_=OT.astype(np.float64);sm=c_.sum(2);x,y,z=ps[...,0],ps[...,1],ps[...,2];ax_=abs(x);OB=np.empty((KB,KB,3));OB[:]=FL
ao=r_=='ao';fn=np.cross(VB[FB[:,1],:3]-VB[FB[:,0],:3],VB[FB[:,2],:3]-VB[FB[:,0],:3]);fn/=np.linalg.norm(fn,axis=1,keepdims=True).clip(1e-12);cb=VB[FB][:,:,:3].mean(1);rd=np.stack([cb[:,0]-c0[0],np.zeros(len(cb)),cb[:,2]-c0[1]],1);rd/=np.linalg.norm(rd,axis=1,keepdims=True).clip(1e-9);tr_f=(vb=='ao')&(cb[:,1]>.752)&(np.hypot(cb[:,0],cb[:,2])<.062)&((fn*rd).sum(1)<-.25);trong=(tr_f[ti]&cv_).astype(float);print('mặt trong cổ áo',tr_f.sum());kd=cKDTree(np.concatenate([VB[np.unique(FC)][:,:3],VB[FC][:,:,:3].mean(1)]));dc=np.full((KB,KB),9.);m=ao&(y>.73)&(ax_<.075);dc[m]=kd.query(ps[m])[0]
m=ao&(z>0)&(y>.757)&(y<.790)&(ax_<.030)&(ax_>.004)&(dc<.03);t0_=1-ss((sm-330)/(570-330));e=m&(abs(t0_-.5)<.12);print('mép ngoài cổ áo cách da',np.percentile(dc[e],[10,30,50,70,90]).round(4));t=t0_;giu=np.maximum.reduce([1-ss((dc-.0140)/.0010),ss((ax_-.0775)/.0015)*(1-ss((y-.722)/.003)),1-ss((y-.571)/.002)]);t=t*giu;t=np.maximum(t,np.maximum(1-ss((dc-.0040)/.0008),trong)*(y<.835));t=np.where(ao&(y>.752)&(dc<.0130)&((c_[...,0]-c_[...,2]>7)|(sm<520)),1,t);t=np.where((dc<.0130)&(y>.745)&(sm<600),np.maximum(t,ss((560-sm)/120)),t)
mA=trimesh.Trimesh(VB[:,:3],FB[vb=='ao'],process=False)
def day(pts,n=60,mat=(-1,1)):
    """đường vẽ trên áo: các điểm (|x|,y) chiếu lên mặt trước và mặt sau, cả hai bên"""
    q=np.array(pts,float);s=np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))];T=np.linspace(0,s[-1],n);xy=np.stack([np.interp(T,s,q[:,0]),np.interp(T,s,q[:,1])],1);o=[]
    for sx in(-1,1):
        for sz in mat:
            O=np.column_stack([xy[:,0]*sx,xy[:,1],np.full(n,.5*sz)]);loc,ir,_=mA.ray.intersects_location(O,np.tile([0,0,-sz],(n,1)).astype(float),multiple_hits=False);l=loc[np.argsort(ir)];o.append(np.concatenate([l[:-1]*(1-k)+l[1:]*k for k in np.linspace(0,1,8,endpoint=False)]) if len(l)==n else l)
    return cKDTree(np.concatenate(o))
def cach(kd,m):d=np.full((KB,KB),9.);d[m]=kd.query(ps[m],distance_upper_bound=.02)[0];return d
aoT=ao&(y>.553);rag=1-ss((np.minimum(cach(day([(.0276,.7985),(.0715,.7429)],60,(1,)),aoT),cach(day([(.0270,.8040),(.0730,.7400)],60,(-1,)),aoT))-.0056)/.0007+.5)
suon=(1-ss((cach(day([(.0745,.7280),(.0480,.6990),(.0445,.6420),(.0590,.5530)]),aoT)-.0018)/.0007+.5))
t=np.maximum(t,np.maximum(rag,suon)*(y>.553));tr0=TRANG*(1-.05*np.exp(-((y-.5735)/.0007)**2)[...,None]*(ao&(y>.56))[...,None])
nv=NAVY*np.clip(.80+.20*sm/np.median(sm[ao&(y<.55)&(sm<260)]),.86,1.05)[...,None];m=ao;OB[m]=(tr0*(1-t[...,None])+nv*t[...,None])[m]
chan=r_=='chan';sho=ss((y-.4780)/.0012+.5);tat=1-ss((y-.1370)/.0008+.5);o=FL*(1-sho[...,None])+NAVY*.92*sho[...,None];o=o*(1-tat[...,None])+np.array([247,247,250.])*(1-.13*np.exp(-((y-.1355)/.0009)**2)-.07*np.exp(-((y-.1235)/.0008)**2))[...,None]*tat[...,None];OB[chan]=o[chan]
g=r_=='giay';OB[g]=np.clip(255*(np.clip(c_[g]/250,0,1)**1.12),0,255)*np.array([.985,.985,1.0])
# logo trên ngực và váy: lấy hình từ tranh gốc
TR=cv2.imread(D+'lynh-tranh.png')[:,:,::-1].astype(np.float32)
def logo(x0,y0,x1,y1,toi):
    k=880*.76/1100;a=TR[int(round(1787*.18+y0*k)):int(round(1787*.18+y1*k)),int(round(880*.12+x0*k)):int(round(880*.12+x1*k))].sum(2);a=cv2.resize(a,None,fx=8,fy=8,interpolation=cv2.INTER_CUBIC);a=cv2.GaussianBlur(a,(0,0),2.2);lo,hi=np.percentile(a,3),np.percentile(a,97);a=(a-lo)/(hi-lo);a=1-a if toi else a;return ss((a-.5)/.18+.5)
def dan(LG,u,v,w,mask,mau):
    H,Wd=LG.shape;h=w*H/Wd;X=((u/w+.5)*Wd).astype(np.float32);Y=((.5-v/h)*H).astype(np.float32);k=np.zeros((KB,KB));m=mask&(X>1)&(X<Wd-2)&(Y>1)&(Y<H-2);k[m]=LG[Y[m].astype(int),X[m].astype(int)];OB[:]=OB*(1-k[...,None])+np.array(mau)*k[...,None]
L1=logo(630,216,714,270,True);dan(L1,x-.0345,y-.7560,.0315,ao&(z>0),NAVY);L2=logo(817,968,871,1036,False);R_=.108;th0=np.radians(48);dan(L2,(np.arctan2(x,z)-th0)*R_,y-.4850,.0210,ao&(y<.53),TRANG)
g=distance_transform_edt(~cv_,return_distances=False,return_indices=True);OB=OB[g[0],g[1]]
# mặt nạ trang phục: đỏ = áo, lục = váy và quần trong
duoi_=(ao&(y<.571)&((t>.5)|(y<.553)))|(chan&(y>.478));MKN=np.zeros((KB,KB,3),np.float32);MKN[...,0]=(ao&~duoi_)*255;MKN[...,1]=duoi_*255;g=distance_transform_edt(~cv_);far=g>5;I0=distance_transform_edt(~cv_,return_distances=False,return_indices=True);MKN=MKN[I0[0],I0[1]];MKN[far]=0;Image.fromarray(cv2.resize(MKN,(512,512),interpolation=cv2.INTER_AREA).clip(0,255).astype(np.uint8)).save(MASK,optimize=True)
# ================= GHI GLB =================
def web(a,q):f=io.BytesIO();Image.fromarray(a.clip(0,255).astype(np.uint8)).save(f,'WEBP',quality=q,method=6);return f.getvalue()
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
    at.update({'POSITION':ACC(V[:,:3].astype(np.float32),5126,'VEC3',mm=True),'NORMAL':V8(V[:,3:6]/np.linalg.norm(V[:,3:6],axis=1,keepdims=True).clip(1e-9)),'TEXCOORD_0':ACC(V[:,6:8].astype(np.float32),5126,'VEC2'),'JOINTS_0':ACC(o.astype(np.uint8),5121,'VEC4'),'WEIGHTS_0':ACC(w8.astype(np.uint8),5121,'VEC4',norm=True)});print('  mảng',mat,'đỉnh',len(u),'tam giác',len(F));return {'attributes':at,'indices':ACC(F.astype(np.uint16).reshape(-1),5123,'SCALAR',34963),'material':mat}
WB=np.concatenate([VB[:,8:8+nj],np.zeros((len(VB),nt+2))],1)
prims=[prim(VB,FB,WB,0),prim(VA,FA,W2,1,VI)];imgs=[{'mimeType':'image/webp','bufferView':put(web(OB,90))},{'mimeType':'image/webp','bufferView':put(web(Tn,90))}]
sk=dict(j['skins'][0]);ib=acc(j,B,sk['inverseBindMatrices']).astype(np.float32);Mh=np.linalg.inv(ib[iH].reshape(4,4).T.astype(float));sc=np.linalg.norm(Mh[:3,:3],axis=0);Rh=Mh[:3,:3]/sc;nodes=json.loads(json.dumps(j['nodes']));hn=sk['joints'][iH];ch=[]
for i,p_ in enumerate(bp):
    lt=np.linalg.inv(Mh)@np.array([*p_,1]);nodes.append({'name':('toc%d'%i if i<nt else 'mi%d'%(i-nt)),'translation':lt[:3].tolist(),'rotation':Ro.from_matrix(Rh.T).as_quat().tolist(),'scale':((1 if i<nt else .001)/sc).tolist()});ch.append(len(nodes)-1);I4=np.eye(4);I4[:3,3]=-p_;ib=np.concatenate([ib,I4.T.reshape(1,16).astype(np.float32)])
nodes[hn]['children']=nodes[hn].get('children',[])+ch;sk['joints']=sk['joints']+ch;sk['inverseBindMatrices']=ACC(ib.astype(np.float32),5126,'MAT4',None)
tx=lambda k:{'sampler':0,'extensions':{'EXT_texture_webp':{'source':k}}};vl=lambda n_,k:{'name':n_,'doubleSided':True,'pbrMetallicRoughness':{'baseColorTexture':{'index':k},'metallicFactor':0,'roughnessFactor':.8}}
out={'asset':j['asset'],'scene':j['scene'],'scenes':j['scenes'],'extensionsUsed':['EXT_texture_webp'],'extensionsRequired':['EXT_texture_webp'],'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':33071,'wrapT':33071}],'textures':[tx(0),tx(1)],'materials':[vl('than',0),vl('dau',1)],'nodes':nodes,'meshes':[{'name':'lynh','primitives':prims}],'images':imgs,'skins':[sk],'accessors':ac,'bufferViews':bv};blob+=b'\0'*(-len(blob)%4);out['buffers']=[{'byteLength':len(blob)}]
js=json.dumps(out,separators=(',',':')).encode();js+=b' '*(-len(js)%4);open(RA,'wb').write(struct.pack('<III',0x46546C67,2,28+len(js)+len(blob))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(blob),0x004E4942)+blob)
print('ghi',28+len(js)+len(blob),'byte, tam giác',len(FB)+len(FA),'cao',VA[:nh,1].max().round(4),'z',VA[:nh,2].min().round(4),VB[np.unique(FB)][:,2].max().round(4))
