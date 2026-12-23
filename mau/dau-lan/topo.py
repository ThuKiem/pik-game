import json,struct,sys,os
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def load(p):
    b=open(p,'rb').read();L=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+L]);return j,b[28+L:]
def acc(j,B,i):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];t=CT[a['componentType']];n=NC[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);st=v.get('byteStride')
    sz=np.dtype(t).itemsize*n
    if st and st!=sz:
        r=np.lib.stride_tricks.as_strided(np.frombuffer(B,np.uint8,offset=o,count=st*(a['count']-1)+sz),(a['count'],sz),(st,1)).copy();x=r.reshape(-1).view(t).reshape(a['count'],n)
    else:x=np.frombuffer(B,t,a['count']*n,o).reshape(a['count'],n)
    x=x.astype(np.float64)
    if a.get('normalized'):x/=np.iinfo(t).max
    return x
def comps(n,tri):
    e=np.concatenate([tri[:,[0,1]],tri[:,[1,2]]]);return connected_components(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(n,n)),directed=False)
import re
root=sys.argv[1]
for f in sys.argv[2:]:
    j,B=load(os.path.join(root,f));print('==',f,'samplers',j.get('samplers'))
    for m in j['meshes']:
        for p in m['primitives']:
            P=acc(j,B,p['attributes']['POSITION']);uv=acc(j,B,p['attributes']['TEXCOORD_0']);T=acc(j,B,p['indices'])[:,0].astype(int).reshape(-1,3)
            J=acc(j,B,p['attributes']['JOINTS_0']).astype(int);W=acc(j,B,p['attributes']['WEIGHTS_0'])
            nu,lab=comps(len(P),T);used=np.unique(T);nuv=len(np.unique(lab[used]))
            q=np.round((P-P.min(0))/(np.ptp(P,0).max())*20000).astype(int);u,inv=np.unique(q,axis=0,return_inverse=True);inv=inv.reshape(-1);Tw=inv[T]
            ng,lg=comps(len(u),Tw);tc=np.bincount(lg[Tw[:,0]],minlength=ng);tc=np.sort(tc[tc>0])[::-1]
            e=np.sort(np.concatenate([Tw[:,[0,1]],Tw[:,[1,2]],Tw[:,[2,0]]]),1);_,c=np.unique(e,axis=0,return_counts=True);
            sk=j['skins'][next(n['skin'] for n in j['nodes'] if n.get('mesh')==j['meshes'].index(m))];names=[j['nodes'][k].get('name','') for k in sk['joints']]
            dom=J[np.arange(len(J)),W.argmax(1)];reg={}
            for t in T:
                n=names[dom[t[0]]];
                r='toc/dau' if re.search('Hair|Head|Neck|Eye',n) else 'ban tay' if re.search('Hand|Thumb|Index|Middle|Ring|Little|Pinky',n) else 'ban chan' if re.search('Foot|Toe',n) else 'than/tay/chan'
                if 'Hair' in n:r='toc (xuong toc)'
                reg[r]=reg.get(r,0)+1
            # texel use: UV area
            a=uv[T];ar=abs((a[:,1,0]-a[:,0,0])*(a[:,2,1]-a[:,0,1])-(a[:,2,0]-a[:,0,0])*(a[:,1,1]-a[:,0,1])).sum()/2
            print(' prim tri',len(T),'dao UV',nuv,'khoi hinh roi',len(tc),tc[:6],'canh ho',(c==1).sum(),'canh >2',(c>2).sum(),'UV dung %.0f%%'%(ar*100),reg)
