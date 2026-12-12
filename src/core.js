<script type="module">
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
{
const $=id=>document.getElementById(id);
const stage=$('stage');
let data;
try{data=await (await fetch('clips.json')).json()}catch(e){$('load').textContent='Không tải được dữ liệu chuyển động.';throw e}
// ---------- renderer & scene ----------
const R=new THREE.WebGLRenderer({antialias:true});R.setPixelRatio(Math.min(2,devicePixelRatio));
R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.05;R.outputColorSpace=THREE.SRGBColorSpace;
stage.prepend(R.domElement);$('load').remove();
const scene=new THREE.Scene();
const cam=new THREE.PerspectiveCamera(38,16/9,.05,300);

// sky
{const c=document.createElement('canvas');c.width=4;c.height=256;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,'#3d8fe0');g.addColorStop(.45,'#9fd2f6');g.addColorStop(.52,'#e8f5ff');g.addColorStop(1,'#e8f5ff');x.fillStyle=g;x.fillRect(0,0,4,256);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;scene.add(new THREE.Mesh(new THREE.SphereGeometry(150,32,16),new THREE.MeshBasicMaterial({map:t,side:THREE.BackSide,fog:false})))}
scene.fog=new THREE.Fog(0xdff0fb,40,140);
scene.add(new THREE.HemisphereLight(0xffffff,0x5f8f6a,1.1));
const sun=new THREE.DirectionalLight(0xfff3e0,2.6);sun.position.set(6,14,9);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-9,right:9,top:13,bottom:-13,near:1,far:40});sun.shadow.bias=-.0005;sun.shadow.radius=4;scene.add(sun);scene.add(sun.target);
const std=(c,r=.8,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
// ground & court (meters). Net at z=0, player side z>0
const W=6.1,L=13.41,K=2.13;
const ground=new THREE.Mesh(new THREE.PlaneGeometry(200,200),std(0x6fb86a,1));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
const pl=(w,h,c,y,z=0,x=0)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),std(c,.9));m.rotation.x=-Math.PI/2;m.position.set(x,y,z);m.receiveShadow=true;scene.add(m);return m};
pl(W+6,L+8,0x3f8f5a,.005);pl(W,L,0x2f6fb8,.01);pl(W,K*2,0x3a7cc6,.012);
const LW=.05;for(const[w,h,x,z]of[[W,LW,0,L/2],[W,LW,0,-L/2],[LW,L,-W/2,0],[LW,L,W/2,0],[W,LW,0,K],[W,LW,0,-K],[LW,L/2-K,0,(L/2+K)/2],[LW,L/2-K,0,-(L/2+K)/2]])pl(w,h,0xffffff,.014,z,x);
{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.strokeStyle='#1d1f33';x.lineWidth=3;for(let i=0;i<=64;i+=16){x.beginPath();x.moveTo(i,0);x.lineTo(i,64);x.moveTo(0,i);x.lineTo(64,i);x.stroke()}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(40,6);
 const net=new THREE.Mesh(new THREE.PlaneGeometry(W+.6,.86),new THREE.MeshStandardMaterial({map:t,transparent:true,alphaTest:.3,side:THREE.DoubleSide}));net.position.y=.43;scene.add(net);
 const tape=new THREE.Mesh(new THREE.BoxGeometry(W+.6,.06,.03),std(0xffffff,.6));tape.position.y=.89;tape.castShadow=true;scene.add(tape);
 for(const s of[-1,1]){const p=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,.92,12),std(0x2a2d3a,.5,.4));p.position.set(s*(W/2+.3),.46,0);p.castShadow=true;scene.add(p)}}
// fence & trees
{const fm=new THREE.MeshStandardMaterial({color:0x1e5a3a,transparent:true,opacity:.45,side:THREE.DoubleSide});
 for(const[w,x,z,ry]of[[W+10,0,-L/2-4,0],[L+8,-W/2-5,0,Math.PI/2],[L+8,W/2+5,0,Math.PI/2]]){const f=new THREE.Mesh(new THREE.PlaneGeometry(w,3),fm);f.position.set(x,1.5,z);f.rotation.y=ry;scene.add(f)}
 const post=std(0x5a646a,.5,.5);for(let i=-3;i<=3;i++)for(const z of[-L/2-4]){const p=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,3.1,8),post);p.position.set(i*2.6,1.55,z);scene.add(p)}
 const tm=[std(0x4fae4a,1),std(0x3d9a44,1),std(0x63bf58,1)],tr=std(0x6b4a2a,1);
 for(let i=0;i<26;i++){const a=i/26*Math.PI*2,r=17+(i*7)%9,g=new THREE.Group();g.position.set(Math.cos(a)*r*.75,0,Math.sin(a)*r);const t=new THREE.Mesh(new THREE.CylinderGeometry(.18,.25,2,8),tr);t.position.y=1;g.add(t);const c=new THREE.Mesh(new THREE.IcosahedronGeometry(1.8+(i%3)*.4,1),tm[i%3]);c.position.y=3.2;c.castShadow=true;g.add(c);scene.add(g)}}


const JD=data.joints,JN=JD.filter(j=>!j.end);
const childOff={};for(const j of JD)if(j.parent&&!childOff[j.parent])childOff[j.parent]=new THREE.Vector3().fromArray(j.off);
const SRC_HIP=.8188;
const MAP=[['Hips','Hips'],['Chest','Spine2'],['Neck','Neck'],['Head','Head']];
for(const s of['Left','Right'])MAP.push([s+'Shoulder',s+'Arm',s+'ForeArm'],[s+'Elbow',s+'ForeArm',s+'Hand'],[s+'Wrist',s+'Hand',s+'HandMiddle1'],[s+'Hip',s+'UpLeg',s+'Leg'],[s+'Knee',s+'Leg',s+'Foot'],[s+'Ankle',s+'Foot',s+'ToeBase']);

