# ================= PHÁP TUYẾN MẶT VÀ TÓC =================
hx,hy,hz_=H0A.T;hx=hx-cx0;ym=(c_['mat'][0][2]+c_['mat'][0][3])/2;yc=c_['cam'][1]
front=ss((hz_-.10)/.09)*skinV*ss((hy-yc+.03)/.03)*np.maximum(ss((VA[:,4]+.85)/.5),ss((hy-yc-.03)/.03))*(1-ss((abs(hx)-.235)/.045))
nf=np.stack([hx*.75,(hy-ym+.04)*.22+.045,np.full(nh,.33)],1);nf/=np.linalg.norm(nf,axis=1,keepdims=True);VA[:,3:6]=VA[:,3:6]*(1-front[:,None])+nf*front[:,None]
tam=np.array([cx0,ym+.17,.0])*S+OFF;dh=VA[:,:3]-tam;dh/=np.linalg.norm(dh,axis=1,keepdims=True);g=(lop_==2)&(dV<0)&~phu_&((NG2*dh).sum(1)>.1);VA[g,3:6]=VA[g,3:6]*.5+dh[g]*.5;VA[:,3:6]/=np.linalg.norm(VA[:,3:6],axis=1,keepdims=True).clip(1e-9)
# ================= XƯƠNG TÓC toc0..n, MÍ MẮT mi0 mi1 =================
nv_=10 if c_['dung'] else 0;nd=len(c_['duoi']);nt=nv_+nd;zt=-.02;Hy=(ym+.20)*S+OFF[1];ix_=np.arange(nh);bp=np.zeros((0,3));W2=np.concatenate([W2,np.zeros((nh,nt+2))],1);tocV=(lop_==2)&~phu_
if nv_:
    ta=(np.arange(10)+.5)*2*np.pi/10-np.pi;bp=np.stack([OFF[0]+cx0*S+.30*S*np.sin(ta),np.full(10,Hy),zt*S+OFF[2]+.30*S*np.cos(ta)],1);a_=np.arctan2(hx,hz_-zt);sw_=np.where(tocV&(dV<0),c_['dung']*ss((ym+.16-hy)/.40)**1.1*ss((np.hypot(hx,hz_-zt)-.19)/.09),0);g_=((a_+np.pi)/(2*np.pi)*10-.5);i0=np.floor(g_).astype(int);f_=ss(g_-i0);W2[:,iH]-=sw_*W2[:,iH];W2[ix_,nj+i0%10]+=sw_*(1-f_);W2[ix_,nj+(i0+1)%10]+=sw_*f_
for i,gd in enumerate(c_['goc_duoi']):
    gd=np.array(gd);bp=np.concatenate([bp,[gd*S+OFF]]);dt=np.linalg.norm(H0A-gd,axis=1);sd_=np.where(dV==i,ss((dt-.06)/.36)*.9,0);W2[:,iH]-=sd_*W2[:,iH];W2[:,nj+nv_+i]+=sd_
FX=VA[skinV&~lotV&(hz_>.05)&(abs(hy-ym)<.14)&(abs(hx)<.30)].copy();_,u1=np.unique(np.round(FX[:,:2],5),axis=0,return_index=True);FX=FX[u1];nz_=NearestNDInterpolator(FX[:,:2],FX[:,2]);nl=LinearNDInterpolator(FX[:,:2],FX[:,2]);mp_=[];MIM=[(x*S+OFF[0],y*S+OFF[1],rx*S,ry*S) for x,y,rx,ry in c_['mi']]
for si,(cx,cy,rx,ry) in enumerate(MIM):
    nu,nv=13,7;u=np.linspace(-1,1,nu);el=np.clip(1-.93*np.abs(u)**7,0,1)**(1/7);e2=np.sqrt(np.clip(1-.93*u**2,0,1));tp=cy+ry*el;bt=cy-ry*.92*e2;g2=np.concatenate([np.stack([cx+rx*1.06*u,tp*(1-v)+bt*v],1) for v in np.linspace(0,1,nv)])
    e_=.016*S;z=np.max([np.where(np.isnan(q:=nl(g2+[a,b])),nz_(g2+[a,b]),q) for a in(-e_,0,e_) for b in(-e_,0,e_)],0);zz=z.reshape(nv,nu);zz=cv2.GaussianBlur(np.maximum(zz,cv2.GaussianBlur(zz,(3,3),0)).astype(np.float32),(3,3),0);zz=np.maximum(zz,z.reshape(nv,nu));z=zz.reshape(-1)+.0012;P3=np.column_stack([g2,z]);lash=P3[-nu:].copy();l2_=lash.copy();l2_[:,1]+=.0018*np.sqrt(np.clip(1-.8*u**2,0,1));lash[:,2]+=.0004;l2_[:,2]+=.0004;n_=np.array([0,.12,.99])
    def them(P_,F_,c):
        global VA,FA,W2
        FA=np.concatenate([FA,np.asarray(F_)+len(VA)]);VA=np.concatenate([VA,np.concatenate([P_,np.broadcast_to(n_,P_.shape),np.broadcast_to(np.array(SW[c]),(len(P_),2)),np.zeros((len(P_),3))],1)]);w=np.zeros((len(P_),nj+nt+2));w[:,nj+nt+si]=1;W2=np.concatenate([W2,w])
    them(P3,[f for a in range(nv-1) for b in range(nu-1) for f in([a*nu+b,(a+1)*nu+b,a*nu+b+1],[a*nu+b+1,(a+1)*nu+b,(a+1)*nu+b+1])],'da');them(np.concatenate([l2_,lash]),[f for b in range(nu-1) for f in([b,nu+b,b+1],[b+1,nu+b,nu+b+1])],'mi');mp_.append([cx,cy+ry,float(z.mean())])
