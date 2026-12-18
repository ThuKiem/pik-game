// World Tour: lõi dữ liệu (site/world-tour.mjs), Issue #122
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createWorldTour, SEASON, MASTERY, WT_PUBLIC, storageKey, roundCount, roundName, masteryLevel } from '../site/world-tour.mjs';

const CHARS = ['moon', 'truu', 'lyn', 'su', 'ian', 'kens'];
function mem(init = {}) {
  const m = new Map(Object.entries(init));
  return { m, getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) };
}
let clock = 1_700_000_000_000;
const tick = () => (clock += 1000);
function seq(...xs) { let i = 0; return () => xs[i++ % xs.length]; }
const mk = (storage, o = {}) => createWorldTour({ storage, chars: CHARS, now: tick, ...o });
// đánh một trận của giải id
function play(w, id, won, sa = won ? 11 : 7, sb = won ? 7 : 11) { const m = w.wtPlayNextMatch(id); return w.wtFinishMatch(m.token, { won, sa, sb }); }
// đánh tới vô địch
function champ(w, id) { let r; do r = play(w, id, true); while (r.status === 'tiep'); return r; }

test('WT1 khóa lưu riêng từng tài khoản và khách; không đụng khóa Cúp, ví Sao, xếp hạng', () => {
  const other = { pik_tour: '{"mid":{"x":1}}', pik_cups: '{"easy":1}', pik_wallet: '42', pik_items: '[]', pik_acc: '{"uid":"a"}' };
  const S = mem(other);
  const g = mk(S), u = mk(S, { owner: 'u:abc' }), v = mk(S, { owner: 'u:xyz' });
  assert.equal(g.key, 'pik_wt_v1:guest'); assert.equal(u.key, 'pik_wt_v1:u:abc'); assert.equal(storageKey('lạ'), 'pik_wt_v1:guest');
  g.wtStartEvent('cipu-open', 'moon'); champ(g, 'cipu-open');
  assert.equal(g.wtGetSummary().points, 100);
  assert.equal(u.wtGetSummary().points, 0, 'tài khoản không thấy tiến trình khách');
  u.wtStartEvent('cipu-open', 'ian'); play(u, 'cipu-open', false);
  assert.equal(u.wtGetSummary().points, 40); assert.equal(v.wtGetSummary().points, 0); assert.equal(g.wtGetSummary().points, 100);
  for (const [k, val] of Object.entries(other)) assert.equal(S.m.get(k), val, k + ' không đổi');
  assert.deepEqual([...S.m.keys()].filter(k => k.startsWith('pik_wt')).sort(), ['pik_wt_v1:guest', 'pik_wt_v1:u:abc']);
});

test('WT2 vào giải: chặng khóa, nhân vật sai, đồng đội trùng; đang dở thì khóa nhân vật, đúng nhân vật thì tiếp tục', () => {
  const w = mk(mem());
  assert.deepEqual(w.wtStartEvent('park-series', 'moon'), { ok: false, why: 'khoa' });
  assert.deepEqual(w.wtStartEvent('cipu-open', 'pikachu'), { ok: false, why: 'nhan-vat' });
  assert.equal(w.wtStartEvent('khong-co', 'moon').why, 'khong-co');
  assert.deepEqual(w.wtStartEvent('cipu-open', 'moon'), { ok: true, resumed: false });
  assert.deepEqual(w.wtStartEvent('cipu-open', 'moon'), { ok: true, resumed: true });
  const r = w.wtStartEvent('cipu-open', 'ian');
  assert.equal(r.ok, false); assert.equal(r.why, 'dang-dau'); assert.equal(r.lockedChar, 'moon');
  assert.equal(w.wtGetEvent('cipu-open').lockedChar, 'moon');
  assert.equal(w.wtGetSummary().events[0].lockedChar, 'moon');
  // thua: giải kết thúc, đổi nhân vật được
  play(w, 'cipu-open', false);
  assert.deepEqual(w.wtStartEvent('cipu-open', 'ian'), { ok: true, resumed: false });
});

