// Đánh đôi 2v2 (Ngày 5, PR 1): lõi chung (ghế, người nhận, chỗ đứng, phân công bóng) và trọng tài đôi.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  COURT, scorePoint, seatMate, startDoubles, receiverOf, doublesSpots, serverNumber, assignBall, maySave, ASSIGN,
  Trajectory, sideSign, teamOf, pathHits,
} from '../src/shared.js';
import { DoublesEngine } from '../src/doubles-engine.ts';
import { simDoubles } from './sim2.mjs';

const { L, K } = COURT;

function play(st, w) {
  const r = scorePoint(st, w, seatMate);
  return { ...st, score: r.score, server: r.server, doubles: r.doubles, last: r };
}

test('Chuẩn mở đầu 0–0–2; A1 thua, B1 thua, B2 giao từ ô trái cho A2 khi vẫn 0–0', () => {
  let st = { rules: 'std', target: 11, score: [0, 0], server: 0, doubles: startDoubles(0) };
  assert.equal(serverNumber('std', st.doubles), 2);
  assert.equal(st.doubles.sv, 'A1');
  assert.equal(receiverOf(st.doubles, 0), 'B1');
  st = play(st, 1); // A1 thua pha: đổi giao ngay vì đội A chỉ có một lượt
  assert.equal(st.last.kind, 'side-out');
  assert.deepEqual(st.score, [0, 0]);
  assert.equal(st.doubles.sv, 'B1');
  assert.equal(serverNumber('std', st.doubles), 1);
  assert.equal(receiverOf(st.doubles, 1), 'A1');
  st = play(st, 0); // B1 thua pha: đồng đội B2 giao
  assert.equal(st.last.kind, 'second-server');
  assert.deepEqual(st.score, [0, 0]);
  assert.equal(st.doubles.sv, 'B2');
  assert.equal(serverNumber('std', st.doubles), 2);
  const sp = doublesSpots(st.doubles, 1);
  assert.equal(sp.server, 'B2');
  assert.equal(sp.receiver, 'A2');
  assert.equal(sp.fromRight, false, 'B2 đứng ô trái');
  // ô trái của đội B (nhìn về +z) là x > 0
  assert.ok(sp.pos.B2.x > 0 && sp.pos.B2.z < 0);
  // người nhận đứng chéo: ô trái của đội A là x < 0
  assert.ok(sp.pos.A2.x < 0 && sp.pos.A2.z > 0);
});

test('trọng tài đôi đi đúng chuỗi A1 thua, B1 thua, B2 giao cho A2 (luật Chuẩn, quá 10 giây chưa giao)', () => {
  const e = new DoublesEngine({ rules: 'std', seed: 3 });
  e.start();
  const evs = [];
  const step = (cond) => { for (let i = 0; i < 6000 && !cond(); i++) { e.advance(1 / 60); evs.push(...e.drain()); } };
  const serves = () => evs.filter((x) => x.type === 'serve');
  step(() => serves().length === 3);
  const [s1, s2, s3] = serves();
  assert.deepEqual([s1.serverSeat, s1.receiverSeat, s1.serverNumber], ['A1', 'B1', 2]);
  assert.deepEqual([s2.serverSeat, s2.receiverSeat, s2.serverNumber], ['B1', 'A1', 1]);
  assert.deepEqual([s3.serverSeat, s3.receiverSeat, s3.serverNumber], ['B2', 'A2', 2]);
  assert.deepEqual(s3.score, [0, 0]);
  assert.ok(s3.serveX > 0, 'B2 giao từ ô trái của đội B (x > 0)');
  assert.deepEqual(s3.pos.B2, doublesSpots({ num: 2, sv: 'B2', right: ['A1', 'B1'] }, 1).pos.B2);
  const pts = evs.filter((x) => x.type === 'point');
  assert.deepEqual(pts.map((p) => [p.winner, p.fault, p.kind]), [[1, 'A1', 'side-out'], [0, 'B1', 'second-server']]);
});

