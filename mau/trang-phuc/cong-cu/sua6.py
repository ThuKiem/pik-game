# Neon, quần nam: Gemini vẽ khe xẻ bên thành chữ A sáng to. Trả lại nền vải, giữ khe chỉ là nét tối, kéo dải sáng gấu quần ra tới mép.
import numpy as np,cv2
from PIL import Image
p='mon/bo-neon-dem-nam.png';a=np.asarray(Image.open(p)).astype(np.float32).copy();x0,y0,x1,y1=300,560,518,716;S=5
v=cv2.resize(a[y0:y1,x0:x1],None,fx=S,fy=S,interpolation=cv2.INTER_CUBIC);H,W=v.shape[:2];al=v[...,3]
def da(d,mo=6):
    m=np.zeros((H,W),np.float32);cv2.fillPoly(m,[np.array(d,np.int32)],1);return cv2.GaussianBlur(m,(0,0),mo)[...,None]
rgb=v[...,:3]
# vùng chữ A và quầng sáng quanh nó: màu vải nội suy theo hai mẫu bên trên (thân trái đường may tối hơn, bên phải sáng hơn)
trai,phai=np.array([30,38,60],np.float32),np.array([36,48,78],np.float32)
m=da([(462,300),(525,270),(600,300),(652,560),(640,572),(560,612),(470,645),(440,640),(462,520),(452,420)],7);xs=np.arange(W)[None,:,None];seam=cv2.GaussianBlur((np.repeat(xs,H,0)>535).astype(np.float32)[...,0],(0,0),1.5)[...,None]
moi=trai*(1-seam)+phai*seam
trong=(cv2.erode((al>200).astype(np.uint8),np.ones((27,27),np.uint8))>0).astype(np.float32);trong=cv2.GaussianBlur(trong,(0,0),3)[...,None]
rgb=rgb*(1-m*trong)+moi*m*trong
def net(d,day,mau,g=1.2,k=1.):
    global rgb
    q=np.zeros((H,W),np.float32);cv2.polylines(q,[np.array(d,np.int32)],False,1,day,cv2.LINE_AA);q=(cv2.GaussianBlur(q,(0,0),g)*k).clip(0,1)[...,None]*trong
    rgb=rgb*(1-q)+np.array(mau,np.float32)*q
net([(527,290),(552,430),(568,600)],7,(8,14,32))
hem=[(430,564),(485,546),(560,518),(655,478)]
net(hem,70,(24,140,150),16,.55);net(hem,25,(100,248,240),1.5)
duoi=np.zeros((H,W),np.float32);cv2.fillPoly(duoi,[np.array([(455,606),(560,570),(645,535),(680,560),(560,630),(455,665)],np.int32)],1)
q=cv2.dilate(duoi*((rgb[...,1]-rgb[...,0]*1.0)>45).astype(np.float32),np.ones((9,9)));q=cv2.GaussianBlur(q,(0,0),2)[...,None];rgb=rgb*(1-q)+np.array((13,19,36),np.float32)*q
v[...,:3]=rgb;a[y0:y1,x0:x1,:3]=cv2.resize(v,(x1-x0,y1-y0),interpolation=cv2.INTER_AREA)[...,:3]
Image.fromarray(a.clip(0,255).astype(np.uint8)).save(p)
