import * as T from 'three';

export const ITEM_ID = 'bo-neon-dem';
// Height fractions in bind pose. Shoulder, waist, bottom edge, half width, style.
export const fits = {
  moon: [.79,.595,.422,.076,'Áo sát nách • Short cạp cao'],
  truu: [.845,.512,.336,.091,'Áo ôm thể thao • Short dài'],
  lyn:  [.819,.53,.352,.088,'Áo raglan • Short viền đôi'],
  su:   [.795,.476,.294,.095,'Áo thun • Short rộng'],
  ian:  [.84,.55,.455,.095,'Áo tay rộng • Váy xếp ly'],
  kens: [.84,.49,.313,.086,'Polo • Short thể thao'],
  minh: [.845,.52,.342,.09,'Áo thi đấu • Short dài'],
  lan:  [.835,.555,.429,.079,'Áo sát nách • Váy tennis']
};
const pieces=new WeakMap();
function marks(key){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=256;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='white';ctx.textAlign='center';
  ctx.font='italic 1000 61px Arial';ctx.fillText('PIK!',128,63);
  ctx.font='italic 900 154px Arial';
  ctx.fillText('0'+(Object.keys(fits).indexOf(key)+1),128,216);
  const map=new T.CanvasTexture(canvas);
  map.anisotropy=4;
  return map;
}

// Color is sampled from the original atlas, independent of equipped palettes.
// Reject skin and hair before applying the seam layout in rest space.
const panel = `
uniform sampler2D original, badge;
uniform vec4 fit;
varying vec3 rest;
varying vec2 atlas;
void main(){
  vec3 tex=texture2D(original,atlas).rgb;
  vec3 c=pow(max(tex,vec3(.0001)),vec3(1./2.2));
  float y=rest.y, x=rest.x, a=abs(x), w=fit.w;
  float t=(y-fit.y)/(fit.x-fit.y);
  bool front=rest.z>0.;
  float lightness=dot(c,vec3(.24,.62,.14));
  bool skin=c.r>c.g+.045 && c.g>c.b-.014 && c.r-c.b>.065;
  bool fabric=true;
  if(y>fit.x || y<fit.z || a>.208)discard;
  if(y<fit.y){
    if(a>w*1.59 || skin)discard;
  }else{
    #ifdef MOON
      fabric=(c.g-c.b>.18 && c.r-c.g<.19 || c.r-c.g>.25 && c.g-c.b<.2 || (t<.64 && a<.074 && c.g-c.b>.16)) && a<.081;
      if(front && t>.66 && a<.035 && c.g-c.b<.235)discard;
      if(a<.057 && t<.68 && t>.092)fabric=true;
      if(c.g-c.b>.237 && c.r-c.g<.325 && a<.085)fabric=true;
      if(t<.063)discard;
    #elif defined(LAN)
      fabric=(c.b>c.g+.015 || c.r-c.g>.17 && c.b>c.g-.12 || (!skin && lightness>.66) || (t<.805 && a<.064)) && a<.084;
    if(t>.83 && a<.04 && skin)discard;
      if(c.r-c.g>.29 && c.b>c.g-.155 && a<.081 && t<.82)fabric=true;
    #elif defined(SU)
      fabric=(c.r-c.g>.24 && c.g-c.b>.135 || (!skin && c.r>.74) || (t<.76 && a<.09)) && (a<.098 || y>.627);
    #elif defined(IAN)
      fabric=!skin && (lightness>.46 || t<.045 || t>.90) && (a<.109 || y>.7);
    #elif defined(TRUU)
      fabric=(c.r>c.g+.1 && c.b>c.g-.04 || (!skin && lightness>.5) || (t<.88 && a<.092)) && (a<.10 || y>.67);
    #else
      fabric=!skin && (a<w*1.15 || y>fit.x-.185);
    #endif
    if(!fabric)discard;
  }
  vec3 ink=vec3(.009,.022,.061), marine=vec3(.022,.073,.144);
  vec3 mint=vec3(.10,.94,.69), pearl=vec3(.76,.98,1.);
  vec3 color=ink;
  float edge=a/w;
  if(t>=0.){
    float d=t+(front?1.:-1.)*x*1.56+.065*sin(12.*x);
    color=mix(marine,ink,smoothstep(.06,.9,t));
    if(d<.38)color=mix(ink,marine,.28);
    if(edge>.86-.13*sin(t*3.14))color=mix(color,marine,.7);
    if(edge>.98)color=ink;
    if(t<.034)color=marine;
    if(front){
      float seam=abs(d-.435);
      if(seam<.063)color=mix(marine,mint,.25);
      if(seam<.029)color=mint;
      if(abs(d-.522)<.009)color=pearl;
      if(abs(d-.346)<.006)color=mint;
      if(edge>1.10 && t<.48)color=ink;
      vec2 uv=vec2((x-.033)/.057+.5,(t-.72)*3.8+.84);
      if(uv.x>0. && uv.x<1. && uv.y>.7 && uv.y<1.)
        color=mix(color,pearl,texture2D(badge,uv).a);
    }else{
      vec2 uv=vec2(.5-x/.119,(t-.536)*1.9+.5);
      if(uv.x>0. && uv.x<1. && uv.y>0. && uv.y<1.)
        color=mix(color,uv.y>.7?mint:pearl,texture2D(badge,uv).a);
      if(abs(t-.155-a*.92)<.017)color=mint;
    }
    if(edge>1.05 && t<.58 && t>.554)color=mint;
  }else{
    float h=(y-fit.z)/(fit.y-fit.z);
    #ifdef IAN
      h=(y-.456)/.094;
    #endif
    color=mix(ink,marine,.18+.24*h);
    if(edge>.85+.18*h)color=marine;
    if(abs(edge-.87-.16*h)<.022)color=mint;
    if(abs(h-.167)<.023)color=mint;
    if(abs(h-.23)<.01)color=pearl;
  }
  float shade=.63+.28*lightness+.41*dot(normalize(vNormal),normalize(vec3(.45,.62,.75)));
  shade+=.03*sin((x+y)*580.);
  gl_FragColor=vec4(color*shade,1.);
  #include <colorspace_fragment>
}`;

