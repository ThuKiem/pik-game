import test from 'node:test'
import assert from 'node:assert/strict'
import {tao,gop,tienDo,bo,bac} from '../site/su-nghiep.mjs'
import {CH} from '../site/nhan-vat.mjs'
import {KHOA} from '../site/hoc-vien.mjs'
import {CATALOG} from '../site/world-tour-rewards.mjs'

const chars=Object.keys(CH)
function lap(d={},may='a'){
 const mem={},ctx={owner:'guest',now:new Date(2026,5,1,5)}
 const api=tao({may,doc:k=>mem[k],ghi:(k,v)=>mem[k]=v,chu:()=>ctx.owner,cu:()=>d,gio:()=>ctx.now})
 const read=()=>mem['pik_sn_v1:'+ctx.owner]||gop()
 function play(o={}){
  const {loss=false,by=[7,3],winners=[1,1],score=loss?[1,11]:[11,9]}=o
  api.start({kind:'match',me:'moon',ai:'truu',mate:'lyn',style:'banger',diff:'mid',san:'park',...o})
  o.run?.(api)
  return api.over(+loss,score,{by,winners},o.dai||1)
 }
 return {api,read,play,ctx}
}
const rep=(n,f)=>{for(let i=0;i<n;i++)f(i)}
const point=(why,n,w=1,h=3)=>({point})=>rep(n,()=>point(w,why,[0,0],true,why!=='Giao hỏng',h))
const shot=(n,k,g,sp=false,v='')=>({hit,point})=>rep(n,()=>{
 hit(k,v,g,sp);point(0,'Bóng nảy 2 lần',[0,0],true,false,k==='serve'?1:3)
})
const cases={
 'duong-dai':n=>({dai:49+n}),
 'nhip-vang':n=>({run:shot(9+n,'lob','ok')}),
 'tay-em':n=>({run:shot(14+n,'dink')}),
 'bua-ta':n=>({run:shot(4+n,'smash')}),
 'tuong-thep':n=>({run:shot(4+n,'drive',null,false,'bvolley')}),
 'giao-diem':n=>({run:shot(2+n,'serve')}),
 'tuyet-ky':n=>({run:shot(2+n,'drive',null,true)}),
 'thoat-hiem':n=>({run:a=>a.point(0,'',[10-n,10])}),
 'nghet-tho':n=>({final:true,score:[11,8+n]}),
 'tran-sach':n=>({run:point('Giao hỏng',1-n,1,1)}),
 'nam-cham':n=>({run:point('Trúng người',4+n)}),
 'tiec-som':n=>({loss:true,run:a=>a.point(1,'',[10,6-n])}),
 'trung-ngong':n=>({loss:true,score:[1-n,11]}),
 'va-luoi':n=>({run:point('Chạm lưới',19+n)}),
 'bep-truong':n=>({run:point('Đà vào vùng bếp',2+n)}),
 'tuong-dai':n=>({run:point('Bóng nảy 2 lần',7+n)}),
 'khai-mac':n=>({run:point('Quá 10 giây chưa giao',2+n,1,0)}),
 'moi-co':n=>({by:[8,0],run:shot(4+n,'lob')}),
 'di-nhe':n=>({run:shot(1-n,'drive')}),
 'troi-do':n=>({run:a=>{shot(2,'drive','ok')(a);shot(2+n,'drive','early')(a)}}),
 'lo-tay':n=>({run:point('Trúng người',4+n,0)}),
 'khach-moi':n=>({dbl:true,winners:[1-n,2]}),
 'ganh':n=>({dbl:true,by:[6+n,4-n]}),
 'sai-nguoi':n=>({dbl:true,run:point('Đỡ giao sai người',2+n)}),
 'duong-sinh':n=>({hour:6-n}),
 'tuan-loc':n=>({vo:true,month:4+n})
}
for(const id of [...bo.khoanhKhac,...bo.gioiOi])test(id+' sát mốc và vừa đủ',()=>{
 for(const n of [0,1]){
  const {play,api,ctx,read}=lap()
  if(cases[id]){
   const o=cases[id](n)
   ctx.now=new Date(2026,o.month??5,1,o.hour??5)
   play(o)
  }else if(id==='cat-toc')rep(49+n,api.toc)
  else if(id==='da-phong-cach')rep(3+n,i=>play({style:['banger','dinker','speedster','allcourt'][i]}))
  else if(id==='thay-ban')rep(7+n,i=>play({dbl:true,mate:chars[i+1]}))
  else if(id==='bo-doi')rep(9+n,()=>play({dbl:true}))
  else if(id==='oan-gia')rep(4+n,()=>play({loss:true}))
  else if(id==='ghe-nhua')rep(4+n,()=>play({kind:'watch'}))
  else assert.fail(id)
  assert.equal(!!read().mo[id],!!n)
 }
})
test('danh mục, từng ô ngoài sân và dữ liệu cũ',()=>{
 assert.equal(new Set(Object.values(bo).flat()).size,CATALOG.length+92)
 assert.equal(bac.length,7)
 for(const k of chars)for(const n of [5,15,50])for(const x of [n-1,n]){
  const s=gop(),d={wt:{mas:{[k]:{w:x}}},wins:9}
  for(const t of [1,2])assert.equal(tienDo(s,d,t).thang,x+9)
  assert.equal(s.mo[k+'-'+n],x===n?1:undefined)
 }
 for(const k of Object.values(KHOA))for(const h of [2,3]){
  const s=gop(),b=Object.fromEntries(k.bai.map((a,i)=>[a.id,{h:i?3:h}]))
  tienDo(s,{hv:{b}},1);assert.equal(!!s.mo['khoa-'+k.id],h===3)
 }
 for(const id of bo.dauSan){
  const {play,read}=lap()
  play({loss:true,san:id.slice(4)});assert.ok(!read().mo[id])
  play({san:id.slice(4)});assert.ok(read().mo[id])
 }
 for(const id of bo.cup){
  const [k,lvl]=id.split('-'),{play,read}=lap()
  for(const final of [false,true]){
   play({kind:'tour',lvl,final,dbl:k==='doi'})
   assert.equal(!!read().mo[id],final)
  }
 }
 const s=gop()
 tienDo(s,{cups:{easy:3,mid:1,hard:1},wt:{ev:{'cipu-open':{best:40}}}})
 assert.ok(!s.mo['san-hanoi'])
 assert.deepEqual(bo.cup.filter(id=>s.mo[id]),['don-easy','don-mid','don-hard'])
 for(const id of new Set([...bo.keVot,...bo.hoChieu])){
  assert.ok(!s.mo[id])
  tienDo(s,bo.hoChieu.includes(id)?{qua:{owned:{[id]:1}}}:{items:[id]})
  assert.ok(s.mo[id])
 }
 tienDo(s,{wt:{ev:{'cipu-open':{best:70}}}})
 assert.ok(s.mo['san-hanoi'])
})
test('gộp máy ngoại tuyến, mỗi ngày chỉ một lần, không mất ngày mở',()=>{
 const a=lap(),b=lap({},'b')
 for(const m of [a,b]){m.play({kind:'mp'});m.api.ngay('2026-01-31')}
 a.api.ngay('2026-02-01')
 const s=gop(a.read(),b.read(),a.read())
 assert.equal(tienDo(s).thang,2);assert.equal(tienDo(s).ngay,2)
 assert.deepEqual(gop(s,s),s)
 assert.equal(gop(s,{v:1,mo:{'san-park':1}}).mo['san-park'],1)
 assert.ok(JSON.stringify(s).length<2000)
})
test('đổi chủ, bỏ dở, loại trận, trùng over và lỗi đồng đội',()=>{
 const {api,play,ctx,read}=lap()
 api.start({kind:'match'});ctx.owner='u:B'
 api.over(0,[11,1],{by:[1,0],winners:[1,0]},80)
 for(const kind of ['drill','rank','wt'])play({kind})
 play({nhom:true})
 assert.deepEqual(read(),gop())
 api.start({kind:'match'});point('Trúng người',5)(api)
 play({kind:'mp',dai:90,dbl:true,run:shot(10,'smash')})
 api.over(0,[11,1],{by:[1,0],winners:[1,0]},80)
 assert.equal(api.docLai().thang,1);assert.equal(read().dai,0)
 play({dbl:true,run:a=>rep(10,()=>a.point(1,'Trúng người',[0,0],false,false,3))})
 assert.ok(!bo.gioiOi.concat(bo.khoanhKhac).some(id=>['bua-ta','duong-dai','nam-cham'].includes(id)&&read().mo[id]))
 ctx.owner='guest';assert.deepEqual(read(),gop())
})
test('hỏng, hết chỗ, bậc giữ nguyên và không quá 7',()=>{
 assert.deepEqual(gop(null,[],{v:1,mo:{abc:4},may:{bad:null},dai:-1}),gop())
 const s=gop()
 tienDo(s,{wins:3,learned:true,wt:{mas:{moon:{m:1},lyn:{m:1}}}})
 assert.equal(s.bac,2);tienDo(s);assert.equal(s.bac,2)
 assert.equal(gop({v:1,bac:7}).bac,7)
 assert.equal(gop({v:1,bac:9,daXem:9}).bac,7)
 const a=tao({chu:()=> 'guest',may:'a',doc:()=>null,cu:()=>({}),ghi:()=>{throw Error('quota')}})
 assert.equal(a.ngay('2026-06-15'),null)
})

