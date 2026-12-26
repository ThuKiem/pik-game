// Giày trên tranh toàn thân, tô từng phần theo ảnh món. Bản đồ phần giày: full/<key>-g.png (scripts/tach-phan-giay.py):
// đỏ / 25 = phần (thứ tự như PHAN), lục / 200 = độ sáng của tranh gốc, lam = chân nào.
const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
const PHAN=['','than','co','luoi','day','giua','ngoai','got','vom'];
// Góc bản đồ trong tranh, rồi hai phép đổi điểm ảnh sang (u, v) của giày nhìn ngang và giày nhìn thẳng:
// u từ mũi (hoặc mép trái) tới gót (mép phải), v từ đỉnh lưỡi gà tới đáy đế. Script in ra bảng này.
const O={
 truu:[172,1041,[[0.00625,-0.0,-1.13125],[-0.0,0.008772,-9.210526]],[[0.011765,-0.0,-5.364706],[-0.0,0.00813,-8.674797]]],
 moon:[203,1045,[[0.006596,-0.00031,-1.048239],[5.3e-05,0.008691,-9.174625]],[[0.011687,0.000128,-5.741865],[0.000137,0.008427,-9.083369]]],
 lyn:[218,1040,[[0.006371,-0.000234,-1.180451],[0.000278,0.008504,-9.003648]],[[0.011889,-0.000191,-5.703137],[1.5e-05,0.007908,-8.398794]]],
 su:[196,1024,[[0.005696,-0.000348,-0.770913],[-8.5e-05,0.007596,-7.818162]],[[0.009775,0.000153,-4.796379],[3.2e-05,0.007491,-7.877567]]],
 ian:[155,1053,[[0.007038,-0.000473,-0.603968],[0.00043,0.0097,-10.403991]],[[0.012771,0.00125,-6.74151],[-8.1e-05,0.009291,-9.985083]]],
 kens:[162,1048,[[0.00627,-0.000327,-0.699758],[0.000191,0.008945,-9.506489]],[[0.011883,1.7e-05,-5.187711],[-1.8e-05,0.008618,-9.239172]]],
 minh:[132,1101,[[0.005495,0.0,-0.763736],[-0.0,0.008264,-9.214876]],[[0.010753,-0.0,-4.591398],[0.0,0.007634,-8.633588]]],
 lan:[183,1111,[[0.005772,-0.000147,-0.938482],[-0.000193,0.00791,-8.839699]],[[0.011306,-7e-05,-5.199843],[-9e-06,0.007531,-8.562257]]],
 camille:[343,1595,[[0.005376,0,-1.828],[0.00279,0.0093,-16.098]],[[0.010526,0,-4.4],[0,0.006289,-10.2327]]],
 mrpick:[90,1035,[[-0.006208,-0.000216,3.173584],[0.000178,0.007629,-8.033983]],[[0.010119,0.001999,-3.389444],[-0.000479,0.006725,-6.999306]]],
 serene:[292,1598,[[0.004444,-0.0,-1.266667],[-0.0,0.006173,-9.87037]],[[0.007576,0.0,-4.977273],[0.0,0.00565,-9.118644]]],
 ren:[221,1594,[[0.00408,1e-06,-0.864572],[-0.000174,0.005749,-9.088848]],[[0.007402,-8.3e-05,-4.394388],[2.1e-05,0.005369,-8.64326]]],
 marcus:[206,1591,[[0.003972,-0.000104,-0.592446],[-0.000338,0.005378,-8.439857]],[[0.006842,-0.000257,-3.81042],[-0.000125,0.005404,-8.59781]]],
 luiza:[286,1604,[[0.004545,0.000122,-1.463641],[0.000171,0.006308,-10.193766]],[[0.007711,-0.000225,-4.570873],[-0.000508,0.005571,-8.650905]]]
};
const mix=(a,b,k)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k];
// khoảng cách từ điểm tới đường gấp khúc
const xa=(u,v,d)=>{let m=9;for(let i=1;i<d.length;i++){const [a,b]=d[i-1],[c,e]=d[i],x=c-a,y=e-b,t=Math.max(0,Math.min(1,((u-a)*x+(v-b)*y)/(x*x+y*y)));m=Math.min(m,Math.hypot(u-a-t*x,(v-b-t*y)*.72))}return m};
const vien=(u,v,d,rong)=>Math.max(0,Math.min(1,1.5-xa(u,v,d)/rong));
const DO=rgb('#d8433c'),HONG=rgb('#f2468f'),CHANH=rgb('#c3ee3e');
// ô gạch bông: khung xanh nhạt, hoa xanh đậm, nhụy cam
const gach=(u,v,nen)=>{const a=u*5.6,b=v*4,x=a-Math.floor(a)-.5,y=b-Math.floor(b)-.5,r=Math.hypot(x,y),c=Math.abs(Math.sin(2*Math.atan2(y,x)));
 if(Math.max(Math.abs(x),Math.abs(y))>.465)return rgb('#8fb4cd');return r<.1?rgb('#c9774c'):r<.13+.27*c?rgb('#3f6da6'):Math.abs(x)+Math.abs(y)>.78?rgb('#7fa9c8'):nen};
