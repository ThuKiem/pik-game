# python3 scripts/diem-anh-ra-san.py sx sy [y] ...  -> điểm (x, z) ở độ cao y ứng với điểm ảnh (sx, sy) của ảnh rộng Hà Nội (camera trong khop-camera-anh.py)
import math,sys
IW,IH=2986,1280;h,zc,thd,fd=3.39,14.61,7.62,36.69
th,t=math.radians(thd),math.tan(math.radians(fd)/2)
cx,cy=IW/2,IH/2
F=(0,-math.sin(th),-math.cos(th));U=(0,math.cos(th),-math.sin(th))
def inv(sx,sy,y=0):
    a=(sx-cx)/cy*t; b=(cy-sy)/cy*t
    d=(a, U[1]*b+F[1], U[2]*b+F[2])
    k=(y-h)/d[1]; return round(d[0]*k,2), round(zc+d[2]*k,2)
a=list(map(float,sys.argv[1:]))
while a:
    sx,sy,y=a[0],a[1],(a[2] if len(a)>2 else 0); print(sx,sy,y,inv(sx,sy,y)); a=a[3:]
