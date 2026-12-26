# Tranh 2D của nhân vật ẩn: từ tranh mẫu Trung duyệt (tranh/*, Gemini) ra site/an/full, cards, av. Camille (chọn được từ 26/12/2026) ra thẳng site/full, cards, av.
# Chạy ở gốc repo: python3 mau/nhan-vat-an/tranh.py [mã ...]
#   1. làm sạch nền trắng   2. src/tach_vung_ao.py tách nền và mặt nạ áo, quần, giày   3. cắt thẻ 320 và hình đại diện 192
import subprocess,sys,tempfile
from pathlib import Path
import cv2,numpy as np
from PIL import Image
CHON=sys.argv[1:] or ['serene','ren','marcus','luiza','camille','camille-ck']   # ghi mã để chỉ dựng lại người đó
D=Path(__file__).parent;R=D.parent.parent;OUT=str(R/'site/an');ra=lambda k:str(R/'site') if k=='camille' else OUT

def nen(TAM):
    F={'camille-ck':'camille-ck.jpg'}
    for k,f in F.items():
        if k not in CHON:continue
        a=cv2.imread(str(D/'tranh'/f));mn=a.min(2);C=a.max(2)-mn
        if a.shape[0]<2000:a=cv2.resize(a,None,fx=2,fy=2,interpolation=cv2.INTER_CUBIC);mn=a.min(2)
        w=(mn>=236).astype(np.uint8);n,l,s,_=cv2.connectedComponentsWithStats(w,connectivity=4)
        b=set(np.unique(np.r_[l[0],l[-1],l[:,0],l[:,-1]]))-{0};H,W=mn.shape
        out=np.isin(l,list(b));print(k,a.shape)
        for i in range(1,n):
            if i in b or s[i,4]<120:continue
            m=l==i
            tay=s[i,4]<600 and 900<s[i,1]*2109/a.shape[0]<1350 and s[i,0]>400      # khe hở trong bàn tay trái
            if min(np.median(a[m],0))>=(248 if s[i,4]>=600 or tay else 251):out|=m
        out=cv2.dilate(out.astype(np.uint8),np.ones((3,3)))*(mn>225)>0;a[out]=255;cv2.imwrite(f'{TAM}/{k}.png',a)

def the():
    # tâm mặt x, đỉnh đầu y, cỡ khung thẻ, cỡ khung hình đại diện, tính theo tranh cao 1200
    T={'serene':(332,2,356,262),'ren':(323,2,370,270),'marcus':(340,2,392,286),'luiza':(332,2,392,296),'camille':(293,2,356,258),'camille-ck':(206,2,356,258)}
    nen=(233,236,244)
    for k,(cx,y,c,v) in T.items():
        if k not in CHON:continue
        a=Image.open(f'{ra(k)}/full/{k}.webp').convert('RGBA');z=a.height/1200;cx,y,c,v=[round(q*z) for q in(cx,y,c,v)]
        for ten,co,cb,ep in (('cards',c,320,.075),('av',v,192,.05)):
            k0=Image.new('RGBA',(co*2,co*2),nen+(255,));x0=cx-co//2;y0=y-int(co*ep)
            k1=Image.new('RGBA',a.size,nen+(255,));k1.alpha_composite(a)
            im=Image.new('RGB',(co,co),nen);im.paste(k1.convert('RGB'),(-x0,-y0));im=im.resize((cb,cb),Image.LANCZOS)
            if ten=='cards':im.save(f'{ra(k)}/cards/{k}.jpg',quality=88,optimize=True)
            else:im.save(f'{ra(k)}/av/{k}.png',optimize=True)

BON=[k for k in CHON if k in('serene','ren','marcus','luiza')]
if 'camille-ck' in CHON:
    with tempfile.TemporaryDirectory() as t:nen(t);subprocess.run([sys.executable,str(R/'src/tach_vung_ao.py'),t,OUT+'/full','camille-ck'],check=True)
if 'camille' in CHON:subprocess.run([sys.executable,str(D/'camille.py')],cwd=R,check=True)   # tranh to và nét hơn, tách riêng
if BON:subprocess.run([sys.executable,str(D/'bon.py'),*BON],cwd=R,check=True)   # như Camille: tranh cao 1800 cho Serene, Ren, Marcus, Luiza
the()
