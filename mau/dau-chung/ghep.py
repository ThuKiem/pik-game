"""Ghép đầu mới (Tripo P2.0, gói Pro) vào thân cũ, dùng chung cho Moon, Hân, Hưng, Trung, Minh.
Chạy: python3 ghep.py <khóa> <thư mục nguồn> <mặt nạ trang phục .png> <tệp .glb ra>
Thư mục nguồn cần goc.glb (mô hình cũ), dau-v1.glb (đầu Tripo), truoc.png, trai.png, sau.png (ba góc vẽ). Cần numpy, scipy, opencv-python, Pillow, numba, trimesh, embreex và gói node meshoptimizer."""
import sys,os,subprocess,tempfile
from chung import *
from chung import _ras
from cauhinh import CH,BU,BU_nguoc
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))+'/../nhan-vat-an')
try:from dau import CH as CH_AN;CH={**CH,**CH_AN}      # số đo các nhân vật ẩn
except ImportError:pass
from khoptranh import khop
from scipy.spatial import cKDTree
from scipy.ndimage import distance_transform_edt,binary_fill_holes
from scipy.interpolate import RBFInterpolator,NearestNDInterpolator,LinearNDInterpolator
from scipy.spatial.transform import Rotation as Ro
import trimesh
K_,D,MASK,RA=sys.argv[1],sys.argv[2].rstrip('/')+'/',sys.argv[3],sys.argv[4];c_=CH[K_];KD=c_.get('kd',1.);BR=c_.get('br',.50);FL=BU_nguoc(c_['FL']);Yc=c_['Yc'];DOC=c_.get('doc',0);rng=np.random.default_rng(1)
BC=np.concatenate([rng.dirichlet([1,1,1],24),np.eye(3)*.9+.0333])
# ================= THÂN: bỏ đầu cũ, cắt ngang cổ, giữ cổ áo =================
j,B=load(D+'goc.glb');p=j['meshes'][0]['primitives'][0];A=p['attributes'];M0=j['materials'][0];iBC=M0['pbrMetallicRoughness']['baseColorTexture']['index']
P=acc(j,B,A['POSITION']);NR=acc(j,B,A['NORMAL']);UV=acc(j,B,A['TEXCOORD_0']);J=acc(j,B,A['JOINTS_0']).astype(int);W=acc(j,B,A['WEIGHTS_0']);W/=W.sum(1,keepdims=True);F=acc(j,B,p['indices'])[:,0].astype(int).reshape(-1,3)
nm=[j['nodes'][k]['name'].split(':')[-1] for k in j['skins'][0]['joints']];nj=len(nm);iH=nm.index('Head');OT=anh(j,B,iBC);WD=np.zeros((len(P),nj));np.add.at(WD,(np.repeat(np.arange(len(P)),4),J.reshape(-1)),W.reshape(-1));MN=np.asarray(Image.open(MASK).convert('RGB'))
q=P[(abs(P[:,1]-Yc)<.006)&(abs(P[:,0])<.008)&(abs(P[:,2])<.06)];ZF=c_['zf'] if 'zf' in c_ else q[:,2].max()       # mặt trước cổ
YC=lambda z:Yc+DOC*np.clip(ZF-z,0,.050)
ZB_=c_['zb'] if 'zb' in c_ else P[(abs(P[:,1]-Yc)<.006)&(abs(P[:,0])<.008)&(P[:,2]>-.055)&(P[:,2]<ZF-.02)][:,2].min();ZG=(ZF+ZB_)/2;R0_=(ZF-ZB_)/2
# mặt cắt loe theo bán kính: giữ phần cổ xòe ra gặp cổ áo, chỉ cắt phần cổ trụ
SC=lambda V:V[...,1]-YC(V[...,2])-1.8*np.clip(np.hypot(V[...,0],V[...,2]-ZG)-R0_*1.04,0,.016)*ss((ZG+.75*R0_-V[...,2])/(.5*R0_));print('cổ cũ z',round(float(ZB_),4),round(float(ZF),4))
TOP=P[:,1].max();TAM=[(P[:,0].min()+P[:,0].max())/2,(P[:,2].min()+P[:,2].max())/2]
def clip(V,F,s,gt=False):
    """giữ phần s<=0; trả đỉnh, mặt, các đỉnh nằm trên đường cắt"""
    ins=s<=0;out=[];V=list(V);mp={}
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
uvm=np.einsum('kc,fcd->fkd',BC,UV[F]);cF=samp(OT,uvm);ao=(samp(MN,uvm).max(2)>90).mean(1)>.5;cen=P[F].mean(1);lo=P[F][:,:,1].min(1);med=np.median(cF,1)
# vải quanh cổ mà mặt nạ không phủ hết (viền, lót cổ áo): nhạt màu hoặc lệch hẳn khỏi màu da
br=med[:,2]/med[:,0].clip(1);da_c=(med[:,0]>130*KD)&(med[:,0]>med[:,1])&(med[:,1]>=med[:,2]-4)&(br<.86)&(br>min(.44,BR-.06));toc_c=(med.sum(1)<(260 if K_!='kens' else 200))&(cen[:,1]>Yc-.09)&(med[:,0]-med[:,2]<40)
giu=ao&(lo<Yc+.030)&(cen[:,1]<Yc+.024);than=(SC(P[F]).min(1)<0)&~toc_c;FB1=F[giu|(than&(cen[:,1]<Yc-.02)&~da_c)];g2=than&~(giu|(than&(cen[:,1]<Yc-.02)&~da_c))
if c_.get('bo_cam'):bc_=c_['bo_cam'] if isinstance(c_['bo_cam'],tuple) else (.045,.06,.02);m=g2&(((P[F][:,:,2].max(1)>ZF+.012)&(cen[:,1]>Yc-bc_[0]))|((cen[:,1]>Yc-bc_[1])&~da_c)|((np.hypot(cen[:,0],cen[:,2]-ZG)>R0_*1.35)&(cen[:,1]>Yc-bc_[2])));g2&=~m;print('cằm, tóc cũ của thân bỏ',m.sum())      # thân dựng kèm đầu: phần cằm thấp hơn mặt cắt
V0=np.concatenate([P,NR,UV,WD],1);V1,F2,r1=clip(V0,F[g2],SC(V0));FB=np.concatenate([FB1,F2])
f=weld(V1[:,:3])[FB];n=f.max()+1;c=connected_components(coo_matrix((np.ones(2*len(f)),(np.r_[f[:,0],f[:,1]],np.r_[f[:,1],f[:,2]])),(n,n)),False)[1][f[:,0]];bc=np.bincount(c);bo=np.zeros(len(FB),bool)
for x in np.unique(c):
    m=c==x;q=V1[FB[m]].reshape(-1,V1.shape[1])[:,:3]
    if bc[x]<c_.get('vun',400) and q[:,1].max()>Yc-.06:bo|=m
