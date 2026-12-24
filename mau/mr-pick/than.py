"""Thân Mr.Pick: từ thân Tripo (mrpick-than-v1.glb) ra goc.glb đúng khuôn mà mau/dau-chung/ghep.py cần, kèm mặt nạ trang phục.
Chạy: python3 mau/mr-pick/than.py <mặt nạ ra .png>
Nét áo quần, da, giày chiếu từ ba tranh trong than/. Viền cổ áo, sóng trên giày và băng cổ tay vẽ theo vị trí 3D."""
import sys,os
D=os.path.dirname(os.path.abspath(__file__))+'/';sys.path.insert(0,D+'../dau-chung')
from chung import *
from chung import _ras
from khoptranh import khop
from cauhinh import BU
from scipy.spatial import cKDTree
from scipy.ndimage import distance_transform_edt
import trimesh
MASK=sys.argv[1];K=2048
TEAL,TRANG,NAVY,DA=[np.array(c,float) for c in((31,107,101),(244,243,246),(42,51,76),(243,186,142))]
j,B=load(D+'mrpick-than-v1.glb');p=j['meshes'][0]['primitives'][0];A=p['attributes'];P=acc(j,B,A['POSITION']);NR=acc(j,B,A['NORMAL']);UV=acc(j,B,A['TEXCOORD_0']);J=acc(j,B,A['JOINTS_0']).astype(int);W=acc(j,B,A['WEIGHTS_0']);W/=W.sum(1,keepdims=True);F=acc(j,B,p['indices'])[:,0].astype(int).reshape(-1,3);OT=anh(j,B,0).astype(float)
nm=[j['nodes'][k]['name'].split(':')[-1] for k in j['skins'][0]['joints']];nj=len(nm);ib=acc(j,B,j['skins'][0]['inverseBindMatrices']);JP={n:np.linalg.inv(ib[i].reshape(4,4).T)[:3,3] for i,n in enumerate(nm)}
WD=np.zeros((len(P),nj));np.add.at(WD,(np.repeat(np.arange(len(P)),4),J.reshape(-1)),W.reshape(-1))
# ---- vai trò từng mảng lưới
c=manh(P,F);TEN=['dau','ao','quan','tay','chan','tat','giay','cuc'];vai=np.zeros(len(F),int)
for k in range(c.max()+1):
    m=c==k;q=P[F[m]].reshape(-1,3);lo,hi=q.min(0),q.max(0)
    vai[m]=TEN.index('dau' if hi[1]>.90 else 'ao' if hi[1]>.84 else 'cuc' if lo[1]>.75 else 'tay' if abs(q[:,0]).max()>.25 else 'quan' if hi[1]>.50 else 'chan' if hi[1]>.30 else 'tat' if hi[1]>.12 else 'giay')
print({t:int((vai==i).sum()) for i,t in enumerate(TEN)});la=lambda t:vai==TEN.index(t)
# ---- phần tay, chân, cổ nằm dưới vải: theo xương của vải, lùi vào trong; mặt khuất hẳn thì bỏ
def khuat(vF,oF,kc):
    ms=trimesh.Trimesh(P,oF,process=False);n_=ptmin(P,vF,3);u=np.unique(vF);h=np.zeros(len(P),bool)
    def ban(o,d):loc,ir,_=ms.ray.intersects_location(o,d,multiple_hits=False);r=np.zeros(len(o),bool);r[ir]=np.linalg.norm(loc-o[ir],axis=1)<kc;return r
    h[u]=ban(P[u],n_[u]);return h,ban(P[vF].mean(1),pmat(P,vF))
bo=np.zeros(len(F),bool);iv=weld(P)
for da_,vai_,kc in(('tay','ao',.05),('dau','ao',.03),('chan','quan',.06)):
    m=la(da_)
    if da_=='dau':m&=P[F][:,:,1].max(1)<.835
    O=F[la(vai_)];hV,hF=khuat(F[m],O,kc);u=np.unique(F[m]);uo=np.unique(O);k=np.zeros(iv.max()+1);np.maximum.at(k,iv[u],hV[u].astype(float));ed=edges(iv[F[m]])
    for _ in range(2):
        a,b=k.copy(),np.ones(len(k));np.add.at(a,ed[:,0],k[ed[:,1]]);np.add.at(b,ed[:,0],1);np.add.at(a,ed[:,1],k[ed[:,0]]);np.add.at(b,ed[:,1],1);k=np.maximum(a/b,k*(k>=1))
    kv=k[iv[u]];d,i=cKDTree(P[uo]).query(P[u],k=4);w=1/(d+1e-4);w/=w.sum(1,keepdims=True);WT=(WD[uo[i]]*w[:,:,None]).sum(1);WD[u]=WD[u]*(1-kv[:,None])+WT*kv[:,None];n_=ptmin(P,F[m],3);s=np.zeros(len(P));s[u]=kv;P[u]-=n_[u]*(.0020*np.clip(kv*1.2-.2,0,1))[:,None];bo[np.flatnonzero(m)]=hF&(s[F[m]].min(1)>.95)&hV[F[m]].all(1)