// ---------- anime characters (Tripo GLB, Mixamo rig) ----------
const CH={moon:{name:'Moon',age:'22 tuổi',h:1.62,file:'moon.glb'},truu:{name:'Truu',age:'25 tuổi',h:1.75,file:'truu.glb'},lyn:{name:'Lyn',age:'10 tuổi',h:1.38,file:'lyn.glb'},su:{name:'Su',age:'6 tuổi',h:1.16,file:'su.glb'}};
const loader=new GLTFLoader();
const grad=(()=>{const t=new THREE.DataTexture(new Uint8Array([105,180,255]),3,1,THREE.RedFormat);t.minFilter=t.magFilter=THREE.NearestFilter;t.needsUpdate=true;return t})();
const outlineMat=new THREE.MeshBasicMaterial({color:0x2b2030,side:THREE.BackSide});
outlineMat.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n transformed+=normalize(normal)*.0035;')};
const M={pad:std(0xffd23f,.45),grip:std(0x1d1f33,.6)};
function makePaddle(){const padG=new THREE.Group();const inner=new THREE.Group();inner.position.set(0,-6,0);padG.add(inner);
 const h=new THREE.Mesh(new THREE.CylinderGeometry(1.5,1.6,13,12),M.grip);h.position.y=-5;h.castShadow=true;inner.add(h);
 const f=new THREE.Mesh(new THREE.CylinderGeometry(9.5,9.5,1.4,32),M.pad);f.scale.set(1,1,1.3);f.rotation.set(Math.PI/2,0,0);
 const fg=new THREE.Group();fg.add(f);fg.position.y=-22;fg.rotation.y=Math.PI/2;f.castShadow=true;
 const edge=new THREE.Mesh(new THREE.TorusGeometry(9.5,.9,8,32),M.grip);edge.scale.set(1,1.3,1);fg.add(edge);
 inner.add(fg);padG.userData.face=fg;return padG}
let toon=true;
function applyLook(c){c.meshes.forEach(o=>{o.material=toon?o.userData.toon:o.userData.pbr});c.outlines.forEach(o=>o.visible=toon)}
const cache={};let C=null;
async function buildChar(key){
 const g=await loader.loadAsync(CH[key].file),model=g.scene,wrap=new THREE.Group();wrap.add(model);
 const B={},nm=new Map();model.traverse(o=>{if(o.isBone){const n=o.name.replace(/^mixamorig[:_]?/,'');B[n]=o;nm.set(o,n)}});
 const wp=n=>B[n].getWorldPosition(new THREE.Vector3());
 model.updateMatrixWorld(true);
 const left=wp('LeftUpLeg').sub(wp('RightUpLeg')).normalize(),up=wp('Head').sub(wp('Hips')).normalize();
 const fwd=new THREE.Vector3().crossVectors(left,up).normalize(),up2=new THREE.Vector3().crossVectors(fwd,left).normalize();
 model.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(left,up2,fwd)).invert();
 model.updateMatrixWorld(true);
 const box=new THREE.Box3().setFromObject(model,true),sz=box.getSize(new THREE.Vector3()),ctr=box.getCenter(new THREE.Vector3());
 model.position.set(-ctr.x,-box.min.y,-ctr.z);const s=CH[key].h/sz.y;wrap.scale.setScalar(s);wrap.updateMatrixWorld(true);
 const order=[];B.Hips.traverse(o=>{if(o.isBone){order.push(o);o.userData.restQ=o.quaternion.clone();o.userData.restW=o.getWorldQuaternion(new THREE.Quaternion())}});
 const hp=B.Hips.parent;hp.updateMatrixWorld(true);
 const hipsParentW=hp.getWorldQuaternion(new THREE.Quaternion()),hipsParentInv=hp.matrixWorld.clone().invert(),hipsRest=wp('Hips');
 const k=hipsRest.y/SRC_HIP;
 const corr={};
 for(const[sj,t,tc]of MAP){const b=B[t];if(!b)continue;const q=new THREE.Quaternion();
  if(tc&&B[tc])q.setFromUnitVectors(wp(tc).sub(wp(t)).normalize(),childOff[sj].clone().normalize());
  corr[t]={src:sj,CR:q.multiply(b.userData.restW)}}
 const meshes=[],outlines=[];
 model.traverse(o=>{if(o.isSkinnedMesh){meshes.push(o)}});
 for(const o of meshes){o.castShadow=true;o.frustumCulled=false;const m0=o.material;o.userData.pbr=m0;
  o.userData.toon=new THREE.MeshToonMaterial({map:m0.map,normalMap:m0.normalMap,gradientMap:grad});
  const ol=new THREE.SkinnedMesh(o.geometry,outlineMat);ol.position.copy(o.position);ol.quaternion.copy(o.quaternion);ol.scale.copy(o.scale);ol.frustumCulled=false;
  o.parent.add(ol);ol.bind(o.skeleton,o.bindMatrix);outlines.push(ol)}
 // paddle in right hand: world rotation follows the source wrist exactly
 const padG=makePaddle();B.RightHand.add(padG);padG.quaternion.copy(corr.RightHand.CR).invert();
 const hs=B.RightHand.getWorldScale(new THREE.Vector3()).x;padG.scale.setScalar(.01*Math.max(.8,Math.min(1,k))/hs);
 const helper=new THREE.SkeletonHelper(model);helper.visible=false;scene.add(helper);
 return {key,wrap,model,B,nm,order,hipsParentW,hipsParentInv,hipsRest,k,corr,meshes,outlines,padG,helper};
}

