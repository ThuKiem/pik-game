// So quyết định của máy ở bản đang sửa (aiIntent, aiServe, chooseKind trong site/index.html gọi
// pickIntent, pickServe, pickKind của packages/shared; DIFF lấy từ aiLevels) với bản gốc ở một mốc git
// (mặc định tag v77; ở v.79 = c82ed27 các đoạn này giống hệt v77).
// Mỗi mức Dễ/Vừa/Khó/Pro, trận đơn và đôi, chạy cùng trạng thái sân ngẫu nhiên (hạt giống cố định)
// và cùng dòng số ngẫu nhiên. Kết quả và số lần lấy số ngẫu nhiên sau mỗi lời gọi phải trùng nhau.
// Chạy: npm run build && node scripts/compare-ai-v77.mjs [số ca mỗi nhóm, mặc định 50000] [mốc git, mặc định v77]
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as shared from '../site/shared/pik-shared.js';

const CASES = Number(process.argv[2] || 50000);
const REF = process.argv[3] || 'v77';
const oldHtml = execFileSync('git', ['show', REF + ':site/index.html'], { encoding: 'utf8', maxBuffer: 1 << 26 });
const newHtml = readFileSync('site/index.html', 'utf8');

function section(html, start, end) {
  const a = html.indexOf(start), b = html.indexOf(end, a + start.length);
  if (a < 0 || b < 0) throw Error('Không thấy đoạn ' + start);
  return html.slice(a, b);
}
const line = (html, start) => section(html, start, '\n');

// Mỗi nhóm (mức, đơn/đôi) dựng riêng một bản cũ và một bản mới, mỗi bản có Math riêng với dòng số
// ngẫu nhiên riêng nhưng cùng hạt giống, và đếm số lần lấy.
function load(html, diff, dbl, ATH, seed) {
  const math = Object.create(Math);
  const rand = rng(seed);
  math.draws = 0;
  math.random = () => { math.draws++; return rand(); };
  const code = [
    line(html, html.includes('const W=6.1') ? 'const W=6.1' : 'const {W,L,K}=COURT'),
    line(html, 'const foesOf='),
    line(html, 'const foe='),
    section(html, 'const DIFF=', 'function proOpen('),
    section(html, 'function aiIntent(', 'const canSmash='),
    'return {aiIntent, aiServe, chooseKind, DIFF};',
  ].join('\n');
  const names = ['Math', 'diff', 'dbl', 'ATH', 'COURT', 'aiLevels', 'offlineLevels', 'pickIntent', 'pickServe', 'pickKind'];
  const f = vm.compileFunction(code, names);
  const api = f(math, diff, dbl, ATH, shared.COURT, shared.aiLevels, shared.offlineLevels, shared.pickIntent, shared.pickServe, shared.pickKind);
  return { ...api, math };
}