test('Dink hỏng, nhịp tự động, lỗi của đồng đội và cúp đôi đầu tiên',()=>{
 const d={cups:{}},{play,read}=lap(d)
 play({kind:'tour',lvl:'easy',dbl:true,final:true,run:a=>{
  d.cups.easy=1
  shot(14,'dink','ok')(a)
  a.hit('dink','','late');a.point(1,'Chạm lưới',[1,1],true,false,4)
  rep(3,()=>a.point(1,'Đà vào vùng bếp',[1,1],false,false,3))
 }})
 const {mo}=read()
 assert.ok(mo['doi-easy']&&!mo['don-easy']&&!mo['tay-em']&&!mo['bep-truong'])
 const b=lap()
 b.play({run:a=>{shot(9,'lob','ok')(a);shot(1,'lob','auto')(a);shot(1,'lob','ok')(a)}})
 assert.ok(!b.read().mo['nhip-vang'])
})
test('World Tour chỉ ghi khi kết quả được nhận, không cộng hai lần thắng cũ',()=>{
 const d={wt:{mas:{moon:{m:5,w:5}}}},a=lap(d)
 const p=a.play({kind:'wt',final:true,diff:'pro',run:x=>x.wt({eventId:'world-finals'})})
 assert.equal(p.thang,5);assert.equal(p.finalPro,1)
 assert.equal(a.api.docLai().thang,5)
 assert.ok(a.read().mo['moon-5'])
})

