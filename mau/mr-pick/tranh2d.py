"""Tranh toàn thân Mr.Pick cho sảnh, Tủ đồ, Cửa hàng: python3 mau/mr-pick/tranh2d.py (chạy tại gốc kho, sau tach-nen.py).
Từ toan-than.webp (mẫu 09 đã tách nền) ghi site/an/full/mrpick.webp, mặt nạ mrpick-m.png, ảnh đại diện site/av, thẻ site/cards; in số đo để dán vào mã:
fit và faces (portrait-paddle.mjs), truc, anchors (portrait-205.mjs), --tam, --de (sport-man-con.css). Bản đồ giày: chạy tiếp python3 scripts/tach-phan-giay.py.
Mặt nạ: đỏ 85 áo, 170 quần, 255 giày, 42 sóng trắng và sọc cổ áo (lục = độ sáng, lam = phần trắng); với 85, 170, 255: lục = độ phủ, lam = 128 + độ sáng tối."""
import re,json
import numpy as np,cv2
from PIL import Image
from scipy.ndimage import label,binary_dilation,distance_transform_edt,map_coordinates
from scipy.optimize import least_squares
GOC=Image.open('mau/mr-pick/toan-than.webp').convert('RGBA');a=np.array(GOC);ys,xs=np.nonzero(a[...,3]>40);x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1;H=1200;k=1184/(y1-y0);W=round((x1-x0)*k)+16
p=a.astype(np.float32);p[...,:3]*=p[...,3:]/255;q=np.stack([np.asarray(Image.fromarray(p[...,i].round().astype(np.uint8)).crop((x0,y0,x1,y1)).resize((W-16,1184),Image.LANCZOS)) for i in range(4)],-1).astype(np.float32);q[...,:3]=(q[...,:3]*255/q[...,3:].clip(1)).clip(0,255)
A=np.zeros((H,W,4),np.uint8);A[8:1192,8:W-8]=q.round();Image.fromarray(A).save('site/an/full/mrpick.webp',quality=92,method=6);A=np.asarray(Image.open('site/an/full/mrpick.webp').convert('RGBA'))
C=A[...,:3].astype(np.float32);L=C.mean(2);al=A[...,3]>60;r,g,b=C[...,0],C[...,1],C[...,2]
def vung(pts,z=1.,o=(0,0)):v=np.zeros((H,W),np.uint8);cv2.fillPoly(v,[np.round(((np.array(pts,float)/z+o-[x0,y0])*k+8)*16).astype(np.int32)],1,cv2.LINE_8,4);return v>0
def mang(v,n):t,_=label(v);z=np.bincount(t.ravel());z[0]=0;return np.isin(t,np.flatnonzero(z>=n))
VAI=vung([(440,286),(474,290),(484,312),(580,312),(588,290),(622,286),(785,420),(785,614),(690,612),(712,800),(745,930),(752,1258),(308,1258),(314,1100),(350,935),(366,830),(390,770),(364,640),(240,608),(262,420)])&al
G1=vung([(166,122),(190,112),(195,96),(215,80),(250,75),(300,84),(326,105),(334,140),(352,162),(354,112),(375,112),(388,150),(390,280),(400,310),(398,370),(350,406),(312,420),(300,485),(250,512),(180,520),(100,512),(36,485),(20,440),(30,400),(76,310),(118,250),(122,200),(118,170),(145,142)],2,(180,1740))
G2=vung([(780,78),(799,72),(797,110),(805,135),(830,146),(878,134),(886,100),(898,66),(930,44),(970,40),(1004,56),(1014,96),(1076,128),(1088,170),(1136,250),(1196,308),(1250,358),(1270,380),(1268,446),(1200,466),(1100,463),(1000,443),(940,413),(860,388),(780,378),(724,345),(718,300),(738,250),(742,180),(756,96)],2,(180,1740))
GIAY=(G1|G2)&al&~((r-b>30)&(r>120))
da=(r-b>34)&(r>95);luc=(g-r>18)&(b-g<10)&(L>26);nau=(b-g>7)&(L>26)&(L<100);trang=(C.min(2)>120)&(C.max(2)-C.min(2)<46)&~da;nhat=(g-r>18)&(L>112)
ao=mang(VAI&(luc|trang|nhat)&~da,60);quan=mang(VAI&nau&~ao,60);dd=VAI&da
kho=VAI&~da&~ao&~quan;d=np.stack([distance_transform_edt(~v) for v in(ao,quan,dd)]);gan=d.argmin(0);ao|=kho&(gan==0)&(d[0]<7);quan|=kho&(gan==1)&(d[1]<7);vien_da=kho&(gan==2)      # nét mực theo mảng gần nhất
ao|=vien_da&(d[0]<3.2);quan|=vien_da&~ao&(d[1]<3.2)
R=np.zeros((H,W),np.uint8);Gm=np.zeros((H,W),np.uint8);B=np.full((H,W),128,np.float32)
R[ao]=85;Gm[ao]=255;B[ao]=np.interp(L[ao],[0,8,20,36,55,79,96,120],[10,18,36,66,98,128,138,150])
w=np.clip(1-(g-r)/77,0,1);V=np.where(w>.05,(r-(1-w)*30)/w.clip(.05),240);song=ao&(L>104)&(w>.12);song=mang(song,6);song|=ao&binary_dilation(song,iterations=1)&(L>88)&(w>.10)
R[song]=42;Gm[song]=np.clip(V,150,250)[song].round();B[song]=(255*w)[song].round()
# quanh sóng, sọc cổ và mảng xanh nhạt của sóng: bóng lấy từ vải xung quanh, để mặc bộ không còn in hình sóng
yy_=np.arange(H)[:,None]>395;sat=ao&~song&(binary_dilation(song,iterations=4)|binary_dilation(song,iterations=9)&yy_|mang(ao&nhat,12))&(distance_transform_edt(VAI&~da)>3);ng=ao&~binary_dilation(song|sat,iterations=2)&(L>45);ix=distance_transform_edt(~ng,return_distances=False,return_indices=True);nen=cv2.GaussianBlur(B[ix[0],ix[1]],(0,0),3);B[sat]=nen[sat]
R[quan]=170;Gm[quan]=255;B[quan]=np.interp(L[quan],[0,8,18,28,40,54,66,85],[8,16,30,68,98,128,140,150])
R[GIAY]=255;Gm[GIAY]=255;B[GIAY]=np.clip(128+.42*(L[GIAY]-np.percentile(L[GIAY],62)),40,146);Gm[R==0]=0;B[R==0]=128
Image.fromarray(np.dstack([R,Gm,B.round().clip(0,255).astype(np.uint8)])).save('site/an/full/mrpick-m.png',optimize=True);print('ảnh',W,H,{int(z):int((R==z).sum()) for z in(42,85,170,255)})
# ---- vợt: phép đổi tọa độ để viền vợt trong tranh trùng viền mẫu (rim) của portrait-paddle.mjs
M=open('site/portrait-paddle.mjs',encoding='utf8').read();rim=np.array(json.loads(re.search(r'const rim=(\[.*?\])',M).group(1)),float);face=np.array(json.loads(re.search(r'const face=(\[.*?\])',M).group(1)),float)
PV=[(20,1360),(30,1290),(100,1150),(200,1112),(212,1120),(246,1134),(262,1165),(285,1215),(280,1260),(222,1420),(170,1455),(90,1430)];v=vung(PV)&al;ct=max(cv2.findContours(v.astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0],key=len)[:,0].astype(float)+.5
co=(np.array([[200,1112],[246,1134]],float)-[x0,y0])*k+8;nga=co[1]-co[0];ct=ct[(ct-co[0])@np.array([-nga[1],nga[0]])/np.hypot(*nga)>9]
at=lambda ls,t:np.interp((t/(2*np.pi)%1)*48,np.arange(49),np.r_[ls,ls[0]])
def lech(x):u=x[0]*ct[:,0]+x[1]*ct[:,1]+x[2];v=x[3]*ct[:,0]+x[4]*ct[:,1]+x[5];return np.hypot(u,v)-at(rim,np.arctan2(v,u))
c=ct.mean(0);best=min((least_squares(lech,[s_*np.cos(t),-s_*np.sin(t),-s_*(np.cos(t)*c[0]-np.sin(t)*c[1]),s_*np.sin(t),s_*np.cos(t),-s_*(np.sin(t)*c[0]+np.cos(t)*c[1])],loss='soft_l1',f_scale=4) for t in np.radians([-30,-20,-10,0,10,20,30]) for s_ in(1.9,2.2,2.5)),key=lambda o:o.cost);f=best.x;print('vợt lệch viền (đơn vị mẫu) p50, p95',np.percentile(abs(lech(f)),[50,95]).round(1),'góc',np.degrees(np.arctan2(f[3],f[0])).round(1))
bx=ct.min(0).astype(int),ct.max(0).astype(int)+1;yy,xx=np.mgrid[bx[0][1]:bx[1][1],bx[0][0]:bx[1][0]]+.5;s=np.s_[bx[0][1]:bx[1][1],bx[0][0]:bx[1][0]];u=f[0]*xx+f[1]*yy+f[2];v=f[3]*xx+f[4]*yy+f[5];Rr=np.hypot(u,v);t=np.arctan2(v,u);vv=(Rr>at(face,t)+6)&(Rr<at(rim,t)-6)&al[s];lv=L[s][vv];print('mrpick:['+','.join(str(round(float(z),4)) for z in f)+',%d,%d]'%(np.percentile(lv,8),np.percentile(lv,70)))
# khung vợt mỏng hơn mẫu: mép trong đo theo vệt sáng trên khung, 48 hướng, dán vào faces.mrpick
N=np.linalg.inv([[f[0],f[1]],[f[3],f[4]]]);mat=[]
for i in range(48):
    t=i*2*np.pi/48;R_=np.arange(rim[i]-5,rim[i]-34,-.5);q_=N@np.array([np.cos(t)*R_-f[2],np.sin(t)*R_-f[5]])-.5;v=map_coordinates(L,q_[::-1],order=1);z=map_coordinates(g-r,q_[::-1],order=1);v=np.where(z>25,0,v);mat.append(R_[v.argmax()]-7 if v.max()>78 and not 40<=i<=43 else np.nan)
