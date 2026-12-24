"""Tách nền tranh mẫu 09 của Mr.Pick: python3 mau/mr-pick/tach-nen.py (chạy tại gốc kho).
Từ mau-toan-than.png (Trung duyệt) ghi toan-than.webp nền trong suốt, bỏ bóng đổ dưới giày, vẽ hai gợn sóng lên hông giày cho khớp mô hình 3D."""
import numpy as np,cv2
from PIL import Image
from scipy.ndimage import label,binary_dilation,distance_transform_edt
C=np.asarray(Image.open('mau/mr-pick/mau-toan-than.png').convert('RGB'));H,W=C.shape[:2]
S=cv2.bilateralFilter(C,7,12,5);m=np.zeros((H+2,W+2),np.uint8);im=S.copy()
for x,y in((2,2),(W-3,2),(2,H-3),(W-3,H-3),(2,H//2),(W-3,H//2),(W//2,H-3)):
    if not m[y+1,x+1]:cv2.floodFill(im,m,(x,y),(0,0,0),(3,3,3),(3,3,3),4|cv2.FLOODFILL_MASK_ONLY|(255<<8))
B=m[1:-1,1:-1]>0
L=C.astype(np.float32).mean(2);mo=L>150;D=distance_transform_edt(~B);han=np.where(np.arange(H)[:,None]>1880,45,9);kho=(mo&(D<han))|B;l,_=label(kho);B2=np.isin(l,np.unique(l[B]))
# bóng đổ dưới giày: xám xanh nhạt giáp nền
d2=distance_transform_edt(~B2);gan=(d2>0)&(d2<4.2);nl=cv2.GaussianBlur(np.where(B2,L,0).astype(np.float32),(0,0),6)/cv2.GaussianBlur(B2.astype(np.float32),(0,0),6).clip(1e-3)
a=np.where(B2,0,1.).astype(np.float32);t=np.clip((nl-L)/(nl-42),0,1);a[gan]=np.where(d2[gan]<3,t[gan],np.maximum(t[gan],.0+(d2[gan]-3)/1.2));
F=C.astype(np.float32);i=gan&(a>.03)&(a<1);F[i]=((F[i]-nl[i,None]*(1-a[i,None]))/a[i,None]).clip(0,255)
O=np.dstack([F,a*255]).round().astype(np.uint8);O[a<.02]=0
l,_=label(O[...,3]>40);z=np.bincount(l.ravel());z[0]=0;O[~binary_dilation(l==z.argmax(),iterations=2)]=0;ys,xs=np.nonzero(O[...,3]>40);print(xs.min(),xs.max(),ys.min(),ys.max())
# ---- hông giày: hai gợn sóng như trên mô hình 3D, thay mảng cong cũ
def poly(p,k,ox,oy,gx):return [((X-gx)/k+ox,Y/k+oy) for X,Y in p]
def ve(O,vung,P0,P1,tach):
    s=16;m=np.zeros((H,W),np.uint8);cv2.fillPoly(m,[np.round(np.array(vung)*s).astype(np.int32)],255,cv2.LINE_AA,4);c=O[...,:3].astype(np.float32);xanh=np.clip((c[...,1]-c[...,0]-14)/30,0,1)*(m/255.)
    y0,y1,x0,x1=int(min(v[1] for v in vung)),int(max(v[1] for v in vung))+1,int(min(v[0] for v in vung)),int(max(v[0] for v in vung))+1
    t=np.clip((np.arange(H)[:,None]-y0)/(y1-y0),0,1);nen=np.array([240,238,243.])*(1-t[...,None])+np.array([222,219,229.])*t[...,None];c=c*(1-xanh[...,None])+nen*xanh[...,None]
    P0,P1=np.array(P0,float),np.array(P1,float);d=P1-P0;L_=np.hypot(*d);d/=L_;n=np.array([-d[1],d[0]]);yy,xx=np.mgrid[y0-2:y1+2,x0-2:x1+2]+.5;q=np.stack([xx,yy],-1)-P0;u=(q@d)/L_;v=q@n;k=np.zeros(u.shape)
    for o_,a0,a1 in((-tach,.02,.86),(tach,.16,1.0)):
        w=((u-a0)/(a1-a0)).clip(0,1);r=2.8*np.sin(np.pi*w**.8)**.6;k=np.maximum(k,np.clip(r-abs(v-o_-2.0*np.sin(2*np.pi*(u-.08)/.52))+.5,0,1)*(u>a0)*(u<a1))
    r=c[y0-2:y1+2,x0-2:x1+2];r[:]=r*(1-k[...,None])+np.array([18,132,124.])*k[...,None];O[...,:3]=c.round().clip(0,255)
ve(O,poly([(905,30),(1060,85),(1205,145),(1300,225),(1350,310),(1366,415),(1340,408),(1215,338),(1140,245),(1050,150)],5.5,540,1840,675),((960-675)/5.5+540,75/5.5+1840),((1335-675)/5.5+540,350/5.5+1840),6)
ve(O,poly([(515,180),(380,262),(262,378),(196,500),(184,600),(222,700),(246,650),(296,540),(356,430),(450,280)],7.5,300,1830,0),(470/7.5+300,225/7.5+1830),(215/7.5+300,640/7.5+1830),4.2)
al=O[...,3];v=np.zeros((H,W),bool);v[690:765,686:704]=1;al[v&(O[...,:3].min(2)>150)]=0
chac=binary_dilation(al>150,iterations=2);al[(al<150)&~chac]=0
bong=np.zeros((H,W),np.uint8);cv2.fillPoly(bong,[np.round(np.array(poly([(1150,518),(1225,528),(1262,552),(1300,600),(1322,628),(1335,650),(1180,620)],5.5,540,1840,675))).astype(np.int32)],1);al[bong>0]=0
al[1850:1869,232:243]=0;O[al==0]=0;Image.fromarray(O).save('mau/mr-pick/toan-than.webp',lossless=True)