test('luật Nhanh: bên giao ghi điểm thì người giao đổi ô; bên nhận ghi điểm thì người đứng đúng ô theo điểm giao', () => {
  let st = { rules: 'fast', target: 11, score: [0, 0], server: 0, doubles: startDoubles(0) };
  st = play(st, 0);
  assert.deepEqual(st.score, [1, 0]);
  assert.equal(st.doubles.sv, 'A1');
  assert.deepEqual(st.doubles.right, ['A2', 'B1']);
  assert.equal(doublesSpots(st.doubles, 0).fromRight, false, 'điểm lẻ: A1 giao từ ô trái');
  assert.equal(receiverOf(st.doubles, 0), 'B2');
  st = play(st, 1); // B ghi điểm 1 (lẻ): B1 sang ô trái, B2 đứng ô phải và giao từ ô phải (14.A.4, 5.B.3)
  assert.deepEqual(st.score, [1, 1]);
  assert.equal(st.doubles.sv, 'B2');
  assert.deepEqual(st.doubles.right, ['A2', 'B2']);
  assert.equal(doublesSpots(st.doubles, 1).fromRight, true, 'đổi giao: giao từ ô phải');
  assert.equal(receiverOf(st.doubles, 1), 'A2', 'người nhận chéo: ô phải của A (A2, vì A có 1 điểm nên A1 đứng trái)');
  st = play(st, 0); // A ghi điểm 2 (chẵn): A1 về ô phải và giao
  assert.deepEqual(st.score, [2, 1]);
  assert.deepEqual(st.doubles.right, ['A1', 'B2']);
  assert.equal(st.doubles.sv, 'A1');
  assert.equal(doublesSpots(st.doubles, 0).fromRight, true);
});

test('chỗ đứng khi giao giống serveSpots2 offline', () => {
  const sp = doublesSpots(startDoubles(0), 0);
  const xs = 1.05;
  assert.deepEqual(sp.pos.A1, { x: xs, z: L / 2 + 0.35 });
  assert.deepEqual(sp.pos.B1, { x: -xs * 1.35, z: -(L / 2 + 0.25) });
  assert.deepEqual(sp.pos.A2, { x: -xs * 1.55, z: L / 2 + 0.15 });
  assert.deepEqual(sp.pos.B2, { x: xs * 1.4, z: -(K + 0.4) });
  assert.equal(sp.serveX, xs);
  assert.deepEqual(sp.contact, { x: xs, y: 0.95, z: L / 2 + 0.35 - 0.15 });
  const spB = doublesSpots(startDoubles(1), 1);
  assert.equal(spB.server, 'B1');
  assert.equal(spB.receiver, 'A1');
  assert.ok(spB.serveX < 0, 'ô phải của đội B là x < 0');
});

test('phân công bóng: quả giao cho người nhận, kịp cả hai thì người gần, bot nhường người thật', () => {
  const c = (seat, dist, slack, bot = false, plan = true) => ({ seat, dist, slack, bot, plan });
  assert.deepEqual(assignBall(1, 'B1', [c('B1', 3, -1), c('B2', 0.5, 1)]), { seat: 'B1', why: 'receiver', reachable: false });
  assert.equal(assignBall(3, 'B1', [c('B1', 3, 0.6), c('B2', 1.2, 0.9)]).seat, 'B2');
  assert.equal(assignBall(3, 'B1', [c('B1', 3, 0.6), c('B2', 1.2, 0.9)]).why, 'closer');
  assert.deepEqual(assignBall(3, 'B1', [c('B1', 1, 0.1), c('B2', 2, -0.3)]), { seat: 'B1', why: 'reach', reachable: true });
  assert.deepEqual(assignBall(4, 'A1', [c('A1', 1, 0.8, true), c('A2', 2.5, 0.4)]), { seat: 'A2', why: 'human', reachable: true });
  // người thật không kịp thì bot vẫn đánh
  assert.equal(assignBall(4, 'A1', [c('A1', 1, 0.8, true), c('A2', 5, -0.4)]).seat, 'A1');
  // không có chỗ chạm (bóng ra ngoài): người kia
  assert.equal(assignBall(4, 'A1', [c('A1', 99, -9, false, false), c('A2', 2, 0.3)]).seat, 'A2');
});

test('cứu bóng: đồng đội được đánh khi gần hơn ít nhất 0,8 m hoặc người được phân công không thể tới', () => {
  const a = { seat: 'A1', why: 'closer', reachable: true };
  assert.equal(ASSIGN.saveCloser, 0.8);
  assert.ok(maySave('A1', a, 1.5, 1.5));
  assert.ok(!maySave('A2', a, 0.9, 1.6));
  assert.ok(maySave('A2', a, 0.8, 1.6));
  assert.ok(maySave('A2', { ...a, reachable: false }, 1.4, 1.5));
});

// ---------- đánh bóng thật trên trọng tài ----------