test('WT3 giải đôi: cần đồng đội khác nhân vật chính; đối thủ không trùng hai nhân vật đã khóa', () => {
  const S = mem(), w = mk(S);
  // mở chặng 3 (≥ 235 điểm): vô địch chặng 1 và 2 = 300
  w.wtStartEvent('cipu-open', 'moon'); champ(w, 'cipu-open');
  w.wtStartEvent('park-series', 'moon'); champ(w, 'park-series');
  assert.equal(w.wtStartEvent('lantern-masters', 'moon').why, 'nhan-vat');
  assert.equal(w.wtStartEvent('lantern-masters', 'moon', 'moon').why, 'nhan-vat');
  assert.equal(w.wtStartEvent('lantern-masters', 'moon', 'su').ok, true);
  assert.equal(w.wtStartEvent('lantern-masters', 'moon', 'lyn').why, 'dang-dau');
  const m = w.wtPlayNextMatch('lantern-masters');
  assert.equal(m.dbl, true); assert.equal(m.me, 'moon'); assert.equal(m.mate, 'su');
  assert.ok(m.opp.name2 && m.opp.ch2);
  assert.ok(!['moon', 'su'].includes(m.opp.ch) && !['moon', 'su'].includes(m.opp.ch2));
  assert.notEqual(m.opp.ch, m.opp.ch2);
});

test('WT4 một kết quả chỉ tính một lần: token chạy hai lần, token lạ, token của trận đã bỏ dở', () => {
  const w = mk(mem());
  w.wtStartEvent('cipu-open', 'moon');
  const m = w.wtPlayNextMatch('cipu-open');
  const r1 = w.wtFinishMatch(m.token, { won: true, sa: 11, sb: 4 });
  assert.equal(r1.pointsGained, 70);
  assert.equal(w.wtFinishMatch(m.token, { won: true, sa: 11, sb: 4 }), null, 'chạy lại cùng token');
  assert.equal(w.wtFinishMatch('lạ', { won: true }), null);
  assert.equal(w.wtFinishMatch(undefined, { won: true }), null);
  // tải lại giữa trận chung kết: token cũ mất hiệu lực, cùng đối thủ
  const a = w.wtPlayNextMatch('cipu-open'), b = w.wtPlayNextMatch('cipu-open');
  assert.notEqual(a.token, b.token); assert.deepEqual(a.opp, b.opp);
  assert.equal(w.wtFinishMatch(a.token, { won: true }), null, 'token của trận bỏ dở');
  const r2 = w.wtFinishMatch(b.token, { won: true, sa: 11, sb: 9 });
  assert.equal(r2.status, 'vo-dich'); assert.equal(w.wtGetSummary().points, 100); assert.equal(w.wtGetSummary().titles, 1);
  assert.equal(w.wtFinishMatch(b.token, { won: true }), null);
  assert.equal(w.wtGetSummary().titles, 1, 'không cộng trùng danh hiệu');
});

test('WT5 tải lại / đóng giữa chừng: tiến trình, nhánh đấu, trận đang chờ và đối thủ giữ nguyên', () => {
  const S = mem();
  let w = mk(S);
  w.wtStartEvent('cipu-open', 'kens'); play(w, 'cipu-open', true);
  const m = w.wtPlayNextMatch('cipu-open'); const ev = w.wtGetEvent('cipu-open');
  w = mk(S); // mở lại trang
  const ev2 = w.wtGetEvent('cipu-open');
  assert.deepEqual(ev2.bracket, ev.bracket); assert.deepEqual(ev2.nextMatch.opp, m.opp);
  assert.equal(ev2.roundIdx, 1); assert.equal(ev2.lockedChar, 'kens');
  assert.equal(w.wtGetSummary().activeEventId, 'cipu-open');
  // trận đang chờ trước khi tải lại vẫn tính được đúng một lần (kết quả về sau khi trang mới mở)
  assert.equal(w.wtFinishMatch(m.token, { won: false, sa: 8, sb: 11 }).status, 'dung');
  assert.equal(mk(S).wtFinishMatch(m.token, { won: false }), null);
  assert.equal(mk(S).wtGetSummary().events[0].best, 70);
});