bp=np.concatenate([bp,np.array(mp_)])
# ================= KÍNH: gọng hai mắt, cầu mũi, hai càng ra tai =================
def ong(ds,rong,cao,kin):
    """ống chữ nhật chạy theo đường ds; rong: bề dày nhìn thẳng (từng điểm), cao: bề dày theo chiều sâu"""
    n_=len(ds);tg=(np.roll(ds,-1,0)-np.roll(ds,1,0)) if kin else np.gradient(ds,axis=0);tg/=np.linalg.norm(tg,axis=1,keepdims=True);nga=np.cross(tg,[0,0,1.]) if kin or abs(tg[:,2]).max()<.9 else np.tile([0,1.,0],(n_,1));nga/=np.linalg.norm(nga,axis=1,keepdims=True);sau=np.cross(tg,nga);r=np.broadcast_to(rong,(n_,))[:,None]/2;V=np.concatenate([ds+nga*r+sau*cao/2,ds+nga*r-sau*cao/2,ds-nga*r-sau*cao/2,ds-nga*r+sau*cao/2]);F_=[]
    for a in range(4):
        for i in range(n_ if kin else n_-1):b=(i+1)%n_;c=(a+1)%4;F_+=[[a*n_+i,a*n_+b,c*n_+i],[c*n_+i,a*n_+b,c*n_+b]]
    F_=np.array(F_);tm=np.tile(ds,(4,1));d=((V[F_].mean(1)-tm[F_].mean(1))*pmat(V,F_)).sum(1);F_[d<0]=F_[d<0][:,::-1];return V,F_
if 'kinh' in c_:
    kn=c_['kinh'];zb0=ras(H0,G[~bo],'truoc')[0];zm=lambda x,y:np.max([zb0[((Y1-(y+b))*Q).astype(int).clip(0,N-1),((x+a-X0)*Q).astype(int).clip(0,N-1)] for a in(-.008,0,.008) for b in(-.008,0,.008)],0)
    t=np.linspace(0,2*np.pi,44,endpoint=False);sq=lambda c:np.sign(c)*abs(c)**.42;zk=lambda x:-2.1*(x-cx0)**2;gong=[];z0=-1
    for sx in(-1,1):
        x=cx0+sx*(kn['x']+kn['rx']*sq(np.cos(t)));y=kn['y']+kn['ry']*sq(np.sin(t))*(1+.10*np.cos(t)*(np.sin(t)>0));gong.append((x,y));z0=max(z0,(zm(x,y)+.012-zk(x)).max())
    print('kính: mặt gọng ở z',round(z0,3),'mép ngoài',round(float(z0+zk(np.array(cx0+kn['x']+kn['rx']))),3));VK,FK=[],[]
    def gop(V,F_):FK.append(F_+sum(len(v) for v in VK));VK.append(V)
    for x,y in gong:gop(*ong(np.stack([x,y,z0+zk(x)],1),.009+.009*ss((np.sin(t)-.25)/.4),.010,True))
    u=np.linspace(-1,1,7);xb=cx0+u*(kn['x']-kn['rx']+.004);gop(*ong(np.stack([xb,kn['y']+kn['ry']*.52+.012*(1-u**2),np.maximum(z0+zk(xb),zm(xb,np.full(7,kn['y']+kn['ry']*.6))+.012)],1),.013,.010,False))
    for sx in(-1,1):
        xo=kn['x']+kn['rx']-.002;x=cx0+sx*np.array([xo-.004,xo+.022,xo+.030,xo+.034,xo+.030]);zo=z0+zk(np.array(xo+cx0));V,F_=ong(np.stack([x,kn['y']+kn['ry']*np.array([.62,.62,.58,.45,.25]),np.array([zo,zo-.016,zo-.09,zo-.18,-.04])],1),.014,.010,False);gop(V,F_)
    VK=np.concatenate(VK);FK=np.concatenate(FK);PK=VK*S+OFF;nk=ptmin(PK,FK,1);nk=nk*.35+np.array([0,.12,.9]);nk/=np.linalg.norm(nk,axis=1,keepdims=True);FA=np.concatenate([FA,FK+len(VA)]);VA=np.concatenate([VA,np.concatenate([PK,nk,np.broadcast_to(np.array(SW['kinh']),(len(PK),2)),np.zeros((len(PK),3))],1)]);w=np.zeros((len(PK),nj+nt+2));w[:,iH]=1;W2=np.concatenate([W2,w]);print('kính',len(FK),'tam giác')
