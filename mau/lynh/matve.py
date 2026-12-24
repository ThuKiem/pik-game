"""Mặt Lynh vẽ bằng nét, đơn vị: tọa độ đầu của Tripo (cao 1). ve_mat(MX0,MY1,q,W,H,FL) trả ảnh H×W, q điểm trên một đơn vị."""
import numpy as np,cv2
from scipy.interpolate import CubicSpline as CS
def ss(x):x=np.clip(x,0,1);return x*x*(3-2*x)
def ve_mat(MX0,MY1,q0,W,H,FL,SM=4):
    q=q0*SM;im=np.empty((H*SM,W*SM,3),np.float32);im[:]=FL;yy,xx=np.mgrid[0:H*SM,0:W*SM].astype(np.float32);mx=xx/q+MX0;my=MY1-yy/q;U=.001
    def to(a):a=np.asarray(a,float);return np.round(np.stack([(a[:,0]-MX0)*q,(MY1-a[:,1])*q],1)*16).astype(np.int32)
    def ma(a):m=np.zeros(im.shape[:2],np.uint8);cv2.fillPoly(m,[to(a)],255,cv2.LINE_AA,4);return m.astype(np.float32)/255
    def do(m,c,al=1.):k=(m*al)[:,:,None];im[:]=im*(1-k)+np.asarray(c,np.float32)*k
    def cong(p,n=40):
        """đường khép qua các điểm; điểm đánh dấu nhọn (phần tử 3 = 1) giữ góc"""
        p=np.asarray(p,float);t=np.r_[0,np.cumsum(np.hypot(*np.diff(p[:,:2],axis=0).T))];return CS(t,p[:,:2])(np.linspace(0,t[-1],n))
    def net(p,w,c,al=1.):
        p=np.asarray(p,float);t=np.linspace(0,1,len(p));T=np.linspace(0,1,90);P=CS(t,p)(T);w_=np.interp(T,np.linspace(0,1,len(w)),w);d=np.gradient(P,axis=0);d/=np.linalg.norm(d,axis=1,keepdims=True);n=np.stack([-d[:,1],d[:,0]],1)*w_[:,None]/2;do(ma(np.concatenate([P+n,(P-n)[::-1]])),c,al)
    def mo(cx,cy,rx,ry,c,al):do(np.exp(-(((mx-cx)/rx)**2+((my-cy)/ry)**2)),c,al)
    ne=lambda p,w,c,al=1.:net(p,np.asarray(w)*U,c,al)
    th=np.linspace(0,2*np.pi,140,endpoint=False)
    DEN=(28,20,19);NAU=(46,28,26)
    for sx in(-1,1):
        cx,cy=sx*.138,.440
        L=lambda a:np.stack([cx+sx*np.asarray(a,float)[:,0]*U,cy+np.asarray(a,float)[:,1]*U],1)      # x dương: phía tai
        A=lambda x,y,rx,ry,g=0:np.stack([cx+(sx*-5+x+rx*np.cos(th)*np.cos(g)-ry*np.sin(th)*np.sin(g))*U,cy+(y+rx*np.cos(th)*np.sin(g)+ry*np.sin(th)*np.cos(g))*U],1)   # theo tâm mống mắt, không lật
        mo(cx+sx*14*U,cy-96*U,64*U,40*U,(250,186,166),.50)
        # nếp mí và mảng hồng phía sống mũi
        do(ma(L(np.concatenate([cong([(-62,52),(-48,62),(-30,69),(-10,72)]),cong([(-10,73),(-32,77),(-52,72),(-62,60)])]))),(238,186,166),.55)
        ne(L([(-62,50),(-50,59),(-34,67),(-14,71),(12,71)]),[1.4,3.4,3.2,2.6,.4],(112,72,62))
        # tròng trắng
        tr=ma(L(np.concatenate([cong([(-58,6),(-52,26),(-34,40),(-6,46),(24,42),(44,32),(58,17),(64,5)]),cong([(64,5),(62,-8),(55,-22),(44,-34),(28,-45),(8,-52),(-14,-52),(-34,-47),(-48,-33),(-56,-14),(-58,6)])])));do(tr,(247,247,249))
        bg=ma(L([(12,44),(30,42),(48,32),(62,14),(66,2),(61,-8),(36,15),(26,30)]));do(bg*tr,(200,197,214));bn=ma(L([(-60,10),(-52,30),(-38,38),(-40,22),(-48,8)]));do(bn*tr,(222,228,240),.8)
        # mống mắt: viền đậm, nửa trên tối, nửa dưới sáng
        vm=ma(A(0,-4,40,47.5));do(vm,(27,19,19));tg=ma(A(0,-3.5,34.5,42.5));do(tg,(60,46,48))
        v=ss((cy+6*U-my)/(17*U));sang=v*tg;do(sang,(122,103,101));k=np.exp(-(((mx-cx+sx*5*U)/(27*U))**2+((my-cy+34*U)/(15*U))**2)**2)*tg;do(k,(182,168,168),.95)
        do(ma(A(-1.5,-1,12.8,21.5)),(23,17,18));do(ma(A(-3.5,6,3.4,6.2)),(62,54,56),.8)
        do(ma(A(-21.5,19.5,12.6,11.2,.45)),(255,255,255));do(ma(A(25,-27.5,6.2,4.1,-.55)),(250,248,248));do(ma(A(-15,-27,5.4,4.6)),(214,204,204),.55)
        # mí trên
        tren=cong([(-52,41),(-38,51),(-20,58.5),(0,61.5),(20,60.5),(36,55.5),(52,47)],60);duoi=cong([(63,-1),(62,9),(54,20.5),(40,33),(24,40),(4,42.5),(-18,41.5),(-34,35.5),(-46,27),(-57,18),(-67,8)],80)
        mi=np.concatenate([[(-67,8),(-59,24)],tren,cong([(52,47),(62,38.5),(72,29.5),(81,20.5),(94,14.5)],24),cong([(94,12),(84,5),(73,-8),(63,-20),(53,-28)],24),cong([(53,-28),(59,-16),(63,-1)],16),duoi]);do(ma(L(mi)),DEN)
        do(ma(L([(58,30),(80,19),(94,13),(84,5),(66,-14),(63,0),(62,10),(56,20)])),NAU,.55)
        for a in([(48,48.5),(57,49),(68,54.5)],[(66,33),(74,33),(84,36)],[(-46,44),(-55,38),(-66,30)]):ne(L(a),[5.5,3.4,.4],DEN)
        # mí dưới
        ne(L([(-35,-49),(-20,-52.5),(-4,-54),(10,-53),(23,-50.5)]),[.4,3.6,4.6,3.6,.4],DEN)
        ne(L([(31,-44.5),(35,-47),(39,-50.5)]),[1.2,3.4,.6],(70,50,44));ne(L([(40,-40.5),(43.5,-42),(47,-44.5)]),[1.2,3.,.6],(70,50,44))
        # lông mày
        ne(L([(-74,107),(-52,117.5),(-24,125),(8,127),(40,122),(70,112),(96,101)]),[1.5,8.5,10,9.5,7.5,5,1],(66,50,47))
    # mũi, miệng
    do(ma(np.stack([-.0045+.0062*np.cos(th),.3335+.0118*np.sin(th)],1)),(236,176,158),.55);net([(-.0010,.3425),(-.0002,.3345),(-.0012,.3250)],[.0008,.0040,.0010],(136,84,72))
    ml=lambda s:[(s*.0580,.2605),(s*.0420,.2530),(s*.0260,.2492),(s*.0100,.2478)]
    for s in(-1,1):net(ml(s),[.0044,.0048,.0038,.0012],(84,50,43))
    lt=np.linspace(np.pi,2*np.pi,40);do(ma(np.stack([.0145*np.cos(lt),.2262+.0085*np.sin(lt)],1)),(238,176,160),.70)
    return cv2.resize(im,(W,H),interpolation=cv2.INTER_AREA)
