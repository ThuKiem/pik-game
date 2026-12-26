// Chỉ lưu mốc đã mở, kỷ lục và phần chưa được các kho cũ đếm.
import {NV,NV_GOC,NV_CU,MO} from './nhan-vat.mjs'
import {KHOA,chuanHoa,demHuy} from './hoc-vien.mjs'
import {SEASON} from './world-tour.mjs'
import {CATALOG} from './world-tour-rewards.mjs'

// nv: mọi người từng chơi được, kể cả Mr.Pick đã thôi nằm trong danh sách, để số trận cũ còn nguyên.
const nv=[...NV,...NV_CU], san='park hall lantern ciputra hanoi singapore tokyo paris danang hcm newyork'.split(' ')
const muc=['easy','mid','hard'], lo='allcourt banger dinker speedster'.split(' ')
const khoa=Object.values(KHOA), chang=SEASON.events
const nac=[5,15,50]
export const bo={
 hoChieu:CATALOG.map(x=>x.id),
 cup:muc.flatMap(k=>['don-'+k,'doi-'+k]),
 doiHinh:NV_GOC.flatMap(k=>nac.map(n=>k+'-'+n)),
 dauSan:san.map(k=>'san-'+k),
 kyNang:khoa.map(k=>'khoa-'+k.id),
 khoanhKhac:'duong-dai nhip-vang tay-em bua-ta tuong-thep giao-diem tuyet-ky thoat-hiem da-phong-cach bo-doi nghet-tho tran-sach'.split(' '),
 gioiOi:'nam-cham tiec-som trung-ngong oan-gia va-luoi bep-truong tuong-dai khai-mac moi-co di-nhe troi-do lo-tay khach-moi ganh sai-nguoi thay-ban ghe-nhua duong-sinh tuan-loc cat-toc'.split(' '),
 keVot:[...CATALOG.filter(x=>x.slot==='paddle').map(x=>x.id),'vot-vang','vot-legend','vot-phuong-hoang','vot-thu-khoa','vot-ba-muoi-ngay','vot-trang-luoi']
}
// Camille vào chỗ Mr.Pick (26/12/2026): thẻ Mr.Pick đã mở vẫn còn và tính thay thẻ Camille cùng nấc, nên bộ đã đủ thì vẫn đủ.
const theCu=nac.map(n=>'mrpick-'+n), theMo=MO.flatMap(k=>nac.map(n=>k+'-'+n)), thayCho=id=>/^camille-\d+$/.test(id)?id.replace('camille','mrpick'):''
export const coO=(mo,id)=>!!(mo[id]||mo[thayCho(id)])
/** Các ô của một bộ theo người chơi này: thẻ của người mở thêm sau và (với ai từng chơi) ba thẻ Mr.Pick nằm cuối bộ. Tổng vẫn đếm trên 27 thẻ của chín người, nên ai đã đủ bộ thì vẫn đủ. */
export const oCua=(mo,k)=>k==='doiHinh'?[...bo[k],...theMo,...(mo['choi-mrpick']||theCu.some(id=>mo[id])?theCu:[])]:bo[k]
export const boCua=id=>Object.keys(bo).find(k=>bo[k].includes(id))||(theCu.includes(id)||theMo.includes(id)?'doiHinh':undefined)
// Khung thưởng khi đủ bộ (Trung duyệt 25/12). Số từ 11 để không lẫn với khung của bảy bậc.
export const khungBo={11:'hoChieu',12:'dauSan',13:'gioiOi'}
// Mỗi dòng gồm tên, mục tiêu chính và năm mục tiêu phụ. Bậc đã đạt giữ nguyên khi mốc đổi.
export const bac=[
 ['Tân binh'],
 ['Phong trào',{thang:3},{hoc:1},{ngay:1},{bai:3},{wt:1},{choi:2}],
 ['Bán chuyên',{easy:1},{thang:50},{cap:3},{hn:1},{the:5},{san:8}],
 ['Vận động viên',{mid:1},{thang:150},{cap:4},{chang:3},{doi:30},{ngay:20}],
 ['Tuyển thủ',{vn:4},{thang:350},{cap:5},{cup:6},{khoanhKhac:8},{theBac:9}],
 ['Nhà vô địch',{quocTe:2},{thang:750},{tn:1},{bo:3},{theVang:5},{ngay:90}],
 ['Huyền thoại',{finalPro:1},{thang:1500},{vang:30},{bo:5},{theVang:9},{ngay:180}]
]
// Các kỷ lục mới chỉ cần một giá trị lớn nhất, không lưu lịch sử trận.
const kyLuc=['nhip-vang','tay-em','bua-ta','tuong-thep','giao-diem','tuyet-ky']
export function tongBo(mo,nhom=Object.keys(bo)){
 const ids=new Set(nhom.flatMap(k=>bo[k]))
 return {co:[...ids].filter(id=>coO(mo,id)).length,tong:ids.size}
}
const so=x=>Number.isSafeInteger(x)&&x>0?x:0
const ids=new Set([...Object.values(bo).flat(),...theCu,...theMo,...nv.map(k=>'choi-'+k),...lo,...chang.map(e=>e.id),'wt','finalPro'])
const dem=['them','doi','xem','trung','nem','sai',...nv.flatMap(k=>[k,'ban-'+k])]
const tong=(s,k)=>Object.values(s.may).reduce((v,m)=>v+so(m[k]),0)
const khungCo=n=>so(n)&&(n<=7||n in khungBo)?n:0
const oCo=new Set([...Object.values(bo).flat(),...theCu,...theMo])
const kiemCo=new Set([...bo.gioiOi,...Object.keys(bo)])
const maHopLe=k=>/^[a-zA-Z0-9-]{1,40}$/.test(k)&&!Object.prototype.hasOwnProperty.call(Object.prototype,k)
export function gop(...ds){
 const s={v:1,may:{},mo:{},ngay:{},dai:0,bac:1}
 for(const d of ds){
  if(d?.v!==1)continue
  if(so(d.daXem))s.daXem=Math.max(s.daXem||0,Math.min(7,d.daXem))
  if(so(d.chonLuc)>so(s.chonLuc)){
   s.chonLuc=d.chonLuc;s.khung=khungCo(d.khung)
  }
  if(so(d.the?.luc)>so(s.the?.luc)){
   const {kiem,ghim,luc}=d.the
   s.the={kiem:kiemCo.has(kiem)?kiem:'',ghim:Array.isArray(ghim)?[...new Set(ghim.filter(id=>oCo.has(id)))].slice(0,3):[],luc}
  }
  for(const id of kyLuc)if(so(d.best?.[id])){
   const best=s.best??={}
   best[id]=Math.max(best[id]||0,d.best[id])
  }
  s.dai=Math.max(s.dai,so(d.dai))
  s.bac=Math.max(s.bac,Math.min(7,so(d.bac)))
  for(const [id,t] of Object.entries(d.mo||{}))if(ids.has(id)&&so(t))s.mo[id]=Math.min(s.mo[id]||t,t)
  // Một số 31 bit mỗi tháng, hai máy xong cùng ngày cũng chỉ tính một.
  for(const [k,v] of Object.entries(d.ngay||{}))if(/^\d{4}-(0[1-9]|1[012])$/.test(k)&&so(v)<=2147483647&&so(v))s.ngay[k]=(s.ngay[k]||0)|v
  for(const [k,m] of Object.entries(d.may||{})){
   if(!maHopLe(k)||!m||typeof m!=='object')continue
   const a=s.may[k]??={}
   for(const id of dem)if(so(m[id]))a[id]=Math.max(a[id]||0,m[id])
   if(so(m.tran)>so(a.tran)){
    a.tran=m.tran;a.thua=so(m.thua);a.ai=nv.includes(m.ai)?m.ai:''
   }
  }
 }
 return s
}
function mo(s,id,t){if(ids.has(id))s.mo[id]??=t}
export function tienDo(s,d={},t=Date.now()){
 const wt=d.wt||{},hv=chuanHoa(d.hv),co=id=>!!s.mo[id],duBo=k=>bo[k].every(id=>coO(s.mo,id)),soThe=n=>NV.filter(k=>coO(s.mo,k+'-'+n)).length
 const moNeu=(id,b)=>{if(b)mo(s,id,t)}
 for(const k of muc)moNeu('don-'+k,so(d.cups?.[k])&&!co('doi-'+k))
 for(const k of khoa)moNeu('khoa-'+k.id,k.bai.every(b=>hv.b[b.id]?.h>=3))
 for(const id of bo.hoChieu)moNeu(id,so(d.qua?.owned?.[id]))
 for(const id of bo.keVot)moNeu(id,Array.isArray(d.items)&&d.items.includes(id))
 for(const e of chang){
  const v=wt.ev?.[e.id]
  moNeu(e.id,so(v?.titles))
  moNeu('san-'+e.court,co(e.id)||so(v?.best)>=e.pts[1])
  moNeu('wt',so(v?.best)||co(e.id))
 }
 const tienTrinh={...s.best,'duong-dai':s.dai}
 for(const k of khoa)tienTrinh['khoa-'+k.id]=k.bai.filter(b=>hv.b[b.id]?.h>=3).length
 let thang=so(d.wins)+tong(s,'them'),nhanVat=0
 for(const k of nv){
  const m=wt.mas?.[k],w=so(m?.w),n=tong(s,k)+w
  tienTrinh[k]=n
  thang+=w
  if(n)nhanVat++
  moNeu('wt',w||so(m?.m))
  moNeu('choi-'+k,n||so(m?.m))
  for(const x of nac)moNeu(k+'-'+x,n>=x)
 }
 const ban=nv.map(k=>tong(s,'ban-'+k))
 tienTrinh['bo-doi']=Math.max(...ban)
 tienTrinh['da-phong-cach']=lo.filter(co).length
 moNeu('bo-doi',Math.max(...ban)>=10)
 moNeu('thay-ban',ban.filter(Boolean).length>=8)
 moNeu('da-phong-cach',lo.every(co))
 for(const [id,k,n] of [['nam-cham','trung',5],['lo-tay','nem',5],['sai-nguoi','sai',3],['ghe-nhua','xem',5]])moNeu(id,tong(s,k)>=n)
 const ngay=Object.values(s.ngay).reduce((n,x)=>n+x.toString(2).replaceAll('0','').length,0)
 const count=arr=>arr.filter(co).length, titles=arr=>arr.filter(e=>co(e.id)).length
 const p={thang,nhanVat,ngay,chuoi:so(d.daily?.streak),hoc:+!!d.learned,bai:demHuy(hv,1),cap:hv.cap,tn:+!!hv.tn,vang:demHuy(hv,4),
  wt:+co('wt'),choi:count(nv.map(k=>'choi-'+k)),hn:+co('cipu-open'),chang:titles(chang),vn:titles(chang.slice(0,4)),quocTe:titles(chang.slice(4,6)), // Singapore, Tokyo; Paris đánh mức Pro nên không bắt buộc
  finalPro:+co('finalPro'),doi:tong(s,'doi'),cup:count(bo.cup),san:count(bo.dauSan),khoanhKhac:count(bo.khoanhKhac),
  the:soThe(5),theBac:soThe(15),theVang:soThe(50),
  bo:Object.keys(bo).filter(k=>k!=='gioiOi'&&duBo(k)).length}
 for(const k of muc)p[k]=+(co('don-'+k)||co('doi-'+k))
 const dat=o=>Object.keys(o).every(k=>p[k]>=o[k])
 while(s.bac<7){ // Bậc 7 mở từ PR #300 (Trung chốt 25/12/2026).
  const [,chinh,...phu]=bac[s.bac]
  if(!dat(chinh)||phu.filter(dat).length<3)break
  s.bac++
 }
 const dung=n=>n in khungBo?duBo(khungBo[n]):n<=s.bac
 const kiemMo=[...bo.gioiOi.filter(co),...Object.keys(bo).filter(duBo)]
 // Chưa chọn lần nào thì thẻ tự lấy món mới nhất, mỗi bộ một món, để mở ra đã có thứ khoe.
 const moiNhat=ds=>ds.filter(co).sort((a,b)=>s.mo[b]-s.mo[a])
 const the=s.the?{kiem:kiemMo.includes(s.the.kiem)?s.the.kiem:'',ghim:s.the.ghim.filter(co)}:
  {kiem:moiNhat(bo.gioiOi)[0]||'',ghim:moiNhat([...new Set(Object.keys(bo).map(k=>moiNhat(oCua(s.mo,k))[0]))]).slice(0,3)}
 return {...p,mo:s.mo,tienTrinh,bac:s.bac,daXem:s.daXem||0,khung:s.khung&&dung(s.khung)?s.khung:0,
  khungMo:[...Array(s.bac).keys()].map(i=>i+1).concat(Object.keys(khungBo).map(Number).filter(dung)),kiemMo,tv:the,
  changDaDat:chang.filter(e=>co(e.id)).map(e=>e.id)}
}