print('mảnh thân',np.sort(bc)[::-1][:6],'bỏ vụn',bo.sum(),'vải giữ trên đường cắt',(giu&(P[F][:,:,1].max(1)>Yc)).sum());FB=FB[~bo];r1=np.intersect1d(r1,np.unique(FB));r1=r1[np.hypot(V1[r1,0],V1[r1,2])<.055];ring=V1[r1]
# vòng cổ: chỉ lấy vòng trong cùng (da), bỏ điểm trên cổ áo
def tamvong(q):return np.array([(q[:,0].min()+q[:,0].max())/2,(q[:,2].min()+q[:,2].max())/2])
c0=tamvong(ring);cr=samp(OT,ring[:,6:8]);sang=(cr[:,0]>120*KD)&(cr[:,0]-cr[:,2]>14);ring=ring[sang] if sang.sum()>12 else ring;c0=tamvong(ring);print('vòng cổ',len(ring),'x',ring[:,0].min().round(4),ring[:,0].max().round(4),'z',ring[:,2].min().round(4),ring[:,2].max().round(4))
ang=lambda X:np.arctan2(X[...,0]-c0[0],X[...,2]-c0[1]);rad=lambda X:np.hypot(X[...,0]-c0[0],X[...,2]-c0[1]);bins=np.linspace(-np.pi,np.pi,181)
def duong(seg,gt=None,ham=np.max):
    t=np.linspace(0,1,24)[None,:,None];d=(seg[:,None,0]*(1-t)+seg[:,None,1]*t).reshape(-1,3);a=ang(d);v=rad(d) if gt is None else d[:,1];o=np.full(len(bins),np.nan)
    for i,b in enumerate(bins):
        m=abs((a-b+np.pi)%(2*np.pi)-np.pi)<.05
        if m.any():o[i]=(np.median(v[m]) if gt is None else np.median(v[m]))
    g=~np.isnan(o);return np.interp(bins,bins[g],o[g],period=2*np.pi)
