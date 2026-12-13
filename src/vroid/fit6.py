import sys,numpy as np
from scipy.spatial import cKDTree
from vrmio import VRM
src,dst=sys.argv[1:3];OFF=float(sys.argv[3]) if len(sys.argv)>3 else .008
v=VRM(src);j=v.j;p=j['meshes'][1]['primitives'][0];A=p['attributes']
P=v.acc(A['POSITION']).astype(np.float64);UV=v.acc(A['TEXCOORD_0']);N=v.acc(A['NORMAL']);I=v.acc(p['indices']).reshape(-1,3)
u,w=UV[:,0],UV[:,1]
shirt=(u<.25)&(w<.5);skirt=(u>.5)&(u<.75)&(w>.88);shorts=skirt;body=((u<.5)&(w>.5))|skirt
bi=np.nonzero(body)[0];si=np.nonzero(shirt)[0]
T=cKDTree(P[bi]);dist,nn=T.query(P[si],k=6)
wt=1/(dist+1e-4);wt/=wt.sum(1,keepdims=True)
bp=(P[bi][nn]*wt[...,None]).sum(1);bn=(N[bi][nn]*wt[...,None]).sum(1);bn/=np.linalg.norm(bn,axis=1,keepdims=True)
d=((P[si]-bp)*bn).sum(1)
yv=P[si,1];ramp=np.clip((1.06-yv)/.12,0,1)*0  # gần hông: để áo rộng hơn để quần, hông không xuyên qua áo khi chạy
off=np.where(np.abs(P[si,0])>.2,OFF*1.6,OFF+ramp*.006)
disp=-bn*np.clip(d-off,0,None)[:,None]
# hàn đỉnh trùng vị trí (đường may UV) để di chuyển giống nhau
key=np.round(P[si]*1e4).astype(np.int64);_,inv=np.unique(key,axis=0,return_inverse=True);inv=inv.ravel()
def weld(x):
  acc=np.zeros((inv.max()+1,3));cnt=np.zeros(inv.max()+1);np.add.at(acc,inv,x);np.add.at(cnt,inv,1);return (acc/cnt[:,None])[inv]
disp=weld(disp)
# làm mượt độ dời theo các cạnh tam giác của áo
loc=-np.ones(len(P),int);loc[si]=np.arange(len(si))
tri=loc[I];tri=tri[(tri>=0).all(1)]
E2=np.concatenate([tri[:,[0,1]],tri[:,[1,2]],tri[:,[2,0]]]);E2=np.concatenate([E2,E2[:,::-1]])
for it in range(4):
  acc=np.zeros_like(disp);cnt=np.zeros(len(si));np.add.at(acc,E2[:,0],disp[E2[:,1]]);np.add.at(cnt,E2[:,0],1)
  nb=acc/np.maximum(cnt,1)[:,None];disp=weld(.5*disp+.5*nb)
print('moved',len(si),'max cm',np.linalg.norm(disp,axis=1).max()*100,'mean cm',np.linalg.norm(disp,axis=1).mean()*100)
P[si]+=disp
# lượt 2: kéo nốt phần còn xa (thân áo), không làm mượt để hông gọn
dist,nn=T.query(P[si],k=6);wt=1/(dist+1e-4);wt/=wt.sum(1,keepdims=True)
bp=(P[bi][nn]*wt[...,None]).sum(1);bn=(N[bi][nn]*wt[...,None]).sum(1);bn/=np.linalg.norm(bn,axis=1,keepdims=True)
d=((P[si]-bp)*bn).sum(1);d2=-bn*np.clip(d-off,0,None)[:,None];d2[np.abs(P[si,0])>.2]=0
P[si]+=weld(d2);print('lượt 2 max cm',np.linalg.norm(d2,axis=1).max()*100)
a=j['accessors'][A['POSITION']];bv=j['bufferViews'][a['bufferView']]
assert bv.get('byteStride',12)==12
o=bv.get('byteOffset',0)+a.get('byteOffset',0);raw=P.astype(np.float32).tobytes();v.bin[o:o+len(raw)]=raw
a['min']=P.min(0).astype(float).tolist();a['max']=P.max(0).astype(float).tolist()
hem=P[shirt,1].min()
tri=I.reshape(-1,3);hid=shorts[tri].all(1)&(P[tri][:,:,1].min(1)>hem+.005)
print('ẩn tam giác quần',hid.sum(),'mép áo',hem)
tri[hid]=tri[hid][:,:1]
ia=j['accessors'][p['indices']];ibv=j['bufferViews'][ia['bufferView']];io_=ibv.get('byteOffset',0)+ia.get('byteOffset',0)
dt={5123:np.uint16,5125:np.uint32}[ia['componentType']];rawi=tri.astype(dt).tobytes();v.bin[io_:io_+len(rawi)]=rawi
print(v.save(dst))
