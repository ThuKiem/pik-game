// Họa tiết áo của 12 bộ trên tranh toàn thân, theo cùng mẫu với áo trong trận (neon-v2.mjs).
// t: 0 ở gấu áo, 1 ở vai. u: 0 ở giữa thân, ±1 ở hai bên sườn. Bóng và nếp vải do tintPixels giữ lại từ tranh.
const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
const C=Object.fromEntries(Object.entries({
 navy:'#122453',blue:'#1c3a73',cyan:'#60fcf9',ice:'#e4fbff',ivory:'#fffaf0',pine:'#177652',red:'#ee3932',wine:'#c0202a',gold:'#ffd676',
 cobalt:'#135fca',coral:'#ff5a3c',plum:'#5a2c86',sunset:'#ff795f',amber:'#ffb43d',rose:'#e8457f',mint:'#8fe6a6',jade:'#2fae80',
 butter:'#ffe08a',sky:'#8fd3ec',sage:'#8eb69c',dusk:'#ff7755',sun:'#ffda61',black:'#212432',lime:'#c4fc42',medal:'#e7ad29'
}).map(([k,v])=>[k,rgb(v)]));
const mix=(a,b,k)=>k<=0?a:k>=1?b:[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k];
const step=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};

const cloth={
 'bo-neon-dem'(t,u,band){
  const seam=t+.16*u+.012*Math.sin(3.2*u);
  let k=mix(C.navy,C.blue,band(seam-.424,.115));
  k=mix(k,C.cyan,band(seam-.425,.034));k=mix(k,C.ice,band(seam-.511,.008));
  return mix(k,C.cyan,band(seam-.338,.007));
 },
 'bo-san-co-co-dien'(t,u,band){const v=t-.6-.5*Math.abs(u);return mix(mix(C.ivory,C.pine,band(v,.03)),C.pine,band(v+.075,.01))},
 'bo-pho-den-long'(t,u,band){
  const fold=x=>x-Math.floor(x)-.5,arc=t-.21-.1*u*u;
  const k=mix(mix(C.wine,C.red,step(.05,.6,t)),C.gold,.13*Math.max(band(fold((t+.42*u)*5),.05),band(fold((t-.42*u)*5),.05)));
  return mix(k,C.gold,Math.max(band(arc,.016),band(arc-.057,.007)));
 },
 'bo-cipu'(t,u,band,aa){
  const side=Math.abs(u)+.48*t-1.02;
  return mix(mix(mix(C.ivory,C.cobalt,band(t-.19,.02)),C.cobalt,step(-aa,aa,side/2)),C.coral,band((side+.05)/2,.014));
 },
 'bo-retro-80'(t,u,band,aa){
  const wave=t-.395+.18*Math.max(-1,Math.min(1,u));
  let k=mix(C.sunset,C.plum,step(-aa,aa,wave-.113));k=mix(k,C.amber,band(wave,.08));
  return mix(mix(k,C.ivory,band(wave-.105,.02)),C.rose,band(wave+.135,.04));
 },
 'bo-mua-nhiet-doi'(t,u,band){
  const s=Math.abs(u),leaf=(t+.32*s)*6,rib=band((leaf-Math.floor(leaf)-.5)/6,.036)*step(.11,.6,s);
  return mix(mix(C.jade,C.mint,step(.02,.83,t)),C.pine,rib*.72);
 },
 'bo-bo-vang':()=>C.butter,
 'bo-ke-ca-ro'(t,u,band){
  const stripe=x=>band((x-Math.floor(x)-.5)/9,.028);
  return mix(C.ivory,C.sky,.5*stripe(t*9)+.5*stripe(u*4.5));
 },
 'bo-xo-thom':()=>C.sage,
 'bo-hoang-hon':t=>mix(C.dusk,C.sun,step(0,.95,t)),
 'bo-ao-gio-duong-pho':(t,u,band)=>mix(C.black,C.lime,Math.max(band(t-.54+.2*Math.abs(u),.05),band(u*.3,.004))),
 'bo-nha-vo-dich':(t,u,band)=>mix(C.ivory,C.medal,band(t-.35-.28*Math.abs(u),.02))
};
const hem={'bo-san-co-co-dien':C.pine,'bo-pho-den-long':C.gold,'bo-cipu':C.coral,'bo-retro-80':C.ivory,'bo-mua-nhiet-doi':C.ivory,'bo-bo-vang':C.ivory,
 'bo-ke-ca-ro':C.ivory,'bo-xo-thom':C.ivory,'bo-hoang-hon':C.sun,'bo-ao-gio-duong-pho':C.lime,'bo-nha-vo-dich':C.medal};

// Đo thân áo từ mặt nạ: vùng 1 (kênh đỏ 85). Eo nằm dưới tay áo nên cho đúng tâm và bề rộng thân.
function measure(mask,w,h){
 const rows=[];
 for(let y=0;y<h;y++){
  let a=-1,b=0,n=0;for(let x=0;x<w;x++){const i=(y*w+x)*4;if(mask[i]===85&&mask[i+1]>127){if(a<0)a=x;b=x;n++}}
  if(n>w*.05)rows.push([y,a,b]);
 }
 const top=rows[0][0],bottom=rows.at(-1)[0],size=bottom-top;
 const waist=rows.filter(([y])=>y>bottom-size*.3&&y<bottom-size*.08),mid=list=>list.sort((a,b)=>a-b)[list.length>>1];
 const left=mid(waist.map(r=>r[1])),right=mid(waist.map(r=>r[2]));
 return {bottom,size,center:(left+right)/2,half:(right-left)/2*1.04};
}

// Mặt nạ đánh dấu 20 ở vải khác màu trong tranh gốc (tay áo Lyn, mảng trắng áo Minh): mặc bộ thì cũng là vải của bộ.
// Mép 42 giáp mảng trắng đó lấy bóng trung bình của vải quanh nó, để không còn vệt nối. Sọc 42 trên áo khác thì giữ trắng.
// 60 là vành lẫn màu quanh viền: đổi màu áo thì phủ theo độ phủ, mặc bộ thì phủ kín.
export function wholeShirt(mask,w,seams){
 if(seams){const src=mask.slice(),h=mask.length/4/w;
  for(let i=0;i<src.length;i+=4){if(src[i]!==42)continue;const x=(i>>2)%w,y=(i>>2)/w|0;let sum=0,n=0;
   for(let b=Math.max(0,y-4);b<=Math.min(h-1,y+4);b++)for(let a=Math.max(0,x-4);a<=Math.min(w-1,x+4);a++){const j=(b*w+a)*4;if(src[j]===20||src[j]===85&&src[j+1]){sum+=src[j+2];n++}}
   mask[i]=85;mask[i+1]=255;mask[i+2]=n?sum/n:128}}
 for(let i=0;i<mask.length;i+=4){if(mask[i]===20)mask[i]=85;else if(mask[i]===60){mask[i]=85;mask[i+1]=255}}}

export function kitFabric(id,mask,w,h){
 const draw=cloth[id],{bottom,size,center,half}=measure(mask,w,h),aa=1.1/size;
 const band=(x,width)=>{const d=Math.abs(x)-width;return d<=-aa?1:d>=aa?0:.5-d/aa/2};
 return i=>{
  const u=(i%w-center)/half,t=(bottom-Math.floor(i/w))/size,k=draw(t,u,band,aa);
  return hem[id]&&Math.abs(u)<1.15?mix(k,hem[id],band(t-.085,.016)):k;
 };
}
