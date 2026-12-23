"""Màu tóc Lynh theo vị trí, đơn vị đầu Tripo (cao 1). toc(p, duoi) : p N×3, duoi = thuộc đuôi tóc"""
import numpy as np
def ss(x):x=np.clip(x,0,1);return x*x*(3-2*x)
NEN=np.array([88,79,76.]);SAM=np.array([63,54,56.]);DAM=np.array([42,35,39.]);SANG=np.array([136,122,117.]);NAVY=np.array([60,64,88.]);NAVYD=np.array([40,43,64.])
T0=np.array([0,.845,-.135]);AX=np.array([0,.73,-.683]);E2=np.array([0,.683,.73])
def _h(k):k=np.sin(k*127.1+3.7)*43758.5453;return k-np.floor(k)
def vet(u,n,w0,w1,seed,p=.55):
    """vệt dọc: chia u thành n ô, mỗi ô có một vệt lệch ngẫu nhiên, bề rộng w (phần của ô) đổi theo điểm"""
    c=np.floor(u*n);f=u*n-c;c=c%n if n>3 else c;o=.25+.5*_h(c+seed);on=_h(c*1.7+seed+9)<p;w=(w0+(w1-w0)*_h(c*2.3+seed+4))/2;return on*(1-ss((np.abs(f-o)-w)/.05+.5)),c,f
def dai(u,n,Y,yb,h0,h1,seed):
    """dải sáng ngang tóc như tranh: từng cụm cong, mép dưới nhọn so le, cụm cao thấp khác nhau"""
    N=max(3,round(n/4));q=u*N+.35*np.sin(u*N*2.1+seed);c=np.floor(q);f=q-c;on=_h(c+seed)<.80;w=.70+.24*_h(c+seed+1);g=np.clip((f-.5)/w+.5,0,1);vm=np.sin(np.pi*g)**.6;yy=Y-yb-.020*(_h(c+seed+2)-.5)
    k=2+np.floor(2.99*_h(c+seed+3));t=g*k;kc=np.floor(t);nh=1-np.abs(t-kc-.5)*2;amp=.35+.65*_h(kc*3.1+c*7.7+seed)
    tr=h0*(.35+.65*vm)*(.6+.6*_h(kc*1.9+c*5.3+seed+4)*nh);du=-h1*vm*(.12+amp*nh**1.4*1.25);return on*ss((tr-yy)/.004+.5)*ss((yy-du)/.004+.5)*ss((vm-.12)/.12)
def ranh(p):x,y,z=p.T;return z-(.085+.065*ss((y-.50)/.06)+np.maximum(y-.53,0)*.307)
def truoc_(p):return ranh(p)>0
def toc(p,duoi):
    x,y,z=p.T;rh=ranh(p);mep=ss(np.abs(rh)/.045);o=np.empty((len(p),3));o[:]=NEN;fr=truoc_(p)&~duoi;bk=~duoi&~fr
    def tron(m,c,k):o[m]=o[m]*(1-k[:,None])+c*k[:,None]
    # --- mái và lọn hai bên: vệt rủ từ đỉnh xuống
    if fr.any():
        X,Y,Z=x[fr],y[fr],z[fr];M_=mep[fr];a=np.arctan2(X,Z-.02);u=(a+.10*np.sin(a*2)*(.8-Y))/np.pi+.5
        d=ss((.86-Y)/.30);v,_,_=vet(u,15,.16,.34,2.,.7);tron(fr,SAM,v*(.35+.65*d)*.85*M_);v,_,_=vet(u,24,.05,.10,5.,.6);tron(fr,DAM,v*d*.75*M_)
        tron(fr,SAM,ss((.44-Y)/.12)*.35);k=dai(u,44,Y,.728+.020*np.cos(a*2),.020,.030,11.)*M_;tron(fr,SANG,k*.88)
        g2,c,_=vet(u,34,.10,.20,21.,.30);k=g2*(1-ss((np.abs(Y-.40-.05*_h(c))-.035)/.008+.5));tron(fr,SANG,k*.7)
    # --- tóc chải ngược về dây buộc: vệt tỏa từ dây buộc
    if bk.any():
        D=p[bk]-T0;ph=np.arctan2(D[:,0],D@E2);r=np.linalg.norm(D,axis=1);M_=mep[bk];u=(ph+.12*np.sin(ph*3)*(r-.3))/(2*np.pi)+.5;Y=y[bk]
        v,_,_=vet(u,22,.14,.36,31.,.7);tron(bk,SAM,v*ss((r-.05)/.16)*.9*M_);v,_,_=vet(u,34,.05,.11,37.,.6);tron(bk,DAM,v*ss((r-.10)/.25)*.8*M_)
        tron(bk,SAM,ss((.62-Y)/.16)*.75);tron(bk,DAM,ss((.42-Y)/.14)*.55)
        g,c,f=vet(u,60,.25,.5,41.,.42);rb=.205+.07*(_h(c+1)-.5);k=g*(1-ss((np.abs(r-rb)-.030-.02*_h(c+5))/.008+.5))*ss((Y-.62)/.08);tron(bk,SANG,k*.8)
    # --- đuôi tóc: vệt chạy dọc, ngọn ngả xanh đen như tranh
    if duoi.any():
        X,Y,Z=x[duoi],y[duoi],z[duoi];zc=np.interp(Y,[0,.2,.4,.6,.8,.93,1],[-.40,-.375,-.335,-.315,-.300,-.255,-.235]);a=np.arctan2(X,zc-Z);u=(a+.35*(.5-Y)*np.sin(a))/(2*np.pi)+.5
        nv=ss((.36-Y)/.26);o[duoi]=NEN*(1-nv[:,None])+NAVY*nv[:,None];tr=ss((Z-zc-.01)/.05);tron(duoi,SAM*(1-nv.mean())+NAVYD*nv.mean(),tr*.55)
        DM=DAM*(1-nv[:,None])+NAVYD*nv[:,None];SM=SAM*(1-nv[:,None])+NAVYD*nv[:,None]
        v,_,_=vet(u,14,.16,.36,51.,.72);k=(v*ss((.95-Y)/.12)*.85)[:,None];o[duoi]=o[duoi]*(1-k)+SM*k;v,_,_=vet(u,22,.05,.10,57.,.6);k=(v*ss((.90-Y)/.15)*.8)[:,None];o[duoi]=o[duoi]*(1-k)+DM*k
        k=dai(u,36,Y,.795+0*a,.022,.030,61.)*(1-tr);tron(duoi,SANG,k*.88)
        g,c,_=vet(u,30,.12,.24,71.,.30);k=g*(1-ss((np.abs(Y-.43-.06*_h(c))-.045)/.010+.5))*(1-tr);tron(duoi,SANG,k*.6)
    return o
