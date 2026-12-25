// Hiệu ứng ngoại hình trong trận: vệt bóng, Pock!, ăn mừng, giao bóng tung cao, bước ra sân, sticker.
// Mọi thứ vẽ SAU bước vật lý của khung hình và được trả lại TRƯỚC bước kế tiếp, nên không đổi bóng, luật, giờ hay chỉ số.
// Không dùng Math.random để không làm lệch chuỗi ngẫu nhiên của trận.
import * as T from 'three';

const V = T.Vector3, Q = T.Quaternion, TAU = Math.PI * 2, clamp = T.MathUtils.clamp, ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
let seed = 20261223;
const rnd = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; }, spread = () => rnd() * 2 - 1;
const hex = (...a) => a.map(c => { const k = new T.Color(c); return [k.r, k.g, k.b]; });

// ================= VỆT BÓNG: một cụm điểm dùng lại, một lần vẽ =================
const MAX = 220;
// step = số mét bay giữa hai hạt; mỗi hạt: màu, cỡ (mét), đời (giây), độ tản, lực dâng, kiểu (0 tròn mờ, 1 ngôi sao, 2 giấy vụn, 3 cánh hoa, 4 bông tuyết, phần lẻ là góc xoay)
export const TRAILS = {
  'vet-cau-vong': {step:.025,cols:hex('#ff3861','#ffb325','#fff562','#49ff7d','#46caff','#9655ff'),size:.095,life:.42,wide:.023,rise:.05,star:.06},
  'vet-bang-tuyet': {step:.045,cols:hex('#ffffff','#e3ecf3','#c4d5e2','#a9c0d1'),size:.14,life:.8,wide:.06,rise:-.5,star:0,paper:.4,manh:4},
  'vet-sam-set': {step:.018,cols:hex('#fff842','#fafaff','#8b65ff'),size:.07,life:.22,wide:.033,rise:.12,star:.27},
  'vet-hoa-dao': {step:.05,cols:hex('#efb0b4','#e59aa2','#f8dcd8','#f3c6c4'),size:.15,life:.9,wide:.075,rise:-.75,star:0,paper:.7,manh:3},
  'vet-rong-lua': {step:.023,cols:hex('#ffa212','#ff3a0b','#d62031'),size:.165,life:.48,wide:.043,rise:1.2,star:.13},
  'vet-sao-bang': { step: .045, cols: hex('#e9fbff', '#8fdcff', '#4aa8ff'), size: .1, life: .42, wide: .018, rise: 0, star: .1 },
  'vet-lua': { step: .035, cols: hex('#fff2a8', '#ffb02e', '#ff6a1f', '#d92c12'), size: .13, life: .38, wide: .03, rise: .9, star: 0 },
  'vet-phao-hoa': { step: .06, cols: hex('#ffe06b', '#ff7fb6', '#ffb347'), size: .085, life: .36, wide: .03, rise: 0, star: .12,
    burst: { every: .2, n: 14, speed: 1.25, cols: hex('#ff5c9a', '#ffe06b', '#4fd8e8', '#9be15d') } },
  'vet-hoa-giay': { step: .062, cols: hex('#e8688a', '#f0c25c', '#7cc6e6', '#a98be6', '#7fc79a', '#f6da8a'), size: .16, life: .85, wide: .07, rise: -1.4, star: .3, paper: .82 },
};
function trailPool() {
  const g = new T.BufferGeometry(), at = { position: 3, color: 3, look: 3 }; // look = cỡ, độ đậm, kiểu
  for (const k in at) g.setAttribute(k, new T.BufferAttribute(new Float32Array(MAX * at[k]), at[k]).setUsage(T.DynamicDrawUsage));
  const m = new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { scale: { value: 600 }, ballAt: { value: new T.Vector3() }, view: { value: new T.Vector2(1, 1) } },
    vertexShader: 'attribute vec3 color,look;varying vec3 vC;varying vec2 vL;uniform float scale;void main(){vC=color;vL=look.yz;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(look.x*scale/-p.z,0.,64.);gl_Position=projectionMatrix*p;}',
    // hạt mờ hẳn quanh quả bóng: bóng luôn đọc được, kể cả khi vệt nằm giữa bóng và camera
    fragmentShader: `varying vec3 vC;varying vec2 vL;uniform vec3 ballAt;uniform vec2 view;
      void main(){vec2 q=gl_PointCoord*2.-1.;float d=length(q),w=fract(vL.y)*6.2832;vec2 r=vec2(q.x*cos(w)-q.y*sin(w),q.x*sin(w)+q.y*cos(w));float g6=mod(atan(r.y,r.x)+.5236,1.0472)-.5236,nh=abs(d*sin(g6)),a=vL.y>3.5?max(step(nh,.075)*step(d,.92),step(abs(nh-(.62-d)*.6),.06)*step(.3,d)*step(d,.62)):vL.y>2.5?step(length(vec2(r.x/(.16+.34*abs(sin(w*2.+vC.g*9.))),(r.y+.1*r.x*r.x)/.62)),1.):vL.y>1.5?step(abs(q.x*cos(w)-q.y*sin(w)),.12+.46*abs(sin(w*2.+vC.g*9.)))*step(abs(q.x*sin(w)+q.y*cos(w)),.34):vL.y>.5?max(1.-smoothstep(.0,.16,abs(q.x*q.y)*4.),0.)*(1.-smoothstep(.6,1.,d)):1.-smoothstep(.15,1.,d);
      float b=distance(gl_FragCoord.xy,ballAt.xy);a*=vL.x*smoothstep(ballAt.z*1.05,ballAt.z*2.1,b);if(a<.01)discard;gl_FragColor=vec4(vC,a);
      #include <colorspace_fragment>
      }`,
  });
  const o = new T.Points(g, m); o.frustumCulled = false; o.visible = false; o.renderOrder = 1;
  return { o, g, m, list: [] };
}

