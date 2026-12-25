# ================= SƠN ĐẦU: chiếu tranh vẽ lên khối, vẽ ở cỡ gấp đôi rồi thu lại =================
KP=khop(c_['ten'],D+'dau-v1.glb',D,trang=bool(c_.get('mu_trang')),moc=c_.get('moc'));KK,HM2=2*K,2*HM;NEN,SAM=np.array(c_['toc']['nen'],float),np.array(c_['toc']['sam'],float)
def uvr(uv,F,H,W):
    fid=-np.ones((H,W),np.int64);l1=np.zeros((H,W));l2=np.zeros((H,W));_ras(uv[:,0],uv[:,1],np.zeros(len(uv)),F.astype(np.int64),H,W,np.full((H,W),-1e9),fid,l1,l2);return fid,l1,l2
def lay(I,px):
    n=len(px);h=(n+4095)//4096;q=np.zeros((h*4096,2),np.float32);q[:n]=px-.5;q=q.reshape(h,4096,2);o=cv2.remap(I.astype(np.float32),q[...,0].copy(),q[...,1].copy(),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE);return o.reshape((-1,)+I.shape[2:])[:n]
nau=NEN[0]-NEN[2]>25                                   # tóc nâu (Moon) hay tóc đen
def la_toc(I,mu=False):
    I=I.astype(int);s=I.sum(2);r,g,b=I[...,0],I[...,1],I[...,2]
    if c_.get('toc_vang'):return (r-b>22)&(g-b>.47*(r-b))&(r>70)      # tóc vàng: phân biệt với da theo tỷ lệ màu
    if nau:return (r<200)&(r-b>12)&(r-b<115)&(s<c_.get('tocmax',440))
    return (s<(260 if mu else c_.get('tocmax',430)))&(r-b<(40 if mu else 15))&(b-r<c_.get('xanh',99))
def chuanbi(mu=False):
    o={}
    for g in GOC:
        ok=la_toc(KP[g],mu);ok=cv2.morphologyEx(ok.astype(np.uint8),cv2.MORPH_OPEN,np.ones((5,5),np.uint8));ok=cv2.erode(ok,np.ones((9,9),np.uint8))>0
        if g=='truoc':
            for h in hop:
                yy,xx=np.mgrid[0:N,0:N];ok&=elip(xx/Q+X0,Y1-yy/Q,h)>(1.45 if h in c_['mat'] else 1.15)
        d,ix=distance_transform_edt(~ok,return_indices=True);o[g]=(KP[g][ix[0],ix[1]].astype(np.float32),d.astype(np.float32))
    return o
ALL=np.concatenate([G[~bo]]);ZB={g:ras(H0,ALL,g)[0] for g in GOC}
def son_toc(pos,nor,bo_tranh,nen0=None,w0=2e-4):
    """màu tóc từ bốn hướng nhìn: hướng nào nhìn thẳng và thấy được thì lấy nhiều"""
    T=np.zeros((len(pos),3));WW=np.full(len(pos),w0);T+=(SAM*.7+NEN*.3 if nen0 is None else nen0)*w0
    for g in GOC:
        I,dd=bo_tranh[g];i,s,k,t=GOC[g];px=diem(pos,g);zz=lay(np.where(ZB[g]>-1e8,ZB[g],9).astype(np.float32),px);vis=1-ss((zz-pos[:,k]*t-.012)/.035);vis=np.where(zz>5,.3,vis);w=np.clip(nor[:,k]*t,0,1)**5*np.maximum(vis,1e-3)*(1-.98*(ss((lay(dd,px)-2)/8) if c_.get('nen_tripo') else ss((lay(dd,px)-8)/22)))
        T+=lay(I,px)*w[:,None];WW+=w
    return T/WW[:,None]
