// Ngoại hình chỉ dùng khi vẽ trận, không đổi điểm cầm hoặc va chạm.
import * as T from 'three';
import { giayMai } from './mai-3d.mjs';
import { doiMu } from './mu-3d.mjs';

const V = T.Vector3, TAU = Math.PI * 2, clamp = T.MathUtils.clamp;
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));

// ================= VỢT: vẽ mặt vợt lên canvas, viền và cán đổi màu =================
// Khung vẽ 512 × 512, hình tròn nội tiếp là mặt vợt (bị kéo dài 1,3 lần theo trục đứng).
const S = 512;
let seed = 1;
const rnd = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; }; // không dùng Math.random để không lệch ngẫu nhiên của trận
function fill(x, a) { x.fillStyle = a; x.fillRect(0, 0, S, S); }
function ramp(x, stops, x1 = 0, y1 = S) { const g = x.createLinearGradient(0, 0, x1, y1); stops.forEach(([p, c]) => g.addColorStop(p, c)); return g; }
export function tilePattern(x, s = 128, size = S) {
  x.fillStyle = '#f7efdc'; x.fillRect(0, 0, size, size);
  for (let i = 0; i * s < size; i++) for (let j = 0; j * s < size; j++) {
    const warm = (i + j) % 2; x.save(); x.translate((i + .5) * s, (j + .5) * s); x.scale(s / 128, s / 128);
    x.strokeStyle = '#2f5d8c'; x.lineWidth = 5; x.strokeRect(-64, -64, 128, 128);
    for (let k = 0; k < 4; k++) { x.rotate(Math.PI / 2);
      x.fillStyle = warm ? '#d9673b' : '#3f78ad'; x.beginPath(); x.ellipse(0, -26, 13, 21, 0, 0, TAU); x.fill();
      x.fillStyle = '#7fb0d2'; x.beginPath(); x.arc(52, 52, 24, 0, TAU); x.fill();
      x.fillStyle = '#f7efdc'; x.beginPath(); x.arc(54, 54, 11, 0, TAU); x.fill(); }
    x.fillStyle = '#f2b84b'; x.beginPath(); x.arc(0, 0, 10, 0, TAU); x.fill(); x.restore();
  }
}
function leaf(x, px, py, len, rot, col) {
  x.save(); x.translate(px, py); x.rotate(rot); x.strokeStyle = col; x.lineCap = 'round'; x.lineWidth = 7; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -len); x.stroke();
  x.lineWidth = 13; for (let i = 1; i < 9; i++) { const y = -len * i / 9, w = len * .42 * Math.sin(Math.PI * (i + .6) / 10); for (const s of [-1, 1]) { x.beginPath(); x.moveTo(0, y); x.quadraticCurveTo(s * w * .6, y - 8, s * w, y - len * .14); x.stroke(); } }
  x.restore();
}
function lantern(x, px, py, r) {
  x.strokeStyle = '#ffd36b'; x.lineWidth = 4; x.beginPath(); x.moveTo(px, py - r * 2.6); x.lineTo(px, py + r * 2); x.stroke();
  const g = x.createRadialGradient(px, py, r * .1, px, py, r * 1.2); g.addColorStop(0, '#ffe9a0'); g.addColorStop(.5, '#ff9a3c'); g.addColorStop(1, '#e2451f');
  x.fillStyle = g; x.beginPath(); x.ellipse(px, py, r * 1.12, r, 0, 0, TAU); x.fill();
  x.strokeStyle = 'rgba(150,20,10,.55)'; x.lineWidth = 3; for (const k of [.35, .75]) { x.beginPath(); x.ellipse(px, py, r * k, r, 0, 0, TAU); x.stroke(); }
  x.fillStyle = '#ffd36b'; x.fillRect(px - r * .5, py - r * 1.1, r, r * .2); x.fillRect(px - r * .5, py + r * .92, r, r * .2);
}
function bolt(x, pts, col, w) { for (const [c, k, a] of [[col, 3.2, .28], [col, 1.5, .8], ['#ffffff', .5, .95]]) { x.globalAlpha = a; x.strokeStyle = c; x.lineWidth = w * k; x.lineJoin = 'miter'; x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.stroke(); } x.globalAlpha = 1; }
function weave(x, colors) {
  fill(x, '#151621');
  for(let y=0;y<S;y+=16) for(let i=0;i<S;i+=16){
    x.fillStyle=colors[((i+y)/16)%colors.length];
    x.fillRect(i,y,14,10);
  }
}
function diagonal(x,a,b,c) {
  fill(x,ramp(x,[[0,a],[.44,a],[.45,b],[.54,b],[.55,c],[1,c]],S,S));
}
export const PADDLES = {
  'vot-kem-cam': {rim:'#ff9346',grip:'#fff0cc',draw:x=>diagonal(x,'#fff2ce','#ffb764','#fb7222')},
  'vot-hong-hac': {rim:'#dc236e',grip:'#ffffff',draw:x=>diagonal(x,'#ff5484','#ffffff','#ed1963')},
  'vot-carbon-tho': {rim:'#cded31',grip:'#171719',draw:x=>weave(x,['#20202a','#383842'])},
  'vot-kevlar-da-lop': {rim:'#f7bc41',grip:'#202128',draw:x=>weave(x,['#252531','#e8af33','#493321','#af2520'])},
  'vot-kham-xa-cu': {rim:'#78dacc',grip:'#181529',draw(x){
    fill(x,'#121121');x.translate(256,388);
    for(let i=-3;i<=3;i++){
      x.save();x.rotate(i*.35);x.beginPath();x.ellipse(0,-140,60,140,0,0,TAU);
      x.strokeStyle=['#ebaeff','#86fff0','#fff6be'][Math.abs(i)%3];x.lineWidth=12;x.stroke();x.restore();
    }
  }},
  'vot-rong-vang': {rim:'#ffcc36',rimGlow:.6,grip:'#121218',draw(x){
    fill(x,'#151421');x.strokeStyle='#ffc134';x.lineWidth=40;x.beginPath();
    x.moveTo(84,411);x.bezierCurveTo(406,450,472,320,237,260);x.bezierCurveTo(10,200,134,40,357,118);x.stroke();
    x.fillStyle='#ffe56b';x.beginPath();x.moveTo(285,67);x.lineTo(432,160);x.lineTo(327,159);x.fill();
    x.fillStyle='#451c07';x.fillRect(340,115,16,16);
  }},
  'vot-gach-bong': { rim: '#2f5d8c', grip: '#e6d8ba', draw: x => tilePattern(x) },
  'vot-den-long': { rim: '#e0a63a', grip: '#b3201c', glow: .22, draw(x) {
    fill(x, ramp(x, [[0, '#8e0f14'], [1, '#c4231d']]));
    x.strokeStyle = 'rgba(255,205,96,.35)'; x.lineWidth = 3; for (let r = 70; r < 400; r += 66) { x.beginPath(); x.arc(256, 540, r + 60, Math.PI, TAU); x.stroke(); }
    lantern(x, 256, 250, 74); lantern(x, 128, 190, 42); lantern(x, 386, 180, 46); lantern(x, 158, 366, 40); lantern(x, 362, 372, 44);
    x.fillStyle = '#ffe08a'; seed = 7; for (let i = 0; i < 26; i++) { x.beginPath(); x.arc(rnd() * S, rnd() * S, 2 + rnd() * 4, 0, TAU); x.fill(); } } },
  'vot-la-dua': { rim: '#1f7a45', grip: '#23693f', draw(x) {
    fill(x, ramp(x, [[0, '#dff5df'], [1, '#bfe8c6']]));
    [[70, 250, 230, -.9, '#2f9a58'], [440, 250, 230, .9, '#247f48'], [256, 230, 220, 0, '#46b56d'], [120, 470, 230, -.35, '#1f7a45'], [396, 470, 230, .35, '#3aa662'], [256, 520, 220, .02, '#2a8a4f'], [250, 60, 150, 2.7, '#1f7a45']].forEach(a => leaf(x, ...a)); } },
  'vot-guong-bac': { rim: '#aab4c0', grip: '#8d97a5', metal: .2, rough: .2, glow: .5, draw(x) {
    fill(x, ramp(x, [[0, '#9aa7b5'], [.2, '#eef3f8'], [.34, '#b7c3cf'], [.5, '#fbfdff'], [.62, '#c3ced9'], [.8, '#8f9dac'], [1, '#e4ebf2']], S, S));
    x.fillStyle = 'rgba(255,255,255,.75)'; x.beginPath(); x.moveTo(60, 330); x.lineTo(330, 60); x.lineTo(372, 60); x.lineTo(60, 372); x.fill(); } },
  'vot-song-dien': { rim: '#2fe3ff', grip: '#4a2a86', rimGlow: .75, glow: .6, draw(x) {
    fill(x, ramp(x, [[0, '#0b1238'], [1, '#1a1150']]));
    bolt(x, [[60, 250], [150, 220], [186, 300], [250, 130], [282, 370], [340, 190], [372, 268], [456, 236]], '#27d3ff', 11);
    bolt(x, [[110, 110], [180, 140], [210, 92], [300, 112]], '#ff4fd8', 6); bolt(x, [[190, 440], [250, 410], [300, 452], [390, 400]], '#ff4fd8', 6); bolt(x, [[80, 380], [130, 350], [150, 392]], '#27d3ff', 5); } },
  'vot-dai-ngan-ha': { rim: '#5a3aa8', grip: '#33206e', glow: .45, draw(x) {
    const g = x.createRadialGradient(256, 256, 10, 256, 256, 290); g.addColorStop(0, '#6a4bd0'); g.addColorStop(.45, '#2d2380'); g.addColorStop(1, '#0d0b33'); fill(x, g);
    x.save(); x.translate(256, 256); x.rotate(-.45); x.scale(1, .5); seed = 11;
    for (let i = 0; i < 1500; i++) { const t = rnd() * 4.2, arm = i % 2 * Math.PI, r = 22 + t * 52 + (rnd() - .5) * 34, a = t * 1.35 + arm + (rnd() - .5) * .3; x.globalAlpha = .75 - t * .13; x.fillStyle = ['#ffd9f4', '#c08bff', '#79c4ff', '#ff9ede'][i % 4]; x.beginPath(); x.arc(Math.cos(a) * r, Math.sin(a) * r, 2 + rnd() * 6, 0, TAU); x.fill(); }
    x.globalAlpha = 1; const c = x.createRadialGradient(0, 0, 0, 0, 0, 62); c.addColorStop(0, '#fffbe8'); c.addColorStop(.4, '#ffd0ec'); c.addColorStop(1, 'rgba(200,120,255,0)'); x.fillStyle = c; x.beginPath(); x.arc(0, 0, 62, 0, TAU); x.fill(); x.restore();
    x.fillStyle = '#fff'; for (let i = 0; i < 90; i++) { x.beginPath(); x.arc(rnd() * S, rnd() * S, 1 + rnd() * 2.6, 0, TAU); x.fill(); } } },
  // Vợt theo mùa: hình thật nằm ở items/<mã>.webp, nét vẽ ở đây là dự phòng khi ảnh chưa tải được.
  'vot-keo-gay': { rim: '#c8303a', grip: '#4f8f5a', glow: .34, own: true, draw(x) {
    fill(x, '#fbf4ea'); x.save(); x.translate(256, 256); x.rotate(-.42); for (let y = -420; y < 420; y += 118) { x.fillStyle = '#cf3a3c'; x.fillRect(-420, y, 840, 52); x.fillStyle = '#4f9a5e'; x.fillRect(-420, y + 80, 840, 9); } x.restore(); } },
  'vot-suong-nui': { rim: '#6f8ba3', grip: '#d3d7db', glow: .34, own: true, draw(x) {
    fill(x, '#eef2f5'); [['#c3d0da', 300], ['#a5b8c6', 360], ['#8aa1b3', 420]].forEach(([m, y], i) => { x.fillStyle = m; x.beginPath(); x.moveTo(0, S); x.lineTo(0, y); x.quadraticCurveTo(140 + i * 90, y - 130, 300 + i * 40, y - 10); x.quadraticCurveTo(420, y - 70, S, y - 30); x.lineTo(S, S); x.fill(); }); } },
  // Vợt Cánh Mai: mặt vẽ riêng items/mat/vot-li-xi.webp, trải theo hệ chung của portrait-paddle.mjs (matVe), cán ở hướng -50 độ.
  'vot-li-xi': { rim: '#c9653f', grip: '#a65f45', glow: .34, mat: true, draw(x) { fill(x, '#cf6a43'); x.fillStyle = '#f5e7c7'; x.beginPath(); x.moveTo(0, 0); x.lineTo(S, 0); x.lineTo(S, 60); x.quadraticCurveTo(320, 260, 0, 330); x.fill(); } },
  'vot-canh-buom': { rim: '#9aac84', grip: '#94a47c', glow: .34, own: true, draw(x) { fill(x, '#e2e7d3'); } },
  'vot-dua-hau': { rim: '#3d5f45', grip: '#41634a', glow: .34, own: true, draw(x) { fill(x, '#f7efe4'); } },
  'vot-den-ong-sao': { rim: '#988f8b', grip: '#43536b', glow: .34, own: true, draw(x) { fill(x, '#46536a'); } },
  'vot-bi-ngo': { rim: '#3a3b40', grip: '#36373b', glow: .34, own: true, draw(x) { fill(x, '#c0694a'); } },
  // Vợt World Tour (do-tour.mjs)
  'vot-binh-minh-ho-tay': { rim: '#8aa68a', grip: '#efe9da', glow: .34, own: true, draw(x) { fill(x, '#f6f1e4'); } },
  'vot-su-tu-bien': { rim: '#b3bcc0', grip: '#6f9f8b', glow: .34, own: true, draw(x) { fill(x, '#cfe5da'); } },
  'vot-anh-kim-paris': { rim: '#a08d84', grip: '#80606d', glow: .34, own: true, draw(x) { fill(x, '#dba6aa'); } },
  'vot-world-tour': { rim: '#8ba3bf', grip: '#2f4664', glow: .34, own: true, draw(x) { fill(x, '#38506f'); } },
  'vot-bon-mua': { rim: '#dcb387', grip: '#dcb387', glow: .34, own: true, draw(x) { fill(x, '#f8f0dd'); } },
  'vot-ban-do-sao': { rim: '#8d7fa0', grip: '#544f77', glow: .34, own: true, draw(x) { fill(x, '#504c72'); } },
  // Năm vợt đặc biệt mới (vot-dac-biet.mjs)
  'vot-legend': { rim: '#c39d54', grip: '#3b3c3d', glow: .34, own: true, draw(x) { fill(x, '#2d2f2f'); } },
  'vot-phuong-hoang': { rim: '#8f353c', grip: '#973b3d', glow: .34, own: true, draw(x) { fill(x, '#ece8dc'); } },
  'vot-thu-khoa': { rim: '#6c8299', grip: '#5a7189', glow: .34, own: true, draw(x) { fill(x, '#475a6c'); } },
  'vot-ba-muoi-ngay': { rim: '#8c5d3f', grip: '#94623f', glow: .34, own: true, draw(x) { fill(x, '#efe4cf'); } },
  'vot-trang-luoi': { rim: '#9aa3a8', grip: '#a3abaf', glow: .34, own: true, draw(x) { fill(x, '#e8ecf0'); } },
  'vot-vo-dich': { rim: '#e9e2d4', grip: '#2f3b52', glow: .34, own: true, draw(x) { fill(x, '#2c3a54'); } },
  'vot-muc': { rim: '#3a3a3c', grip: '#3d3d3f', glow: .34, own: true, draw(x) { fill(x, '#f3efe2'); } },
  'vot-dem-nguoc': { rim: '#d9b263', grip: '#27305c', rimGlow: .25, glow: .5, metal: .1, own: true, draw(x) {
    fill(x, ramp(x, [[0, '#1b2350'], [1, '#141a3a']])); x.strokeStyle = '#e3c077'; x.lineWidth = 16; x.beginPath(); x.arc(256, 270, 150, 0, TAU); x.stroke();
    x.lineWidth = 8; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; x.beginPath(); x.moveTo(256 + Math.cos(a) * 112, 270 + Math.sin(a) * 112); x.lineTo(256 + Math.cos(a) * 132, 270 + Math.sin(a) * 132); x.stroke(); }
    x.lineCap = 'round'; x.lineWidth = 13; x.beginPath(); x.moveTo(256, 270); x.lineTo(256, 168); x.moveTo(256, 270); x.lineTo(224, 200); x.stroke(); } },
};
const paddleMats = new Map();
// Lấy mặt vợt từ tranh gốc. Dùng nét vẽ dự phòng nếu tải ảnh thất bại.
const faceCell = {
  'vot-gach-bong':0,'vot-den-long':1,'vot-la-dua':2,'vot-guong-bac':3,'vot-song-dien':4,'vot-dai-ngan-ha':5,
  'vot-kem-cam':6,'vot-hong-hac':7,'vot-carbon-tho':8,'vot-kevlar-da-lop':9,'vot-kham-xa-cu':10,'vot-rong-vang':11};
