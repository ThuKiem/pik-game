import json,struct,io,numpy as np
from PIL import Image
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32}
NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
class VRM:
  def __init__(s,path):
    d=open(path,'rb').read();L=struct.unpack('<I',d[12:16])[0]
    s.j=json.loads(d[20:20+L]);s.bin=bytearray(d[20+L+8:])
  def view(s,i):
    v=s.j['bufferViews'][i];o=v.get('byteOffset',0);return bytes(s.bin[o:o+v['byteLength']])
  def acc(s,i):
    a=s.j['accessors'][i];v=s.j['bufferViews'][a['bufferView']];t=CT[a['componentType']];n=NC[a['type']]
    o=v.get('byteOffset',0)+a.get('byteOffset',0);st=v.get('byteStride',0);isz=np.dtype(t).itemsize*n
    if st and st!=isz:
      raw=np.frombuffer(s.bin,np.uint8,count=st*(a['count']-1)+isz,offset=o)
      arr=np.lib.stride_tricks.as_strided(raw,(a['count'],isz),(st,1)).copy().view(t).reshape(a['count'],n)
    else: arr=np.frombuffer(s.bin,t,count=a['count']*n,offset=o).reshape(a['count'],n).copy()
    if a.get('normalized') and t!=np.float32: arr=arr.astype(np.float32)/np.iinfo(t).max
    return arr
  def image(s,i):
    im=s.j['images'][i];return Image.open(io.BytesIO(s.view(im['bufferView']))).convert('RGBA')
  def set_images(s,repl):  # repl: {image index: PIL image}
    j=s.j;bv=j['bufferViews'];ivs={j['images'][k]['bufferView']:k for k in repl}
    nb=bytearray()
    for k,v in enumerate(bv):
      if k in ivs:
        o=io.BytesIO();repl[ivs[k]].save(o,'PNG');data=o.getvalue()
      else: data=s.view(k)
      while len(nb)%4:nb.append(0)
      v['byteOffset']=len(nb);v['byteLength']=len(data);nb+=data
    while len(nb)%4:nb.append(0)
    j['buffers'][0]['byteLength']=len(nb);s.bin=nb
  def save(s,path):
    js=json.dumps(s.j,separators=(',',':')).encode()
    while len(js)%4:js+=b' '
    nb=bytes(s.bin)
    out=struct.pack('<III',0x46546C67,2,12+8+len(js)+8+len(nb))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(nb),0x004E4942)+nb
    open(path,'wb').write(out);return len(out)
