"""Tranh toàn thân Lynh cột tóc cho Tủ đồ, Cửa hàng: python3 mau/lynh/tranh2d.py (chạy tại gốc kho).
Từ mau/lynh/lynh-toan-than.webp (tranh gốc đã tách nền) ghi site/full/ian.webp và mặt nạ site/full/ian-m.png, in ra số đo để dán vào mã:
truc và anchors (portrait-205.mjs), fit (portrait-paddle.mjs). Bản đồ giày: chạy tiếp python3 scripts/tach-phan-giay.py.
Mặt nạ: đỏ 85 áo, 170 váy, 255 giày, 20 viền xanh đen của áo (chỉ đổi khi mặc bộ); lục = độ phủ; lam = 128 + độ sáng tối."""
import re,json
import numpy as np,cv2
from PIL import Image
from scipy.ndimage import label,binary_dilation,distance_transform_edt
from scipy.optimize import least_squares
a=np.array(Image.open('mau/lynh/lynh-toan-than.webp').convert('RGBA'));l,_=label(a[...,3]>40);s=np.bincount(l.ravel());s[0]=0;m=l==s.argmax();ys,xs=np.nonzero(m);a[~binary_dilation(m,iterations=3)]=0
x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1;k=1184/(y1-y0);W=round((x1-x0)*k)+16
p=a.astype(np.float32);p[...,:3]*=p[...,3:]/255;q=np.stack([np.asarray(Image.fromarray(p[...,i].round().astype(np.uint8)).crop((x0,y0,x1,y1)).resize((W-16,1184),Image.LANCZOS)) for i in range(4)],-1).astype(np.float32);q[...,:3]=(q[...,:3]*255/q[...,3:].clip(1)).clip(0,255)
A=np.zeros((1200,W,4),np.uint8);A[8:1192,8:W-8]=q.round();Image.fromarray(A).save('site/full/ian.webp',quality=92,method=6);A=np.asarray(Image.open('site/full/ian.webp').convert('RGBA'))
C=A[...,:3].astype(np.float32);L=C.mean(2);al=A[...,3]>60;r,g,b=C[...,0],C[...,1],C[...,2];da=(r-b>38)&(r>120);H=1200
def vung(pts):v=np.zeros((H,W),np.uint8);cv2.fillPoly(v,[np.round(np.array(pts)*16).astype(np.int32)],1,cv2.LINE_8,4);return v>0
def mang(v,n):t,k_=label(v);z=np.bincount(t.ravel());z[0]=0;return np.isin(t,np.flatnonzero(z>=n))
AO=vung([(198,346),(202,333),(224,264),(236,255),(280,238),(299,232),(303,234),(291,248),(293,262),(304,279),(318,270),(334,259),(349,247),(358,236),(355,231),(363,229),(374,236),(421,252),(434,268),(456,335),(461,350),(446,364),(442,352),(401,366),(394,372),(377,420),(384,455),(414,517),(384,532),(340,543),(300,545),(255,541),(208,523),(209,517),(214,500),(223,479),(230,462),(236.5,450),(236,441),(240.5,426),(241.5,414),(239.5,400),(237,385),(229,370),(228,362)])
VAY=vung([(209,521),(203,548),(195,578),(188,605),(183,625),(178,637),(195,650),(213,657),(217,661),(240,667),(290,672),(335,674),(380,667),(393,666),(437,649),(451,639),(449,610),(430,562),(413,514),(384,528),(340,538),(300,540),(255,536)])
G1=vung([(162,1180),(162,1130),(190,1113),(206,1095),(207,1085),(225,1076),(230,1066),(240,1064),(255,1070),(264,1080),(273,1083),(281,1088),(286,1084),(285,1074),(281,1065),(290,1066),(298,1093),(305,1125),(302,1136),(262,1152),(230,1170)])
G2=vung([(414,1192),(415,1160),(424,1135),(422,1110),(423,1090),(428,1082),(431,1097),(435,1084),(442,1079),(452,1078),(462,1080),(468,1085),(471,1096),(472,1080),(481,1094),(487,1130),(495,1160),(496,1192)])
GIAY=(G1|G2)&al&~da
trang=(L>125)&(C.max(2)-C.min(2)<48)&~da;xanh=(b-r>6)&(L>22)&(L<110)
GAU=[(208,517),(211,519.5),(220,525),(230,530),(240,533),(250,536),(270,539.7),(290,541.5),(300,541.8),(320,541),(340,539),(360,536),(380,531),(400,523.5),(413,515)];gau=np.interp(np.arange(W),*zip(*GAU))[None,:]-1;xanh_ao=(xanh|((L<120)&vung([(386,333),(394,341),(366,385),(353,385)])))&(np.arange(H)[:,None]<gau)
loi_ao=mang(AO&al&trang,30);vien=mang(AO&al&xanh_ao&~trang,40);loi_vay=mang(VAY&al&xanh&~(AO&(distance_transform_edt(~loi_ao)<3)),40);loi_vay&=~vien
kho=(AO|VAY)&al&~da&~loi_ao&~vien&~loi_vay                                  # nét mực và mép lẫn: theo mảng gần nhất
d=np.stack([distance_transform_edt(~v) for v in(loi_ao,vien,loi_vay)]);gan=d.argmin(0)
R=np.zeros((H,W),np.uint8);Gm=np.zeros((H,W),np.uint8);B=np.full((H,W),128,np.float32)
tr=(L>125)&(C.max(2)-C.min(2)<48)
ao=(AO&al&~da)&(loi_ao|(kho&(gan==0)&(d[0]<5)));v20=(AO&al&~da)&(vien|(kho&(gan==1)&(d[1]<3)));vay=(VAY&al&~da)&~ao&~v20&(loi_vay|kho&(d[2]<6))
R[ao]=85;Gm[ao]=255;B[ao]=np.minimum(.52*L[ao],128)
# dải chéo, đường sườn, logo: nét mực sát bên cũng bỏ, bóng lấy từ vải quanh đó. Cổ và gấu tay: giữ nét mực để ra dáng cổ áo
giu=vung([(270,225),(385,225),(385,240),(362,266),(300,300),(280,268)])|vung([(195,330),(232,340),(232,368),(195,352)])|vung([(388,352),(462,330),(466,352),(446,368),(388,376)])
vai=AO&al&~da;t1=v20&~giu;t2=v20&giu
def net(pts,day=2.2):v=np.zeros((H*8,W*8),np.uint8);cv2.polylines(v,[np.round(np.array(pts)*8).astype(np.int32)],False,255,round(day*8),cv2.LINE_AA);return cv2.resize(v,(W,H),interpolation=cv2.INTER_AREA)/255
nguon=ao&~binary_dilation(v20,iterations=5)&(L>150);ix=distance_transform_edt(~nguon,return_distances=False,return_indices=True);nen=cv2.GaussianBlur(B[ix[0],ix[1]],(0,0),3)
ria=distance_transform_edt(vai|(VAY&al))>3;quanh=binary_dilation(v20,iterations=3)&ao&ria;hut=np.sqrt(np.clip((L-55)/np.clip(2*nen-62,60,None),0,1))
R[quanh]=60;Gm[quanh]=(255*hut)[quanh].round();B[quanh]=nen[quanh]                                                    # vành lẫn màu quanh viền: 60, mặc bộ thì phủ kín
R[v20]=20;Gm[v20]=255;B[v20]=nen[v20];tr_=v20&vung([(443,351.5),(462,351),(458,358),(445,364)]);B[tr_]=70                   # 20: viền; mặt trong gấu tay
muc=np.zeros((H,W))
for n_ in([(389,302),(386.6,312),(386.3,321),(388.5,335),(391.5,350),(393.5,358),(394.5,367)],[(246,299),(240,308),(235,317),(231.5,326),(229,337),(227.6,350),(229,362)],   # thân và tay
 [(283,242),(280.5,251),(281,262),(286,275),(294,286.5),(303,294)],[(303,294),(316,287.5),(330,280),(344,268.5),(355,259),(366,247.5),(373.5,239)],                       # cổ, mép ngoài
 [(291.5,241),(291,252),(293,262),(298,273),(304.5,281.5),(320,272.3),(340,258.7),(350,249.7),(357,241),(360,236)],[(304.3,282),(303,294)],                              # cổ, mép trong
 [(394,356.5),(400,353.5),(410,350),(420,346),(430,342),(440,339.5),(453,337.5)],[(395,367.5),(400,365.7),(410,360.7),(420,356.7),(430,353.2),(440,350.2),(450,349.4),(459,349.6)],[(453,337),(459.3,349.6),(456,354.5),(446,361.5)],
 [(206,335.5),(213,340),(220,344),(227.5,347.7)],[(201,345),(206,349.7),(213,354.7),(220,358.6),(229,362)],[(206.5,334.5),(201,345)],GAU,[(246,438),(243.5,424),(241,408),(238.5,392),(237.5,385)]):muc=np.maximum(muc,net(n_))       # hai gấu tay
