"""domau.py <mã> [số màu]: cặp màu (Tripo, tranh) hay gặp trên thân, để điền bảng màu"""
import sys;sys.path.insert(0,'dau-chung')
from chung import *
from khoptranh import khop
ma=sys.argv[1];n=int(sys.argv[2]) if len(sys.argv)>2 else 9;D=f'/home/claude/nv/{ma}/';K=khop(ma,D+ma+'-than-v1.glb',D+'than');R=K['truoc_R'];A=K['truoc'];m=cv2.erode((R.min(2)<250).astype(np.uint8),np.ones((9,9),np.uint8))>0;m[:int((Y1-.86)*Q)]=0;a=R[m].astype(np.float32);b=A[m].astype(np.float32);_,l,c=cv2.kmeans(a,n,None,(3,60,.1),3,cv2.KMEANS_PP_CENTERS);l=l.ravel();ys=np.nonzero(m)[0]
for i in np.argsort(-np.bincount(l)):k=l==i;print(k.sum(),'Tripo',c[i].astype(int).tolist(),'tranh',np.median(b[k],0).astype(int).tolist(),'y %.2f..%.2f'%(Y1-np.percentile(ys[k],95)/Q,Y1-np.percentile(ys[k],5)/Q))
