// node scripts/avatar.mjs — gói các lớp SVG để dùng cả khi mất mạng.
import fs from 'node:fs'
const read = name => fs.readFileSync('art/avatar/'+name,'utf8')
const parts = {}
for (const file of fs.readdirSync('art/avatar').sort()) {
  const match = /^([frhemta])([1-9]\d*)\.svg$/.exec(file)
  if (!match) throw Error(file)
  const [,key,id] = match
  const layer = read(file).trim().match(/^<svg [^>]+>([\s\S]+)<\/svg>$/)?.[1]
  if (!layer || /<script|href=(?!"data:image\/webp;base64,)|\son\w+=/i.test(layer)) throw Error(file)
  ;(parts[key] ||= {})[id] = layer
}
if (Object.keys(parts.h).join() !== Object.keys(parts.r).join()) throw Error('Thiếu lớp tóc')
fs.writeFileSync('site/avatar-art.js','// node scripts/avatar.mjs\nwindow.PikArt = '+JSON.stringify(parts,null,1)+';\n')
