// So các hàm cú đánh của lõi dùng chung (packages/shared/src/rally.ts) với bản gốc trong site/index.html:
// shotVel, flight, aimShot, shotTarget, missWhy, shotMiss, shotSafe, straightAx.
// Hai bên nhận cùng dòng số ngẫu nhiên (hạt giống cố định); mọi số trả về và số lần lấy ngẫu nhiên phải trùng từng bit.
// Chạy: npm run build && node scripts/compare-shot-v83.mjs [số ca, mặc định 20000] [mốc git, mặc định: tệp đang sửa]
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as shared from '../site/shared/pik-shared.js';

const CASES = Number(process.argv[2] || 20000);
const REF = process.argv[3];
const html = REF ? execFileSync('git', ['show', `${REF}:site/index.html`], { encoding: 'utf8', maxBuffer: 1 << 26 }) : readFileSync('site/index.html', 'utf8');

function section(start, end) {
  const a = html.indexOf(start), b = html.indexOf(end, a + start.length);
  if (a < 0 || b < 0) throw Error('Không thấy đoạn ' + start);
  return html.slice(a, b);
}
// Các phép của THREE.Vector3 mà các hàm dùng, đúng công thức của three 0.170.0.
class V3 {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  clone() { return new V3(this.x, this.y, this.z); }
}
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

function rng(seed) { // mulberry32
  return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
// Nguồn ngẫu nhiên đổi được: bản trong trang gọi Math.random, bản lõi nhận hàm rand.
let cur = rng(1), draws = 0;
const rand = () => { draws++; return cur(); };
const FakeMath = Object.create(Math, { random: { value: rand } });

const code = [
  'const {W,L,K}=COURT;', 'const {G,BR,NETH}=PHYS;',
  section('function phys(', 'const inCourt='),
  section('function shotVel(', 'const VZONE='),
  section('function shotTarget(', '// Trung 14/12: từ mức Vừa'),
  section('const MISS={', 'const MCAT='),
  'return {shotVel,flight,aimShot,shotTarget,missWhy,shotMiss,shotSafe,straightAx};',
].join('\n');
const site = vm.compileFunction(code, ['V3', 'clamp', 'Math', 'COURT', 'PHYS', 'stepBall', 'drill', 'diff'])(
  V3, clamp, FakeMath, shared.COURT, shared.PHYS, shared.stepBall, null, 'mid');

const R = rng(83);
const U = (a, b) => a + (b - a) * R();
const pick = (a) => a[Math.floor(R() * a.length)];
const KINDS = ['serve', 'drive', 'dink', 'drop', 'lob', 'slice', 'smash', 'short'];
const INTENTS = ['giu', 'tan', 'bat'];
const LEVELS = ['easy', 'mid', 'hard', 'pro'];
let diffs = 0, checks = 0;
const flat = (o) => JSON.stringify(o, (k, v) => (typeof v === 'number' ? (Object.is(v, -0) ? '-0' : v.toString()) : v));
function same(a, b, where) {
  checks++;
  if (flat(a) !== flat(b)) { if (++diffs <= 8) console.log('Khác ở', where, flat(a), flat(b)); return false; }
  return true;
}
// chạy f với dòng ngẫu nhiên hạt giống seed, trả kết quả và số lần lấy ngẫu nhiên
function run(seed, f) { cur = rng(seed); draws = 0; const out = f(); return { out, draws }; }
const asObj = (v) => ({ x: v.x, y: v.y, z: v.z });

for (let i = 0; i < CASES; i++) {
  const s = R() < 0.5 ? 1 : -1;
  const F = new V3(U(-3.5, 3.5), U(0.2, 2.4), s * U(0.3, 8));
  const kind = pick(KINDS), intent = pick(INTENTS), ax = R() < 0.3 ? 0 : U(-1, 1), serveX = R() < 0.1 ? 0 : U(-1.2, 1.2);
  const seed = 1 + Math.floor(R() * 1e9);
  const A = { s, serveX };
  const a = run(seed, () => site.shotTarget(A, kind, intent, ax, F, true));
  const b = run(seed, () => shared.shotTarget(kind, intent, ax, F, s, serveX, rand, true));
  same(a, b, `shotTarget ${kind} ${intent}`);
  const c0 = run(seed, () => site.shotTarget(A, kind, intent, ax, F, false));
  const c1 = run(seed, () => shared.shotTarget(kind, intent, ax, F, s, serveX, rand, false));
  same(c0, c1, `shotTarget rnd=false ${kind}`);

  if (i % 4 === 0) { // aimShot tốn thời gian: một phần tư số ca
    const t = b.out;
    const va = asObj(site.aimShot(F, t.tx, t.tz, t.T, t.w, 0.12));
    const vb = shared.aimShot(F, t.tx, t.tz, t.T, t.w, 0.12);
    same(va, vb, `aimShot ${kind}`);
    const fa = site.flight(F, new V3(vb.x, vb.y, vb.z), t.w), fb = shared.flight(F, vb, t.w);
    same({ p: asObj(fa.p), t: fa.t, netY: fa.netY }, fb, 'flight');
  }
  const gtype = pick(['ok', 'early', 'late', 'weak', null]);
  const gr = gtype == null ? null : { g: gtype, aim: R() < 0.3 ? 0 : U(-1, 1), ov: R() < 0.2 ? U(0, 0.6) : 0, e: gtype === 'early' ? U(0, 0.5) : undefined, sp: 0.05 };
  const lv = pick(LEVELS);
  const k2 = pick(KINDS.slice(1));
  same(run(seed, () => site.missWhy(k2, gr, lv)), run(seed, () => shared.missWhy(k2, gr, lv, rand)), `missWhy ${lv} ${gtype}`);
  const why = pick(['long', 'wide', 'edge', 'net', 'none']);
  const p0 = { tx: U(-3, 3), tz: U(-6, 6), T: U(0.4, 1.6), w: U(-50, 50) };
  const o = -s;
  const m1 = run(seed, () => { const q = { ...p0 }; site.shotMiss(why, k2, o, F, q, gr ? gr.aim : 0); if (q.netV) q.netV = asObj(q.netV); return q; });
  const m2 = run(seed, () => { const q = { ...p0 }; shared.shotMiss(why, k2, o, F, q, gr ? gr.aim : 0, rand); return q; });
  same(m1, m2, `shotMiss ${why}`);
  same(site.shotSafe({ ...p0 }, o), shared.shotSafe({ ...p0 }, o), 'shotSafe');
  same(site.straightAx(F), shared.straightAx(F), 'straightAx');
  const sv = asObj(site.shotVel(F, new V3(p0.tx, 0.037, p0.tz), p0.T));
  same(sv, shared.shotVel(F, { x: p0.tx, y: 0.037, z: p0.tz }, p0.T), 'shotVel');
}
console.log(`${CASES} ca, ${checks} lần so, ${diffs} khác`);
if (diffs) process.exit(1);
