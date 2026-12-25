# thêm họa tiết quần cho bản nam Cúc Dại, Cánh Mai (Gemini bỏ sót), lấy từ váy của hình cũ
import numpy as np,cv2
from PIL import Image
G='/home/user/pik-game/mau/theo-mua/'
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