# ================= KÍNH RÂM GÁC TRÊN MŨ =================
if 'kinh_ram' in c_:
    kn=c_['kinh_ram'];ms=trimesh.Trimesh(H0,G[~bo],process=False);zb0=ras(H0,G[~bo],'truoc')[0];zm=lambda x,y:np.max([zb0[((Y1-(y+b))*Q).astype(int).clip(0,N-1),((x+a-X0)*Q).astype(int).clip(0,N-1)] for a in(-.008,0,.008) for b in(-.008,0,.008)],0)
    t=np.linspace(0,2*np.pi,40,endpoint=False);sq=lambda c:np.sign(c)*abs(c)**.55;mz=lambda x,y:-kn['cong']*(x-cx0)**2-kn['nga']*(y-kn['y']);MS=[];z0=-1
    def vong(sx,k):c1,s1=np.cos(t),np.sin(t);x=kn['x']+k*kn['rx']*sq(c1);y=kn['y']+k*kn['ry']*sq(s1)*np.where(s1<0,1-.10*(1-c1)*.5,1)+.012*c1*k;return cx0+sx*x,y      # lòng kính vuông bo góc, đuôi ngoài hơi cao
    for sx in(-1,1):x,y=vong(sx,1.);z0=max(z0,(zm(x,y)+.010-mz(x,y)).max())
    def gop(V,F_,c):MS.append((V,F_,c))
    for sx in(-1,1):
        x,y=vong(sx,1.);gop(*ong(np.stack([x,y,z0+mz(x,y)],1),.017+.006*ss((np.sin(t)-.2)/.5),.016,True),'gong')
        x,y=vong(sx,.97);V=np.concatenate([np.stack([x,y,z0+mz(x,y)+.001],1),[[cx0+sx*kn['x'],kn['y'],z0+mz(cx0+kn['x'],kn['y'])+.008]]]);F_=np.array([[i,(i+1)%40,40] for i in range(40)]);F_=F_ if sx>0 else F_[:,::-1];gop(V,F_,'trong')
        q=np.array([[-.052,.036],[-.012,.036],[-.052,-.034],[-.080,-.024]]);x=cx0+sx*kn['x']+q[:,0]*kn['rx']/.115;y=kn['y']+q[:,1]*kn['ry']/.06;r=np.hypot((x-cx0-sx*kn['x'])/kn['rx'],(y-kn['y'])/kn['ry']);gop(np.stack([x,y,z0+mz(x,y)+.0045+.008*(1-r).clip(0,1)],1),np.array([[0,2,1],[0,3,2]]),'loa')
        # càng kính: ôm theo mũ và tóc ra sau
        a=np.linspace(0,1,9);x0_=kn['x']+kn['rx'];p0=np.array([x0_,z0+mz(cx0+x0_,kn['y'])+.02]);g0=np.arctan2(p0[0],p0[1]);g_=g0+(kn['sau']-g0)*a;yc_=kn['y']+kn['ry']*.35-kn['ha']*a**1.3;d_=np.stack([sx*np.sin(g_),np.zeros(9),np.cos(g_)],1);o_=np.stack([cx0+d_[:,0]*1.2,yc_,-.02+d_[:,2]*1.2],1);rb_=np.full(9,.3)
        for dy in(-.012,0,.012):
            loc,ir,_=ms.ray.intersects_location(o_+[0,dy,0],-d_,multiple_hits=False);rb_[ir]=np.maximum(rb_[ir],np.hypot(loc[:,0]-cx0,loc[:,2]+.02))
        rb_=np.maximum(rb_,np.convolve(np.pad(rb_,1,'edge'),np.ones(3)/3,'valid'))+.011;rb_[0]=np.hypot(x0_,p0[1]);rb_[-1]-=.045;rb_[-2]-=.008;gop(*ong(np.stack([cx0+d_[:,0]*rb_,yc_,-.02+d_[:,2]*rb_],1),kn.get('cang',.024),.012,False),'gong')
    u=np.linspace(-1,1,7);xb=cx0+u*(kn['x']-kn['rx']+.006);yb=np.full(7,kn['y']+kn['ry']*.42)+.008*(1-u**2);gop(*ong(np.stack([xb,yb,z0+mz(xb,yb)],1),.020,.014,False),'gong')
    for V,F_,c in MS:
        PK=V*S+OFF;nk=ptmin(PK,F_,1);nk=nk*.45+np.array([0,.16,.8]) if c!='trong' else np.broadcast_to([0.,.2,.98],PK.shape);nk=nk/np.linalg.norm(nk,axis=1,keepdims=True);FA=np.concatenate([FA,F_+len(VA)]);VA=np.concatenate([VA,np.concatenate([PK,nk,np.broadcast_to(np.array(SW[c]),(len(PK),2)),np.zeros((len(PK),3))],1)]);w=np.zeros((len(PK),nj+nt+2));w[:,iH]=1;W2=np.concatenate([W2,w])
    print('kính râm',sum(len(m[1]) for m in MS),'tam giác, z',round(float(z0),3))
