// Ribbon Spin (Camille, 26/12/2026): chạy đúng đoạn mã trong site/index.html với vật lý bóng thật của packages/shared.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as LOI from '../site/shared/pik-shared.js';
import { NV, NV_CU, TRAIT } from '../site/nhan-vat.mjs';

const html = fs.readFileSync('site/index.html', 'utf8'), cat = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return html.slice(i, j); };
class V3 { constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; } clone() { return new V3(this.x, this.y, this.z); } copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; } toArray() { return [this.x, this.y, this.z]; } }
const { W, L, K } = LOI.COURT, { G, BR, NETH } = LOI.PHYS;
function san({ sp = 'ribbon', s = 1, doi = 0, day = true, drill = null, p = [0, .55, 2.6], tx = .5, tz = 1.2, T = .95, w = -15, hat = .5, dbl = false, nhan = null } = {}) {
  const moc = [], fx = [], A = { idx: 0, s, T: { sp }, spReady: day, meter: day ? 5 : 3 }, M = Object.create(Math); M.random = () => hat;
  const P = { ten: 'P' }, chon = [], IN = { held: false, k: 'giu' }, mark = { visible: true, ve: 0 }, MPX = { evOut: [[2, 'pop', 'Của anh!', 0, 0, 0, 'call'], [2, 'pop', 'Dink', 0, 0, 0, 'shot'], [1.9, 'pop', 'Để em!', 0, 0, 0, 'call']] };
  const c = vm.createContext({ $: () => ({ querySelectorAll: () => [{ remove: () => fx.push('bỏ gọi') }] }), MPX, r3: v => +v.toFixed(3), now: 2, dbl, P, IN, mark, autoP: false, queueMicrotask, playerMark: () => { mark.visible = true; mark.ve++; }, assignRecv: () => { chon.push([c.B.special, [...c.B.kick]]); return nhan === 'P' ? P : {}; }, V3, stepBall: LOI.stepBall, W, L, K, G, BR, NETH, Math: M, drill, B: null, stats: { specials: [0, 0] }, awayX: () => doi, onHook: (e, f) => e === 'hit' && moc.push(f), spFx: (a, id) => fx.push(id), meterUI: () => fx.push('vach') });
  vm.runInContext(cat('function phys(s,dt', '// độ cao vượt lưới: nguồn') + cat('function shotVel(', '\nconst VZONE') + cat('function bouncePoint(', '\n// ') + cat('const RIB=', '// Bốn chiêu của Serene') + ';this.aim=aimShot;this.phys=phys', c);
  const B = c.B = { p: new V3(p[0], p[1], p[2] * s), v: new V3(), w, live: true, hits: 6, lastA: A, netted: false, kick: 0, special: null, shot: { kind: 'dink', T } };
  B.v.copy(c.aim(B.p, tx, -s * tz, T, w, .12));
  return { c, B, A, fx, chon, IN, mark, MPX, danh: (kind = 'dink') => moc.forEach(f => f(A, kind)), bay() { const q = { p: B.p.clone(), v: B.v.clone(), w: B.w, netted: false, kick: B.kick && B.kick.slice() }, nay = []; let luoi = null; for (let i = 0; i < 400 && nay.length < 2; i++) { const z0 = q.p.z; c.phys(q, 1 / 120, v => { nay.push(v); return false; }); if (luoi === null && Math.sign(z0) !== Math.sign(q.p.z)) luoi = q.p.y; } return { nay, luoi }; } };
}

