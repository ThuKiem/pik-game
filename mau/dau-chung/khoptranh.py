"""khoptranh.py <Tên ảnh> <tệp đầu>: đưa ba tranh về đúng tọa độ khối đầu, ghi khop-<tên>.npz"""
import sys
from chung import *
from scipy.interpolate import RBFInterpolator
def khop(ten,glb,thu,ve=False,trang=False,moc=None):
    j,B=load(glb);p=j['meshes'][0]['primitives'][0];A=p['attributes'];P=acc(j,B,A['POSITION']);U=acc(j,B,A['TEXCOORD_0']);F=acc(j,B,p['indices'])[:,0].astype(int).reshape(-1,3);T=anh(j,B,j['materials'][p['material']]['pbrMetallicRoughness']['baseColorTexture']['index']);out={}
    for g in('truoc','trai','sau','phai'):
        zb,fid,l1,l2=ras(P,F,g);uv=noi(U,F,fid,l1,l2);R=np.full((N,N,3),255,np.uint8);m=fid>=0;R[m]=np.minimum(samp(T,uv[m]),238 if trang else 255);D=cv2.imread(f'{thu}/{"trai" if g=="phai" else g}.png')[:,:,::-1].copy()
        if g=='phai':D=D[:,::-1].copy()
        if moc and g in('trai','phai'):      # tranh nghiêng khác tỷ lệ với khối: khớp theo điểm mốc (điểm trên khối, điểm trên tranh), nắn mềm giữa các mốc
            q=np.array(moc,float);K_,H_=q[:,:2].copy(),q[:,2:].copy()
            if g=='phai':K_[:,0]=N-1-K_[:,0];H_[:,0]=D.shape[1]-1-H_[:,0]
            yy,xx=np.mgrid[0:N:10,0:N:10];b=RBFInterpolator(K_/N,H_,smoothing=2e-3)(np.stack([xx.ravel(),yy.ravel()],1)/N).reshape(xx.shape+(2,)).astype(np.float32);b=cv2.warpAffine(b,np.float32([[10,0,0],[0,10,0]]),(N,N),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
            W=cv2.remap(D,b[...,0],b[...,1],cv2.INTER_CUBIC,borderValue=(255,255,255));print('  khớp tranh',g,'theo mốc, lệch',np.abs(W.astype(float).mean(2)-R.astype(float).mean(2))[m].mean().round(1));out[g]=W;out[g+'_A']=W;out[g+'_R']=R;continue
        # khởi đầu: khớp khung bao của hình
        def bao(a):q=a.min(2)<245;q=cv2.morphologyEx(q.astype(np.uint8),cv2.MORPH_OPEN,np.ones((5,5),np.uint8))>0;ys,xs=np.nonzero(q);return xs.min(),xs.max(),ys.min(),ys.max()
        a,b=bao(R),bao(D);sx=(b[1]-b[0])/(a[1]-a[0]);sy=(b[3]-b[2])/(a[3]-a[2]);M=np.array([[sx,0,b[0]-sx*a[0]],[0,sy,b[2]-sy*a[2]]],np.float32)
        gr=lambda I,s:cv2.GaussianBlur(I.astype(np.float32).mean(2),(0,0),s)
        for s in(12,6,3):
            try:cc,M=cv2.findTransformECC(gr(R,s),gr(D,s),M,cv2.MOTION_AFFINE,(3,120,1e-6),None,5)
            except cv2.error as e:print('ECC',g,s,'không hội tụ')
        W=cv2.warpAffine(D,M,(N,N),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP,borderValue=(255,255,255))
        # khớp mịn bằng dòng quang học trên ảnh đã giảm chi tiết nét
        gg=lambda I:cv2.GaussianBlur(cv2.medianBlur(cv2.cvtColor(I,cv2.COLOR_RGB2GRAY),9),(0,0),2.0);f=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM);f.setFinestScale(1);fl=f.calc(gg(R),gg(W),None);L=np.linalg.norm(fl,axis=2,keepdims=True);w=((R.min(2)<245)&(W.min(2)<245))[...,None].astype(np.float32)*(L<60);sg=55;fl=cv2.GaussianBlur(fl*w,(0,0),sg)/(cv2.GaussianBlur(w,(0,0),sg)[...,None]+.02);L=np.linalg.norm(fl,axis=2,keepdims=True);fl*=np.minimum(1,22/L.clip(1e-6))
        yy,xx=np.mgrid[0:N,0:N].astype(np.float32);sx_=xx+fl[...,0];sy_=yy+fl[...,1];mx=M[0,0]*sx_+M[0,1]*sy_+M[0,2];my=M[1,0]*sx_+M[1,1]*sy_+M[1,2];W2=cv2.remap(D,mx.astype(np.float32),my.astype(np.float32),cv2.INTER_CUBIC,borderValue=(255,255,255))
        e=lambda X:np.abs(X.astype(float).mean(2)-R.astype(float).mean(2))[m].mean().round(1);print('  khớp tranh',g,'lệch',e(W),'->',e(W2));out[g]=W2;out[g+'_A']=W;out[g+'_R']=R
    if not ve:return out
    np.savez_compressed(f'khop-{ten}.npz',**out)
    o=np.concatenate([np.concatenate([out[g+'_R'],out[g],(out[g]//2+out[g+'_R']//2)],0) for g in('truoc','trai','phai','sau')],1);Image.fromarray(o).resize((o.shape[1]//2,o.shape[0]//2),Image.LANCZOS).save(f'/tmp/khop-{ten}.png')
if __name__=='__main__':
    from cauhinh import CH
    c=CH[sys.argv[1]];khop(c['ten'],sys.argv[2],sys.argv[3],True,bool(c.get('mu_trang')),c.get('moc'))