Tn=np.zeros((KK+HM2,KK,3),np.float32);uv2=VA[:,6:8]*[KK,2*KH];NG2=ptmin(VA[:,:3],FA,2);FU=FA[(lop_[FA]>=1).all(1)&(lop_[FA[:,0]]>=1)];fid,l1,l2=uvr(uv2,FU,KK,KK);co=fid>=0
pos=noi(H0A,FU,fid,l1,l2)[co];nor=noi(NG2,FU,fid,l1,l2)[co];nor/=np.linalg.norm(nor,axis=1,keepdims=True).clip(1e-9);nh_=lop_[FU[fid[co],0]]
T2k=T2 if T2.shape[0]==KK else cv2.resize(T2,(KK,KK),interpolation=cv2.INTER_AREA);goc=T2k[co].astype(float);L=lop(goc)
dv=KP['truoc_A'].reshape(-1,3).astype(int);dv=dv[(dv[:,0]>220*KD)&(dv[:,0]-dv[:,2]>30)&(dv[:,0]-dv[:,2]<115)];FLd=np.median(dv,0).astype(np.float32)
tranh=chuanbi();mau=np.zeros((len(pos),3));toc=np.isin(L,iTOC)
la_da=np.isin(L,iDA)
if c_.get('toc_lien'):m=(nh_==1)&((pos[:,1]<c_['mat'][0][3])|bool(c_.get('da_lien')));toc&=~m;la_da|=m
la=np.where(nh_==2,la_da|toc,toc);mau[la]=son_toc(pos[la],nor[la],tranh,*((goc[la],.05) if c_.get('toc_lien') and c_.get('nen_tripo') else ()))      # tóc
if c_.get('da_lien'):la_da|=nh_==1
g=la_da&(nh_==1);ref=np.median(goc[g&(goc[:,0]>215*KD)],0);l=np.clip(goc[g].sum(1)/ref.sum(),.6,1);l=np.where(l>.955,1,l/.955);ax=abs(pos[g,0]-cx0);tai=(ax>c_.get('tai_x',.225))&(pos[g,1]>c_['mieng'][3]-.02)&(pos[g,1]<c_['mat'][0][3]+.08)&(pos[g,2]<.11);mau[g]=FL
ig=np.flatnonzero(g)[tai]
for sx,gn in(() if c_.get('da_lien') else((1,'trai'),(-1,'phai'))):      # nét vành tai lấy từ tranh nghiêng, dời cho trùng tai của khối
    q=ig[(pos[ig,0]-cx0)*sx>0]
    if len(q)<50:continue
    pq=diem(pos[q],gn);x0,y0=np.percentile(pq,2,axis=0).astype(int);x1,y1=np.percentile(pq,98,axis=0).astype(int);e=lambda I:cv2.GaussianBlur(I.astype(np.float32),(0,0),2.5).mean(2);r=90;R0=e(KP[gn+'_R'])[y0-6:y1+6,x0-6:x1+6];sm=cv2.matchTemplate(e(KP[gn+'_A'])[y0-6-r:y1+6+r,x0-6-r:x1+6+r],R0,cv2.TM_CCOEFF_NORMED);_,mx_,_,(i_,k_)=cv2.minMaxLoc(sm);dx,dy=i_-r,k_-r;print('  tai',gn,'dời',dx,dy,round(mx_,2))
    if mx_<.55:continue
    c=lay(KP[gn+'_A'],pq+[dx,dy]);zz=lay(np.where(ZB[gn]>-1e8,ZB[gn],9).astype(np.float32),pq);w=ss((nor[q,0]*sx+.35)/.3)*(1-ss((zz-pos[q,0]*sx-.016)/.03));df=abs(c-FLd).max(1);w*=ss((df-8)/20)*(c[:,0]>70)*(c[:,0]-c[:,2]>18);mau[q]=mau[q]*(1-w[:,None])+(c*FL/FLd)*w[:,None]
if c_.get('da_lien'):      # râu, chân tóc cạo: lấy từ ảnh dán Tripo, phần sát màu da để phẳng
    NL=c_.get('ng_lien',(12,44));g=nh_==1;t=goc[g];a=ss((np.abs(t-ref).max(1)-NL[0])/(NL[1]-NL[0]))[:,None]*(t.sum(1)<ref.sum())[:,None]
    if 'xoa' in c_:xo=c_['xoa'];a=a*(1-ss((abs(pos[g,0]-cx0)-xo[0])/.012)*ss((pos[g,1]-xo[1])/.02)*(1-ss((pos[g,1]-xo[2])/.02)))[:,None]      # vệt tóc vuông cạnh Tripo tô ở thái dương
    mau[g]=mau[g]*(1-a)+(t*FL/ref).clip(0,255)*a
