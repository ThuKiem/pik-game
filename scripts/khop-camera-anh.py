# python3 scripts/khop-camera-anh.py IW IH hangChanTroi hangVachGan hangVachXa rongGan rongXa [hangVachBepGan]  -> camera ảnh mẫu: cao h, z, cúi pitch, góc nhìn dọc fov
import math,sys,itertools
L=13.41;W=6.1
a=list(map(float,sys.argv[1:]))
IW,IH,hy,ny,fy,nw,fw=a[:7]; ky=a[7] if len(a)>7 else None
def proj(p,h,zc,th,fov):
    x,y,z=p; dz=zc-z; dy=y-h; c,s=math.cos(th),math.sin(th)
    fwd=dz*c-dy*s; up=dy*c+dz*s; t=math.tan(fov/2)
    return IW/2+x/fwd/t*IH/2, IH/2-up/fwd/t*IH/2
def res(v):
    h,zc,thd,fd=v; th,fov=math.radians(thd),math.radians(fd)
    r=[proj((0,0,-1e6),h,zc,th,fov)[1]-hy, proj((0,0,L/2),h,zc,th,fov)[1]-ny, proj((0,0,-L/2),h,zc,th,fov)[1]-fy,
       proj((W/2,0,L/2),h,zc,th,fov)[0]*2-IW-nw, proj((W/2,0,-L/2),h,zc,th,fov)[0]*2-IW-fw]
    if ky is not None: r.append(proj((0,0,2.13),h,zc,th,fov)[1]-ky)
    return r
def err(v):
    try: return sum(x*x for x in res(v))
    except ZeroDivisionError: return 1e18
lo=[.5,8,0,10];hi=[12,40,30,70]
best=None
for it in range(8):
  axes=[[lo[i]+(hi[i]-lo[i])*k/12 for k in range(13)] for i in range(4)]
  for v in itertools.product(*axes):
    if v[1]<=L/2+.5: continue
    e=err(v)
    if best is None or e<best[0]: best=(e,v)
  v=best[1]; span=[(hi[i]-lo[i])/6 for i in range(4)]
  lo=[v[i]-span[i] for i in range(4)]; hi=[v[i]+span[i] for i in range(4)]
e,v=best
print(f"err={e:.0f} h={v[0]:.2f} z={v[1]:.2f} pitch={v[2]:.2f} fov={v[3]:.2f}", [round(x,1) for x in res(v)])
