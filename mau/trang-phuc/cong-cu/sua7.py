# Đèn lồng, bản nữ: Gemini tô cả gấu tay áo màu vàng. Trả về đỏ như bản nam, chỉ giữ một đường chỉ vàng. Xóa đốm xám ở khe quần bản nam.
import numpy as np,cv2
from PIL import Image
p='mon/bo-pho-den-long-nu.png';a=np.asarray(Image.open(p)).astype(np.float32).copy();R,G,B=a[...,0],a[...,1],a[...,2]
vang=((G-B)>28)&(G>70)&(R>90)&(a[...,3]>40);o=np.zeros_like(vang);o[185:285,15:90]=1;o[185:285,325:445]=1
n,l,s,_=cv2.connectedComponentsWithStats((vang&o).astype(np.uint8));m=np.zeros(l.shape,np.float32)
for i in range(1,n):
    t=l==i;d=cv2.distanceTransform(t.astype(np.uint8),cv2.DIST_L2,3).max()
    if d>3.6: m[t]=1;print('mảng gấu',s[i],round(float(d),1))   # đường chỉ mảnh hơn thì giữ
m=cv2.dilate(m,np.ones((3,3),np.uint8));m*=((G-B)>8);m=cv2.GaussianBlur(m,(0,0),.5)[...,None]
sang=np.clip((a[...,:3].mean(-1)-105)/(172-105),0,1)[...,None]
do=np.array((150,38,42),np.float32)*(1-sang)+np.array((203,57,53),np.float32)*sang
toi=np.clip(a[...,:3].mean(-1)/105,0,1)[...,None];a[...,:3]=a[...,:3]*(1-m)+do*toi*m
Image.fromarray(a.clip(0,255).astype(np.uint8)).save(p)
p='mon/bo-pho-den-long-nam.png';a=np.asarray(Image.open(p)).copy();b=a.astype(np.float32);v=b[684:710,408:426]
k=((v[...,1]>62)&(v[...,:3].max(-1)-v[...,:3].min(-1)<95)).astype(np.float32);print('đốm',int(k.sum()));k=cv2.GaussianBlur(cv2.dilate(k,np.ones((3,3),np.uint8)),(0,0),.5)[...,None]
v[...,:3]=v[...,:3]*(1-k)+np.array((150,38,42),np.float32)*k;Image.fromarray(b.clip(0,255).astype(np.uint8)).save(p)