def canhho(V,F):
    w=weld(V[:,:3]);ue,cn=np.unique(np.sort(edges(w[F]),1),axis=0,return_counts=True);r=np.zeros(w.max()+1,int);r[w]=np.arange(len(V));return V[r[ue[cn==1]]][:,:,:3]
w1=weld(V1[:,:3]);rs=set(w1[r1]);bd=canhho(V1,F2);bd=bd[(abs(SC(bd))<4e-4).all(1)&(rad(bd).max(1)<rad(ring).max()+.002)];RB=duong(bd);YT=duong(bd,1);print('bán kính cổ thân',RB[::20].round(4))
YCT=lambda V:np.interp(ang(V),bins,YT)
print('cao độ mặt cắt',YT[::20].round(4))
# ================= ĐẦU =================
j2,B2=load(D+'dau-v1.glb');p2=j2['meshes'][0]['primitives'][0];A2=p2['attributes'];H0=acc(j2,B2,A2['POSITION']);NQ=acc(j2,B2,A2['NORMAL']);U2=acc(j2,B2,A2['TEXCOORD_0']);G=acc(j2,B2,p2['indices'])[:,0].astype(int).reshape(-1,3);T2=anh(j2,B2,j2['materials'][p2['material']]['pbrMetallicRoughness']['baseColorTexture']['index'])
S=(TOP-c_['cam'][0])/(H0[:,1].max()-c_['cam'][1]);OFFy=TOP-H0[:,1].max()*S
bang=np.array([b[0] for b in c_['bang']],float);loai=[b[1] for b in c_['bang']]
def lop(C):return ((C[...,None,:]-bang)**2*np.array([1,1,1.])).sum(-1).argmin(-1)      # màu Tripo -> số thứ tự trong bảng
iDA=[i for i,l in enumerate(loai) if isinstance(l,str) and l=='da'];iTOC=[i for i,l in enumerate(loai) if isinstance(l,str) and l=='toc']
LG=lop(samp(T2,np.einsum('kc,fcd->fkd',BC,U2[G])));cg=H0[G].mean(1);sd=np.isin(LG,iDA).mean(1);c=manh(H0,G)
hop=c_['mat']+([] if isinstance(c_['may'],str) else c_['may'])+[c_['mieng']]
trong=lambda x,y,h,e=0:(x>h[0]-e)&(x<h[1]+e)&(y>h[2]-e)&(y<h[3]+e)
elip=lambda x,y,h,k=1:np.hypot((x-(h[0]+h[1])/2)/((h[1]-h[0])/2),(y-(h[2]+h[3])/2)/((h[3]-h[2])/2))/k
bo=np.zeros(len(G),bool);may_=np.zeros(len(G),bool);cx0=np.mean([(h[0]+h[1])/2 for h in c_['mat']])
for x in np.unique(c):
    m=c==x;q=H0[G[m]].reshape(-1,3);lo_,hi=q.min(0),q.max(0);t=(lo_+hi)/2
    if m.sum()<320 and lo_[2]>c_.get('manh_z',.10) and abs(t[0]-cx0)<.26 and c_['mieng'][2]-.03<t[1]<c_['mat'][0][3]+.10 and hi[1]<c_['mat'][0][3]+.12:
        if c_.get('giu_moi') and lo_[2]>.10 and c_['mieng'][2]-.02<t[1]<c_['mieng'][3]+.02:continue      # môi là mảng riêng: giữ lại làm da
        if t[1]>c_['mat'][0][3]+.004:may_|=m
        bo|=m