function makePiece(c){
  const fit=fits[c.key];
  const body=c.meshes.reduce((a,b)=>a.geometry.attributes.position.count>b.geometry.attributes.position.count?a:b);
  const src=body.geometry, geom=new T.BufferGeometry();
  for(const name of ['position','uv','skinIndex','skinWeight','normal'])geom.setAttribute(name,src.attributes[name]);
  src.computeBoundingBox();
  const box=src.boundingBox, height=box.max.y-box.min.y;
  const ps=src.attributes.position,indices=[];
  const index=i=>src.index?src.index.getX(i):i;
  const n=src.index?src.index.count:ps.count;
  for(let i=0;i<n;i+=3){
    const tri=[index(i),index(i+1),index(i+2)];
    if(c.vrm && tri.some(j=>{
      const {skinIndex,skinWeight}=src.attributes;
      for(let k=0;k<4;k++){
        const bone=body.skeleton.bones[skinIndex.getComponent(j,k)];
        if(skinWeight.getComponent(j,k)>.12 && /Hair|Head/.test(bone?.name))return true;
      }
      return false;
    }))continue;
    if(tri.some(j=>{
      const y=(ps.getY(j)-box.min.y)/height;
      return y>=fit[2]-.02 && y<=fit[0]+.02 && Math.abs(ps.getX(j))<height*.21;
    }))indices.push(...tri);
  }
  geom.setIndex(indices);
  const material=new T.ShaderMaterial({
    defines:{[c.key.toUpperCase()]:1},
    uniforms:{
      original:{value:[].concat(body.userData.pbr)[0].map},
      badge:{value:marks(c.key)},fit:{value:new T.Vector4(...fit.slice(0,4))},
      scaleY:{value:height},baseY:{value:box.min.y}
    },
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,
    side:T.DoubleSide,
    vertexShader:`
      #include <common>
      #include <skinning_pars_vertex>
      uniform float scaleY,baseY;
      uniform vec4 fit;
      varying vec3 rest,vNormal;
      varying vec2 atlas;
      void main(){
        rest=(position-vec3(0.,baseY,0.))/scaleY;
        atlas=uv;
        #include <beginnormal_vertex>
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <defaultnormal_vertex>
        vNormal=transformedNormal;
        #include <begin_vertex>
        // Give the skirt a separate flared and pleated outer hem.
        #if defined(IAN) || defined(LAN)
          float hem=(1.-smoothstep(fit.z,fit.y,rest.y))*smoothstep(fit.z-.025,fit.z,rest.y);
          float pleat=cos(18.*atan(rest.z,rest.x+.00001));
          transformed.xz*=1.+hem*(.056+.019*pleat);
        #endif
        #include <skinning_vertex>
        #include <project_vertex>
      }`,
    fragmentShader:'varying vec3 vNormal;\n'+panel
  });
  const mesh=new T.SkinnedMesh(geom,material);
  mesh.name=ITEM_ID;mesh.frustumCulled=false;
  mesh.bind(body.skeleton,body.bindMatrix);
  mesh.renderOrder=2;
  body.add(mesh);
  return mesh;
}

export function neon(c,enabled){
  let piece=pieces.get(c);
  if(!piece && enabled){
    piece=makePiece(c);
    pieces.set(c,piece);
  }
  if(piece)piece.visible=enabled;
  return piece;
}
