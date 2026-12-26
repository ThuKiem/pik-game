import {tintPixels} from './outfit.mjs';
import {wholeShirt,kitFabric} from './portrait-kit.mjs';
import {paintPaddle,gearPaddles,matVe} from './portrait-paddle.mjs';
import {paintShoe,mauGiay} from './portrait-shoe.mjs';
import {deo} from './portrait-deo.mjs';
import {coMu,maMu,anhMu,thuMuc,veMu,veKinhMu} from './portrait-mu.mjs';
import {coVe,anhVe,dungVe} from './portrait-ve.mjs';
import {boGoc} from './bo-goc.mjs';
import {catalog} from './shop-catalog.mjs';
import {seasonCatalog,seasonGifts} from './do-mua.mjs';
import {tourWear} from './do-tour.mjs';
import {itemName} from './shop-art.mjs';

// Điểm neo trên các tranh toàn thân gốc, theo lưới 250 × 320. Camille và bốn người ẩn (Serene, Ren, Marcus, Luiza: docs/nhan-vat-an.md) có tranh cao 1800; Camille đứng chéo chân, tay găng chống hông (26/12/2026).
const anchors={
 moon:[41,200,94,152,222,153,153,77],truu:[41,193,94,158,228,151,165,70],
 lyn:[41,200,100,153,224,154,161,80],su:[47,226,107,173,235,176,164,103],
 ian:[42,195,81,152,231,156,157,76],kens:[40,205,91,166,229,160,167,77],
 minh:[42,199,91,151,227,146,161,68],lan:[42,194,90,147,230,151,163,69],
 mrpick:[36,204,60,146,219,105,139,68],camille:[35.9,181,72.9,138.3,209.3,124.8,156.5,64.7],
 serene:[41.4,197.9,87.9,145.9,230,153,159.8,76],ren:[40,201.9,80,154,223,157,156,80],marcus:[37.6,203,70.5,157,229.8,149.9,152.7,82.7],luiza:[42.3,201.9,79.3,156,230.3,153.3,159.6,90.7]
};
// Trục thân (trung bình đầu, eo, hai chân) theo bề ngang tranh. Vợt chìa sang trái nên thân lệch phải;
// khung vẽ được nới bên phải để trục này nằm đúng giữa khung ở Tủ đồ và Cửa hàng.
const truc={moon:.671,truu:.656,lyn:.66,su:.681,ian:.636,kens:.645,minh:.611,lan:.654,mrpick:.535,camille:.589,serene:.66,ren:.636,marcus:.623,luiza:.66};
// Mr.Pick gập tay cầm bóng và cầm vợt chếch, nên băng tay và quấn cán đặt riêng: hai băng (x, y → x, y), rồi sáu vòng quấn (gốc, bước, chiều dài, bề dày).
const rieng={mrpick:{tay:[[49.5,143.8,70.6,147],[211,102.6,219.6,112.6]],can:[48.6,176.8,1.63,-1.78,10.3,3.6,2.1]},
 camille:{tay:[[66.4,136.5,79.2,139.8],[202.5,119.2,210.3,126.7]],can:[61.3,156.6,1.42,-1.07,8.7,4.3,1.6]},
 serene:{can:[67,174.8,1.41,-.8,7.05,4,1.7]},ren:{can:[63.4,177.1,1.35,-.89,6.7,3.1,1.7]},marcus:{can:[60.8,178.4,1.18,-.81,6.9,3.2,1.6]},luiza:{can:[67.9,177,1.47,-.89,6.7,3.4,1.7]}};
