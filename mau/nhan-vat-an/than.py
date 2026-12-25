"""Thân của năm nhân vật ẩn: từ thân Tripo đã gắn xương ra goc.glb đúng khuôn mau/dau-chung/ghep.py cần, kèm mặt nạ trang phục.
Chạy: python3 than.py <mã> <thư mục nguồn> <mặt nạ ra .png>
Ảnh dán của Tripo giữ làm nền (đúng họa tiết cả chỗ khuất), màu đưa về bảng màu tranh mẫu, nét chiếu thêm từ ba tranh trong than/."""
import sys,os
HD=os.path.dirname(os.path.abspath(__file__))+'/';sys.path.insert(0,HD);sys.path.insert(0,HD+'../dau-chung')
from chung import *
from chung import _ras
from khoptranh import khop
from cauhinh import BU
from bang import THAN
from scipy.ndimage import distance_transform_edt
MA,D,MASK=sys.argv[1],sys.argv[2].rstrip('/')+'/',sys.argv[3];T_=THAN[MA];K=2048
GO=MA.split('-')[0];RA=sys.argv[4] if len(sys.argv)>4 else D+'goc.glb'      # camille-ck: cùng lưới Camille, khác bảng màu
j,B=load(D+GO+'-than-v1.glb');p=j['meshes'][0]['primitives'][0];A=p['attributes'];P=acc(j,B,A['POSITION']);NR=acc(j,B,A['NORMAL']);UV=acc(j,B,A['TEXCOORD_0']);J=acc(j,B,A['JOINTS_0']).astype(int);W=acc(j,B,A['WEIGHTS_0']);W/=W.sum(1,keepdims=True);F=acc(j,B,p['indices'])[:,0].astype(int).reshape(-1,3)
OT=anh(j,B,0).astype(float);OT=OT if OT.shape[0]==K else cv2.resize(OT,(K,K),interpolation=cv2.INTER_CUBIC).clip(0,255);nm=[j['nodes'][k]['name'].split(':')[-1] for k in j['skins'][0]['joints']];nj=len(nm);ib=acc(j,B,j['skins'][0]['inverseBindMatrices']);WD=np.zeros((len(P),nj));np.add.at(WD,(np.repeat(np.arange(len(P)),4),J.reshape(-1)),W.reshape(-1))
JP={n:np.linalg.inv(ib[i].reshape(4,4).T)[:3,3] for i,n in enumerate(nm)};print({k:JP[k].round(3).tolist() for k in('Hips','Neck','Head','LeftHand','LeftLeg','LeftFoot')})
fid=-np.ones((K,K),np.int64);l1=np.zeros((K,K));l2=np.zeros((K,K));uv=(UV%1)*K;_ras(uv[:,0].copy(),uv[:,1].copy(),np.zeros(len(uv)),F.astype(np.int64),K,K,np.full((K,K),-1e9),fid,l1,l2);co=fid>=0
N3=ptmin(P,F,1);pos=noi(P,F,fid,l1,l2)[co];nor=noi(N3,F,fid,l1,l2)[co];nor/=np.linalg.norm(nor,axis=1,keepdims=True).clip(1e-9);goc=OT[co];x,y,z=pos.T
if 'gau' in T_:      # gấu váy gập vào trong làm pháp tuyến chúc xuống, bóng đổ thành răng cưa: đưa về hướng ra ngoài
    y0,y1,r0=T_['gau'];r=np.hypot(P[:,0],P[:,2]);m=(P[:,1]>y0)&(P[:,1]<y1+.03)&((r>r0)|(P[:,2]>T_.get('gau_truoc',9))&(abs(P[:,0])<.09))&(abs(P[:,0])<.15);k=(1-ss((P[m,1]-y1)/.03))[:,None];n_=np.stack([P[m,0],np.full(m.sum(),.012),P[m,2]],1);n_/=np.linalg.norm(n_,axis=1,keepdims=True);NR[m]=NR[m]*(1-k)+n_*k;NR[m]/=np.linalg.norm(NR[m],axis=1,keepdims=True)