test('Đợt 2 · người mới lên bậc 2 ngày đầu, ba mục tiêu phụ là đủ',async()=>{
 const {keTiep}=await import('../site/su-nghiep-ui.mjs')
 const d={learned:true,wins:2},a=lap(d)
 a.api.ngay('2026-12-25')
 a.play({loss:true,me:'lyn'})
 a.play({loss:true})
 const p=a.api.docLai(),m=keTiep(p)
 assert.equal(m.done,3)
 assert.equal(m.near.k,'thang')
 assert.equal(m.main.v,2)
 assert.ok(m.ratio<1)
 d.wins++
 assert.equal(a.api.docLai().bac,2)
 assert.equal(keTiep(a.api.docLai()).main.k,'easy')
})
test('Đợt 2 · cựu binh nhận đúng một tổng kết, không tụt, Huyền thoại chờ World Finals mức Pro',async()=>{
 const {keTiep}=await import('../site/su-nghiep-ui.mjs')
 const {SEASON}=await import('../site/world-tour.mjs')
 const d={wins:500,learned:true,cups:{easy:1,mid:1,hard:1},hv:{cap:5,b:{},tn:1},
  wt:{mas:Object.fromEntries(chars.map(k=>[k,{w:50,m:50}])),ev:Object.fromEntries(SEASON.events.map(e=>[e.id,{titles:1}]))}}
 const {api,read,play}=lap(d)
 rep(30,i=>api.ngay('2026-01-'+String(i+1).padStart(2,'0')))
 const p=api.docLai()
 assert.equal(p.bac,6)
 assert.equal(p.daXem,0)
 assert.equal(p.changDaDat.length,8)
 assert.equal(keTiep(p).target,7)
 api.daXem(6)
 assert.equal(api.docLai().daXem,6)
 const s=gop(read(),{v:1,bac:2,daXem:2})
 assert.equal(tienDo(s).bac,6)
 assert.equal(s.daXem,6)
 // Thắng chung kết World Finals mức Pro và xong ba mục tiêu phụ thì lên bậc 7, gộp với máy cũ không tụt.
 const thang=diff=>play({kind:'wt',final:true,diff,run:x=>x.wt({eventId:'world-finals'})})
 d.wins=1500
 assert.equal(thang('hard').bac,6)
 assert.equal(thang('pro').bac,6,'mới xong hai mục tiêu phụ')
 rep(6,m=>rep(28,i=>api.ngay('2027-0'+(m+1)+'-'+String(i+1).padStart(2,'0'))))
 const x=api.docLai()
 assert.equal(x.bac,7);assert.ok(x.khungMo.includes(7))
 api.khung(7);assert.equal(api.docLai().khung,7)
 assert.equal(tienDo(gop(read(),{v:1,bac:6,daXem:6})).bac,7)
 assert.equal(keTiep(x).near,undefined)
})
test('Đợt 2 · chọn khung, tháo khung, không dùng khung khóa hay lẫn tài khoản',()=>{
 const {api,ctx,read}=lap()
 api.khung(2)
 assert.equal(api.docLai().khung,0)
 api.khung(1)
 const guest=read()
 assert.equal(api.docLai().khung,1)
 ctx.owner='u:A'
 assert.equal(api.docLai().khung,0)
 ctx.owner='guest'
 ctx.now=new Date(+ctx.now+50)
 api.khung(0)
 for(const s of [gop(guest,read()),gop(read(),guest)])assert.equal(tienDo(s).khung,0)
})