print('mặt khuất dưới vải bỏ',bo.sum());F=F[~bo];vai=vai[~bo]
# ================= SƠN =================
def uvr(at,F):
    fid=-np.ones((K,K),np.int64);l1=np.zeros((K,K));l2=np.zeros((K,K));uv=(UV%1)*K;_ras(uv[:,0].copy(),uv[:,1].copy(),np.zeros(len(uv)),F.astype(np.int64),K,K,np.full((K,K),-1e9),fid,l1,l2);return fid,l1,l2
fid,l1,l2=uvr(UV,F);co=fid>=0;N3=ptmin(P,F,1);pos=noi(P,F,fid,l1,l2)[co];nor=noi(N3,F,fid,l1,l2)[co];nor/=np.linalg.norm(nor,axis=1,keepdims=True).clip(1e-9);V_=vai[fid[co]];x,y,z=pos.T;goc=OT[co];M=lambda *t:np.isin(V_,[TEN.index(q) for q in t])
def lay(I,px):
    n=len(px);h=(n+4095)//4096;q=np.zeros((h*4096,2),np.float32);q[:n]=px-.5;q=q.reshape(h,4096,2);o=cv2.remap(I.astype(np.float32),q[...,0].copy(),q[...,1].copy(),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE);return o.reshape((-1,)+I.shape[2:])[:n]
# màu gốc của Tripo, đưa về bảng màu của tranh mẫu
def doi(C,tu,den):
    """nội suy theo cặp màu (từ -> đến), trọng số theo khoảng cách"""
    d=((C[:,None]-np.array(tu,float)[None])**2).sum(2);w=1/(d+60)**1.5;w/=w.sum(1,keepdims=True);return C+(w[:,:,None]*(np.array(den,float)-np.array(tu,float))[None]).sum(1)
md=lambda m:np.median(goc[m],0)
tT=md(M('ao'));tW=md(M('tat'));am=ss((goc[:,0]-goc[:,2]-6)/14)          # vệt màu da dính vào vải: trả về màu vải
mau=np.zeros((len(pos),3));m=M('ao','giay');mau[m]=doi(goc[m],[tT,tW,(120,170,160)],[TEAL,TRANG,(120,178,170)]);m=M('ao');mau[m]=mau[m]*(1-am[m][:,None])+TEAL*am[m][:,None];mau[M('quan')]=NAVY;mau[M('tat','cuc')]=TRANG;mau[M('dau','tay','chan')]=DA
CUC=[P[F[la('cuc')&(vai>-1)]].reshape(-1,3)];cc=CUC[0];cy=[cc[cc[:,1]>.78].mean(0),cc[cc[:,1]<.78].mean(0)];dc=np.min([np.linalg.norm((pos-q)*[1,1,.4],axis=1) for q in cy],0);mau[M('ao')&(dc<.0125)]=TEAL
# chiếu tranh: trước, sau; hai bên hông chỉ lấy cổ áo, tay áo và quần
KP=khop('mrpick',D+'mrpick-than-v1.glb',D+'than')
S_N,S_D=(46,60,85),(240,186,144)
for g in('trai','phai','truoc','sau'):
    i_,_,k_,sg=GOC[g];ben=g in('trai','phai');zb,fd,_,_=ras(P,F,g);R=np.where(fd>=0,vai[fd.clip(0)],-1);zz=np.where(zb>-1e8,zb,-1).astype(np.float32);e=np.zeros(R.shape,bool)
    for ax in(0,1):
        d1=(np.diff(R,axis=ax)!=0)|(abs(np.diff(zz,axis=ax))>.014);s=[slice(None)]*2;s[ax]=slice(0,-1);e[tuple(s)]|=d1;s[ax]=slice(1,None);e[tuple(s)]|=d1
    dm=distance_transform_edt(~e).astype(np.float32);px=diem(pos,g);vis=(lay(zz,px)-pos[:,k_]*sg)<.006;n_=nor[:,k_]*sg;lo_=np.where(M('tat'),.45,.55 if ben else .18);w=ss((n_-lo_)/.30)*vis*ss((lay(dm,px)-2.5)/4.5)
    C=lay(KP[g].astype(np.float32),px).clip(0,255);am=ss((C[:,0]-C[:,2]-4)/10);t=np.zeros_like(C)
    m=M('ao');t[m]=doi(C[m],[(43,119,115),(238,238,236),(120,176,170)],[TEAL,TRANG,(120,178,170)]);w[m]*=(1-am[m])*(dc[m]>.0125)
    m=M('quan');t[m]=C[m]*(NAVY/np.array(S_N));w[m]*=(1-am[m])*(C[m].sum(1)<330)
    m=M('tat');t[m]=doi(C[m],[(240,240,240)],[TRANG]);m=M('dau','tay','chan');t[m]=C[m]*(DA/np.array(S_D));w[M('giay','cuc')]=0
    if ben:w*=(M('ao')&(y>.70))|M('quan')
    mau=mau*(1-w[:,None])+t.clip(0,255)*w[:,None]