test('RS-1 đầy Hứng khởi: Dink và Drop qua lưới, nảy trong bếp rồi lượn hẳn ra ngoài biên trước lần nảy hai, ở cả hai bên sân', () => {
  for (const s of [1, -1]) for (const doi of [.8, -.8]) for (const kind of ['dink', 'drop']) for (const hat of [0, .5, .999]) for (const p of [[0, .55, 2.6], [1.8, .4, 3.2], [-2, .9, 2.4], [0, .5, 6]]) {
    const q = san({ s, doi, hat, p, T: p[2] > 5 ? 1.4 : .95 }); q.danh(kind); const { nay: [a, b], luoi } = q.bay(), ben = Math.sign(doi);
    assert.equal(q.B.special, 'ribbon'); assert.ok(luoi > NETH + BR, 'qua lưới ' + luoi); assert.ok(a.z * s < 0 && Math.abs(a.z) < K && Math.abs(a.x) < W / 2 - .3, JSON.stringify(a));
    assert.ok(b.x * ben > W / 2 && b.x * ben < W / 2 + 3 && b.z * s < 0, 'lượn ra biên ' + JSON.stringify(b)); assert.ok((b.x - a.x) * ben > 1.2);
    assert.deepEqual([q.A.spReady, q.A.meter, q.c.stats.specials[0]], [false, 0, 1]); assert.deepEqual(q.fx, ['ribbon', 'vach']); assert.equal(q.B.shot.tx, +q.B.shot.tx.toFixed(2));
  }
});
test('RS-2 cú hỏng thì không tung chiêu, vạch Hứng khởi giữ nguyên', () => {
  for (const o of [{ tx: 4.2 }, { tz: 9, T: 1.2 }]) { const q = san(o), v = q.B.v.toArray(); q.danh(); assert.equal(q.B.special, null); assert.deepEqual(q.B.v.toArray(), v); assert.deepEqual([q.A.spReady, q.A.meter, q.B.kick], [true, 5, 0]); }
  const q = san(); q.B.v = new V3(0, 1, -4); q.danh(); assert.equal(q.B.special, null); assert.ok(q.A.spReady); // chạm lưới
});
test('RS-3 chỉ Camille, chỉ Dink và Drop, chỉ khi đầy vạch, không trong bài luyện tập', () => {
  for (const [o, kind] of [[{ sp: 'lowdink' }, 'dink'], [{ day: false }, 'dink'], [{ drill: {} }, 'dink'], [{}, 'drive'], [{}, 'lob'], [{}, 'slice'], [{}, 'serve'], [{}, 'short'], [{}, 'smash']]) { const q = san(o); q.danh(kind); assert.equal(q.B.special, null, kind + JSON.stringify(o)); assert.equal(q.B.kick, 0); }
});
test('RS-4 nảy lệch là phần thêm: cú có kick hai số như cũ thì đường bóng không đổi', () => {
  const q = san(); q.B.kick = [.96, 1.04]; const a = q.bay().nay[1]; q.B.kick = [.96, 1.04, 0]; assert.deepEqual({ ...q.bay().nay[1] }, { ...a });
});
test('RS-5 móc đăng ký trước mọi móc hit khác; các móc sau đọc B.special', () => {
  const i = html.indexOf("onHook('hit'"), r = html.indexOf('const RIB='); assert.ok(r > 0 && r < i && i < html.indexOf('// Bốn chiêu của Serene'));
  assert.ok(!/onHook\('hit',\(A,[^)]*special\)/.test(html)); for (const x of ["T==='sp2'&&B.special", 'P.spReady||!!B.special', 'sn.hit(k,n,g?.g,B.special)']) assert.ok(html.includes(x), x);
});
test('RS-7 trận đôi: chọn lại người đỡ theo đường bóng mới, đúng một lần; vòng dưới sân theo người đỡ mới', async () => {
  for (const nhan of ['P', 'P2']) { const q = san({ dbl: true, nhan }); q.danh(); assert.equal(q.chon.length, 1); assert.equal(q.chon[0][0], 'ribbon'); assert.equal(q.chon[0][1].length, 3); assert.ok(q.fx.includes('bỏ gọi')); assert.deepEqual(q.MPX.evOut.map(e => e[2]), ['Dink', 'Để em!']); await null; assert.equal(q.mark.visible, nhan === 'P'); assert.equal(q.IN.k, nhan === 'P' ? null : 'giu'); }
  const hong = san({ dbl: true, tx: 4.2 }); hong.danh(); assert.equal(hong.chon.length, 0); const don = san(); don.danh(); assert.equal(don.chon.length, 0);
  const cu = san({ dbl: true, nhan: 'P' }); cu.danh(); cu.B.hits++; cu.mark.ve = 0; await null; assert.equal(cu.mark.ve, 0); // cú sau đã đánh thì thôi vẽ
});
test('RS-6 chín người chọn được, mỗi người một chiêu', () => { assert.equal(new Set(NV.map(k => TRAIT[k].sp)).size, 9); assert.equal(TRAIT.camille.sp, 'ribbon'); assert.equal(new Set([...NV, ...NV_CU].map(k => TRAIT[k].spName)).size, 10); });