function toServe(e) {
  if (e.phase === 'waiting') e.start();
  for (let i = 0; i < 1200 && e.phase !== 'serve'; i++) e.advance(1 / 120);
  e.drain();
  const r = e.serve(e.serverSeat, { k: 'giu', aim: 0 });
  assert.ok(r.ok, 'giao: ' + r.reason);
  const evs = e.drain();
  return { launch: evs.find((x) => x.type === 'launch'), assign: evs.find((x) => x.type === 'assign') };
}

/** Cho ghế `seat` chạy hợp lệ tới chỗ đón quả `launch` sau lần nảy đầu (hoặc vô lê nếu volley), trả vị trí và lúc chạm. */
function reachBall(e, seat, launch, { volley = false, escort = null } = {}) {
  const tr = new Trajectory(launch.p, launch.v, launch.w);
  const s = sideSign(teamOf(seat));
  const from = e.now - launch.t;
  for (let i = Math.ceil(from * 120) + 6; i < 600; i++) {
    const dt = i / 120, st = tr.at(dt);
    const nb = tr.bouncesBefore(dt).filter((b) => b.p.z * s > 0).length;
    const ok = volley ? nb === 0 && st.p.z * s > K + 0.3 && st.p.y > 0.4 && st.p.y < 1.5 : nb === 1 && st.v.y < 0 && st.p.y < 1.0 && st.p.y > 0.3;
    if (!ok) continue;
    // đứng lệch 0,5 m về phía bóng tới vợt mà không trúng người (10.C.3)
    const side = -1, stand = { x: st.p.x - 0.5, z: st.p.z };
    if (pathHits(tr, from, dt - 1 / 120, stand)) continue;
    const start = e.position(seat);
    if (Math.hypot(stand.x - start.x, stand.z - start.z) / 4.5 > dt - from - 0.05) continue;
    const tHit = launch.t + dt;
    let pos = { ...start };
    let ep = escort ? e.position(escort) : null;
    while (e.now < tHit - 1e-9) {
      const step = Math.min(1 / 120, tHit - e.now);
      e.advance(step);
      const dx = stand.x - pos.x, dz = stand.z - pos.z, dd = Math.hypot(dx, dz), mv = 4.5 * step;
      pos = dd <= mv ? { ...stand } : { x: pos.x + dx / dd * mv, z: pos.z + dz / dd * mv };
      assert.ok(e.move(seat, { x: pos.x, z: pos.z, t: e.now }).ok);
      if (escort) {
        // người đi kèm chạy tới đứng sát bóng hơn (cách 0,3 m, phía bên kia, ngoài đường bóng)
        const ex = st.p.x - side * 0.3;
        const gx = ex - ep.x, gz = st.p.z - ep.z, gd = Math.hypot(gx, gz);
        ep = gd <= mv ? { x: ex, z: st.p.z } : { x: ep.x + gx / gd * mv, z: ep.z + gz / gd * mv };
        assert.ok(e.move(escort, { x: ep.x, z: ep.z, t: e.now }).ok);
      }
    }
    return { t: tHit, st };
  }
  return null;
}

test('quả giao: người không phải người nhận chạm bóng thì mất điểm (Sai người đỡ giao)', () => {
  const e = new DoublesEngine({ seed: 7 });
  const { launch, assign } = toServe(e);
  assert.equal(assign.seat, 'B1');
  assert.equal(assign.why, 'receiver');
  const c = reachBall(e, 'B2', launch);
  assert.ok(c, 'B2 tới được bóng');
  assert.ok(e.hit('B2', { t: c.t, kind: 'drive', aim: 0, rel: -0.1 }).ok);
  const p = e.drain().find((x) => x.type === 'point');
  assert.deepEqual([p.winner, p.reason, p.fault], [0, 'Sai người đỡ giao', 'B2']);
});

test('mỗi lượt bóng chỉ một cú: đồng đội đánh sau bị taken; đánh lại quả của mình là not-your-turn', () => {
  const e = new DoublesEngine({ seed: 7 });
  const { launch } = toServe(e);
  const c = reachBall(e, 'B1', launch);
  assert.ok(e.hit('B1', { t: c.t, kind: 'drive', aim: 0, rel: -0.1 }).ok);
  assert.deepEqual(e.hit('B2', { t: c.t, kind: 'drive', aim: 0, rel: -0.1 }), { ok: false, reason: 'taken' });
  assert.deepEqual(e.hit('B1', { t: c.t, kind: 'drive', aim: 0, rel: -0.1 }), { ok: false, reason: 'not-your-turn' });
  const evs = e.drain();
  assert.equal(evs.filter((x) => x.type === 'launch').length, 1);
  const as = evs.find((x) => x.type === 'assign');
  assert.equal(as.team, 0);
  assert.ok(as.seat === 'A1' || as.seat === 'A2');
});