let faceSheet;
function paddleLook(id) {
  if (paddleMats.has(id)) return paddleMats.get(id);
  const p = PADDLES[id], cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d'); p.draw(x);
  const map = new T.CanvasTexture(cv); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8; map.center.set(.5, .5); map.rotation = -Math.PI / 2; // đầu vợt là phía trên của hình
  const cell=faceCell[id];
  if(cell!==undefined){
    if(!faceSheet){
      faceSheet=new Image();
      faceSheet.src=new URL('./shop/mon-1.webp',import.meta.url).href;
    }
    faceSheet.decode().then(()=>{
      x.save();x.translate(256,256);x.scale(512/108,512/137);x.rotate(-.54);
      x.drawImage(faceSheet,-(cell%4*256+140),-(Math.floor(cell/4)*256+90));
      x.restore();map.needsUpdate=true;
    }).catch(()=>{ /* giữ nét vẽ dự phòng */ });
  }
  if (p.own) { // cùng phép cắt với ô của mon-1.webp, đo trong khung gearCut của portrait-paddle.mjs
    const k = 300 / 256, sheet = new Image(); sheet.src = new URL('./items/' + id + '.webp', import.meta.url).href;
    sheet.decode().then(() => { x.save(); x.translate(256, 256); x.scale(512 / 108 / k, 512 / 137 / k); x.rotate(-.54); x.drawImage(sheet, -(73 + 140 * k), -(6 + 90 * k)); x.restore(); map.needsUpdate = true; }).catch(() => { /* giữ nét vẽ dự phòng */ });
  }
  if (p.mat) { const im = new Image(); im.src = new URL('./items/mat/' + id + '.webp', import.meta.url).href; im.decode().then(() => { x.save(); x.translate(256, 256); x.scale(1.76, 1.20); x.rotate(140 * Math.PI / 180); x.drawImage(im, -256, -256); x.restore(); map.needsUpdate = true; }).catch(() => { /* giữ nét vẽ dự phòng */ }); }
  const mk = (color, glow) => new T.MeshStandardMaterial({ color, roughness: .5, emissive: glow ? color : 0, emissiveIntensity: glow || 0 });
  const face = new T.MeshStandardMaterial({ map, roughness: p.rough ?? .45, metalness: p.metal || 0, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: p.glow || .3 }); // tự sáng nhẹ để họa tiết đọc được khi mặt vợt khuất đèn
  const rim = mk(p.rim, p.rimGlow), out = { face: [rim, face, face], rim, grip: mk(p.grip) };
  paddleMats.set(id, out); return out;
}
// Viền vợt sáng khi Dấu ấn đang bật (dau-an-fx.mjs). k từ 0 tới 1, 0 là như cũ.
export function vienVot(id, k) { const m = paddleMats.get(id)?.rim, p = PADDLES[id]; if (!m) return; m.emissive.set(k || p.rimGlow ? p.rim : 0); m.emissiveIntensity = (p.rimGlow || 0) + k * 1.1; }
function wearPaddle(c, id, base) {
  const fg = c.padG.userData.face, [face, rim] = fg.children, handle = fg.parent.children.find(o => o.isMesh), look = id && PADDLES[id] ? paddleLook(id) : c.dress8?.vot || null; // dress8.vot: vợt Basic của nhân vật (bo-goc.mjs)
  face.material = look ? look.face : c.dress8?.pm || base.pad;
  rim.material = look ? look.rim : base.grip; handle.material = look ? look.grip : base.grip;
}

