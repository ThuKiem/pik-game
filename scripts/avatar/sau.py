# Bước 2: lớp tóc sau gáy (r), đường cắt da đầu theo từng kiểu tóc (clip), phụ kiện (a)
import json
from xuat import *
P5=N
# hàng thấp nhất (đơn vị 512, tính từ mép tai 240) mà tóc còn nối ra sau gáy, và bề rộng lấn vào trong
BACK={0:(262,30),1:(330,26),2:(262,30),3:(445,60),4:(425,60),5:(0,0),6:(300,22),7:(372,34),8:(345,40),9:(0,0),10:(372,46),11:(0,0),
 12:(262,30),13:(300,22),14:(262,30),15:(445,60),16:(345,40),17:(372,34),18:(300,22),19:(0,0),20:(380,50),21:(0,0),22:(425,60),23:(0,0)}
def back():
    clips={}
    for i in range(24):
        h=cv2.imread(f'manh/h{i+1}.png',-1).astype(np.float32);a0=a=h[...,3]>110;ym,d=BACK[i]
        if i>11: # sợi lơ thơ và búi hai bên không tính vào lớp sau
            a=cv2.morphologyEx(a.astype(np.uint8),cv2.MORPH_OPEN,E(5))>0
            if i==13: a[:,:int(128*Q)]=0;a[:,int(384*Q):]=0
        r=np.zeros((N,N),np.float32);tren=(np.cumsum(cv2.erode(a.astype(np.uint8),E(1)),0)>3) # chỉ lấp chỗ đã có tóc phía trên, không lộ mảng phẳng giữa các lọn
        for y in range(int(ym*Q)):
            xs=np.where(a[y])[0]
            if len(xs)<4: continue
            c=256*Q;le=xs[xs<c];ri=xs[xs>=c]
            if y<236*Q: r[y,xs[0]+3:xs[-1]-2]=tren[y,xs[0]+3:xs[-1]-2]
            else:
                if len(le): r[y,le[0]+3:min(int(le[-1]+d*Q),int(c))]=1
                if len(ri): r[y,max(int(ri[0]-d*Q),int(c)):ri[-1]-2]=1
        # đuôi mềm, không cắt ngang
        r=cv2.GaussianBlur(r,(0,0),1.2);r=np.where(r>.55,1,r*.6)
        if i==3 or i==4:
            pass
        # vài đường sợi cho đỡ phẳng
        xx=np.arange(N)[None]*np.ones((N,1));yy=np.arange(N)[:,None]*np.ones((1,N))
        g=58+9*np.sin(xx/5.2+np.sin(yy/46)*2.2)+6*np.sin(xx/2.3+yy/70)
        cv2.imwrite(f'manh/r{i+1}.png',np.dstack([g,g,g,r*255]).clip(0,255).astype(np.uint8))
        # vùng được phép hiện da đầu: trong đường bao tóc phía trên mép tai
        t=np.zeros((N,N),np.uint8);yl=int(226*Q)
        a=a0;f=fill(a,10**7)
        for y in range(yl):
            xs=np.where(f[y])[0]
            if len(xs)>3: t[y,xs[0]+2:xs[-1]-1]=1
        top=np.where(t.any(1))[0][0];t[:top+3]=0
        # tóc rẽ ngôi, vuốt sau: lấp theo cột để không lộ mép sọ trên đỉnh
        for x in range(N):
            ys=np.where(f[:yl,x])[0]
            t[:ys[0]+2 if len(ys) else yl,x]=0
        t[yl:]=1
        cs,_=cv2.findContours(t,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE);cn=max(cs,key=cv2.contourArea);cn=cv2.approxPolyDP(cn,1.1,True)[:,0]/Q
        clips[i+1]='M'+'L'.join(f'{x:.0f} {y:.0f}' for x,y in cn)+'Z'
    json.dump(clips,open('manh/clip.json','w'));print(sum(map(len,clips.values())))