# ================= VIỀN CỔ ÁO: hai sọc trắng chạy dọc mép lá cổ =================
# mép lá cổ đo trên lưới: từ mũi cổ trước, qua vai, ra giữa gáy (cổ lệch 1,7 mm sang trái)
dg=np.array([(.0561,.7790,.0310),(.0561,.7860,.0233),(.0561,.8195,-.0222),(.0530,.8265,-.0400),(.0470,.8292,-.0550),(.0260,.8312,-.0645),(0,.8322,-.0668)]);xm=pos-[.0017,0,0];t=np.linspace(0,6,1201);dg=np.stack([np.interp(t,range(7),dg[:,i]) for i in range(3)],1);dg=np.concatenate([dg,dg*[-1,1,1]])
vg=np.flatnonzero(M('ao')&(y>.780)&(np.hypot(x,z+.02)<.085));q=xm[vg];dd,ii=cKDTree(dg).query(q);Q=dg[ii];lat=((q-Q)*(np.array([0,.862,-.018])-Q)).sum(1)>0;lat&=(q[:,1]>.7862+(.0561-abs(q[:,0]))*.59)|(q[:,2]<.004)
tr=ss((mau[vg].min(1)-60)/40)*(dd<.020)*(dc[vg]>.0125);mau[vg]=mau[vg]*(1-tr[:,None])+TEAL*tr[:,None]          # xóa sọc cũ
k=ss((.0125-dd)/.0012+.5)*lat;so=lambda a,b:ss((np.minimum(dd-a,b-dd))/.0007+.5);w=np.maximum(so(.0022,.0050),so(.0074,.0102));C=TEAL*(1-w[:,None])+TRANG*w[:,None];C*=(1-.45*(1-ss((dd-.0002)/.0009)))[:,None];mau[vg]=mau[vg]*(1-k[:,None])+C*k[:,None]
# ================= GIÀY: đế và cổ giày của Tripo, hông giày vẽ hai gợn sóng =================
for sx in(-1,1):
    m=M('giay')&(x*sx>0);z0,z1=z[m].min(),z[m].max();zn=(z-z0)/(z1-z0);v=(y-.0215)/.0305;nx=abs(nor[:,0]);b=m&(v>-.30)
    tr=ss((mau[:,1]-mau[:,0]-10)/22)*ss((v+np.where((zn>.24)&(zn<.63),.24,.02))/.06)*(1-ss((v-np.interp(zn,[0,.10,.30,.45,1],[1.02,1.02,.90,1.05,1.05]))/.06))*(zn<.80);tr[~b]=0;mau=mau*(1-tr[:,None])+TRANG*tr[:,None]          # xóa mảng màu cũ ở hông
    got=ss((np.interp(v,[0,.5,1],[.17,.115,.10])-zn)/.012+.5)*ss((v+.02)/.05+.5)*(1-ss((v-.86)/.05+.5))*m;song=np.zeros(len(x))
    for v0,a0,a1 in((.30,.20,.74),(.62,.17,.62)):
        u=((zn-a0)/(a1-a0)).clip(0,1);tam=v0+.115*np.sin(2*np.pi*(zn-.16)/.27);day=.105*np.sin(np.pi*u**.75)**.6;song=np.maximum(song,ss((day-abs(v-tam))/.07+.5)*(u>0)*(u<1)*ss((nx-.30)/.2))
    k=np.maximum(got,song*m)[:,None];mau=mau*(1-k)+TEAL*k