// ================= POCK! =================
function pockSprite() {
  const cv = document.createElement('canvas'); cv.width = 384; cv.height = 256; const x = cv.getContext('2d'); x.translate(192, 128);
  const star = (r0, r1, n, col) => { x.fillStyle = col; x.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI, r = i % 2 ? r0 : r1 * (i % 4 ? .86 : 1); x.lineTo(Math.cos(a) * r * 1.45, Math.sin(a) * r); } x.closePath(); x.fill(); };
  star(84, 126, 13, '#14305c'); star(74, 114, 13, '#ffc93c'); star(56, 88, 13, '#fff3b8');
  x.rotate(-.1); x.font = 'italic 900 88px "Baloo 2","Be Vietnam Pro",Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  x.strokeStyle = '#14305c'; x.lineWidth = 20; x.strokeText('POCK!', 0, 6); const g = x.createLinearGradient(0, -40, 0, 44); g.addColorStop(0, '#d9f25a'); g.addColorStop(1, '#19b6c4'); x.fillStyle = g; x.fillText('POCK!', 0, 6);
  const map = new T.CanvasTexture(cv); map.colorSpace = T.SRGBColorSpace;
  const s = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, depthWrite: false })); s.visible = false; s.renderOrder = 3; return s;
}

// ================= STICKER =================
// Ảnh cắt từ tranh gốc 04-hieu-ung.png (tâm mặt cười, theo điểm ảnh của tranh 1344 × 756)
export const STICKERS = {
  'sticker-meo-pickle': [{name:'Mèo Pickle',cell:0}],
  'sticker-tet': [{name:'Lì xì',cell:1}],
  'sticker-bieu-cam-6-nhan-vat': [['Cười lớn', 778, 590], ['Quyết tâm', 835, 587], ['Bất ngờ', 892, 577], ['Khóc', 785, 653], ['Nháy mắt', 843, 648], ['Vui quá', 901, 640]].map(([name, x, y]) => ({ name, x, y })),
  'sticker-cau-cua-mieng-san-pickleball': [['Của tôi!', '#2f9be0'], ['Hay!', '#f2b632'], ['Đẹp!', '#ec4f8b']].map(([text, col]) => ({ name: text, text, col })),
};
const CSS = `
#stk{position:absolute;right:calc(12px + env(safe-area-inset-right));top:calc(112px + env(safe-area-inset-top));z-index:4}
#stk button{pointer-events:auto;touch-action:manipulation;font-family:"Baloo 2",sans-serif}
#stk>button{width:44px;height:44px;min-height:0;padding:0;border-radius:12px;border:0;box-shadow:none;background:transparent;display:grid;place-items:center}
#stk>button .stkF{outline:1.5px solid #d7faff69}
#stk>button:disabled{opacity:.45}
#stk [role=menu]{position:absolute;right:calc(100% + 6px);top:0;display:grid;grid-template-columns:repeat(3,auto);gap:6px;padding:8px;border-radius:14px;border:1px solid #7598b87a;background:#071931f2}
#stk [role=menu][hidden]{display:none}
#stk [role=menuitem]{min-width:52px;min-height:48px;padding:2px;border:0;border-radius:12px;background:transparent;display:grid;place-items:center}
#stk button:focus-visible{outline:3px solid #c5fc42;outline-offset:2px}
.stkF{display:block;border-radius:50%;background:url(./shop/04-hieu-ung.png) no-repeat;overflow:hidden}
.stkT{display:block;padding:4px 12px;border-radius:14px;border:3px solid #fff;color:#fff;font:800 17px/1.2 "Baloo 2",sans-serif;white-space:nowrap;text-shadow:0 1px 2px #0007}
.stkBubble{position:absolute;z-index:3;pointer-events:none;transform:translate(-50%,-100%);animation:stkIn .18s ease-out;filter:drop-shadow(0 3px 5px #0006)}
@keyframes stkIn{from{opacity:0;transform:translate(-50%,-70%) scale(.7)}}
@media (max-height:420px){#stk [role=menu]{top:-40px}}
@media (prefers-reduced-motion:reduce){.stkBubble{animation:none}}`;
function stickerFace(s, d) {
  const e = document.createElement('span');
  if (s.text) { e.className = 'stkT'; e.textContent = s.text; e.style.background = s.col; return e; }
  if(s.cell!==undefined){
    e.style.cssText='display:block;width:'+d+'px;height:'+d+'px;background:url(./shop/mon-5.webp) '+(s.cell*100/3)+'% 100% / 400% 300% no-repeat';
    return e;
  }
  const k = d / 54; e.className = 'stkF'; e.style.cssText = `width:${d}px;height:${d}px;background-size:${1344 * k}px auto;background-position:${-(s.x - 27) * k}px ${-(s.y - 27) * k}px`; return e;
}

