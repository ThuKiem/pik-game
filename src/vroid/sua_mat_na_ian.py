# Dọn mặt nạ đổi màu ảnh Ian (site/full/ian-m.png): mỗi vùng chỉ giữ mảng lớn,
# bỏ khe nền trắng giữa tóc và vai (bị tính là áo), cán vợt và đồng hồ (bị tính là váy).
# Chạy: python3 src/vroid/sua_mat_na_ian.py site/full/ian-m.png
import sys
import numpy as np
from PIL import Image
from PIL import ImageDraw, ImageFilter
def parts(sel):
    mm=Image.fromarray(sel.astype(np.uint8)*255).copy();out=[]
    while True:
        ys,xs=np.nonzero(np.asarray(mm)==255)
        if len(ys)==0:return out
        ImageDraw.floodfill(mm,(int(xs[0]),int(ys[0])),100);arr=np.asarray(mm);reg=arr==100;out.append(reg)
        mm=Image.fromarray(np.where(reg,50,arr).astype(np.uint8)).copy()
p=sys.argv[1];m=np.array(Image.open(p).convert('RGB'))
R_={85:4,170:8,255:4}   # bán kính mòn theo vùng (váy cần lớn hơn để tách cán vợt)
for z in (85,170,255):
    sel=(m[...,0]==z)&(m[...,1]>0)
    # mòn 4px để cắt các cầu nối mảnh (khe trắng dính vai áo, cán vợt dính mép váy) rồi nới lại
    er=np.asarray(Image.fromarray(sel.astype(np.uint8)*255).filter(ImageFilter.MinFilter(R_[z]*2+1)))>0
    ps=parts(er)
    if not ps:continue
    big=max(r.sum() for r in ps);keep=np.zeros_like(sel)
    for r in ps:
        if r.sum()>=.2*big:keep|=r
    keep=(np.asarray(Image.fromarray(keep.astype(np.uint8)*255).filter(ImageFilter.MaxFilter(R_[z]*2+3)))>0)&sel
    drop=sel&~keep;m[drop]=[0,0,128];print(z,len(ps),'mảng, bỏ',int(drop.sum()),'điểm')
Image.fromarray(m).save(p,optimize=True)
# đầu cán vợt nhô trên tay trái dính liền mép váy: cắt theo đường mép trái của váy (ảnh 549x1200)
m=np.array(Image.open(p).convert('RGB'));ys,xs=np.mgrid[:m.shape[0],:m.shape[1]]
cut=(m[...,0]==170)&(ys>540)&(ys<700)&(xs<241-(ys-556)*.233-2);m[cut]=[0,0,128];print('cắt cán vợt',int(cut.sum()))
Image.fromarray(m).save(p,optimize=True)
