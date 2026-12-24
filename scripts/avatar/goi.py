# Bước 3: cắt sát, nén WebP và ghi art/avatar/*.svg + khop.json
import cv2,numpy as np,json,base64,io,os,glob,shutil
from tach import KHO
from PIL import Image
OUT=KHO+'/art/avatar';Q=1.125
for f in glob.glob(OUT+'/*'): os.remove(f)
tot={}
def put(n,i,q=78,aq=80,scale=1.0,extra='',pre=''):
    v=cv2.imread(f'manh/{n}{i}.png',-1);a=v[...,3]>6;ys,xs=np.where(a)
    x0,x1,y0,y1=max(xs.min()-2,0),min(xs.max()+3,576),max(ys.min()-2,0),min(ys.max()+3,576);c=v[y0:y1,x0:x1]
    c=c.copy();c[c[...,3]<3]=0
    # tràn màu dưới vùng trong suốt để WebP nén gọn, không viền lạ
    m=(c[...,3]<8).astype(np.uint8);
    if n!='o': c[...,:3]=cv2.inpaint(c[...,:3],cv2.erode(m,np.ones((3,3))),3,cv2.INPAINT_TELEA) if 0 else np.where(m[...,None],cv2.blur(c[...,:3],(5,5)),c[...,:3])
    al=c[...,3].astype(np.float32);c[...,3]=(np.clip((al-14)/(238-14),0,1)*255).astype(np.uint8) if n!='o' else c[...,3] # bỏ nhiễu ở vùng gần trong, gần đặc
    if n in 'fhbga': # mép ngoài lấy màu nét mực gần nhất, không để viền xám của nền cũ
        A_=c[...,3];src=np.where(A_[...,None]>90,c[...,:3],255).astype(np.uint8);r_=1 if n=='h' else 2
        loi=cv2.erode((A_>225).astype(np.uint8),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r_+1,)*2),borderValue=1)>0
        toi=cv2.erode(src,np.ones((2*r_+1,)*2,np.uint8)).astype(int)+8;mep=~loi&(A_>0)
        c[...,:3]=np.where(mep[...,None],np.minimum(c[...,:3],toi),c[...,:3]).astype(np.uint8)
    im=Image.fromarray(cv2.cvtColor(c,cv2.COLOR_BGRA2RGBA))
    if scale!=1: im=im.resize((round(im.width*scale),round(im.height*scale)),Image.LANCZOS)
    b=io.BytesIO();im.save(b,'WEBP',quality=q,alpha_quality=aq,method=6);s=base64.b64encode(b.getvalue()).decode()
    tot[n]=tot.get(n,0)+len(s)
    w=lambda x:f'{x/Q:.1f}'.rstrip('0').rstrip('.')
    g=f'{pre}<image x="{w(x0)}" y="{w(y0)}" width="{w(x1-x0)}" height="{w(y1-y0)}" preserveAspectRatio="none" href="data:image/webp;base64,{s}"/>{extra}'
    open(f'{OUT}/{n}{i}.svg','w',newline='\n').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">{g}</svg>\n')
def raw(n,i,g):
    tot[n]=tot.get(n,0)+len(g);open(f'{OUT}/{n}{i}.svg','w',newline='\n').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">{g}</svg>\n')
# [chất lượng, chất lượng độ trong, cỡ]: chọn để gói dưới 1 MB mà ở 600 px không phân biệt được với bản chưa nén
CL=json.loads(os.environ.get('NEN','{"h":[66,38,1],"f":[70,48,1],"e":[78,58,1],"a":[73,48,1]}'))
for i in range(1,25):
    put('h',i,*CL['h'])
    if i<13: put('f',i,*CL['f']);put('t',i,62,60,.8);put('e',i,*CL['e']);put('m',i,82,85)
    r=cv2.imread(f'manh/r{i}.png',-1)[...,3]>128;d=''
    for c in cv2.findContours(r.astype(np.uint8),cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE)[0]:
        if cv2.contourArea(c)<60: continue
        p=cv2.approxPolyDP(c,1.3,True)[:,0]/Q;d+='M'+'L'.join(f'{x:.0f} {y:.0f}' for x,y in p)+'Z'
    tip='<path fill="#414141" stroke="#0c0c0c" stroke-width="3" stroke-linejoin="round" d="M87 432L140 430Q134 480 98 512Q100 474 87 432ZM425 432L372 430Q378 480 414 512Q412 474 425 432Z"/>' if i==4 else ''
    raw('r',i,f'{tip}<path fill="#414141" fill-rule="evenodd" d="{d or "M0 0"}"/>')
# bóng tóc: chỉ cần độ trong, màu phẳng nên để cỡ nửa
for i in range(1,25):
    v=cv2.imread(f'manh/o{i}.png',-1);v[...,:3]=(56,64,140);v[...,3]=(v[...,3]*.52).astype(np.uint8)
    if (v[...,3]>6).sum()<40: v[300:303,300:303,3]=8
    cv2.imwrite(f'manh/s{i}.png',v);put('s',i,30,28,.4);os.replace(f'{OUT}/s{i}.svg',f'{OUT}/o{i}.svg')