test('đồng đội gần bóng hơn ít nhất 0,8 m thì được cứu bóng', () => {
  const e = new DoublesEngine({ seed: 7 });
  const { launch } = toServe(e);
  const c = reachBall(e, 'B1', launch);
  e.hit('B1', { t: c.t, kind: 'drive', aim: 0, rel: -0.1 });
  const evs = e.drain();
  const l2 = evs.find((x) => x.type === 'launch');
  const as = evs.find((x) => x.type === 'assign');
  const mate = seatMate(as.seat);
  // người phụ trách đứng xa đường bóng (bước ngang 1,4 m ra phía xa chỗ bóng nảy; cũng tránh trúng người 10.C.3),
  // đồng đội đứng cách bóng 0,5 m (gần hơn ≥ 0,8 m) thì được cứu. Không phụ thuộc cú trả bóng ngẫu nhiên của seed.
  { const p = e.position(as.seat), T = new Trajectory(l2.p, l2.v, l2.w); T.extend(3);
    const bx = T.bounces[0]?.p.x ?? l2.p.x, x = p.x + (p.x >= bx ? 1.4 : -1.4);
    e['pos'][as.seat] = { x, z: p.z }; e['hist'][as.seat].push({ t: e.now, x, z: p.z }); }
  const c2 = reachBall(e, mate, l2);
  assert.ok(c2, 'đồng đội tới được bóng');
  const ap = e.position(as.seat);
  assert.ok(Math.hypot(c2.st.p.x - ap.x, c2.st.p.z - ap.z) - 0.5 >= 0.8);
  assert.ok(e.hit(mate, { t: c2.t, kind: 'drive', aim: 0, rel: -0.1 }).ok);
});

test('người phụ trách cũng đứng sát bóng thì đồng đội bị từ chối not-assigned', () => {
  const e = new DoublesEngine({ seed: 7 });
  const { launch } = toServe(e);
  const c = reachBall(e, 'B1', launch);
  e.hit('B1', { t: c.t, kind: 'drive', aim: 0, rel: -0.1 });
  const evs = e.drain();
  const l2 = evs.find((x) => x.type === 'launch');
  const as = evs.find((x) => x.type === 'assign');
  const mate = seatMate(as.seat);
  const c2 = reachBall(e, mate, l2, { escort: as.seat });
  assert.ok(c2);
  assert.deepEqual(e.hit(mate, { t: c2.t, kind: 'drive', aim: 0, rel: -0.1 }), { ok: false, reason: 'not-assigned' });
  assert.ok(e.hit(as.seat, { t: c2.t, kind: 'drive', aim: 0, rel: -0.1 }).ok, 'người phụ trách vẫn đánh được');
});

test('rớt mạng giữa pha: giao lại pha dở một lần, giữ điểm, người giao và ô đứng; rớt lần nữa trong pha đó không dừng', () => {
  const e = new DoublesEngine({ seed: 9 });
  const { launch } = toServe(e);
  const before = { score: [...e.score], sv: e.serverSeat, right: e.right, rally: e.rallyId };
  e.advance(0.3);
  assert.equal(e.pause('A2'), true);
  assert.equal(e.pause('B1'), true, 'người thứ hai rớt trong lúc dừng: chung một lần dừng');
  e.advance(1);
  assert.equal(e.phase, 'paused');
  e.resume('A2');
  assert.equal(e.phase, 'paused');
  e.resume('B1');
  const evs = e.drain();
  const sv = evs.find((x) => x.type === 'serve');
  assert.ok(sv.replay);
  assert.deepEqual([sv.score, sv.serverSeat, sv.right], [before.score, before.sv, before.right]);
  assert.equal(sv.rallyId, before.rally + 1);
  assert.equal(e.pause('A1'), false, 'pha đã giao lại: không dừng nữa (phòng cho bot vào ngay)');
  assert.equal(e.result(), null);
  assert.ok(launch);
});

test('cả đội vắng thì thua; hai đội cùng vắng thì hủy trận không thắng thua', () => {
  const a = new DoublesEngine();
  a.start();
  a.forfeit(1);
  assert.deepEqual([a.result().winner, a.result().forfeit, a.result().cancelled], [0, true, false]);
  const b = new DoublesEngine();
  b.start();
  b.cancel();
  const end = b.drain().find((x) => x.type === 'end');
  assert.deepEqual([end.winner, end.cancelled, end.forfeit], [-1, true, false]);
});