# ================= VIỀN RIÊNG CHO ĐẦU =================
def luoi():return trimesh.Trimesh(VA[:nh,:3],FA[(FA<nh).all(1)],process=False)
g=(FA<nh).all(1);g[g]=(dV[FA[g]]>=0).all(1);hf=np.flatnonzero(g)
if len(hf) and c_.get('bo_duoi'):          # mặt dưới lọn đuôi tóc áp sát lọn khác: không bao giờ thấy, nhưng viền của nó chọc ra ngoài
    ms=luoi();cF=VA[FA[hf]][:,:,:3];nF=pmat(VA[:,:3],FA[hf]);kq=[]
    for w3 in((1/3,1/3,1/3),(.7,.15,.15),(.15,.7,.15),(.15,.15,.7)):
        o_=np.einsum('k,fkd->fd',np.array(w3),cF)+nF*.00005;loc,ir,it=ms.ray.intersects_location(o_,nF,multiple_hits=False);k=np.zeros(len(hf),bool);k[ir]=(np.linalg.norm(loc-o_[ir],axis=1)<.0045)&((ms.face_normals[it]*nF[ir]).sum(1)<-.3);kq.append(k)
    ap=hf[np.sum(kq,0)>=3];print('mặt dưới lọn áp sát bỏ',len(ap));FA=np.delete(FA,ap,0)
n=len(VA);gv=ptmin(VA[:,:3],FA,2);X,Y,Z=VA[:,0],VA[:,1],VA[:,2];isk=np.zeros(n,bool);isk[:nh]=skinV;th=np.where(isk,.72,.88);gan=lambda cx,cy,rx,ry:np.exp(-(((X-cx)/rx)**2+((Y-cy)/ry)**2)**2);mt=isk&(Z>OFF[2]+.08*S);hc=lambda h,kx,ky:(((h[0]+h[1])/2)*S+OFF[0],((h[2]+h[3])/2)*S+OFF[1],(h[1]-h[0])/2*S*kx,(h[3]-h[2])/2*S*ky)
t2=th*(1-c_.get('vien_mui',.85)*gan(mui3[0]*S+OFF[0],(mui3[1]+.03)*S+OFF[1],.055*S,.10*S))*(1-.97*gan(*hc(c_['mieng'],*c_.get('mieng_vien',(1.25,1.35)))))
for h in c_['mat']:t2=t2*(1-gan(*hc(h,1.2,1.25)))
if not isinstance(c_['may'],str):
    for h in c_['may']:t2=t2*(1-gan(*hc(h,1.15,1.3)))
th=np.where(mt,t2,th);tv=np.zeros(n,bool);tv[:nh]=lop_==2;mx_=(.35*ss(((gv*VA[:,3:6]).sum(1)-.2)/.4))[:,None]*tv[:,None];gv=gv*(1-mx_)+VA[:,3:6]*mx_;gv/=np.linalg.norm(gv,axis=1,keepdims=True).clip(1e-9);
if c_.get('mep0'):      # mép hở của lưới trên mặt: không viền, để không lộ vệt đen qua khe
    iw=weld(VA[:nh,:3]);fw=iw[FA[(FA<nh).all(1)&isk[FA].all(1)]];ue,cn=np.unique(np.sort(edges(fw),1),axis=0,return_counts=True);he=np.zeros(iw.max()+1,bool);he[np.unique(ue[cn==1])]=1;m=np.zeros(n,bool);m[:nh]=he[iw]&isk[:nh]&(H0A[:,1]>c_['cam'][1]-.03)&(abs(H0A[:,0]-cx0)<c_.get('tai_x',.225));th[m]=0;print('mép hở bỏ viền',m.sum())