print('mảnh rời trên mặt bỏ',bo.sum(),'trong đó lông mày',may_.sum());GMAY=G[may_]
x_,y_,z_=cg.T;lad=np.zeros(len(G),bool)
TOCL=np.zeros(len(G),bool)
if c_.get('toc_lien'):      # tóc là một khối liền chứa đỉnh đầu: cả khối là tóc, kể cả ngọn bị Tripo tô màu da
    for x in np.unique(c):
        m=c==x
        if H0[G[m]][:,:,1].max()>H0[:,1].max()-.02:TOCL|=m
    lad|=TOCL;print('khối tóc liền',TOCL.sum(),'trong đó ngọn tô màu da',(TOCL&(sd>.45)).sum())
for fn in c_['duoi']:lad|=fn(x_,y_,z_)      # đuôi tóc: mặt trong sát cổ bị Tripo tô màu da, vẫn là tóc
skG=~bo&(sd>.45)&~lad
if c_.get('da_lien')==1:skG=~bo&~TOCL
elif c_.get('da_lien')==2:      # nhiều mảng tóc rời, có băng đô: chỉ khối da lớn là da
    skG[:]=0
    for x in np.unique(c):
        m=(c==x)&~TOCL
        if m.sum()>1500 and sd[m].mean()>.4:skG|=m&~bo
if c_.get('toc_lien'):      # khối da liền (mặt, tai, cổ): vệt tối Tripo tô trên cổ vẫn là da
    for x in np.unique(c):
        m=(c==x)&~TOCL
        if m.sum()>1500 and sd[m].mean()>.4:m&=((cg[:,2]<.05)|(cg[:,1]<c_['cam'][1]-.01))&~((cg[:,2]>-.12)&np.any([elip(cg[:,0],cg[:,1],h)<(2.8 if h is c_['mieng'] else 1.9) for h in hop],0));skG|=m&~bo;print('khối da liền',m.sum(),'trong đó tô tối',(m&(sd<=.45)).sum())
# mắt và miệng: mảng lưới sát mặt da nằm trong hộp thì coi là da
sk=H0[np.unique(G[skG&(cg[:,2]>.12)])];_,u1=np.unique(np.round(sk[:,:2],4),axis=0,return_index=True);zs=NearestNDInterpolator(sk[u1][:,:2],sk[u1][:,2]);trh=np.zeros(len(G),bool)
for h in hop:trh|=elip(cg[:,0],cg[:,1],h)<1.05
skG|=~bo&trh&(cg[:,2]>.05)&(cg[:,2]-zs(cg[:,:2])<.022)
if c_.get('phang_may'):      # lông mày nổi trên lưới: ép sát trán, nét mày lấy từ tranh
    trh[:]=0
    for h in c_['may']:trh|=elip(cg[:,0],cg[:,1],h)<1.6
    m=~bo&~skG&trh&(cg[:,2]>.05)&(cg[:,2]-zs(cg[:,:2])<.020)&(cg[:,1]<c_['may'][0][3]+.02);skG|=m;print('mặt lông mày coi là da',m.sum())
if 'manh_z' in c_:m=~bo&~skG&(elip(cg[:,0],cg[:,1],c_['mieng'])<2.2)&(cg[:,2]>.05);bo|=m;print('mẩu lưới tối quanh miệng bỏ',m.sum())
# đuôi mi dựng thành gai nhọn: màu tối hẳn so với tóc, nằm quanh mắt; bỏ, vì mi đã vẽ bằng nét
trh[:]=0
for h in c_['mat']:trh|=elip(cg[:,0],cg[:,1],h)<1.75
sang=np.median(samp(T2,np.einsum('kc,fcd->fkd',BC,U2[G])).sum(2),1);tb=bang[iTOC].sum(1).max();gai=~bo&~skG&trh&(cg[:,2]>.05)&(sang<tb*c_.get('gai',.74));print('gai đuôi mi bỏ',gai.sum());bo|=gai
if c_.get('toc_lien'):m=~bo&~skG&~TOCL&trh&(cg[:,2]>.05)&np.isin(LG,iTOC).mean(1).__gt__(.3);bo|=m;print('mi dựng khối bỏ',m.sum())
if 'may_sat' in c_ and len(GMAY):      # mẩu tóc dính sát lông mày
    q=H0[np.unique(GMAY)]
    for sx in(-1,1):
        t=q[(q[:,0]-cx0)*sx>0];m=~bo&~skG&(cg[:,0]>t[:,0].min()-.01)&(cg[:,0]<t[:,0].max()+.01)&(cg[:,1]>t[:,1].min()-.012)&(cg[:,1]<t[:,1].max()+.012)&(cg[:,2]>.05)&(cg[:,2]-zs(cg[:,:2])<c_['may_sat']);print('mẩu tóc sát mày bỏ',m.sum());bo|=m