export function createFx(g) {
  // g: scene, cam, canvas, hud, ball, blob, line (vệt trắng gốc), ik2, setWorldQ, ptW, dirW, hs
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  let on = {}, prev = null, introT = 0, pool, pock, pockT = 9, lastHits = 0, lastState = '', from = null, burstT = 0, mung = null, intro = 0, undo = [], sayT = 0, coolT = 0, bubble, stk;
  const v = new V(), w = new V(), eye = new V(), quiet = () => calm.matches;

    if (!document.getElementById('stkCss')) { const c = document.createElement('style'); c.id = 'stkCss'; c.textContent = CSS; document.head.append(c); }
  const material=g.ball.material,original=material.color.clone(),baseMap=material.map;
  const maps=new Map();
  // Bóng hoa lan của bộ vô địch World Tour: nền ngà, lỗ sẫm, ba đóa lan quanh quả bóng.
  const BONG_LAN={'bong-vo-dich':['#f5f0e4','#8d7a5fb0'],'bong-muc':['#f7f4ea','#3a3a3cb0']};
  function bongLan(id){
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;
    const x=canvas.getContext('2d'),[nen,lo]=BONG_LAN[id],map=new T.CanvasTexture(canvas);
    x.fillStyle=nen;x.fillRect(0,0,512,256);x.fillStyle=lo;
    for(let j=1;j<6;j++)for(let i=0;i<8;i++){x.beginPath();x.ellipse(16+i*64+32*(j%2),j*42,12,10,0,0,Math.PI*2);x.fill()}
    map.colorSpace=T.SRGBColorSpace;maps.set(id,map);
    const im=new Image();im.src=new URL('./items/'+id+'-hinh.webp',import.meta.url).href;
    im.decode().then(()=>{for(let i=0;i<3;i++){const u=85+i*171;x.fillStyle=nen;x.beginPath();x.ellipse(u,128,44,40,0,0,Math.PI*2);x.fill();x.drawImage(im,u-46,128-42,92,84)}map.needsUpdate=true}).catch(()=>{});
  }
  function buildBall(id){
    if(!id || maps.has(id))return;
    if(BONG_LAN[id])return bongLan(id);
    const canvas=document.createElement('canvas');canvas.width=256;canvas.height=128;
    const x=canvas.getContext('2d'),melon=id==='bong-dua-hau',pink=id==='bong-keo-hong';
    const colors=melon?['#29954d','#98dd39']:pink?['#ff68a6','#ffe6ee']:
      id==='bong-cau-vong'?['#ff4848','#ff9c29','#ffed42','#55ee67','#44caff','#5569ef','#b557ff']:
      id==='bong-da-quang'?['#75ffb6']:['#d6ff24'];
    for(let y=0;y<128;y++)for(let i=0;i<256;i++){
      const u=melon?i/32+.06*Math.sin(y*.24):pink?i/64+.22*Math.sin(y*.06):(y+i*.5)/128;
      x.fillStyle=colors[Math.floor(u*colors.length+colors.length)%colors.length];x.fillRect(i,y,1,1);
    }
    x.fillStyle=melon?'#fa414c':'#152a504f';
    for(let j=1;j<6;j++)for(let i=0;i<8;i++){
      x.beginPath();x.ellipse(8+i*32+16*(j%2),j*21,6,5,0,0,Math.PI*2);x.fill();
    }
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;maps.set(id,map);
  }
  function paintBall(id){
    const map=maps.get(id)||baseMap;
    if(material.map===map)return;
    material.map=map;material.color.copy(original);
    if(map!==baseMap)material.color.setHex(0xffffff);
    material.needsUpdate=true;
  }
  function set(items) {
    if(!g.remote){paintBall(null);buildBall(items.bong)}
    restore(); on = { ...items }; lastHits = 0; lastState = ''; prev = null; from = null; mung = null; pockT = 9; intro = on.intro ? 1 : 0; sayT = coolT = 0;
    // Three.js lấy Math.random khi tạo vật thể: dựng sẵn ở đây, không tạo giữa pha bóng
    if ((g.remote || TRAILS[on.vet]) && !pool) { pool = trailPool(); g.scene.add(pool.o); } if ((g.remote || on.cham === 'pock') && !pock) { pock = pockSprite(); g.scene.add(pock); }
    if (pool) { pool.list.length = 0; pool.o.visible = false; } if (pock) pock.visible = false;
    bubble?.remove(); bubble = null; if(!g.remote)buildStickers();
  }
  // ---------- vệt ----------
  const add = (p, vel, col, size, life, star = 0, rise = 0) => { const l = pool.list; if (l.length >= MAX) l.shift(); l.push({ x: p.x, y: p.y, z: p.z, vx: vel.x, vy: vel.y, vz: vel.z, col, size, life, t: 0, star, rise }); };
  function stepTrail(dt, s) {
    const k = TRAILS[on.vet]; if (!k) return;
    const live = s.live && s.mine && !s.special, slow = quiet() ? 2.4 : 1;
    if (live) {
      g.line.visible = false;
      if (from && from.distanceTo(s.ball) < 3) {
        const d = from.distanceTo(s.ball), n = Math.min(14, Math.floor(d / (k.step * slow) + rnd()));
        for (let i = 0; i < n; i++) { const u = (i + rnd()) / n; v.copy(from).lerp(s.ball, u); v.x += spread() * k.wide; v.y += spread() * k.wide; v.z += spread() * k.wide;
          add(v, w.set(spread() * .12, spread() * .12, spread() * .12), k.cols[Math.min(k.cols.length - 1, rnd() * k.cols.length | 0)], k.size * (.6 + rnd() * .6), k.life * (.6 + rnd() * .7), k.paper && rnd() < k.paper ? (k.manh || 2) + rnd() : rnd() < k.star ? 1 : 0, k.rise); }
        burstT -= dt; const b = k.burst;
        if (b && !quiet() && burstT <= 0) { burstT = b.every; const c = b.cols[rnd() * b.cols.length | 0]; for (let i = 0; i < b.n; i++) { const a = i / b.n * TAU, e = spread() * .6, r = Math.cos(e) * b.speed; add(from, w.set(Math.cos(a) * r, Math.sin(a) * r + .25, Math.sin(e) * b.speed), i % 3 ? c : [1, 1, .85], .055, .42, i % 4 ? 0 : 1, -1.4); } }
      }
    }
    from = live ? (from || new V()).copy(s.ball) : null;
    const P = pool.g.attributes, l = pool.list; let n = 0;
    for (let i = l.length - 1; i >= 0; i--) { const p = l[i]; p.t += dt; if (p.t >= p.life) { l.splice(i, 1); continue; } p.vy += p.rise * dt; p.x += p.vx * dt; p.y = Math.max(.02, p.y + p.vy * dt); p.z += p.vz * dt; }
    for (const p of l) { const a = 1 - p.t / p.life; P.position.setXYZ(n, p.x, p.y, p.z); P.color.setXYZ(n, ...p.col); const giay = p.star >= 2; P.look.setXYZ(n, p.size * (giay ? 1 : p.star ? 1.5 : .45 + a * .55), giay ? Math.min(1, a * 3) : a * .85, giay ? Math.floor(p.star) + (p.star + p.t * 1.3) % 1 : p.star); n++; }
    for (const a in P) P[a].needsUpdate = true; pool.g.setDrawRange(0, n); pool.o.visible = n > 0;
    if (n) { const c = g.canvas, u = pool.m.uniforms; u.scale.value = c.height / (2 * Math.tan(g.cam.fov * Math.PI / 360)); v.copy(g.ball.position); const dist = v.distanceTo(g.cam.position); v.project(g.cam); u.ballAt.value.set((v.x + 1) / 2 * c.width, (v.y + 1) / 2 * c.height, v.z < 1 ? .045 * u.scale.value / dist : 0); }
  }
  // ---------- Pock! ----------
  function stepPock(dt, s, hit) {
    if (on.cham !== 'pock' || quiet() && !hit && pockT > .3) { if (pock) pock.visible = false; if (on.cham !== 'pock') return; }
    if (hit) { pockT = 0; g.cam.getWorldDirection(eye); pock.position.copy(s.ball).addScaledVector(eye, .12); pock.position.y = Math.max(.3, pock.position.y - .06); }
    if (!pock) return; pockT += dt; const u = pockT / .42; pock.visible = u < 1; if (u >= 1) return;
    const k = quiet() ? 1 : .55 + .5 * Math.sin(Math.min(1, u * 3) * Math.PI * .6); pock.scale.set(.78 * k, .52 * k, 1); pock.material.opacity = u < .6 ? 1 : (1 - u) / .4;
  }
  // ---------- động tác ----------
  function restore() { while (undo.length) undo.pop()(); }
  const lift = (C, y, x = 0, z = 0) => { const p = C.wrap.position, k = p.clone(); undo.push(() => p.copy(k)); p.set(k.x + x, k.y + y, k.z + z); C.wrap.updateMatrixWorld(true); };
  const turnW = (A, b, axis, ang) => b && g.setWorldQ(b, new Q().setFromAxisAngle(g.dirW(A, axis), ang).multiply(b.getWorldQuaternion(new Q())));
  function arm(A, side, to, k) { const B = A.C.B, h = g.hs(A), s = side === 'Right' ? -1 : 1, sh = B[side + 'Arm'].getWorldPosition(new V()); g.ik2(B[side + 'Arm'], B[side + 'ForeArm'], B[side + 'Hand'], g.ptW(A, to.multiplyScalar(h)), sh.add(g.dirW(A, new V(s * .6, -.3, -.2))), k, null); }
  const X = new V(1, 0, 0);
  const MUNG = {
    'an-mung-cui-chao': {len:1.45,pose(A,t,k){
      turnW(A,A.C.B.Spine,X,.72*k*Math.sin(Math.PI*t/1.45));
    }},
    'an-mung-nhay-sap': {len:1.8,pose(A,t,k){
      const beat=Math.sin(11*t), amp=k*(quiet()?.25:1);
      lift(A.C,.065*amp*Math.abs(beat),.09*amp*beat);
      for(const side of ['Left','Right']){
        const step=Math.max(0,side==='Left'?beat:-beat)*amp;
        turnW(A,A.C.B[side+'UpLeg'],X,-.65*step);turnW(A,A.C.B[side+'Leg'],X,.95*step);
      }
    }},
    'an-mung-xoay-vot': { len: 1.35, pose(A, t, k) {
      arm(A, 'Right', new V(-.34, 1.62, .22), k); arm(A, 'Left', new V(.42, 1.12 + .05 * Math.sin(t * 14), .3), k);
      const p = A.C.padG, q = p.quaternion.clone(); undo.push(() => p.quaternion.copy(q)); p.quaternion.multiply(new Q().setFromAxisAngle(new V(0, 1, 0), ease(t / 1.2) * TAU * (quiet() ? 1 : 3)));
    } },
    'an-mung-nhay-cang': { len: 1.3, pose(A, t, k) {
      const u = (t * 1.6) % 1, air = Math.sin(Math.PI * u) * k * (quiet() ? .25 : 1), B = A.C.B, l = Math.floor(t * 1.6) % 2;
      lift(A.C, .3 * g.hs(A) * air); arm(A, 'Right', new V(-.3, 1.75 + .1 * air, .1), k); arm(A, 'Left', new V(.36, l ? 1.75 : 1.35, .16), k);
      turnW(A, B.LeftUpLeg, X, (l ? -.5 : .15) * air); turnW(A, B.LeftLeg, X, (l ? 1.1 : .9) * air); turnW(A, B.RightUpLeg, X, (l ? .15 : -.5) * air); turnW(A, B.RightLeg, X, (l ? .9 : 1.1) * air);
    } },
  };
  function stepPoses(dt, s) {
    const A = s.P; if (!A?.C?.B.RightArm) return;
    if (mung) { mung.t += dt; const m = MUNG[on.mung], done = m.len - mung.t; if (done <= 0 || !(s.state === 'point' || s.state === 'over') || s.busy) mung = null; else m.pose(A, mung.t, Math.min(ease(mung.t / .18), ease(done / .25))); }
    // tung cao: chỉ hình quả bóng và tay trái bay lên rồi về đúng chỗ lúc thả; B.p và giờ giao giữ nguyên
    const S = on.giao && s.state === 'serve' && s.serving && A.srv;
    if (S && S.started && !S.released && S.tc) { const u = clamp(S.t / (S.tc - S.drop), 0, 1), y = 4 * u * (1 - u); g.ball.position.y += y * (quiet() ? .25 : .75) * g.hs(A); const B = A.C.B, h = B.LeftHand.getWorldPosition(new V()); h.y += .2 * y * g.hs(A); g.ik2(B.LeftArm, B.LeftForeArm, B.LeftHand, h, B.LeftArm.getWorldPosition(new V()).add(g.dirW(A, new V(.4, -.5, .05))), 1, null); }
    // bước ra sân: chỉ dời phần nhìn thấy, người chơi giao lúc nào cũng được
    if (intro === 1 && s.state === 'serve') intro = 2, introT = 0;
    if (intro === 2) {
      introT += dt; const len = 1.5; if (s.state !== 'serve' || A.srv?.started) introT = Math.max(introT, len - .2) ; if (introT >= len) { intro = 0; return; }
      // đi từ mép sân bên trái vào chỗ đứng, quay người về hướng đi rồi xoay ra lưới; bóng đang cầm đi theo tay
      if (!on.intro) return;
      const u = 1 - ease(introT / len), off = 2.3 * u * g.hs(A), k = Math.min(1, u * 3) * (quiet() ? .4 : 1), a = Math.sin(introT * 9.5), B = A.C.B, yaw = new Q().setFromAxisAngle(new V(0, 1, 0), -1.35 * ease(u * 2.2));
      const W = A.C.wrap, q0 = W.quaternion.clone(); undo.push(() => W.quaternion.copy(q0)); W.quaternion.premultiply(yaw); lift(A.C, .02 * Math.abs(a) * k, off);
      if (s.held) { A.holder.worldToLocal(v.copy(g.ball.position)).applyQuaternion(yaw); v.x += off; A.holder.localToWorld(v); g.ball.position.copy(v); g.blob.position.x = v.x; g.blob.position.z = v.z; }
      X.set(1, 0, 0).applyQuaternion(yaw);
      turnW(A, B.LeftUpLeg, X, -.42 * a * k); turnW(A, B.RightUpLeg, X, .42 * a * k); turnW(A, B.LeftLeg, X, Math.max(0, .7 * a) * k); turnW(A, B.RightLeg, X, Math.max(0, -.7 * a) * k);
      if (!s.held) { const base = new V(.42 + .1 * Math.sin(introT * 13), 1.62, .1).applyQuaternion(yaw); base.x += off / g.hs(A); arm(A, 'Left', base, Math.min(1, u * 4, introT * 5)); }
      X.set(1, 0, 0);
    }
  }
  // ---------- sticker ----------
  function buildStickers() {
    stk?.remove(); stk = null; const list = STICKERS[on.sticker]; if (!list) return;

    stk = document.createElement('div'); stk.id = 'stk'; const b = document.createElement('button'), m = document.createElement('div');
    b.type = 'button'; b.setAttribute('aria-label', 'Sticker'); b.setAttribute('aria-haspopup', 'menu'); b.setAttribute('aria-expanded', 'false'); b.append(stickerFace(STICKERS['sticker-bieu-cam-6-nhan-vat'][0], 30));
    m.setAttribute('role', 'menu'); m.setAttribute('aria-label', 'Chọn sticker'); m.hidden = true;
    const open = o => { m.hidden = !o; b.setAttribute('aria-expanded', String(o)); };
    b.onclick = () => { open(m.hidden); if (!m.hidden) m.firstChild.focus({ preventScroll: true }); };
    for (const s of list) { const i = document.createElement('button'); i.type = 'button'; i.setAttribute('role', 'menuitem'); i.setAttribute('aria-label', s.name); i.append(stickerFace(s, 44)); i.onclick = () => { open(false); say(s); b.blur(); }; m.append(i); }
    // không để chạm vào sticker thành nút đánh bóng hay cần chạy
    for (const e of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'mouseup']) stk.addEventListener(e, ev => ev.stopPropagation(), { passive: true });
    stk.addEventListener('keydown', ev => { if (m.hidden) return; const all = [...m.children], i = all.indexOf(document.activeElement), d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[ev.key];
      if (ev.key === 'Escape') { open(false); b.focus(); } else if (d) all[(i + d + all.length) % all.length].focus(); else if (ev.key !== 'Enter' && ev.key !== ' ') return; ev.stopPropagation(); if (d || ev.key === 'Escape') ev.preventDefault(); });
    stk.btn = b; stk.menu = m; stk.hidden = true; stk.append(b, m); g.near.parentNode.append(stk); placeT = 0;
  }
  // đứng ngay dưới nút ⋯, theo đúng cỡ nút của màn hiện tại; năm nút chức năng mở ra thì sticker ẩn (sport-tran-dau.css)
  let placeT = 0;
  function place(dt) {
    if ((placeT -= dt) > 0) return; placeT = .5; const c = g.near.getBoundingClientRect(), o = stk.offsetParent || stk.parentNode, h = o.getBoundingClientRect(); if (!c.width) { placeT = 0; stk.style.visibility = 'hidden'; return; }
    const z = o.offsetWidth ? h.width / o.offsetWidth : 1, /* tỉ lệ lấy từ khung cha: lấy từ chính nút thì số làm tròn làm nút rung 1 px */ st = stk.style; st.visibility = ''; st.right = 'auto'; st.left = (c.left - h.left) / z - o.clientLeft + 'px'; st.top = (c.bottom - h.top) / z - o.clientTop + 'px'; stk.btn.style.width = c.width / z + 'px'; stk.btn.style.height = c.height / z + 'px';
  }
  function say(s) { if (coolT > 0) return;
    if(!g.remote)g.send?.(on.sticker,STICKERS[on.sticker].indexOf(s));
     bubble?.remove(); bubble = document.createElement('div'); bubble.id = g.remote?'stkOther':'stkB';bubble.className='stkBubble'; bubble.setAttribute('role', 'status'); bubble.setAttribute('aria-label', s.name); bubble.append(stickerFace(s, 64)); g.layer.append(bubble); sayT = 2.2; coolT = 4; }
  function stepStickers(dt, s) {
    coolT = Math.max(0, coolT - dt); if (stk) { const show = s.state !== 'menu' && !s.auto; if (stk.hidden === show) stk.hidden = !show; if (show) place(dt); if (stk.btn.disabled !== coolT > 0) stk.btn.disabled = coolT > 0; }
    if (!bubble) return; sayT -= dt; if (sayT <= 0 || s.state === 'menu') { bubble.remove(); bubble = null; return; }
    v.copy(s.P.holder.position); v.y += s.P.H + .28; v.project(g.cam); bubble.style.left = clamp((v.x + 1) * 50, 12, 88) + '%'; bubble.style.top = clamp((1 - v.y) * 50, 22, 92) + '%';
  }

  return {
    set, say, restore, buildBall, resetBall:()=>paintBall(null),
    receive(pack,index){
      if(!g.remote || !Object.hasOwn(STICKERS,pack) || !Number.isInteger(index))return;
      const s=STICKERS[pack][index];if(s)say(s);
    }, items: () => on, any: () => Object.keys(on).length > 0,
    info: () => ({ mung: mung && mung.t, intro, hat: pool?.list.length || 0, pock: !!pock?.visible, ball: g.ball.position.toArray() }),
    // s: state, P, ball (vị trí thật), live, mine (cú cuối của mình), hits, special, score, server, serving, held, busy, auto
    after(dt, s) {
      const hit = s.live && s.mine && s.hits !== lastHits && s.hits > 0; if (s.hits !== lastHits) lastHits = s.hits;
      if (s.state !== lastState) {
        if ((s.state === 'point' || s.state === 'over') && lastState === 'rally' && MUNG[on.mung] && prev) { const won = s.score[0] > prev.s0 || s.score[0] === prev.s0 && s.score[1] === prev.s1 && s.server === 0 && prev.server === 1; if (won) mung = { t: 0 }; }
        lastState = s.state;
      }
      if (s.state === 'rally' || s.state === 'serve') prev = { s0: s.score[0], s1: s.score[1], server: s.server };
      if(!g.remote)paintBall(s.special ? null : s.peerBall || on.bong);
      stepTrail(dt, s); stepPock(dt, s, hit); stepPoses(dt, s); stepStickers(dt, s);
    },
  };
}