# nhóm xương trội của từng điểm: tay (từ khuỷu ra), đầu, thân, chân
nhom=np.zeros(nj,int)
for i,n in enumerate(nm):nhom[i]=1 if any(t in n for t in('Arm','Hand','Shoulder')) else 2 if n.startswith('Head') or n=='Neck' else 3 if any(t in n for t in('Leg','Foot','Toe')) else 0
NHV=np.stack([WD[:,nhom==i].sum(1) for i in range(4)],1);NH=noi(NHV,F,fid,l1,l2)[co].argmax(1)
def lay(I,px):
    n=len(px);h=(n+4095)//4096;q=np.zeros((h*4096,2),np.float32);q[:n]=px-.5;q=q.reshape(h,4096,2);o=cv2.remap(I.astype(np.float32),q[...,0].copy(),q[...,1].copy(),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE);return o.reshape((-1,)+I.shape[2:])[:n]
# ---- bảng màu: màu Tripo -> màu muốn thấy trong game; vai: da, ao, quan, tat, giay, phu
TU=np.array([t[0] for t in T_['bang']],float);DEN=np.array([t[1] for t in T_['bang']],float);DEN_T=np.array([t[2] if len(t)>2 else t[1] for t in T_['bang']],float)
def doi(C,tu,den):d=((C[:,None]-tu[None])**2).sum(2);w=1/(d+60)**1.5;w/=w.sum(1,keepdims=True);return C+(w[:,:,None]*(den-tu)[None]).sum(1)
mau=np.concatenate([doi(goc[i:i+200000],TU,DEN) for i in range(0,len(goc),200000)])
KP=khop(MA,D+GO+'-than-v1.glb',D+'than');MP=np.array(T_['tranh'],float)      # màu tương ứng trong tranh
da_=np.array(T_['da'],float);laDA=lambda C:np.linalg.norm(C/np.linalg.norm(C,axis=1,keepdims=True).clip(1)-da_/np.linalg.norm(da_),axis=1)<T_.get('ng_da',.10)
sang=goc.sum(1);da=laDA(goc)&(sang>da_.sum()*.62)
if 'i_da' in T_:da=np.concatenate([((goc[i:i+200000][:,None]-TU[None])**2).sum(2).argmin(1) for i in range(0,len(goc),200000)]);da=np.isin(da,T_['i_da'])      # theo màu gần nhất trong bảng
if 'sua_da' in T_:da=T_['sua_da'](x,y,z,NH,np.concatenate([((goc[i:i+200000][:,None]-TU[None])**2).sum(2).argmin(1) for i in range(0,len(goc),200000)]),da)
if 'da_vung' in T_:da=T_['da_vung'](x,y,z,NH,da)
if 'i_da' in T_:      # vải không pha màu da
    kd=~np.isin(np.arange(len(TU)),T_['i_da']);iv_=np.flatnonzero(~da);mau[iv_]=np.concatenate([doi(goc[i],TU[kd],DEN[kd]) for i in np.array_split(iv_,8)]);MP,DEN=MP[kd],DEN[kd]
for g in('truoc','sau','trai','phai'):
    i_,_,k_,sg=GOC[g];ben=g in('trai','phai');zb=ras(P,F,g)[0];zz=np.where(zb>-1e8,zb,-1).astype(np.float32);e=np.zeros(zz.shape,bool)
    for ax in(0,1):
        d1=abs(np.diff(zz,axis=ax))>.014;s=[slice(None)]*2;s[ax]=slice(0,-1);e[tuple(s)]|=d1;s[ax]=slice(1,None);e[tuple(s)]|=d1
    dm=distance_transform_edt(~e).astype(np.float32);px=diem(pos,g);vis=(lay(zz,px)-pos[:,k_]*sg)<.006;n_=nor[:,k_]*sg;w=ss((n_-(.62 if ben else .28))/.28)*vis*ss((lay(dm,px)-3)/5)
    C=lay(KP[g].astype(np.float32),px).clip(0,255);t=np.concatenate([doi(C[i:i+200000],MP,DEN) for i in range(0,len(C),200000)]);w*=~da;w*=T_['chieu'](x,y,z,NH,ben)
    # tranh lệch hẳn màu với Tripo ở chỗ đó (viền áo xê dịch vài điểm): chỉ tin khi tranh không phải nền trắng ngoài hình
    w*=1-ss((np.linalg.norm(t-mau,axis=1)-T_.get('lech',95))/40);mau=mau*(1-w[:,None])+t.clip(0,255)*w[:,None]