import {tapHop,sauTran} from '../site/bo-suu-tap.mjs'
import {tongBo} from '../site/su-nghiep.mjs'
import {existsSync} from 'node:fs'
const courts=Object.fromEntries(bo.dauSan.map(id=>[id.slice(4),{name:id}]))
test('Đợt 5 · đủ tám bộ, chỉ tính một lần khi vợt trùng Hộ chiếu',()=>{
 const p=tienDo(gop()),tap=tapHop(p,courts)
 assert.equal(tap.tong,CATALOG.length+92)
 assert.equal(tap.co,0)
 assert.equal(tap.nhom.length,8)
 const mo=Object.fromEntries(Object.values(bo).flat().map(id=>[id,1]))
 assert.deepEqual(tongBo(mo),{tong:CATALOG.length+92,co:CATALOG.length+92})
 const full=tapHop({...p,mo},courts)
 assert.equal(full.co,CATALOG.length+92)
 for(const b of full.nhom){
  assert.ok(b.du&&b.hieu)
  for(const x of [b,...b.ds])if(!x.sap)assert.ok(existsSync('site/'+x.anh),x.id||x.anh)
  for(const x of b.ds)assert.ok(x.dk&&x.co&&x.v===x.n)
 }
})
test('Đợt 3 · khóa 20 ô hài và hai bí mật, không lộ luật hay tiến độ',()=>{
 const ds=tapHop(tienDo(gop()),courts).nhom.flatMap(b=>b.ds)
 assert.equal(ds.filter(x=>x.an).length,22)
 for(const x of ds){
  if(x.an){
   assert.ok(x.goi&&!x.dk&&!x.cau&&!x.n&&!x.v)
   if(!x.anh)assert.equal(x.ten,'Ô bí mật')
  }else assert.ok(x.dk&&x.n>0&&x.v===0)
 }
})
test('Đợt 3 · công bố một ô hài, ghi đủ các ô, không phát lại khi mở lại hay đấu tiếp',()=>{
 const a=lap()
 const run=x=>{point('Chạm lưới',20)(x);point('Vô lê trong vùng bếp',3)(x)}
 const p=a.play({run,dai:50}),tap=tapHop(p,courts)
 assert.ok(p.moi.includes('va-luoi')&&p.moi.includes('bep-truong')&&p.moi.includes('duong-dai'))
 assert.equal(sauTran(tap,p.moi).id,'va-luoi')
 assert.equal(sauTran(tap,a.api.docLai().moi),undefined)
 assert.equal(sauTran(tap,a.play({run,dai:50}).moi),undefined)
})
test('Đợt 3 · giữ kỷ lục từng ô theo số lớn nhất, bỏ trận dở và lọc cấp độ',()=>{
 const a=lap(),b=lap({},'b')
 a.api.start({kind:'match',diff:'hard'})
 shot(9,'smash','ok')(a.api)
 a.play({diff:'easy',run:shot(9,'serve','ok')})
 assert.ok(!a.read().best?.['giao-diem']&&!a.read().best?.['nhip-vang'])
 a.play({run:shot(4,'smash','ok')})
 b.play({run:shot(8,'dink','ok')})
 const s=gop(a.read(),b.read(),a.read()),p=tienDo(s)
 assert.equal(p.tienTrinh['nhip-vang'],8)
 assert.equal(p.tienTrinh['tay-em'],8)
 assert.equal(p.tienTrinh['bua-ta'],4)
 assert.ok(!s.mo['bua-ta'])
})
test('Đợt 3 · thẻ nhân vật và tiến độ bài Bạc dùng lại dữ liệu cũ',()=>{
 const b=Object.fromEntries(KHOA.dink.bai.map((x,i)=>[x.id,{h:i<4?3:2}]))
 const p=tienDo(gop(),{wt:{mas:{moon:{w:14}}},hv:{b}})
 const ds=tapHop(p,courts).nhom.flatMap(x=>x.ds)
 assert.deepEqual(ds.filter(x=>x.key==='moon').map(x=>x.v),[5,14,14])
 assert.equal(ds.find(x=>x.id==='khoa-dink').v,4)
})