if c_.get('da_lien')==1:skG=~bo&~TOCL&~lad;print('da liền',skG.sum())      # mọi khối ngoài khối tóc đều là da: râu, chân tóc cạo là nét vẽ trên da
if c_.get('nen_tripo'):      # khối da lớn là da trọn vẹn, chỗ Tripo tô tối hay ửng hồng vẫn là da
    for x in np.unique(c):
        m=(c==x)&~TOCL
        if m.sum()>1500 and sd[m].mean()>.4:skG|=m&~bo
ycat=lambda V:V[:,1]-np.interp(V[:,2],[d[0] for d in c_['day']],[d[1] for d in c_['day']])
x_,y_,z_=cg.T;duoi=np.full(len(G),-1)
for i,fn in enumerate(c_['duoi']):duoi[~skG&~bo&fn(x_,y_,z_)]=i
VH=np.concatenate([H0,NQ,U2,H0],1);FH=G[~skG&~bo];dH=duoi[~skG&~bo]
VS,FS,_=clip(VH,G[skG],-ycat(VH));bdN=canhho(VS,FS);bdN=bdN[(abs(ycat(bdN.reshape(-1,3))).reshape(-1,2)<1e-4).all(1)&(np.hypot(bdN[:,:,0]-np.median(bdN[:,:,0]),bdN[:,:,2]+.03)<.30).all(1)]
zn=np.array([bdN[:,:,2].min(),bdN[:,:,2].max()]);xn=np.array([bdN[:,:,0].min(),bdN[:,:,0].max()]);OFF=np.array([c0[0]-xn.mean()*S,OFFy,c0[1]-zn.mean()*S]);mui3=H0[(abs(H0[:,0]-cx0)<.05)&(H0[:,1]>c_['mui'][2]-.03)&(H0[:,1]<c_['mui'][3]+.03)];mui3=mui3[mui3[:,2].argmax()]
print('S',S.round(4),'OFF',OFF.round(4),'nửa rộng cổ mới',(np.ptp(xn)/2*S).round(4),(np.ptp(zn)/2*S).round(4),'mũi ở z',(mui3[2]*S+OFF[2]).round(4))
if 'dz' in c_:OFF[2]+=c_['dz']
# tâm mặt về đúng trục đầu
OFF[0]=c0[0]-cx0*S*.6-xn.mean()*S*.4
for V in(VS,VH):V[:,:3]=V[:,8:11]*S+OFF
sg=bdN*S+OFF;HB=duong(sg);YB=duong(sg,1);print('đáy cổ mới y',YB[::20].round(4),'r',HB[::20].round(4))
# kéo mép đáy khít vòng cổ thân
a=ang(VS);r=rad(VS);hb=np.interp(a,bins,HB);yb=np.interp(a,bins,YB);rb=np.interp(a,bins,RB);neck=(1-ss((r/hb-1.10)/.22))*(1-ss((VS[:,1]-yb-.030)/.012));h=VS[:,1]-yb;ty=(1-ss(h/.018))*neck;tr=(1-ss(h/.022))*neck
VS[:,1]+=(np.interp(a,bins,YT)-.0010-yb)*ty;f_=1+((rb+.0002)/hb-1)*tr;VS[:,0]=c0[0]+(VS[:,0]-c0[0])*f_;VS[:,2]=c0[1]+(VS[:,2]-c0[1])*f_
# mắt, miệng: phủ phẳng theo mặt da quanh nó
def phang(h,ngoai,kt=1.12,kn='thin_plate_spline'):
    global VS,FS
    mk=np.zeros(len(VS),bool);mk[np.unique(FS)]=1;x,y,z=VS[:,8:11].T;e=elip(x,y,h);vg=mk&(e>kt+.08)&(e<ngoai)&(z>.05)
    for q in hop:
        if q is not h:vg&=elip(x,y,q)>1.05
    fr=np.zeros(len(VS),bool);fn=pmat(VS[:,:3],FS);fr[np.unique(FS[fn[:,2]>.25])]=1;vg&=fr;w=weld(VS[:,8:11]);_,u1=np.unique(w[vg],return_index=True);gv=np.flatnonzero(vg)[u1]
    if len(gv)<12:print('  thiếu điểm da quanh hộp',h,len(gv));return None
    rb_=RBFInterpolator(VS[gv][:,8:10]*10,VS[gv,2],smoothing=3e-7,kernel=kn,neighbors=min(len(gv),90));t=mk&(e<kt+.22)&(z>.02);wz=1-ss((e[t]-kt)/.22);VS[t,2]=VS[t,2]*(1-wz)+rb_(VS[t][:,8:10]*10)*wz;tt=VS[FS][:,:,:3];nz=np.cross(tt[:,1]-tt[:,0],tt[:,2]-tt[:,0])[:,2];mm=np.zeros(len(VS),bool);mm[np.flatnonzero(t)[wz>.5]]=1;ng=mm[FS].any(1)&(nz<=1e-12);FS=FS[~ng]
    print('  phủ phẳng',np.round(h,3),t.sum(),'đỉnh, bỏ',ng.sum(),'mặt gấp');return rb_
