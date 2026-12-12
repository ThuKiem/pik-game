import sys,numpy as np
from PIL import Image
from scipy import ndimage
from vrmio import VRM
src,dst=sys.argv[1:3]
v=VRM(src);B=np.array(v.image(3));S=np.array(v.image(10));H0,W0=B.shape[:2]
NAVY=np.array([34,44,82]);NAVYS=np.array([24,30,64])
yy,xx=np.mgrid[0:H0,0:W0]
op=B[...,3]>128;white=op&(B[...,:3].min(-1)>185)
def put(m,cb,cs):B[m,:3]=cb;S[m,:3]=cs
# ---- áo: 2 mảnh trắng lớn nhất trong ô u<.125, v<.25
reg=white&(xx<W0*.125)&(yy<H0*.25)
lab,n=ndimage.label(reg);sz=ndimage.sum(reg,lab,range(1,n+1));big=np.argsort(-sz)[:2]+1
pieces=[]
for k in big:
  m=lab==k;ys,xs=np.nonzero(m);x0,x1,y0,y1=xs.min(),xs.max(),ys.min(),ys.max();cx=(x0+x1)/2
  cols=[np.nonzero(m[:,int(cx)+d])[0].min() for d in (-2,0,2)];neck=np.mean(cols)-y0
  pieces.append(dict(m=m,x0=x0,x1=x1,y0=y0,y1=y1,cx=cx,W=x1-x0,H=y1-y0,neck=neck))
front,back=sorted(pieces,key=lambda p:-p['neck'])
print('front',{k:front[k] for k in 'x0 x1 y0 y1 neck'.split()},'back neck',back['neck'])
def shirt(p,isfront):
  m=p['m'];W,H=p['W'],p['H'];cx=p['cx']
  if isfront:
    half=W*44/470;top=p['y0']+H*2/332;apex=p['y0']+H*.22;bw=W*13/470
    dx=np.abs(xx-cx);vline=apex-(apex-top)*dx/half;bwv=bw*np.sqrt(1+((apex-top)/half)**2)
    put(m&(dx<=half)&(yy<vline),SKIN,SKINS)
    put(m&(dx<=half+bw)&(yy>=vline)&(yy<vline+bwv)&(yy<apex+bwv),NAVY,NAVYS)
  else:
    nb=max(2,int(round(W*9/470)))
    for x in range(int(cx-W*50/470),int(cx+W*50/470)+1):
      col=np.nonzero(m[:,x])[0]
      if len(col):y0=col.min();B[y0:y0+nb,x,:3]=NAVY;S[y0:y0+nb,x,:3]=NAVYS
  cb=max(2,int(round(W*16/470)));rows=np.nonzero(m.any(1))[0]
  L=np.array([np.nonzero(m[y])[0].min() for y in rows]);R=np.array([np.nonzero(m[y])[0].max() for y in rows])
  th=W*32/470
  for y,l,r in zip(rows,L,R):
    if l<=L.min()+th:B[y,l:l+cb,:3]=NAVY;S[y,l:l+cb,:3]=NAVYS
    if r>=R.max()-th:B[y,r-cb+1:r+1,:3]=NAVY;S[y,r-cb+1:r+1,:3]=NAVYS
# màu da: lấy ở vùng da thân (góc dưới trái)
sk=op&(yy>H0*.8)&(xx<W0*.25)&(B[...,0]>230)&(B[...,1]>200)&(B[...,1]<245)
SKIN=np.median(B[sk][:,:3],0).astype(int);SKINS=np.median(S[sk][:,:3],0).astype(int);print('skin',SKIN,SKINS)
shirt(front,True);shirt(back,False)
# ---- quần short trắng -> xanh than (giữ sáng tối)
q=op&(xx<W0*.25)&(yy>H0*.6)&(yy<H0*.68)
lum=B[...,:3].mean(-1);qq=q&(lum>150)
f=np.clip(lum/240,.6,1.06)[...,None]
QN=np.array([22,27,50]);QNS=np.array([15,19,40]);B[qq,:3]=(QN*f[qq]).clip(0,255);S[qq,:3]=(QNS*f[qq]).clip(0,255)
print('shorts px',qq.sum())
# ---- giày: thân trắng, dây trắng, viền đế và gót xanh than
x0,y0=int(W0*.25),int(H0*.0625);t=int(W0*.0625)
sub=B[y0:y0+t,x0:x0+t];subS=S[y0:y0+t,x0:x0+t];ty,tx=np.mgrid[0:t,0:t];k=t/128
r,g,b=[sub[...,i].astype(int) for i in range(3)];lum=sub[...,:3].mean(-1)
bg=(abs(r-sub[2,2,0])<12)&(abs(g-sub[2,2,1])<12)&(abs(b-sub[2,2,2])<12)
blue=~bg&(b>r+40)&(b>g+30);dark=~bg&(lum<110)
SN=np.array([30,38,72]);SNS=np.array([20,26,56])
nav=dark&((ty<12*k)|((tx<30*k)&(ty>8*k)&(ty<46*k)))
wht=(blue|dark)&~nav
l2=np.clip(sub[...,:3].max(-1)/255*1.1,.82,1)[...,None]
sub[wht,:3]=(np.array([244,244,247])*l2[wht]).clip(0,255);subS[wht,:3]=(np.array([205,207,220])*l2[wht]).clip(0,255)
sub[nav,:3]=SN;subS[nav,:3]=SNS
print('shoe white',wht.sum(),'navy',nav.sum())
# ---- dây cổ tay -> xanh than
wb=op&(yy>H0*.355)&(yy<H0*.375)&(xx>W0*.18)&(xx<W0*.255);put(wb,NAVY,NAVYS);print('band px',wb.sum())
v.set_images({3:Image.fromarray(B),10:Image.fromarray(S)})
ti=[i for i,im in enumerate(v.j['images']) if im.get('name')=='Thumbnail']
if ti:v.set_images({ti[0]:v.image(ti[0]).convert('RGB').resize((128,128))})
Image.fromarray(B).save('/tmp/sc/p2.png')
print(v.save(dst))