test('Mốc dài hơi · mục tiêu nào cũng có số đo và nhãn, mốc sau không thấp hơn mốc trước',async()=>{
 const {keTiep}=await import('../site/su-nghiep-ui.mjs')
 const p=tienDo(gop()),cao={}
 for(const [i,[,...o]] of bac.entries()){
  if(!i)continue
  assert.equal(o.length,6)
  for(const x of o)for(const [k,n] of Object.entries(x)){
   assert.ok(Number.isInteger(p[k])||p[k]===0,k)
   assert.ok(n>(cao[k]||0),bac[i][0]+' '+k);cao[k]=n
  }
  const m=keTiep(p,i+1)
  for(const x of [m.main,...m.sub])assert.ok(x.label&&!x.label.includes('@'),x.k)
 }
})
test('Mốc dài hơi · bậc đã đạt theo mốc cũ không tụt, người mới theo mốc mới',()=>{
 const d={wins:60,learned:true,cups:{easy:1,mid:1},hv:{cap:3,b:{}},wt:{mas:{},ev:{'cipu-open':{titles:1},'park-series':{titles:1}}}}
 const cu=gop({v:1,bac:4})
 assert.equal(tienDo(cu,d).bac,4)
 const {api}=lap(d)
 for(let i=1;i<=10;i++)api.ngay('2026-01-'+String(i).padStart(2,'0'))
 assert.equal(api.docLai().bac,3)
})
test('Mốc dài hơi · thẻ nấc 2 và huy chương Vàng đếm đúng',()=>{
 const b=Object.fromEntries(KHOA.dink.bai.map((x,i)=>[x.id,{h:i<2?4:3}]))
 const p=tienDo(gop(),{wt:{mas:{moon:{w:15},lyn:{w:14}}},hv:{b}})
 assert.equal(p.theBac,1);assert.equal(p.the,2);assert.equal(p.vang,2)
})

