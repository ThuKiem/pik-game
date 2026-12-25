"""Ảnh cầm cúp của Mr.Pick ở World Tour: python3 mau/mr-pick/thang.py (chạy tại gốc kho). Tách nền trắng của thang.webp, thu còn 480, chân mờ dần như các ảnh kia."""
import numpy as np,cv2
from PIL import Image
from scipy.ndimage import label,binary_dilation
C=np.asarray(Image.open('mau/mr-pick/thang.webp').convert('RGB')).astype(np.float32);H,W=C.shape[:2];m=C.min(2);k=2048/W
nen,_=label(m>=243);bien=set(np.unique(np.r_[nen[0],nen[:,0],nen[:,-1]]))-{0};B=np.isin(nen,list(bien))
kin,_=label((m>=246)&~B)
for x,y in((499,966),(155,168),(307,230),(268,265)):      # ô trống nằm kín: hai quai cúp, kẽ chân (tọa độ theo lưới 1000)
    i,k_=int(y*H/1000),int(x*W/1000);v=kin[i-6:i+7,k_-6:k_+7].max()
    if v:B|=kin==v
    else:print('bỏ qua',x,y)
gan=binary_dilation(B,iterations=round(5/k)+1)&~B;a=np.where(B,0,1.).astype(np.float32);sang=1-m/255;a[gan]=np.clip(sang[gan]/.55,0,1)       # mép: độ đục theo độ đậm của nét
F=C.copy();i=gan&(a>.02);F[i]=np.clip((C[i]-255*(1-a[i,None]))/a[i,None],0,255)
P=np.dstack([F*a[...,None],a*255]).astype(np.float32);P=cv2.resize(P,(480,480),interpolation=cv2.INTER_AREA)
y=np.arange(480)/480;mo=np.interp(y,[.865,.985],[1,0]);P*=mo[:,None,None];al=P[...,3:];O=np.dstack([np.where(al>.5,P[...,:3]*255/np.maximum(al,.5),0),al]).round().clip(0,255).astype(np.uint8)
Image.fromarray(O).save('site/an/san/wt-thang-mrpick.png')
