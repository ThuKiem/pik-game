// So hàm point() của bản đang sửa (site/index.html, dùng lõi packages/shared) với bản v77 (tag v77)
// trên cùng chuỗi pha bóng ngẫu nhiên có hạt giống cố định. Chỉ thay phần màn hình bằng hàm ghi lại lời gọi,
// còn luật tính điểm, giao bóng trận đôi, đổi giao, thông báo và kết thúc trận chạy đúng mã thật.
// Chạy: npm run build && node scripts/compare-point-v77.mjs [số trận mỗi nhóm, mặc định 500]
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { scorePoint } from '../site/shared/pik-shared.js';

const GAMES = Number(process.argv[2] || 500);
const oldHtml = execFileSync('git', ['show', 'v77:site/index.html'], { encoding: 'utf8', maxBuffer: 1 << 26 });
const newHtml = readFileSync('site/index.html', 'utf8');

function section(html, start, end) {
  const a = html.indexOf(start), b = html.indexOf(end, a);
  if (a < 0 || b < 0) throw Error('Không thấy đoạn ' + start);
  return html.slice(a, b);
}
const SRC = h => section(h, 'function recordWinner(', '// ---------- athletes per frame');

function rng(seed) { // mulberry32
  return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

// Chạy một trận với mã html cho trước, trả về nhật ký mọi thứ point() làm.
function play(html, cfg, seed) {
  const R = rng(seed), log = [];
  const ath = n => ({ name: n, read: 1, holder: { position: { clone: () => ({ add: () => ({}) }) } }, H: 1.7 });
  const P = ath('P'), AI = ath('AI'), P2 = ath('P2'), AI2 = ath('AI2');
  const el = () => ({ classList: { remove() {}, add() {} }, offsetWidth: 0, set textContent(v) { log.push(['el', v]); }, set className(v) {}, set hidden(v) {} });
  const ctx = {
    drill: null, drillEnd() { throw Error('drill'); }, fire() {}, dlog() {}, now: 0, state: 'rally', stT: 0,
    mark: {}, kitchenWarn: 0, B: {}, P, P2, AI, AI2, dbl: cfg.dbl, rules: cfg.rules, TARGET: cfg.target, diff: cfg.diff,
    ATH: cfg.dbl ? [P, AI, P2, AI2] : [P, AI], autoP: cfg.autoP, HASH: '',
    mateOf: A => !cfg.dbl ? null : A === P ? P2 : A === P2 ? P : A === AI ? AI2 : A === AI2 ? AI : null,
    stats: { by: [0, 0], won: [0, 0], winners: [0, 0], mc: {}, pFaults: {}, sideouts: 0, faults: {}, rallies: [] },
    NL: () => cfg.nl, EXPLAIN: { 'Ra ngoài': 'x', sideout: 's', srv2: 'v' }, seenRule: new Set(),
    missText: () => ({ c: 'late', t: 'Muộn' }), score: [0, 0], server: cfg.server,
    DB: { sv: null, num: 2, right: [P, AI], cmd: 'auto' },
    ptCall: (...a) => log.push(['ptCall', ...a]), $: el, crowd: (...a) => log.push(['crowd', ...a]),
    hint() {}, pointWait: 0, hud() {}, resetIN() {}, pop: (...a) => log.push(['pop', a[0], a[2]]),
    serveSpots: () => ({ S: {}, R: {}, sp: 1, rp: 2, mates: [] }), V3: function () {}, FETCH: null,
    setTimeout: (f, ms) => log.push(['timer', ms]), showOver() {}, showExplain() {}, scorePoint,
  };
  ctx.DB.sv = cfg.server === 0 ? P : AI;
  vm.runInNewContext(SRC(html), ctx);
  const name = x => x ? x.name : null;
  for (let i = 0; i < 400 && ctx.state !== 'over'; i++) {
    const w = R() < cfg.p0 ? 0 : 1;
    ctx.B = { hits: Math.floor(R() * 6), last: R() < .5 ? 0 : 1, lastA: R() < .5 ? P : P2, miss: R() < .3 ? {} : null, shot: {} };
    ctx.state = 'rally';
    ctx.point(w, ['Ra ngoài', 'Lỗi', 'Bóng nảy 2 lần'][Math.floor(R() * 3)]);
    log.push(['st', w, ctx.state, [...ctx.score], ctx.server, ctx.DB.num, name(ctx.DB.sv), ctx.DB.right.map(name), ctx.stats.sideouts, [...ctx.stats.won], [...ctx.stats.winners]]);
  }
  return log;
}

let groups = 0, total = 0, points = 0, diffs = 0;
const lines = [];
for (const rules of ['std', 'fast']) for (const dbl of [false, true]) for (const server of [0, 1]) {
  groups++;
  let n = 0, pts = 0, wonBy = [0, 0];
  for (let g = 0; g < GAMES; g++) {
    const R = rng(1000 * groups + g);
    const cfg = { rules, dbl, server, target: [11, 11, 15, 7][g % 4], p0: .2 + .6 * R(), nl: g % 3, autoP: g % 5 === 0, diff: g % 2 ? 'easy' : 'mid' };
    const a = JSON.stringify(play(oldHtml, cfg, g)), b = JSON.stringify(play(newHtml, cfg, g));
    if (a !== b) { diffs++; if (diffs < 4) console.error('KHÁC', JSON.stringify(cfg), '\nv77:', a.slice(0, 400), '\nmới:', b.slice(0, 400)); }
    const last = JSON.parse(b).filter(e => e[0] === 'st');
    pts += last.length; n++;
    const end = last[last.length - 1];
    if (end[2] === 'over') wonBy[end[1]]++;
  }
  total += n; points += pts;
  lines.push(`${rules === 'std' ? 'Chuẩn' : 'Nhanh'} ${dbl ? 'đôi' : 'đơn'}, phía ${server} giao trước: ${n} trận, ${pts} pha, thắng ${wonBy[0]}/${wonBy[1]}`);
}
console.log(lines.join('\n'));
console.log(`Tổng ${total} trận, ${points} pha, ${diffs} trận khác v77.`);
process.exit(diffs ? 1 : 0);