test('WT6 điểm chặng = thành tích cao nhất; thi lại thấp hơn không cộng; bỏ giải giữ điểm vòng đã thắng', () => {
  const w = mk(mem());
  w.wtStartEvent('cipu-open', 'moon');
  assert.equal(play(w, 'cipu-open', false).pointsGained, 40, 'thua bán kết');
  w.wtStartEvent('cipu-open', 'moon'); champ(w, 'cipu-open');
  assert.equal(w.wtGetSummary().points, 100);
  w.wtStartEvent('cipu-open', 'lyn');
  const r = play(w, 'cipu-open', false);
  assert.equal(r.pointsGained, 0); assert.equal(r.best, 100); assert.equal(w.wtGetSummary().points, 100);
  // chặng 2: thắng Tứ kết và Bán kết rồi bỏ chung kết → Á quân 165
  w.wtStartEvent('park-series', 'truu'); play(w, 'park-series', true); play(w, 'park-series', true);
  const a = w.wtAbandonEvent('park-series');
  assert.equal(a.status, 'bo'); assert.equal(a.best, 165, 'đã vào chung kết: Á quân'); assert.equal(w.wtGetSummary().points, 265);
  assert.equal(w.wtGetEvent('park-series').status, 'da-dau');
  assert.equal(w.wtAbandonEvent('park-series'), null, 'không còn giải dở');
  // bỏ giải khi chưa đấu trận nào: không tính đã đấu, không điểm
  const w2 = mk(mem()); w2.wtStartEvent('cipu-open', 'moon');
  assert.equal(w2.wtAbandonEvent('cipu-open').points, 0);
  assert.equal(w2.wtGetSummary().events[1].status, 'khoa', 'chặng 2 vẫn khóa');
});

test('WT7 điều kiện mở theo chuỗi và báo chặng vừa mở', () => {
  const w = mk(mem());
  const s0 = w.wtGetSummary();
  assert.deepEqual(s0.events.map(e => e.status), ['mo', 'khoa', 'khoa', 'khoa']);
  assert.equal(s0.events[1].unlockReason, 'Đấu xong Cipu Open');
  assert.equal(s0.nextEventId, 'cipu-open');
  w.wtStartEvent('cipu-open', 'moon');
  assert.deepEqual(play(w, 'cipu-open', false).unlocked, ['park-series'], 'đấu xong (thua) cũng mở chặng 2');
  // Park Series: thắng Tứ kết, Bán kết, thua Chung kết → á quân 165
  w.wtStartEvent('park-series', 'moon'); play(w, 'park-series', true); play(w, 'park-series', true);
  const r = play(w, 'park-series', false);
  assert.equal(r.best, 165); assert.equal(w.wtGetSummary().points, 205); // 40 + 165
  assert.deepEqual(r.unlocked, []);
  assert.equal(w.wtGetEvent('lantern-masters').unlockReason, 'Cần 235 điểm (còn 30)');
  // Cipu Open: thắng Bán kết, thua Chung kết → á quân 70: 70 + 165 = 235, chưa có danh hiệu
  // thắng Bán kết là đã chắc á quân 70, nên chặng 3 mở ngay ở trận này
  w.wtStartEvent('cipu-open', 'moon'); const r1 = play(w, 'cipu-open', true);
  assert.equal(r1.points, 235); assert.equal(w.wtGetSummary().titles, 0);
  assert.deepEqual(r1.unlocked, ['lantern-masters']);
  const r2 = play(w, 'cipu-open', false);
  assert.equal(r2.points, 235); assert.deepEqual(r2.unlocked, [], 'thua chung kết: không cộng thêm');
  const s = w.wtGetSummary();
  assert.equal(s.events[2].status, 'mo');
  assert.equal(s.events[3].unlockReason, 'Cần 500 điểm (còn 265) · Cần 1 danh hiệu');
});

