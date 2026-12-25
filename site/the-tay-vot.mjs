// Thẻ tay vợt: dữ liệu trên thẻ, gói gửi sang máy kia và ảnh để gửi bạn bè. Ảnh vẽ trên máy, không cần máy chủ.
import {bac,bo,khungBo} from './su-nghiep.mjs'
import {danhMuc,oTheoMa} from './bo-suu-tap.mjs'

const tep=['tan-binh','phong-trao','cau-lac-bo','van-dong-vien','tuyen-thu','nha-vo-dich','huyen-thoai']
const tepBo={hoChieu:'bo-ho-chieu',dauSan:'bo-dau-san',gioiOi:'bo-gioi-oi'}
export const anhBac=n=>'su-nghiep/bac/'+n+'-'+tep[n-1]+'.webp'
export const anhKhung=n=>'su-nghiep/khung/'+(khungBo[n]?tepBo[khungBo[n]]:n+'-'+tep[n-1])+'.webp'
export const tenKhung=n=>khungBo[n]?danhMuc[khungBo[n]][0]:bac[n-1][0]
export const tenKiem=id=>Object.hasOwn(danhMuc,id)?danhMuc[id][2]:bo.gioiOi.includes(id)?oTheoMa(id).ten:''
export const oTen=(id,courts)=>oTheoMa(id,courts).ten
export const phuKin=k=>k==='doiHinh'||k==='dauSan'

export function theCua(p,courts,cup=0){
 return {bac:p.bac,ten:bac[p.bac-1][0],kiem:tenKiem(p.tv.kiem),khung:p.khung,
  ghim:p.tv.ghim.map(id=>oTheoMa(id,courts)).filter(Boolean),
  so:[[p.thang,'trận thắng'],[cup,'cúp'],[p.tienTrinh['duong-dai']||0,'chạm, pha dài nhất']]}
}
// Phòng 2 máy: chỉ gửi mã. Bản cũ không có trường này thì bỏ qua.
export const guiThe=p=>({b:p.bac,k:p.tv.kiem,g:p.tv.ghim,f:p.khung})
// Máy nhận tự tra tên và hình theo mã, không dùng chữ hay đường dẫn nhận về.
export function nhanThe(x,courts){
 if(!x||typeof x!=='object'||!Number.isInteger(x.b)||!bac[x.b-1])return null
 const f=x.f,khung=Number.isInteger(f)&&(khungBo[f]||f>0&&f<=x.b)?f:0
 const g=Array.isArray(x.g)?x.g.slice(0,3).filter(id=>typeof id==='string'):[]
 return {ten:bac[x.b-1][0],kiem:typeof x.k==='string'?tenKiem(x.k):'',khung,
  ghim:[...new Set(g)].map(id=>oTheoMa(id,courts)).filter(Boolean)}
}