muc*=quanh|v20;B[vai]=(B-(B-26)*muc)[vai]
R[vay]=170;Gm[vay]=(255*(1-np.clip((L[vay]-80)/110,0,1))).astype(np.uint8);B[vay]=np.interp(L[vay],[0,8,16,26,36,58,75],[14,26,62,99,113,128,134])
vien_vay=np.clip(2.3-distance_transform_edt((VAY&al&~da)|vai),0,1)*.9*(Gm>200);B[vay]=(B-(B-22)*vien_vay)[vay]                 # viền ngoài váy: nét mực liền khi váy màu sáng
R[GIAY]=255;Gm[GIAY]=255;B[GIAY]=np.clip(128+.42*(L[GIAY]-np.percentile(L[GIAY],62)),40,146);Gm[R==0]=0;B[R==0]=128
Image.fromarray(np.dstack([R,Gm,B.round().clip(0,255).astype(np.uint8)])).save('site/full/ian-m.png',optimize=True);print('ảnh',W,H,{int(z):int((R==z).sum()) for z in(20,85,170,255)})
# ---- vợt: tìm phép đổi tọa độ để viền vợt trong tranh trùng viền mẫu (rim) của portrait-paddle.mjs
M=open('site/portrait-paddle.mjs',encoding='utf8').read();rim=np.array(json.loads(re.search(r'const rim=(\[.*?\])',M).group(1)),float);face=np.array(json.loads(re.search(r'const face=(\[.*?\])',M).group(1)),float)
V=vung([(4,640),(118,640),(128,648),(147,656),(150,660),(166,690),(170,830),(0,830)])&al;ct=max(cv2.findContours(V.astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0],key=len)[:,0].astype(float)+.5;ct=ct[~((ct[:,0]>112)&(ct[:,1]<664))]
at=lambda ls,t:np.interp((t/(2*np.pi)%1)*48,np.arange(49),np.r_[ls,ls[0]])
def lech(x):u=x[0]*ct[:,0]+x[1]*ct[:,1]+x[2];v=x[3]*ct[:,0]+x[4]*ct[:,1]+x[5];return np.hypot(u,v)-at(rim,np.arctan2(v,u))
c=ct.mean(0);best=min((least_squares(lech,[s_*np.cos(t),-s_*np.sin(t),-s_*(np.cos(t)*c[0]-np.sin(t)*c[1]),s_*np.sin(t),s_*np.cos(t),-s_*(np.sin(t)*c[0]+np.cos(t)*c[1])],loss='soft_l1',f_scale=4) for t in np.radians([-20,-10,0,10,20]) for s_ in(2.2,2.5)),key=lambda o:o.cost);f=best.x;print('vợt lệch viền (đơn vị mẫu) p50, p95',np.percentile(abs(lech(f)),[50,95]).round(1))
yy,xx=np.mgrid[640:825,0:172]+.5;u=f[0]*xx+f[1]*yy+f[2];v=f[3]*xx+f[4]*yy+f[5];Rr=np.hypot(u,v);t=np.arctan2(v,u);vv=(Rr>at(face,t)+6)&(Rr<at(rim,t)-6)&al[640:825,0:172];lv=L[640:825,0:172][vv];print('ian:['+','.join(str(round(float(z),4)) for z in f)+',%d,%d]'%(np.percentile(lv,8),np.percentile(lv,70)))