if 'rau' in c_:g=(L==c_['rau'])&(nh_==1)&(pos[:,1]<c_['mieng'][2]);t=son_toc(pos[g],nor[g],tranh);k=ss((420-t.sum(1))/110)[:,None];mau[g]=t*(1-k)+np.array([190,188,190.])*k;print('  râu dưới cằm',g.sum(),'điểm')      # râu ở phần cằm không nằm trong mặt chiếu thẳng
tranh_mu=chuanbi(True) if c_.get('mu') else None
if c_.get('mu_net'):      # mũ trắng: lấy nét gấp và bóng nhạt từ tranh
    tranh_mu={}
    for gn in GOC:
        I=KP[gn].astype(int);nen_=(I.min(2)>=251).astype(np.uint8);_,lb=cv2.connectedComponents(nen_);nen_=lb==lb[2,2];tr_=(I.min(2)>178)&(I.max(2)-I.min(2)<34)&~nen_;tr_[int((Y1-c_['mu_net'])*Q):]=0;nl_,lb,st,_c=cv2.connectedComponentsWithStats(tr_.astype(np.uint8),connectivity=4)
        for i in range(1,nl_):
            if st[i,4]<2500:tr_[lb==i]=0
        ok=cv2.morphologyEx(tr_.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((13,13),np.uint8));ok=cv2.erode(ok,np.ones((11,11),np.uint8))>0;d,ix=distance_transform_edt(~ok,return_indices=True);J_=KP[gn][ix[0],ix[1]];J_=(cv2.morphologyEx(J_,cv2.MORPH_CLOSE,np.ones((17,17),np.uint8)) if gn=='sau' else J_).astype(np.float32);J_=250-(250-J_)*.2 if gn=='sau' else J_;l_=J_.mean(2,keepdims=True);J_=np.clip(l_+(J_-l_)*.6+4,0,252);tranh_mu[gn]=(J_,d.astype(np.float32))
for i,m in enumerate(loai):
    if isinstance(m,str):continue
    g=L==i;m=np.array(m,float)
    if c_.get('mu_net'):t=son_toc(pos[g],nor[g],tranh_mu,m*.95);k=ss((-nor[g,1]-.45)/.3)[:,None];mau[g]=np.maximum(t,96)*(1-k)+np.array([212,212,222.])*k
    elif c_.get('mu'):mau[g]=son_toc(pos[g],nor[g],tranh_mu)
    else:mau[g]=m*(1-.13*ss((-nor[g,1]-.25)/.35))[:,None]      # mũ, dây buộc: màu phẳng, mặt dưới tối nhẹ
Tn[:KK][co]=mau
# ---- mặt chiếu thẳng
FM=FA[(lop_[FA]==0).all(1)];pm=np.stack([(H0A[:,0]-MX0)*q0*2,(MY1-H0A[:,1])*q0*2],1);fm=-np.ones((HM2,KK),np.int64);a1=np.zeros((HM2,KK));a2=np.zeros((HM2,KK));_ras(pm[:,0],pm[:,1],H0A[:,2].copy(),FM.astype(np.int64),HM2,KK,np.full((HM2,KK),-1e9),fm,a1,a2);cm=fm>=0
UO=np.zeros((nh,2));q_,_=gom(VS,FS[mat_]);UO[:len(q_)]=np.stack([q_[:,6],q_[:,7]*KH/K],1);um=noi(UO,FM,fm,a1,a2);LM=np.zeros((HM2,KK),bool);LM[cm]=np.isin(lop(samp(T2,um[cm])),iTOC)
gx=(np.arange(KK)+.5)/(2*q0)+MX0;gy=MY1-(np.arange(HM2)+.5)/(2*q0);GX,GY=np.meshgrid(gx,gy)
for h in hop+[c_['mui']]:LM&=elip(GX,GY,h)>1.18
LM&=~((abs(GX-cx0)<.19)&(GY<c_['mat'][0][3]+.095));nl_,lb,st,ce=cv2.connectedComponentsWithStats(LM.astype(np.uint8),connectivity=8);
for i in range(1,nl_):
    if st[i,4]<3000:LM[lb==i]=0
