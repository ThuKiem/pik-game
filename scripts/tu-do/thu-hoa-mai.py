import numpy as np, cv2
from PIL import Image
a=np.asarray(Image.open(str(__import__('pathlib').Path(__file__).resolve().parents[2]/'mau/theo-mua/vai/bo-tet-ao.webp')).convert('RGB')).astype(np.float32); Z=4
cx,cy=592,474; r=190; k=cv2.resize(a[cy-r:cy+r,cx-r:cx+r],None,fx=Z,fy=Z,interpolation=cv2.INTER_CUBIC); n=k.shape[0]; c=(n-1)/2
KEM=np.median(a[180:260,600:690].reshape(-1,3),0)
Y,X=np.mgrid[0:n,0:n].astype(np.float32); ang=np.degrees(np.arctan2(Y-c,X-c)); ph=5 # cánh trên
goc=-84; hoa=np.broadcast_to(KEM,k.shape).astype(np.float32).copy(); ts=np.zeros((n,n),np.float32)
for i in range(5):
    M=cv2.getRotationMatrix2D((c,c),-72*i,1); q=cv2.warpAffine(k,M,(n,n),flags=cv2.INTER_CUBIC,borderValue=[float(v) for v in KEM]); d=np.abs((ang-(goc+72*i)+180)%360-180); w=np.clip((36.6-d)/1.2,0,1); 
    hoa=hoa*(1-w[...,None])+q*w[...,None]
hoa=np.where((np.hypot(X-c,Y-c)<171*Z)[...,None],hoa,KEM).astype(np.float32)
def cat(img,ng=26,ho=0):
    lech=np.abs(img-KEM).max(-1); lech=np.maximum(lech-0,0); net=(lech>ng).astype(np.uint8); net=cv2.morphologyEx(net,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8)); _,nh=cv2.connectedComponents((1-net).astype(np.uint8),connectivity=4); m=nh!=nh[0,0]; ds,_=cv2.findContours(m.astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); o=np.zeros(m.shape,np.uint8); cv2.drawContours(o,[max(ds,key=cv2.contourArea)],-1,1,-1); o=cv2.morphologyEx(o,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(ho,ho))) if ho else o; return np.dstack([img,cv2.GaussianBlur(o.astype(np.float32),(0,0),1.4)*255])
def manh(x0,y0,x1,y1): return cat(cv2.resize(a[y0:y1,x0:x1],None,fx=Z,fy=Z,interpolation=cv2.INTER_CUBIC))
H=cat(hoa,26,95); P1=manh(690,270,795,360); P2=manh(783,142,870,240)
def dam(v): # ngà đậm hơn, nét nâu vàng rõ hơn
    t=np.clip(((v[...,:3].sum(-1,keepdims=True)/3)-120)/(236-120),0,1); q=np.where(t<.5,np.array([126,70,30])*(1-t*2)+np.array([226,170,96])*t*2,np.array([226,170,96])*(2-t*2)+np.array([255,241,212])*(t*2-1)); v=v.copy(); v[...,:3]=q; return Image.fromarray(np.clip(v,0,255).astype(np.uint8))
H,P1,P2=map(dam,(H,P1,P2)); H=H.crop(H.getbbox()); P1=P1.crop(P1.getbbox()); P2=P2.crop(P2.getbbox())
def dat(S,im,x,y,w,g=0):
    im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS).rotate(g,expand=True,resample=Image.BICUBIC); S.alpha_composite(im,(round(x-im.width/2),round(y-im.height/2)))
# hình trên mũ: bông lớn lệch trái, hai cánh bay sang phải
S=Image.new('RGBA',(1560,600),(0,0,0,0)); dat(S,H,470,300,590,8); dat(S,P1,980,250,230,-12); dat(S,P2,1330,380,180,30); S=S.crop(S.getbbox()); S.thumbnail((780,400),Image.LANCZOS); S.save('mu-canh-mai.webp',quality=94); H.save('hoa-mai.png'); print(S.size)

