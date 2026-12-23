// Đồ ngoại hình 3D trong trận: mặt vợt, giày, mũ, băng đô, kính.
// Chỉ đổi vật liệu và gắn thêm lưới vào xương đầu. Không đổi vị trí mặt vợt, xương, chỉ số hay vùng va chạm.
import * as T from 'three';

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
export const PADDLES = {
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
};
const paddleMats = new Map();
function paddleLook(id) {
  if (paddleMats.has(id)) return paddleMats.get(id);
  const p = PADDLES[id], cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d'); p.draw(x);
  const map = new T.CanvasTexture(cv); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8; map.center.set(.5, .5); map.rotation = -Math.PI / 2; // đầu vợt là phía trên của hình
  const mk = (color, glow) => new T.MeshStandardMaterial({ color, roughness: .5, emissive: glow ? color : 0, emissiveIntensity: glow || 0 });
  const face = new T.MeshStandardMaterial({ map, roughness: p.rough ?? .45, metalness: p.metal || 0, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: p.glow || .3 }); // tự sáng nhẹ để họa tiết đọc được khi mặt vợt khuất đèn
  const rim = mk(p.rim, p.rimGlow), out = { face: [rim, face, face], rim, grip: mk(p.grip) };
  paddleMats.set(id, out); return out;
}
function wearPaddle(c, id, base) {
  const fg = c.padG.userData.face, [face, rim] = fg.children, handle = fg.parent.children.find(o => o.isMesh), look = id && PADDLES[id] ? paddleLook(id) : null;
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
  const headKids = new Set(); c.B.Head.traverse(o => headKids.add(o));
  const meshes = c.meshes.map(sk => {
    const n = sk.geometry.attributes.position.count, p = new Float32Array(n * 3), main = new Int16Array(n), v = new V(), SI = sk.geometry.attributes.skinIndex, SW = sk.geometry.attributes.skinWeight;
    const M = toChar.clone().multiply(sk.matrixWorld);
    for (let i = 0; i < n; i++) {
      sk.getVertexPosition(i, v).applyMatrix4(M); v.toArray(p, i * 3);
      let best = 0, w = -1; for (let k = 0; k < 4; k++) if (SW.getComponent(i, k) > w) { w = SW.getComponent(i, k); best = SI.getComponent(i, k); } main[i] = best;
    }
    // ma trận đưa một điểm đã dựng về lại tọa độ gốc của lưới, theo xương chính
    const back = sk.skeleton.bones.map((b, i) => new T.Matrix4().multiplyMatrices(toChar.clone().multiply(b.matrixWorld), sk.skeleton.boneInverses[i]).multiply(sk.bindMatrix).invert());
    return { sk, p, main, back, head: sk.skeleton.bones.map(b => headKids.has(b)) };
  });
  const joint = c.B.Head.getWorldPosition(new V()).applyMatrix4(toChar);
  c.order.forEach((b, i) => b.quaternion.copy(keep[i])); c.B.Hips.position.copy(hips); c.wrap.updateMatrixWorld(true);
  const out = { meshes, joint }; measured.set(c, out); return out;
}

