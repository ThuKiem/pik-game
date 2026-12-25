// Màn Thẻ tay vợt: thẻ, khung ảnh, danh hiệu sau chữ “kiêm”, ba món ghim và ảnh gửi bạn.
import {tapHop} from './bo-suu-tap.mjs'
import {tabs} from './bo-suu-tap-ui.mjs'
import {theCua,veAnh,anhKhung,anhBac,tenKhung,tenKiem,phuKin,oTen} from './the-tay-vot.mjs'
import {khungBo} from './su-nghiep.mjs'

const back=t=>`<header><button data-btback aria-label="Trở về">‹</button>${t}</header>`
const mon=o=>`<span class="tv-mon ${phuKin(o.k)?'kin':''}"><img src="${o.anh}" alt=""></span>`

export function ganThe({box,hien,api,courts,avatar,name,cup,web,sanh,loi}){
 let p,o=0,anh=null,cuon=0
 const $=s=>box.querySelector(s)
 function bo(){if(anh)URL.revokeObjectURL(anh.url);anh=null}
 function mo(giu){
  p=api.docLai()
  if(!p)return
  const t=theCua(p,courts,cup())
  const khung=[1,2,3,4,5,6,7,...Object.keys(khungBo).map(Number)]
  hien(`<header><button data-close aria-label="Trở về">‹</button>Thành tựu</header>${tabs('the')}
  <main><div><section class="tv-the"><div>
   <div class="tv-dau"><b>PIK!</b><span><img src="${anhBac(t.bac)}" alt="">Bậc ${t.bac}</span></div>
   <span class="tv-mat"><img class="tv-av" src="${avatar()}" alt="">${t.khung?`<img class="tv-vien" src="${anhKhung(t.khung)}" alt="">`:''}</span>
   <h1 id="tvTen"></h1>
   <p><b>${t.ten}</b>${t.kiem?' kiêm '+t.kiem:''}</p>
   <div class="tv-so">${t.so.map(([n,s])=>`<span><b${n>9999?' class="dai"':''}>${n.toLocaleString('vi-VN')}</b>${s}</span>`).join('')}</div>
   <div class="tv-ghim">${[0,1,2].map(i=>{const g=t.ghim[i];return `<button data-ghim="${i}" aria-label="${g?'Đổi món ghim '+g.ten:'Chọn món ghim '+(i+1)}">${g?mon(g)+g.ten:'<span class="tv-mon trong">+</span>Chọn món ghim'}</button>`}).join('')}</div>
  </div></section>
  <button class="sn-gold" data-anhthe>Gửi ảnh cho bạn</button></div>
  <div><section class="sn-card"><h2>Khung ảnh</h2><div class="tv-khung">${khung.map(n=>{
   const co=p.khungMo.includes(n)
   return `<button data-tvkhung="${p.khung===n?0:n}" aria-pressed="${p.khung===n}" ${co?'':'disabled'}><img src="${anhKhung(n)}" alt="">${tenKhung(n)}${co?'':`<small>${khungBo[n]?'Đủ bộ':'Bậc '+n}</small>`}</button>`}).join('')}</div></section>
  <section class="sn-card"><h2>Ghép sau chữ “kiêm”</h2>${p.kiemMo.length?`<div class="tv-kiem"><button data-kiem="" aria-pressed="${!p.tv.kiem}">Để trống</button>${
   p.kiemMo.map(k=>`<button data-kiem="${k}" aria-pressed="${p.tv.kiem===k}">${tenKiem(k)}</button>`).join('')}</div>`:
   '<p>Mở ô Giời ơi đất hỡi hoặc gom đủ một bộ để có danh hiệu ghép.</p>'}</section></div></main>`)
  $('#tvTen').textContent=name()
  if(giu)box.scrollTop=cuon
 }
 function chon(i){
  o=i;cuon=box.scrollTop
  const nhom=tapHop(p,courts).nhom.map(b=>({...b,ds:b.ds.filter(x=>x.co&&!x.sap)})).filter(b=>b.ds.length)
  const thay=new Set() // vợt World Tour nằm ở cả Hộ chiếu và Kệ vợt, chỉ hiện một lần
  hien(back('Chọn món ghim')+`<section class="bt-wrap" data-btpage="ghim">${nhom.length?
   (p.tv.ghim[i]?'<button data-chon="">Bỏ món đang ghim</button>':'')+nhom.map(b=>{
    const ds=b.ds.filter(x=>!thay.has(x.id)&&thay.add(x.id))
    return ds.length?`<h2>${b.ten}</h2><div class="bt-grid bt-${b.k}">${ds.map(x=>`<button class="bt-item has" data-chon="${x.id}" aria-pressed="${p.tv.ghim.includes(x.id)}">
    <span class="bt-art"><img src="${x.anh}" alt=""></span><b>${oTen(x.id,courts)}</b>${p.tv.ghim.includes(x.id)?'<small>Đang ghim</small>':''}</button>`).join('')}</div>`:''}).join(''):
   '<div class="sn-card"><h2>Chưa có món nào</h2><p>Mở một ô trong Bộ sưu tập là ghim được lên thẻ.</p><button class="sn-gold" data-bo="all">Xem Bộ sưu tập</button></div>'}</section>`)
 }
 function ghim(id){
  const ds=p.tv.ghim.slice(),cu=ds.indexOf(id)
  if(!id)ds.splice(o,1)
  else if(cu>=0){if(o<ds.length)[ds[cu],ds[o]]=[ds[o],ds[cu]]}
  else ds[Math.min(o,ds.length)]=id
  api.the({ghim:ds});mo(true)
 }
 async function xemAnh(){
  cuon=box.scrollTop
  bo()
  hien(back('Ảnh thẻ')+'<section class="bt-wrap tv-anh" data-btpage="anhthe"><p>Đang vẽ ảnh…</p></section>')
  const trang=$('.tv-anh')
  try{
   const blob=await veAnh({the:theCua(p,courts,cup()),ten:name(),avatar:avatar(),web})
   if(!trang.isConnected)return
   const tep=typeof File==='function'?new File([blob],'the-tay-vot-pik.png',{type:'image/png'}):null
   anh={url:URL.createObjectURL(blob),tep}
   const gui=!!(tep&&navigator.canShare?.({files:[tep]}))
   trang.innerHTML=`<img src="${anh.url}" alt="Ảnh thẻ tay vợt">${gui?'<button class="sn-gold" data-gui>Gửi cho bạn</button>':''}<button ${gui?'':'class="sn-gold"'} data-luu>Lưu ảnh về máy</button><p role="status"></p>`
  }catch(e){loi(e);if(trang.isConnected)trang.innerHTML='<p>Chưa vẽ được ảnh.</p><button class="sn-gold" data-anhthe>Thử lại</button>'}
 }
 const bao=s=>{const e=$('.tv-anh [role=status]');if(e)e.textContent=s}
 async function gui(){
  try{await navigator.share({files:[anh.tep],title:'Thẻ tay vợt PIK!'})}
  catch(e){if(e?.name!=='AbortError'){loi(e);bao('Chưa gửi được. Bạn lưu ảnh về máy rồi gửi nhé.')}}
 }
 function luu(){
  const a=document.createElement('a')
  a.href=anh.url;a.download='the-tay-vot-pik.png';box.append(a);a.click();a.remove()
  bao('Nếu ảnh chưa tự lưu, bạn nhấn giữ vào ảnh để lưu.')
 }
 function click(d){
  if('the' in d)mo()
  if(d.tvkhung){cuon=box.scrollTop;api.khung(+d.tvkhung);sanh();mo(true)}
  if('kiem' in d){cuon=box.scrollTop;api.the({kiem:d.kiem});mo(true)}
  if(d.ghim)chon(+d.ghim)
  if('chon' in d)ghim(d.chon)
  if('anhthe' in d)xemAnh()
  if('gui' in d&&anh)gui()
  if('luu' in d&&anh)luu()
 }
 return {click,lui:()=>{bo();mo(true)}}
}