test('WT8 không bao giờ khóa hành trình: mọi chặng mở được chỉ bằng thành tích tối đa của các chặng mở trước', () => {
  const best = {}, done = new Set(); let titles = 0, changed = true;
  const open = e => { const u = e.unlock || {}; const pts = Object.values(best).reduce((a, b) => a + b, 0);
    return (u.done || []).every(d => done.has(d)) && pts >= (u.points || 0) && titles >= (u.titles || 0); };
  while (changed) { changed = false;
    for (const e of SEASON.events) if (!done.has(e.id) && open(e)) { done.add(e.id); best[e.id] = e.pts[e.pts.length - 1]; titles++; changed = true; } }
  assert.deepEqual([...done].sort(), SEASON.events.map(e => e.id).sort());
  for (const e of SEASON.events) {
    assert.equal(e.pts.length, roundCount(e.size) + 1, e.id + ': mỗi kết cục một mức điểm');
    assert.ok(e.pts.every((p, i) => i === 0 || p > e.pts[i - 1]), e.id + ': điểm tăng theo vòng');
  }
  // chạy thật: người chơi thua liên tục vẫn đi hết hành trình nhờ thi lại
  const w = mk(mem());
  for (let i = 0; i < 40 && w.wtGetSummary().events.some(e => e.status !== 'vo-dich'); i++) {
    const id = w.wtGetSummary().nextEventId, E = SEASON.events.find(e => e.id === id);
    w.wtStartEvent(id, 'su', E.dbl ? 'lyn' : undefined); champ(w, id);
  }
  assert.ok(w.wtGetSummary().events.every(e => e.status === 'vo-dich'));
  assert.equal(w.wtGetSummary().points, 1150);
});

test('WT9 hai giải cùng dở với hai nhân vật khác nhau; giải dở chơi gần nhất là activeEventId', () => {
  const w = mk(mem());
  w.wtStartEvent('cipu-open', 'moon'); play(w, 'cipu-open', false);
  w.wtStartEvent('cipu-open', 'ian'); play(w, 'cipu-open', true);
  w.wtStartEvent('park-series', 'kens'); play(w, 'park-series', true);
  const s = w.wtGetSummary();
  assert.equal(s.activeEventId, 'park-series');
  assert.deepEqual(s.events.filter(e => e.status === 'dang-dau').map(e => [e.id, e.lockedChar, e.roundName]), [['cipu-open', 'ian', 'Chung kết'], ['park-series', 'kens', 'Bán kết']]);
  w.wtPlayNextMatch('cipu-open');
  assert.equal(w.wtGetSummary().activeEventId, 'cipu-open');
  assert.equal(w.wtPlayNextMatch('cipu-open').me, 'ian'); assert.equal(w.wtPlayNextMatch('park-series').me, 'kens');
});

test('WT10 thành thạo riêng từng nhân vật: XP, cấp, danh hiệu', () => {
  const w = mk(mem());
  w.wtStartEvent('cipu-open', 'moon');
  const a = play(w, 'cipu-open', true); assert.equal(a.mastery.xpGained, MASTERY.win);
  const b = play(w, 'cipu-open', true); assert.equal(b.mastery.xpGained, MASTERY.win + MASTERY.title);
  w.wtStartEvent('cipu-open', 'lyn'); const c = play(w, 'cipu-open', false);
  assert.equal(c.mastery.char, 'lyn'); assert.equal(c.mastery.xpGained, MASTERY.loss);
  const m = w.wtGetSummary().mastery;
  assert.deepEqual([m.moon.matches, m.moon.wins, m.moon.titles, m.moon.xp], [2, 2, 1, 40]);
  assert.deepEqual([m.lyn.matches, m.lyn.wins, m.lyn.titles, m.lyn.xp], [1, 0, 0, 3]);
  assert.equal(m.su.matches, 0); assert.equal(Object.keys(m).length, CHARS.length);
  w.wtStartEvent('cipu-open', 'moon'); const d = play(w, 'cipu-open', true);
  assert.equal(d.mastery.level, 2); assert.equal(d.mastery.levelUp, true);
  assert.deepEqual(masteryLevel(0), { level: 1, xp: 0, next: 50 }); assert.equal(masteryLevel(10000).next, null);
});