PHANG={}
if c_.get('phang_may'):
    for h in c_['may']:phang(h,1.75,1.12,'linear')      # gờ lông mày nổi của lưới
for h in c_['mat']:PHANG[h]=phang(h,1.9)
PHANG[c_['mieng']]=None if c_.get('giu_moi') else phang(c_['mieng'],2.4,1.15,'linear');PHANG={h:f for h,f in PHANG.items() if f is not None}
# khâu khe nứt mảnh: hai mép hở cách nhau dưới 1 % chiều cao đầu thì kéo về cùng một chỗ
w=weld(VS[:,:3]);ue,cn=np.unique(np.sort(edges(w[FS]),1),axis=0,return_counts=True);bv_=np.unique(ue[cn==1]);r_=np.zeros(w.max()+1,int);r_[w]=np.arange(len(VS));bp_=VS[r_[bv_]][:,:3];ok=(bp_[:,2]>OFF[2]+.02*S)&(bp_[:,1]>Yc+.02);bv_,bp_=bv_[ok],bp_[ok];pr=np.array(sorted(cKDTree(bp_).query_pairs(c_.get('khau',.0105)*S))).reshape(-1,2)
noi_=set(map(tuple,ue[cn==1]));pr=np.array([q for q in pr if (min(bv_[q[0]],bv_[q[1]]),max(bv_[q[0]],bv_[q[1]])) not in noi_]).reshape(-1,2)
if len(pr):
    dc=np.linalg.norm(bp_[pr[:,0]]-bp_[pr[:,1]],axis=1);cap=set();moi={}
    for i in np.argsort(dc):
        a,b=pr[i]
        if a in cap or b in cap:continue
        cap|={a,b};moi[bv_[a]]=moi[bv_[b]]=(bp_[a]+bp_[b])/2
    for v,q in moi.items():VS[w==v,:3]=q
    print('khâu khe nứt',len(moi)//2,'cặp')
# mặt quay lưng hoặc dựng đứng còn sót quanh mắt, miệng: bỏ (viền đen của nó lộ qua khe)
fn=pmat(VS[:,:3],FS);cc=VS[FS][:,:,8:11].mean(1);ng=np.zeros(len(FS),bool)
for h in hop:ng|=(elip(cc[:,0],cc[:,1],h)<1.30)&(fn[:,2]<(-.02 if h is c_['mieng'] else .12))&(cc[:,2]>.05)
ng|=(abs(cc[:,0]-cx0)<.10)&(cc[:,1]>c_['mieng'][3]+.03)&(cc[:,1]<c_['mat'][0][3]+.08)&(cc[:,2]>.12)&(fn[:,2]<0)&(elip(cc[:,0],cc[:,1],c_['mui'])>1.7)
FS=FS[~ng];print('mặt dựng quanh mắt, miệng bỏ',ng.sum())
# tấm lót sau da mặt: lấp khe nứt và mép hở của lưới Tripo
fn=pmat(VS[:,:3],FS);PH=(VS[:,:3]-OFF)/S;z0=ras(PH,FS[fn[:,2]>0],'truoc')[0].astype(np.float32);z0=np.where(z0>.02,z0,-1).astype(np.float32);kl=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(61,61));zc=z0.copy()
for h in hop:      # chỗ mắt, miệng đã phủ phẳng: lấy mặt phủ làm chuẩn
    if h in PHANG:yy,xx=np.mgrid[0:N,0:N];m=elip(xx/Q+X0,Y1-yy/Q,h)<1.10;q=np.stack([xx[m]/Q+X0,Y1-yy[m]/Q],1);zc[m]=np.maximum(zc[m],(PHANG[h](q*10)-OFF[2])/S)
