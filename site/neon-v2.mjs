import * as T from 'three';

export const fits={
 truu:{title:'Áo thể thao · Short dài',cut:[.515,.845,.339,.515],cuff:[.723,.51]},
 lyn:{title:'Áo raglan · Short viền đôi',cut:[.53,.812,.374,.531],cuff:[.718,.62]},
 ian:{title:'Áo tay rộng · Váy xếp ly',cut:[.55,.837,.464,.553],cuff:[.773,0]},
 kens:{title:'Áo polo · Short thể thao',cut:[.493,.836,.326,.493],cuff:[.696,.27]},
 minh:{title:'Áo thi đấu · Short dài',cut:[.518,.838,.35,.518],cuff:[.713,.45]},
 lan:{title:'Áo sát nách · Váy tennis',cut:[.556,.827,.452,.558]},
 moon:{title:'Áo sát nách · Short cạp cao',cut:[.61,.781,.429,.583]},
 su:{cuff:[.689,.56],title:'Áo thun · Short rộng',cut:[.482,.79,.321,.487]}
};
const cache=new WeakMap(), edges=new WeakMap(), inputs={};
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
uniform sampler2D clothMask,printMap;
uniform vec4 cut;
uniform float junior;
uniform vec2 sleeve;
uniform float isLynh,adapted;
varying vec3 bindPoint;
float band(float x,float width){
 float aa=max(.0001,fwidth(x)*.52);
 return 1.-smoothstep(width-aa,width+aa,abs(x));
}
vec3 kit(vec3 base, vec2 uv){
 vec2 coverage=texture2D(clothMask,uv).rg;
 vec3 p=bindPoint;
 float t=(p.y-cut.x)/(cut.y-cut.x), h=(p.y-cut.z)/(cut.w-cut.z);
 float a=abs(p.x), side=a/mix(.075,.098,junior);
 vec3 navy=vec3(.008,.021,.054), blue=vec3(.021,.077,.16);
 vec3 mint=vec3(.103,.91,.63),white=vec3(.78,.95,1.);
 float front=smoothstep(-.005,.027,p.z+isLynh*.016);
 front=mix(front,smoothstep(-.014,.005,p.z+isLynh*.016),adapted);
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
 float cuff=mix((p.y-sleeve.x)-sleeve.y*(a-.127),a-.168,isLynh);
 top=mix(top,mint,junior*smoothstep(.092,.103,a)*band(cuff,.004));
 vec2 face=vec2((p.x-mix(.039,.033,junior))/mix(.042,.06,junior)+.5,(t-mix(.653,.715,junior))*mix(2.85,3.25,junior)+.84);
 vec2 back=vec2(.5-p.x/.124,(t-.548+isLynh*.36)*1.63+.5);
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
 float surface=.97+.03*sin((p.x+p.y)*655.);
 float amount=smoothstep(.12,.68,coverage.x+coverage.y);
 return mix(base,mix(top,bottom,smoothstep(.25,.75,coverage.y))*surface,amount);
}`;
function materialFor(c,body){
 const key=c.key, source=[].concat(body.userData.toon)[0];
 const mat=source.clone(), {mask,logo}=inputs[key];
 body.geometry.computeBoundingBox();
 const height=body.geometry.boundingBox.max.y;
 const setup=mat.onBeforeCompile.bind(mat);
 mat.customProgramCacheKey=()=> 'pik-neon-v2-'+key;
 mat.onBeforeCompile=shader=>{
   setup(shader);
   Object.assign(shader.uniforms,{
    printMap:{value:logo},clothMask:{value:mask},cut:{value:new T.Vector4(...fits[key].cut)},
    adapted:{value:['moon','su'].includes(key)?0:1},junior:{value:fits[key].cuff?1:0},sleeve:{value:new T.Vector2(...(fits[key].cuff||[0,0]))},isLynh:{value:key==='ian'?1:0},bindHeight:{value:height}
   });
   if(c.vrm){
     shader.vertexShader=shader.vertexShader.replace('void main() {','uniform float bindHeight; varying vec3 bindPoint;\nvoid main() {bindPoint=position/bindHeight;');
     shader.fragmentShader=shader.fragmentShader.replace('void main() {',pattern+'\nvoid main() {')
       .replace('diffuseColor *= sampledDiffuseColor;', 'diffuseColor *= sampledDiffuseColor; diffuseColor.rgb=kit(diffuseColor.rgb,mapUv);')
       .replace('material.shadeColor *= texture2D( shadeMultiplyTexture, shadeMultiplyTextureUv ).rgb;', 'material.shadeColor *= kit(texture2D(shadeMultiplyTexture,shadeMultiplyTextureUv).rgb,shadeMultiplyTextureUv);');
     return;
   }
   shader.vertexShader='uniform float bindHeight; varying vec3 bindPoint;\n'+shader.vertexShader.replace(
    '#include <begin_vertex>','#include <begin_vertex>\n bindPoint=position/bindHeight;');
   shader.fragmentShader=shader.fragmentShader.replace('void main() {',pattern+'\nvoid main() {')
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal=normalize(mix(normal,nonPerturbedNormal,smoothstep(.1,.6,dot(texture2D(clothMask,vMapUv).rg,vec2(1.)))));')
    .replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.rgb=kit(diffuseColor.rgb,vMapUv);');
 };
 return mat;
}
export function neon(c,on){
 if(!fits[c.key])return;
 const body=c.meshes.reduce((a,b)=>a.geometry.attributes.position.count>b.geometry.attributes.position.count?a:b);
 // Retain the silhouette but reduce the inverted hull over the jersey folds.
 for(const edge of c.outlines){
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
   mat.map=c.look8?.mp || [].concat(body.userData.toon)[0].map;
   if(c.vrm && c.look8?.sh)mat.shadeMultiplyTexture=c.look8.sh.map;
   body.material=Array.isArray(body.userData.toon)?[mat,...body.userData.toon.slice(1)]:mat;
 }else if([].concat(body.material)[0]===mat)body.material=body.userData.toon;
}