import {nhanThe,guiThe,theCua,anhKhung,tenKiem} from '../site/the-tay-vot.mjs'
import {khungBo} from '../site/su-nghiep.mjs'
import {readFileSync} from 'node:fs'
const moHet=ds=>Object.fromEntries(ds.map((id,i)=>[id,i+1]))
test('Khung đủ bộ · chỉ dùng được khi đủ, giữ qua gộp máy, bảy khung bậc như cũ',()=>{
 for(const [n,k] of Object.entries(khungBo)){
  assert.ok(existsSync('site/'+anhKhung(+n)))
  const a=lap({qua:{owned:k==='hoChieu'?moHet(bo[k]):{}}})
  a.api.docLai();a.api.khung(+n)
  assert.equal(a.api.docLai().khung,k==='hoChieu'?+n:0)
  if(k!=='hoChieu'){
   const s={v:1,may:{},mo:moHet(bo[k].slice(1)),ngay:{},dai:0,bac:1,khung:+n,chonLuc:9}
   assert.equal(tienDo(gop(s)).khung,0,'thiếu một ô')
   s.mo=moHet(bo[k])
   const p=tienDo(gop(gop(),s))
   assert.equal(p.khung,+n)
   assert.deepEqual(p.khungMo,[1,+n])
  }
 }
 for(const x of [8,10,14,'11',null])assert.equal(gop({v:1,khung:x,chonLuc:5,bac:6}).khung,0)
})
test('Thẻ · tự lấy món mới nhất, chỉ nhận thứ đã mở, lần chọn sau thắng khi gộp',()=>{
 const a=lap()
 a.ctx.now=new Date(2026,5,1,9);a.play({score:[0,11],loss:true})
 a.ctx.now=new Date(+a.ctx.now+1000)
 a.play({san:'hall',run:x=>x.hit('drive')})
 let p=a.api.docLai()
 assert.equal(p.tv.kiem,'trung-ngong')
 assert.ok(p.tv.ghim.includes('san-hall'))
 a.api.the({ghim:['trung-ngong','san-hall','san-paris','trung-ngong','__proto__']})
 assert.deepEqual(a.api.docLai().tv,{kiem:'trung-ngong',ghim:['trung-ngong','san-hall']})
 a.api.the({kiem:'bep-truong'})
 assert.equal(a.api.docLai().tv.kiem,'')
 const cu=a.read()
 a.api.the({kiem:'trung-ngong',ghim:[]})
 for(const s of [gop(cu,a.read()),gop(a.read(),cu)])assert.deepEqual(tienDo(s).tv,{kiem:'trung-ngong',ghim:[]})
 p=a.api.docLai()
 const t=theCua(p,courts,4)
 assert.equal(t.kiem,'Trứng ngỗng');assert.deepEqual(t.so.map(x=>x[0]),[p.thang,4,1])
})
test('Thẻ · máy kia gửi bậy thì bỏ, không nhận chữ hay đường dẫn',()=>{
 for(const x of [undefined,null,'a',{},{b:0},{b:8},{b:'2'}])assert.equal(nhanThe(x,courts),null)
 const t=nhanThe({b:4,k:'<img src=x>',g:['san-hanoi','san-hanoi','../x','bep-truong'],f:6,ten:'<b>'},courts)
 assert.deepEqual([t.ten,t.kiem,t.khung,t.ghim.map(g=>g.id)],['Vận động viên','',0,['san-hanoi']])
 assert.equal(nhanThe({b:4,k:'constructor',g:'abc',f:'x'},courts).kiem,'')
 assert.equal(nhanThe({b:4,k:'gioiOi',f:13},courts).khung,13)
 assert.equal(tenKiem('gioiOi'),'Thánh tấu hài')
 const p=lap({cups:{easy:1}}).api.docLai()
 assert.ok(nhanThe(JSON.parse(JSON.stringify(guiThe(p))),courts))
})
test('Trận Giải nhóm và Xếp hạng không vào Thành tựu',()=>{
 const a=lap()
 a.api.docLai()
 for(const o of [{nhom:true},{nhom:true,kind:'mp'},{kind:'rank'}])assert.equal(a.play(o),undefined)
 assert.equal(a.api.docLai().thang,0)
 assert.match(readFileSync('site/index.html','utf8'),/S8\.kind==='match'&&w===0&&!GRP\.play\)\{wins\+\+/)
})
test('Nhà vô địch · cần Singapore và Tokyo, không cần Paris',()=>{
 const ev=ds=>({wins:750,learned:true,cups:{easy:1,mid:1,hard:1},hv:{cap:5,b:{},tn:1},
  wt:{mas:Object.fromEntries(chars.map(k=>[k,{w:50,m:50}])),ev:Object.fromEntries(ds.map(id=>[id,{titles:1}]))}})
 const vn=['cipu-open','park-series','lantern-masters','arena-finals']
 assert.equal(lap(ev([...vn,'singapore-open','paris-invitational'])).api.docLai().bac,5)
 const p=lap(ev([...vn,'singapore-open','tokyo-masters'])).api.docLai()
 assert.equal(p.bac,6);assert.equal(p.quocTe,2)
})

