# xóa vệt mờ thừa ở gấu quần bản nam Bình Minh Hồ Tây
import numpy as np,cv2
from PIL import Image
p='mon/ao-binh-minh-ho-tay-nam.png';a=np.asarray(Image.open(p)).copy();x0,x1,y0,y1=350,392,602,684
o=a[y0:y1,x0:x1,:3];m=cv2.medianBlur(o,21);k=((o.astype(int)-m).mean(-1)>4).astype(np.uint8);k=cv2.dilate(k,np.ones((3,3),np.uint8))*((o.astype(int)-m).mean(-1)>-3)
a[y0:y1,x0:x1,:3]=np.where(k[...,None]>0,m,o);Image.fromarray(a).save(p)
Image.fromarray(a).crop((250,480,440,712)).resize((760,928)).save('soi.png')