const DAU='"Exo 2",sans-serif',CHU='"Be Vietnam Pro",sans-serif'
const tai=src=>new Promise(xong=>{const i=new Image();i.onload=()=>xong(i);i.onerror=()=>xong(null);i.src=src})
function hop(c,x,y,w,h,r){c.beginPath();c.roundRect(x,y,w,h,r)}
function phu(c,i,x,y,w,h){
 const t=Math.max(w/i.width,h/i.height),sw=w/t,sh=h/t
 c.drawImage(i,(i.width-sw)/2,(i.height-sh)/2,sw,sh,x,y,w,h)
}
function vua(c,i,x,y,w,h){
 const t=Math.min(w/i.width,h/i.height)
 c.drawImage(i,x+(w-i.width*t)/2,y+(h-i.height*t)/2,i.width*t,i.height*t)
}
function chu(c,s,x,y,rong,co,kieu,mau,vien){
 do c.font=kieu.replace('@',co);while(c.measureText(s).width>rong&&(co-=2)>20)
 c.lineJoin='round'
 if(vien){c.strokeStyle=vien;c.lineWidth=co/6;c.strokeText(s,x,y)}
 c.fillStyle=mau;c.fillText(s,x,y)
}
function haiDong(c,s,x,y,rong,cao){
 const dong=[''];
 for(const t of s.split(' ')){
  const thu=(dong.at(-1)+' '+t).trim()
  if(dong.at(-1)&&c.measureText(thu).width>rong)dong.push(t);else dong[dong.length-1]=thu
 }
 if(dong.length>2){dong.length=2;dong[1]+='…'}
 dong.forEach((t,i)=>c.fillText(t,x,y+i*cao))
}
// Ảnh dọc 1080 × 1350, vừa khung xem của Zalo và Messenger.
export async function veAnh({the,ten,avatar,web}){
 const W=1080,H=1350,cv=document.createElement('canvas');cv.width=W;cv.height=H
 const c=cv.getContext('2d'),het=[ten,the.ten,the.kiem,...the.ghim.map(g=>g.ten),'kiêm trận thắng cúp chạm, pha dài nhất Đấu với mình tại PIK! Bậc 0123456789'].join(' ')
 const [nen,mat,vien,huy,...hinh]=await Promise.all([tai('san/lantern-back-doc.webp'),tai(avatar),the.khung?tai(anhKhung(the.khung)):null,tai(anhBac(the.bac)),
  ...the.ghim.map(g=>tai(g.anh)),
  ...['italic 900 40px '+DAU,'700 30px '+CHU,'800 30px '+CHU].map(f=>document.fonts.load(f,het).catch(()=>null))])
 let g=c.createLinearGradient(0,0,W,H)
 for(const [t,m] of [[0,'#dfe9f6'],[.45,'#ff9a3c'],[.75,'#35527d'],[1,'#dfe9f6']])g.addColorStop(t,m)
 c.fillStyle=g;c.fillRect(0,0,W,H)
 c.save();hop(c,16,16,W-32,H-32,44);c.clip()
 c.fillStyle='#0a1730';c.fillRect(0,0,W,H)
 if(nen)phu(c,nen,0,0,W,820)
 g=c.createLinearGradient(0,0,0,820)
 for(const [t,m] of [[0,'#0c1d3859'],[.55,'#0c1d38cc'],[1,'#0a1730']])g.addColorStop(t,m)
 c.fillStyle=g;c.fillRect(0,0,W,822);c.restore()
 c.textBaseline='alphabetic';c.textAlign='left'
 chu(c,'PIK!',60,122,300,84,'italic 900 @px '+DAU,'#ffb52e','#0e172e')
 c.fillStyle='#0a1a33d9';hop(c,W-262,56,206,78,39);c.fill()
 if(huy)vua(c,huy,W-254,59,72,72)
 chu(c,'Bậc '+the.bac,W-172,107,110,34,'800 @px '+CHU,'#f3f7ff')
 // Ảnh tròn 250, lòng khung rộng 0,6 cạnh hình khung.
 const x=W/2,y=320,r=125
 c.save();c.beginPath();c.arc(x,y,r,0,7);c.fillStyle='#dcecf8';c.fill();c.clip()
 if(mat)phu(c,mat,x-r,y-r,2*r,2*r)
 c.restore()
 if(vien)c.drawImage(vien,x-204,y-204,408,408)
 else{c.beginPath();c.arc(x,y,r,0,7);c.strokeStyle='#f3f7ff';c.lineWidth=8;c.stroke()}
 c.textAlign='center'
 chu(c,ten,x,602,900,76,'italic 900 @px '+DAU,'#ffffff')
 chu(c,the.ten,x,668,900,50,'italic 900 @px '+DAU,'#ffd76b')
 if(the.kiem)chu(c,'kiêm '+the.kiem,x,722,900,40,'700 @px '+CHU,'#f3f7ff')
 the.so.forEach(([n,t],i)=>{
  const a=60+i*326
  c.fillStyle='#0a1a33e6';hop(c,a,766,308,150,26);c.fill();c.strokeStyle='#9cc0e844';c.lineWidth=2;c.stroke()
  chu(c,n.toLocaleString('vi-VN'),a+154,842,280,70,'italic 900 @px '+DAU,'#c5ff3e')
  chu(c,t,a+154,890,286,28,'700 @px '+CHU,'#d6e3f5')
 })
 const n=the.ghim.length
 the.ghim.forEach((o,i)=>{
  const a=x-(n*326-18)/2+i*326
  g=c.createLinearGradient(a,950,a+308,1170);g.addColorStop(0,'#fff1c9');g.addColorStop(1,'#ffc97c')
  c.save();hop(c,a,946,308,226,28);c.fillStyle=g;c.fill();c.clip()
  if(hinh[i])(phuKin(o.k)?phu:vua)(c,hinh[i],...(phuKin(o.k)?[a,946,308,226]:[a+14,956,280,206]))
  c.restore();hop(c,a,946,308,226,28);c.strokeStyle='#ffffffb3';c.lineWidth=3;c.stroke()
  c.font='700 28px '+CHU;c.fillStyle='#f3f7ff';haiDong(c,o.ten,a+154,1210,300,34)
 })
 chu(c,'Đấu với mình tại '+web,x,1306,900,30,'800 @px '+CHU,'#ffd76b')
 return new Promise((xong,loi)=>cv.toBlob(b=>b?xong(b):loi(Error('khong-tao-duoc-anh')),'image/png'))
}