test('trận đôi tự động: 4 máy cùng chuỗi sự kiện, tỷ số khớp scorePoint, cùng seed cùng kết quả', () => {
  for (const rules of ['fast', 'std']) {
    const { result: r, seen, rejects } = simDoubles({ seed: 21, rules });
    assert.ok(r && r.winner >= 0, 'hết trận');
    for (const s of ['A2', 'B1', 'B2']) assert.deepEqual(seen[s], seen.A1, 'cùng chuỗi sự kiện ' + s);
    let st = { rules, target: 11, score: [0, 0], server: 0, doubles: startDoubles(0) };
    for (const p of r.points) { st = play(st, p.winner); assert.deepEqual(st.score, p.score); }
    assert.ok(rejects.filter((x) => ['stale', 'future', 'too-fast', 'out-of-reach'].includes(x.reason)).length <= 2, JSON.stringify(rejects));
    assert.deepEqual(simDoubles({ seed: 21, rules }).result, r);
  }
});

test('USA Pickleball 2026 11.A.2, đôi: vô lê hợp lệ ở cú thứ 4 rồi đà đưa chân vào bếp thì mất điểm, lỗi ghi cho người vô lê', () => {
  let done = false;
  for (let seed = 1; seed < 60 && !done; seed++) {
    const e = new DoublesEngine({ seed });
    const { launch, assign } = toServe(e);
    const c1 = reachBall(e, assign.seat, launch);
    if (!c1 || !e.hit(assign.seat, { t: c1.t, kind: 'drive', aim: 0, rel: -0.1 }).ok) continue;
    let evs = e.drain();
    const l2 = evs.find((x) => x.type === 'launch'), a2 = evs.find((x) => x.type === 'assign');
    if (!l2 || !a2) continue;
    // đội vừa trả giao tiến lên gần lưới (|z| = K + 1) trong 0,5 giây, tốc độ hợp lệ
    const ret = teamOf(assign.seat), sr = sideSign(ret), seats = ret === 0 ? ['A1', 'A2'] : ['B1', 'B2'];
    const pf = Object.fromEntries(seats.map((q) => [q, e.position(q)]));
    for (let i = 1; i <= 60; i++) {
      e.advance(1 / 120);
      for (const q of seats) {
        const tz = sr * (K + 1), dz = tz - pf[q].z, step = Math.sign(dz) * Math.min(Math.abs(dz), 4 * i / 120);
        e.move(q, { x: pf[q].x, z: pf[q].z + step, t: e.now });
      }
    }
    e.drain();
    const c2 = reachBall(e, a2.seat, l2);
    if (!c2 || !e.hit(a2.seat, { t: c2.t, kind: 'drive', aim: 0, rel: -0.1 }).ok) continue;
    evs = e.drain();
    const l3 = evs.find((x) => x.type === 'launch'), a3 = evs.find((x) => x.type === 'assign');
    if (!l3 || !a3 || e.phase !== 'rally') continue;
    const c3 = reachBall(e, a3.seat, l3, { volley: true });
    if (!c3 || !e.hit(a3.seat, { t: c3.t, kind: 'drive', aim: 0, rel: -0.1 }).ok) continue;
    evs = e.drain();
    if (!evs.some((x) => x.type === 'launch' && x.seat === a3.seat) && !evs.some((x) => x.type === 'launch')) continue;
    if (evs.some((x) => x.type === 'point')) continue;
    // đà: 0,25 giây sau cú vô lê, bước vào trong vạch bếp
    const s = sideSign(teamOf(a3.seat)), p0 = e.position(a3.seat);
    let pt = null;
    for (let i = 1; i <= 30 && e.phase === 'rally'; i++) {
      e.advance(1 / 120);
      e.move(a3.seat, { x: p0.x, z: p0.z + (s * (K - 0.2) - p0.z) * (i / 30), t: e.now });
      pt = pt || e.drain().find((x) => x.type === 'point');
    }
    assert.ok(pt, 'phải có lỗi đà');
    assert.deepEqual([pt.reason, pt.winner, pt.fault], ['Đà vào vùng bếp', 1 - teamOf(a3.seat), a3.seat]);
    done = true;
  }
  assert.ok(done, 'không dựng được pha vô lê cú thứ 4');
});

