# Bước 2b: 10 phụ kiện đợt hai từ mau/avatar/phu-kien-2.webp (đội thẳng lên đầu trọc nên trừ ra là được mảnh).
# manh/b<id>.png lớp trước, manh/g<id>.png lớp sau đầu (mặt dưới vành, lưỡi nón ngược), manh/khop2.json đường che tóc và bóng trán.
from xuat import *
A2=cv2.imread(MAU+'phu-kien-2.webp').astype(np.float32)
# id: ô, loại, đáy vùng xét, mép trước của vành (điểm x,y trong ô) với nón rộng vành
MON={10:(0,'non',408,None),11:(1,'bang-do',300,None),12:(2,'tai-nghe',345,None),
 13:(3,'non',392,[(33,268),(45,255),(90,235),(175,211),(291,203),(405,212),(490,235),(540,257),(552,268)]),
 14:(4,'non',330,[(40,242),(60,230),(101,217),(184,205),(239,198),(304,186),(368,183),(400,184),(407,180),(412,169),(440,173),(480,185),(515,206),(538,228),(541,240)]),
 15:(5,'non',300,[(112,262),(140,244),(184,221),(230,201),(290,191),(345,200),(392,217),(440,244),(470,262)]),
 16:(6,'nua-dau',262,None),17:(8,'non',262,None),18:(9,'non',212,None),19:(10,'hoa',285,None)}
