import {tapHop,sauTran} from './bo-suu-tap.mjs'
import {khungBo} from './su-nghiep.mjs'

export const tabs=o=>`<nav class="bt-tabs" aria-label="Thành tựu">
 <button data-view="0" aria-pressed="${o==='bac'}">Thành tựu</button>
 <button data-bo="all" aria-pressed="${o==='bo'}">Bộ sưu tập</button>
 <button data-the aria-pressed="${o==='the'}">Thẻ tay vợt</button></nav>`

const coKhung=k=>Object.values(khungBo).includes(k)
const track=(v,n)=>`<span class="sn-track"><i style="width:${100*v/n}%"></i></span>`
function hinh(x){
 return x.anh?`<img src="${x.anh}" alt="">`:'<span class="bt-question">?</span>'
}
function bia(b){
 return `<button class="bt-cover bt-${b.k}" data-bo="${b.k}">
 <span class="bt-art">${hinh(b)}</span><b>${b.ten}</b>
 <span class="bt-count">${track(b.co,b.tong)}${b.co}/${b.tong}</span>
 ${b.du?'<small>✓ '+b.hieu+'</small>':''}</button>`
}
function card(x,extra=''){
 const progress=x.sap?'Sắp có':x.an?'Gợi ý ›':x.co?'✓ Đã có':x.v+'/'+x.n
 return `<button class="bt-item ${x.co?'has':x.daCo?'part':''}" data-o="${x.id}">
 <span class="bt-art">${hinh(x)}</span>
 <b>${x.ten}</b>${extra}<small>${progress}</small></button>`
}
function grid(b){
 if(b.k==='doiHinh'){
  const cards=b.ds.filter(x=>x.n===5).map(x=>{
   const steps=b.ds.filter(z=>z.key===x.key)
   const next=steps.find(z=>!z.co)||steps[steps.length-1]
   return card({...next,daCo:steps.some(x=>x.co)},'<span class="bt-dots">'+steps.map(s=>s.co?'●':'○').join(' ')+'</span>'+track(next.v,next.n))
  })
  return '<div class="bt-grid">'+cards.join('')+'</div>'
 }
 if(b.ds[0].nhom){
  return [...new Set(b.ds.map(x=>x.nhom))].map(name=>{
   const ds=b.ds.filter(x=>x.nhom===name)
   return `<h2>${name}<small>${ds.filter(x=>x.co).length}/${ds.length}</small></h2>
   <div class="bt-grid">${ds.map(x=>card(x)).join('')}</div>`
  }).join('')
 }
 return '<div class="bt-grid">'+b.ds.map(x=>card(x,b.k==='khoanhKhac'?'<span class="bt-rule">'+(x.goi&&!x.co?x.goi:x.dk)+'</span>':'')).join('')+'</div>'
}

