import * as T from 'three';

export const fits={
 truu:{title:'Áo thể thao · Short dài',cut:[.515,.845,.339,.515],cuff:[.723,.51]},
 lyn:{title:'Áo raglan · Short viền đôi',cut:[.53,.812,.374,.531],cuff:[.718,.62]},
 ian:{title:'Áo cổ chữ V · Váy xếp ly',cut:[.56,.812,.447,.566],cuff:[.721,.79]},
 kens:{title:'Áo polo · Short thể thao',cut:[.493,.836,.326,.493],cuff:[.696,.27]},
 minh:{title:'Áo thi đấu · Short dài',cut:[.518,.838,.35,.518],cuff:[.713,.45]},
 lan:{title:'Áo sát nách · Váy tennis',cut:[.556,.827,.452,.558]},
 moon:{title:'Áo sát nách · Short cạp cao',cut:[.61,.781,.429,.583]},
 su:{cuff:[.689,.56],title:'Áo thun · Short rộng',cut:[.482,.79,.321,.487]},
 mrpick:{title:'Áo polo · Short dài',cut:[.486,.85,.325,.488],cuff:[.676,.56]}
};
const cache=new WeakMap(), edges=new WeakMap(), inputs={};
const styles=new Map(['bo-neon-dem','bo-san-co-co-dien','bo-pho-den-long','bo-cipu','bo-retro-80','bo-mua-nhiet-doi','bo-bo-vang','bo-ke-ca-ro','bo-xo-thom','bo-hoang-hon','bo-ao-gio-duong-pho','bo-nha-vo-dich','bo-giang-sinh','bo-nam-moi'].map((id,i)=>[id,i]));
// Bộ in tranh lớn: vải là ảnh neon/vai-<mã>.webp (scripts/tu-do/dung-do-mua.py), dùng chung một nhánh số 14. Thêm bộ mới chỉ cần thêm mã và ảnh.
export const inTranh=['bo-mua-dong','bo-tet','bo-mua-xuan','bo-mua-he','bo-trung-thu','bo-halloween',
 'ao-binh-minh-ho-tay','ao-rong-song-han','ao-dem-pho-hoi','ao-tuyen-viet-nam','ao-ngoc-vinh','ao-tia-chop-tokyo','ao-hoang-hon-paris','ao-nha-vo-dich','ao-phuong-hoang','ao-song-kiem','ao-tam-mien','ao-legend','ao-vo-dich','ao-muc'];
// Người cao, áo dài thì thấy cả tranh. Áo ngắn của Moon chỉ thấy một phần: 0 giữ phần trên, 1 giữ phần dưới (cùng số với TOUR trong hoa_tiet_mua.py).
const GIU={'ao-binh-minh-ho-tay':.85,'ao-rong-song-han':.4,'ao-dem-pho-hoi':.85,'ao-tuyen-viet-nam':.55,'ao-ngoc-vinh':1,'ao-tia-chop-tokyo':.2,'ao-hoang-hon-paris':.9,'ao-nha-vo-dich':.55,'ao-phuong-hoang':.5,'ao-song-kiem':.75,'ao-tam-mien':.5,'ao-legend':.75,'ao-vo-dich':.9,'ao-muc':.9,'bo-mua-dong':.7,'bo-tet':.7,'bo-mua-xuan':.35,'bo-mua-he':.55,'bo-trung-thu':.95,'bo-halloween':1};
for(const id of inTranh)styles.set(id,14);
const tamVai=new Map();
function vaiCua(id){
 if(!tamVai.has(id)){const t=new T.TextureLoader().load(new URL('./neon/vai-'+id+'.webp',import.meta.url).href);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;tamVai.set(id,t)}
 return tamVai.get(id);
}
const uniforms=new WeakMap();
let sharedLogo;
export async function prepare(key,src){
 if(!fits[key]) throw Error('Chưa có phom '+key);
 const mask=await new T.TextureLoader().loadAsync(src);
 mask.flipY=false;mask.anisotropy=4;
 if(sharedLogo){inputs[key]={mask,logo:sharedLogo};return;}
 const cv=document.createElement('canvas');cv.width=cv.height=512;
 const pen=cv.getContext('2d');
 pen.textAlign='center';pen.fillStyle='#fff';
 pen.font='italic 1000 132px Arial';pen.fillText('PIK!',250,119);
 const logo=new T.CanvasTexture(cv);logo.anisotropy=4;
 sharedLogo=logo;inputs[key]={mask,logo};
}

