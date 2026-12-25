"""doco.py <mã>: in mặt cắt cổ của thân ở vài độ cao (để chọn Yc, zf, zb)"""
import sys;sys.path.insert(0,'dau-chung')
from chung import *
import trimesh
j,B=load(f'/home/claude/nv/{sys.argv[1]}/goc.glb');p=j['meshes'][0]['primitives'][0];A=p['attributes'];P=acc(j,B,A['POSITION']);U=acc(j,B,A['TEXCOORD_0']);F=acc(j,B,p['indices'])[:,0].astype(int).reshape(-1,3);T=anh(j,B,0);ms=trimesh.Trimesh(P,F,process=False)
for y in np.arange(float(sys.argv[2]),float(sys.argv[3]),.006):
    o=[]
    for d in((0,0,1),(0,0,-1),(1,0,0),(-1,0,0)):
        zc=float(sys.argv[4]) if len(sys.argv)>4 else -.02
        loc,ir,it=ms.ray.intersects_location(np.array([[0.002,y,zc]]),np.array([d],float),multiple_hits=True)
        if len(loc):
            k=np.argsort(np.linalg.norm(loc-[0.002,y,zc],axis=1));o.append(' '.join('%.3f%s'%(loc[i][2 if d[2] else 0],tuple(samp(T,U[F[it[i]]].mean(0)[None])[0].astype(int))) for i in k[:2]))
        else:o.append('-')
    print('%.3f'%y,'| trước',o[0],'| sau',o[1],'| trái',o[2])
