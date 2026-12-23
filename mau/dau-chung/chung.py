"""Hàm dùng chung: đọc GLB, dựng ảnh vuông góc, khớp ba tranh (trước, trái, sau) vào khối đầu."""
import json,struct,io
import numpy as np,cv2,numba as nb
from PIL import Image
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def load(p):b=open(p,'rb').read();L=struct.unpack('<I',b[12:16])[0];return json.loads(b[20:20+L]),b[28+L:]
def acc(j,B,i):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];t=CT[a['componentType']];n=NC[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);sz=np.dtype(t).itemsize*n;st=v.get('byteStride') or sz
    x=np.lib.stride_tricks.as_strided(np.frombuffer(B,np.uint8,offset=o,count=st*(a['count']-1)+sz),(a['count'],sz),(st,1)).copy().reshape(-1).view(t).reshape(a['count'],n).astype(np.float64)
    return x/np.iinfo(t).max if a.get('normalized') else x
def anh(j,B,t):
    t=j['textures'][t];s=t.get('extensions',{}).get('EXT_texture_webp',{}).get('source',t.get('source'));v=j['bufferViews'][j['images'][s]['bufferView']];o=v.get('byteOffset',0);return np.asarray(Image.open(io.BytesIO(B[o:o+v['byteLength']])).convert('RGB'))
def ss(x):x=np.clip(x,0,1);return x*x*(3-2*x)
def samp(T,uv):H,Wd=T.shape[:2];return T[np.clip((uv[...,1]%1*H).astype(int),0,H-1),np.clip((uv[...,0]%1*Wd).astype(int),0,Wd-1)].astype(float)
def weld(P,s=8e4):return np.unique(np.round((P-P.min(0))*s).astype(int),axis=0,return_inverse=True)[1].reshape(-1)
def edges(F):return np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]])
def manh(P,F):iv=weld(P);f=iv[F];n=iv.max()+1;return connected_components(coo_matrix((np.ones(2*len(f)),(np.r_[f[:,0],f[:,1]],np.r_[f[:,1],f[:,2]])),(n,n)),False)[1][f[:,0]]
def gom(V,F):u=np.unique(F);m=-np.ones(len(V),int);m[u]=np.arange(len(u));return V[u],m[F]
def pmat(P,F,chuan=True):
    n=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]);return n/np.linalg.norm(n,axis=1,keepdims=True).clip(1e-12) if chuan else n
def ptmin(P,F,lap=1,chi=None):
    iv=weld(P,4e4);n_=np.zeros((iv.max()+1,3));fn=pmat(P,F,False);f=iv[F]
    for i in range(3):np.add.at(n_,f[:,i],fn)
    n_/=np.linalg.norm(n_,axis=1,keepdims=True).clip(1e-12);ed=edges(f)
    if chi is not None:ok=np.zeros(len(n_),bool);ok[iv]=chi;ed=ed[ok[ed].all(1)]
    for _ in range(lap-1):
        m=n_.copy();np.add.at(m,ed[:,0],n_[ed[:,1]]);np.add.at(m,ed[:,1],n_[ed[:,0]]);n_=m/np.linalg.norm(m,axis=1,keepdims=True).clip(1e-12)
    return n_[iv]
@nb.njit(cache=True)
def _ras(x,y,z,F,H,W,zb,fid,l1b,l2b):
    for k in range(len(F)):
        a,b,c=F[k];x0=max(int(np.floor(min(x[a],x[b],x[c]))),0);x1=min(int(np.ceil(max(x[a],x[b],x[c]))),W-1);y0=max(int(np.floor(min(y[a],y[b],y[c]))),0);y1=min(int(np.ceil(max(y[a],y[b],y[c]))),H-1)
        d=(x[b]-x[a])*(y[c]-y[a])-(x[c]-x[a])*(y[b]-y[a])
        if abs(d)<1e-9:continue
        for i in range(y0,y1+1):
            for j in range(x0,x1+1):
                gx=j+.5;gy=i+.5;l1=((gx-x[a])*(y[c]-y[a])-(x[c]-x[a])*(gy-y[a]))/d;l2=((x[b]-x[a])*(gy-y[a])-(gx-x[a])*(y[b]-y[a]))/d;l0=1-l1-l2
                if l0<-1e-9 or l1<-1e-9 or l2<-1e-9:continue
                zz=l0*z[a]+l1*z[b]+l2*z[c]
                if zz>zb[i,j]:zb[i,j]=zz;fid[i,j]=k;l1b[i,j]=l1;l2b[i,j]=l2
Q,X0,Y1,N=1000.,-.575,1.075,1150          # ảnh khớp: 1000 điểm trên một đơn vị đầu
GOC={'truoc':(0,1,2,1),'trai':(2,-1,0,1),'phai':(2,1,0,-1),'sau':(0,-1,2,-1)}
def chieu(P,g):i,s,k,t=GOC[g];return P[...,i]*s,P[...,k]*t                # (ngang, sâu)
def diem(P,g):h,_=chieu(P,g);return np.stack([(h-X0)*Q,(Y1-P[...,1])*Q],-1)   # tọa độ điểm ảnh
def ras(P,F,g,n=N):
    h,s=chieu(P,g);zb=np.full((n,n),-1e9);fid=-np.ones((n,n),np.int64);l1=np.zeros((n,n));l2=np.zeros((n,n));_ras((h-X0)*Q,(Y1-P[:,1])*Q,s,F.astype(np.int64),n,n,zb,fid,l1,l2);return zb,fid,l1,l2
def noi(at,F,fid,l1,l2):
    m=fid>=0;o=np.zeros(fid.shape+at.shape[1:]);t=F[fid[m]];a,b=l1[m][:,None],l2[m][:,None];o[m]=at[t[:,0]]*(1-a-b)+at[t[:,1]]*a+at[t[:,2]]*b;return o