mat=np.array(mat)-rim;ok=~np.isnan(mat);mat=np.interp(np.arange(-48,96),np.flatnonzero(np.tile(ok,3))-48,np.tile(mat[ok],3));mat=np.median([np.roll(mat,j) for j in range(-2,3)],0)[48:96];mat=mat+rim;mat[40:44]=face[40:44];print('faces.mrpick:['+','.join(str(round(float(z))) for z in mat)+']')
# ---- ảnh đại diện (site/av) và thẻ chọn người (site/cards), cắt từ tranh gốc cỡ lớn, cùng khung với tám người kia
def cat(cx,y0,c,nen,sz):
    t=Image.new('RGBA',(GOC.width+800,GOC.height+800),nen+(255,));t.alpha_composite(GOC,(400,400));return t.convert('RGB').crop((cx-c//2+400,y0+400,cx+c//2+400,y0+c+400)).resize((sz,sz),Image.LANCZOS)
cat(520,4,352,(230,237,245),192).save('site/an/av/mrpick.png');cat(520,-6,430,(235,236,241),320).save('site/an/cards/mrpick.jpg',quality=90)
# ---- số đo cho Tủ đồ và sảnh
def bien(a_,b_,c_,d_):v=al[c_:d_,a_:b_];q=np.nonzero(v.any(0))[0];z=np.nonzero(v.any(1))[0];return(a_+q[0])/W,(a_+q[-1]+1)/W,(c_+z[-1]+1)/H
giua=int(((180+280)-x0)*k+8);t_=bien(0,giua,1080,H),bien(giua,W,1080,H);print('--de:',*(round(v,3) for v in(t_[0][0],t_[0][1],t_[0][2],t_[1][0],t_[1][1],t_[1][2])),'--tam',round((t_[0][0]+t_[0][1]+t_[1][0]+t_[1][1])/4,3))
tr=lambda X,Y:(((X-x0)*k+8)/W,((Y-y0)*k+8)/H);print('đầu, eo, hai chân theo bề ngang',[round(tr(X,0)[0],3) for X in(520,545)],'vợt, tay trái, tay phải, ngực (lưới 250x320)',[tuple(round(v*s) for v,s in zip(tr(*P_),(250,320))) for P_ in((155,1290),(245,925),(870,690),(560,560))])