# ================= GHI =================
vaiM=M('ao','quan','tat','giay','cuc');mau[vaiM]=BU(mau[vaiM].clip(0,255))
O=np.zeros((K,K,3));O[co]=mau;ix=distance_transform_edt(~co,return_distances=False,return_indices=True);O=O[ix[0],ix[1]]
MN=np.zeros((K,K,3),np.float32);q=np.zeros((len(pos),3));q[M('ao'),0]=255;q[M('quan'),1]=255;MN[co]=q;MN=MN[ix[0],ix[1]];MN[distance_transform_edt(~co)>5]=0;Image.fromarray(cv2.resize(MN,(512,512),interpolation=cv2.INTER_AREA).clip(0,255).astype(np.uint8)).save(MASK,optimize=True)
# ---- băng cổ tay phải: ống vải quấn quanh cẳng tay
E,H_=JP['RightForeArm'],JP['RightHand'];tr=(H_-E)/np.linalg.norm(H_-E);L_=np.linalg.norm(H_-E);u1=np.cross(tr,[0,0,1.]);u1/=np.linalg.norm(u1);u2=np.cross(tr,u1);Fa=F[la('tay')&(P[F][:,:,0].mean(1)<0)];ms=trimesh.Trimesh(P,Fa,process=False);na=24;an=np.arange(na)*2*np.pi/na;dr=np.cos(an)[:,None]*u1+np.sin(an)[:,None]*u2;ts=np.linspace(.70,.90,7);Rr=[]
for t in ts:
    o=E+tr*L_*t;s=(P[Fa]-o)@tr;q=P[np.unique(Fa)];q=q[abs((q-o)@tr)<.010];tam=o+((q-o)-((q-o)@tr)[:,None]*tr).mean(0);loc,ir,_=ms.ray.intersects_location(np.tile(tam,(na,1)),dr,multiple_hits=False);r=np.full(na,np.nan);r[ir]=np.linalg.norm(loc-tam,axis=1);r=np.where(np.isnan(r),np.nanmedian(r),r);r=(np.roll(r,1)+2*r+np.roll(r,-1))/4;Rr.append((tam,r))
rong=[.0006,.0040,.0046,.0046,.0046,.0040,.0006];tt=[0,0,1/5,.5,4/5,1,1];BV=[];BN=[]
for i,(e_,t) in enumerate(zip(rong,tt)):
    f=t*6;a=int(min(f,5));f-=a;tam=Rr[a][0]*(1-f)+Rr[a+1][0]*f;r=Rr[a][1]*(1-f)+Rr[a+1][1]*f;BV.append(tam+dr*(r+e_)[:,None]);BN.append(dr+tr*[-1,-.5,0,0,0,.5,1][i])