// dựng pha đôi tới cú vô lê hợp lệ thứ 4 (cùng cách với ca trên)
function volley4(skip = 0) {
  let found = 0;
  for (let seed = 1; seed < 60; seed++) {
    const e = new DoublesEngine({ seed });
    const { launch, assign } = toServe(e);
    const c1 = reachBall(e, assign.seat, launch);
    if (!c1 || !e.hit(assign.seat, { t: c1.t, kind: 'drive', aim: 0, rel: -0.1 }).ok) continue;
    let evs = e.drain();
    const l2 = evs.find((x) => x.type === 'launch'), a2 = evs.find((x) => x.type === 'assign');
    if (!l2 || !a2) continue;
    // đội vừa trả giao tiến lên gần lưới (|z| = K + 1) trong 0,5 giây, tốc độ hợp lệ
    const ret = teamOf(assign.seat), sr = sideSign(ret), seats = ret === 0 ? ['A1', 'A2'] : ['B1', 'B2'];
    const pf = Object.fromEntries(seats.map((q) => [q, e.position(q)]));
    for (let i = 1; i <= 60; i++) {
      e.advance(1 / 120);
      for (const q of seats) {
        const tz = sr * (K + 1), dz = tz - pf[q].z, step = Math.sign(dz) * Math.min(Math.abs(dz), 4 * i / 120);
        e.move(q, { x: pf[q].x, z: pf[q].z + step, t: e.now });
      }
    }
    e.drain();
    const c2 = reachBall(e, a2.seat, l2);
    if (!c2 || !e.hit(a2.seat, { t: c2.t, kind: 'drive', aim: 0, rel: -0.1 }).ok) continue;
    evs = e.drain();
    const l3 = evs.find((x) => x.type === 'launch'), a3 = evs.find((x) => x.type === 'assign');
    if (!l3 || !a3 || e.phase !== 'rally') continue;
    const c3 = reachBall(e, a3.seat, l3, { volley: true });
    if (!c3 || !e.hit(a3.seat, { t: c3.t, kind: 'drive', aim: 0, rel: -0.1 }).ok) continue;
    evs = e.drain();
    if (!evs.some((x) => x.type === 'launch' && x.seat === a3.seat) && !evs.some((x) => x.type === 'launch')) continue;
    if (evs.some((x) => x.type === 'point')) continue;
    if (found++ < skip) continue;
    return { e, seat: a3.seat, va: c3.t };
  }
  return null;
}

for (const stepIn of [false, true]) {
  test(`11.A.2 đôi, sau khi bóng chết: ${stepIn ? 'người vô lê bước vào bếp trong khoảng đà thì đội kia được điểm' : 'đứng yên thì giữ kết quả'}, chỉ ghi điểm một lần`, () => {
    const g = volley4();
    assert.ok(g, 'không dựng được pha');
    const { e, seat, va } = g, team = teamOf(seat), s = sideSign(team), p0 = e.position(seat);
    e.advance(0.1);
    e['award'](team, 'Bóng nảy 2 lần', null, 4, e.now); // đội vừa vô lê thắng pha khi còn trong khoảng đà
    const pts = e.drain().filter((x) => x.type === 'point');
    assert.equal(pts.length, 0, 'đang giữ kết quả');
    for (let i = 0; i < 240; i++) {
      e.advance(1 / 120);
      const z = stepIn && e.now <= va + 0.75 ? s * (K - 0.2) : p0.z;
      e.move(seat, { x: p0.x, z, t: e.now });
      pts.push(...e.drain().filter((x) => x.type === 'point'));
    }
    assert.equal(pts.length, 1, 'chỉ một lần ghi điểm');
    if (stepIn) assert.deepEqual([pts[0].winner, pts[0].reason, pts[0].fault], [1 - team, 'Đà vào vùng bếp', seat]);
    else assert.deepEqual([pts[0].winner, pts[0].reason], [team, 'Bóng nảy 2 lần']);
  });
}