k_=isk*(1-ss((Y-YCT(VA))/.010))*(1-ss((rad(VA)/RB.max()-1.1)/.2));gv=gv*(1-k_[:,None])+VA[:,3:6]*k_[:,None];gv/=np.linalg.norm(gv,axis=1,keepdims=True).clip(1e-9);th=th*(1-k_)+k_;th[nh:]=0;th[:nh][lotV]=0
# khe hẹp giữa các lọn: viền mỏng lại
tai_=np.zeros(n,bool);tai_[:nh]=isk[:nh]&(abs(H0A[:,0]-cx0)>c_.get('tai_x',.225)-.01)&(H0A[:,1]>c_['mieng'][3]-.03)&(H0A[:,2]<.12);u=np.flatnonzero(tv|tai_);ms=luoi();nr=40;q=rng.normal(size=(nr,3));q/=np.linalg.norm(q,axis=1,keepdims=True);dirs=(gv[u][:,None]*1.05+q[None]);dirs/=np.linalg.norm(dirs,axis=2,keepdims=True);o_=(VA[u,:3]+gv[u]*.0009)[:,None]+dirs*.0003;loc,ir,it=ms.ray.intersects_location(o_.reshape(-1,3),dirs.reshape(-1,3),multiple_hits=False);dl=np.linalg.norm(loc-o_.reshape(-1,3)[ir],axis=1);hit=np.zeros(len(u)*nr,bool);hit[ir]=dl<.030;ra_=np.zeros(len(u)*nr);ra_[ir]=((ms.face_normals[it]*dirs.reshape(-1,3)[ir]).sum(1)>0)&(dl<.05);chim=ra_.reshape(-1,nr).mean(1);mo_=1-hit.reshape(-1,nr).mean(1);th[u]*=(.10+.75*ss((mo_-.30)/.55))*(1-.97*ss((chim-.30)/.25));
KT=np.ones(n)
if c_.get('thon'):      # viền thon dần về ngọn lọn tóc
    import heapq
    iw=weld(VA[:nh,:3]);fw=iw[FA[(FA<nh).all(1)&tv[FA].all(1)]];ed=np.unique(np.sort(edges(fw),1),axis=0);ed=ed[ed[:,0]!=ed[:,1]];nw=iw.max()+1;PW=np.zeros((nw,3));PW[iw]=H0A;ke=[[] for _ in range(nw)]
    for a,b in ed:ke[a].append(b);ke[b].append(a)
    ngon=[a for a in range(nw) if ke[a] and PW[a,1]<c_['thon'] and all(PW[b,1]>PW[a,1] for b in ke[a])];kc=np.full(nw,9.);hq=[(0.,a) for a in ngon];kc[ngon]=0
    while hq:
        d_,a=heapq.heappop(hq)
        if d_>kc[a] or d_>.14:continue
        for b in ke[a]:
            e_=d_+np.linalg.norm(PW[a]-PW[b])
            if e_<kc[b]:kc[b]=e_;heapq.heappush(hq,(e_,b))
    k_=np.ones(n);k_[:nh]=np.where(tv[:nh],.16+.84*ss(kc[iw]/.13),1);th=th*k_;KT=k_;print('ngọn tóc viền thon',len(ngon))
VI=gv*th[:,None]
# mặt trong nhìn thấy qua khe tóc: thêm lớp lật (game chỉ vẽ mặt trước)
hf=np.flatnonzero((FA<nh).all(1));tl=tv.copy();tl[:nh]|=abs(H0A[:,0]-cx0)>.17;hf=hf[tl[FA[hf]].all(1)];cF=VA[FA[hf]][:,:,:3].mean(1);nF=pmat(VA[:,:3],FA[hf]);nr=240;q=rng.normal(size=(nr,3));q/=np.linalg.norm(q,axis=1,keepdims=True);dirs=-nF[:,None]*1.02+q[None];dirs/=np.linalg.norm(dirs,axis=2,keepdims=True);o_=cF[:,None]-nF[:,None]*.0002+dirs*.0001;loc,ir,_=ms.ray.intersects_location(o_.reshape(-1,3),dirs.reshape(-1,3),multiple_hits=False);hit=np.zeros(len(hf)*nr,bool);hit[ir]=1;thoat=1-hit.reshape(-1,nr).mean(1);taiF=(abs(H0A[FA[hf],0]-cx0)>c_.get('tai_x',.225)-.012).all(1)&isk[FA[hf]].all(1)&(H0A[FA[hf],1]>c_['mieng'][3]-.03).all(1);lat=hf[(thoat>.025)|taiF];print('mặt tóc lật thêm',len(lat),'/',len(hf))
FL2=FA[lat][:,::-1];u=np.unique(FL2);m_=-np.ones(len(VA),int);m_[u]=np.arange(len(u))+len(VA);v2=VA[u].copy();v2[:,3:6]*=-1;s_=isk[u];v2[s_,6:8]=SW['da'];VA=np.concatenate([VA,v2]);W2=np.concatenate([W2,W2[u]]);VI=np.concatenate([VI,-gv[u]*KT[u][:,None]]);FA=np.concatenate([FA,m_[FL2]])
# lưới Tripo để hở hộp sọ sau vành tai: bịt bằng một miếng da nằm sâu hơn chân tai
for sx in(-1,1):
    m=isk[:nh]&((H0A[:,0]-cx0)*sx>c_.get('tai_x',.225)-.01)&(H0A[:,1]>c_['mieng'][3]-.03)&(H0A[:,2]<.12)
    if m.sum()<30:continue
    q=H0A[m];xp=np.percentile((q[:,0]-cx0)*sx,4)-.012;y0,y1=np.percentile(q[:,1],[4,96]);z0,z1=np.percentile(q[:,2],[4,96]);t=np.linspace(0,2*np.pi,14,endpoint=False);pt=np.stack([np.full(15,cx0+sx*xp),np.r_[(y0+y1)/2,(y0+y1)/2+(y1-y0)*.46*np.sin(t)],np.r_[(z0+z1)/2,(z0+z1)/2+(z1-z0)*.46*np.cos(t)]],1)*S+OFF
    b=len(VA);n_=np.array([sx,0,0.]);VA=np.concatenate([VA,np.concatenate([pt,np.broadcast_to(n_,pt.shape),np.broadcast_to(np.array(SW['da']),(15,2)),np.zeros((15,3))],1)]);w=np.zeros((15,W2.shape[1]));w[:,iH]=1;W2=np.concatenate([W2,w]);VI=np.concatenate([VI,np.zeros((15,3))]);f=np.array([[0,1+i,1+(i+1)%14] for i in range(14)]);FA=np.concatenate([FA,f+b,f[:,::-1]+b])
