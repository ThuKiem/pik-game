import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'

const window={}
for(const file of ['avatar-art','avatar'])vm.runInNewContext(fs.readFileSync('site/'+file+'.js','utf8'),{window})
const A=window.PikAvatar
test('Bộ mảnh có đủ cặp và bản đóng gói khớp các tệp gốc',()=>{
 const files=fs.readdirSync('art/avatar')
 assert.equal(files.length,57)
 assert.deepEqual(Object.keys(window.PikArt.h),Object.keys(window.PikArt.r))
 assert.ok(fs.statSync('site/avatar-art.js').size<1e6)
 for(const name of files){
  const layer=fs.readFileSync('art/avatar/'+name,'utf8').trim().match(/^<svg [^>]+>([\s\S]+)<\/svg>$/)[1]
  assert.equal(window.PikArt[name[0]][parseInt(name.slice(1))],layer)
 }
 assert.equal(Object.values(A.ids).reduce((n,list)=>n*list.length,1),49152000)
})
test('500 tổ hợp giữ đúng mã và khóa cả kiểu lẫn màu tóc',()=>{
 for(let i=0;i<500;i++){
  const v=A.random(A.initial),code=A.encode(v)
  assert.equal(A.encode(A.decode(code)),code)
  const svg=decodeURIComponent(A.image(code))
  // Dữ liệu base64 có thể chứa ngẫu nhiên chuỗi NaN. Chỉ kiểm thuộc tính SVG.
  const markup=svg.replace(/data:image\/webp;base64,[a-z0-9+/=]+/gi,'')
  assert.ok(markup.includes('</svg>')&&!/undefined|NaN/.test(markup))
  const next=A.random(v,new Set([1]))
  assert.equal(next.h,v.h)
  assert.equal(next.c,v.c)
 }
})
test('Mã không hỗ trợ trả về ảnh nhân vật',()=>{
 const code=A.encode(A.initial)
 for(const v of [null,{},[code],undefined,'',code+' ',code.replace('v1','v2'),code.replace('h01','h99'),code.replace('s1','s0'),'<svg onload>']){
  assert.equal(A.image(v,'moon'),'moon')
 }
})
test('Phòng hai máy nhận mã tùy chọn và vẫn đọc gói cũ',()=>{
 const html=fs.readFileSync('site/index.html','utf8')
 const fn=(start,end)=>html.slice(html.indexOf(start),html.indexOf(end,html.indexOf(start)))
 let packet
 const avatar=A.encode(A.initial)
 const ctx={window,GRP:{},MP:{room:{presence(data){packet=data;return Promise.resolve()}}},prefs:{avatar},pick:{me:'moon'},CH:{moon:{name:'Moon'}},myName:()=> 'An',AV:k=>k,
 document:{createElement(){const nodes={img:{},b:{},'.r':{className:''}};return {querySelector:s=>nodes[s]}}}}
 vm.runInNewContext(fn('const avatarCode=', 'const myName=')+fn('function mpPresence()', '\nfunction ')+fn('function mpWho(', '\nfunction '),ctx)
 ctx.mpPresence()
 assert.equal(packet.avatar,avatar)
 const img=p=>ctx.mpWho(p,false,'host').querySelector('img').src
 assert.equal(img(packet),A.image(avatar))
 assert.equal(img({ch:'moon'}),'moon')
 assert.equal(img({...packet,avatar:'v2'}),'moon')
 ctx.GRP.cur={}
 assert.equal(img(packet),'moon')
})

test('Màn kết quả lấy đúng bên, giữ ảnh nhân vật ở giải nhóm và máy chủ',()=>{
 const html=fs.readFileSync('site/index.html','utf8')
 const nodes={oMe:{},oAi:{}}
 const mine=A.encode(A.initial),peer=A.encode({...A.initial,h:4})
 const ctx={GRP:{},SVX:{},MPX:{on:true,host:true,cfg:{ga:peer,ha:mine}},autoP:false,pick:{me:'moon',ai:'ian'},avatarSrc:(k,c)=>A.image(c,k),avatarCode:()=>mine,$:k=>nodes[k]}
 vm.runInNewContext(html.slice(html.indexOf('function avatarResult()'),html.indexOf("onHook('over',avatarResult)")),ctx)
 ctx.avatarResult()
 assert.equal(nodes.oMe.src,A.image(mine))
 assert.equal(nodes.oAi.src,A.image(peer))
 ctx.MPX.host=false
 ctx.MPX.cfg.ha='v9'
 ctx.avatarResult()
 assert.equal(nodes.oAi.src,'ian')
 for(const state of [ctx.GRP,ctx.SVX]){
  state.play=state.on=true
  nodes.oMe.src='moon'
  ctx.avatarResult()
  assert.equal(nodes.oMe.src,'moon')
  state.play=state.on=false
 }
})