// ---- Codex REVIEW #127 (0cc97f3), đôi: chạm bếp trong 200 ms chờ xác nhận bóng chết phải được tính
function pendingSetup2(skip = 0) {
  const g = volley4(skip);
  if (!g) return null;
  const { e, seat } = g, team = teamOf(seat), s = sideSign(team), va = e.now;
  e['volleyAt'] = { [seat]: va };
  e['pos'][seat] = { x: 0, z: s * 2.31 }; e['hist'][seat] = [{ t: va, x: 0, z: s * 2.31 }];
  return { e, seat, team, s, va, b: e['ball'] };
}
function runMoves2(e, seat, plan, until) {
  const pts = [];
  while (e.now < until) {
    e.advance(0.01);
    const z = plan(e.now);
    if (z != null) e.move(seat, { x: 0, z, t: e.now });
    pts.push(...e.drain().filter((x) => x.type === 'point'));
  }
  return pts;
}
for (const d of [0.35, 0.45, 0.55, null]) {
  test(`đôi, REWIND: bóng chết lúc +0,30; ${d == null ? 'đứng yên thì đội vô lê giữ điểm' : `vào bếp lúc +${d} rồi lùi ra thì đội kia được điểm`}, ghi một lần`, () => {
    const g = pendingSetup2();
    assert.ok(g);
    const { e, seat, team, s, va, b } = g;
    b.pending = { at: va + 0.3, call: { winner: team, reason: 'Bóng nảy 2 lần' } };
    const pts = runMoves2(e, seat, (t) => s * (d == null ? 2.31 : t >= va + d && t < va + d + 0.04 ? 2.26 : t >= va + d + 0.04 ? 2.4 : 2.31), va + 2);
    assert.equal(pts.length, 1, 'ghi điểm một lần');
    if (d == null) assert.deepEqual([pts[0].winner, pts[0].reason], [team, 'Bóng nảy 2 lần']);
    else assert.deepEqual([pts[0].winner, pts[0].reason, pts[0].fault], [1 - team, 'Đà vào vùng bếp', seat]);
  });
}
for (const touch of [true, false]) {
  test(`đôi, REWIND: cú trả hợp lệ báo trễ thay kết quả đang chờ; ${touch ? 'người vô lê đã chạm bếp trong lúc chờ thì lỗi đà' : 'không chạm thì pha tiếp tục'}`, () => {
    let done = false;
    for (let skip = 0; skip < 8 && !done; skip++) {
      const g = pendingSetup2(skip);
      if (!g) break;
      const { e, seat, team, s, b } = g;
      const other = 1 - team, so = sideSign(other), as = b.assign && b.assign.seat;
      if (!as || teamOf(as) !== other) continue;
      let tc = null, P = null;
      for (let k = Math.ceil((e.now - b.t0) * 120) + 8; k < (e.now - b.t0 + 0.5) * 120; k++) {
        const st = b.tr.at(k / 120), nb = b.tr.bouncesBefore(k / 120).filter((x) => x.p.z * so > 0).length;
        if (st.p.z * so > K + 0.4 && st.p.y > 0.3 && st.p.y < 1.6 && nb < 2) { tc = b.t0 + k / 120; P = st.p; break; }
      }
      if (tc == null) continue;
      for (const q of [as, seatMate(as)]) { const off = q === as ? 0.55 * (P.x > 0 ? -1 : 1) : 2.5; /* đứng lệch, không trúng người (10.C.3) */ e['pos'][q] = { x: P.x + off, z: P.z }; e['hist'][q] = [{ t: e.now, x: P.x + off, z: P.z }]; }
      b.pending = { at: tc + 0.05, call: { winner: team, reason: 'Bóng nảy 2 lần' } };
      const pts = runMoves2(e, seat, (t) => s * (touch && t >= tc + 0.07 && t < tc + 0.11 ? 2.26 : t >= tc + 0.11 ? 2.4 : 2.31), tc + 0.14);
      assert.equal(pts.length, 0, 'chưa chốt trước khi cú trả tới');
      const r = e.hit(as, { t: tc, kind: 'drive', aim: 0, rel: -0.1 });
      if (!r.ok) continue;
      const after = e.drain().filter((x) => x.type === 'point');
      if (touch) { assert.equal(after.length, 1); assert.deepEqual([after[0].winner, after[0].reason, after[0].fault], [other, 'Đà vào vùng bếp', seat]); }
      else assert.equal(after.length, 0, 'cú trả hợp lệ, pha tiếp tục');
      done = true;
    }
    assert.ok(done, 'không dựng được cú trả báo trễ');
  });
}