# ================= THÂN: đưa da về cùng màu với mặt =================
V1=V1[:,:8+nj];KB=OT.shape[0];o_=OT.astype(np.float32);kb=KB/2048;MK=cv2.dilate(np.asarray(Image.fromarray(MN).resize((KB,KB),Image.BILINEAR)).max(2),np.ones((9,9),np.uint8));WM=np.zeros((KB,KB),np.float32);UB=V1[:,6:8]*KB
for t3 in FB:
    yy=V1[t3,1].mean()
    if yy>.12:cv2.fillConvexPoly(WM,np.round(UB[t3]).astype(np.int32),float(ss((yy-.125)/.02)))
WM=cv2.dilate(WM,np.ones((5,5),np.uint8));br=o_[:,:,2]/o_[:,:,0].clip(1);sk_=(MK<40)&(o_[:,:,0]>=o_[:,:,1])&(o_[:,:,1]>=o_[:,:,2]-6)&(o_[:,:,0]-o_[:,:,2]>(24 if K_ in('kens','lyn') else 14))&(br>BR)&(o_[:,:,0]>135*KD);nau_=np.zeros((KB,KB),bool)
if 'nau' in c_:      # vệt nâu của ảnh dán cũ trên vai, tay: trả về màu da
    YM=np.zeros((KB,KB),np.float32)
    for t3 in FB:
        if V1[t3,1].max()>c_['nau']:cv2.fillConvexPoly(YM,np.round(UB[t3]).astype(np.int32),float(V1[t3,1].mean()))
    YM=cv2.dilate(YM,np.ones((5,5),np.uint8));s_=o_.sum(2);nau_=(YM>c_['nau'])&(o_[:,:,0]>o_[:,:,1]+14)&(o_[:,:,1]>=o_[:,:,2]-10)&(s_<470)&(o_[:,:,0]-o_[:,:,2]>16);_,lb_,st_,_c=cv2.connectedComponentsWithStats(nau_.astype(np.uint8),connectivity=8);nau_=nau_&(st_[lb_,4]>=90);nau_=(cv2.dilate(nau_.astype(np.uint8),np.ones((7,7),np.uint8))>0)&(YM>c_['nau'])&(s_<580)&(o_[:,:,2]<o_[:,:,0]+6);sk_|=nau_;print('điểm nâu trên da',nau_.sum())
wk=(cv2.GaussianBlur((WM*sk_).astype(np.float32),(0,0),1.2)*sk_)[:,:,None]
sm=o_.sum(2);refB=np.percentile(sm[(wk[...,0]>.5)],70);l=sm/refB;dt=np.where(nau_,1,np.clip(.55+.45*l,.80,1.02))[:,:,None];OB=o_*(1-wk*.94)+FL*dt*wk*.94;print('điểm da thân',(wk>.5).sum(),'sáng chuẩn',refB)
tc=V1[FB][:,:,:3].mean(1);cm=np.median(samp(OT,np.einsum('kc,fcd->fkd',BC,V1[FB][:,:,6:8])),1);dam=(cm[:,2]/cm[:,0].clip(1)>BR)&(cm[:,2]/cm[:,0].clip(1)<.86)&(cm[:,0]>120*KD);rc=np.hypot(tc[:,0]-c0[0],tc[:,2]-c0[1]);CO=np.zeros((KB,KB),np.uint8)
for t3 in FB[(tc[:,1]>YCT(tc)-.0225)&(rc<RB.max()*1.12)&dam]:cv2.fillConvexPoly(CO,np.round(UB[t3]).astype(np.int32),255);cv2.polylines(CO,[np.round(UB[t3]).astype(np.int32)],True,255,3)
RG=np.zeros((KB,KB),np.uint8)
for t3 in FB[(tc[:,1]>YCT(tc)-.032)&(rc<RB.max()*1.5)]:cv2.fillConvexPoly(RG,np.round(UB[t3]).astype(np.int32),255)
RG=cv2.dilate(RG,np.ones((5,5),np.uint8));CO=np.where(MK<120,CO,0);CO=np.maximum(CO,np.where((RG>0)&(br>BR)&(br<.86)&(sm>380*KD)&(MK<40),255,0).astype(np.uint8));R2=np.zeros((KB,KB),np.uint8)
for t3 in FB[(tc[:,1]>YCT(tc)-.040)&(rc<.068)]:cv2.fillConvexPoly(R2,np.round(UB[t3]).astype(np.int32),255)
gr=o_[:,:,1]/o_[:,:,0].clip(1);CO=np.maximum(CO,np.where((R2>0)&((MK<90)|(KD==1))&(o_[:,:,0]>105*KD)&(gr<1)&(gr>min(.60,BR+.10))&(br<.88)&(br>min(.42,BR-.06))&(o_[:,:,1]>=o_[:,:,2])&(o_[:,:,0]-o_[:,:,2]>24),255,0).astype(np.uint8)) if K_ not in('kens','moon') else CO
CO=(cv2.GaussianBlur(CO,(0,0),1.0)/255.)[:,:,None];OB=OB*(1-CO)+FL*CO;wk=np.maximum(wk,CO.astype(np.float32))
if K_=='kens':      # lót cổ áo: vệt da lẫn trong vải trả về màu vải
    vC=np.zeros((KB,KB),np.uint8);fc=FB[(tc[:,1]>Yc-.050)&(rc<.075)&~dam]
    for t3 in fc:cv2.fillConvexPoly(vC,np.round(UB[t3]).astype(np.int32),255)
    a=(vC>0)&(CO[...,0]<.5);vai_=a&(o_[...,0]-o_[...,2]<8)&(sm>560);mv=np.median(o_[vai_],0);ban=a&((o_[...,0]-o_[...,2]>=8)|((sm<430)&(cv2.blur((o_[...,0]-o_[...,2]>=8).astype(np.float32),(15,15))>.2)));ban=cv2.GaussianBlur(cv2.dilate(ban.astype(np.uint8),np.ones((5,5),np.uint8)).astype(np.float32),(0,0),1.2)[...,None]*a[...,None];OB=OB*(1-ban)+mv*ban;print('vệt da trong cổ áo',int((ban>.5).sum()),'màu vải',mv)
