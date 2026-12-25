# thêm họa tiết quần cho bản nam Cúc Dại, Cánh Mai (Gemini bỏ sót), lấy từ váy của hình cũ
import numpy as np,cv2
from PIL import Image
import os
G=os.environ['GOC']+'/mau/theo-mua/'
def them(ma,o,dat,rong,manh,nguong):
    a=np.asarray(Image.open(G+ma+'.png').convert('RGBA')).astype(np.float32);x0,y0,x1,y1=o
    c=a[y0:y1,x0:x1,:3];nen=np.median(a[y0:y1,x0-110:x0-10,:3].reshape(-1,3),0) if nguong else cv2.medianBlur(c.astype(np.uint8),61).astype(np.float32)
    d=(c-nen).mean(-1);m=np.clip((d-6)/(nguong or 40),0,1)*(a[y0:y1,x0:x1,3]>250)
    if nguong: # mảng hoa: giữ vùng liền lớn
        k=(cv2.GaussianBlur(m,(0,0),2)>.3).astype(np.uint8);n,l,s,_=cv2.connectedComponentsWithStats(k);m*=l==(1+s[1:,4].argmax()) if n>1 else 1
    h=round(m.shape[0]*rong/m.shape[1]);m=cv2.resize(m,(rong,h),interpolation=cv2.INTER_AREA)
    p=f'mon/{ma}-nam.png';b=np.asarray(Image.open(p)).copy().astype(np.float32);X,Y=dat
    v=b[Y:Y+h,X:X+rong];m=m[:v.shape[0],:v.shape[1]];q=v[...,:3];sang=q.mean(-1);base=np.median(sang[v[...,3]>250])
    net=np.clip((sang/base-.45)/.25,0,1)               # không đè lên nét viền, đường may
    tr=np.clip(q*1.0+ (np.array([250,240,225],np.float32)-q)*manh,0,255)*np.clip(sang/base,.6,1.05)[...,None]
    w=(m*net*(v[...,3]>250))[...,None];v[...,:3]=q*(1-w)+tr*w;Image.fromarray(b.clip(0,255).astype(np.uint8)).save(p)
    return m
if __name__=='__main__':
    them('bo-mua-xuan',(455,812,655,1028),(222,520),112,.55,0)
    them('bo-tet',(268,768,552,1046),(214,512),114,.3,24)
    # sóng nước (Cá Đuối), gợn nước (Trăng Rằm) trên quần nam: nét vẽ mảnh, đi dưới bóng và đường may
    def net(ma,ve,manh):
        p=f'mon/{ma}-nam.png';b=np.asarray(Image.open(p)).astype(np.float32).copy();H,W=b.shape[:2];S=4;m=np.zeros((H*S,W*S),np.uint8);ve(m,S)
        m=cv2.resize(m,(W,H),interpolation=cv2.INTER_AREA)/255.;q=b[...,:3];g=q.mean(-1);v=g[520:660,60:380];base=np.median(v)
        w=(m*np.clip((g/base-.5)/.2,0,1)*np.clip(1.6-g/base,0,1)**.3*(b[...,3]>250)*manh)[...,None];b[...,:3]=q*(1-w)+(q+(255-q)*.5)*w;Image.fromarray(b.clip(0,255).astype(np.uint8)).save(p)
    def duong(m,S,d,day): cv2.polylines(m,[np.round(np.array(d)*S*16).astype(np.int32)],False,255,int(day*S),cv2.LINE_AA,4)
    def song(m,S):
        x=np.linspace(40,440,300);duong(m,S,np.stack([x,618+13*np.sin((x-40)/200*2*np.pi)+(x-240)**2*-.0002],1),3)
        x=np.linspace(40,440,300);duong(m,S,np.stack([x,640+7*np.sin((x-10)/200*2*np.pi)+(x-240)**2*-.0002],1),2)
    def gon(m,S):
        for r,a0,a1 in ((14,0,360),(30,15,330),(48,-20,200),(48,225,310),(68,20,165),(68,200,290)):
            t=np.radians(np.linspace(a0,a1,120));duong(m,S,np.stack([318+r*np.cos(t),596+r*.3*np.sin(t)],1),2.2)
    net('bo-mua-he',song,.8);net('bo-trung-thu',gon,.6)