if 'sau_son' in T_:mau=T_['sau_son'](x,y,z,nor,NH,mau,da,goc)
if 'phang_da' in T_:mau[da]=da_*(1-T_['phang_da'])+mau[da]*T_['phang_da']
mau[~da]=BU(mau[~da].clip(0,255));mau[da]=da_*np.clip(.55+.45*sang[da]/np.percentile(sang[da],70),.82,1.02)[:,None]
O=np.zeros((K,K,3));O[co]=mau;ix=distance_transform_edt(~co,return_distances=False,return_indices=True);O=O[ix[0],ix[1]]
MN=np.zeros((K,K,3),np.float32);q=np.zeros((len(pos),3));vv=T_['mat_na'](x,y,z,NH,da,mau)
for i_,v_ in enumerate(vv):q[v_,i_]=255      # đỏ: áo, lục: quần váy, lam: phụ kiện chỉ để bộ ghép giữ lại
MN[co]=q;MN=MN[ix[0],ix[1]];MN[distance_transform_edt(~co)>5]=0;Image.fromarray(cv2.resize(MN,(512,512),interpolation=cv2.INTER_AREA).clip(0,255).astype(np.uint8)).save(MASK)
if 'eo' in T_:      # thắt eo: (y giữa, rộng lên, rộng xuống, hệ số ngang, hệ số dày, tâm z); chỉ phần thân, không động tay
    yc,su,sd,kx,kz,zc=T_['eo'];t_=WD[:,[i for i,n in enumerate(nm) if n.split(':')[-1] in('Hips','Spine','Spine1','Spine2')]].sum(1).clip(0,1);u_=np.where(P[:,1]>yc,(P[:,1]-yc)/su,(P[:,1]-yc)/sd);g_=np.where(np.abs(u_)<1,(1-u_**2)**2,0)*t_;dg=np.where(np.abs(u_)<1,-4*u_*(1-u_**2),0)*t_/np.where(P[:,1]>yc,su,sd)
    sx=1-(1-kx)*g_;sz=1-(1-kz)*g_;X_=P[:,0].copy();Z_=P[:,2]-zc;NR=np.stack([NR[:,0]/sx,NR[:,1]+(1-kx)*dg*X_*NR[:,0]/sx+(1-kz)*dg*Z_*NR[:,2]/sz,NR[:,2]/sz],1);NR/=np.linalg.norm(NR,axis=1,keepdims=True).clip(1e-9);P=np.stack([X_*sx,P[:,1],zc+Z_*sz],1)