hop=lambda c:'M'+'L'.join(f'{x:.0f} {y:.0f}' for x,y in c)+'Z'
def mon(j):
    i,loai,day,mep=MON[j];o,b=cell(A2,i),cell(B,i);b2=cv2.GaussianBlur(b,(0,0),.8)
    yy=np.arange(C)[:,None]*np.ones((1,C));xx=np.arange(C)[None]*np.ones((C,1))
    d=np.maximum(cv2.erode(b2,K5)-o,o-cv2.dilate(b2,K5)).max(2)
    h=cv2.cvtColor(o.astype(np.uint8),40).astype(int);hb=cv2.cvtColor(b.astype(np.uint8),40).astype(int)
    da=(h[...,0]>4)&(h[...,0]<19)&(h[...,1]>45)&(h[...,1]<150)&(h[...,2]>140)&(hb[...,0]>4)&(hb[...,0]<19)&(hb[...,2]>150)
    e=EAR[i];bg=np.median(b[4:40,4:60].reshape(-1,3),0);than=fill(cc(np.abs(b-bg).max(2)>34,3000),99999)
    may=np.zeros((C,C),bool);may[e-60:e+40,196:384]=1;may&=dil(lum(b)<125,3)
    tho=(d>10)&~da&(yy<day)&~(may&(j not in(13,14,15)));tho=cc(tho,60);sat,hue=h[...,1],h[...,0]
    if j==11: # chỉ giữ phần đỏ và nét mực quanh nó
        do=((hue<7)|(hue>172))&(sat>105)&(yy<e+12);do=cc(cv2.morphologyEx(do.astype(np.uint8),cv2.MORPH_CLOSE,E(3))>0,400);tho=fill(do,1500);tho|=dil(tho,3)&(lum(o)<120)
    if j==16:
        tr=(sat<62)&(o.max(2)>150)&(d>8)&(yy>e-135)&(yy<e-10);cam=(sat>150)&(hue>5)&(hue<16)&(yy<e-10)&(yy>e-60)
        tho=fill(cv2.morphologyEx(cc(tr|cam,200).astype(np.uint8),cv2.MORPH_CLOSE,E(4))>0,3000);tho|=dil(tho,3)&(lum(o)<120)&~may
    if j==19: tho&=((xx-160)**2+(yy-213)**2<72**2)
    m=cv2.morphologyEx(tho.astype(np.uint8),cv2.MORPH_CLOSE,E(5 if j in(13,14,15,17) else 3))>0;m=fill(m,{10:700,12:260,16:900}.get(j,9000))
    m=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_OPEN,E(4 if j==19 else 2))>0
    l,_=nd.label(m);z=np.bincount(l.ravel());z[0]=0;m=np.isin(l,np.where(z>(900 if j in(10,13,14,15) else z.max()*.5))[0])
    sau=np.zeros_like(m);ruy=np.zeros_like(m);bo=np.zeros_like(m);o2=o.copy();line=None
    if j==10: line=np.full(C,266.)
    if mep:
        px,py=zip(*mep);line=np.interp(np.arange(C),px,py,left=999,right=999);L=lum(cv2.GaussianBlur(o,(0,0),.8))
        dau_=px[0]+6;cuoi=(400 if j==14 else px[-1]-5)
        for x in range(dau_,cuoi): # bám nét mực thật
            y0=int(line[x]);line[x]=y0-6+int(L[y0-6:y0+7,x].argmin())
        s_=slice(dau_,cuoi);line[s_]=nd.uniform_filter1d(nd.median_filter(line[s_],15,mode='nearest'),7,mode='nearest')
        if j==13:
            bo=((hue>158)|(hue<3))&(sat>55)&(yy>line+2)&(yy<e+150);bo=cc(cv2.morphologyEx(dil(bo,2).astype(np.uint8),cv2.MORPH_CLOSE,E(4))>0,300)
            ria=137+np.maximum(yy-265,0)*.09;ruy=bo&((xx<ria)|(xx>582-ria));ruy=cc(cv2.morphologyEx(ruy.astype(np.uint8),cv2.MORPH_OPEN,E(2))>0,300)
    if line is not None:
        that=tho&(yy>line+1)&~dil(than,4)&~bo;that=cc(cv2.morphologyEx(that.astype(np.uint8),cv2.MORPH_OPEN,E(2))>0,250)
        hl=np.zeros((C,C),np.uint8);cv2.fillConvexPoly(hl,cv2.convexHull(np.argwhere(that)[:,::-1].astype(np.int32)),1)
        sau=(hl>0)&(yy>line-1.5);m&=(yy<=line+1.5)
        # chỗ bị đầu, tai, ruy băng che: nội suy theo hàng từ mặt dưới vành thật
        tot_=ero(that,4)
        for y in np.where(sau.any(1))[0]:
            xs=np.where(sau[y]&~that[y])[0];ok=np.where(tot_[y])[0]
            if len(ok)<4: ok=np.where(tot_[min(y+6,C-1)]|tot_[y-6])[0]
            if len(xs) and len(ok): 
                for c in range(3): o2[y,xs,c]=np.interp(xs,ok,nd.uniform_filter1d(o[y,ok,c],9,mode='nearest'))
        lo2=cv2.GaussianBlur(o2,(0,0),2);o2=np.where((sau&~dil(that,1))[...,None],lo2,o2)
    mem=lambda q:np.clip(cv2.GaussianBlur(ero(q,1).astype(np.float32),(0,0),.9)*1.25,0,1)
    truoc=m|ruy;src=np.where(truoc[...,None],o,o2);net=lambda v:np.clip(v+.6*(v-cv2.GaussianBlur(v,(0,0),1.3)),0,255);A=net(src)
    f=warpA(A,mem(truoc),i);g=warpA(net(o2),mem(sau),i) if sau.any() else None
    kh={}
    if loai=='non':
        v=f[...,3]>120;al=v|(g[...,3]>120) if g is not None else v;q=cv2.dilate(al.astype(np.uint8),E(1));cols=np.where(v.any(0))[0];lo,hi=cols[0],cols[-1]
        for x in range(N):
            ys=np.where(q[:,x])[0]
            if len(ys): q[ys[0]:,x]=1
        if not mep:
            yl=int(np.median([np.where(v[:,x])[0][-1] for x in range(lo+3,lo+9)]))-6
            for x in range(N):
                dx=max(lo+6-x,x-hi+6,0)
                if dx: t=int(yl-4+9*np.sqrt(dx)+.55*dx);q[t:,x]=1;q[:t,x]=0
        else: q[:,:lo]=0;q[:,hi+1:]=0;q[int(300*Q):]=1
        cs,_=cv2.findContours(q,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE);kh['che']=hop(cv2.approxPolyDP(max(cs,key=cv2.contourArea),1.2,True)[:,0]/Q)
    if loai in('non','nua-dau'): # bóng trên trán theo đúng mép dưới của món
        v=f[...,3]>120;P=[]
        for x in range(int(140*Q),int(372*Q),int(9*Q)):
            ys=np.where(v[:int(262*Q),x])[0]
            if len(ys): P.append((x/Q,ys[-1]/Q))
        P=[(x,min(y,236)) for x,y in P];kh['bong']=hop([(x,y-5) for x,y in P]+[(x,y+13) for x,y in P[::-1]])
    return f,g,kh
if __name__=='__main__':
    K2={}
    for j in MON:
        f,g,kh=mon(j);K2[j]=kh;cv2.imwrite(f'manh/b{j}.png',f.astype(np.uint8))
        p=f'manh/g{j}.png'
        if g is not None: cv2.imwrite(p,g.astype(np.uint8))
        elif os.path.exists(p): os.remove(p)
    json.dump(K2,open('manh/khop2.json','w'))
    W=[]
    for bg,n in(((150,120,150),'b'),((150,120,150),'g')):
        r=[]
        for j in MON:
            t=np.zeros((N,N,3),np.float32)+np.array(bg)
            if os.path.exists(f'manh/{n}{j}.png'): v=cv2.imread(f'manh/{n}{j}.png',-1).astype(np.float32);a=v[...,3:]/255;t=t*(1-a)+v[...,:3]*a
            r.append(t)
        W+=[np.hstack(r[:5]),np.hstack(r[5:])]
    cv2.imwrite('/tmp/pk2.jpg',cv2.resize(np.vstack(W),None,fx=.6,fy=.6,interpolation=cv2.INTER_AREA).astype(np.uint8))