// The layout is evaluated before skinning. Only precomputed UV coverage selects fabric.
const pattern=`
uniform sampler2D clothMask,printMap,tranhVai;
uniform vec4 cut;
uniform float junior,collection;
uniform vec2 sleeve;
uniform vec3 vongThan[12];
uniform vec2 thay;
varying float vTayAo;
uniform float adapted;
varying vec3 bindPoint;
float band(float x,float width){
 float aa=max(.0001,fwidth(x)*.52);
 return 1.-smoothstep(width-aa,width+aa,abs(x));
}
// Hoa tuyết tám cánh dệt len, ô lưới 15 x 15 (cùng hoa văn với scripts/tu-do/hoa_tiet_mua.py). Ở xa, ô nhỏ hơn điểm ảnh thì nhòe thành một màu cho khỏi nhấp nháy.
float knitStar(vec2 k,float blur){
 vec2 g=abs(floor(k)); float b=max(g.x,g.y), s=min(g.x,g.y);
 float leaf=step(max(1.,b-4.)-.1,s)*step(s,min(3.,b-1.)+.1)*step(b,7.1);
 return mix(max(leaf,step(b,.1)),.42*step(max(abs(k.x-.5),abs(k.y-.5)),7.5),blur);
}
// Vị trí quanh thân theo chiều dài vải: 0 giữa ngực, 1 đường may sườn trái, -1 sườn phải, 2 giữa lưng. vongThan: nửa bề ngang, nửa bề dày, tâm trước sau ở 12 độ cao.
float quanhThan(vec3 p){
 float k=clamp((p.y-cut.z)/(cut.y-cut.z),0.,1.)*10.999; int i=int(k); vec3 v=mix(vongThan[i],vongThan[min(i+1,11)],fract(k));
 float g=atan(p.x/v.x,(p.z-v.z)/v.y), q=(v.x*v.x-v.y*v.y)/(4.*(v.x*v.x+v.y*v.y));
 return (g+q*sin(2.*g))/1.5707963;
}
vec3 vaiTai(float s,float y,vec2 dx,vec2 dy){ // thân sau dùng lại tranh thân trước, xoay đúng chiều nhìn từ sau lưng
 float u=abs(s)<1.?s:s-2.*sign(s); u=mix(u,sin(u*1.5707963),.5); return textureGrad(tranhVai,vec2((.5+.5*clamp(u,-.995,.995))*.941176,y),dx,dy).rgb;
}
vec3 kit(vec3 base, vec2 uv){
 vec2 coverage=texture2D(clothMask,uv).rg;
 vec3 p=bindPoint;
 float t=(p.y-cut.x)/(cut.y-cut.x), h=(p.y-cut.z)/(cut.w-cut.z);
 float a=abs(p.x), side=a/mix(.075,.098,junior);
 vec3 navy=vec3(.008,.021,.054), blue=vec3(.021,.077,.16);
 vec3 mint=vec3(.103,.91,.63),white=vec3(.78,.95,1.);
 float front=smoothstep(-.005,.027,p.z);
 front=mix(front,smoothstep(-.014,.005,p.z),adapted);
 float seam=t+p.x*mix(1.92,1.48,junior)+.046*sin(14.*p.x);
 float panel=smoothstep(.73,.77,side+.12*sin(t*3.14));
 vec3 top=mix(navy,blue,.22+.55*smoothstep(.3,.9,t));
 top=mix(top,navy,panel*.8);
 float chest=front*(1.-smoothstep(.83,.92,side));
 top=mix(top,blue,chest*band(seam-.424,.115));
 top=mix(top,mint,chest*band(seam-.425,.036));
 top=mix(top,white,chest*band(seam-.511,.009));
 top=mix(top,mint,chest*band(seam-.338,.006));
 top=mix(top,mint,(1.-front)*band(t-.152-a*1.12,.014)*(1.-smoothstep(.73,.86,side)));
 // Independent cuff coordinates keep the diagonal graphic on the torso.
 float cuff=(p.y-sleeve.x)-sleeve.y*(a-.127);
 top=mix(top,mint,junior*smoothstep(.092,.103,a)*band(cuff,.004));
 vec2 face=vec2((p.x-mix(.039,.033,junior))/mix(.042,.06,junior)+.5,(t-mix(.653,.715,junior))*mix(2.85,3.25,junior)+.84);
 vec2 back=vec2(.5-p.x/.124,(t-.548)*1.63+.5);
 float emblem=texture2D(printMap,face).a*step(.70,face.y);
 float backLogo=texture2D(printMap,back).a;
 top=mix(top,white,front*emblem);
 top=mix(top,mint,(1.-front)*backLogo);
 float piping=a-(.073+.008*junior+.013*(1.-h));
 vec3 bottom=mix(navy,blue,.12+.60*smoothstep(-.001,.002,piping));
 bottom=mix(bottom,mint,band(piping,.0018));
 bottom=mix(bottom,mint,band(h-.142,.022));
 bottom=mix(bottom,white,band(h-.204,.007));
 bottom=mix(bottom,navy,smoothstep(.845,.87,h));
 // Collection prints use normalized garment coordinates, never world position.
 if(collection>0.5){
   vec3 ivory=vec3(.97,.943,.834), pine=vec3(.014,.185,.105);
   vec3 gold=vec3(1.,.583,.102), scarlet=vec3(.67,.026,.034);
   vec3 cobalt=vec3(.018,.134,.54), coral=vec3(1.,.135,.07);
   vec3 trim, ink;
   float zone=1.-smoothstep(.84,1.01,side);
   float u=p.x/mix(.075,.098,junior);
   if(collection<1.5){
     // Grass court: striped placket, twin varsity hem and inset V.
     trim=pine; ink=pine;
     float v=t-.63-.52*side;
     top=mix(ivory,pine,band(v,.036));
     top=mix(top,pine,band(v+.078,.012));
     top=mix(top,pine,smoothstep(.84,.89,side)*.96);
     bottom=mix(ivory,pine,smoothstep(.80,.84,h));
     bottom=mix(bottom,pine,max(band(h-.13,.021),band(h-.21,.01)));
   }else if(collection<2.5){
     // Lantern: cinnabar silk with a gold lattice and curved sash.
     trim=gold; ink=gold;
     float arc=t-.21-.14*u*u;
     float lattice=band(fract((t+.42*u)*5.)-.5,.047)+band(fract((t-.42*u)*5.)-.5,.047);
     top=mix(vec3(.31,.006,.017),scarlet,smoothstep(.06,.64,t));
     top=mix(top,gold,.074*min(1.,lattice));
     top=mix(top,gold,zone*max(band(arc,.014),band(arc-.057,.006)));
     bottom=mix(vec3(.285,.006,.012),scarlet,smoothstep(.1,.81,h));
     bottom=mix(bottom,gold,band(h-.14-.078*side,.017));
   }else if(collection<3.5){
     // Cipu: white centre, cobalt raglan and red diagonal binding.
     trim=coral; ink=cobalt;
     float raglan=side+.48*t-.973;
     top=mix(white,cobalt,smoothstep(-.02,.02,raglan));
     top=mix(top,coral,band(raglan+.067,.026));
     top=mix(top,cobalt,zone*band(t-.19,.023));
     bottom=mix(cobalt,white,smoothstep(-.002,.002,piping));
     bottom=mix(bottom,coral,band(piping+.005,.002));
   }else if(collection<4.5){
     // Retro: sunset bands across a plum yoke.
     trim=ivory; ink=ivory;
     vec3 plum=vec3(.081,.028,.20);
     float wave=t-.395+.18*clamp(u,-1.,1.);
     top=mix(coral,plum,smoothstep(.105,.122,wave));
     top=mix(top,gold,band(wave,.088));
     top=mix(top,ivory,band(wave-.115,.024));
     top=mix(top,vec3(.82,.047,.195),band(wave+.147,.048));
     bottom=mix(plum,coral,smoothstep(-.002,.002,piping));
     bottom=mix(bottom,gold,band(h-.17,.019));
   }else if(collection<5.5){
     // Tropical: mirrored palm fronds and a deep jade waistband.
     trim=ivory; ink=vec3(.004,.078,.067);
     float leaf=t+.32*side;
     float rib=band(fract(leaf*6.)-.5,.28)*smoothstep(.11,.91,side);
     top=mix(vec3(.028,.42,.23),vec3(.46,.91,.55),smoothstep(.02,.83,t));
     top=mix(top,pine,rib*.72);
     top=mix(top,ivory,band(t-.16,.014));
     bottom=mix(vec3(.008,.17,.115),pine,smoothstep(.05,.76,h));
     bottom=mix(bottom,vec3(.275,.847,.522),band(h-.18-.09*side,.047));
     bottom=mix(bottom,ink,smoothstep(.80,.85,h));
   }else if(collection>13.5){
     // Tranh lớn in từ đường may sườn này sang sườn kia, cuốn theo vòng thân nên không giãn hình ở hông (scripts/tu-do/dung-do-mua.py, vai_3d).
     trim=vec3(0.); ink=trim;
     float s=quanhThan(p), dx=dFdx(s), dy=dFdy(s); dx-=4.*floor(dx/4.+.5); dy-=4.*floor(dy/4.+.5);
     float ya=.354839+.645161*clamp(thay.y+abs(t)*thay.x,.004,.996), yq=.354839*clamp(h,.006,.994), ta=.645161*thay.x/(cut.y-cut.x), tq=.354839/(cut.w-cut.z);
     vec2 px=vec2(dx*.470588,dFdx(p.y)), py=vec2(dy*.470588,dFdy(p.y));
     top=vaiTai(s,ya,vec2(px.x,px.y*ta),vec2(py.x,py.y*ta)); bottom=vaiTai(s,yq,vec2(px.x,px.y*tq),vec2(py.x,py.y*tq));
     vec3 tay=texture2D(tranhVai,vec2(.972,ya)).rgb; float laTay=smoothstep(.42,.58,vTayAo);
     float suon=band(abs(s)-1.,.010); top*=1.-.22*suon; bottom*=1.-.18*suon; // đường may sườn
     top=mix(top,tay,laTay);
     top*=1.-.20*max((1.-laTay)*band(t-.045,.0035),junior*laTay*band(cuff-.0085,.0011)); // đường may gấu áo, gấu tay
     top=mix(bottom,top,smoothstep(-.03,-.022,t)); // the vest's cloth runs on under the skirt: colour it as skirt
   }else if(collection>12.5){
     // New Year: midnight cloth, glitter falling from the shoulders, gold binding.
     trim=vec3(.815,.565,.202); ink=trim;
     vec3 night=vec3(.0105,.0165,.066);
     vec2 grain=vec2(p.x+p.z*.7,p.y)*230.;
     vec2 spot=floor(grain); float dice=fract(sin(dot(spot,vec2(12.9898,78.233)))*43758.5453);
     float near=1.-smoothstep(.45,1.3,fwidth(grain.y));
     float dot_=(1.-smoothstep(.22,.46,length(fract(grain)-.5)))*near+.16*(1.-near);
     vec3 glint=mix(trim,vec3(.93,.95,1.),step(.5,fract(dice*17.)));
     float fall=smoothstep(.22,.98,t);
     top=mix(night*1.25,night,fall);
     top=mix(top,glint,dot_*mix(step(1.-.42*fall*fall,dice),.42*fall*fall,1.-near));
     top=mix(top,trim,band(t-.035,.02));
     bottom=mix(night,night*1.3,smoothstep(.1,.9,h));
     bottom=mix(bottom,glint,dot_*step(.93+.07*smoothstep(.1,.6,h),dice)*near);
     bottom=mix(bottom,trim,max(band(h-.05,.026),band(h-.135,.010)));
   }else if(collection>11.5){
     // Christmas: red knit with a Nordic snowflake belt, fleece on every edge.
     trim=vec3(.93,.905,.86); ink=trim;
     vec3 berry=vec3(.597,.030,.040), fir=vec3(.017,.150,.070);
     float wool=.004*sin(p.x*900.+p.z*700.)+.004*sin(p.x*410.-p.y*530.);
     vec2 knit=vec2(p.x+sign(p.x)*max(0.,.03-abs(p.z))*.35,p.y-mix(cut.x,cut.y,.40))/.0029;
     float far=smoothstep(.55,1.5,fwidth(knit.y));
     float col=mod(knit.x+10.,20.)-10., row=abs(floor(knit.y));
     float flake=knitStar(vec2(col+.5,knit.y+.5),far);
     vec2 gem=abs(floor(vec2(mod(knit.x,20.)-9.5,knit.y+.5)));
     flake=max(flake,(1.-far)*step(gem.x+gem.y,1.1)*step(.9,gem.x+gem.y));
     float zig=step(abs(row-10.-step(2.,mod(floor(knit.x),4.))),.6);
     float edge=step(abs(row-13.),.1);
     float belt=step(abs(knit.y),14.);
     top=mix(berry*.82,berry,smoothstep(.02,.7,t));
     top=mix(top,trim,belt*max(flake,max(mix(zig,.5*step(9.,row)*step(row,12.),far),edge*.9)));
     bottom=mix(fir*.8,fir,smoothstep(.05,.8,h));
     bottom=mix(bottom,trim*(1.+wool*18.),1.-smoothstep(.10,.125,h+wool*3.));
     top=mix(top,trim*(1.+wool*18.),junior*smoothstep(.092,.103,a)*band(cuff+wool*.35,.0105));
     top=mix(top,trim*(1.+wool*18.),smoothstep(.925,.95,t+wool*2.)*(1.-smoothstep(.55,.72,side)));
   }else{
     trim=ivory; ink=pine;
     if(collection<6.5){
       top=vec3(1.,.81,.32); bottom=vec3(.93,.67,.21);
     }else if(collection<7.5){
       float grid=mod(floor(u*6.)+floor(t*10.),2.);
       top=mix(ivory,vec3(.28,.69,.74),grid);
       bottom=mix(ivory,vec3(.25,.54,.72),mod(floor(u*6.)+floor(h*7.),2.));
     }else if(collection<8.5){
       top=mix(vec3(.31,.54,.38),ivory,smoothstep(.86,.91,t));
       bottom=vec3(.16,.35,.23);
     }else if(collection<9.5){
       top=mix(coral,gold,smoothstep(.0,.95,t)); bottom=coral;
     }else if(collection<10.5){
       trim=vec3(.68,1.,.03); ink=trim;
       top=mix(vec3(.015),trim,max(band(t-.54+.21*side,.065),band(u,.012)));
       bottom=mix(vec3(.021),trim,band(h-.12,.023));
     }else{
       trim=gold; ink=gold;
       top=mix(ivory,gold,band(t-.35-.28*side,.022));
       bottom=mix(ivory,gold,band(h-.15,.037));
     }
     top=mix(top,trim,band(t-.11,.019));
   }
   if(collection<13.5){
    top=mix(top,trim,junior*smoothstep(.092,.103,a)*band(cuff,.004));
    top=mix(top,ink,mix(backLogo,emblem,front));
   }
 }
 float surface=.97+.03*sin((p.x+p.y)*655.);
 float amount=smoothstep(.12,.68,coverage.x+coverage.y);
 return mix(base,mix(top,bottom,smoothstep(.25,.75,coverage.y))*surface,amount);
}`;
// Chiều cao cả người ở tư thế gốc. Lan, Su có đầu là lưới riêng nên không lấy chiều cao của riêng lưới thân, nếu không hoa văn tụt xuống hông.
export function bindHeight(c){
 let height=0;
 for(const m of c.meshes){m.geometry.computeBoundingBox();height=Math.max(height,m.geometry.boundingBox.max.y);}
 return height;
}
// Đo vòng thân ở 12 độ cao từ gấu quần lên cổ áo (bỏ cánh tay), và ghi cho từng điểm lưới nó thuộc tay áo bao nhiêu phần.
export function doThan(body,height,cut){
 const g=body.geometry,P=g.attributes.position,S=g.attributes.skinIndex,W=g.attributes.skinWeight,ten=body.skeleton.bones.map(b=>/(Arm|Hand)/.test(b.name)&&!/Shoulder/.test(b.name)),tay=new Float32Array(P.count);
 for(let i=0;i<P.count;i++)for(let k=0;k<4;k++)if(ten[S.getComponent(i,k)])tay[i]+=W.getComponent(i,k);
 if(!g.attributes.tayAo)g.setAttribute('tayAo',new T.BufferAttribute(tay,1));
 const [,y1,y0]=cut,v=[],n=12;
 for(let j=0;j<n;j++){const y=y0+(y1-y0)*j/(n-1);let a=[9,-9,9,-9];for(let r=.012;a[0]>8||a[1]-a[0]<.05;r+=.008){if(r>.06)break;for(let i=0;i<P.count;i++){if(tay[i]>.35||Math.abs(P.getY(i)/height-y)>r)continue;const x=P.getX(i)/height,z=P.getZ(i)/height;a=[Math.min(a[0],x),Math.max(a[1],x),Math.min(a[2],z),Math.max(a[3],z)]}}
  v.push(a[0]>8?null:[Math.max(-a[0],a[1]),(a[3]-a[2])/2,(a[3]+a[2])/2])}
 for(let j=0;j<n;j++)v[j]??=v[j-1]||v.find(Boolean)||[.09,.06,0];
 return v.map((x,j)=>{const a=v[Math.max(0,j-1)],b=v[Math.min(n-1,j+1)];return new T.Vector3(...x.map((q,k)=>(a[k]+2*q+b[k])/4))});
}
function materialFor(c,body){
 const key=c.key, source=[].concat(body.userData.toon)[0];
 const mat=source.clone(), {mask,logo}=inputs[key];
 const height=bindHeight(c);
 const collection={value:0},tranhVai={value:logo},cut=fits[key].cut,vong=doThan(body,height,cut),giua=vong[Math.min(11,Math.round(((cut[0]+cut[1])/2-cut[2])/(cut[1]-cut[2])*11))];
 // phần chiều cao của tranh nhìn thấy trên áo, để hình không bị kéo: áo càng ngắn so với vòng thân thì thấy càng ít
 const thay={value:new T.Vector2(1,0)},phan=Math.min(1,Math.max(.62,(cut[1]-cut[0])/(Math.PI*Math.sqrt((giua.x**2+giua.y**2)/2))*.66));
 uniforms.set(mat,{collection,tranhVai,thay,phan});
 const setup=mat.onBeforeCompile.bind(mat);
 mat.customProgramCacheKey=()=> 'pik-neon-v3-'+key;
 mat.onBeforeCompile=shader=>{
   setup(shader);
   Object.assign(shader.uniforms,{
    collection,tranhVai,thay,vongThan:{value:vong},printMap:{value:logo},clothMask:{value:mask},cut:{value:new T.Vector4(...fits[key].cut)},
    adapted:{value:['moon','su'].includes(key)?0:1},junior:{value:fits[key].cuff?1:0},sleeve:{value:new T.Vector2(...(fits[key].cuff||[0,0]))},bindHeight:{value:height}
   });
   shader.vertexShader='uniform float bindHeight; varying vec3 bindPoint; attribute float tayAo; varying float vTayAo;\n'+shader.vertexShader.replace(
    '#include <begin_vertex>','#include <begin_vertex>\n bindPoint=position/bindHeight; vTayAo=tayAo;');
   shader.fragmentShader=shader.fragmentShader.replace('void main() {',pattern+'\nvoid main() {')
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal=normalize(mix(normal,nonPerturbedNormal,smoothstep(.1,.6,dot(texture2D(clothMask,vMapUv).rg,vec2(1.)))));')
    .replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.rgb=kit(diffuseColor.rgb,vMapUv);');
 };
 return mat;
}
// Thân là lưới nhiều đỉnh nhất, trừ lưới đầu rời (chất liệu tên 'dau'): đầu Lynh nhiều đỉnh hơn thân.
export const bodyOf=c=>c.meshes.filter(m=>[].concat(m.userData.pbr)[0]?.name!=='dau').reduce((a,b)=>a.geometry.attributes.position.count>b.geometry.attributes.position.count?a:b);
export function neon(c,on,id='bo-neon-dem'){
 if(on&&!styles.has(id))throw Error('Trang phục không hợp lệ: '+id);
 if(!fits[c.key])return;
 const body=bodyOf(c);
 // Retain the silhouette but reduce the inverted hull over the jersey folds.
 for(const edge of c.outlines){
   if(edge.geometry.attributes._vien)continue; // đầu mới có viền riêng, giữ nguyên
   if(on&&!edges.has(edge)){
     const ink=edge.material.clone();
     ink.customProgramCacheKey=()=> 'pik-neon-ink-v2';
     ink.onBeforeCompile=shader=>{
       shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',
         '#include <begin_vertex>\n float cloth=smoothstep(.28,.36,position.y)*(1.-smoothstep(.76,.82,position.y)); float inset=(1.-smoothstep(.056,.085,abs(position.x)))*smoothstep(.026,.046,position.z)*smoothstep(.586,.625,position.y)*(1.-smoothstep(.706,.737,position.y)); transformed+=normalize(normal)*mix(mix(.0035,.00085,cloth),-.002,inset);');
     };
     edges.set(edge,{ink,old:edge.material});
   }
   const pair=edges.get(edge);
   if(pair)edge.material=on?pair.ink:pair.old;
 }
 if(on&&!cache.has(c))cache.set(c,materialFor(c,body));
 const mat=cache.get(c);
 if(on){
   const bien=uniforms.get(mat);bien.collection.value=styles.get(id);if(inTranh.includes(id)){bien.tranhVai.value=vaiCua(id);bien.thay.value.set(bien.phan,(1-bien.phan)*(1-(GIU[id]??.6)))}
   mat.map=c.look8?.mp || [].concat(body.userData.toon)[0].map;
   body.material=Array.isArray(body.userData.toon)?[mat,...body.userData.toon.slice(1)]:mat;
 }else if([].concat(body.material)[0]===mat)body.material=body.userData.toon;
}