def web(a,q):f=io.BytesIO();Image.fromarray(a.clip(0,255).astype(np.uint8)).save(f,'WEBP',quality=q,method=6);return f.getvalue()
nguon=lambda t:j['textures'][t].get('extensions',{}).get('EXT_texture_webp',{}).get('source',j['textures'][t].get('source'));RE={nguon(iBC):web(OB,88)}
if 'normalTexture' in M0:iNM=M0['normalTexture']['index'];NM=anh(j,B,iNM).astype(np.float32);wn=cv2.resize(wk,(NM.shape[1],NM.shape[0]),interpolation=cv2.INTER_AREA)[:,:,None];NM=NM*(1-wn)+np.array([128,128,255.])*wn;RE[nguon(iNM)]=web(NM,80)
# ================= GIẢM LƯỚI THÂN =================
muc=min(len(FB),c_.get('than_tg',len(F)-len(FA)));DT=tempfile.mkdtemp(dir=os.environ.get('MESHOPT','.'))+'/';V1[:,:8].astype(np.float32).tofile(DT+'v.bin');FB.astype(np.uint32).tofile(DT+'f.bin')
open(DT+'gon.mjs','w').write('''import {MeshoptSimplifier as S} from 'meshoptimizer';import fs from 'node:fs';await S.ready;const D=process.argv[2],b=n=>{const x=fs.readFileSync(D+n);return x.buffer.slice(x.byteOffset,x.byteOffset+x.length)};const V=new Float32Array(b('v.bin')),I=new Uint32Array(b('f.bin')),n=V.length/8,P=new Float32Array(n*3),A=new Float32Array(n*5),L=new Uint8Array(n),Y=+process.argv[4];for(let i=0;i<n;i++){for(let k=0;k<3;k++)P[i*3+k]=V[i*8+k];for(let k=0;k<5;k++)A[i*5+k]=V[i*8+3+k];if(P[i*3+1]>Y&&Math.hypot(P[i*3],P[i*3+2])<.06)L[i]=1}const [ix,e]=S.simplifyWithAttributes(I,P,3,A,5,[.3,.3,.3,1,1],L,+process.argv[3]*3,.02,[]);console.log('thân',I.length/3,'->',ix.length/3,'sai số',e);fs.writeFileSync(D+'g.bin',Buffer.from(ix.buffer,ix.byteOffset,ix.byteLength))''')
q=subprocess.run(['node',DT+'gon.mjs',DT,str(muc),str(Yc-.022)],capture_output=True,text=True);print(q.stdout.strip(),q.stderr[-400:]);FB=np.fromfile(DT+'g.bin',np.uint32).reshape(-1,3).astype(int);subprocess.run(['rm','-rf',DT])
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
    u=np.unique(F);m=-np.ones(len(V),int);m[u]=np.arange(len(u));F=m[F];V=V[u];Wd=Wd[u];o=np.argsort(-Wd,1)[:,:4];w=np.take_along_axis(Wd,o,1);w/=w.sum(1,keepdims=True);w8=np.round(w*255).astype(int);w8[:,0]+=255-w8.sum(1);o=np.where(w8>0,o,0);at={};assert len(V)<65536
    if ex is not None:at['_VIEN']=V8(ex[u])
    at.update({'POSITION':ACC(V[:,:3].astype(np.float32),5126,'VEC3',mm=True),'NORMAL':V8(V[:,3:6]/np.linalg.norm(V[:,3:6],axis=1,keepdims=True).clip(1e-9)),'TEXCOORD_0':ACC(V[:,6:8].astype(np.float32),5126,'VEC2'),'JOINTS_0':ACC(o.astype(np.uint8),5121,'VEC4'),'WEIGHTS_0':ACC(w8.astype(np.uint8),5121,'VEC4',norm=True)});return {'attributes':at,'indices':ACC(F.astype(np.uint16).reshape(-1),5123,'SCALAR',34963),'material':mat}