// ================= Đo nhân vật ở tư thế gốc (mét, chân ở y = 0, mặt nhìn +z, trái là +x) =================
const measured = new WeakMap();
export function restCloud(c) {
  if (measured.has(c)) return measured.get(c);
  const keep = c.order.map(b => b.quaternion.clone()), hips = c.B.Hips.position.clone();
  for (const b of c.order) b.quaternion.copy(b.userData.restQ);
  c.B.Hips.position.copy(c.hipsRest).applyMatrix4(c.hipsParentInv);
  c.wrap.updateMatrixWorld(true);
  const toChar = new T.Matrix4().makeScale(...c.wrap.scale.toArray()).multiply(c.wrap.matrixWorld.clone().invert());
  const meshes = c.meshes.map(sk => {
    const n = sk.geometry.attributes.position.count, p = new Float32Array(n * 3), v = new V();
    const M = toChar.clone().multiply(sk.matrixWorld);
    for (let i = 0; i < n; i++) {
      sk.getVertexPosition(i, v).applyMatrix4(M); v.toArray(p, i * 3);
    }
    return { sk, p };
  });
  // Đường về cho mũ: từ toạ độ nhân vật vào xương đầu, và vào lưới đầu (điểm gắn trọn vào xương đầu).
  const dau = meshes.find(m => [].concat(m.sk.userData.pbr)[0]?.name === 'dau'), vaoXuongDau = toChar.clone().multiply(c.B.Head.matrixWorld).invert(); let veDau;
  if (dau) { const { sk } = dau, bi = sk.skeleton.bones.indexOf(c.B.Head); veDau = toChar.clone().multiply(sk.matrixWorld).multiply(sk.bindMatrixInverse).multiply(c.B.Head.matrixWorld).multiply(sk.skeleton.boneInverses[bi]).multiply(sk.bindMatrix).invert(); }
  c.order.forEach((b, i) => b.quaternion.copy(keep[i])); c.B.Hips.position.copy(hips); c.wrap.updateMatrixWorld(true);
  const out = { meshes, dau, vaoXuongDau, veDau }; measured.set(c, out); return out;
}