zc=cv2.morphologyEx(zc,cv2.MORPH_CLOSE,kl);va=binary_fill_holes(z0>.02).astype(np.uint8);thung=cv2.dilate(((zc-z0>.006)&(va>0)).astype(np.uint8),np.ones((21,21),np.uint8))>0;co=cv2.erode(va,np.ones((23,23),np.uint8));zb=cv2.GaussianBlur(cv2.erode(zc,np.ones((9,9),np.uint8)),(0,0),2.5)
nu,nv=29,35;ux=np.linspace(-.25,.25,nu)+cx0;uy=np.linspace(c_['cam'][1]+.012,c_['mat'][0][3]+.10,nv);gx,gy=np.meshgrid(ux,uy);px=((gx-X0)*Q).astype(int).clip(0,N-1);py=((Y1-gy)*Q).astype(int).clip(0,N-1);zz=zb[py,px]-.0026;cv_=co[py,px].ravel()>0;V=np.zeros((nu*nv,VS.shape[1]));V[:,8]=gx.ravel();V[:,9]=gy.ravel();V[:,10]=zz.ravel();V[:,:3]=V[:,8:11]*S+OFF;V[:,5]=1;b=len(VS);FP=np.array([f for a in range(nv-1) for c in range(nu-1) for f in([a*nu+c,a*nu+c+1,(a+1)*nu+c],[a*nu+c+1,(a+1)*nu+c+1,(a+1)*nu+c])]);FP=FP[cv_[FP].all(1)]
# chỉ giữ ô lót ở chỗ thủng và gần mép hở
w=weld(VS[:,:3]);ue,cn=np.unique(np.sort(edges(w[FS]),1),axis=0,return_counts=True);r_=np.zeros(w.max()+1,int);r_[w]=np.arange(len(VS));he=VS[r_[np.unique(ue[cn==1])]][:,8:10];he=he[(abs(he[:,0]-cx0)<.25)];tm=V[FP][:,:,8:10].mean(1);d_,_=cKDTree(he).query(tm);FP=FP[((d_<.022)|thung[((Y1-tm[:,1])*Q).astype(int),((tm[:,0]-X0)*Q).astype(int)])&(tm[:,1]>c_['mieng'][2]-.03)&(np.ptp(V[FP][:,:,10],1)<.07)];LOT=b;VS=np.concatenate([VS,V]);FS=np.concatenate([FS,FP+b]);print('tấm lót',len(FP))
# tóc gáy không để cổ xuyên qua
hv=np.unique(FH);X=VH[hv];a=ang(X);r=rad(X);need=np.interp(a,bins,RB)+.0030;w=1-ss((X[:,1]-YCT(X)-.020)/.014);m=(r<need)&(abs(a)>1.2);k_=1+(need/r.clip(1e-6)-1)*w*m;VH[hv,0]=c0[0]+(X[:,0]-c0[0])*k_;VH[hv,2]=c0[1]+(X[:,2]-c0[1])*k_
cok=lambda V:(1-ss((V[:,1]-YCT(V)-.010)/.012))*(1-ss((rad(V)/np.interp(ang(V),bins,RB)-1.04)/.14))
def nco(V,w):
    n_=np.stack([V[:,0]-c0[0],np.zeros(len(V)),V[:,2]-c0[1]],1);n_/=np.linalg.norm(n_,axis=1,keepdims=True).clip(1e-9);n_[:,1]=.10;V[:,3:6]=V[:,3:6]*(1-w[:,None])+n_*w[:,None];V[:,3:6]/=np.linalg.norm(V[:,3:6],axis=1,keepdims=True).clip(1e-9)
