// World Tour · nối trận (WT6): site/world-tour-tran.mjs và đoạn nối trong index.html
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createTourMatch, tourDiff, tourPick } from '../site/world-tour-tran.mjs';
import { SEASON } from '../site/world-tour.mjs';

const CHARS = ['moon', 'truu', 'lyn', 'su', 'ian', 'kens'];
const mem = () => { const m = new Map(); return { m, getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };
let t = 1_700_000_000_000; const now = () => (t += 1000);

test('WT6-1 trận Tour: begin → track → finish ghi WT1 và WT3 một lần; token cũ không ghi lại', () => {
  const S = mem(), br = createTourMatch({ storage: S, chars: CHARS, now });
  br.tour.wtStartEvent('cipu-open', 'moon');
  const m = br.begin('cipu-open');
  assert.equal(m.eventId, 'cipu-open'); assert.equal(m.to, 11); assert.equal(m.court, 'hanoi'); assert.ok(m.opp && CHARS.includes(m.opp.ch));
  const out = br.finish(true, 11, 7);
  assert.equal(out.result.status, 'tiep'); assert.equal(out.result.pointsGained, 70);
  assert.deepEqual(out.newIds.sort(), ['ao-binh-minh-ho-tay', 'bang-co-tay-la-sau', 'nhan-ho-guom']);
  assert.equal(out.newNames.length, 3); assert.ok(out.newNames.includes('Nhãn dán Hồ Gươm'));
  assert.equal(br.finish(true, 11, 0), null, 'không có trận đang đánh');
  assert.equal(br.tour.wtFinishMatch(m.token, { won: true, sa: 11, sb: 0 }), null, 'token đã dùng');
  assert.ok(S.m.has('pik_wt_v1:guest') && S.m.has('pik_wtr_v1:guest'));
  assert.deepEqual([...S.m.keys()].sort(), ['pik_wt_v1:guest', 'pik_wtr_v1:guest'], 'chỉ ghi hai khóa Tour');
});

test('WT6-2 lội ngược dòng: điểm bị dẫn lớn nhất theo từng điểm; Chơi lại tính lại từ đầu', () => {
  const br = createTourMatch({ storage: mem(), chars: CHARS, now });
  br.tour.wtStartEvent('cipu-open', 'moon');
  br.begin('cipu-open');
  for (const [a, b] of [[0, 3], [1, 6], [4, 6]]) br.track(a, b);
  assert.equal(br.deficit(), 5);
  br.restart(); assert.equal(br.deficit(), 0, 'Chơi lại');
  for (const [a, b] of [[0, 2], [2, 7], [9, 9]]) br.track(a, b);
  const out = br.finish(true, 11, 9);
  assert.equal(out.maxDeficit, 5); assert.ok(out.newIds.includes('huy-hieu-nguoc-dong'));
  br.begin('cipu-open'); br.track(0, 4);
  assert.ok(!br.finish(true, 11, 4).newIds.includes('huy-hieu-nguoc-dong'));
});

test('WT6-3 thua dừng giải; đôi dùng đồng đội đã khóa; bỏ dở giữa trận rồi mở lại cấp token mới cùng vòng', () => {
  const br = createTourMatch({ storage: mem(), chars: CHARS, now });
  br.tour.wtStartEvent('cipu-open', 'lyn');
  br.begin('cipu-open'); const lose = br.finish(false, 6, 11);
  assert.equal(lose.result.status, 'dung'); assert.equal(br.begin('cipu-open'), null, 'giải đã dừng');
  const S = mem();
  S.setItem('pik_wt_v1:guest', JSON.stringify({ v: 2, season: 'mua-1', ev: {}, run: {}, mas: {}, last: null, used: [], open: ['lantern-masters'], mates: {} }));
  const b2 = createTourMatch({ storage: S, chars: CHARS, now });
  b2.tour.wtStartEvent('lantern-masters', 'moon', 'su');
  const m1 = b2.begin('lantern-masters');
  assert.equal(m1.dbl, true); assert.equal(m1.mate, 'su'); assert.equal(m1.me, 'moon');
  // tải lại giữa trận: cầu mới, trận cũ chưa ghi; mở lại cùng vòng với token mới
  const b3 = createTourMatch({ storage: S, chars: CHARS, now });
  const m2 = b3.begin('lantern-masters');
  assert.notEqual(m2.token, m1.token); assert.equal(m2.roundIdx, m1.roundIdx);
  assert.equal(b3.tour.wtFinishMatch(m1.token, { won: true }), null, 'token bỏ dở không ghi được');
  assert.equal(b3.finish(true, 11, 5).result.status, 'tiep');
});

test('WT6-4 nhân vật: bốn người khác nhau, tự thay khi trùng hoặc không có', () => {
  assert.deepEqual(tourPick({ me: 'moon', opp: { ch: 'lyn' } }, CHARS), { me: 'moon', ai: 'lyn' });
  assert.deepEqual(tourPick({ me: 'moon', opp: { ch: 'moon' } }, CHARS), { me: 'moon', ai: 'truu' });
  const p = tourPick({ me: 'moon', dbl: true, mate: 'su', opp: { ch: 'su', ch2: 'la' } }, CHARS);
  assert.equal(new Set(Object.values(p)).size, 4); assert.equal(p.mate, 'su');
});

test('WT6-5 độ khó theo vòng (Trung 25/12): vòng đầu nhẹ hơn, chung kết đúng sức; mức Dễ giữ cách cũ', () => {
  const D0 = { err: 0, missEasy: 0.01, missForced: 0.2, react: 0.05, sp: 1.18, iq: 1.3, read: 0.97 };
  const dau = tourDiff(D0, { err: 1.4, react: 1.25, sp: 0.96, lv: 0.75 }), cuoi = tourDiff(D0, { err: 0.8, react: 0.85, sp: 1.04, lv: 1.1 });
  assert.ok(dau.missEasy > D0.missEasy && dau.missForced > D0.missForced && dau.react > D0.react && dau.sp < D0.sp && dau.iq < D0.iq);
  assert.deepEqual(cuoi, D0);
  const E0 = { err: 0.1, react: 0.2, sp: 1, iq: 1, read: 0.9 }, e = tourDiff(E0, { err: 1.05, react: 1.05, sp: 1, lv: 0.9 });
  assert.ok(Math.abs(e.err - 0.105) < 1e-9 && Math.abs(e.iq - 0.9) < 1e-9);
  assert.ok(tourDiff({ ...E0, read: 0.97 }, { lv: 1.1 }).read <= 0.98);
  assert.deepEqual(tourDiff(E0, null), E0);
});

test('WT6-6 đi trọn mùa qua cầu: 4600 điểm, đủ 8 cúp, quà không trùng', () => {
  const br = createTourMatch({ storage: mem(), chars: CHARS, now });
  const seen = new Set();
  for (const E of SEASON.events) {
    assert.ok(br.tour.wtStartEvent(E.id, 'moon', E.dbl ? 'kens' : undefined).ok, E.id);
    let out; do { br.begin(E.id); br.track(0, 5); out = br.finish(true, 11, 5); for (const id of out.newIds) { assert.ok(!seen.has(id), id); seen.add(id); } } while (out.result.status === 'tiep');
  }
  const s = br.tour.wtGetSummary();
  assert.equal(s.points, 4600); assert.equal(s.titles, 8); assert.equal(seen.size, 50);
});

test('WT6-7 index.html: nối qua __pik.wt, nút sảnh chỉ sáng khi màn Tour đăng ký, không ghi ví Sao trong đoạn nối', () => {
  const h = fs.readFileSync(new URL('../site/index.html', import.meta.url), 'utf8');
  const a = h.indexOf('// ---- World Tour: nối trận'), b = h.indexOf('window.__pik.wt={', a);
  assert.ok(a > 0 && b > a);
  const seg = h.slice(a, h.indexOf('};', b) + 2);
  for (const bad of ['STAR.', 'wallet', 'pik_items', 'items.push']) assert.ok(!seg.includes(bad), bad);
  for (const need of ["import('./world-tour-tran.mjs')", 'br.begin(id)', 'WTX.br.finish(', 'WTX.br.track(', "DBLQ.push(", 'pik:wt-ket-qua']) assert.ok(seg.includes(need), need);
  assert.match(h, /id="hTourSlot" type="button" disabled/);
  assert.match(fs.readFileSync(new URL('../site/world-tour.mjs', import.meta.url), 'utf8'), /WT_PUBLIC = true/);
  assert.ok(h.includes('if(WTX.on&&WTX.m&&COURTS_INFO[WTX.m.court])k=WTX.m.court'), 'sân theo chặng');
  assert.ok(h.includes("S8.kind=T2.playing?'tour':WTX.on?'wt':"), 'trận Tour không nhận Sao thắng máy');
  assert.ok(h.includes('open=!!(S&&S.publicOpen&&WTX.ui)'), 'nút sảnh cần cờ mở và màn Tour');
  assert.ok(h.includes('worldTourOpen:wh.open,worldTourProgress:wh.progress'));
  assert.ok(h.includes('nw=typeof WTX!==\'undefined\'&&WTX.sum&&Number(WTX.sum.titles)||0') && h.includes('(nc+nw).toLocaleString'), 'Danh hiệu ở sảnh cộng danh hiệu Tour');
});
