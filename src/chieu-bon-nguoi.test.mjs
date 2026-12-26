// Bốn chiêu của Serene, Ren, Marcus, Luiza (chỉ có khi mở nhân vật): chạy đúng đoạn mã trong site/index.html với vật lý bóng thật của packages/shared.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as LOI from '../site/shared/pik-shared.js';
import { TRAIT, TRAIT_MO } from '../site/nhan-vat.mjs';
import { CHIEU } from '../site/am-thanh.mjs';

const html = fs.readFileSync('site/index.html', 'utf8'), cat = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return html.slice(i, j); };
class V3 { constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; } clone() { return new V3(this.x, this.y, this.z); } copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; } toArray() { return [this.x, this.y, this.z]; } }
const { W, L, K } = LOI.COURT, { G, BR, NETH } = LOI.PHYS;
/** Sân thử: một cú vừa đánh xong từ p tới (tx, tz) trong T giây, rồi gọi các móc 'hit'. */
function san({ sp, s = 1, doi = 1, day = true, drill = null, p = [0, 1, 2.5], tx = .5, tz = 5, T = .8, w = 20, hat = .5, dbl = false, hits = 6, serveX = 1 } = {}) {
  const moc = [], fx = [], A = { idx: s > 0 ? 0 : 1, s, T: { sp }, spReady: day, meter: day ? 5 : 3, serveX }, M = Object.create(Math); M.random = () => hat; let chon = 0;
  const c = vm.createContext({ $: () => ({ querySelectorAll: () => [] }), MPX: {}, r3: v => v, now: 2, dbl, P: {}, IN: {}, mark: {}, autoP: true, queueMicrotask, playerMark: () => {}, assignRecv: () => { chon++; return {}; }, clamp: (v, a, b) => Math.min(b, Math.max(a, v)), callBounce: LOI.callBounce, inCourt: q => Math.abs(q.x) <= W / 2 && Math.abs(q.z) <= L / 2, V3, stepBall: LOI.stepBall, W, L, K, G, BR, NETH, Math: M, drill, B: null, stats: { specials: [0, 0] }, awayX: () => doi, onHook: (e, f) => e === 'hit' && moc.push(f), spFx: (a, id) => fx.push(id), meterUI: () => {} });
  vm.runInContext(cat('function phys(s,dt', '// độ cao vượt lưới: nguồn') + cat('function shotVel(', '\nconst VZONE') + cat('function bouncePoint(', '\n// ') + cat('const bongManh=', '\n') + cat('const RIB=', 'function hitBall(') + ';this.aim=aimShot;this.phys=phys', c);
  const B = c.B = { p: new V3(p[0], p[1], p[2] * s), v: new V3(), w, live: true, hits, lastA: A, netted: false, kick: 0, special: null, miss: { why: 'long' }, shot: { kind: 'drive', T, tx, tz: -s * tz } }; B.v.copy(c.aim(B.p, tx, -s * tz, T, w, .05));
  const danh = (kind, n = 'fh', ai = A) => { B.shot.kind = kind; moc.forEach(f => f(ai, kind, n)); };
  return { B, A, fx, chon: () => chon, danh, truoc(kind) { B.special = null; danh(kind, 'fh', { idx: 1 - A.idx, s: -s, T: { sp: 'thunder' }, spReady: false }); }, bay() { const q = { p: B.p.clone(), v: B.v.clone(), w: B.w, netted: false, kick: B.kick && B.kick.slice() }, nay = []; let luoi = null, t = 0, dinh = 0; while (t < 5 && nay.length < 2) { const z0 = q.p.z; c.phys(q, 1 / 120, v => { nay.push({ x: v.x, z: v.z, t }); return false; }); t += 1 / 120; if (nay.length === 1) dinh = Math.max(dinh, q.p.y); if (luoi === null && Math.sign(z0) !== Math.sign(q.p.z)) luoi = q.p.y; } return { a: nay[0], b: nay[1], luoi, dinh }; } };
}
const trongSan = (a, s) => a.z * s < 0 && Math.abs(a.x) < W / 2 - .1 && Math.abs(a.z) < L / 2 - .1;