function rng(seed) { // mulberry32
  return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

const K = 2.13, HS = [1.5, 1.55, 1.62, 1.68, 1.75, 1.82];
// Giá trị sát ngưỡng trong các hàm, để thử cả hai phía của mỗi phép so sánh.
const EDGE_Z = [0, 3.2, 4, 4.5, 5, K + 1.3, 3.2 - 1e-12, 4 + 1e-12, 4.5 - 1e-12, 5 + 1e-12];
const KINDS = ['smash', 'forehand', 'backhand', 'dink', 'volley', 'bvolley', 'serve'];
const INTENTS = ['giu', 'tan', 'bat'];
const LVLS = ['easy', 'mid', 'hard', 'pro', undefined];

let total = 0, diffs = 0, draws = 0;
const tally = {};
function report(where, a, b) {
  if (++diffs <= 10) console.log('Khác ở', where, JSON.stringify(a), JSON.stringify(b));
}

// Bảng độ khó: trùng khóa, thứ tự khóa, từng số (Object.is), và là bản sao sửa được.
{
  const o = load(oldHtml, 'mid', false, [], 1).DIFF, n = load(newHtml, 'mid', false, [], 1).DIFF;
  if (JSON.stringify(o) !== JSON.stringify(n)) report('DIFF', o, n);
  for (const k of Object.keys(o)) for (const f of Object.keys(o[k])) if (!Object.is(o[k][f], n[k][f])) report('DIFF.' + k + '.' + f, o[k][f], n[k][f]);
  n.mid.err = 99;
  if (load(newHtml, 'mid', false, [], 1).DIFF.mid.err !== shared.AI_LEVELS.mid.err) report('DIFF sửa được', 'độc lập', 'dùng chung');
}

for (const diff of ['easy', 'mid', 'hard', 'pro']) for (const dbl of [false, true]) {
  const seed = 7700 + ['easy', 'mid', 'hard', 'pro'].indexOf(diff) * 10 + (dbl ? 1 : 0);
  const mk = () => {
    const n = dbl ? 4 : 2;
    return Array.from({ length: n }, (_, i) => ({ idx: i % 2, H: 1.62, holder: { position: { x: 0, y: 0, z: 0 } } }));
  };
  const athO = mk(), athN = mk();
  const O = load(oldHtml, diff, dbl, athO, seed), N = load(newHtml, diff, dbl, athN, seed);
  const R = rng(seed * 7 + 3), U = (a, b) => a + (b - a) * R(), pick = xs => xs[Math.floor(R() * xs.length)];
  const z = () => R() < 0.15 ? pick(EDGE_Z) * (R() < 0.5 ? -1 : 1) : U(-7.5, 7.5);
  let calls = 0;
  for (let i = 0; i < CASES; i++) {
    // Trạng thái sân: vị trí, chiều cao từng người, giống nhau cho hai bản.
    for (let j = 0; j < athO.length; j++) {
      const s = j % 2 ? -1 : 1, H = pick(HS), p = { x: U(-3.5, 3.5), y: 0, z: s * Math.abs(z()) };
      athO[j].H = athN[j].H = H;
      Object.assign(athO[j].holder.position, p); Object.assign(athN[j].holder.position, p);
    }
    const ai = Math.floor(R() * athO.length), Ao = athO[ai], An = athN[ai];
    const which = R();
    let a, b, where;
    if (which < 0.4) {
      const lvl = pick(LVLS); // undefined: dùng mức của trận; 'mid': như game gọi aiIntent(P,'mid')
      a = lvl === undefined ? O.aiIntent(Ao) : O.aiIntent(Ao, lvl);
      b = lvl === undefined ? N.aiIntent(An) : N.aiIntent(An, lvl);
      where = 'aiIntent ' + lvl;
    } else if (which < 0.6) {
      a = O.aiServe(); b = N.aiServe(); where = 'aiServe';
    } else {
      const intent = pick(INTENTS), n = pick(KINDS);
      const Hy = 1.45 * Ao.H / 1.62;
      const F = { x: U(-3, 3), y: R() < 0.1 ? Hy : U(0, 3), z: R() < 0.15 ? pick(EDGE_Z) : U(-7.5, 7.5) };
      if (R() < 0.05) delete F.y; // như kiểm thử của Codex: điểm chạm chỉ có z
      a = O.chooseKind(Ao, intent, n, { ...F }); b = N.chooseKind(An, intent, n, { ...F });
      where = `chooseKind ${intent} ${n}`;
    }
    calls++;
    tally[a] = (tally[a] || 0) + 1;
    if (a !== b) report(`${diff} ${dbl ? 'đôi' : 'đơn'} ca ${i} ${where}`, a, b);
    if (O.math.draws !== N.math.draws) { report(`${diff} ${dbl ? 'đôi' : 'đơn'} ca ${i} ${where} số lần lấy ngẫu nhiên`, O.math.draws, N.math.draws); break; }
  }
  draws += O.math.draws;
  total += calls;
  console.log(`${diff.padEnd(4)} ${dbl ? 'đôi' : 'đơn'}: ${calls} lời gọi, ${O.math.draws} số ngẫu nhiên, trùng ${O.math.draws === N.math.draws ? 'thứ tự' : 'KHÔNG'}`);
}
console.log('Kết quả:', Object.entries(tally).map(([k, v]) => k + ' ' + v).join(', '));
console.log(`${total} lời gọi, ${draws} số ngẫu nhiên, so với ${REF}: ${diffs} khác.`);
process.exit(diffs ? 1 : 0);
