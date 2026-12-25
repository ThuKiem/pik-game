"""Cắt tờ Gemini 4 cột x 2 hàng (nền xám phẳng) thành từng món nền trong. python3 cat.py to-N.png mã1,mã2,mã3,mã4 [thư mục ra]"""
import sys,os
import cv2,numpy as np
from PIL import Image
tep,ma=sys.argv[1],sys.argv[2].split(',');ra=sys.argv[3] if len(sys.argv)>3 else 'mon';os.makedirs(ra,exist_ok=True)
a=np.asarray(Image.open(tep).convert('RGB'));H,W=a.shape[:2]
e=lambda n:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n,n))
f=a.astype(np.float32);hs=f.max(-1)-f.min(-1);sang=f.mean(-1)
# nền: xám trung tính quanh #8c8c8c (Gemini lệch vài mức), dấu sao Gemini: xám sáng hơn, chỉ ở góc dưới phải
nen=(hs<16)&(np.abs(sang-140)<20)
sao=np.zeros((H,W),bool);sao[1330:1470,2520:2690]=True
nen|=sao&(hs<14)&(sang>120)&(sang<195)
nen=cv2.morphologyEx(nen.astype(np.uint8),cv2.MORPH_OPEN,e(3))
m=nen.copy();lo=np.zeros((H+2,W+2),np.uint8)
for x in range(0,W,20):
    for y in (0,H//2,H-1):
        if m[y,x]==1:cv2.floodFill(m,lo,(x,y),2,flags=4)
for y in range(0,H,20):
    for x in (0,W//4,W//2,3*W//4,W-1):
        if m[y,x]==1:cv2.floodFill(m,lo,(x,y),2,flags=4)
vat=cv2.morphologyEx((m!=2).astype(np.uint8),cv2.MORPH_OPEN,e(5))
n,nh,st,tam=cv2.connectedComponentsWithStats(vat)
lon=[i for i in range(1,n) if st[i,4]>60000]
print(tep,'số món',len(lon))
for i in lon:
    c,r=int(tam[i][0]//(W/4)),int(tam[i][1]//(H/2))
    u=(nh==i).astype(np.uint8)
    # mép: màu lấy từ nét viền ngay bên trong, độ trong tính theo tỉ lệ pha giữa nền xám và nét viền
    x,y,w,h=st[i,:4];x0,y0,x1,y1=max(0,x-8),max(0,y-8),min(W,x+w+8),min(H,y+h+8)
    q=u[y0:y1,x0:x1];o=f[y0:y1,x0:x1];t=cv2.erode(q,e(7)).astype(bool);ngoai=cv2.dilate(q,e(5))==0
    mem=cv2.GaussianBlur(o,(0,0),.8);F=cv2.erode(np.where(cv2.erode(q,e(3))[...,None]>0,mem,255),e(11))   # màu tối nhất quanh đó là màu nét viền
    F=cv2.GaussianBlur(F,(0,0),2);bg=np.median(o[ngoai],0);al=((mem-bg)*(F-bg)).sum(-1)/np.maximum(((F-bg)**2).sum(-1),400)
    al=np.clip((al-.12)/.76,0,1);al[cv2.erode(q,e(5))>0]=1;al[ngoai]=0;al=cv2.GaussianBlur(al.astype(np.float32),(0,0),.7);t=t|(cv2.erode(q,e(5))>0)
    im=np.dstack([np.where(t[...,None],o,F),al*255]).clip(0,255).astype(np.uint8)
    p=f'{ra}/{ma[c]}-{"nam" if r==0 else "nu"}.png';Image.fromarray(im).save(p);print(p,im.shape[1],im.shape[0])
