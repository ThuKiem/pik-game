// node neon/build-v2.cjs path/to/review.html
const fs = require('node:fs'), path = require('node:path');
const read = name => fs.readFileSync(path.join(__dirname, '../site', name));
const game = read('index.html').toString().replaceAll('\r','');
function cut(a,b){
  const start=game.indexOf(a), end=game.indexOf(b,start);
  if(start<0 || end<0) throw Error('Không tìm được đoạn '+a+' → '+b);
  return game.slice(start,end);
}
const lib='lib/three/0.170.0/';
const imports={};
for(const [name,p] of Object.entries({
  three:lib+'build/three.module.min.js',
  utils:lib+'examples/jsm/utils/BufferGeometryUtils.js',
  loader:lib+'examples/jsm/loaders/GLTFLoader.js',
  vrm:'lib/three-vrm.module.min.js',
  neon:'neon-v2.mjs'
}))imports[name]='data:text/javascript;base64,'+Buffer.from(read(p).toString().replace('../utils/BufferGeometryUtils.js','utils')).toString('base64');
const testing=process.argv.includes('--qa');
const models={},masks={};
for(const key of ['moon','truu','lyn','su','ian','kens','minh','lan']) masks[key]='data:image/png;base64,'+fs.readFileSync(path.join(__dirname,key+'.mask.png')).toString('base64');
if(testing)imports.qa='data:text/javascript;base64,'+fs.readFileSync(path.join(__dirname,'qa-v2.mjs')).toString('base64');
for(const [,key,file] of cut('const CH=', '};').matchAll(/(\w+):\{name:[^}]+file:'([^']+)'/g)) if(key in masks)models[key]=read(file).toString('base64');
if(Object.keys(models).length!==8) throw Error('Cần đủ 8 nhân vật');
const source=[
  cut('const JD=data.joints','// ================= MATCH'),
  cut('const V3=THREE.Vector3,UP=', 'const ss='),
  cut('const ONCE=[','async function setAthChar'),
  testing?cut('const PALS=[','let looks=LS')+cut('const ZREF=','function lookFor(A)'):''
].join('\n').replace('loader.loadAsync(CH[key].file)',"loader.parseAsync(Uint8Array.from(atob(models[key]),v=>v.charCodeAt(0)).buffer,'')");
const out=fs.readFileSync(path.join(__dirname,'review-v2.html'),'utf8')
  .replace('IMPORTS',()=>JSON.stringify({imports}))
  .replace('DATA',()=>read('clips.json').toString())
  .replace('MODELS',()=>JSON.stringify(models))
  .replace('MASKS',()=>JSON.stringify(masks))
  .replace('ENGINE',()=>source)
  .replace('// START',()=>testing?fs.readFileSync(path.join(__dirname,'verify-v2.js'),'utf8'):'// START');
fs.writeFileSync(process.argv[2],out+'<!--'+read(lib+'LICENSE')+'-->');