// ---- L2b (10.C.3): bóng trúng người, trận đôi. Trúng ai thì đội người đó mất pha, kể cả đồng đội của người vừa đánh; fault là người bị trúng.
for (const [victim, want] of [['A2', 1], ['B2', 0]]) {
  test(`10.C.3 đôi: bóng của A1 trúng ${victim === 'A2' ? 'đồng đội A2 đứng chắn phía trước' : 'người không được phân công B2'} thì đội ${want} được điểm, fault ${victim}, ghi một lần`, () => {
    const e = new DoublesEngine({ seed: 3 });
    toServe(e);
    e.drain();
    const p = { x: 0.5, y: 1, z: 6 }, v = { x: 0, y: 2.5, z: -17 };
    const tr = new Trajectory(p, v, 0);
    tr.extend(3);
    const want_z = victim === 'A2' ? 3 : -4.5;
    const st = tr.states.find((x) => (victim === 'A2' ? x.p.z < want_z : x.p.z < want_z) && x.p.y < 1.5);
    assert.ok(st);
    const far = { A1: { x: -2, z: 6.2 }, A2: { x: -2.5, z: 3 }, B1: { x: -2.5, z: -6 }, B2: { x: 2.5, z: -6 } };
    far[victim] = { x: st.p.x, z: st.p.z };
    for (const q of ['A1', 'A2', 'B1', 'B2']) { e['pos'][q] = { ...far[q] }; e['hist'][q] = [{ t: e.now - 1, ...far[q] }]; }
    e['launch']('A1', 5, 'drive', false, p, v, 0, e.now);
    const pts = [];
    for (let i = 0; i < 360; i++) { e.advance(1 / 120); pts.push(...e.drain().filter((x) => x.type === 'point')); }
    assert.equal(pts.length, 1, 'ghi một lần');
    assert.deepEqual([pts[0].winner, pts[0].reason, pts[0].fault], [want, 'Trúng người', victim]);
  });
}

// ---- Codex REVIEW #129 (25d638a): L2b-C1 và C2, trận đôi
import { BODY_TOL } from '../src/shared.js';
function body2(v, pick) {
  const e = new DoublesEngine({ seed: 3 });
  toServe(e);
  e.drain();
  const p = { x: 0.3, y: 1, z: 5.5 };
  const tr = new Trajectory(p, v, 0);
  tr.extend(3);
  const st = tr.states.find((x) => pick(x, tr));
  const pos = { A1: { x: -2, z: 6.2 }, A2: { x: -2.5, z: 3 }, B1: { x: st.p.x, z: st.p.z }, B2: { x: 2.5, z: -6 } };
  for (const q of ['A1', 'A2', 'B1', 'B2']) { e['pos'][q] = { ...pos[q] }; e['hist'][q] = [{ t: e.now - 1, ...pos[q] }]; }
  const t0 = e.now;
  e['launch']('A1', 5, 'drive', false, p, v, 0, t0);
  let tb = null;
  for (let i = 0; i < tr.steps && tb == null; i++) { const a = tr.states[i].p; if (Math.hypot(a.x - st.p.x, a.z - st.p.z) <= 0.157) tb = t0 + i / 120; }
  return { e, tr, t0, tb, spot: pos.B1 };
}
const run2 = (e, secs) => { const pts = [...e.drain().filter((x) => x.type === 'point')]; for (let i = 0; i < secs * 120; i++) { e.advance(1 / 120); pts.push(...e.drain().filter((x) => x.type === 'point')); } return pts; };

test('L2b-C1 đôi: bóng chạm thân B1 rồi nảy ra ngoài; B1 báo chạm vợt sau lúc bóng chết thì bị từ chối, Trúng người fault B1 một lần', () => {
  const { e, tr, t0, tb } = body2({ x: 0, y: 2.5, z: -24 }, (x, T) => x.p.z <= T.bounces[0].p.z + 0.2);
  const T = t0 + tr.bounces[0].dt;
  assert.ok(tb < T && T + 0.015 < tb + BODY_TOL);
  while (e.now < T + 0.025) e.advance(1 / 120);
  assert.deepEqual(e.hit('B1', { t: T + 0.015, kind: 'drive', aim: 0, rel: -0.1 }), { ok: false, reason: 'too-late' });
  const pts = run2(e, 2);
  assert.equal(pts.length, 1);
  assert.deepEqual([pts[0].winner, pts[0].reason, pts[0].fault], [0, 'Trúng người', 'B1']);
});

for (const tryHit of [false, true]) {
  test(`L2b-C2 đôi: ${tryHit ? 'có' : 'không có'} cú bị từ chối trước đó, B1 báo trễ đã né thì vẫn Ra ngoài một lần`, () => {
    const { e, tb, spot } = body2({ x: 0, y: 3.5, z: -18 }, (x) => x.p.z < -5 && x.p.y > 0.4 && x.p.y < 1.4);
    while (e.now < tb + 0.085) e.advance(1 / 120);
    if (tryHit) assert.deepEqual(e.hit('B1', { t: tb + 0.08, kind: 'drive', aim: 0, rel: -0.1 }), { ok: false, reason: 'too-late' });
    assert.ok(e.move('B1', { x: spot.x + 0.9, z: spot.z, t: tb - 0.09 }).ok);
    const pts = run2(e, 3);
    assert.equal(pts.length, 1);
    assert.deepEqual([pts[0].winner, pts[0].reason], [1, 'Ra ngoài']);
  });
}
