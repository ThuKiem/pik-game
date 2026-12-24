# Tách 12 mặt, 12 tóc, 12 mắt, 12 miệng, 12 áo từ hai bảng trùng khuôn (có tóc / đầu trọc).
import cv2, numpy as np, os, json
from scipy import ndimage as nd
KHO=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..'));MAU=KHO+'/mau/avatar/'
TAM=os.environ.get('TAM','/tmp/pik-avatar');os.makedirs(TAM+'/manh',exist_ok=True);os.chdir(TAM)
O=cv2.imread(MAU+'goc.webp').astype(np.float32);B=cv2.imread(MAU+'troc.webp').astype(np.float32)
C=584
# đo trên bản đầu trọc: mép trên tai, tâm x, bề rộng sọ
EAR=[290,289,242,252,255,238,269,233,247,230,254,222]
CX=[291.5,292,291.5,291,290.5,288.5,288.5,290,291,290,290.5,290]
SK=[247,248,231,236,235,231,237,228,234,242,233,232]
cell=lambda S,i:S[i//4*C:(i//4+1)*C,i%4*C:(i%4+1)*C].copy()
lum=lambda a:a@np.array([.114,.587,.299],np.float32)
def cc(m,mn):
    l,n=nd.label(m,np.ones((3,3)));s=np.bincount(l.ravel());k=s>=mn;k[0]=0;return k[l]
def fill(m,mx):
    h=~m;l,n=nd.label(h);s=np.bincount(l.ravel());k=s<=mx;k[0]=0;return m|k[l]
E=lambda r:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1))
dil=lambda m,r:cv2.dilate(m.astype(np.uint8),E(r))>0
ero=lambda m,r:cv2.erode(m.astype(np.uint8),E(r))>0
K5=np.ones((7,7),np.uint8)
def hair(i,o=None):
    goc=o is None;o=cell(O,i) if goc else o;b=cell(B,i);R=o[...,2];L=lum(o)
    # khác biệt thật: điểm ảnh nằm ngoài khoảng màu lân cận của bản trọc (bỏ qua chênh độ nét ở viền)
    lo=cv2.erode(b,K5);hi=cv2.dilate(b,K5);d=np.maximum(lo-o,o-hi).max(2);d0=np.abs(o-b).max(2)
    bg=np.median(b[4:40,4:60].reshape(-1,3),0);isbg=np.abs(o-bg).max(2)<26
    core=(R<172)&(d>16)&(L<150)
    core=cc(core,40)
    loose=(R<176)&(d0>24)&(L<152)          # vùng rộng hơn, chỉ nhận khi sát lõi
    m=core.copy()
    for _ in range(6): m|=dil(m,1)&loose&(d>2)
    l,n=nd.label(dil(m,1));top=np.unique(l[:EAR[i]-40][m[:EAR[i]-40]]);sz=np.bincount(l.ravel())
    keep=[k for k in top if k and sz[k]>400]
    m&=np.isin(l,keep)
    skin=(R>182)&(R-o[...,0]>38)
    m|=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_CLOSE,E(3)).astype(bool)&~skin&~isbg
    l,n=nd.label(~m);k=np.bincount(l.ravel())
    for j in np.where((k<=3500)&(k>0))[0]:
        if j==0: continue
        p=l==j
        if isbg[p].mean()<.35 and skin[p].mean()<.4: m|=p
    # nét viền áo, chân mày dính vào tóc: bỏ phần mảnh ở vùng mặt và vai
    zone=np.zeros((C,C),bool);e=EAR[i];zone[e-60:e+150,195:385]=1;zone[e+140:]=1
    thick=dil(cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_OPEN,E(2))>0,5)
    m&=~(zone&~thick);m=cc(m,30)
    if goc and i==0: m[e+20:]=0
    return o,b,m,d