prims=[prim(V1,FB,np.concatenate([V1[:,8:8+nj],np.zeros((len(V1),nt+2))],1),0),prim(VA,FA,W2,1,VI)];imgs=[]
for ii,im in enumerate(j['images']):v=j['bufferViews'][im['bufferView']];o=v.get('byteOffset',0);imgs.append({'mimeType':'image/webp' if ii in RE else im['mimeType'],'bufferView':put(RE.get(ii) or B[o:o+v['byteLength']])})
imgs.append({'mimeType':'image/webp','bufferView':put(web(Tn,90))})
sk=dict(j['skins'][0]);ib=acc(j,B,sk['inverseBindMatrices']).astype(np.float32);Mh=np.linalg.inv(ib[iH].reshape(4,4).T.astype(float));sc=np.linalg.norm(Mh[:3,:3],axis=0);Rh=Mh[:3,:3]/sc;nodes=json.loads(json.dumps(j['nodes']));hn=sk['joints'][iH];ch=[]
for i,p_ in enumerate(bp):
    lt=np.linalg.inv(Mh)@np.array([*p_,1]);nodes.append({'name':('toc%d'%i if i<nt else 'mi%d'%(i-nt)),'translation':lt[:3].tolist(),'rotation':Ro.from_matrix(Rh.T).as_quat().tolist(),'scale':((1 if i<nt else .001)/sc).tolist()});ch.append(len(nodes)-1);I4=np.eye(4);I4[:3,3]=-p_;ib=np.concatenate([ib,I4.T.reshape(1,16).astype(np.float32)])
nodes[hn]['children']=nodes[hn].get('children',[])+ch;sk['joints']=sk['joints']+ch;sk['inverseBindMatrices']=ACC(ib.astype(np.float32),5126,'MAT4',None)
out={k:v for k,v in j.items() if k not in('buffers','bufferViews','accessors','meshes','images','skins')};tx={'extensions':{'EXT_texture_webp':{'source':len(imgs)-1}}}
if j.get('samplers'):tx['sampler']=0
for kk in ('extensionsUsed','extensionsRequired'):
    if 'EXT_texture_webp' not in out.get(kk,[]):out[kk]=out.get(kk,[])+['EXT_texture_webp']
# khung của mô hình gốc sau khi dựng thẳng theo xương (đúng cách trang tính), để tâm thân, chiều cao và điểm chạm không đổi
Jp={n:np.linalg.inv(ib[i].reshape(4,4).T.astype(float))[:3,3] for i,n in enumerate(nm)};chu=lambda v:v/np.linalg.norm(v);tr_=chu(Jp['LeftUpLeg']-Jp['RightUpLeg']);le=chu(Jp['Head']-Jp['Hips']);ph=chu(np.cross(tr_,le));l2=chu(np.cross(ph,tr_));PQ=P@np.stack([tr_,l2,ph],1);lo,hi=PQ.min(0),PQ.max(0)
sc_=json.loads(json.dumps(j['scenes']));sc_[j.get('scene',0)]['extras']={'khung':[round(float(v),6) for v in((lo[0]+hi[0])/2,lo[1],(lo[2]+hi[2])/2,hi[1]-lo[1])]};print('khung gốc',sc_[j.get('scene',0)]['extras']);out['scenes']=sc_
if 'kinh_ram' in c_:sc_[j.get('scene',0)]['extras']['kinhMu']=[[round(float(v),6) for v in np.float32(SW[n])] for n in('gong','trong','loa')]      # điểm màu của kính râm: game ẩn đúng phần này khi mang món Kính khác; dựng lại thì chạy tiếp scripts/tu-do/dung-kinh-mu.py
out['textures']=j['textures']+[tx];out['nodes']=nodes;out['materials']=[M0,{'name':'dau','doubleSided':True,'pbrMetallicRoughness':{'baseColorTexture':{'index':len(out['textures'])-1},'metallicFactor':0,'roughnessFactor':.8}}];out['meshes']=[{'name':K_,'primitives':prims}];out['images']=imgs;out['skins']=[sk];out['accessors']=ac;out['bufferViews']=bv;blob+=b'\0'*(-len(blob)%4);out['buffers']=[{'byteLength':len(blob)}]
js=json.dumps(out,separators=(',',':'),ensure_ascii=False).encode();js+=b' '*(-len(js)%4);open(RA,'wb').write(struct.pack('<III',0x46546C67,2,28+len(js)+len(blob))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(blob),0x004E4942)+blob);print(K_,'ghi',28+len(js)+len(blob),'byte, tam giác',len(FB)+len(FA),'đầu',len(FA),'(cũ %d)'%len(F),'z',VA[:nh,2].min().round(4),VA[:nh,2].max().round(4),'cũ',P[:,2].min().round(4),P[:,2].max().round(4),'đỉnh',VA[:nh,1].max().round(4),TOP.round(4))
