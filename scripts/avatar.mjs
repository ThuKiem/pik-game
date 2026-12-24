// node scripts/avatar.mjs — gói các lớp SVG và bảng khớp (khop.json) để dùng cả khi mất mạng.
// Nguồn mảnh: scripts/avatar/*.py tách từ mau/avatar/*.jpg.
import fs from 'node:fs'
const read = name => fs.readFileSync('art/avatar/'+name,'utf8')
const parts = {}
const files = fs.readdirSync('art/avatar').filter(f=>f!=='khop.json')
files.sort((a,b)=>a[0].localeCompare(b[0])||parseInt(a.slice(1))-parseInt(b.slice(1)))
for (const file of files) {
  const match = /^([frohemtag])([1-9]\d*)\.svg$/.exec(file)
  if (!match) throw Error(file)
  const [,key,id] = match
  const layer = read(file).trim().match(/^<svg [^>]+>([\s\S]+)<\/svg>$/)?.[1]
  if (!layer || /<script|href=(?!"data:image\/webp;base64,)|\son\w+=/i.test(layer)) throw Error(file)
  ;(parts[key] ||= {})[id] = layer
}
const same = (a,b) => Object.keys(parts[a]).join()===Object.keys(parts[b]).join()
if (!same('h','r')||!same('h','o')) throw Error('Thiếu lớp tóc sau hoặc bóng tóc')
if (!same('f','t')) throw Error('Thiếu áo của khuôn mặt')
for (const id in parts.g) if (!parts.a[id]) throw Error('Lớp sau đầu không có phụ kiện '+id)
parts.k = JSON.parse(read('khop.json'))
for (const id in parts.f) if (parts.k.f[id]?.length!==2) throw Error('Thiếu vị trí mắt, miệng của mặt '+id)
for (const id in parts.h) if (!parts.k.h[id]) throw Error('Thiếu đường bao tóc '+id)
fs.writeFileSync('site/avatar-art.js','// node scripts/avatar.mjs\nwindow.PikArt = '+JSON.stringify(parts,null,1)+';\n')
