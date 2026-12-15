// So vật lý bóng của bản đang sửa (phys() trong site/index.html gọi stepBall của packages/shared)
// với phys() của v77 (tag v77) trên cùng trạng thái bóng ngẫu nhiên có hạt giống cố định.
// Mọi số (vị trí, vận tốc, xoáy, chạm lưới, từng điểm nảy) phải trùng từng bit (Object.is).
// Chạy: npm run build && node scripts/compare-phys-v77.mjs [số ca, mặc định 200000]
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as shared from '../site/shared/pik-shared.js';

const CASES = Number(process.argv[2] || 200000);
const oldHtml = execFileSync('git', ['show', 'v77:site/index.html'], { encoding: 'utf8', maxBuffer: 1 << 26 });
const newHtml = readFileSync('site/index.html', 'utf8');

function section(html, start, end) {
  const a = html.indexOf(start), b = html.indexOf(end, a + start.length);
  if (a < 0 || b < 0) throw Error('Không thấy đoạn ' + start);
  return html.slice(a, b);
}
const line = (html, start) => section(html, start, '\n');

// Chỉ các phép của THREE.Vector3 mà phys() dùng, đúng công thức của three 0.170.0
// (length dùng Math.sqrt của tổng bình phương, không phải Math.hypot).
class V3 {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  clone() { return new V3(this.x, this.y, this.z); }
  length() { return Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z); }
  multiplyScalar(s) { this.x *= s; this.y *= s; this.z *= s; return this; }
  addScaledVector(v, s) { this.x += v.x * s; this.y += v.y * s; this.z += v.z * s; return this; }
}
const clamp = (value, min, max) => Math.max(min, Math.min(max, value)); // THREE.MathUtils.clamp

function load(html, extra) {
  const code = [
    line(html, html.includes('const W=6.1') ? 'const W=6.1' : 'const {W,L,K}=COURT'),
    line(html, html.includes('const G=9.8') ? 'const G=9.8' : 'const {G,BR,NETH}=PHYS'),
    section(html, html.includes('const SUB=1/240') ? 'const SUB=1/240' : 'function phys(', 'const inCourt='),
    'return phys;',
  ].join('\n');
  return vm.compileFunction(code, ['V3', 'clamp', ...Object.keys(extra)])(V3, clamp, ...Object.values(extra));
}
const oldPhys = load(oldHtml, {});
const newPhys = load(newHtml, { COURT: shared.COURT, PHYS: shared.PHYS, stepBall: shared.stepBall });

function rng(seed) { // mulberry32
  return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const R = rng(77);
const U = (a, b) => a + (b - a) * R();

function randomBall() {
  const s = { p: new V3(U(-4, 4), U(0, 3), U(-8, 8)), v: new V3(U(-6, 6), U(-6, 10), U(-25, 25)) };
  const r = R();
  if (r < 0.1) { /* không có xoáy */ } else if (r < 0.2) s.w = 0; else s.w = U(-70, 70);
  if (R() < 0.2) s.netted = true; else if (R() < 0.5) s.netted = false;
  if (R() < 0.05) s.p.z = 0; // đúng mặt lưới
  if (R() < 0.05) s.p.y = U(0, 0.05); // sát sân
  return s;
}
const copy = s => { const c = { p: s.p.clone(), v: s.v.clone() }; if ('w' in s) c.w = s.w; if ('netted' in s) c.netted = s.netted; return c; };
const DTS = [1 / 120, 1 / 60, 1 / 240, 1 / 30];

let diffs = 0, bounces = 0, steps = 0;
const same = (a, b) => Object.is(a, b);
function check(a, b, where) {
  const keys = ['p.x', 'p.y', 'p.z', 'v.x', 'v.y', 'v.z', 'w', 'netted'];
  const get = (s, k) => k.includes('.') ? s[k[0]][k[2]] : s[k];
  for (const k of keys) if (!same(get(a, k), get(b, k))) {
    if (++diffs <= 5) console.log('Khác ở', where, k, get(a, k), get(b, k));
    return false;
  }
  return true;
}
for (let i = 0; i < CASES; i++) {
  const a = randomBall(), b = copy(a);
  const mode = R();
  const stopAt = R() < 0.3 ? 1 + Math.floor(R() * 3) : Infinity;
  const logA = [], logB = [];
  const cb = (log, n) => p => { log.push(p.x, p.y, p.z, p instanceof V3); return log.length / 4 >= n; };
  const calls = mode < 0.5 ? 1 : 1 + Math.floor(R() * 400);
  const dt = mode < 0.5 ? U(0, 3) : DTS[Math.floor(R() * DTS.length)];
  const withCb = R() < 0.8;
  for (let k = 0; k < calls; k++) {
    oldPhys(a, dt, withCb ? cb(logA, stopAt) : null);
    newPhys(b, dt, withCb ? cb(logB, stopAt) : null);
    steps++;
    if (!check(a, b, `ca ${i} lần ${k}`)) break;
  }
  bounces += logA.length / 4;
  if (logA.length !== logB.length || logA.some((x, j) => !same(x, logB[j]))) {
    if (++diffs <= 5) console.log('Điểm nảy khác ở ca', i);
  }
}
console.log(`${CASES} ca, ${steps} lần gọi phys, ${bounces} lần nảy: ${diffs} khác v77.`);
process.exit(diffs ? 1 : 0);
