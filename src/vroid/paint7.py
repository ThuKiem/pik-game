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
reg=white&(xx<W0*.25)&(yy<H0*.5)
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
    half=W*60/470;top=p['y0']+H*2/332;apex=p['y0']+H*.16;bw=W*15/470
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
sk=op&(yy>H0*.55)&(yy<H0*.75)&(xx<W0*.5)&(B[...,0]>230)&(B[...,1]>200)&(B[...,1]<245)
SKIN=np.median(B[sk][:,:3],0).astype(int);SKINS=np.median(S[sk][:,:3],0).astype(int);print('skin',SKIN,SKINS)

def folds(p,isfront):
  m=p['m'];W,H=p['W'],p['H'];x0,y0=p['x0'],p['y0']
  X=(xx-x0)/W;Y=(yy-y0)/H
  rows=np.nonzero(m.any(1))[0];yb=rows.max()
  # cột thân áo: lấy ở hàng 70% chiều cao
  r=int(y0+H*.7);cs=np.nonzero(m[r])[0];tl,tr=(cs.min()-x0)/W,(cs.max()-x0)/W;tc=(tl+tr)/2;tw=(tr-tl)/2
  u=(X-tc)/tw  # -1..1 trên thân
  f=np.ones(B.shape[:2])
  g=lambda a,c,s:np.exp(-((a-c)/s)**2)
  # tối dần hai bên sườn
  f-=.10*np.clip((np.abs(u)-.55)/.45,0,1)**1.5*np.clip((Y-.22)/.12,0,1)*(np.abs(u)<=1.0)
  if isfront:
    # bóng dưới ngực (cong nhẹ), sáng ở ngực
    f-=.075*g(Y,.50+.03*np.abs(u),.05)*np.clip(1-np.abs(u)/.9,0,1)
    f+=.03*g(Y,.38,.07)*g(np.abs(u),.38,.22)
    # nếp chéo từ nách xuống eo
    for sg in (-1,1):
      for k,(a,b) in enumerate([(.30,.62),(.42,.78)]):
        cx=sg*(.86-.36*(Y-a)/(b-a))
        f-=(.06-.015*k)*g(u,cx,.035)*((Y>a)&(Y<b))*np.sin(np.clip((Y-a)/(b-a),0,1)*np.pi)
  else:
    f-=.05*g(Y,.30,.06)*np.clip(1-np.abs(u)/.7,0,1)
  # nếp ngang nhẹ ở eo và vạt
  f-=.035*g(Y,.80,.025)*np.clip(1-np.abs(u)/.8,0,1)
  # tay áo: bóng ở nách và đường raglan
  sl=np.abs(u)>1.02
  f-=.09*sl*g(Y,.38,.12)*np.clip((1.25-np.abs(u))/.25,0,1)
  # đường raglan mờ: từ cổ xuống nách
  for sg in (-1,1):
    t=np.clip(Y/.33,0,1);cx=sg*(.45+.57*t)
    f-=.05*g(u,cx,.02)*(Y<.34)*(Y>.02)
  sel=m&white
  f=1-(1-f)*1.6
  for A in (B,S):
    A[sel,:3]=(A[sel,:3]*np.clip(f[sel],0,1.04)[:,None]).clip(0,255)
folds(front,True);folds(back,False)
shirt(front,True);shirt(back,False)
v.set_images({3:Image.fromarray(B),10:Image.fromarray(S)})
ti=[i for i,im in enumerate(v.j['images']) if im.get('name')=='Thumbnail']
if ti:v.set_images({ti[0]:v.image(ti[0]).convert('RGB').resize((128,128))})
Image.fromarray(B).save('/tmp/sc/p2.png')
print(v.save(dst))