const may=[[.1,.8,.06],[.25,.68,.055],[.4,.86,.05],[.53,.62,.06],[.66,.8,.055],[.72,.46,.065],[.86,.62,.05],[.93,.36,.045],[.34,.52,.045]];
const bong=(u,v)=>may.some(([a,b,r])=>[[0,0,1],[-.9,.25,.7],[.95,.2,.72]].some(([x,y,k])=>Math.hypot(u-a-x*r,(v-b-y*r)*.72)<r*k*.82));
// Bộ vô địch World Tour: sóng và núi Phú Sĩ ở má giày.
const phuSi=(p,u,v,ngang,nen,dam,nhat)=>{
 if(p!=='than'||!ngang)return nen;
 const song=.72+.035*Math.sin(u*30)+.015*Math.sin(u*67),nui=.42+Math.abs(u-.64)*1.1;
 if(u<.36||u>.86)return nen;
 if(v>song)return v<song+.035?[250,250,250]:rgb(dam);
 return v>nui?v<nui+.085?[252,252,252]:rgb(nhat):nen;
};
// Sương Núi: ốp mũi xanh đậm hơn thân, má giày có hai lớp núi, sống núi đậm rồi tan thành sương ở chân.
const nuiSuong=(p,u,v,ngang,nen)=>{
 if(p!=='than')return nen;
 if(!ngang)return v>.62+.12*(2*u-1)**2?rgb('#7490aa'):nen;
 const gon=.022*Math.sin(u*41)+.012*Math.sin(u*97+1),lop=(cx,dinh,doc,dam)=>{const t=v-(dinh+Math.abs(u-cx)*(u<cx?doc:doc*1.25)+gon);return t<0?0:dam*Math.max(0,1-t/.34)**.8};
 if(v>.66+.36*Math.max(0,u-.04)&&u<.5)return rgb('#7490aa');
 if(u<.34||u>.9)return nen;
 return mix(mix(nen,rgb('#6d8aa5'),lop(.76,.40,1.5,.8)),rgb('#36506b'),lop(.60,.46,1.35,1));
};
const MAU={
 'giay-canh-mai':{than:'#f5e7c7',co:'#c4623f',got:'#c4623f',luoi:'#f3e0bb',day:'#f5e7c7',giua:'#f3e0bb',ngoai:'#c4623f',vom:'#c4623f'},
 'giay-suong-nui':{than:'#a9bccb',co:'#3a5169',got:'#4a647f',luoi:'#8fa6ba',day:'#efeadb',giua:'#ece8da',ngoai:'#3a5169',vom:'#5d7a95',ve:nuiSuong},
 'giay-basic':{than:'#f4f6fb',co:'#273953',got:'#21314b',day:'#ffffff',giua:'#ffffff',ngoai:'#afb9c9'},
 'giay-bam':{than:'#f6f6f8',co:'#d8433c',got:'#d8433c',luoi:'#fbfbfc',day:'#ffffff',giua:'#fbfbfc',ngoai:'#cf3a36',vom:'#cf3a36',
  ve(p,u,v,ngang,nen){
   if(p!=='than')return nen;
   // viền đỏ ôm mũi giày, thấp dần về giữa thân
   return (ngang?v>.6+.42*Math.max(0,u-.06)&&u<.62:v>.66+.13*(2*u-1)**2)?DO:nen;
  }},
 'giay-vo-dich':{than:'#f3eee3',co:'#2f3d58',got:'#2f3d58',luoi:'#f7f3ea',day:'#fbf8f1',giua:'#f8f4ea',ngoai:'#2b3850',vom:'#ece5d7',ve:(p,u,v,ngang,nen)=>phuSi(p,u,v,ngang,nen,'#2f3d58','#8296b8')},
 'giay-muc':{than:'#f7f4ec',co:'#39393b',got:'#39393b',luoi:'#faf8f2',day:'#ffffff',giua:'#fbf9f3',ngoai:'#2c2c2e',vom:'#efebe0',ve:(p,u,v,ngang,nen)=>phuSi(p,u,v,ngang,nen,'#39393b','#9d9b97')},
 'giay-trang-tinh':{than:'#fdfdfc',giua:'#f7f8fa',ngoai:'#eceff3'},
 'giay-de-neon':{than:'#2b3157',co:'#c3ee3e',day:'#c3ee3e',giua:'#bdea38',ngoai:'#f2468f',vom:'#2f8a93',
  ve(p,u,v,ngang,nen){
   if(!ngang)return p==='luoi'&&v<.075?HONG:nen;
   if(p==='luoi'&&v<.055)return HONG;
   if(p==='got'&&v<.36||p==='co'&&u>.9&&v<.2)return HONG;
   if(p!=='than')return nen;
   const k=vien(u,v,[[.63,.53],[.765,.39],[.85,.45],[.79,.57],[.665,.66],[.63,.53]],.014);
   return k?mix(nen,HONG,k):mix(nen,CHANH,vien(u,v,[[.47,.6],[.54,.62],[.6,.735]],.012));
  }},
 'giay-gach-bong':{than:'#ede4d3',co:'#e6dccb',day:'#f1e9da',giua:'#efe7d8',ngoai:'#426f9f',vom:'#d8c8ae',
  ve(p,u,v,ngang,nen){return p==='luoi'||p==='got'||p==='than'?gach(u,v,nen):nen}},
 'giay-may-trang':{than:'#86cbef',co:'#69b4e0',day:'#ffffff',giua:'#f8fbff',ngoai:'#74bbe4',
  ve(p,u,v,ngang,nen){return (p==='than'||p==='luoi'||p==='got')&&bong(u,v)?[253,254,255]:nen}},
 'giay-xo-thom':{than:'#86b48c',co:'#f3e6c8',day:'#f7ecd2',giua:'#c08a55',ngoai:'#b07a48'},
 'giay-hoang-hon':{than:'#ff8a62',co:'#fff4ec',day:'#ffffff',giua:'#fdfbf8',ngoai:'#eef0f3',
  ve(p,u,v,ngang,nen){return p==='than'||p==='luoi'||p==='got'?mix(rgb('#ffb469'),rgb('#f4696b'),ngang?u:1-v):nen}},
 'giay-carbon-den':{than:'#2b2e35',co:'#1f2127',day:'#3a3d45',giua:'#eef0f3',ngoai:'#b5dd3c',vom:'#3a3d45'},
 'giay-vang-kim':{than:'#fbf8f1',co:'#f3ead6',luoi:'#dcb04a',day:'#ffffff',giua:'#faf6ec',ngoai:'#d8a83f',got:'#e2b850',vom:'#c99632'}
};
export const mauGiay=Object.fromEntries(Object.entries(MAU).map(([id,m])=>[id,m.than])); // một màu, dùng khi chưa tải được bản đồ
for(const m of Object.values(MAU)){const than=m.than;for(const p of PHAN)if(p)m[p]=rgb(m[p]||than)}
// pixels: ảnh nhân vật rộng w điểm. map: {data,width,height} của full/<key>-g.png.
const TO=new Set(['camille','serene','ren','marcus','luiza']);
export function paintShoe(pixels,w,map,key,id){
 const m=MAU[id],[x0,y0,ngang,thang]=O[key],d=map.data;if(!m)return;
 const W=map.width,H=map.height,mau=new Array(W*H);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const j=y*W+x,p=PHAN[Math.round(d[j*4]/25)];if(!p)continue;
  const n=d[j*4+2]<128,[a,b]=n?ngang:thang,X=x+x0,Y=y+y0;
  mau[j]=m.ve?m.ve(p,a[0]*X+a[1]*Y+a[2],b[0]*X+b[1]*Y+b[2],n,m[p]):m[p];
 }
 const tron=(mau,j,x)=>{const o=mau[j];return [0,1,2].map(q=>{let t=o[q]*3,n=3;for(const e of [x&&mau[j-1],x<W-1&&mau[j+1],mau[j-W],mau[j+W]])if(e){t+=e[q];n++}return t/n})};
 // tranh của Camille và bốn người ẩn to gấp rưỡi: trộn thêm hai lượt cho đường ranh mịn như tranh khác
 if(TO.has(key))for(let k=0;k<2;k++){const truoc=mau.slice();for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(truoc[y*W+x])mau[y*W+x]=tron(truoc,y*W+x,x)}
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const j=y*W+x,o=mau[j];if(!o)continue;
  // trộn nhẹ với bốn điểm kề để mép hai màu không răng cưa
  const c=tron(mau,j,x);
  const i=((y+y0)*w+x+x0)*4,s=d[j*4+1]/200,k=Math.min(1,s)**(c[0]+c[1]+c[2]<330?.75:1),sang=Math.max(0,s-1);
  for(let q=0;q<3;q++)pixels[i+q]=c[q]*k+(255-c[q]*k)*sang;
 }
}