# phụ kiện: mắt đặt tại y=256 (kính), mũ và băng đặt theo mép tai
ink='#1b1622'
def sym(g): return g+f'<g transform="translate(512 0) scale(-1 1)">{g}</g>'
def kinh(lens,frame,w,fill,arm,bridge,glint=.5):
    g=f'<path d="{lens}" fill="{fill}" stroke="{ink}" stroke-width="{w+3.4}"/><path d="{lens}" fill="none" stroke="{frame}" stroke-width="{w}"/>'
    if glint: g+='<path d="M190 268L208 238M199 272L212 250" stroke="#fff" stroke-opacity="'+str(glint)+'" stroke-width="3.4" fill="none"/>'
    g+=f'<path d="{arm}" stroke="{ink}" stroke-width="{w+3.4}" fill="none"/><path d="{arm}" stroke="{frame}" stroke-width="{w}" fill="none"/>'
    return '<g stroke-linecap="round" stroke-linejoin="round">'+f'<path d="{bridge}" stroke="{ink}" stroke-width="{w+3.4}" fill="none"/><path d="{bridge}" stroke="{frame}" stroke-width="{w}" fill="none"/>'+sym(g)+'</g>'
R='M172 257A33 33 0 1 1 238 257A33 33 0 1 1 172 257Z'
raw('a',1,kinh(R,'#e2b04a',3.4,'#eafcff22','M172 252L149 247','M238 252Q256 241 274 252',.24))
raw('a',2,kinh('M168 243Q168 236 176 236L230 238Q238 239 238 246L236 268Q234 280 222 280L186 280Q173 280 171 268Z','#2b2733',5,'#eafcff22','M168 244L149 243','M238 249Q256 241 274 249',.24))
raw('a',3,'<defs><linearGradient id="kd" x2="0" y2="1"><stop stop-color="#2b2430"/><stop offset="1" stop-color="#8a6f78"/></linearGradient></defs>'+kinh('M161 232Q200 226 240 236Q243 268 220 284Q184 292 168 266Q162 250 161 232Z','#2a2230',5.5,'url(#kd)','M162 239L149 240','M239 246Q256 239 273 246').replace('fill="url(#kd)"','fill="url(#kd)" fill-opacity=".93"'))
raw('a',4,'<defs><linearGradient id="kc" x2="0" y2="1"><stop stop-color="#ff7a1a"/><stop offset="1" stop-color="#ffc64a"/></linearGradient></defs>'+kinh('M154 238Q200 232 243 241L236 270Q226 280 204 280Q168 278 154 238Z','#25212c',3,'url(#kc)','M154 240L147 242','M243 243L256 246L269 243').replace('fill="url(#kc)"','fill="url(#kc)" fill-opacity=".9"').replace('</g></g>','</g><path d="M151 236Q200 226 256 243Q312 226 361 236" fill="none" stroke="#1b1622" stroke-width="9"/><path d="M160 233Q200 227 244 237M352 233Q312 227 268 237" fill="none" stroke="#5a5468" stroke-width="2"/></g>'))
def anh(n,j):
    global tot
    put('a',n,*CL['a']);os.rename(f'{OUT}/a{n}.svg',f'{OUT}/x{j}.svg')
anh(5,5);anh(6,6);anh(10,7)
for j in(5,6,7): os.rename(f'{OUT}/x{j}.svg',f'{OUT}/a{j}.svg')
def bang(c1,c2,st,hi):
    P='M133 196C160 98 352 98 379 196L372 246C346 158 166 158 140 246Z'
    return (f'<defs><linearGradient id="bg" x2="1"><stop stop-color="{c2}"/><stop offset=".2" stop-color="{c1}"/><stop offset=".8" stop-color="{c1}"/><stop offset="1" stop-color="{c2}"/></linearGradient></defs>'
     f'<path d="{P}" fill="url(#bg)"/><path d="M135 212C164 116 348 116 377 212L375 228C346 136 166 136 137 228Z" fill="{st}"/>'
     f'<path d="M150 172C186 112 300 106 344 142" fill="none" stroke="{hi}" stroke-width="4" stroke-linecap="round" opacity=".75"/><path d="{P}" fill="none" stroke="{ink}" stroke-width="5" stroke-linejoin="round"/>')
raw('a',8,bang('#2cc9c4','#138a92','#ffffff','#b8fffa'))
raw('a',9,bang('#c4f23a','#86b81e','#1d2f63','#f2ffc0'))
# phụ kiện đợt hai: b*.png là lớp trước, g*.png là lớp sau đầu
k2=json.load(open('manh/khop2.json'))
for j in k2:
    put('b',j,*CL['a']);os.rename(f'{OUT}/b{j}.svg',f'{OUT}/a{j}.svg')
    if os.path.exists(f'manh/g{j}.png'): put('g',j,CL['a'][0]-14,70,.7)
meta=json.load(open('manh/meta.json'));clip=json.load(open('manh/clip.json'));ca=json.load(open('manh/clipa.json'))
kh=dict(f={i+1:[round(m['eye'],1),round(m['mouth'],1)] for i,m in enumerate(meta)},h=clip,a={6:ca['6'],7:ca['10'],**{j:v['che'] for j,v in k2.items() if 'che' in v}},s={j:v['bong'] for j,v in k2.items() if 'bong' in v})
json.dump(kh,open(OUT+'/khop.json','w',newline='\n'),indent=1)
print({k:v//1000 for k,v in tot.items()},sum(tot.values()))
