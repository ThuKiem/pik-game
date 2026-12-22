"""dan.py <nền.png> <ra.png> <ô trái|-> <ô phải|->  dán khán đài đã sửa (ô 1200x840, gốc y=412) vào tranh, mép mờ; tự canh lệch bằng ECC."""
import sys,cv2,numpy as np
B=cv2.imread(sys.argv[1]);o=B.astype(np.float32)
Y0=int(sys.argv[5]) if len(sys.argv)>5 else 412  # hàng trên cùng của ô cắt; 250 khi có ô lá che trên khán đài
VT=[(0,560),(130,560),(330,590),(470,560),(480,470),(560,432),(925,425),(940,530),(800,625),(775,705),(700,712),(600,705),(600,775),(505,832),(370,900),(110,1062),(0,1130)]
if Y0<412:VT=[(0,470),(250,430),(425,440),(440,380),(700,340),(860,350),(925,425),(940,530),(800,625),(775,705),(700,712),(600,705),(600,760),(505,832),(370,900),(110,1062),(0,1085)]
for tep,x0,lat in((sys.argv[3],0,False),(sys.argv[4],1861,True)):
    if tep=='-':continue
    t=cv2.imread(tep)[:,:,:3];h,w=t.shape[:2];n=B[Y0:Y0+h,x0:x0+w]
    M=np.eye(2,3,dtype=np.float32);g=lambda i:cv2.cvtColor(i,cv2.COLOR_BGR2GRAY)
    ms=np.full((h,w),255,np.uint8)
    cc,M=cv2.findTransformECC(g(n),g(t),M,cv2.MOTION_AFFINE,(3,80,1e-5),ms,5)
    print(tep[-14:],'khớp',round(cc,4),np.round(M,3).tolist())
    t=cv2.warpAffine(t,M,(w,h),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
    P=[(3061-x,y) if lat else (x,y) for x,y in VT]
    m=np.zeros(B.shape[:2],np.uint8);cv2.fillPoly(m,[np.array(P,np.int32)],255)
    m=cv2.GaussianBlur(m,(0,0),4)[Y0:Y0+h,x0:x0+w,None]/255.
    # chỉ lấy chỗ thật sự khác, để phần không đổi giữ nét gốc
    d=cv2.GaussianBlur(np.abs(t-n).max(2),(0,0),2);d=cv2.dilate((d>22).astype(np.uint8),np.ones((15,15)));d=cv2.GaussianBlur(d.astype(np.float32),(0,0),3)[...,None]
    a=m*d;o[Y0:Y0+h,x0:x0+w]=o[Y0:Y0+h,x0:x0+w]*(1-a)+t*a
cv2.imwrite(sys.argv[2],np.clip(o,0,255).astype(np.uint8))
