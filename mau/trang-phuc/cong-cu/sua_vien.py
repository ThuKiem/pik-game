"""Cổ và viền tay áo của bản nam, bản nữ cùng một màu. Vào: mon-truoc-vien, ra: mon.
Vùng viền và bóng đổ lấy từ món có viền rõ nhất cùng khuôn (tờ 1-4 khuôn A, tờ 5 khuôn B)."""
import sys
import cv2,numpy as np
from PIL import Image
G=[['ao-dem-pho-hoi', 'ao-tuyen-viet-nam', 'ao-tia-chop-tokyo', 'ao-binh-minh-ho-tay'], ['ao-rong-song-han', 'ao-hoang-hon-paris', 'ao-ngoc-vinh', 'ao-phuong-hoang'], ['ao-nha-vo-dich', 'ao-legend', 'ao-song-kiem', 'ao-tam-mien'], ['ao-vo-dich', 'ao-muc', 'bo-halloween', 'bo-mua-dong'], ['bo-mua-he', 'bo-mua-xuan', 'bo-tet', 'bo-trung-thu']]
doc=lambda m:np.asarray(Image.open(f'mon-truoc-vien/{m}.png')).astype(np.float32)
B={'bo-mua-he','bo-mua-xuan','bo-tet','bo-trung-thu'}
vang=lambda c:(c[...,1]>105)&(c[...,0]>140)          # viền vàng trên áo đỏ
kem=lambda c:c.min(-1)>120
tim=lambda c:(c.mean(-1)>58)&(c.mean(-1)<112)
dat=lambda c:(c[...,0]-c[...,2]>62)&(c.mean(-1)>90)
# khuôn: (món mẫu, hộp, cách nhận màu viền)
K={('A','nam','co'):('ao-vo-dich',(170,0,340,95),kem),('A','nu','co'):('ao-tuyen-viet-nam',(150,0,312,92),vang),
   ('A','nam','trai'):('ao-tuyen-viet-nam',(0,160,110,262),vang),('A','nu','trai'):('ao-tuyen-viet-nam',(0,160,86,250),vang),
   ('A','nam','phai'):('ao-tuyen-viet-nam',(400,150,519,262),vang),('A','nu','phai'):('ao-tuyen-viet-nam',(334,150,454,250),vang),
   ('B','nam','co'):('bo-tet',(140,0,320,100),dat),('B','nu','co'):('bo-tet',(130,0,300,92),dat),
   ('B','nam','trai'):('bo-tet',(0,150,85,245),dat),('B','nam','phai'):('bo-tet',(355,150,471,256),dat),
   ('B','nu','trai'):('bo-trung-thu',(0,150,76,232),tim),('B','nu','phai'):('bo-trung-thu',(300,140,432,240),tim)}
def net(a):  # bản đồ nét viền để canh hình
    g=a[...,:3].mean(-1)*(a[...,3]/255)+255*(1-a[...,3]/255);return cv2.GaussianBlur(cv2.morphologyEx(g,cv2.MORPH_BLACKHAT,np.ones((9,9))),(0,0),1)
def vung(k):
    ma,(x0,y0,x1,y1),f=K[k];a=doc(f'{ma}-{k[1]}');x1,y1=min(x1,a.shape[1]),min(y1,a.shape[0]);K[k]=(ma,(x0,y0,x1,y1),f);c=a[y0:y1,x0:x1,:3];m=(f(c)&(a[y0:y1,x0:x1,3]>250)).astype(np.uint8)
    m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((3,3) if f is tim else (2,2),np.uint8));n,l,s,_=cv2.connectedComponentsWithStats(m,connectivity=4)
    giu=[i for i in range(1,n) if s[i,4]>60] if f is not tim else [1+s[1:,4].argmax()];m=np.isin(l,giu).astype(np.uint8);m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((3,3),np.uint8))
    return a,c,m
def canh(a,b,o):
    x0,y0,x1,y1=o;p=9;H,W=b.shape[:2];X0,Y0=max(0,x0-p),max(0,y0-p);kh=net(b)[Y0:min(H,y1+p),X0:min(W,x1+p)];t=net(a)[y0:y1,x0:x1]
    ph=max(0,y1-y0+2*p-kh.shape[0]);pw=max(0,x1-x0+2*p-kh.shape[1]);kh=cv2.copyMakeBorder(kh,0,ph,0,pw,cv2.BORDER_CONSTANT)
    _,v,_,l=cv2.minMaxLoc(cv2.matchTemplate(kh.astype(np.float32),t.astype(np.float32),cv2.TM_CCOEFF_NORMED));return X0+l[0]-x0,Y0+l[1]-y0,v