if 'quan_trong' in T_:      # quần trong dưới váy: vỏ khép kín quanh hông, lấy màu từ một điểm ảnh của váy
    qt=T_['quan_trong'];na=20;an=np.arange(na)*2*np.pi/na;RV=[];RW=[];hp=nm.index('Hips');ul=[nm.index('LeftUpLeg'),nm.index('RightUpLeg')]
    import trimesh;ms=trimesh.Trimesh(P,F,process=False)
    for y_,rx,rz,zc,k in qt['vong']:
        v=np.stack([rx*np.sin(an),np.full(na,y_),zc+rz*np.cos(an)],1);o=np.array([0,y_,zc]);r=np.linalg.norm(v-o,axis=1);u=(v-o)/r[:,None];loc,ir,it=ms.ray.intersects_location(np.tile(o,(na,1)),u,multiple_hits=True);tay_=WD[:,[i for i,n in enumerate(nm) if 'Arm' in n or 'Hand' in n]].sum(1);ok=tay_[F[it]].max(1)<.3;loc,ir,it=loc[ok],ir[ok],it[ok];xa=np.zeros(na);np.maximum.at(xa,ir,np.linalg.norm(loc-o,axis=1));xa=np.where(xa>0,xa,np.inf);v=o+u*np.minimum(r,xa*.88-.003)[:,None];w=np.zeros((na,nj));s=ss(v[:,0]/.05+.5);w[:,hp]=1-k;w[:,ul[0]]=k*s;w[:,ul[1]]=k*(1-s)
        if len(ir):      # đi theo đúng xương của mặt váy ở ngoài, để khuỵu gối không xuyên ra
            dd=np.linalg.norm(loc-o,axis=1)
            for e in range(na):
                h=np.where(ir==e)[0]
                if len(h):h=h[dd[h].argmax()];tg=F[it[h]];bc=trimesh.triangles.points_to_barycentric(P[tg][None],loc[h][None])[0].clip(0,1);w[e]=(WD[tg]*bc[:,None]).sum(0)/(WD[tg]*bc[:,None]).sum()
        RV.append(v);RW.append(w)
    n0=len(P);nr=len(RV);V=np.concatenate(RV+[[[0,qt['vong'][0][0]+.004,qt['vong'][0][3]]]]);w=np.concatenate(RW+[np.eye(nj)[[hp]]]);f=np.array([g for a in range(nr-1) for b in range(na) for g in([a*na+b,a*na+(b+1)%na,(a+1)*na+b],[a*na+(b+1)%na,(a+1)*na+(b+1)%na,(a+1)*na+b])]+[[nr*na,(b+1)%na,b] for b in range(na)]);tm=np.array([0,.55,qt['vong'][0][3]]);d=((V[f].mean(1)-tm)*pmat(V,f)).sum(1);f[d<0]=f[d<0][:,::-1]
    k_=distance_transform_edt(np.pad(~co,1)[1:-1,1:-1]);k_[:20]=k_[-20:]=0;k_[:,:20]=k_[:,-20:]=0;yy,xx=np.unravel_index(k_.argmax(),k_.shape);assert k_[yy,xx]>17,k_.max();O[yy-11:yy+11,xx-11:xx+11]=BU(np.array(qt['mau'],float))      # ô màu riêng nằm ở chỗ trống của ảnh, không đè lên váy
    m_=np.array(Image.open(MASK));a_,b_=yy//4,xx//4;m_[a_-2:a_+3,b_-2:b_+3]=(0,255,0);Image.fromarray(m_).save(MASK)
    P=np.concatenate([P,V]);NR=np.concatenate([NR,ptmin(V,f,2)]);UV=np.concatenate([UV,np.tile([(xx+.0)/K,(yy+.0)/K],(len(V),1))]);WD=np.concatenate([WD,w]);F=np.concatenate([F,f+n0]);print('quần trong',len(f),'tam giác')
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
o=np.argsort(-WD,1)[:,:4];w=np.take_along_axis(WD,o,1);w/=w.sum(1,keepdims=True);w8=np.round(w*255).astype(int);w8[:,0]+=255-w8.sum(1);o=np.where(w8>0,o,0)
at={'POSITION':ACC(P.astype(np.float32),5126,'VEC3',mm=True),'NORMAL':ACC((NR/np.linalg.norm(NR,axis=1,keepdims=True).clip(1e-9)).astype(np.float32),5126,'VEC3'),'TEXCOORD_0':ACC(UV.astype(np.float32),5126,'VEC2'),'JOINTS_0':ACC(o.astype(np.uint8),5121,'VEC4'),'WEIGHTS_0':ACC(w8.astype(np.uint8),5121,'VEC4',norm=True)};pr={'attributes':at,'indices':ACC(F.astype(np.uint16).reshape(-1),5123,'SCALAR',34963),'material':0}
fo=io.BytesIO();Image.fromarray(O.clip(0,255).astype(np.uint8)).save(fo,'WEBP',quality=95,method=6);im=put(fo.getvalue());sk=dict(j['skins'][0]);sk['inverseBindMatrices']=ACC(ib.astype(np.float32),5126,'MAT4',None)
out={k:v for k,v in j.items() if k not in('buffers','bufferViews','accessors','meshes','images','skins','textures','materials','extensionsUsed','extensionsRequired')};out.setdefault('samplers',[{}]);out.update(extensionsUsed=['EXT_texture_webp'],extensionsRequired=['EXT_texture_webp'],textures=[{'sampler':0,'extensions':{'EXT_texture_webp':{'source':0}}}],images=[{'mimeType':'image/webp','bufferView':im}],materials=[{'name':'than','doubleSided':True,'pbrMetallicRoughness':{'baseColorTexture':{'index':0},'metallicFactor':0,'roughnessFactor':.8}}],meshes=[{'name':MA,'primitives':[pr]}],skins=[sk],accessors=ac,bufferViews=bv)
blob+=b'\0'*(-len(blob)%4);out['buffers']=[{'byteLength':len(blob)}];js=json.dumps(out,separators=(',',':'),ensure_ascii=False).encode();js+=b' '*(-len(js)%4);open(RA,'wb').write(struct.pack('<III',0x46546C67,2,28+len(js)+len(blob))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(blob),0x004E4942)+blob);print('goc.glb',28+len(js)+len(blob),'byte, tam giác',len(F),'đỉnh',len(P),'điểm da',int(da.sum()))
