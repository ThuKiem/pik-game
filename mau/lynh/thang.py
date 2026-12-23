"""Ảnh cầm cúp của Lynh ở World Tour: python3 mau/lynh/thang.py (chạy tại gốc kho). Tách nền trắng của thang.webp, thu còn 480, chân mờ dần như bảy ảnh kia."""
import numpy as np,cv2
from PIL import Image
from scipy.ndimage import label,binary_dilation,binary_erosion
C=np.asarray(Image.open('mau/lynh/thang.webp').convert('RGB')).astype(np.float32);H,W=C.shape[:2];m=C.min(2);k=2048/W
nen,_=label(m>=247);bien=set(np.unique(np.r_[nen[0],nen[:,0],nen[:,-1],nen[-1]]))-{0};B=np.isin(nen,list(bien))
kin,_=label(m>=236)
for x,y in((262.2,267.6),(273.9,297.9),(395,298.8),(629.9,384.3),(562,435.1),(587.4,430.2),(536.6,438.5),(446.3,377),(656.7,432.1)):    # ô trống nằm kín: hai quai cúp, các kẽ tóc (tọa độ theo lưới 1000)
    v=kin[int(y*H/1000),int(x*W/1000)];n=(kin==v).sum()
    if v and n<.01*H*W:B|=kin==v
    else:print('bỏ qua',x,y,n)
g=1000/W;toc=np.s_[round(300/g):round(530/g),round(425/g):round(690/g)];ngoai=kin==kin[5,5];assert not ngoai[round(600/g),round(480/g)];B[toc]|=ngoai[toc]      # quanh tóc lấy ngưỡng rộng hơn, không đụng ánh sáng trên cúp
gan=binary_dilation(B,iterations=round(5/k)+1)&~B;a=np.where(B,0,1.).astype(np.float32);sang=1-m/255;a[gan]=np.clip(sang[gan]/.55,0,1)       # mép: độ đục theo độ đậm của nét
F=C.copy();i=gan&(a>.02);F[i]=np.clip((C[i]-255*(1-a[i,None]))/a[i,None],0,255)
P=np.dstack([F*a[...,None],a*255]).astype(np.float32);P=cv2.resize(P,(480,480),interpolation=cv2.INTER_AREA)
y=np.arange(480)/480;mo=np.interp(y,[.865,.985],[1,0]);P*=mo[:,None,None];al=P[...,3:];O=np.dstack([np.where(al>.5,P[...,:3]*255/np.maximum(al,.5),0),al]).round().clip(0,255).astype(np.uint8)
Image.fromarray(O).save('site/san/wt-thang-ian.png')
