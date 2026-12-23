#!/usr/bin/env python3
"""Cho game nạp nhân vật làm bằng VRoid Studio (file .vrm).

Chạy: python3 src/vrm.py site/index.html
- thêm three-vrm (site/lib/three-vrm.module.min.js) vào importmap
- buildChar: file .vrm thì lấy xương theo bảng người (humanoid) của VRM và đặt
  tên kiểu Mixamo để mocap, IK, cầm bóng dùng chung; giữ chất liệu MToon có sẵn
- mỗi khung hình: cập nhật xương lò xo (tóc, váy) và chớp mắt
- món đeo (băng trán, băng tay) và đổi màu đồ của đợt 2 tạm bỏ qua với nhân vật VRM
Đổi nhân vật nào sang VRM: sửa file trong CH (ví dụ ian.glb -> ian.vrm).
"""
import sys

p = sys.argv[1]
from khoa_ban_cu import chan;chan(p)
s = open(p, encoding='utf-8').read()


def rep(old, new, count=1):
    global s
    n = s.count(old)
    if n != count:
        sys.exit(f'không khớp ({n} lần): {old[:80]}')
    s = s.replace(old, new)


if 'VRMLoaderPlugin' in s:
    sys.exit('đã có VRM')

rep('"three/addons/":"https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/"}',
    '"three/addons/":"https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/","@pixiv/three-vrm":"./lib/three-vrm.module.min.js"}')
rep("import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';",
    "import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';\nimport {VRMLoaderPlugin} from '@pixiv/three-vrm';")

rep('const loader=new GLTFLoader();', r'''const loader=new GLTFLoader();
// nhân vật VRoid (.vrm): xương người theo chuẩn VRM -> tên kiểu Mixamo dùng trong game
loader.register(p=>new VRMLoaderPlugin(p,{autoUpdateHumanBones:false}));
const VRMB={hips:'Hips',spine:'Spine',chest:'Spine1',upperChest:'Spine2',neck:'Neck',head:'Head'};
for(const s of['left','right']){const S=s[0].toUpperCase()+s.slice(1);
 Object.assign(VRMB,{[s+'Shoulder']:S+'Shoulder',[s+'UpperArm']:S+'Arm',[s+'LowerArm']:S+'ForeArm',[s+'Hand']:S+'Hand',[s+'UpperLeg']:S+'UpLeg',[s+'LowerLeg']:S+'Leg',[s+'Foot']:S+'Foot',[s+'Toes']:S+'ToeBase',
  [s+'ThumbMetacarpal']:S+'HandThumb1',[s+'ThumbProximal']:S+'HandThumb2',[s+'ThumbDistal']:S+'HandThumb3'});
 for(const[f,F]of[['Index','Index'],['Middle','Middle'],['Ring','Ring'],['Little','Pinky']])Object.assign(VRMB,{[s+f+'Proximal']:S+'Hand'+F+'1',[s+f+'Intermediate']:S+'Hand'+F+'2',[s+f+'Distal']:S+'Hand'+F+'3'})}
// tóc, váy (xương lò xo) và chớp mắt; nhảy chỗ xa (đổi điểm) thì đặt lại lò xo cho khỏi văng
function vrmTick(A,dt){const C=A.C,v=C.vrm,h=A.holder.position;
 if((!C.lastP||C.lastP.distanceToSquared(h)>.36)&&v.springBoneManager){A.holder.updateMatrixWorld(true);v.springBoneManager.reset()}(C.lastP=C.lastP||new THREE.Vector3()).copy(h);
 const e=v.expressionManager;if(e){C.blink=(C.blink??2+Math.random()*3)-dt;const t=-C.blink;e.setValue('blink',t>0?Math.max(0,1-Math.abs(t-.07)/.07):0);if(t>.14)C.blink=2+Math.random()*4}
 v.update(dt)}''')

rep(" const B={},nm=new Map();model.traverse(o=>{if(o.isBone){const n=o.name.replace(/^mixamorig[:_]?/,'');B[n]=o;nm.set(o,n)}});",
    " const vrm=g.userData.vrm,B={},nm=new Map();\n"
    " if(vrm){for(const k in VRMB){const o=vrm.humanoid.getRawBoneNode(k);if(o){B[VRMB[k]]=o;nm.set(o,VRMB[k])}}}\n"
    " else model.traverse(o=>{if(o.isBone){const n=o.name.replace(/^mixamorig[:_]?/,'');B[n]=o;nm.set(o,n)}});")

# vrm: chỉ xoay các xương người; xương tóc, váy để lò xo lo
rep(" const order=[];B.Hips.traverse(o=>{if(o.isBone){order.push(o);",
    " const order=[];B.Hips.traverse(o=>{if(o.isBone||nm.has(o)){if(!vrm||nm.has(o))order.push(o);")

rep(" for(const o of meshes){o.castShadow=true;o.frustumCulled=false;const m0=o.material;o.userData.pbr=m0;",
    " if(vrm){model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.frustumCulled=false}});for(const o of meshes){o.userData.pbr=o.userData.toon=o.material;for(const m of[].concat(o.material))if(!m.isOutline)m.side=THREE.DoubleSide}meshes.length&&vrm.springBoneManager&&vrm.springBoneManager.setInitState()}\n"
    " else for(const o of meshes){o.castShadow=true;o.frustumCulled=false;const m0=o.material;o.userData.pbr=m0;")

rep(" return {key,wrap,model,B,nm,order,hipsParentW,hipsParentInv,hipsRest,k,corr,meshes,outlines,padG,helper};",
    " return {key,wrap,model,B,nm,order,hipsParentW,hipsParentInv,hipsRest,k,corr,meshes,outlines,padG,helper,vrm};")

rep(" for(const A of ATH){if(!A.C)continue;A.mixer.update(dt);sync(A);postIK(A);postIK2(A)}",
    " for(const A of ATH){if(!A.C)continue;A.mixer.update(dt);sync(A);postIK(A);postIK2(A);if(A.C.vrm)vrmTick(A,dt)}")

# món đeo và đổi màu đồ: chưa làm cho nhân vật VRM
rep(" // băng trán quanh đầu\n if(!c.dress8.tran)", " if(c.vrm)return;\n // băng trán quanh đầu\n if(!c.dress8.tran)")
rep("function applyLook8(c,lk){const L=lookPrep(c);", "function applyLook8(c,lk){if(c.vrm)return;const L=lookPrep(c);")

# nhân vật đã làm lại bằng VRoid
for k in ['ian']:
    rep(f"file:'{k}.glb'", f"file:'{k}.vrm'")

open(p, 'w', encoding='utf-8').write(s)
print('ok')
