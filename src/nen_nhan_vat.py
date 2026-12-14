# Nén .glb/.vrm: ảnh texture -> WebP (EXT_texture_webp), map phụ giảm còn 1024, morph target -> sparse (không mất dữ liệu)
import json,struct,sys,io,array
from PIL import Image
def load(p):
    d=open(p,'rb').read();_,_,ln=struct.unpack_from('<III',d,0);off=12;ch=[]
    while off<ln:
        cl,ct=struct.unpack_from('<II',d,off);ch.append(d[off+8:off+8+cl]);off+=8+cl
    return json.loads(ch[0]),ch[1]
def save(p,j,b):
    js=json.dumps(j,separators=(',',':'),ensure_ascii=False).encode()
    js+=b' '*((4-len(js)%4)%4);b+=b'\0'*((4-len(b)%4)%4)
    out=struct.pack('<III',0x46546C67,2,12+8+len(js)+8+len(b))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(b),0x004E4942)+b
    open(p,'wb').write(out)
COLOR={'baseColorTexture','VRMC_materials_mtoon:shadeMultiplyTexture','emissiveTexture'}
def main(src,dst,q_color=90,q_aux=85,aux_max=1024):
    j,b=load(src);bvs=j['bufferViews']
    def bvdata(i):
        v=bvs[i];o=v.get('byteOffset',0);return b[o:o+v['byteLength']]
    use={}
    for m in j.get('materials',[]):
        slots=[(k,v) for k,v in m.items()]+[(k,v) for k,v in m.get('pbrMetallicRoughness',{}).items()]
        slots+=[(en+':'+k,v) for en,e in (m.get('extensions') or {}).items() for k,v in e.items()]
        for k,v in slots:
            if isinstance(v,dict) and 'index' in v:use.setdefault(j['textures'][v['index']]['source'],set()).add(k)
    new={}  # bufferView index -> new bytes ; images get new bufferViews appended
    for ii,im in enumerate(j.get('images',[])):
        data=bvdata(im['bufferView']);I=Image.open(io.BytesIO(data));I.load()
        roles=use.get(ii,set())
        color=bool(roles&COLOR) or not roles   # ảnh không gắn vật liệu (vd thumbnail) giữ như ảnh màu
        if not color and max(I.size)>aux_max:I=I.resize((aux_max,aux_max*I.size[1]//I.size[0]),Image.LANCZOS)
        if I.mode not in('RGB','RGBA'):I=I.convert('RGBA' if 'A' in I.mode or 'transparency' in I.info else 'RGB')
        if I.mode=='RGBA' and I.getextrema()[3][0]==255:I=I.convert('RGB')
        bio=io.BytesIO();I.save(bio,'WEBP',quality=q_color if color else q_aux,method=6,alpha_quality=100,exact=True)
        w=bio.getvalue()
        if len(w)<len(data):
            new[im['bufferView']]=w;im['mimeType']='image/webp';im['_webp']=True
    for t in j.get('textures',[]):
        if j['images'][t['source']].get('_webp'):
            t.setdefault('extensions',{})['EXT_texture_webp']={'source':t.pop('source')}
    webp=any(im.pop('_webp',None) for im in j.get('images',[]))
    if webp:
        for k in('extensionsUsed','extensionsRequired'):
            l=j.setdefault(k,[])
            if 'EXT_texture_webp' not in l:l.append('EXT_texture_webp')
    # morph target -> sparse
    extra=[]  # bytes for new bufferViews
    def addbv(data):
        bvs.append({'buffer':0,'byteLength':len(data)});new[len(bvs)-1]=data;return len(bvs)-1
    saved=0
    for m in j.get('meshes',[]):
        for pr in m['primitives']:
            for t in pr.get('targets',[]):
                for k,ai in list(t.items()):
                    A=j['accessors'][ai]
                    if A.get('sparse') or 'bufferView' not in A or A['componentType']!=5126 or A['type']!='VEC3':continue
                    v=bvs[A['bufferView']]
                    if v.get('byteStride',12) not in(12,):continue
                    o=v.get('byteOffset',0)+A.get('byteOffset',0);n=A['count']
                    f=array.array('f');f.frombytes(b[o:o+n*12])
                    idx=[i for i in range(n) if f[3*i] or f[3*i+1] or f[3*i+2]] or [0]
                    ct=5123 if n<65536 else 5125
                    ib=array.array('H' if ct==5123 else 'I',idx).tobytes()
                    vb=array.array('f',[f[3*i+c] for i in idx for c in range(3)]).tobytes()
                    if len(ib)+len(vb)>=n*12:continue
                    saved+=n*12-len(ib)-len(vb)
                    del A['bufferView'];A.pop('byteOffset',None)
                    A['sparse']={'count':len(idx),'indices':{'bufferView':addbv(ib),'componentType':ct},'values':{'bufferView':addbv(vb)}}
    # chỉ số tam giác uint32 -> uint16 khi đủ chỗ (không mất dữ liệu)
    for m in j.get('meshes',[]):
        for pr in m['primitives']:
            if 'indices' not in pr:continue
            A=j['accessors'][pr['indices']]
            if A['componentType']!=5125 or 'bufferView' not in A or A.get('sparse'):continue
            v=bvs[A['bufferView']];o=v.get('byteOffset',0)+A.get('byteOffset',0)
            u=array.array('I');u.frombytes(b[o:o+A['count']*4])
            if max(u)>=65535:continue
            A['bufferView']=addbv(array.array('H',u).tobytes());A.pop('byteOffset',None);A['componentType']=5123
            saved+=A['count']*2
    # gom lại bufferView còn dùng
    used=set()
    for A in j['accessors']:
        if 'bufferView' in A:used.add(A['bufferView'])
        if 'sparse' in A:used|={A['sparse']['indices']['bufferView'],A['sparse']['values']['bufferView']}
    for im in j.get('images',[]):used.add(im['bufferView'])
    order=sorted(used);remap={o:i for i,o in enumerate(order)};out=bytearray();nb=[]
    for o in order:
        v=dict(bvs[o]);data=new.get(o,bvdata(o))
        while len(out)%4:out+=b'\0'
        v['byteOffset']=len(out);v['byteLength']=len(data);out+=data;nb.append(v)
    j['bufferViews']=nb
    for A in j['accessors']:
        if 'bufferView' in A:A['bufferView']=remap[A['bufferView']]
        if 'sparse' in A:
            for k in('indices','values'):A['sparse'][k]['bufferView']=remap[A['sparse'][k]['bufferView']]
    for im in j.get('images',[]):im['bufferView']=remap[im['bufferView']]
    j['buffers']=[{'byteLength':len(out)}]
    save(dst,j,bytes(out))
    print(src,'->',dst,'morph saved',saved)
if __name__=='__main__':main(sys.argv[1],sys.argv[2])
