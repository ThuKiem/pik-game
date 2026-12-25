# thêm nét lá cọ, lông vũ trên quần bản nam (Gemini bỏ sót), lấy từ váy bản nữ cùng tờ
import numpy as np,cv2
from PIL import Image
def them(ma,o,dat,rong,manh=.75):
    a=np.asarray(Image.open(f'mon/{ma}-nu.png')).astype(np.float32);x0,y0,x1,y1=o;c=a[y0:y1,x0:x1,:3].mean(-1)
    d=c-cv2.medianBlur(c.astype(np.uint8),31);m=np.clip((d-7)/28,0,1)*(a[y0:y1,x0:x1,3]>250)
    k=(m>.15).astype(np.uint8);n,l,s,_=cv2.connectedComponentsWithStats(k,connectivity=8);m*=np.isin(l,[i for i in range(1,n) if s[i,4]>25])
    h=round(m.shape[0]*rong/m.shape[1]);m=cv2.resize(m,(rong,h),interpolation=cv2.INTER_AREA)
    p=f'mon/{ma}-nam.png';b=np.asarray(Image.open(p)).astype(np.float32).copy();X,Y=dat;v=b[Y:Y+h,X:X+rong];m=m[:v.shape[0],:v.shape[1]];q=v[...,:3];g=q.mean(-1);base=np.median(g[v[...,3]>250])
    w=(np.clip(m*1.15,0,1)*np.clip((g/base-.5)/.2,0,1)*(v[...,3]>250)*manh)[...,None];sangnhat=(q+(255-q)*.45);v[...,:3]=q*(1-w)+sangnhat*w
    Image.fromarray(b.clip(0,255).astype(np.uint8)).save(p)
them('ao-ngoc-vinh',(248,478,400,668),(312,520),112)
them('ao-phuong-hoang',(38,462,160,680),(88,508),104)
c=Image.new('RGB',(2080,730),'#fdf8ea')
for i,m in enumerate(('ao-ngoc-vinh-nam','ao-ngoc-vinh-nu','ao-phuong-hoang-nam','ao-phuong-hoang-nu')):
    z=Image.open(f'mon/{m}.png');c.paste(z,(i*520,5),z)
c.save('soi.png')