test('Camille vào chỗ Mr.Pick: bộ Đội hình đã đủ thì vẫn đủ, thẻ và số trận Mr.Pick còn nguyên',async()=>{
 const {bo,gop,tienDo,tongBo,oCua,coO,boCua}=await import('../site/su-nghiep.mjs'),{tapHop,oTheoMa}=await import('../site/bo-suu-tap.mjs'),{NV_TRUOC}=await import('../site/nhan-vat.mjs')
 const cu=NV_TRUOC.flatMap(k=>[5,15,50].map(n=>k+'-'+n)),mo=Object.fromEntries(cu.map((id,i)=>[id,i+1])),old={v:1,may:{a:{mrpick:60,'ban-mrpick':12}},mo:{...mo,'choi-mrpick':3},ngay:{},dai:0,bac:3,the:{kiem:'doiHinh',ghim:['mrpick-50'],luc:9}}
 const s=gop(old);assert.equal(s.mo['mrpick-50'],mo['mrpick-50']);assert.equal(s.may.a.mrpick,60);assert.equal(s.may.a['ban-mrpick'],12);assert.deepEqual(s.the.ghim,['mrpick-50'])
 const p=tienDo(s,{},1000);assert.equal(p.tienTrinh.mrpick,60);assert.equal(p.tienTrinh.camille,0);assert.ok(p.kiemMo.includes('doiHinh'));assert.deepEqual([p.the,p.theBac,p.theVang],[9,9,9]);assert.deepEqual(p.tv,{kiem:'doiHinh',ghim:['mrpick-50']})
 assert.deepEqual(tongBo(p.mo,['doiHinh']),{co:27,tong:27});assert.ok(!p.mo['camille-5'])
 const san=Object.fromEntries(bo.dauSan.map(x=>[x.slice(4),{name:'S'}])),b=tapHop(p,san).nhom.find(x=>x.k==='doiHinh')
 assert.deepEqual([b.ds.length,b.co,b.tong,b.du],[30,27,27,true]);assert.ok(b.ds.filter(x=>!x.id.startsWith('camille')).every(x=>x.co));assert.equal(b.ds.find(x=>x.id==='mrpick-15').anh,'an/av/mrpick.png')
 // thắng bằng Camille: có thẻ Camille, ba thẻ Mr.Pick vẫn hiện, tổng không đổi
 const q=tienDo(gop({...old,may:{a:{mrpick:60,camille:6}}}),{},2000);assert.ok(q.mo['camille-5']&&!q.mo['camille-15'])
 const c=tapHop(q,san).nhom.find(x=>x.k==='doiHinh');assert.deepEqual([c.ds.length,c.co,c.tong],[30,27,27]);assert.deepEqual(oCua(q.mo,'doiHinh').slice(-4),['camille-50','mrpick-5','mrpick-15','mrpick-50']);assert.deepEqual(oCua({'choi-mrpick':1},'doiHinh').length,30)
 assert.equal(oTheoMa('mrpick-5',san).ten,'Mr.Pick · 5 trận');assert.equal(oTheoMa('camille-5',san).ten,'Camille · 5 trận');assert.equal(boCua('mrpick-5'),'doiHinh');assert.equal(oTheoMa('mrpick-6',san),null)
 // người mới không thấy Mr.Pick
 const m=tapHop(tienDo(gop({v:1}),{},1),san).nhom.find(x=>x.k==='doiHinh');assert.equal(m.ds.length,27);assert.ok(m.ds.every(x=>!x.co&&!x.id.startsWith('mrpick')));assert.ok(!coO({},'camille-5'))
})
