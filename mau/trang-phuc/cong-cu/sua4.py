# bỏ trăng khuyết trên quần, váy Bộ Mèo Đêm (hình gốc không có): mượn nếp vải cùng chỗ của Bộ Phượng Hoàng, cùng khuôn
import numpy as np,cv2
from PIL import Image
for k,(x0,y0,x1,y1) in dict(nam=(290,550,415,695),nu=(262,518,402,672)).items():
    p=f'mon/bo-halloween-{k}.png';a=np.asarray(Image.open(p)).copy();b=np.asarray(Image.open(f'mon/ao-phuong-hoang-{k}.png'))
    o=a[y0:y1,x0:x1,:3].astype(np.float32);lo=o.mean(-1)
    # canh hình: thử lệch vài điểm, chọn chỗ khớp nhất ngoài vùng trăng
    tr=(lo>75).astype(np.uint8);n,l,s,_=cv2.connectedComponentsWithStats(tr,connectivity=8);tr=np.isin(l,[i for i in range(1,n) if s[i,4]>8]).astype(np.uint8);tr=cv2.dilate(tr,np.ones((7,7),np.uint8));sach=tr==0
    best=None
    for dy in range(-6,7):
        for dx in range(-18,12):
            q=b[y0+dy:y1+dy,x0+dx:x1+dx,:3].astype(np.float32).mean(-1);A=np.polyfit(q[sach],lo[sach],1);e=np.abs(np.polyval(A,q)-lo)[sach].mean()
            if best is None or e<best[0]: best=(e,dx,dy,A)
    e,dx,dy,A=best;q=b[y0+dy:y1+dy,x0+dx:x1+dx,:3].astype(np.float32).mean(-1);moi=np.polyval(A,q);mau=np.median(o[sach],0);mau=mau/mau.mean()
    w=cv2.GaussianBlur(tr.astype(np.float32),(0,0),1.6)[...,None];w=np.maximum(w,cv2.erode(tr,np.ones((3,3),np.uint8))[...,None])
    a[y0:y1,x0:x1,:3]=(o*(1-w)+(moi[...,None]*mau)*w).clip(0,255);Image.fromarray(a).save(p);print(k,round(e,2),dx,dy,A,tr.mean())