if c_.get('nen_tripo'):LM[:]=0      # tóc là khối riêng: mặt chiếu thẳng không có tóc
IM=np.empty((HM2,KK,3),np.float32);IM[:]=FL
if c_.get('da_lien'):      # râu, chân tóc trên mặt chiếu thẳng: cùng nguồn (ảnh dán Tripo) với phần bên hông nên không lệch nét ở chỗ nối
    LM[:]=0;t=np.empty((HM2,KK,3));t[:]=ref;t[cm]=samp(T2,um[cm]);t=cv2.GaussianBlur(t.astype(np.float32),(0,0),.8);a=ss((np.abs(t-ref).max(2)-NL[0])/(NL[1]-NL[0]))*(t.sum(2)<ref.sum())*cm;k=np.zeros((HM2,KK),np.uint8);k[cm]=lotV[FM[fm[cm]]].any(1);a=a*(cv2.dilate(k,np.ones((5,5),np.uint8))==0)      # tấm lót không có ảnh dán
    if 'xoa' in c_:a=a*(1-ss((abs(GX-cx0)-xo[0])/.012)*ss((GY-xo[1])/.02)*(1-ss((GY-xo[2])/.02)))
    ix=distance_transform_edt(~cm,return_distances=False,return_indices=True);t,a=t[ix[0],ix[1]],a[ix[0],ix[1]]
    for h in c_['mat']+c_['may']:a=a*ss((elip(GX,GY,h)-1.15)/.25)
    IM=(IM*(1-a[...,None])+(t*FL/ref).clip(0,255)*a[...,None]).astype(np.float32)
if LM.any():
    pm_=noi(H0A,FM,fm,a1,a2);nn=noi(NG2,FM,fm,a1,a2);k=LM&cm;t=son_toc(pm_[k],nn[k],tranh);AL=np.zeros((HM2,KK,3),np.float32);AL[k]=t;ix=distance_transform_edt(~k,return_distances=False,return_indices=True);AL=AL[ix[0],ix[1]];kk=cv2.GaussianBlur(k.astype(np.float32),(0,0),1.2)[...,None];IM=IM*(1-kk)+AL*kk
A_,R_=KP['truoc_A'].astype(np.float32),KP['truoc_R'].astype(np.float32);PXx=(GX-X0)*Q-.5;PXy=(Y1-GY)*Q-.5
def lech(h,rong=.030):
    """độ lệch (đơn vị đầu) giữa nét trong tranh và nét trên khối, tìm bằng tương quan chéo"""
    e=lambda I:cv2.GaussianBlur(I,(0,0),2).mean(2);x0,x1,y0,y1=[int(round(v)) for v in((h[0]-X0)*Q,(h[1]-X0)*Q,(Y1-h[3])*Q,(Y1-h[2])*Q)];r=int(rong*Q);t=e(A_)[y0:y1,x0:x1];v=e(R_)[y0-r:y1+r,x0-r:x1+r];s=cv2.matchTemplate(v.astype(np.float32),t.astype(np.float32),cv2.TM_CCOEFF_NORMED);_,mx,_,(i,k)=cv2.minMaxLoc(s);return (i-r)/Q,-(k-r)/Q,mx
def dan(h,dx=0,dy=0,al=1.,mem=.006,nguong=(7,24),mu=6,sang=1.):
    """đưa một vùng nét (hộp h trong tranh) lên mặt, dời (dx,dy)"""
    global IM
    X=GX-dx;Y=GY-dy;I=cv2.remap(A_,((X-X0)*Q-.5).astype(np.float32),((Y1-Y)*Q-.5).astype(np.float32),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE).clip(0,255);ex=((abs(X-(h[0]+h[1])/2)/((h[1]-h[0])/2))**mu+(abs(Y-(h[2]+h[3])/2)/((h[3]-h[2])/2))**mu)**(1/mu);w=1-ss((ex-1)*min(h[1]-h[0],h[3]-h[2])/2/mem+1)
    df=abs(I-FLd).max(2);a=ss((df-nguong[0])/(nguong[1]-nguong[0]))*w*al;br=I[...,2]/I[...,0].clip(1);sd_=(ss((I[...,0]-175*KD)/40)*(1-ss((br-.86)/.05)))[...,None];o=I*(1-sd_)+I*FL/FLd*sd_;a=np.where(I.sum(2)>FLd.sum()+12,a*sang,a);IM=IM*(1-a[...,None])+o.clip(0,255)*a[...,None]