// ================= ĐẦU: vành theo góc quanh đầu, đo từ tóc và da =================
// Chỉnh riêng: rim = độ cao vành mũ, eye = độ cao mắt (phần của chiều cao nhân vật).
export const HEAD = {
  // band = độ cao băng đô (nhân vật có sẵn mũ hoặc visor thì băng nằm trên quai mũ, giữ nguyên lưỡi trai)
  // back / wide = giới hạn sau gáy và hai bên để đuôi tóc, tóc buộc không làm mũ phình ra
  moon: { rim: .905, eye: .858, band: .912, back: .055 }, truu: { rim: .953, eye: .91 }, lyn: { rim: .915, eye: .866, wide: .1 }, su: { rim: .905, eye: .846 },
  ian: { rim: .945, eye: .898 }, kens: { rim: .945, eye: .892 }, minh: { rim: .95, eye: .902, band: .955 }, lan: { rim: .937, eye: .884, band: .945 },
};
const N = 48;
const headData = new WeakMap();
export function headShape(c, H) {
  if (headData.has(c)) return headData.get(c);
  const { meshes, joint } = restCloud(c), pts = [], K = HEAD[c.key], rimY = K.rim * H, eyeY = K.eye * H;
  for (const m of meshes) for (let i = 0; i < m.main.length; i++) if (m.head[m.main[i]] && m.p[i * 3 + 1] > joint.y && m.p[i * 3 + 2] > joint.z - (K.back || 9) * H && Math.abs(m.p[i * 3]) < (K.wide || 9) * H) pts.push([m.p[i * 3], m.p[i * 3 + 1], m.p[i * 3 + 2]]);
  const q = (a, f) => a.sort((x, y) => x - y)[Math.min(a.length - 1, a.length * f | 0)] ?? 0;
  const slab = pts.filter(p => Math.abs(p[1] - rimY) < .02 * H), cx = 0;
  let cz = (q(slab.map(p => p[2]), .04) + q(slab.map(p => p[2]), .96)) / 2;
  const width = q(slab.map(p => Math.abs(p[0])), .97);
  cz = q(slab.filter(p => Math.abs(p[0]) > width * .8).map(p => p[2]), .5) || cz; // hai bên thái dương cho tâm vững hơn đuôi tóc
  // bán kính quanh đầu ở độ cao y; đuôi tóc và lưỡi trai có sẵn bị giới hạn theo trung vị
  function ring(y, half = .012 * H, cap = 1.14) {
    const r = new Float32Array(N);
    for (const p of pts) if (Math.abs(p[1] - y) < half) { const a = Math.atan2(p[0] - cx, p[2] - cz), i = (Math.round(a / TAU * N) + N) % N; r[i] = Math.max(r[i], Math.hypot(p[0] - cx, p[2] - cz)); }
    const known = [...r].filter(Boolean), med = q(known, .5);
    for (let i = 0; i < N; i++) if (!r[i]) { let a = 1, b = 1; while (a < N && !r[(i - a + N) % N]) a++; while (b < N && !r[(i + b) % N]) b++; r[i] = (r[(i - a + N) % N] * b + r[(i + b) % N] * a) / (a + b) || med; }
    let o = r.map(v => clamp(v, med * .82, med * cap));
    for (let k = 0; k < 2; k++) o = o.map((v, i) => Math.max(v * .5 + (o[(i + 1) % N] + o[(i + N - 1) % N]) * .25, v * .985));
    return o;
  }
  const rim = ring(rimY, .012 * H, 1.05), mean = rim.reduce((a, b) => a + b) / N;
  const top = q(pts.filter(p => Math.hypot(p[0] - cx, p[2] - cz) < mean * .4 && p[1] > rimY).map(p => p[1]), .8);
  const out = { pts, cx, cz, band: K.band, rimY, eyeY, ring, rim, mean, top, H }; headData.set(c, out); return out;
}
const at = (h, i, r, y) => { const a = i / N * TAU; return new V(h.cx + Math.sin(a) * r, y, h.cz + Math.cos(a) * r); };
// hàng điểm -> lưới mịn, mỗi ô một màu
function sheet(rows, color, closed = true) {
  const w = rows[0].length, P = [], I = [], C = [], col = new T.Color();
  rows.forEach(r => r.forEach(p => P.push(p.x, p.y, p.z)));
  for (let r = 0; r < rows.length - 1; r++) for (let j = 0; j < (closed ? w : w - 1); j++) {
    const a = r * w + j, b = r * w + (j + 1) % w, d = a + w, e = b + w; I.push(a, b, d, b, e, d);
    col.set(color(r, j)); for (let k = 0; k < 6; k++) C.push(col.r, col.g, col.b);
  }
  let g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  g = g.toNonIndexed(); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); return g;
}
const inkMat = new T.MeshBasicMaterial({ color: 0x2b2030, side: T.BackSide });
inkMat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed+=normalize(normal)*.0032;'); };
function part(g, grad, ink = true, extra = {}) {
  const m = new T.Mesh(g, new T.MeshToonMaterial({ vertexColors: true, gradientMap: grad, side: T.DoubleSide, ...extra })); m.castShadow = true; m.frustumCulled = false;
  if (ink) { const o = new T.Mesh(g, inkMat); o.frustumCulled = false; m.add(o); } return m;
}
const COLS = Array.from({ length: N }, (_, i) => i), front = i => Math.min(i, N - i) / N * 360; // độ lệch so với mặt trước
const dome = t => [Math.pow(Math.cos(t * Math.PI / 2), .62), Math.sin(t * Math.PI / 2)];
function crown(h, height, pad, color, flat = 0) {
  const R = 10, rows = [];
  for (let r = 0; r <= R; r++) { const t = r / R, [k, y] = dome(t), kk = flat ? Math.min(1, k * (1 + flat * t)) : k; rows.push(COLS.map(i => at(h, i, Math.max(.0005, (h.rim[i] + pad) * (r === R ? 0 : kk)), h.rimY + height * y))); }
  return sheet(rows, (r, i) => color(r / R, i));
}
const HATS = {
  'mu-luoi-trai'(h, grad) {
    const g = new T.Group(), navy = '#27386e', teal = '#23a9ad', lime = '#c6ee3c', height = h.top - h.rimY + .016 * h.H, pad = .008 * h.H;
    g.add(part(crown(h, height, pad, (t, i) => t < .72 && front(i) > 72 && front(i) < 150 ? teal : navy), grad));
    const b = new T.Mesh(new T.SphereGeometry(.0065 * h.H, 10, 8), new T.MeshToonMaterial({ color: teal, gradientMap: grad })); b.position.set(h.cx, h.rimY + height, h.cz); g.add(b);
    const J = 25, span = 74, R = 6, rows = [];
    for (let r = 0; r <= R; r++) rows.push(Array.from({ length: J }, (_, j) => {
      const deg = -span + j / (J - 1) * 2 * span, i = (Math.round(deg / 360 * N) + N) % N, u = deg / span, a = deg / 180 * Math.PI, r0 = h.rim[i] + pad * .8, L = .072 * h.H * Math.pow(Math.max(0, 1 - u * u), .55), k = r / R;
      return new V(h.cx + Math.sin(a) * r0 * (1 - .06 * k), h.rimY + .004 * h.H - (.01 * k * k + .014 * u * u * k) * h.H, h.cz + Math.cos(a) * r0 + L * k);
    }));
    g.add(part(sheet(rows, r => r < 4 ? navy : r < 5 ? teal : lime, false), grad)); return g;
  },
  'mu-bucket'(h, grad) {
    const g = new T.Group(), navy = '#2b3d78', teal = '#25b3b0', height = h.top - h.rimY + .014 * h.H, pad = .011 * h.H;
    g.add(part(crown(h, height * .94, pad, t => t < .28 ? teal : navy, .16), grad));
    const rows = []; for (let r = 0; r <= 4; r++) rows.push(COLS.map(i => at(h, i, h.rim[i] + pad + .042 * h.H * r / 4, h.rimY + (.004 - .017 * Math.pow(r / 4, 1.2)) * h.H)));
    g.add(part(sheet(rows, r => r === 3 ? teal : navy), grad));
    const s = .02 * h.H, i = 3, p = at(h, i, h.rim[i] + pad, h.rimY + height * .3), badge = new T.Group(), n = new V(Math.sin(i / N * TAU), 0, Math.cos(i / N * TAU));
    badge.position.copy(p); badge.quaternion.setFromUnitVectors(new V(0, 0, 1), n);
    const disc = new T.Mesh(new T.SphereGeometry(s, 16, 10), new T.MeshToonMaterial({ color: '#d8ee3a', gradientMap: grad })); disc.scale.z = .45; badge.add(disc, Object.assign(new T.Mesh(disc.geometry, inkMat), {})); badge.children[1].scale.z = .45;
    for (const [x, y] of [[0, 0], [.5, .1], [-.5, -.1], [.12, .5], [-.12, -.5]]) { const d = new T.Mesh(new T.CircleGeometry(s * .13, 8), new T.MeshBasicMaterial({ color: '#5b6a12' })); d.position.set(x * s, y * s, s * .46); badge.add(d); }
    g.add(badge); return g;
  },
  'bang-do-soc'(h, grad) {
    const g = new T.Group(), cols = ['#27386e', '#f5f3ea', '#25b3b0', '#f5f3ea', '#27386e'], hh = .034 * h.H, y0 = (h.band ?? h.rimY / h.H - .004) * h.H, rows = [];
    for (let r = 0; r <= 5; r++) { const y = y0 + hh * r / 5, ring = h.ring(y, .012 * h.H, 1.07); rows.push(COLS.map(i => at(h, i, (h.band ? ring[i] : Math.max(ring[i], h.rim[i] * .96)) + (.0045 + .003 * Math.sin(Math.PI * r / 5)) * h.H, y))); }
    g.add(part(sheet(rows, r => cols[r]), grad)); return g;
  },
};
const GLASSES = {
  'kinh-the-thao'(h, grad) {
    // Kính cong đều theo mặt trước (tính cả tóc mái), gọng thẳng về phía tai.
    const g = new T.Group(), teal = '#19a7a2', dark = '#1f3340', J = 33, w = .74 * h.mean, hh = .36 * h.mean, y0 = h.eyeY, curve = .62 / h.mean, lift = [];
    for (let k = -8; k <= 8; k++) { const x = w * k / 8; let z = -9; for (const p of h.pts) if (Math.abs(p[1] - y0) < hh * .5 && Math.abs(p[0] - h.cx - x) < w / 14 && p[2] > z) z = p[2]; lift.push(z + curve * x * x); }
    lift.sort((a, b) => a - b); const z0 = lift[14] + .003 * h.H; // bỏ hai điểm cao nhất: ngọn tóc lẻ
    const P = (x, y, o = 0) => new V(h.cx + x, y, z0 + o - curve * x * x), xs = Array.from({ length: J }, (_, j) => -w + j / (J - 1) * 2 * w), rows = [], bar = [];
    for (let r = 0; r <= 5; r++) rows.push(xs.map(x => { const u = Math.abs(x) / w, low = hh * (.52 - .42 * Math.exp(-u * u * 60) - .34 * u * u * u); return P(x, y0 + hh * .5 - (hh * .5 + low) * r / 5); }));
    const lens = ['#ffb347', '#ff9a4f', '#ff7d5c', '#f7647b', '#e0559b'];
    g.add(part(sheet(rows, r => lens[r], false), grad, true, { emissive: 0x552211, emissiveIntensity: .35 }));
    for (let r = 0; r <= 2; r++) bar.push(xs.map(x => P(x, y0 + hh * (.38 + .13 * r), .003 * h.H))); g.add(part(sheet(bar, () => teal, false), grad));
    for (const s of [-1, 1]) { const arm = [], a = P(s * w, y0); for (let r = 0; r <= 2; r++) arm.push(Array.from({ length: 9 }, (_, j) => new V(a.x + s * .004 * h.H * j / 8, y0 + hh * (.5 - .15 * r) - hh * .12 * j / 8, a.z + (h.cz - .1 * h.mean - a.z) * j / 8))); g.add(part(sheet(arm, (r, j) => j > 5 ? dark : teal, false), grad)); }
    return g;
  },
};
// Tóc, lưỡi trai hoặc kính có sẵn nhô ra ngoài mũ được ép vào trong vỏ mũ. Đuôi tóc phía sau giữ nguyên.
function tuck(c, h, id) {
  if (id === 'bang-do-soc') return () => {};
  const { meshes } = restCloud(c), height = h.top - h.rimY + .012 * h.H, v = new V(), o = new V(h.cx, h.rimY, h.cz), undo = [];
  const lim = i => h.rim[(i + N) % N], shell = (y, i) => { const t = clamp((y - h.rimY) / height, 0, 1); return lim(i) * Math.pow(Math.cos(Math.asin(t)), .62); };
  for (const m of meshes) {
    const g = m.sk.geometry, old = g.attributes.position; let next = null;
    for (let i = 0; i < m.main.length; i++) {
      if (!m.head[m.main[i]]) continue;
      v.fromArray(m.p, i * 3); const dx = v.x - h.cx, dz = v.z - h.cz, r = Math.hypot(dx, dz), a = Math.atan2(dx, dz), deg = Math.abs(a) * 180 / Math.PI, k = Math.round(a / TAU * N);
      if (v.y < h.rimY - (deg < 80 && r > lim(k) * 1.04 ? .035 * h.H : 0) || (deg > 100 && r > lim(k) * 1.3)) continue;
      if (v.y < h.rimY) v.y = h.rimY + .002;
      if (r <= shell(v.y, k) && v.y < h.rimY + height) continue;
      let lo = 0, hi = 1; const d = v.clone().sub(o); for (let n = 0; n < 12; n++) { const f = (lo + hi) / 2, y = h.rimY + d.y * f; (y < h.rimY + height * .97 && Math.hypot(d.x, d.z) * f < shell(y, k) * .97) ? lo = f : hi = f; } v.copy(o).addScaledVector(d, lo);
      next ??= old.clone(); v.applyMatrix4(m.back[m.main[i]]); next.setXYZ(i, v.x, v.y, v.z);
    }
    if (next) { g.setAttribute('position', next); undo.push(() => { g.setAttribute('position', old); next.dispose?.(); }); }
  }
  return () => undo.forEach(f => f());
}
function mount(c, g) {
  const { joint } = restCloud(c), b = c.B.Head, hold = new T.Group(); b.updateWorldMatrix(true, false);
  hold.scale.setScalar(1 / (b.getWorldScale(new V()).x)); hold.quaternion.copy(b.userData.restW).invert(); g.position.copy(joint).negate(); hold.add(g); b.add(hold);
  return () => { b.remove(hold); g.traverse(o => { if (o.isMesh) { o.geometry.dispose(); if (o.material !== inkMat) o.material.dispose(); } }); };
}

