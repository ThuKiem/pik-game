import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'

const window={}
for(const file of ['avatar-art','avatar'])vm.runInNewContext(fs.readFileSync('site/'+file+'.js','utf8'),{window})
const A=window.PikAvatar
test('Bộ mảnh đủ lớp, đủ bảng khớp, dưới 1 MB và bản đóng gói khớp các tệp gốc',()=>{
 const files=fs.readdirSync('art/avatar').filter(f=>f!=='khop.json')
 const art=window.PikArt,list=k=>Object.keys(art[k]).join()
 // Mỗi kiểu tóc có lớp trước, sau, bóng và đường bao; mỗi khuôn mặt có áo và vị trí mắt, miệng.
 for(const k of ['r','o'])assert.equal(list(k),list('h'))
 assert.equal(list('t'),list('f'))
 assert.equal(Object.keys(art.k.h).join(),list('h'))
 assert.equal(Object.keys(art.k.f).join(),list('f'))
 for(const id in art.f)assert.ok(A.preset(id).h in art.h)
 for(const k of ['g'])for(const id in art[k])assert.ok(id in art.a)
 for(const k of ['a','s'])for(const id in art.k[k])assert.ok(id in art.a)
 // Mã đã lưu từ bản trước phải còn đọc được: ID cũ không được mất.
 for(const code of ['v1-f12-s3-h12-c6-e12-m12-a09-t8-b8','v1-f01-s1-h01-c1-e01-m01-a00-t1-b1'])assert.ok(A.decode(code))
 assert.ok(fs.statSync('site/avatar-art.js').size<1e6)
 assert.equal(files.length,Object.entries(art).reduce((n,[k,v])=>n+(k==='k'?0:Object.keys(v).length),0))
 for(const name of files){
  const layer=fs.readFileSync('art/avatar/'+name,'utf8').trim().match(/^<svg [^>]+>([\s\S]+)<\/svg>$/)[1]
  assert.equal(art[name[0]][parseInt(name.slice(1))],layer)
 }
})
test('Nhãn không ghi giới tính, độ tuổi; bộ mảnh không gọi mạng',()=>{
 const code=fs.readFileSync('site/avatar.js','utf8')
 const ui=code.replace(/\/\/.*$/gm,'')
 assert.doesNotMatch(ui,/\b(Nam|Nữ|tuổi)\b/)
 assert.doesNotMatch(ui,/fetch\(|XMLHttpRequest|https?:\/\/(?!www\.w3\.org)/)
 for(const f of fs.readdirSync('art/avatar'))assert.doesNotMatch(fs.readFileSync('art/avatar/'+f,'utf8').replace(/base64,[^"]+/g,''),/https?:\/\/(?!www\.w3\.org)|<text/)
})
test('Mọi mặt, tóc, phụ kiện dựng được ảnh có đủ lớp',()=>{
 const cases=[]
 for(const h of A.ids.h){for(const f of A.ids.f)cases.push([f,h,0]);for(const a of A.ids.a)cases.push([1+(h+a)%12,h,a])}
 for(const [f,h,a] of cases){
  const svg=decodeURIComponent(A.image(A.encode({...A.preset(f),h,a,t:1,b:1})))
  assert.ok(svg.includes('</svg>'))
  assert.ok(svg.includes(window.PikArt.k.h[h])&&svg.includes(window.PikArt.o[h]))
  if(window.PikArt.k.a[a])assert.ok(svg.includes(window.PikArt.k.a[a]))
  // Mặt dưới vành nón phải nằm trước lớp mặt trong tệp (tức là sau đầu).
  const under=window.PikArt.g[a]
  if(under)assert.ok(svg.indexOf(under)>0&&svg.indexOf(under)<svg.indexOf(window.PikArt.f[f]))
 }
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
 for(const v of [null,{},[code],undefined,'',code+' ',code.replace('v1','v2'),code.replace('h03','h99'),code.replace('-s2','-s0'),'<svg onload>']){
  assert.equal(A.image(v,'moon'),'moon')
 }
})
test('Phòng hai máy nhận mã tùy chọn và vẫn đọc gói cũ',()=>{
 const html=fs.readFileSync('site/index.html','utf8')
 const fn=(start,end)=>html.slice(html.indexOf(start),html.indexOf(end,html.indexOf(start)))
 let packet
 const avatar=A.encode(A.initial)
 const ctx={window,GRP:{},MP:{room:{presence(data){packet=data;return Promise.resolve()}}},prefs:{avatar},pick:{me:'moon'},CH:{moon:{name:'Moon'}},chonDuoc:k=>k==='moon',snThe:()=>undefined,nhanThe:()=>null,COURTS_INFO:{},myName:()=> 'An',AV:k=>k,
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
test('Hình hoàn chỉnh cắt sát để đầu to ngang ảnh nhân vật, nền phủ kín khung',()=>{
 const svg=decodeURIComponent(A.image(A.encode(A.initial))),[x,y,w,h]=svg.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number)
 assert.equal(w,h);assert.ok(w>=390&&w<=430)
 assert.ok(x>=0&&y>=0&&x+w<=512&&y+h<=512)
 assert.ok(svg.includes('translate('+x+' '+y+') scale('+w/512+')'))
})