test('WT11 dữ liệu hỏng hay khác phiên bản: không ném lỗi, bỏ phần hỏng', () => {
  for (const bad of ['{', 'null', '[]', '{"v":2}', '{"v":1,"season":"khac"}', '{"v":1,"season":"thu-1","ev":"x","run":[],"mas":5}']) {
    const w = mk(mem({ 'pik_wt_v1:guest': bad }));
    assert.equal(w.wtGetSummary().points, 0, bad);
    assert.equal(w.wtStartEvent('cipu-open', 'moon').ok, true, bad);
  }
  const s = { v: 1, season: 'thu-1', ev: { 'cipu-open': { best: 70, titles: 0, done: 1 }, 'la': { best: 999 } },
    run: { 'cipu-open': { char: 'pikachu', seed: 1, round: 0, res: [] }, 'park-series': { char: 'moon', seed: 5, round: 9, res: [] } },
    mas: { moon: { m: 1, w: 1, titles: 0, xp: 10 }, pikachu: { xp: 1 } }, used: ['a', 5], last: { eventId: 'la' } };
  const w = mk(mem({ 'pik_wt_v1:guest': JSON.stringify(s) }));
  const sum = w.wtGetSummary();
  assert.equal(sum.points, 70); assert.equal(sum.activeEventId, null); assert.equal(sum.mastery.moon.xp, 10);
  assert.ok(!('pikachu' in sum.mastery)); assert.equal(w.wtGetLastResult(), null);
});

test('WT12 hết dung lượng khi lưu: không ném lỗi, báo saveOk:false, tiến trình còn trong phiên', () => {
  const S = mem(); let full = false;
  const Q = { getItem: S.getItem, setItem: (k, v) => { if (full) { const e = new Error('quota'); e.name = 'QuotaExceededError'; throw e; } S.setItem(k, v); } };
  const w = mk(Q);
  w.wtStartEvent('cipu-open', 'moon'); full = true;
  const r = play(w, 'cipu-open', true);
  assert.equal(r.status, 'tiep'); assert.equal(w.wtGetSummary().saveOk, false); assert.equal(w.wtGetSummary().points, 70);
  full = false; play(w, 'cipu-open', true);
  assert.equal(w.wtGetSummary().saveOk, true); assert.equal(mk(S).wtGetSummary().points, 100, 'lần lưu sau ghi đủ');
  // không có bộ nhớ (chế độ riêng tư chặn): vẫn chạy trong phiên
  const n = createWorldTour({ storage: null, chars: CHARS }); n.wtStartEvent('cipu-open', 'su');
  assert.equal(n.wtGetEvent('cipu-open').lockedChar, 'su');
});

test('WT13 nhánh đấu: dựng lại giống nhau từ hạt giống; đủ trận mỗi vòng; đối thủ không trùng nhân vật đã khóa', () => {
  for (let i = 0; i < 60; i++) {
    const w = mk(mem(), { random: seq(i / 60, 0.37, 0.71) });
    const E = SEASON.events[1], me = CHARS[i % 6];
    // mở chặng 2 nhanh: đấu xong chặng 1
    w.wtStartEvent('cipu-open', me); play(w, 'cipu-open', false);
    w.wtStartEvent(E.id, me);
    for (let r = 0; r < roundCount(E.size); r++) {
      const ev = w.wtGetEvent(E.id), m = ev.nextMatch;
      assert.notEqual(m.opp.ch, me); assert.equal(m.roundName, roundName(E.size, r));
      assert.equal(ev.bracket[r].matches.length, E.size / 2 ** (r + 1));
      assert.deepEqual(w.wtGetEvent(E.id).bracket, ev.bracket);
      const res = play(w, E.id, true);
      if (r < roundCount(E.size) - 1) assert.equal(res.status, 'tiep'); else assert.equal(res.status, 'vo-dich');
    }
  }
  assert.equal(roundName(8, 0), 'Tứ kết'); assert.equal(roundName(16, 0), 'Vòng 1/8'); assert.equal(roundName(4, 1), 'Chung kết');
});