const kits={
 'bo-san-co-co-dien':['#fffceb','#f9f7ef','#177652'],'bo-neon-dem':['#122453','#14234b','#60fcf9'],
 'bo-pho-den-long':['#ee3932','#9e1722','#ffd676'],'bo-cipu':['#135fca','#f6faff','#f9bd36'],
 'bo-retro-80':['#713688','#502561','#ff795f'],'bo-mua-nhiet-doi':['#31b78c','#136953','#acf092'],
 'bo-bo-vang':['#ffe08a','#fcd071','#fffacc'],'bo-ke-ca-ro':['#98d9ec','#81bad4','#ffffff'],
 'bo-xo-thom':['#8eb69c','#4f8467','#fff2ca'],'bo-hoang-hon':['#ff7755','#fd674f','#ffda61'],
 'bo-ao-gio-duong-pho':['#212432','#181e25','#c4fc42'],'bo-nha-vo-dich':['#fffaf1','#f9f5ee','#e7ad29']
};
// Sáu bộ của Cửa hàng và các bộ theo mùa có tranh mặc sẵn cho từng người, đúng họa tiết hình món (scripts/tu-do/dung-bo-do.py). Bộ khác tô bằng portrait-kit.mjs.
const boVe=['bo-san-co-co-dien','bo-neon-dem','bo-pho-den-long','bo-cipu','bo-retro-80','bo-mua-nhiet-doi','bo-giang-sinh','bo-nam-moi','bo-mua-dong','bo-tet','bo-mua-xuan','bo-mua-he','bo-trung-thu','bo-halloween',...tourWear.map(i=>i.id)];
const monTen=[...catalog,...seasonCatalog,...seasonGifts,...tourWear];
const memo=new Map(),pending=new WeakMap();
function image(path){
 if(!memo.has(path)){
  const img=new Image();img.src=new URL(path,import.meta.url).href;
  memo.set(path,img.decode().then(()=>img).catch(()=>{memo.delete(path);return null}));
 }
 return memo.get(path);
}
const paddles=['vot-gach-bong','vot-den-long','vot-la-dua','vot-guong-bac','vot-song-dien','vot-dai-ngan-ha','vot-kem-cam','vot-hong-hac','vot-carbon-tho','vot-kevlar-da-lop','vot-kham-xa-cu','vot-rong-vang'];
// Bóng có tranh nền trong riêng: tâm và bán kính quả bóng trong tranh. Mr.Pick cầm sẵn bóng nên thay quả trong tay, người khác thì bóng nảy phía trên vợt.
const bongRieng={'bong-dua-hau':[127.5,127,127.5],'bong-vo-dich':[129.5,130,129],'bong-muc':[130,129.5,129],'bong-sang':[113,121,67.9],'vet-sao-bang':[79.5,190.5,63],'vet-lua':[83.6,186.3,64.8],'vet-phao-hoa':[63.2,196.6,61.9],'vet-hoa-giay':[42.3,226.4,47.8],'vet-bang-tuyet':[62.7,206.4,63.5],'vet-hoa-dao':[62.8,206.4,63.5]};
// Chỗ bóng nằm trên mặt đất (Trung 25/12): thẳng dưới mặt vợt, đáy bóng ngang đế giày bên đó. Số là chiều cao đế giày / chiều cao tranh. Mr.Pick cầm bóng trên tay nên không có ở đây.
const datBong={moon:.972,truu:.967,lyn:.971,su:.968,ian:.97,kens:.972,minh:.963,lan:.973,camille:.957,serene:.977,ren:.976,marcus:.98,luiza:.978};
const effects=['vet-sao-bang','vet-lua','vet-phao-hoa','pock','bong-chanh-neon','bong-keo-hong','bong-cau-vong','bong-dua-hau','bong-da-quang','vet-cau-vong','vet-bang-tuyet','vet-sam-set','vet-hoa-dao','vet-rong-lua'];
const poses=['an-mung-xoay-vot','an-mung-nhay-cang','giao-bong-tung-cao','intro-buoc-ra-san','sticker-bieu-cam-6-nhan-vat','sticker-cau-cua-mieng-san-pickleball','an-mung-cui-chao','an-mung-nhay-sap','sticker-meo-pickle','sticker-tet'];
// Nhãn dán: một hình trong bong bóng lời cạnh đầu nhân vật, như lúc bấm trong trận.
// Ô cắt trong mon-5.webp: x, y, cạnh.
const stickers={'sticker-bieu-cam-6-nhan-vat':[39,336,54],'sticker-meo-pickle':[16,524,228],'sticker-tet':[270,522,228]};
function sticker(c,w,h,sheet,id){
 c.save();c.setTransform(1,0,0,1,0,0);
 const r=w*.115,x=w*.17,y=h*.085,say=id==='sticker-cau-cua-mieng-san-pickleball';
 c.beginPath();
 if(say)c.roundRect(x-r*1.35,y-r*.62,r*2.7,r*1.24,r*.5);else c.arc(x,y,r,0,7);
 const k=say?1.2:.86;c.moveTo(x+r*k*.75,y+r*.05);c.lineTo(x+r*(say?1.75:1.5),y+r*.62);c.lineTo(x+r*k*.4,y+r*.5);c.closePath();
 c.shadowColor='#0a2a1c66';c.shadowBlur=w*.016;c.shadowOffsetY=w*.006;c.fillStyle=say?'#2f9be0':'#fff';c.fill();c.shadowColor='transparent';
 if(say){c.fillStyle='#fff';c.font=`800 ${r*.62}px "Be Vietnam Pro",sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText('Của tôi!',x,y+r*.04)}
 else{
  const [sx,sy,size]=stickers[id],d=r*1.66;
  c.beginPath();c.arc(x,y,r*.9,0,7);c.clip();c.drawImage(sheet,sx,sy,size,size,x-d/2,y-d/2,d,d);
 }
 c.restore();
}
export async function portrait(canvas,key,items={},base={}){
 if(!Object.hasOwn(anchors,key))key='moon';
 items=boGoc(items,key); // món Basic trong tranh: giữ nguyên tranh
 const signature=JSON.stringify([key,items,base]);
 if(pending.get(canvas)===signature)return;
 pending.set(canvas,signature);
 const giay=Object.hasOwn(mauGiay,items.giay||'')&&items.giay;
 const noi=thuMuc(key),mang=deo[key],co=id=>Object.hasOwn(mang,id||''),qua=items.vet||items.bong,coTranh=Object.hasOwn(bongRieng,qua||'');
 const maMuNay=maMu(items.mu,key),mu=coMu(maMuNay)&&maMuNay,ve=id=>coVe(id,key),anhMuCho=mu&&!ve(mu)?anhMu(mu,key).map(image):[];
 const [art,mask,phanGiay,pad,bag,fx,pose,doDeo,anhBong,anhBo,toVe,muGoc,muMat,muHinh]=await Promise.all([image(noi+key+'.webp'),image(noi+key+'-m.png'),giay&&image(noi+key+'-g.png'),
  items.vot&&image(Object.hasOwn(gearPaddles,items.vot)?'items/'+(matVe.has(items.vot)?'mat/':'')+items.vot+'.webp':'shop/mon-1.webp'),items.tui&&image('shop/mon-3.webp'),
  (qua&&!coTranh||items.cham)&&image('shop/mon-4.webp'),
  (items.mung||items.sticker||items.intro||items.giao)&&image('shop/mon-5.webp'),
  [items.tay,items.vo,items.kinh,qua].some(co)&&image(noi+'deo/'+key+'.webp'),coTranh&&!co(qua)&&image('items/o/'+qua+'.webp'),boVe.includes(items.bo)&&!ve(items.bo)&&image(noi+'bo/'+key+'-'+items.bo+'.webp'),[items.bo,items.giay,items.vo,items.tay,items.kinh,mu].some(ve)&&image(noi+anhVe(key)),...anhMuCho]);
 if(pending.get(canvas)!==signature||!art)return;
 const w=art.naturalWidth,h=canvas.height=art.naturalHeight;canvas.width=Math.round(w*2*truc[key]);
 const c=canvas.getContext('2d',{willReadFrequently:true});
 const kit=!anhBo&&kits[items.bo],palette=[!anhBo&&(kit?.[0]||base.shirt),!anhBo&&(kit?.[1]||base.bottom),giay?!phanGiay&&mauGiay[giay]:base.shoes];
 if(mask&&palette.some(Boolean)){
  c.drawImage(mask,0,0,w,h);const m=c.getImageData(0,0,w,h).data;
  c.clearRect(0,0,w,h);c.drawImage(art,0,0);
  const pixels=c.getImageData(0,0,w,h);
  if(kit){wholeShirt(m,w,key==='minh'||key==='mrpick');palette[0]=kitFabric(items.bo,m,w,h)}
  tintPixels(pixels.data,m,palette);
  c.putImageData(pixels,0,0);
 }else c.drawImage(art,0,0);
 // Món có tranh vẽ riêng cho từng người: thế thẳng vào đúng chỗ (portrait-ve.mjs). Vớ trước, giày sau.
 dungVe(c,key,items.bo,toVe);
 if(anhBo){c.globalCompositeOperation='source-atop';c.drawImage(anhBo,0,0);c.globalCompositeOperation='source-over'}
 if(phanGiay){
  const o=document.createElement('canvas');o.width=phanGiay.naturalWidth;o.height=phanGiay.naturalHeight;
  const g=o.getContext('2d',{willReadFrequently:true});g.drawImage(phanGiay,0,0);
  const pixels=c.getImageData(0,0,w,h);paintShoe(pixels.data,w,g.getImageData(0,0,o.width,o.height),key,giay);c.putImageData(pixels,0,0);
 }
 dungVe(c,key,items.vo,toVe);dungVe(c,key,items.giay,toVe);
 if(mu)dungVe(c,key,mu,toVe,items.bo);
 const vaiMu=muGoc&&muMat&&veMu(c,key,mu,muGoc,muMat,muHinh);
 const n=Object.hasOwn(gearPaddles,items.vot||'')?items.vot:paddles.indexOf(items.vot);
 if(pad&&n!==-1)paintPaddle(c,key,pad,n,w);
 // Băng tay, vớ, kính: mảnh dựng sẵn cho đúng dáng từng người (scripts/tu-do/dung-do-deo.py).
 const dan=id=>{if(doDeo)for(const [x,y,mw,mh,dx,dy] of mang[id]||[])c.drawImage(doDeo,x,y,mw,mh,dx,dy,mw,mh)};
 // Lan gài kính trên mũ: mảnh kính của Lan thay cặp có sẵn trên mũ, mắt để trống.
 const muVe=mu&&ve(mu); // mũ vẽ riêng của Lan đã kín chỗ kính cũ: chỉ đặt thêm cặp kính (rieng-)
 for(const id of [items.vo,items.kinh])if(co('xoa-'+id)&&!(id===items.kinh&&muVe)){c.globalCompositeOperation='destination-out';dan('xoa-'+id);c.globalCompositeOperation='source-over'}
 for(const id of [items.vo,items.tay,items.kinh,qua])if(co(id)){if(vaiMu&&doDeo&&id===items.kinh&&co('vai-'+id))veKinhMu(c,key,mu,[doDeo,...mang[id][0]],[doDeo,...mang['vai-'+id][0]],muHinh,vaiMu);else if(!ve(id)||key==='lan'&&!ve(mu))dan(key==='lan'&&mu&&ve(mu)&&co('rieng-'+id)?'rieng-'+id:id)}
 for(const id of [items.tay,items.kinh])if(key!=='lan'||id!==items.kinh||mu&&ve(mu))dungVe(c,key,id,toVe);
 if(anhBong){
  const [bx,by,r]=bongRieng[qua],R=w*.056,k=R/r,x=anchors[key][0]*w/250,y=(datBong[key]||.985)*h-R;
  c.globalCompositeOperation='destination-over';c.drawImage(anhBong,x-bx*k,y-by*k,anhBong.naturalWidth*k,anhBong.naturalHeight*k);
  // bóng đổ mỏng để quả bóng nằm hẳn xuống mặt sân
  c.save();c.translate(x+R*.12,y+R*.95);c.scale(1,.24);const g=c.createRadialGradient(0,0,R*.25,0,0,R*1.15);g.addColorStop(0,'rgba(8,32,20,.5)');g.addColorStop(1,'rgba(8,32,20,0)');c.fillStyle=g;c.beginPath();c.arc(0,0,R*1.15,0,7);c.fill();c.restore();
  c.globalCompositeOperation='source-over';
 }
 c.scale(w/250,h/320);
 const [px,py,lx,ly,rx,ry,cx,cy]=anchors[key];
 const ti=h>1500?h*250/320/w:1.65; // tranh cao và hẹp hơn: giữ đúng dáng hình món
 function cell(sheet,n,x,y,size){
  if(sheet&&n>=0)c.drawImage(sheet,n%4*256,Math.floor(n/4)*256,256,256,x,y,size*ti,size);
 }
 function line(x,y,x1,y1,color,width){
  c.beginPath();c.moveTo(x,y);c.lineTo(x1,y1);c.strokeStyle=color;c.lineWidth=width;c.stroke();
 }
 if(items.can){
  const colors=items.can==='quan-can-chanh'?['#d4ff32']:['#ff5460','#ffa738','#ffe533','#4ed875','#46d4ff','#7958fa'];
  const q=rieng[key]?.can;
  for(let i=0;i<6;i++)if(q)line(q[0]+i*q[2],q[1]+i*q[3],q[0]+i*q[2]+q[4],q[1]+i*q[3]+q[5],colors[i%colors.length],q[6]);
  else line(lx-17+i*3,ly+20-i*1.5,lx-23+i*3,ly+16-i*1.5,colors[i%colors.length],2.7);
 }
 if(co(items.tay)||ve(items.tay));
 else if(items.tay&&rieng[key]?.tay){const [a,b]=rieng[key].tay;line(...a,'#ff7064',11);line(...b,'#25c9b4',9)}
 else if(items.tay){line(lx-8,ly-2,lx+9,ly+2,'#ff7064',9);line(rx-10,ry+1,rx+9,ry-1,'#25c9b4',9)}
 if(items.tui){
  const sling=items.tui==='tui-deo-cheo';
  line(cx+29,cy-6,cx-42,cy+58,sling?'#138d8c':'#263952',5);
  cell(bag,['tui-deo-cheo','balo-vot','tui-giai-dau'].indexOf(items.tui)+10,cx-81,cy+30,49);
 }
 cell(fx,effects.indexOf(items.vet),1,py-85,48);
 if(!items.vet)cell(fx,effects.indexOf(items.bong),9,py-44,25);
 cell(fx,effects.indexOf(items.cham),3,py+29,39);
 for(const [slot,y] of [['mung',60],['giao',107],['intro',244]])cell(pose,poses.indexOf(items[slot]),3,y,44);
 if(pose&&items.sticker)sticker(c,w,h,pose,items.sticker);
 canvas.dataset.ready=key;
 if(canvas.isConnected)canvas.dispatchEvent(new CustomEvent('pik:ve',{detail:{key,bo:items.bo}})); // Tủ đồ: đặt lớp sáng đúng tranh vừa vẽ (ao-sang.mjs)
 canvas.setAttribute('aria-label',[key,...Object.values(items).map(id=>{const i=monTen.find(i=>i.id===id);return i&&itemName(i)})].filter(Boolean).join(' · '));
}