def mau(c,m):  # màu vải phần sáng, trong vùng viền đã lùi vào khỏi nét
    e=cv2.erode(m,np.ones((3,3),np.uint8))>0;q=c[e] if e.sum()>40 else c[m>0];l=q.mean(-1);return np.median(q[(l>=np.percentile(l,45))&(l<=np.percentile(l,92))],0)
V={k:vung(k) for k in K}
def do(ma,gt,phan):
    k=('B' if ma in B else 'A',gt,phan);a,c,m=V[k];b=doc(f'{ma}-{gt}');dx,dy,v=canh(a,b,K[k][1]);x0,y0,x1,y1=K[k][1];h,w=b.shape[:2]
    X0,Y0,X1,Y1=x0+dx,y0+dy,x1+dx,y1+dy;L,TT=max(0,-X0),max(0,-Y0);R,D=max(0,X1-w),max(0,Y1-h);cat=(slice(TT,y1-y0-D),slice(L,x1-x0-R));dich=(slice(Y0+TT,Y1-D),slice(X0+L,X1-R))
    return c[cat],m[cat],dich,mau(b[dich][...,:3],m[cat]),v
# màu viền chung của từng bộ. Bộ không có ở đây thì nam, nữ vốn đã giống nhau (Đêm Phố Hội, Nữ Thần Tự Do, mực nước, Sương Núi, Trăng Rằm)
MAU={'ao-tuyen-viet-nam':(230,193,126),'ao-tia-chop-tokyo':(178,166,198),'ao-binh-minh-ho-tay':(200,218,200),'ao-rong-song-han':(156,179,192),'ao-hoang-hon-paris':(190,143,155),
     'ao-ngoc-vinh':(186,213,195),'ao-phuong-hoang':(164,101,104),'ao-nha-vo-dich':(191,178,128),'ao-legend':(106,97,75),'ao-song-kiem':(132,136,141),'ao-tam-mien':(208,175,151),
     'bo-halloween':(163,138,160),'bo-mua-he':(84,136,143),'bo-mua-xuan':(153,162,118),'bo-tet':(214,131,103)}
def loang(cu,m):  # nới vùng viền tới giữa nét mực quanh nó, để không sót sợi màu cũ sát nét
    from skimage.segmentation import watershed
    l=cv2.GaussianBlur(cu,(0,0),.6).mean(-1);trong=cv2.erode(m,np.ones((3,3),np.uint8));ngoai=cv2.dilate(m,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(11,11)))==0
    return (watershed(255-l,trong+2*ngoai.astype(np.int32))==1).astype(np.uint8)
def to(ma,gt):
    b=doc(f'{ma}-{gt}');ra=b.copy()
    for p in('co','trai','phai'):
        c,m,d,cur,v=do(ma,gt,p);T=np.array(MAU[ma],np.float32)
        if np.abs(cur-T).max()<=6: continue
        S=cv2.GaussianBlur(c,(0,0),.7).mean(-1)/mau(c,m).mean();moi=T*np.clip(S,.55,1.12)[...,None]
        cu=b[d][...,:3];ti=np.clip(cu*(T/np.maximum(cur,30)),0,255)              # mép: đổi màu theo tỉ lệ để không còn vệt màu cũ sát nét
        vanh=loang(cu,m);w=cv2.GaussianBlur(m.astype(np.float32),(0,0),.6)[...,None]*m[...,None];w=np.clip(w*1.3,0,1)
        q=moi*w+ti*(1-w);ra[d][...,:3]=np.where(vanh[...,None]>0,q,cu)
    Image.fromarray(ra.clip(0,255).astype(np.uint8)).save(f'mon/{ma}-{gt}.png')
if __name__=='__main__':
    for ma in MAU:
        for g in('nam','nu'): to(ma,g)
    doc=lambda m:np.asarray(Image.open(f'mon/{m}.png')).astype(np.float32)
    for ma in sum(G,[]):
        r=[do(ma,g,p)[3] for g in('nam','nu') for p in('co','trai','phai')];e=max(np.abs(r[i]-r[i+3]).max() for i in range(3));print(f'{ma:22} lệch nam/nữ lớn nhất {e:.0f}');
