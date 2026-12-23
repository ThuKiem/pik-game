import {tintPixels} from './outfit.mjs';
import {catalog} from './shop-catalog.mjs';
import {itemName} from './shop-art.mjs';

// Điểm neo trên tám tranh toàn thân gốc, theo lưới 250 × 320.
const anchors={
 moon:[41,200,94,152,222,153,153,77],truu:[41,193,94,158,228,151,165,70],
 lyn:[41,200,100,153,224,154,161,80],su:[47,226,107,173,235,176,164,103],
 ian:[43,202,99,158,225,159,165,76],kens:[40,205,91,166,229,160,167,77],
 minh:[42,199,91,151,227,146,161,68],lan:[42,194,90,147,230,151,163,69]
};
const kits={
 'bo-san-co-co-dien':['#fffceb','#f9f7ef','#177652'],'bo-neon-dem':['#122453','#14234b','#60fcf9'],
 'bo-pho-den-long':['#ee3932','#9e1722','#ffd676'],'bo-cipu':['#135fca','#f6faff','#f9bd36'],
 'bo-retro-80':['#713688','#502561','#ff795f'],'bo-mua-nhiet-doi':['#31b78c','#136953','#acf092'],
 'bo-bo-vang':['#ffe08a','#fcd071','#fffacc'],'bo-ke-ca-ro':['#98d9ec','#81bad4','#ffffff'],
 'bo-xo-thom':['#8eb69c','#4f8467','#fff2ca'],'bo-hoang-hon':['#ff7755','#fd674f','#ffda61'],
 'bo-ao-gio-duong-pho':['#212432','#181e25','#c4fc42'],'bo-nha-vo-dich':['#fffaf1','#f9f5ee','#e7ad29']
};
const shoes={'giay-trang-tinh':'#fffef8','giay-de-neon':'#ff3999','giay-gach-bong':'#cea478','giay-may-trang':'#83c9f6','giay-xo-thom':'#85b59c','giay-hoang-hon':'#ff8567','giay-carbon-den':'#202531','giay-vang-kim':'#ecc04f'};
const memo=new Map(),pending=new WeakMap();
function image(path){
 if(!memo.has(path)){
  const img=new Image();img.src=new URL(path,import.meta.url).href;
  memo.set(path,img.decode().then(()=>img).catch(()=>{memo.delete(path);return null}));
 }
 return memo.get(path);
}
const paddles=['vot-gach-bong','vot-den-long','vot-la-dua','vot-guong-bac','vot-song-dien','vot-dai-ngan-ha','vot-kem-cam','vot-hong-hac','vot-carbon-tho','vot-kevlar-da-lop','vot-kham-xa-cu','vot-rong-vang'];
const effects=['vet-sao-bang','vet-lua','vet-phao-hoa','pock','bong-chanh-neon','bong-keo-hong','bong-cau-vong','bong-dua-hau','bong-da-quang','vet-cau-vong','vet-bang-tuyet','vet-sam-set','vet-hoa-dao','vet-rong-lua'];
const poses=['an-mung-xoay-vot','an-mung-nhay-cang','giao-bong-tung-cao','intro-buoc-ra-san','sticker-bieu-cam-6-nhan-vat','sticker-cau-cua-mieng-san-pickleball','an-mung-cui-chao','an-mung-nhay-sap','sticker-meo-pickle','sticker-tet'];
export async function portrait(canvas,key,items={},base={}){
 if(!Object.hasOwn(anchors,key))key='moon';
 const signature=JSON.stringify([key,items,base]);
 if(pending.get(canvas)===signature)return;
 pending.set(canvas,signature);
 const [art,mask,pad,bag,fx,pose]=await Promise.all([image('full/'+key+'.webp'),image('full/'+key+'-m.png'),
  items.vot&&image('shop/mon-1.webp'),items.tui&&image('shop/mon-3.webp'),
  (items.vet||items.bong||items.cham)&&image('shop/mon-4.webp'),
  (items.mung||items.sticker||items.intro||items.giao)&&image('shop/mon-5.webp')]);
 if(pending.get(canvas)!==signature||!art)return;
 const w=canvas.width=art.naturalWidth,h=canvas.height=art.naturalHeight;
 const c=canvas.getContext('2d',{willReadFrequently:true});
 const kit=kits[items.bo],palette=[kit?.[0]||base.shirt,kit?.[1]||base.bottom,shoes[items.giay]||base.shoes];
 if(mask&&palette.some(Boolean)){
  c.drawImage(mask,0,0,w,h);const m=c.getImageData(0,0,w,h).data;
  c.clearRect(0,0,w,h);c.drawImage(art,0,0);
  const pixels=c.getImageData(0,0,w,h);tintPixels(pixels.data,m,palette);
  if(kit){
   const accent=kit[2].slice(1).match(/../g).map(s=>parseInt(s,16));
   const chest=anchors[key][7];
   for(let i=0;i<m.length;i+=4){
    if(m[i]!==85||!m[i+1])continue;
    const x=(i/4%w)*250/w,y=Math.floor(i/4/w)*320/h-chest;
    let a=Math.abs(y-25+x*.09)<2?.88:0;
    if(items.bo==='bo-ke-ca-ro')a=((x%22<10)+(y%12<5))*.27;
    if(items.bo==='bo-hoang-hon')a=Math.max(0,Math.min(.85,.8-y/55));
    if(items.bo==='bo-mua-nhiet-doi')a=Math.sin(x*.21+Math.abs(y%16-8))>.65?.46:0;
    for(let j=0;j<3;j++)pixels.data[i+j]+=(accent[j]-pixels.data[i+j])*a*m[i+1]/255;
   }
  }
  c.putImageData(pixels,0,0);
 }else c.drawImage(art,0,0);
 c.scale(w/250,h/320);
 const [px,py,lx,ly,rx,ry,cx,cy]=anchors[key];
 function cell(sheet,n,x,y,size){
  if(sheet&&n>=0)c.drawImage(sheet,n%4*256,Math.floor(n/4)*256,256,256,x,y,size*1.65,size);
 }
 function line(x,y,x1,y1,color,width){
  c.beginPath();c.moveTo(x,y);c.lineTo(x1,y1);c.strokeStyle=color;c.lineWidth=width;c.stroke();
 }
 const n=paddles.indexOf(items.vot);
 if(pad&&n>=0){
  c.save();c.translate(px,py);c.scale(1.7,1);c.rotate(.67);
  c.beginPath();c.roundRect(-18,-23,36,46,9);c.clip();
  c.rotate(-.54);c.scale(.345,.345);c.drawImage(pad,-(n%4*256+140),-(Math.floor(n/4)*256+90));c.restore();
 }
 if(items.can){
  const colors=items.can==='quan-can-chanh'?['#d4ff32']:['#ff5460','#ffa738','#ffe533','#4ed875','#46d4ff','#7958fa'];
  for(let i=0;i<6;i++)line(lx-17+i*3,ly+20-i*1.5,lx-23+i*3,ly+16-i*1.5,colors[i%colors.length],2.7);
 }
 if(items.tay){line(lx-8,ly-2,lx+9,ly+2,'#ff7064',9);line(rx-10,ry+1,rx+9,ry-1,'#25c9b4',9)}
 if(items.tui){
  const sling=items.tui==='tui-deo-cheo';
  line(cx+29,cy-6,cx-42,cy+58,sling?'#138d8c':'#263952',5);
  cell(bag,['tui-deo-cheo','balo-vot','tui-giai-dau'].indexOf(items.tui)+10,cx-81,cy+30,49);
 }
 cell(fx,effects.indexOf(items.vet),1,py-85,48);
 cell(fx,effects.indexOf(items.bong),9,py-44,25);
 cell(fx,effects.indexOf(items.cham),3,py+29,39);
 for(const [slot,y] of [['sticker',8],['mung',60],['giao',107],['intro',244]])cell(pose,poses.indexOf(items[slot]),3,y,44);
 canvas.dataset.ready=key;
 canvas.setAttribute('aria-label',[key,...Object.values(items).map(id=>{const i=catalog.find(i=>i.id===id);return i&&itemName(i)})].filter(Boolean).join(' · '));
}
