#!/usr/bin/env bash
# Chép game từ ../site sang www/ cho app, đổi thư viện CDN sang bản cục bộ để chạy không cần mạng.
# Chạy sau "npm install". Phòng chơi 2 máy vẫn cần mạng (máy chủ giới thiệu PeerJS).
set -euo pipefail
cd "$(dirname "$0")"
rm -rf www && mkdir -p www
cp -a ../site/. www/ && rm -f www/_headers
mkdir -p www/lib/three/build www/lib/three/jsm/loaders www/lib/three/jsm/utils www/pj
cp node_modules/three/build/three.module.min.js www/lib/three/build/
cp node_modules/three/examples/jsm/loaders/GLTFLoader.js www/lib/three/jsm/loaders/
cp node_modules/three/examples/jsm/utils/BufferGeometryUtils.js www/lib/three/jsm/utils/
cp node_modules/peerjs/dist/peerjs.min.js www/pj/
python3 - www/index.html <<'PY'
import sys
p=sys.argv[1]; s=open(p,encoding='utf-8').read()
rep=[
 ('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js','./lib/three/build/three.module.min.js'),
 ('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/','./lib/three/jsm/'),
 ("'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js'","'./pj/peerjs.min.js'"),
 # Link mời phòng chơi trong app phải trỏ về trang web, không phải địa chỉ nội bộ của app
 ("location.origin+location.pathname+'#pik-'+c","'https://pik-game.pages.dev/#pik-'+c"),
]
for a,b in rep:
    n=s.count(a)
    if n<1: sys.exit('Không tìm thấy để thay: '+a)
    s=s.replace(a,b)
open(p,'w',encoding='utf-8').write(s)
print('www/ sẵn sàng')
PY

# Phông chữ Google tải về kèm app (lỗi mạng lúc dựng thì giữ link gốc)
python3 - www/index.html <<'PY2' || echo "Bỏ qua tải phông chữ"
import sys,re,os,urllib.request
p=sys.argv[1]; s=open(p,encoding='utf-8').read()
m=re.search(r'<link[^>]+href="(https://fonts.googleapis.com/css2[^"]+)"[^>]*>',s)
if not m: sys.exit(0)
UA={'User-Agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36'}
css=urllib.request.urlopen(urllib.request.Request(m.group(1).replace('&amp;','&'),headers=UA)).read().decode()
os.makedirs('www/fonts',exist_ok=True)
for i,u in enumerate(sorted(set(re.findall(r'url\((https://[^)]+)\)',css)))):
    fn='f%d.woff2'%i; open('www/fonts/'+fn,'wb').write(urllib.request.urlopen(urllib.request.Request(u,headers=UA)).read())
    css=css.replace(u,fn)
open('www/fonts/fonts.css','w').write(css)
s=s.replace(m.group(0),'<link rel="stylesheet" href="./fonts/fonts.css">')
s=re.sub(r'<link[^>]+rel="preconnect"[^>]*>','',s)
open(p,'w',encoding='utf-8').write(s); print('Đã tải phông chữ')
PY2