VS[:,3:6]=np.where(np.isfinite(VS[:,3:6]),VS[:,3:6],0);nco(VS,cok(VS));m=samp(OT,V1[:,6:8]);vai=(samp(MN,V1[:,6:8]).max(1)>90)|(m[:,0]-m[:,2]<14);nco(V1,ss((V1[:,1]-YCT(V1)+.020)/.014)*(1-ss((rad(V1)/np.interp(ang(V1),bins,RB)-1.05)/.15))*(~vai))
# ================= GỘP ĐẦU =================
K,HM,q0=1024,576,1000.;KH=K+HM;MX0=cx0-K/2/q0;MY1=c_['mat'][0][3]+.115
VS[:,7]=VS[:,7]%1*K/KH;VH[:,7]=VH[:,7]%1*K/KH
t0=VS[FS][:,:,8:11];fz=pmat(VS[:,:3],FS)[:,2];tr=np.zeros(len(FS),bool);xm,ym=t0[:,:,0].mean(1),t0[:,:,1].mean(1)
for h in hop:tr|=elip(xm,ym,h)<1.25
mat_=((fz>.14)|(tr&(fz>-.6)))&(t0[:,:,2].mean(1)>.04)&(t0[:,:,1].min(1)>MY1-HM/q0+.006)&(t0[:,:,1].max(1)<MY1-.004)&(abs(t0[:,:,0]-cx0).max(1)<.32)&(t0[:,:,1].min(1)>c_['cam'][1]-.01)&~((abs(t0[:,:,0]-cx0).max(1)>c_.get('tai_x',.225))&(t0[:,:,2].mean(1)<.12))&~((t0[:,:,1].mean(1)<c_['mieng'][2]-.02)&(t0[:,:,2].mean(1)<c_.get('co_z',-9)));print('mặt chiếu thẳng',mat_.sum(),'/',len(FS))
VM=VS.copy();VM[:,6]=(VM[:,8]-MX0)*q0/K;VM[:,7]=(K+(MY1-VM[:,9])*q0)/KH
parts=[gom(VM,FS[mat_]),gom(VS,FS[~mat_]),gom(VH,FH)];VA=np.concatenate([v for v,_ in parts]);b=np.cumsum([0]+[len(v) for v,_ in parts]);FA=np.concatenate([f+b[i] for i,(_,f) in enumerate(parts)]);nh=len(VA);lop_=np.zeros(nh,int)
for i in range(3):lop_[b[i]:b[i+1]]=i
lotV=np.concatenate([np.unique(FS[mat_])>=LOT,np.unique(FS[~mat_])>=LOT,np.zeros(len(parts[2][0]),bool)]);assert len(lotV)==len(VA);dV=np.full(nh,-1);fh=parts[2][1]+b[2]
for i in range(len(c_['duoi'])):dV[np.unique(fh[dH==i])]=i
skinV=lop_<2;H0A=VA[:,8:11].copy();gs=ptmin(VA[:,:3],FA,7,skinV);kk=(skinV*(1-cok(VA)))[:,None];VA[:,3:6]=VA[:,3:6]*(1-kk)+gs*kk
W2=np.zeros((nh,nj));W2[:,iH]=1;rt=cKDTree(ring[:,:3]);d,ix=rt.query(VA[:,:3],k=4);w=1/(d+2e-4);w/=w.sum(1,keepdims=True);WT=(ring[ix][:,:,8:]*w[:,:,None]).sum(1);bb=(skinV*(1-ss((VA[:,1]-YCT(VA))/.012))*(1-ss((rad(VA)/np.interp(ang(VA),bins,RB)-1.06)/.12)))[:,None];W2=W2*(1-bb)+WT*bb;W2/=W2.sum(1,keepdims=True)
# loại vải/phụ kiện của từng đỉnh tóc (mũ, dây buộc): theo màu
lv=lop(samp(T2,np.stack([VA[:,6],VA[:,7]*KH/K],1)));phu_=(lop_==2)&~np.isin(lv,iTOC)
exec(open(os.path.dirname(os.path.abspath(__file__))+'/son.py').read())
exec(open(os.path.dirname(os.path.abspath(__file__))+'/xuat.py').read())