for x,y in c_['ma']:a=(np.exp(-((GX-x)/.056)**2-((GY-y)/.032)**2)*.34)[...,None];IM=IM*(1-a)+FL*np.array([.99,.80,.78])*a
for h in c_.get('bong',[]):dan(h,mu=2.6)
for h in c_.get('nep',[]):dan(h,mu=2.6,al=.75,mem=.012)      # nếp má, dấu tuổi
for h in c_['mat']:q=lech(h);print('  mắt lệch',np.round(q,4));dan(h,q[0],q[1],mu=2.7)
if isinstance(c_['may'],str):
    pg=np.stack([(H0[:,0]-MX0)*q0*2,(MY1-H0[:,1])*q0*2],1);m=np.zeros((HM2,KK),np.uint8)
    for t in GMAY:cv2.fillPoly(m,[np.round(pg[t]*16).astype(np.int32)],255,cv2.LINE_8,4)
    m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((7,7),np.uint8));a=ss((cv2.GaussianBlur(m,(0,0),5).astype(np.float32)/255-.36)/.28)[...,None];IM=IM*(1-a)+np.array(c_['mau_may'],np.float32)*a
else:
    IM0=IM.copy()
    for h in c_['may']:q=lech(h,.02);print('  mày lệch',np.round(q,4));dan(h,q[0],q[1])
    if c_.get('may_guong'):      # mày bên kia bị mái che trong tranh: lấy đối xứng của mày này
        d=np.abs(IM-IM0).max(2)>1;d=cv2.dilate(d.astype(np.uint8),np.ones((5,5),np.uint8))[:,::-1]>0;IM[d]=IM[:,::-1][d]
q=lech(c_['mieng']);print('  miệng lệch',np.round(q,4));q=q if q[2]>.45 else (0,0,0);dan(c_['mieng'],q[0],q[1]);dan(c_['mui'],c_.get('dmui',(0,0))[0],c_.get('dmui',(0,0))[1],sang=.35)
Tn[KK:]=IM;co=np.concatenate([co,np.ones((HM2,KK),bool)])
ix=distance_transform_edt(~co[:KK],return_distances=False,return_indices=True);Tn[:KK]=Tn[:KK][ix[0],ix[1]]
fr=~co;fr[:28]=0;fr[:,:28]=fr[:,-28:]=0;fr=cv2.erode(fr.astype(np.uint8),np.ones((40,40),np.uint8));SW={}
for n_,m in dict(da=tuple(FL),mi=(36,28,30),**({'kinh':c_['kinh']['mau']} if 'kinh' in c_ else {}),**(c_['kinh_ram']['mau'] if 'kinh_ram' in c_ else {})).items():
    yy,xx=np.unravel_index(np.argmax(fr),fr.shape);assert fr[yy,xx],'hết chỗ trống';Tn[yy-19:yy+19,xx-19:xx+19]=m;fr[max(0,yy-44):yy+44,max(0,xx-44):xx+44]=0;SW[n_]=(xx/KK,yy/(2*KH))
Tn=BU(cv2.resize(Tn,(K,KH),interpolation=cv2.INTER_AREA));FL0=FL;FL=BU(FL);Image.fromarray(Tn.clip(0,255).astype(np.uint8)).save('/tmp/tn-%s.png'%K_)

if c_.get('thu_uv'):      # mảng ảnh dán nằm sát nhau: rút mép vào trong một điểm để không dính màu mảng bên cạnh
    m=(lop_[FA]>=1).all(1);f=FA[m];e,cn=np.unique(np.sort(edges(f),1),axis=0,return_counts=True);bv0=np.unique(e[cn==1]);up=VA[:,6:8]*[K,KH];tm=up[f].mean(1);tg=np.zeros((len(VA),2));dem=np.zeros(len(VA))
    for i in range(3):np.add.at(tg,f[:,i],tm);np.add.at(dem,f[:,i],1)
    d=tg[bv0]/dem[bv0][:,None]-up[bv0];l=np.linalg.norm(d,axis=1).clip(1e-6);up[bv0]+=d/l[:,None]*np.minimum(c_['thu_uv'],l*.4)[:,None];VA[bv0,6:8]=up[bv0]/[K,KH];print('rút mép ảnh dán',len(bv0),'đỉnh')