AC=cv2.imread(MAU+'phu-kien.webp').astype(np.float32)
# ô, loại, khung theo mép tai (y0,y1), nửa rộng
ACC=[(0,'bang',(-125,14),165),(1,'kinh',(-32,62),150),(2,'kinh',(-22,62),142),(3,'non',(-195,4),160),(4,'dac',(-30,50),142),(5,'non',(-200,12),165),(6,'bang',(-140,12),160),(7,'kinh',(-24,56),150),(8,'mat',(-28,58),142),(9,'non',(-200,12),160),(10,'kinh',(-16,56),140),(11,'mat',(-28,50),145)]
def acc():
    info={}
    for j,(i,kind,(y0,y1),hw) in enumerate(ACC):
        o=cell(O,i);A_=cell(AC,i);A=sharp(A_);e=EAR[i];o2=cv2.GaussianBlur(o,(0,0),1.6)
        box=np.zeros((C,C),bool);box[max(0,e+y0):e+y1,int(CX[i])-hw:int(CX[i])+hw]=1
        lo=cv2.erode(o2,np.ones((7,7)));hi=cv2.dilate(o2,np.ones((7,7)));d=np.maximum(lo-A_,A_-hi).max(2);d0=np.abs(A_-o2).max(2)
        hs=cv2.cvtColor(A_.astype(np.uint8),cv2.COLOR_BGR2HSV);H,Sa=hs[...,0].astype(int),hs[...,1]
        L=lum(A_)
        if kind in('non','bang'):
            bgc=np.median(A_[4:40,4:60].reshape(-1,3),0)
            lime=(H>28)&(H<48)&(Sa>80);teal=(H>80)&(H<100)&(Sa>75);navy=(H>100)&(H<122)&(Sa>60)
            c={0:teal|((L>195)&(Sa<45)),3:lime|navy,5:lime,6:lime|navy,9:teal|navy}[i]&box&(np.abs(A_-bgc).max(2)>14)
            c=cc(c,120);c=cv2.morphologyEx(c.astype(np.uint8),cv2.MORPH_CLOSE,E(5))>0;c=fill(c,4000);c=cv2.morphologyEx(c.astype(np.uint8),cv2.MORPH_OPEN,E(2))>0
            l,n=nd.label(c);z=np.bincount(l.ravel());z[0]=0;c=l==z.argmax()
            for _ in range(3): c|=dil(c,1)&(L<105)&box
            c=cv2.morphologyEx(c.astype(np.uint8),cv2.MORPH_OPEN,E(1))>0
            al=cv2.GaussianBlur(ero(c,1).astype(np.float32),(0,0),.9);al=np.clip(al*1.25,0,1);col=A
        elif kind=='dac':
            c=cc((d>14)&box,60);c=cv2.morphologyEx(c.astype(np.uint8),cv2.MORPH_CLOSE,E(6))>0;c=fill(c,9000);c=cv2.morphologyEx(c.astype(np.uint8),cv2.MORPH_OPEN,E(3))>0
            l,n=nd.label(c);z=np.bincount(l.ravel());z[0]=0;c=l==z.argmax();al=np.clip(cv2.GaussianBlur(c.astype(np.float32),(0,0),.8),0,1);col=A
        elif kind=='kinh':
            c=(d>9)&box
            if i==10: c=(d>7)&box
            c=cc(cv2.morphologyEx(c.astype(np.uint8),cv2.MORPH_CLOSE,E(1))>0,40)
            al=np.clip(cv2.GaussianBlur(dil(c,1).astype(np.float32),(0,0),.7),0,1);col=A
        else:
            c=(d>12)&box;c=cc(cv2.morphologyEx(c.astype(np.uint8),cv2.MORPH_CLOSE,E(5))>0,300);c=fill(c,9000);c=cv2.morphologyEx(c.astype(np.uint8),cv2.MORPH_OPEN,E(2))>0
            frame=(L<62)&c if i==8 else (Sa<110)&(L<95)&c
            frame=cc(frame,120);frame=cv2.morphologyEx(frame.astype(np.uint8),cv2.MORPH_CLOSE,E(2))>0
            lens=c&~frame;lens=cc(cv2.morphologyEx(lens.astype(np.uint8),cv2.MORPH_CLOSE,E(6))>0,300)&c
            col=A.copy();al=c.astype(np.float32)
            ys=np.where(lens.any(1))[0];t=((np.arange(C)-ys[0])/(ys[-1]-ys[0])).clip(0,1)[:,None,None]
            cc0,cc1=((np.array([52,46,56]),np.array([120,108,132])) if i==8 else (np.array([20,95,245]),np.array([40,165,255])))
            x3=np.arange(C)[None]*np.ones((C,1));y3=np.arange(C)[:,None]*np.ones((1,C));gl=((x3+y3*1.0)%62<10)|((x3+y3)%62>54)&((x3+y3)%62<57)
            gl=np.zeros((C,C),bool)
            for cx in (CX[i]-62,CX[i]+58):
                u=(x3-cx)+(y3-(ys[0]+ys[-1])/2)*.8;gl|=(np.abs(u)<7)|(np.abs(u-15)<2.6)
            LN=np.broadcast_to(cc0*(1-t)+cc1*t,(C,C,3)).copy();LN[gl]=LN[gl]*.62+255*.38
            pure=lens&~dil(frame&dil(lens,4)&~ero(frame,1)&False,1)
            col=np.where(lens[...,None],LN,col);al=np.where(lens,.86 if i==8 else .84,al);al=cv2.GaussianBlur(al,(0,0),.7)
            # mắt vẽ sẵn trong ảnh bị che bởi tròng kính mới
        v=warpA(col,al.astype(np.float32),i,(240-EYE[i]*k(i)-240) if kind in('kinh','dac','mat') else 0)
        cv2.imwrite(f'manh/a{j+1}.png',v.astype(np.uint8))
        if kind=='non' and i!=3:
            q=(v[...,3]>120).astype(np.uint8);q=(cv2.dilate(q,E(1)));yl=int(225*Q)
            for x in range(N):
                ys=np.where(q[:,x])[0]
                if len(ys): q[ys[0]:,x]=1
            cols=np.where((v[...,3]>120)[:yl].any(0))[0];lo_,hi_=cols[0],cols[-1]
            for x in range(N):
                dx=max(lo_+6-x,x-hi_+6,0)
                if dx: q[int(yl-4+9*np.sqrt(dx)+.55*dx):,x]=1;q[:int(yl-4+9*np.sqrt(dx)+.55*dx),x]=0
            q[int(yl+150*Q):]=1;q[yl:,lo_+6:hi_-5]=1;cs,_=cv2.findContours(q,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE);cn=cv2.approxPolyDP(max(cs,key=cv2.contourArea),1.2,True)[:,0]/Q
            info[j+1]='M'+'L'.join(f'{x:.0f} {y:.0f}' for x,y in cn)+'Z'
    json.dump(info,open('manh/clipa.json','w'))
if __name__=='__main__': back();acc()