BV=np.concatenate(BV+[]);BN=np.concatenate(BN);BN/=np.linalg.norm(BN,axis=1,keepdims=True);nv=7;BV=BV.reshape(nv,na,3);BN=BN.reshape(nv,na,3);BV=np.concatenate([BV,BV[:,:1]],1).reshape(-1,3);BN=np.concatenate([BN,BN[:,:1]],1).reshape(-1,3);na+=1
BF=np.array([f for a in range(nv-1) for b in range(na-1) for f in([a*na+b,(a+1)*na+b,a*na+b+1],[a*na+b+1,(a+1)*na+b,(a+1)*na+b+1])]);BF=BF if (pmat(BV,BF)*BN[BF[:,0]]).sum(1).mean()>0 else BF[:,::-1]
tr_=~co;q=np.zeros(len(pos),bool);q[M('dau')&(y>.89)]=1;tr_[co]=q;tr_=cv2.morphologyEx(tr_.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((3,3),np.uint8));tr_[:4]=tr_[-4:]=0;tr_[:,:4]=tr_[:,-4:]=0;tr_=np.pad(tr_,200);mon=lambda q:cv2.erode(tr_,np.ones((q[0]+16,q[1]+16),np.uint8))[200:-200,200:-200]      # chỗ trống (kể cả ô của đầu cũ, sẽ bị cắt bỏ) để vẽ vải băng
best=max(((hh,ww) for hh in(60,48,36) for ww in(300,240,180)),key=lambda q:(mon(q).any(),q[0]*q[1]));hh,ww=best;er=mon(best);yy,xx=np.unravel_index(er.argmax(),er.shape);assert er[yy,xx],'hết chỗ trống';x0,y0=xx-ww//2,yy-hh//2;print('ô vải băng tay',x0,y0,ww,hh)
gy,gx=np.mgrid[-6:hh+6,-6:ww+6];vv=(gy+.5)/hh;to=TRANG*(1-.075*(np.sin(gx*2*np.pi/6)>.55)[...,None]*(abs(vv-.5)<.40)[...,None]);to=np.where((abs(abs(vv-.5)-.43)<.02)[...,None],TRANG*.80,to);O[y0-6:y0+hh+6,x0-6:x0+ww+6]=BU(to.clip(0,255))
vy=np.array([0,.03,.2,.5,.8,.97,1]);BU_=np.stack([np.tile(x0+np.linspace(0,1,na)*ww,nv)/K,np.repeat(y0+vy*hh,na)/K],1);ua=np.unique(Fa);d,i=cKDTree(P[ua]).query(BV,k=4);w=1/(d+1e-4);w/=w.sum(1,keepdims=True);BW=(WD[ua[i]]*w[:,:,None]).sum(1)
F=np.concatenate([F,BF+len(P)]);P=np.concatenate([P,BV]);NR=np.concatenate([NR,BN]);UV=np.concatenate([UV,BU_]);WD=np.concatenate([WD,BW])
# ---- goc.glb: một mảng lưới, một ảnh dán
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
u=np.unique(F);m=-np.ones(len(P),int);m[u]=np.arange(len(u));F=m[F];P,NR,UV,WD=P[u],NR[u],UV[u],WD[u];o=np.argsort(-WD,1)[:,:4];w=np.take_along_axis(WD,o,1);w/=w.sum(1,keepdims=True);w8=np.round(w*255).astype(int);w8[:,0]+=255-w8.sum(1);o=np.where(w8>0,o,0)
at={'POSITION':ACC(P.astype(np.float32),5126,'VEC3',mm=True),'NORMAL':ACC((NR/np.linalg.norm(NR,axis=1,keepdims=True).clip(1e-9)).astype(np.float32),5126,'VEC3'),'TEXCOORD_0':ACC(UV.astype(np.float32),5126,'VEC2'),'JOINTS_0':ACC(o.astype(np.uint8),5121,'VEC4'),'WEIGHTS_0':ACC(w8.astype(np.uint8),5121,'VEC4',norm=True)};pr={'attributes':at,'indices':ACC(F.astype(np.uint16).reshape(-1),5123,'SCALAR',34963),'material':0}
fo=io.BytesIO();Image.fromarray(O.clip(0,255).astype(np.uint8)).save(fo,'WEBP',quality=95,method=6);im=put(fo.getvalue());sk=dict(j['skins'][0]);sk['inverseBindMatrices']=ACC(ib.astype(np.float32),5126,'MAT4',None)
out={k:v for k,v in j.items() if k not in('buffers','bufferViews','accessors','meshes','images','skins','textures','materials','extensionsUsed','extensionsRequired')};out.update(extensionsUsed=['EXT_texture_webp'],extensionsRequired=['EXT_texture_webp'],textures=[{'sampler':0,'extensions':{'EXT_texture_webp':{'source':0}}}],images=[{'mimeType':'image/webp','bufferView':im}],materials=[{'name':'than','doubleSided':True,'pbrMetallicRoughness':{'baseColorTexture':{'index':0},'metallicFactor':0,'roughnessFactor':.8}}],meshes=[{'name':'mrpick','primitives':[pr]}],skins=[sk],accessors=ac,bufferViews=bv)
blob+=b'\0'*(-len(blob)%4);out['buffers']=[{'byteLength':len(blob)}];js=json.dumps(out,separators=(',',':'),ensure_ascii=False).encode();js+=b' '*(-len(js)%4);open(D+'goc.glb','wb').write(struct.pack('<III',0x46546C67,2,28+len(js)+len(blob))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(blob),0x004E4942)+blob);print('goc.glb',28+len(js)+len(blob),'byte, tam giác',len(F),'đỉnh',len(P))