// ================= GIÀY: tô lại điểm ảnh vùng giày theo vị trí 3D trên bàn chân =================
// sole = mép đế, heel/toe = cổ giày ở gót và mũi (phần của chiều cao nhân vật).
export const FEET = {
  moon: { sole: .018, heel: .075, toe: .055 }, truu: { sole: .018, heel: .07, toe: .055 }, lyn: { sole: .02, heel: .075, toe: .06 }, su: { sole: .026, heel: .085, toe: .065 },
  ian: { sole: .016, heel: .06, toe: .05 }, kens: { sole: .018, heel: .07, toe: .055 }, minh: { sole: .018, heel: .07, toe: .055 }, lan: { sole: .018, heel: .07, toe: .055 },
};
let tile; const tileAt = (u, v) => { if (!tile) { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d', { willReadFrequently: true }); tilePattern(x, 64, 128); tile = x.getImageData(0, 0, 128, 128).data; } const p = (((v % 1 + 1) % 1 * 128 | 0) * 128 + ((u % 1 + 1) % 1 * 128 | 0)) * 4; return [tile[p], tile[p + 1], tile[p + 2]]; };
const CLOUDS = [[.1, .5, 1], [.32, .75, -1], [.5, .35, 1], [.72, .6, -1], [.86, .3, 1], [.2, .25, -1], [.6, .9, 1], [.42, .3, -1], [.9, .75, -1], [.05, .9, 1]];
export const SHOES = {
  'giay-trang-tinh': { sole: () => [236, 239, 244], upper: () => [252, 252, 252] },
  'giay-de-neon': { sole: p => p.z > .82 || p.y < .3 ? [255, 74, 148] : [190, 240, 40], upper: p => p.top > .7 && p.z > .3 && p.z < .72 ? [196, 244, 52] : p.z < .1 || Math.abs(p.up - .5 - .35 * Math.sin(p.z * 9)) < .05 ? [255, 74, 148] : [38, 45, 84] },
  'giay-gach-bong': { sole: () => [47, 93, 140], upper: p => p.top > .72 && p.z > .3 ? [240, 230, 205] : tileAt(p.z * 3.2, p.up * 1.15) },
  'giay-may-trang': { sole: () => [246, 250, 255], upper: p => { for (const [z, y, s] of CLOUDS) if (s === p.side) for (const [a, b, r] of [[0, 0, .075], [.07, .05, .06], [-.07, .03, .055]]) if (Math.hypot(p.z - z - a, (p.up - y - b) * .55) < r) return [255, 255, 255]; return [122, 190, 236]; } },
};
const footData = new WeakMap();
function footTexels(c, L, H) {
  if (footData.has(c)) return footData.get(c);
  const m = restCloud(c).meshes.find(x => x.sk === L.sk), g = L.sk.geometry, uv = g.attributes.uv, ix = g.index, F = FEET[c.key], W = L.W, HH = L.H, p = m.p;
  const top = Math.max(F.heel, F.toe) * H * 1.15, box = { 1: [9, -9, 9, -9], '-1': [9, -9, 9, -9] };
  for (let i = 0; i < m.main.length; i++) if (p[i * 3 + 1] < F.sole * H) { const s = p[i * 3] > 0 ? 1 : -1, b = box[s]; b[0] = Math.min(b[0], p[i * 3]); b[1] = Math.max(b[1], p[i * 3]); b[2] = Math.min(b[2], p[i * 3 + 2]); b[3] = Math.max(b[3], p[i * 3 + 2]); }
  const seen = new Uint8Array(W * HH), out = [], n = ix ? ix.count : uv.count, wrap = v => v - Math.floor(v);
  for (let t = 0; t < n; t += 3) {
    const q = [0, 1, 2].map(k => ix ? ix.getX(t + k) : t + k); if (q.every(i => p[i * 3 + 1] > top)) continue;
    const X = q.map(i => wrap(uv.getX(i)) * W), Y = q.map(i => wrap(uv.getY(i)) * HH), D = (Y[1] - Y[2]) * (X[0] - X[2]) + (X[2] - X[1]) * (Y[0] - Y[2]); if (Math.abs(D) < 1e-6) continue;
    for (let y = Math.max(0, Math.floor(Math.min(...Y)) - 1); y <= Math.min(HH - 1, Math.max(...Y) + 1); y++) for (let x = Math.max(0, Math.floor(Math.min(...X)) - 1); x <= Math.min(W - 1, Math.max(...X) + 1); x++) {
      let a = ((Y[1] - Y[2]) * (x + .5 - X[2]) + (X[2] - X[1]) * (y + .5 - Y[2])) / D, b = ((Y[2] - Y[0]) * (x + .5 - X[2]) + (X[0] - X[2]) * (y + .5 - Y[2])) / D, d = 1 - a - b;
      const e = 1.2 / Math.sqrt(Math.abs(D) + 1); if (a < -e || b < -e || d < -e) continue;
      const i = y * W + x; if (seen[i] || L.zone[i] !== 3) continue;
      const P = k => a * p[q[0] * 3 + k] + b * p[q[1] * 3 + k] + d * p[q[2] * 3 + k], px = P(0), py = P(1), pz = P(2), s = px > 0 ? 1 : -1, B = box[s], zn = clamp((pz - B[2]) / (B[3] - B[2]), 0, 1), half = (B[1] - B[0]) / 2, dx = (px - (B[0] + B[1]) / 2) / half;
      const cut = (F.heel + (F.toe - F.heel) * T.MathUtils.smoothstep(zn, .4, .9)) * H; if (py > cut) continue; seen[i] = 1;
      const sole = py < F.sole * H, side = clamp((py - F.sole * H) / (.05 * H), 0, 1);
      out.push({ i, sole, y: py / (F.sole * H), z: zn, top: 1 - Math.min(1, Math.abs(dx)), up: sole ? 0 : side + (1 - Math.min(1, Math.abs(dx))) * .6, side: dx * s > 0 ? 1 : -1 });
    }
  }
  const s = L.src.data, lum = i => (s[i * 4] * .3 + s[i * 4 + 1] * .59 + s[i * 4 + 2] * .11) / 255, med = k => { const a = out.filter(p => p.sole === k).map(p => lum(p.i)).sort((x, y) => x - y); return a[a.length * .6 | 0] || .6; };
  const base = [med(false), med(true)]; for (const p of out) p.k = clamp(Math.pow(lum(p.i) / base[+p.sole], .6), .38, 1.12);
  footData.set(c, out); return out;
}
function paintShoes(c, L, id, H, data, dim = 1) {
  const look = SHOES[id]; for (const p of footTexels(c, L, H)) { const col = (p.sole ? look.sole : look.upper)(p), q = p.i * 4; for (let k = 0; k < 3; k++) data[q + k] = col[k] * p.k * dim; }
}

// ================= Ghép vào nhân vật =================
export function createDresser({ grad, base, heights, look }) {
  const worn = new WeakMap(); // nhân vật -> việc cần gỡ
  function strip(c) { const w = worn.get(c); if (!w) return; worn.delete(c); w.forEach(f => f()); }
  // items: {ô: mã} đã được kiểm quyền. Gọi sau khi áo quần (neon-v2) đã mặc xong.
  function dress(c, items) {
    strip(c); const undo = [], H = heights[c.key]; worn.set(c, undo);
    wearPaddle(c, items.vot, base); undo.push(() => wearPaddle(c, null, base));
    const hat = HATS[items.dau], specs = GLASSES[items.mat];
    if (hat || specs) {
      const h = headShape(c, H);
      if (specs) undo.push(mount(c, specs(h, grad)));
      if (hat) { undo.push(tuck(c, h, items.dau)); undo.push(mount(c, hat(h, grad))); }
    }
    if (SHOES[items.giay]) {
      const L = look.prep(c); c.shoes8 = (o, dim) => paintShoes(c, L, items.giay, H, o, dim); undo.push(() => { c.shoes8 = null; look.repaint(c); }); look.repaint(c);
      // đang mặc bộ: vật liệu riêng của bộ dùng ảnh gốc, nên cần một ảnh gốc có giày mới
      const body = L.sk, mat = [].concat(body.material)[0];
      if (mat !== [].concat(body.userData.toon)[0] && mat !== [].concat(body.userData.pbr)[0]) {
        const mk = (src, dim, like) => { const cv = document.createElement('canvas'); cv.width = L.W; cv.height = L.H; const x = cv.getContext('2d'), d = new ImageData(new Uint8ClampedArray(src.data), L.W, L.H); c.shoes8(d.data, dim); x.putImageData(d, 0, 0); const t = new T.CanvasTexture(cv); for (const k of ['flipY', 'colorSpace', 'wrapS', 'wrapT']) t[k] = like[k]; t.anisotropy = 4; return t; };
        const map = mk(L.src, 1, L.mp), was = mat.map; mat.map = map; undo.push(() => { if (mat.map === map) mat.map = was; map.dispose(); });
        if (L.sh && mat.shadeMultiplyTexture) { const sh = mk(L.sh.src, .86, L.sh.map), old = mat.shadeMultiplyTexture; mat.shadeMultiplyTexture = sh; undo.push(() => { if (mat.shadeMultiplyTexture === sh) mat.shadeMultiplyTexture = old; sh.dispose(); }); }
      }
    }
  }
  return { dress, strip };
}