# khung vợt trong tranh này mỏng hơn mẫu: đo riêng mép trong (sau nét mực trong cùng) theo 48 hướng, dán vào faces.ian
from scipy.ndimage import map_coordinates
N=np.linalg.inv([[f[0],f[1]],[f[3],f[4]]]);mat=[]
for i in range(48):
    if 41<=i<=43:mat.append(face[i]);continue
    t=i*2*np.pi/48;R_=np.arange(rim[i]+20,face[i]-30,-.5);q_=N@np.array([np.cos(t)*R_-f[2],np.sin(t)*R_-f[5]])-.5;v=map_coordinates(L,q_[::-1],order=1);z=map_coordinates(A[...,3].astype(np.float32),q_[::-1],order=1)
    e=np.flatnonzero(z>128)[0];o=e+22+np.argmin(v[e+22:e+44]);mat.append(R_[o]-2.5)
mat=np.array(mat);giu_=mat[41:44].copy();mat=np.median([np.roll(mat,j) for j in(-1,0,1)],0)*.5+mat*.5;mat[41:44]=giu_;print('faces.ian:['+','.join(str(round(float(z))) for z in mat)+']')

# ảnh đại diện (site/av) và thẻ chọn người (site/cards), cắt từ tranh gốc cỡ lớn, cùng khung với bảy người kia
def cat(cx,y0,c,nen,sz):
    t=Image.new('RGBA',(GOC.width+800,GOC.height+800),nen+(255,));t.alpha_composite(GOC,(400,400))
    return t.convert('RGB').crop((cx-c//2+400,y0+400,cx+c//2+400,y0+c+400)).resize((sz,sz),Image.LANCZOS)
GOC=Image.open('mau/lynh/lynh-toan-than.webp').convert('RGBA')
cat(470,-20,420,(230,237,245),192).save('site/av/ian.png')
cat(480,-22,470,(235,236,241),320).save('site/cards/ian.jpg',quality=90)