test('WT14 tách biệt: module không chạm DOM, mạng, ví Sao hay khóa khác; bản công khai vẫn "Sắp mở"', () => {
  const src = fs.readFileSync(new URL('../site/world-tour.mjs', import.meta.url), 'utf8').replace(/\/\/.*$/gm, '');
  for (const bad of ['document', 'window', 'localStorage', 'fetch(', 'STAR', 'pik_wallet', 'pik_tour', 'pik_cups', 'earn(']) assert.ok(!src.includes(bad), 'không dùng ' + bad);
  assert.equal(WT_PUBLIC, false);
  const html = fs.readFileSync(new URL('../site/index.html', import.meta.url), 'utf8');
  assert.match(html, /id="hTourSlot" hidden/); assert.match(html, /worldTourOpen:false/);
  const w = mk(mem()); w.wtStartEvent('cipu-open', 'moon');
  assert.equal(w.wtGetEvent('cipu-open').rewardsPreview, null, 'chưa có thưởng');
});

test('WT15 mốc Trung duyệt: 234 còn khóa Lantern Masters, 235 mở không cần danh hiệu; Arena Finals vẫn cần danh hiệu', () => {
  assert.deepEqual(SEASON.events.map(e => e.unlock), [{}, { done: ['cipu-open'] }, { points: 235 }, { points: 500, titles: 1 }]);
  assert.deepEqual(SEASON.events.map(e => e.pts), [[40, 70, 100], [50, 110, 165, 200], [80, 180, 280, 350], [120, 270, 410, 500]]);
  assert.deepEqual([MASTERY.win, MASTERY.loss, MASTERY.title, MASTERY.levels], [10, 3, 20, [0, 50, 150, 300, 500]]);
  const at = (a, b, titles = 0) => mk(mem({ 'pik_wt_v1:guest': JSON.stringify({ v: 1, season: 'thu-1',
    ev: { 'cipu-open': { best: a, titles, done: 1 }, 'park-series': { best: b, titles: 0, done: 1 } }, run: {}, mas: {}, last: null, used: [] }) }));
  const w234 = at(70, 164), w235 = at(70, 165);
  assert.equal(w234.wtGetSummary().points, 234);
  assert.equal(w234.wtGetEvent('lantern-masters').unlocked, false);
  assert.equal(w234.wtGetEvent('lantern-masters').unlockReason, 'Cần 235 điểm (còn 1)');
  assert.equal(w234.wtStartEvent('lantern-masters', 'moon', 'su').why, 'khoa');
  assert.equal(w235.wtGetSummary().titles, 0);
  assert.equal(w235.wtGetEvent('lantern-masters').unlocked, true);
  assert.equal(w235.wtStartEvent('lantern-masters', 'moon', 'su').ok, true);
  // Arena Finals: đủ 500 điểm nhưng chưa có danh hiệu thì vẫn khóa; có 1 danh hiệu thì mở
  const big = t => mk(mem({ 'pik_wt_v1:guest': JSON.stringify({ v: 1, season: 'thu-1',
    ev: { 'cipu-open': { best: 70, titles: 0, done: 1 }, 'park-series': { best: 165, titles: 0, done: 1 }, 'lantern-masters': { best: t ? 350 : 280, titles: t, done: 1 } }, run: {}, mas: {}, last: null, used: [] }) }));
  assert.equal(big(0).wtGetSummary().points, 515);
  assert.equal(big(0).wtGetEvent('arena-finals').unlockReason, 'Cần 1 danh hiệu');
  assert.equal(big(0).wtStartEvent('arena-finals', 'moon').why, 'khoa');
  assert.equal(big(1).wtGetEvent('arena-finals').unlocked, true);
});
