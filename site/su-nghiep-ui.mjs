import {tabs,ganBo} from './bo-suu-tap-ui.mjs'
import {ganThe} from './the-tay-vot-ui.mjs'
import {anhBac,anhKhung} from './the-tay-vot.mjs'
import {bac} from './su-nghiep.mjs'
import {SEASON} from './world-tour.mjs'

const ten=n=>bac[n-1][0]
const anh=(n,loai)=>loai?anhKhung(n):anhBac(n)
const nhan={
 thang:'Thắng @ trận',hoc:'Hoàn thành Học chơi',ngay:'Xong @ Thử thách ngày',bai:'Đạt @ bài Học viện',
 wt:'Đấu trận World Tour đầu tiên',choi:'Chơi với @ nhân vật khác nhau',easy:'Vô địch Giải Dễ',
 cap:'Lên Cấp @ Học viện',hn:'Vô địch chặng Hà Nội',nhanVat:'Thắng với @ nhân vật',san:'Thắng ở @ sân',
 mid:'Vô địch Giải Vừa',chang:'Vô địch @ chặng World Tour',doi:'Thắng @ trận đôi',vn:'Vô địch cả 4 chặng Việt Nam',
 hard:'Vô địch Giải Khó',khoanhKhac:'Có @ ô Khoảnh khắc',the:'Có @ thẻ nhân vật nấc 1',theBac:'Có @ thẻ nhân vật nấc 2',
 quocTe:'Vô địch Singapore, Tokyo và Paris',cup:'Đủ Tủ cúp đơn và đôi',finalPro:'Vô địch World Finals mức Pro',
 tn:'Tốt nghiệp Học viện',vang:'Đạt @ huy chương Vàng Học viện',
 bo:'Đủ @ bộ sưu tập ngoài bộ hài',theVang:'Có @ thẻ nhân vật nấc 3'
}
function muc(o,p){
 const [k]=Object.keys(o),n=o[k],v=Math.min(n,p[k]||0)
 return {k,n,v,label:nhan[k].replace('@',n),ok:v===n,ratio:v/n}
}
export function keTiep(p,target=Math.min(7,p.bac+1)){
 const [,a,...rest]=bac[target-1],main=muc(a,p),sub=rest.map(o=>muc(o,p))
 const done=sub.filter(x=>x.ok).length
 const con=[main,...(done<3?sub:[])].filter(x=>!x.ok).sort((a,b)=>b.ratio-a.ratio)
 const ratio=(main.ratio+sub.map(x=>x.ratio).sort((a,b)=>b-a).slice(0,3).reduce((v,x)=>v+x,0))/4
 return {main,sub,done,near:con[0],ratio,target}
}
const bar=x=>`<span class="sn-track"><i style="width:${100*x}%"></i></span>`
const icon=n=>`<img alt="" src="${anh(n)}">`
function qua(n,av){
 return `<div class="sn-gifts"><div><span class="sn-frame"><img class="sn-face" src="${av}" alt=""><img src="${anh(n,'khung')}" alt=""></span>Khung ảnh</div>
 <div><strong>${ten(n)}</strong>Danh hiệu</div></div>`
}
function hang(x){
 return `<button data-go="${x.k}" class="sn-row ${x.ok?'ok':''}" ${x.ok?'disabled':''}><i>${x.ok?'✓':''}</i>
 <span>${x.label}${x.ok?'':bar(x.ratio)}</span><small>${x.ok?'Xong':x.v+'/'+x.n+' ›'}</small></button>`
}
export function gan({api,go,avatar,name,courts,di,cup,web,loi,khungDoi}){
 const $=id=>document.getElementById(id),box=$('snDialog'),home=$('snHome'),line=$('snLine')
 const bt=ganBo({box,hien,doc:api.docLai,courts,di,luiThe:()=>the.lui()})
 const the=ganThe({box,hien,api,courts,avatar,name,cup,web,sanh,loi})
 let p,sel,prior
 function sanh(){
  const x=api.docLai()
  if(!x){p=null;home.textContent='Thành tựu';home.disabled=true;$('snFrame').hidden=true;return}
  home.disabled=false
  p=x
  home.innerHTML='<b>'+ten(p.bac)+'</b>'+icon(p.bac)
  home.setAttribute('aria-label','Danh hiệu '+ten(p.bac)+' · Bậc '+p.bac+' · Mở Thành tựu')
  const frame=$('snFrame')
  frame.hidden=!p.khung
  if(p.khung)frame.src=anh(p.khung,'khung')
  const after=$('snAfter')
  after.hidden=!p.khung||line.hidden
  if(!after.hidden)after.src=frame.src
  khungDoi()
 }
 function hien(html,celebrate=false){
  box.classList.toggle('sn-win',celebrate)
  box.innerHTML=html
  if(!box.open)box.showModal()
  box.scrollTop=0
 }
 function tong(first){
  const n=p.bac
  hien(`<section class="sn-prize"><div>${first?'Thành tựu của bạn tới nay':'<span id="snName"></span> đã lên bậc '+n}</div>
  <h1>${ten(n)}</h1>${icon(n)}<p>${first?'Bậc '+n+' trong 7 · '+p.thang+' trận thắng · '+p.chang+' chặng vô địch':n===2?'Bạn đã thắng 3 trận và hoàn thành 3 mục tiêu phụ.':keTiep(p,n).main.label+' · '+p.thang+' trận thắng'}</p>
  ${qua(n,avatar())}<button class="sn-gold" data-frame="${n}">Dùng khung mới</button>
  <button data-view="${n}">${first?'Xem thành tựu':'Xem bậc kế tiếp'}</button><button data-close>Đóng</button></section>`,true)
  if(!first)$('snName').textContent=name()
  api.daXem(n)
 }
 function xem(n){
  sel=n
  const {main,sub,done,target}=keTiep(p,Math.min(7,n+1))
  const cities=main.k==='vn'?['Hà Nội','Đà Nẵng','Hội An','TP.HCM']:main.k==='quocTe'?['Singapore','Tokyo','Paris']:[]
  const chips=cities.map((city,i)=>{
   const ok=p.changDaDat.includes(SEASON.events[i+(main.k==='vn'?0:4)].id)
   return '<span class="'+(ok?'ok':'')+'">'+(ok?'✓ ':'')+city+'</span>'
  }).join('')
  const status=n===p.bac?'bạn ở đây':n<p.bac?'đã đạt':'chưa đạt'
  const hint=n===p.bac?p.thang+' trận thắng · '+$('hTitles').textContent+' danh hiệu':n===1?'Ai cũng bắt đầu từ đây.':keTiep(p,n).main.label
  hien(`<header><button data-close aria-label="Trở về">‹</button>Thành tựu</header>${tabs('bac')}
  <main><div><section class="sn-card"><div class="sn-badge">${icon(n)}<div>Bậc ${n} trong 7, ${status}<h1>${ten(n)}</h1>${hint}</div></div>
  <div class="sn-ranks">${bac.map(([t],i)=>`<button data-view="${i+1}" aria-label="${t}" aria-pressed="${n===i+1}" class="${i>=p.bac?'locked':''}">${icon(i+1)}</button>`).join('')}</div>
  ${n<=p.bac?`<button class="sn-equip" data-frame="${p.khung===n?0:n}"><img src="${anh(n,'khung')}" alt="">${p.khung===n?'Tháo khung':'Dùng khung'} ${ten(n)}</button>`:''}</section>
  <h2>${n===7?'Huyền thoại':'Lên bậc '+ten(target)}</h2>
  <section class="sn-card sn-main"><small>Mục tiêu chính · ${main.v}/${main.n}</small><h2>${main.label}</h2>
  ${chips?'<div class="sn-chips">'+chips+'</div>':bar(main.ratio)}
  ${target===7?'<p>Bậc 7 đang khóa, chờ xác nhận người chơi thắng Pro.</p>':''}
  ${main.ok?'<b>✓ Đã đạt mục tiêu chính</b>':'<button class="sn-gold" data-go="'+main.k+'">Đi ngay</button>'}</section></div>
  <div><section class="sn-card"><div class="sn-head"><h2>Mục tiêu phụ</h2><span>Cần 3/5 · Đã xong ${done}</span></div>${sub.map(hang).join('')}</section>
  <section class="sn-card"><h2>Quà khi lên bậc ${target}</h2>${qua(target,avatar())}</section></div></main>`)
 }
 function mo(){
  sanh()
  if(!p)return
  if(!p.daXem&&(p.thang||p.bai||p.cup||p.chang||p.wt))return tong(true)
  if(p.daXem&&p.bac>p.daXem)return tong(false)
  api.daXem(p.bac);xem(p.bac)
 }
 home.onclick=line.onclick=mo
 box.onclick=e=>{
  const b=e.target.closest('button')
  if(!b||b.disabled)return
  const d=b.dataset
  if('close' in d)box.close()
  bt.click(d);the.click(d)
  if(d.view){xem(+d.view||p.bac);box.querySelector('.sn-ranks [aria-pressed=true]').focus({preventScroll:true})}
  if('frame' in d){
   api.khung(+d.frame);sanh()
   if(box.classList.contains('sn-win'))box.close()
   else xem(sel)
  }
  if(d.go==='bo'||d.go==='khoanhKhac')bt.click({bo:d.go==='bo'?'all':'khoanhKhac'})
  else if(d.go){box.close();go(d.go)}
 }
 function veSanh(){
  sanh()
  if(p?.daXem&&p.bac>p.daXem&&!box.open)tong(false)
 }
 function start(){
  bt.bao(null);line.hidden=true
  sanh();prior=p?.bac
  if(p&&!p.daXem&&p.bac===1&&!p.thang&&!p.cup&&!p.wt&&!p.bai)api.daXem(1)
 }
 function fin(result,watch){
  bt.bao(result)
  if(watch)return
  if(!result)return
  sanh()
  if(!p)return
  if(p.bac>prior)tong(false)
  const {near,target}=keTiep(p)
  line.hidden=!near
  if(p.khung){$('snAfter').src=anh(p.khung,'khung');$('snAfter').hidden=false}
  if(near)line.innerHTML=icon(target)+'<span>'+near.label+' · '+near.v+'/'+near.n+bar(near.ratio)+'</span>›'
 }
 sanh()
 return {veSanh,sanh,start,fin,lui:bt.lui}
}