export function ganBo({box,hien,doc,courts,di,luiThe}){
 let tap,bo,viTri=0,cuon=0
 const back=label=>`<header><button data-btback aria-label="Trở về">‹</button>${label}</header>`
 const note=document.getElementById('snNew')
 function load(){
  const p=doc()
  tap=p?tapHop(p,courts):null
  return !!tap
 }
 function all(){
  if(!load())return
  bo=null
  const next=tap.nhom.flatMap(b=>b.ds).filter(x=>!x.co&&!x.an&&!x.sap).sort((a,b)=>b.v/b.n-a.v/a.n)[0]
  hien(`<header><button data-close aria-label="Trở về">‹</button>Thành tựu</header>${tabs('bo')}
  <section class="bt-wrap"><div class="sn-card bt-total"><strong>${tap.co}</strong> trong ${tap.tong} ô
  ${track(tap.co,tap.tong)}<p>${tap.co===tap.tong?'Bạn đã sưu tầm đủ mọi bộ!':'Đủ mỗi bộ, bạn nhận một danh hiệu.'}</p></div>
  ${next?`<button class="bt-next" data-tip="${next.id}">${hinh(next)}<span>${next.dk}<small>${next.v}/${next.n} · ${next.ten}</small></span>›</button>`:''}
  <div class="bt-covers">${tap.nhom.map(bia).join('')}</div></section>`)
 }
 function open(k){
  if(!load())return
  bo=tap.nhom.find(b=>b.k===k)
  if(!bo)return
  hien(back(bo.ten)+`<section class="bt-wrap bt-${bo.k}" data-btpage="bo">
  <div class="bt-banner">${hinh(bo)}<div><strong>${bo.co} trong ${bo.tong} ô</strong>
  <p>${bo.dk}</p>${bo.du?'✓ ':'Đủ bộ nhận danh hiệu '}<b>${bo.hieu}</b>${coKhung(bo.k)?' và khung ảnh':''}${bo.du?`<button data-the>Dùng trên Thẻ tay vợt</button>`:''}</div></div>
  ${grid(bo)}</section>`)
 }
 function detail(id){
  bo=tap.nhom.find(b=>b.ds.some(x=>x.id===id))
  const x=bo.ds.find(x=>x.id===id)
  const steps=x.key?bo.ds.filter(z=>z.key===x.key):[]
  hien(back(bo.ten)+`<section class="bt-wrap bt-detail bt-${bo.k}" data-btpage="o">
   <div class="sn-card"><div class="bt-art ${x.co?'has':''}">${hinh(x)}</div>
   <h1>${x.ten}</h1>
   ${x.an||x.sap?'<p>'+(x.goi||x.dk)+'</p>':`
   <p>${x.dk}</p>
   ${x.cau?'<blockquote>'+x.cau+'</blockquote>':''}
   ${steps.map(z=>'<div class="bt-step">Nấc '+(steps.indexOf(z)+1)+' · '+z.n+' trận <b>'+(z.co?'✓ Đã có':z.v+'/'+z.n)+'</b>'+track(z.v,z.n)+'</div>').join('')}
   ${x.co?'<p>✓ Đã mở ngày '+new Date(x.ngay).toLocaleDateString('vi-VN')+'</p>':`
    ${steps.length?'':x.v+'/'+x.n+track(x.v,x.n)}
    <button class="sn-gold" data-di="${x.id}">Đi ngay</button>`}`}
    <button data-btback>Về bộ ${bo.ten}</button></div></section>`)
 }
 function lui(){
  const page=box.querySelector('[data-btpage]')?.dataset.btpage
  if(page==='o'){open(bo.k);box.scrollTop=cuon}
  else if(page==='bo'){all();box.scrollTop=viTri}
  else if(page)luiThe()
  else box.close()
 }
 function click(d){
  if(d.bo){viTri=box.scrollTop;d.bo==='all'?all():open(d.bo)}
  if(d.tip)viTri=box.scrollTop
  if(d.o||d.tip){cuon=d.tip?0:box.scrollTop;detail(d.o||d.tip)}
  if('btback' in d)lui()
  if(d.di){box.close();di(bo.k,d.di)}
 }
 document.addEventListener('keydown',e=>{
  if(box.open&&e.key==='Escape'){e.preventDefault();e.stopPropagation();if(!e.repeat)lui()}
 },true)
 box.addEventListener('cancel',e=>{e.preventDefault();lui()})
 function bao(result){
  note.hidden=true
  if(!result?.moi?.length)return
  const x=sauTran(tapHop(result,courts),result.moi)
  if(!x)return
  note.innerHTML=hinh(x)+'<span>'+x.ten+'<small>'+ (x.cau||'Mới · '+x.dk)+(x.them?' · và '+x.them+' món nữa':'')+'</small></span>›'
  note.hidden=false
  note.onclick=()=>{if(load()){viTri=cuon=0;detail(x.id)}}
 }
 return {click,bao,lui,open}
}
