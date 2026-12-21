# python3 -I glb-webp.py in.glb out.glb : re-encode textures as webp like the existing characters
import json,struct,io,sys
from PIL import Image
src,dst=sys.argv[1],sys.argv[2]
b=open(src,'rb').read();l=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+l]);bin0=20+l+8;binlen=struct.unpack('<I',b[20+l:24+l])[0]
B=b[bin0:bin0+binlen]
m=j['materials'][0];pbr=m['pbrMetallicRoughness']
role={}
tex=lambda t:j['textures'][t['index']]['source']
if 'baseColorTexture' in pbr: role[tex(pbr['baseColorTexture'])]=('base',2048)
if 'metallicRoughnessTexture' in pbr: role[tex(pbr['metallicRoughnessTexture'])]=('mr',1024)
if 'normalTexture' in m: role[tex(m['normalTexture'])]=('n',1024)
m['doubleSided']=True
new=bytearray();views=[]
imgv={im['bufferView']:i for i,im in enumerate(j['images'])}
for vi,bv in enumerate(j['bufferViews']):
  d=B[bv.get('byteOffset',0):bv.get('byteOffset',0)+bv['byteLength']]
  if vi in imgv:
    i=imgv[vi];r,sz=role.get(i,('x',1024));im=Image.open(io.BytesIO(d))
    im=im.convert('RGB') if im.mode not in('RGB','RGBA') else im
    if im.size[0]>sz: im=im.resize((sz,sz),Image.LANCZOS)
    if r=='mr':
      R,G,Bc=im.convert('RGB').split();Bc=Bc.point(lambda v:min(v,120));im=Image.merge('RGB',(R,G,Bc))
    o=io.BytesIO();im.save(o,'WEBP',quality=82 if r=='base' else 80,method=6);d=o.getvalue()
    j['images'][i]['mimeType']='image/webp';print(r,im.size,len(d))
  while len(new)%4:new+=b'\0'
  bv['byteOffset']=len(new);bv['byteLength']=len(d);new+=d
while len(new)%4:new+=b'\0'
j['buffers'][0]['byteLength']=len(new)
for t in j['textures']:
  s=t.pop('source',None)
  t.setdefault('extensions',{})['EXT_texture_webp']={'source':s}
j['extensionsRequired']=['EXT_texture_webp'];j.setdefault('extensionsUsed',[]);'EXT_texture_webp' in j['extensionsUsed'] or j['extensionsUsed'].append('EXT_texture_webp')
js=json.dumps(j,separators=(',',':')).encode()
while len(js)%4:js+=b' '
out=struct.pack('<III',0x46546C67,2,12+8+len(js)+8+len(new))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(new),0x004E4942)+bytes(new)
open(dst,'wb').write(out);print(dst,len(out))