// ================= GIÀY: tô lại điểm ảnh vùng giày theo vị trí 3D trên bàn chân =================
// sole = mép đế, heel/toe = cổ giày ở gót và mũi (phần của chiều cao nhân vật).
// vo = giày sẫm đi với vớ trắng: điểm trắng ở cổ giày là vớ, không tô; toi = giày gần đen, lưỡi gà nhận theo độ tối thay vì theo màu; luoi = giày trắng, từ chỗ này ra mũi là lưỡi gà.
// soc = từ độ cao này trở lên, màu nằm sát cổ chân là sọc vớ của Bộ Basic, không phải lưỡi gà.
// mang = độ sáng của mảng màu có sẵn trên thân giày trắng: chia bớt để thay giày không còn in hình mảng cũ (gót và hai gợn sóng của Mr.Pick).
export const FEET = {
  moon: { sole: .018, heel: .075, toe: .055 }, truu: { sole: .018, heel: .07, toe: .055 }, lyn: { sole: .02, heel: .075, toe: .06, soc: .088 }, su: { sole: .026, heel: .085, toe: .065 },
  ian: { sole: .016, heel: .06, toe: .05 }, kens: { sole: .018, heel: .07, toe: .055 }, minh: { sole: .018, heel: .07, toe: .055 }, lan: { sole: .018, heel: .07, toe: .055 }, camille: { sole: .018, heel: .062, toe: .054 }, mrpick: { sole: .020, heel: .072, toe: .055, mang: .36 },
  serene: { sole: .019, heel: .066, toe: .056, luoi: .42 }, ren: { sole: .018, heel: .078, toe: .060, vo: 1 }, marcus: { sole: .020, heel: .080, toe: .060, vo: 1, toi: 1 }, luiza: { sole: .018, heel: .078, toe: .060, vo: 1 },
};
let tile; const tileAt = (u, v) => { if (!tile) { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d', { willReadFrequently: true }); tilePattern(x, 64, 128); tile = x.getImageData(0, 0, 128, 128).data; } const p = (((v % 1 + 1) % 1 * 128 | 0) * 128 + ((u % 1 + 1) % 1 * 128 | 0)) * 4; return [tile[p], tile[p + 1], tile[p + 2]]; };
const CLOUDS = [[.1, .5, 1], [.32, .75, -1], [.5, .35, 1], [.72, .6, -1], [.86, .3, 1], [.2, .25, -1], [.6, .9, 1], [.42, .3, -1], [.9, .75, -1], [.05, .9, 1]];
const phuSi = (p, nen, dam, nhat) => { const song = .34 + .07 * Math.sin(p.z * 24) + .03 * Math.sin(p.z * 51), nui = .86 - Math.abs(p.z - .46) * 2.4; if (p.z < .13 || p.top > .74 && p.z > .34 && p.z < .7) return dam; if (p.z > .2 && p.z < .74) { if (p.height < song) return p.height > song - .05 ? [250, 250, 250] : dam; if (p.height < nui) return p.height > nui - .16 ? [252, 252, 252] : nhat; } return nen; };
// Sương Núi, theo hình món: thân xanh nhạt, mũi và viền chân ốp xanh vừa, gót, cổ và lưỡi gà xanh đậm, má giày một ngọn núi lớn và một ngọn nhỏ tan dần thành sương.
const pha = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), em = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const nuiSuong = p => {
  if (p.co) return p.z < .3 ? [66, 94, 127] : [96, 127, 157]; // mép cổ và lưỡi gà nhô trên thân giày
  const gon = .030 * Math.sin(p.z * 57) + .018 * Math.sin(p.z * 131 + 1) + .010 * Math.sin(p.z * 263 + 2); let m = [178, 203, 228];
  for (const [giua, dinh, trai, phai, mau, k] of [[.335, .74, 4.2, 3.2, [126, 156, 183], .9], [.505, .98, 4.0, 4.6, [60, 92, 128], 1]]) { const d = p.z - giua, song = dinh - Math.abs(d) * (d < 0 ? trai : phai) + gon * em(0, .05, Math.abs(d)); m = pha(m, pha(mau, [184, 207, 229], em(0, .62, song - p.height) ** .8), k * em(-.02, .02, song - p.height)); }
  const mui = .80 - .05 * em(0, .8, p.height); m = pha(m, [118, 149, 178], em(mui - .012, mui + .012, p.z)); m = pha(m, [118, 149, 178], .92 * (1 - em(.13, .18, p.height)) * em(.16, .20, p.z));
  m = pha(m, [62, 90, 123], .75 * (1 - em(.004, .014, Math.abs(p.z - mui))));  // đường may mũi
  m = pha(m, [66, 94, 127], 1 - em(.135, .165, p.z)); m = pha(m, [96, 127, 157], em(.72, .78, p.top) * em(.34, .38, p.z) * (1 - em(.68, .72, p.z)));
  return pha([240, 238, 230], m, em(1.0, 1.10, p.y));
};
// Cánh Mai: mũi, gót và hai quai chéo màu gạch, thân kem, vệt vàng trên má; bông mai cài bên ngoài.
const maiGiay = p => {
  const GACH = [205, 98, 60], KEM = [250, 239, 214], VANG = [222, 166, 74], TIA = [255, 207, 36], q = (z, u) => Math.hypot((p.z - z) * 1.25, (p.up - u) * .62);
  if (p.side > 0 && p.z > .3 && p.z < .72) { const dz = (p.z - .50) * 1.25, du = (p.up - .72) * .62, r = Math.hypot(dz, du), a = Math.atan2(du, dz); if (r < .020) return [232, 120, 40]; if (r < .070 + .022 * Math.cos(a * 5 + 1.57)) return TIA; if (r < .084 + .022 * Math.cos(a * 5 + 1.57)) return [176, 98, 30]; }
  if (p.z > .80) return p.z < .825 ? VANG : GACH; if (p.z < .14) return p.z > .118 ? VANG : GACH; if (p.top > .72 && p.z > .30 && p.z < .74 && p.up > 1.18) return KEM;
  for (const c of [.40 + (p.up - .7) * .26, .66 - (p.up - .7) * .26]) { const d = Math.abs(p.z - c); if (d < .052) return GACH; if (d < .066) return VANG; }
  if (p.up < .26 + .05 * Math.sin(p.z * 13)) return GACH; if (p.up < .32 + .05 * Math.sin(p.z * 13)) return VANG; return KEM;
};
export const SHOES = {
  'giay-xo-thom': {sole:()=>[153,103,64],upper:p=>p.top>.68?[255,240,207]:[136,182,146]},
  'giay-hoang-hon': {sole:()=>[255,251,247],upper:p=>[255,82+100*p.z,85+50*p.z]},
  'giay-carbon-den': {sole:()=>[22,22,29],upper:p=>p.z>.84?[201,247,45]:[34,35,44]},
  'giay-vang-kim': {sole:()=>[235,170,38],upper:p=>p.up<.35||p.z<.25?[255,201,74]:[255,250,237]},
  // Bộ vô địch: thân ngà, sóng và núi Phú Sĩ ở má ngoài, gót và đế sẫm.
  'giay-vo-dich': { sole: p => p.y < .45 ? [43, 56, 80] : [246, 241, 232], upper: p => phuSi(p, [241, 236, 226], [47, 61, 88], [128, 148, 182]) },
  'giay-muc': { sole: p => p.y < .45 ? [44, 44, 46] : [248, 246, 240], upper: p => phuSi(p, [246, 243, 235], [52, 52, 54], [158, 156, 152]) },
  'giay-suong-nui': { sole: p => pha([54, 81, 113], [240, 238, 230], em(.40, .50, p.y)), upper: p => nuiSuong(p) },
  'giay-canh-mai': { sole: p => p.y < .42 ? [198, 92, 56] : [247, 233, 203], upper: p => maiGiay(p) },
  'giay-trang-tinh': { sole: () => [236, 239, 244], upper: () => [252, 252, 252] },
  'giay-de-neon': { sole: p => p.z > .82 || p.y < .3 ? [255, 74, 148] : [190, 240, 40], upper: p => p.top > .7 && p.z > .3 && p.z < .72 ? [196, 244, 52] : p.z < .1 || Math.abs(p.up - .5 - .35 * Math.sin(p.z * 9)) < .05 ? [255, 74, 148] : [38, 45, 84] },
  'giay-gach-bong': { sole: () => [47, 93, 140], upper: p => p.top > .72 && p.z > .3 ? [240, 230, 205] : tileAt(p.arc * 3.2, p.height * 1.15) },
  'giay-may-trang': { sole: () => [246, 250, 255], upper: p => { for (const [z, y, s] of CLOUDS) for (const [a, b, r] of [[0, 0, .075], [.07, .05, .06], [-.07, .03, .055]]) if (Math.hypot(p.arc - s * (z + a), (p.height - y - b) * .55) < r) return [255, 255, 255]; return [122, 190, 236]; } },
};
const footData = new WeakMap();
function footTexels(c, L, H) {
  if (footData.has(c)) return footData.get(c);
  const m = restCloud(c).meshes.find(x => x.sk === L.sk), g = L.sk.geometry, uv = g.attributes.uv, ix = g.index, F = FEET[c.key], W = L.W, HH = L.H, p = m.p;
  const top = Math.max(F.heel, F.toe) * H + .066 * H, box = { 1: [9, -9, 9, -9], '-1': [9, -9, 9, -9] };
  for (let i = 0; i < p.length / 3; i++) if (p[i * 3 + 1] < F.sole * H) { const s = p[i * 3] > 0 ? 1 : -1, b = box[s]; b[0] = Math.min(b[0], p[i * 3]); b[1] = Math.max(b[1], p[i * 3]); b[2] = Math.min(b[2], p[i * 3 + 2]); b[3] = Math.max(b[3], p[i * 3 + 2]); }
  // Cổ chân ngay trên giày: điểm nằm hẳn ngoài vòng này mà nhô khỏi thân giày là lưỡi gà hoặc mép cổ giày, không phải vớ.
  const vongChan = {}; for (const s of [1, -1]) { const b = [9, -9, 9, -9]; for (let i = 0; i < p.length / 3; i++) { const y = p[i * 3 + 1] / H; if (p[i * 3] * s <= 0 || y < F.heel + .066 || y > F.heel + .086) continue; b[0] = Math.min(b[0], p[i * 3]); b[1] = Math.max(b[1], p[i * 3]); b[2] = Math.min(b[2], p[i * 3 + 2]); b[3] = Math.max(b[3], p[i * 3 + 2]); } vongChan[s] = b; }
  const ngoaiChan = (x, z, s) => { const b = vongChan[s]; return b[1] > b[0] && Math.hypot((x - (b[0] + b[1]) / 2) / ((b[1] - b[0]) / 2), (z - (b[2] + b[3]) / 2) / ((b[3] - b[2]) / 2)) > 1.10; };
  const seen = new Uint8Array(W * HH), out = [], cho = new Map(), n = ix ? ix.count : uv.count, wrap = v => v - Math.floor(v);
  for (let t = 0; t < n; t += 3) {
    const q = [0, 1, 2].map(k => ix ? ix.getX(t + k) : t + k); if (q.every(i => p[i * 3 + 1] > top)) continue;
    const X = q.map(i => wrap(uv.getX(i)) * W), Y = q.map(i => wrap(uv.getY(i)) * HH), D = (Y[1] - Y[2]) * (X[0] - X[2]) + (X[2] - X[1]) * (Y[0] - Y[2]); if (Math.abs(D) < 1e-6) continue;
    for (let y = Math.max(0, Math.floor(Math.min(...Y)) - 1); y <= Math.min(HH - 1, Math.max(...Y) + 1); y++) for (let x = Math.max(0, Math.floor(Math.min(...X)) - 1); x <= Math.min(W - 1, Math.max(...X) + 1); x++) {
      let a = ((Y[1] - Y[2]) * (x + .5 - X[2]) + (X[2] - X[1]) * (y + .5 - Y[2])) / D, b = ((Y[2] - Y[0]) * (x + .5 - X[2]) + (X[0] - X[2]) * (y + .5 - Y[2])) / D, d = 1 - a - b;
      const e = 1.2 / Math.sqrt(Math.abs(D) + 1); if (a < -e || b < -e || d < -e) continue;
      const i = y * W + x; if (seen[i]) continue;
      const P = k => a * p[q[0] * 3 + k] + b * p[q[1] * 3 + k] + d * p[q[2] * 3 + k], px = P(0), py = P(1), pz = P(2), s = px > 0 ? 1 : -1, B = box[s], zn = clamp((pz - B[2]) / (B[3] - B[2]), 0, 1), half = (B[1] - B[0]) / 2, dx = (px - (B[0] + B[1]) / 2) / half;
      const cut = (F.heel + (F.toe - F.heel) * T.MathUtils.smoothstep(zn, .4, .9)) * H, nho = py > cut && py < cut + .064 * H && ngoaiChan(px, pz, s); let tho = false; if (py > cut) { // lưỡi gà và mép cổ giày nhô cao hơn: chỉ nhận chỗ đang mang màu giày cũ, không đụng vớ trắng hay da
        const mau = () => { if (py > cut + .045 * H || zn < .12 || zn > .8) return false; if (F.soc && py > F.soc * H && !ngoaiChan(px, pz, s)) return false; const [r, g, b] = [0, 1, 2].map(k => L.src.data[i * 4 + k]), hi = Math.max(r, g, b), lo = Math.min(r, g, b), d = hi - lo; if (F.toi && hi < 120 || F.luoi && zn > F.luoi && py < .088 * H) return true; if (d < hi * (hi === r ? .22 : .08)) return false;
          const hue = hi === r ? ((g - b) / d + 6) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4; return !(hue > .12 && hue < .85 && d / hi < .68); };
        if (!mau()) { if (!nho) continue; tho = true; } }
      else if (F.vo && py > .04 * H && Math.min(L.src.data[i * 4], L.src.data[i * 4 + 1], L.src.data[i * 4 + 2]) > 140) continue; // tho: nhận theo hình dáng, có thể lẫn vớ gốc nên chỉ tô khi đang mang vớ phủ ngoài
      const lot = py <= cut && L.zone[i] !== 3; if (lot && cho.has(i)) continue; if (!lot) seen[i] = 1;
      const sole = py < F.sole * H, side = clamp((py - F.sole * H) / (.05 * H), 0, 1);
      // Trải từ giữa gót sang hai bên theo cung tròn, nối tiếp dọc thân giày.
      // Ở gót, dùng chiều cao thật để họa tiết không bị kéo xiên theo mu giày.
      const radius = .18, across = dx * s, crown = 1 - Math.min(1, Math.abs(dx));
      const arc = zn < radius ? radius * Math.atan2(across * radius, radius - zn)
        : Math.sign(across) * (zn + radius * (Math.PI / 2 - 1));
      const height = side + crown * .6 * T.MathUtils.smoothstep(zn, .12, .36);
      const diem = { arc, height, i, sole, y: py / (F.sole * H), z: zn, top: 1 - Math.min(1, Math.abs(dx)), up: sole ? 0 : side + (1 - Math.min(1, Math.abs(dx))) * .6, side: dx * s > 0 ? 1 : -1, co: py > cut, tho }; if (lot) cho.set(i, diem); else out.push(diem);
    }
  }
  // Điểm lấm tấm giữa thân giày mà ảnh gốc xếp nhầm sang vớ hay da: phần lớn điểm quanh nó là giày thì cũng là giày. Mép thẳng giáp vớ chỉ có ba trong tám nên không bị lấn.
  for (let v = 0; v < 10; v++) { const moi = []; for (const [i, d] of cho) { if (seen[i]) { cho.delete(i); continue; } let k = 0; for (const j of [-1, 1, -W, W, -W - 1, -W + 1, W - 1, W + 1]) k += seen[i + j] ? 1 : 0; if (k >= 5) moi.push(d); } if (!moi.length) break; for (const d of moi) { seen[d.i] = 1; cho.delete(d.i); out.push(d); } }
  // Cụm nhỏ còn sót nằm lọt trong giày cũng là giày; mảng vớ thật lớn hơn nhiều.
  const nho = W * HH * .0004; for (const [i0] of cho) { if (!cho.has(i0) || seen[i0]) continue; const cum = [i0]; let giap = 0; seen[i0] = 2; for (let n = 0; n < cum.length; n++) for (const j of [-1, 1, -W, W]) { const k = cum[n] + j; if (seen[k] === 1) giap++; else if (!seen[k] && cho.has(k)) { seen[k] = 2; cum.push(k); } } if (cum.length < nho && giap > cum.length ** .5) for (const i of cum) out.push(cho.get(i)); }
  const s = L.src.data, bot = i => { if (!F.mang) return 1; const a = Math.max(s[i * 4], s[i * 4 + 1], s[i * 4 + 2]), b = Math.min(s[i * 4], s[i * 4 + 1], s[i * 4 + 2]), f = clamp((a - b) / (a || 1) / .56, 0, 1); return 1 - f + f * F.mang; }, lum = i => (s[i * 4] * .3 + s[i * 4 + 1] * .59 + s[i * 4 + 2] * .11) / 255 / bot(i), // Giày gốc có mảng màu (mũi đỏ, gót xanh…): mỗi mảng so sáng tối với chính nó, để giày mới không còn hằn mảng cũ.
  nhom = p => { const a = Math.max(s[p.i * 4], s[p.i * 4 + 1], s[p.i * 4 + 2]), b = Math.min(s[p.i * 4], s[p.i * 4 + 1], s[p.i * 4 + 2]); return (p.sole ? 1 : 0) + (a - b > a * .24 ? 2 : a < 96 ? 4 : 0); }, tap = {};
  for (const p of out) (tap[p.n = nhom(p)] ??= []).push(lum(p.i)); const base = {}; for (const k in tap) { const a = tap[k].sort((x, y) => x - y); base[k] = a[a.length * .6 | 0] || .6; }
  for (const p of out) { p.k = clamp(Math.pow(lum(p.i) / base[p.n], p.n > 1 ? .42 : .6), p.n > 3 ? .8 : .5, 1.1); delete p.n; }
  footData.set(c, out); return out;
}
function paintShoes(c, L, id, H, data, dim = 1) {
  const look = SHOES[id]; for (const p of footTexels(c, L, H)) { if (p.tho && !c.mangVo) continue; const col = (p.sole ? look.sole : look.upper)(p), q = p.i * 4; for (let k = 0; k < 3; k++) data[q + k] = col[k] * p.k * dim; }
}

// ================= Ghép vào nhân vật =================
export function createDresser({ grad, base, heights, look }) {
  const worn = new WeakMap(); // nhân vật -> việc cần gỡ
  function strip(c) { const w = worn.get(c); if (!w) return; worn.delete(c); w.forEach(f => f()); }
  // items: {ô: mã} đã được kiểm quyền. Gọi sau khi áo quần (neon-v2) đã mặc xong.
  function dress(c, items) {
    strip(c); const undo = [], H = heights[c.key]; worn.set(c, undo);
    wearPaddle(c, items.vot, base); undo.push(() => wearPaddle(c, null, base));
    if(items.can){
      const handle=c.padG.userData.face.parent.children.find(o=>o.isMesh), old=handle.material;
      const cv=document.createElement('canvas');cv.width=cv.height=128;
      const x=cv.getContext('2d');
      for(let i=0;i<128;i++){
        x.fillStyle=items.can==='quan-can-chanh'?'#d4ff23':'hsl('+i*2.8+',90%,60%)';x.fillRect(0,i,128,1);
      }
      x.fillStyle='#0005';for(let i=4;i<128;i+=12)for(let j=4;j<128;j+=12)x.fillRect(i,j,3,3);
      const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;
      const m=new T.MeshStandardMaterial({map});handle.material=m;
      undo.unshift(()=>{handle.material=old;map.dispose();m.dispose()});
    }
    function attach(bone, geometry, color, position){
      const m=new T.Mesh(geometry,new T.MeshToonMaterial({color,gradientMap:grad}));
      bone.updateWorldMatrix(true,false);
      const scale=H/bone.getWorldScale(new V()).x;
      m.scale.setScalar(scale);m.position.copy(position).multiplyScalar(scale);bone.add(m);
      undo.push(()=>{bone.remove(m);geometry.dispose();m.material.dispose()});return m;
    }
    if(items.tay)for(const side of ['Left','Right']){
      const arm=c.B[side+'ForeArm'],dir=c.B[side+'Hand'].position.clone().normalize();
      const band=attach(arm,new T.CylinderGeometry(.025,.026,.038,20),side==='Left'?0xff7059:0x31d4b3,new V());
      band.position.copy(c.B[side+'Hand'].position).multiplyScalar(.79);
      band.quaternion.setFromUnitVectors(new V(0,1,0),dir);
    }
    if (items.mu) { const thao = doiMu(c, items.mu, { H, grad, nghi: { ...restCloud(c), H } }); if (thao) undo.push(thao); }
    if (SHOES[items.giay]) {
      const L = look.prep(c); c.shoes8 = (o, dim) => paintShoes(c, L, items.giay, H, o, dim); undo.push(() => { c.shoes8 = null; look.repaint(c); }); look.repaint(c);
      if (items.giay === 'giay-canh-mai') { try { undo.push(giayMai(c, L.sk, FEET[c.key], grad)); } catch { /* không dựng được thì còn đôi giày tô màu */ } }
      // đang mặc bộ: vật liệu riêng của bộ dùng ảnh gốc, nên cần một ảnh gốc có giày mới
      const body = L.sk, mat = [].concat(body.material)[0];
      if (mat !== [].concat(body.userData.toon)[0] && mat !== [].concat(body.userData.pbr)[0]) {
        const mk = (src, dim, like) => { const cv = document.createElement('canvas'); cv.width = L.W; cv.height = L.H; const x = cv.getContext('2d'), d = new ImageData(new Uint8ClampedArray(src.data), L.W, L.H); c.shoes8(d.data, dim); x.putImageData(d, 0, 0); const t = new T.CanvasTexture(cv); for (const k of ['flipY', 'colorSpace', 'wrapS', 'wrapT']) t[k] = like[k]; t.anisotropy = 4; return t; };
        const map = mk(L.src, 1, L.mp), was = mat.map; mat.map = map; undo.push(() => { if (mat.map === map) mat.map = was; map.dispose(); });
      }
    }
  }
  return { dress, strip };
}