// Một phiên giữ số tạm đến over. Đổi chủ hoặc start lần nữa sẽ bỏ trận cũ.
export function tao({doc,ghi,chu,may,cu,gio=()=>new Date()}){
 let r=null
 const bam=new Map()
 function luu(fn){
  try{return capNhat(fn)}catch{return null}
 }
 function capNhat(fn){
  const owner=chu()
  if(!owner)return
  const key='pik_sn_v1:'+owner,old=doc(key)
  if(old?.v>1)return
  const s=gop(old),d=cu(owner),now=gio(),t=now.getTime()
  const truoc=fn&&{...s.mo}
  fn?.(s,now,t)
  const p=tienDo(s,d,t)
  if(truoc)p.moi=Object.keys(s.mo).filter(id=>!truoc[id])
  if((old||Object.keys(s.mo).length||fn)&&JSON.stringify(old)!==JSON.stringify(s))ghi(key,s)
  return p
 }
 function start(a){
  r=null
  if(!chu()||a.nhom||!['match','tour','wt','mp','watch'].includes(a.kind))return
  r={...a,owner:chu(),ok:0,lech:0,run:0,dink:0,nhip:0,em:0,smash:0,volley:0,ace:0,sp:0,
     net:0,bep:0,nay:0,tre:0,lob:0,manh:0,trung:0,nem:0,sai:0,giaoLoi:0}
 }
 function hit(kind,n,g,special){
  if(!r)return
  r.last={kind,n,special}
  if(g){
   if(g==='ok'){r.ok++;r.run++;r.nhip=Math.max(r.nhip,r.run)}
   else{if(g==='early'||g==='late')r.lech++;r.run=0}
  }
  if(kind==='lob')r.lob++
  if(kind==='drive'||kind==='smash')r.manh++
  if(kind==='dink')r.dink++
  else r.dink=0
 }
 // Chỉ xác nhận dink sau khi bóng được đỡ hoặc pha kết thúc hợp lệ.
 function hopLe(){if(r)r.em=Math.max(r.em,r.dink)}
 function point(w,why,[a,b],mine,fault,hits){
  if(!r)return
  if(b===10&&a<10)r.biDan=true
  if(a===10&&b<=5)r.dan=true
  if(!w&&mine&&hits){
   if(r.last?.kind==='smash')r.smash++
   if(['volley','bvolley'].includes(r.last?.n))r.volley++
   if(hits===1)r.ace++
   if(r.last?.special)r.sp++
   if(why==='Trúng người')r.nem++
  }
  if(w&&mine&&r.last?.kind==='dink'&&['Chạm lưới','Giao hỏng','Ra ngoài','Lỗi'].includes(why))r.dink=0
  else hopLe()
  if(!w)return
  if(why==='Bóng nảy 2 lần'&&!r.dbl)r.nay++
  if(why==='Trúng người'&&fault)r.trung++
  if(why==='Đỡ giao sai người'&&fault)r.sai++
  if(why.includes('vùng bếp')&&fault)r.bep++
  if(why==='Chạm lưới'&&mine)r.net++
  if(why==='Quá 10 giây chưa giao'&&fault)r.tre++
  if((mine&&hits===1&&['Giao hỏng','Chạm lưới','Ra ngoài','Lỗi'].includes(why))||(!hits&&fault))r.giaoLoi++
 }
 function over(w,[a,b],{by:[me,mate],winners:[myWins,otherWins]},dai){
  const x=r;r=null
  if(!x||x.owner!==chu()||x.kind==='wt'&&!x.valid)return
  return luu((s,now,t)=>{
   const m=s.may[may]??={},add=(k,n=1)=>{if(n)m[k]=(m[k]||0)+n}
   const yes=(id,v)=>{if(v)mo(s,id,t)}
   if(x.kind==='watch'){add('xem');return}
   const win=w===0,mid=x.diff!=='easy'
   mo(s,'choi-'+x.me,t)
   if(win){
    if(x.kind==='tour'||x.kind==='mp')add('them')
    if(x.kind!=='wt')add(x.me)
    mo(s,'san-'+x.san,t)
    if(x.dbl)add('doi')
    if(x.kind==='tour'&&x.final)mo(s,(x.dbl?'doi-':'don-')+x.lvl,t)
    yes('finalPro',x.kind==='wt'&&x.event==='world-finals'&&x.final&&x.diff==='pro')
   }
   if(x.kind==='mp')return
   const best=s.best??={}
   const diem=[mid?x.nhip:0,x.em,x.smash,x.volley,mid?x.ace:0,x.sp]
   kyLuc.forEach((id,i)=>{if(diem[i])best[id]=Math.max(best[id]||0,diem[i])})
   s.dai=Math.max(s.dai,so(dai))
   add('tran')
   m.thua=win?0:m.ai===x.ai?m.thua+1:1;m.ai=x.ai
   if(win){mo(s,x.style,t);if(x.dbl)add('ban-'+x.mate)}
   for(const k of ['trung','nem','sai'])add(k,x[k])
   yes('duong-dai',dai>=50)
   yes('nhip-vang',mid&&x.nhip>=10)
   yes('tay-em',x.em>=15)
   yes('bua-ta',x.smash>=5)
   yes('tuong-thep',x.volley>=5)
   yes('giao-diem',mid&&x.ace>=3)
   yes('tuyet-ky',x.sp>=3)
   yes('thoat-hiem',win&&x.biDan)
   yes('nghet-tho',win&&x.final&&a-b===2)
   yes('tran-sach',win&&mid&&!x.bep&&!x.giaoLoi)
   yes('tiec-som',!win&&x.dan)
   yes('trung-ngong',!win&&a===0&&b===11)
   yes('oan-gia',m.thua>=5)
   yes('va-luoi',x.net>=20)
   yes('bep-truong',x.bep>=3)
   yes('tuong-dai',x.nay>=8)
   yes('khai-mac',mid&&x.tre>=3)
   yes('moi-co',win&&x.lob*2>me)
   yes('di-nhe',win&&mid&&!x.manh)
   yes('troi-do',win&&mid&&x.lech>x.ok)
   yes('khach-moi',win&&x.dbl&&!myWins&&otherWins>0)
   yes('ganh',win&&x.dbl&&me>0&&me*10>=7*(me+mate))
   yes('duong-sinh',win&&now.getHours()===5)
   yes('tuan-loc',win&&x.vo&&[5,6,7].includes(now.getMonth()))
  })
 }
 return {start,hit,hopLe,point,over,wt:res=>{if(r?.kind==='wt'&&res){r.valid=true;r.event=res.eventId}},
  docLai:()=>luu(),
  daXem:n=>luu(s=>{s.daXem=Math.max(s.daXem||0,Math.min(n,s.bac))}),
  khung:n=>luu((s,_,t)=>{if(n===0||khungCo(n)&&(khungBo[n]?bo[khungBo[n]].every(id=>coO(s.mo,id)):n<=s.bac)){s.khung=n;s.chonLuc=t}}),
  // Thẻ tay vợt: danh hiệu sau chữ “kiêm” và tối đa ba món ghim, chỉ nhận thứ đã mở.
  the:x=>luu((s,_,t)=>{
   const c={...tienDo(gop(s),cu(chu()),t).tv,...x}
   s.the={kiem:kiemCo.has(c.kiem)?c.kiem:'',ghim:[...new Set(c.ghim)].filter(id=>oCo.has(id)&&s.mo[id]).slice(0,3),luc:Math.max(t,so(s.the?.luc)+1)}
  }),
  ngay:k=>luu(s=>{const thang=k.slice(0,7);s.ngay[thang]=(s.ngay[thang]||0)|(1<<(Number(k.slice(8))-1))}),
  toc(){const k=chu();if(!k)return
   bam.set(k,(bam.get(k)||0)+1)
   if(bam.get(k)===50)luu((s,_,t)=>mo(s,'cat-toc',t))
  }}
}