test('CB-1 Orchid Drop: vô lê gần lưới rơi trong bếp, nảy ngắn hơn bóng thường nhưng vẫn kịp đỡ', () => {
  for (const s of [1, -1]) for (const doi of [1, -1]) for (const hat of [0, .5, .999]) for (const n of ['volley', 'bvolley']) for (const kind of ['drive', 'dink', 'drop']) {
    const q = san({ sp: 'orchid', s, doi, hat }); q.danh(kind, n); assert.equal(q.B.special, 'orchid'); const { a, b, luoi, dinh } = q.bay(), cu = q.B.kick; q.B.kick = 0; const thuong = q.bay(); q.B.kick = cu;
    assert.ok(luoi > NETH + BR && trongSan(a, s) && Math.abs(a.z) < K && a.x * doi > .8, JSON.stringify(a)); assert.ok(Math.abs(b.z - a.z) < .65 * Math.abs(thuong.b.z - thuong.a.z)); assert.ok(b.t > 1.2 && dinh > .25, 'còn kịp đỡ ' + b.t.toFixed(2) + ' ' + dinh.toFixed(2));
    assert.deepEqual([q.A.spReady, q.A.meter, q.fx], [false, 0, ['orchid']]);
  }
  for (const [o, kind, n] of [[{}, 'drive', 'fh'], [{}, 'lob', 'volley'], [{ p: [0, 1, 5.5], T: 1.2 }, 'drive', 'volley'], [{ day: false }, 'drive', 'volley'], [{ drill: {} }, 'drive', 'volley']]) { const q = san({ sp: 'orchid', ...o }); q.danh(kind, n); assert.equal(q.B.special, null, kind + n); }
});
/** Vận tốc để cú từ p đi qua lưới thấp hơn mép d mét. */
const hut = (p, s, d) => { const t = p[2] / 7; return new V3(0, (NETH + BR - d - p[1] + G * t * t / 2) / t, -7 * s); };
test('CB-2 Second Wind: chỉ tung khi bóng sắp chạm mép lưới, nâng qua và rơi sâu trong sân; quá thấp hay ra ngoài thì vẫn hỏng', () => {
  for (const s of [1, -1]) for (const p of [[0, .6, 6], [2, .5, 3], [-2.5, 1.2, 2.4]]) for (const tx of [.5, -2, 4]) {
    const q = san({ sp: 'wind', s, p, tx, T: 1 }); q.B.v = hut(p, s, .3); q.danh('drive'); assert.equal(q.B.special, 'wind'); const { a, luoi } = q.bay(); assert.ok(luoi > NETH + BR && trongSan(a, s) && Math.abs(a.z) > K + 1, JSON.stringify(a)); assert.equal(q.B.miss, null); assert.equal(q.A.spReady, false);
  }
  for (const o of [{}, { tz: 7.6 }, { tx: 4 }]) { const q = san({ sp: 'wind', ...o }), v = q.B.v.toArray(); q.danh('drive'); assert.equal(q.B.special, null); assert.ok(q.A.spReady); assert.deepEqual(q.B.v.toArray(), v); } // cú tốt hay ra ngoài: giữ nguyên, vạch vẫn đầy chờ lúc cần
  for (const s of [1, -1]) { const p = [0, .8, 4], q = san({ sp: 'wind', s, p }); q.B.v = hut(p, s, .45); q.danh('drive'); assert.equal(q.B.special, null); assert.ok(q.A.spReady && q.B.miss); } // hụt quá sâu: vẫn hỏng
  const giao = san({ sp: 'wind', hits: 1, p: [1.5, .9, 6.8], tx: 1, T: 1 }); giao.B.v = hut([1.5, .9, 6.8], 1, .3); giao.danh('serve', 'serve'); assert.equal(giao.B.special, null);
});
test('CB-3 Titan Slam: cú giao vào đúng ô chéo sân và nhanh hơn; Smash nảy vọt cao hơn', () => {
  for (const s of [1, -1]) for (const serveX of [1, -1]) for (const hat of [0, .999]) {
    const tx = -Math.sign(serveX) * 1.5, q = san({ sp: 'titan', s, serveX, hat, hits: 1, p: [serveX * 1.4, .9, 6.8], tx, tz: 5, T: 1 }), cu = q.bay().a.t; q.danh('serve', 'serve'); assert.equal(q.B.special, 'titan'); const { a, luoi } = q.bay();
    assert.ok(luoi > NETH + BR); assert.equal(LOI.callBounce(new V3(a.x, 0, a.z), q.A.idx, 0, 1, false, serveX), null, JSON.stringify(a)); assert.ok(a.t < cu * .95, a.t + ' ' + cu); assert.ok(Math.abs(a.z) > L / 2 - 1);
  }
  const hong = san({ sp: 'titan', hits: 1, p: [1.4, .9, 6.8], tx: 2, T: 1 }); hong.danh('serve', 'serve'); assert.equal(hong.B.special, null); assert.ok(hong.A.spReady); // giao sai ô vẫn là giao hỏng
  for (const s of [1, -1]) { const q = san({ sp: 'titan', s, p: [0, 2.2, 3], T: .5, tz: 4.5 }), cu = q.bay(); q.danh('smash', 'smash'); assert.equal(q.B.special, 'titan'); const m = q.bay(); assert.ok(trongSan(m.a, s)); q.B.kick = 0; assert.ok(m.dinh > q.bay().dinh * 1.3); assert.ok(cu.a); }
  const d = san({ sp: 'titan' }); d.danh('drive'); assert.equal(d.B.special, null);
});
test('CB-4 Samba Counter: chỉ khi vừa đỡ bóng mạnh; trả nhanh hơn, vào phía sân trống', () => {
  for (const s of [1, -1]) for (const doi of [1, -1]) for (const truoc of ['drive', 'smash']) { const q = san({ sp: 'samba', s, doi, p: [0, 1, 4] }), cu = q.bay().a.t; q.truoc(truoc); q.danh('drive'); assert.equal(q.B.special, 'samba'); const { a, luoi } = q.bay(); assert.ok(luoi > NETH + BR && trongSan(a, s) && a.x * doi > 1.5, JSON.stringify(a)); assert.ok(a.t < cu); }
  for (const truoc of ['dink', 'drop', 'lob', 'serve']) { const q = san({ sp: 'samba' }); q.truoc(truoc); q.danh('drive'); assert.equal(q.B.special, null, truoc); assert.ok(q.A.spReady); }
  const q = san({ sp: 'samba' }); q.truoc('drive'); q.danh('dink'); assert.equal(q.B.special, null);
});
test('CB-5 trận đôi: chọn lại người đỡ đúng một lần; cú không thành chiêu thì không chọn lại', () => {
  for (const [o, kind, n] of [[{ sp: 'orchid' }, 'drive', 'volley'], [{ sp: 'wind', luoi: 1 }, 'drive', 'fh'], [{ sp: 'titan', p: [0, 2.2, 3], T: .5, tz: 4.5 }, 'smash', 'smash']]) { const q = san({ dbl: true, ...o }); if (o.luoi) q.B.v = new V3(0, 1, -7); q.danh(kind, n); assert.equal(q.chon(), 1, o.sp); }
  const q = san({ dbl: true, sp: 'wind' }); q.danh('drive'); assert.equal(q.chon(), 0);
});
test('CB-6 mỗi chiêu có màu bóng, tiếng, hình bay; chưa mở nhân vật thì không ai có bốn chiêu này', () => {
  const fx = fs.readFileSync('site/chieu-fx.mjs', 'utf8'), mau = cat('const BALLC={', '}'), chm = cat('const CHM={', '\n'); for (const t of Object.values(TRAIT_MO)) { assert.ok(CHIEU.includes(t.sp)); assert.match(mau, new RegExp(`\\b${t.sp}:0x`)); assert.match(fx, new RegExp(`\\n  ${t.sp}: \\{`)); assert.match(chm, new RegExp(`\\b${t.sp}:\\{`)); }
  const moi = Object.values(TRAIT_MO).map(t => t.sp); for (const k of Object.getOwnPropertyNames(TRAIT)) assert.ok(!moi.includes(TRAIT[k].sp), k); assert.ok(!/Math\.random\(\)/.test(fx));
});
