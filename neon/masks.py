"""Bake unlit garment masks for the two source atlases. Requires NumPy, Pillow and SciPy."""
from pathlib import Path
import json,struct,io
import numpy as np
from scipy import ndimage as nd
from PIL import Image
root=Path(__file__).resolve().parent
def atlas(key):
    b=(root.parent/'site'/f'{key}.glb').read_bytes()
    n=struct.unpack_from('<I',b,12)[0]
    g=json.loads(b[20:20+n])
    def buf(id):
        v=g['bufferViews'][id]
        k=28+n+v.get('byteOffset',0)
        return b[k:k+v['byteLength']]
    def attr(id):
        a=g['accessors'][id]
        return np.frombuffer(buf(a['bufferView']),{5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']])
    albedo=g['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']
    tex=g['textures'][albedo]['extensions']['EXT_texture_webp']['source']
    img=np.array(Image.open(io.BytesIO(buf(g['images'][tex]['bufferView']))).convert('RGB'))
    mesh=g['meshes'][0]['primitives'][0]
    pos=attr(mesh['attributes']['POSITION']).reshape(-1,3)
    pos=pos/pos[:,1].max()
    uv=attr(mesh['attributes']['TEXCOORD_0']).reshape(-1,2)
    faces=attr(mesh['indices']).reshape(-1,3)
    return img,pos,uv,faces

def raster(pos,uv,faces,size):
    # Barycentric coordinates at texel centres, with margin for seam padding.
    points=np.zeros((size,size,3),'f')
    plane=uv*size-.5
    for tri in faces:
        a,b,c=plane[tri]
        lo=np.maximum(0,np.ceil(np.minimum(np.minimum(a,b),c)).astype(int))
        hi=np.minimum(size,np.maximum(np.maximum(a,b),c).astype(int)+1)
        if np.any(hi<=lo):continue
        u,v=b-a,c-a
        det=u[0]*v[1]-u[1]*v[0]
        if abs(det)<1.e-7:continue
        x=np.arange(lo[0],hi[0])-a[0]
        y=np.arange(lo[1],hi[1])[:,None]-a[1]
        p=(x*v[1]-y*v[0])/det
        q=(y*u[0]-x*u[1])/det
        ok=(p>=0)&(q>=0)&(p+q<=1)
        i,j=np.nonzero(ok)
        points[lo[1]+i,lo[0]+j]=np.stack([1-p[ok]-q[ok],p[ok],q[ok]],axis=1)@pos[tri]
    return points

def bake(key,p,img):
    r,g,b=img.astype('i').transpose(2,0,1)
    x,y,z=p.transpose(2,0,1)
    a=np.abs(x)
    valid=y>0
    if key=='moon':
        # The bindings are a warmer orange than the yellow jersey.
        top=(y>.596)&(y<.79)&(a<.083)&((g-b>46)&(r-g<84)|(r-g>68)&(g-b<53)&(r>b+70))
        top|=(a<.061)&(y>.618)&(y<.713)&(g-b>33)
        top&=~((z<-.05)&(y>.70))
        bottom=(y>.407)&(y<.602)&(a<.123)&(r<147)&(r-b<21)
    else:
        top=(y>.465)&(y<.799)&(a<.174)&((r-g>60)&(g-b>31)|(a<.09)&(y<.745)&(y>.5))
        top|=(y>.49)&(y<.57)&(a<.106)&(r-g>53)
        top|=(y>.68)&(y<.751)&(a>.061)&(a<.14)&(r-g>40)&(g-b>23)
        top|=(y>.60)&(y<.71)&(a>.093)&(a<.165)&(r-g>48)&(g-b>51)
        top&=~((y<.625)&(a>.107))
        bottom=(y>.303)&(y<.517)&(a<.129)&(r-b<35)&~top
        bottom|=(a<.099)&(y>.363)&(y<.5)&~top
    pad=nd.distance_transform_edt(~valid,return_distances=False,return_indices=True)
    def smooth(region):
        m=region[tuple(pad)]
        m=nd.binary_closing(m,iterations=4)
        m=nd.binary_opening(m,iterations=3)
        return m
    top=smooth(top)
    bottom=smooth(bottom)&~top
    # Limit bleed to the edges of UV islands.
    keep=nd.binary_dilation(valid,iterations=10)
    channels=np.stack([top&keep,bottom&keep,np.zeros_like(top)],axis=-1)
    mask=Image.fromarray(channels.astype('uint8')*255).resize((512,512),Image.Resampling.BOX)
    mask.save(root/f'{key}.mask.png',optimize=True)
if __name__=='__main__':
    for key in ['moon','su']:
        img,pos,uv,f=atlas(key)
        bake(key,raster(pos,uv,f,len(img)),img)
