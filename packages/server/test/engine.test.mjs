// Trọng tài trận 1v1: chơi hết trận, luật, và chặn gian lận. Không qua mạng.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MatchEngine, AutoPlayer, seededRand } from '../src/index.ts';
import { REWIND, REACH, MAX_SPEED } from '../src/engine.ts';
import { COURT, Trajectory, scorePoint, sideSign } from '../src/shared.js';
import { simMatch, runUntil, toServeLaunch, intercept } from './sim.mjs';

test('hai người chơi giả lập với độ trễ 150 ms khứ hồi đánh hết trận, máy chủ quyết điểm và kết quả', () => {
  const { engine, result, seen, rejects } = simMatch({ seed: 5, lat: 0.075 });
  assert.equal(engine.phase, 'ended');
  assert.ok(result);
  const [a, b] = result.score;
  const w = result.winner;
  assert.ok(result.score[w] >= 11 && result.score[w] - result.score[1 - w] >= 2, `tỷ số ${a}-${b}`);
  assert.equal(result.forfeit, false);
  assert.ok(result.points.length >= 11);
  // hai máy khách nhận cùng một chuỗi sự kiện
  assert.deepEqual(seen[0], seen[1]);
  assert.equal(seen[0].at(-1).type, 'end');
  // chuỗi điểm khớp luật tính điểm chung (packages/shared scorePoint)
  let st = { rules: 'fast', target: 11, score: [0, 0], server: 0, doubles: null };
  for (const p of result.points) {
    const r = scorePoint(st, p.winner, () => null);
    assert.deepEqual(r.score, p.score);
    assert.equal(r.server, p.server);
    st = { ...st, score: r.score, server: r.server };
  }
  // ý định hợp lệ tới trễ 75 ms vẫn được nhận (máy chủ lùi thời gian tối đa 200 ms)
  const bad = rejects.filter((r) => r.reason === 'stale' || r.reason === 'future' || r.reason === 'too-fast');
  assert.deepEqual(bad, []);
  assert.ok(result.hits[0] + result.hits[1] > 30);
});

test('cùng hạt giống và cùng ý định thì cùng kết quả', () => {
  const a = simMatch({ seed: 9, seeds: [3, 4] }).result;
  const b = simMatch({ seed: 9, seeds: [3, 4] }).result;
  assert.deepEqual(a, b);
});

test('nhiều trận với các hạt giống khác nhau đều kết thúc đúng luật', () => {
  for (let k = 0; k < 4; k++) {
    const { result } = simMatch({ seed: 100 + k, seeds: [200 + k, 300 + k], lat: 0.05 + 0.02 * k, rules: k % 2 ? 'std' : 'fast' });
    assert.ok(result, 'trận ' + k);
    const w = result.winner;
    assert.ok(result.score[w] >= 11 && result.score[w] - result.score[1 - w] >= 2);
  }
});

test('luật 10 giây: không giao thì bên nhận được điểm', () => {
  const e = new MatchEngine({ seed: 1 });
  e.start();
  runUntil(e, () => e.phase === 'serve');
  const evs = runUntil(e, (ev) => ev.some((x) => x.type === 'point'), 12);
  const pt = evs.find((x) => x.type === 'point');
  assert.equal(pt.reason, 'Quá 10 giây chưa giao');
  assert.equal(pt.winner, 1);
});

test('ý định gian lận bị từ chối và không đổi tỷ số', () => {
  const e = new MatchEngine({ seed: 2 });
  assert.equal(e.hit(1, { t: 0, kind: 'drive' }).reason, 'not-started');
  e.start();
  runUntil(e, () => e.phase === 'serve');
  assert.equal(e.serve(1, { k: 'giu' }).reason, 'not-server', 'bên nhận không được giao');
  assert.equal(e.serve(0, { k: 'point' }).reason, 'bad-input');
  assert.equal(e.hit(1, { t: e.now, kind: 'drive' }).reason, 'not-rally', 'chưa giao không đánh được');
  const L = toServeLaunch(e);
  assert.equal(e.serve(0, { k: 'giu' }).reason, 'not-rally', 'không giao hai lần');
  assert.equal(e.hit(0, { t: e.now, kind: 'drive' }).reason, 'not-your-turn', 'không tự đánh lại quả của mình');
  for (const bad of [{ t: 'x', kind: 'drive' }, { t: e.now, kind: 'point' }, { t: e.now, kind: 'drive', aim: 'x' }, { t: NaN, kind: 'drive' }, null]) {
    assert.equal(e.hit(1, bad).reason, 'bad-input');
  }
  assert.equal(e.hit(1, { t: e.now + 1, kind: 'drive' }).reason, 'future', 'báo chạm bóng ở tương lai');
  runUntil(e, () => e.now > L.t + 0.5);
  assert.equal(e.hit(1, { t: e.now - REWIND - 0.05, kind: 'drive' }).reason, 'stale', 'báo chạm quá xa trong quá khứ');
  // dịch chuyển tức thời: bị giới hạn theo tốc độ chạy
  const before = e.position(1);
  assert.equal(e.move(1, { x: 3, z: -1, t: e.now }).reason, 'too-fast');
  const after = e.position(1);
  assert.ok(Math.hypot(after.x - before.x, after.z - before.z) < 3.5);
  // chạy sang sân bên kia: bị giữ ở sân mình
  for (let i = 0; i < 60; i++) { e.advance(1 / 60); e.move(1, { x: 0, z: 5, t: e.now }); }
  assert.ok(e.position(1).z < 0, 'không qua lưới');
  assert.deepEqual(e.score, [0, 0]);
});

test('báo chạm khi đứng xa bóng bị từ chối', () => {
  const e = new MatchEngine({ seed: 3 });
  const L = toServeLaunch(e);
  const tr = new Trajectory(L.p, L.v, L.w);
  const me = e.position(1);
  // tìm lúc bóng đã nảy bên nhận nhưng còn xa người nhận (đứng yên)
  const evs = runUntil(e, () => {
    const st = tr.at(e.now - L.t);
    const nb = tr.bouncesBefore(e.now - L.t).filter((b) => b.p.z < 0).length;
    return nb === 1 && Math.hypot(st.p.x - me.x, st.p.z - me.z) > REACH + LUNGE + 0.3 || e.phase !== 'rally'; // L4: tới REACH + LUNGE vẫn là cú lao
  }, 5);
  assert.equal(e.phase, 'rally', JSON.stringify(evs));
  assert.equal(e.hit(1, { t: e.now, kind: 'drive' }).reason, 'out-of-reach');
});

test('báo chạm khi bóng còn ở sân đối thủ bị từ chối', () => {
  const e = new MatchEngine({ seed: 4 });
  const L = toServeLaunch(e);
  runUntil(e, () => e.now >= L.t + 0.1, 1);
  assert.equal(e.hit(1, { t: e.now, kind: 'drive' }).reason, 'ball-not-your-side');
});

test('luật hai lần nảy: trả giao khi bóng chưa nảy thì mất điểm', () => {
  let done = false;
  for (let seed = 1; seed < 40 && !done; seed++) {
    const e = new MatchEngine({ seed });
    const L = toServeLaunch(e, 'giu');
    const r = intercept(e, 1, L, (st, dt, nb) => (nb === 0 && st.p.z < -0.5 && st.p.y < 1.6 ? { x: st.p.x - 0.5, z: st.p.z } : null));
    if (!r) continue;
    assert.ok(r.res.ok);
    const pt = e.drain().find((x) => x.type === 'point');
    assert.ok(pt, 'có điểm');
    assert.equal(pt.reason, 'Đánh bóng chưa nảy');
    assert.equal(pt.winner, 0);
    done = true;
  }
  assert.ok(done, 'không dựng được tình huống');
});

/** Chơi tự động tới khi `side` sắp nhận một quả có hits ≥ minHits, rồi trả quyền điều khiển. */
function playUntilIncoming(seed, side, minHits) {
  const e = new MatchEngine({ seed });
  const P = [new AutoPlayer({ side: 0, rand: seededRand(seed * 7), skip: 0 }), new AutoPlayer({ side: 1, rand: seededRand(seed * 13), skip: 0 })];
  e.start();
  for (let i = 0; i < 60 * 120; i++) {
    e.advance(1 / 60);
    for (const ev of e.drain()) {
      for (const p of P) p.onEvent(ev, e.now);
      if (ev.type === 'launch' && ev.by !== side && ev.hits >= minHits) return { e, L: ev };
    }
    for (const p of P) for (const a of p.tick(e.now)) {
      const { type, ...m } = a;
      if (type === 'move') e.move(p.side, m); else if (type === 'serve') e.serve(p.side, m); else e.hit(p.side, m);
    }
  }
  return null;
}

test('vô lê khi đứng trong vùng bếp thì mất điểm, vô lê ngoài vùng bếp thì hợp lệ', () => {
  let kitchen = false, legal = false;
  for (let seed = 1; seed < 60 && !(kitchen && legal); seed++) {
    for (const inKitchen of [true, false]) {
      if (inKitchen ? kitchen : legal) continue;
      const g = playUntilIncoming(seed, 1, 3);
      if (!g) continue;
      const { e, L } = g;
      const K = COURT.K;
      const r = intercept(e, 1, L, (st, dt, nb) => {
        if (nb !== 0 || st.p.z > -0.2 || st.p.y > 2) return null;
        const z = inKitchen ? -Math.min(-st.p.z, K - 0.3) : -Math.max(-st.p.z, K + 0.3);
        const stand = { x: st.p.x + 0.55 * (st.p.x > 0 ? -1 : 1), z }; // đứng lệch, bóng tới vợt không trúng người (10.C.3)
        return Math.hypot(stand.x - st.p.x, stand.z - st.p.z) < REACH - 0.3 ? stand : null;
      });
      if (!r || !r.res.ok) continue;
      const evs = e.drain();
      if (inKitchen) {
        const pt = evs.find((x) => x.type === 'point');
        assert.ok(pt);
        assert.equal(pt.reason, 'Vô lê trong vùng bếp');
        assert.equal(pt.winner, 0);
        kitchen = true;
      } else {
        const ln = evs.find((x) => x.type === 'launch');
        assert.ok(ln, 'vô lê hợp lệ phải thành cú đánh');
        assert.equal(ln.by, 1);
        legal = true;
      }
    }
  }
  assert.ok(kitchen, 'không dựng được vô lê trong bếp');
  assert.ok(legal, 'không dựng được vô lê ngoài bếp');
});

test('rớt mạng giữa pha: dừng đồng hồ, vào lại thì giao lại với tỷ số cũ', () => {
  const e = new MatchEngine({ seed: 6 });
  const L = toServeLaunch(e);
  e.advance(0.3);
  const score = [...e.score], server = e.server, now = e.now;
  e.pause(1);
  e.advance(5);
  assert.equal(e.phase, 'paused');
  assert.equal(e.now, now, 'đồng hồ đứng yên');
  assert.equal(e.hit(1, { t: e.now, kind: 'drive' }).reason, 'not-rally');
  e.resume(1);
  const evs = e.drain();
  assert.equal(evs.find((x) => x.type === 'pause').side, 1);
  assert.equal(evs.find((x) => x.type === 'resume').replay, true);
  const sv = evs.find((x) => x.type === 'serve');
  assert.ok(sv.replay);
  assert.deepEqual(sv.score, score);
  assert.equal(sv.server, server);
  assert.equal(e.phase, 'serve');
  assert.ok(L);
});

test('bỏ trận: bên kia thắng, kết quả ghi bỏ cuộc', () => {
  const e = new MatchEngine({ seed: 7 });
  toServeLaunch(e);
  e.forfeit(0);
  const end = e.drain().find((x) => x.type === 'end');
  assert.equal(end.winner, 1);
  assert.equal(end.forfeit, true);
  assert.equal(e.result().forfeit, true);
  assert.equal(e.hit(1, { t: e.now, kind: 'drive' }).reason, 'ended');
});

test('cú hợp lệ tới trễ 150 ms, sau lúc bóng nảy lần hai, vẫn được tính vì chạm trước đó', () => {
  let done = false;
  for (let seed = 1; seed < 40 && !done; seed++) {
    const e = new MatchEngine({ seed });
    const L = toServeLaunch(e, 'giu');
    const tr = new Trajectory(L.p, L.v, L.w);
    const s = sideSign(1);
    const r = intercept(e, 1, L, (st, dt, nb) => {
      if (nb !== 1 || st.p.y > 1.5) return null;
      // lần nảy thứ hai bên nhận rơi vào khoảng 150 ms sau lúc chạm
      const next = tr.bouncesBefore(dt + 0.12).filter((b) => b.p.z * s > 0);
      return next.length === 2 ? { x: st.p.x - 0.5, z: st.p.z } : null;
    }, { late: 0.15 });
    if (!r) continue;
    assert.ok(e.now > L.t + tr.bounces.filter((b) => b.p.z * s > 0)[1].dt, 'ý định tới sau lần nảy thứ hai');
    assert.equal(r.evs.filter((x) => x.type === 'point').length, 0, 'chưa chốt điểm trong lúc chờ 200 ms');
    assert.ok(r.res.ok, r.res.reason);
    const ln = e.drain().find((x) => x.type === 'launch');
    assert.equal(ln.hits, 2);
    assert.ok(Math.abs(ln.t - r.t) < 1e-9, 'cú đánh tính từ lúc chạm, không phải lúc ý định tới');
    done = true;
  }
  assert.ok(done, 'không dựng được tình huống');
});

test('ý định tới quá 200 ms thì không cứu được điểm', () => {
  const e = new MatchEngine({ seed: 3 });
  const L = toServeLaunch(e, 'giu');
  const r = intercept(e, 1, L, (st, dt, nb) => (nb === 1 && st.p.y < 1.5 ? { x: st.p.x - 0.5, z: st.p.z } : null), { late: REWIND + 0.05 });
  assert.ok(r);
  assert.equal(r.res.ok, false);
  assert.equal(r.res.reason, 'stale');
});

test('1v1 chỉ giao lại một lần trong cùng pha, kể cả khi đổi bên rớt mạng', () => {
  const e = new MatchEngine({ seed: 7, serveLimit: 2 });
  toServeLaunch(e);
  e.pause(0);
  e.pause(1);
  e.resume(0);
  assert.equal(e.phase, 'paused');
  e.resume(1);
  assert.equal(e.phase, 'serve');
  assert.equal(e.drain().filter(x => x.type === 'serve' && x.replay).length, 1);
  const deadline = e.serveDeadline;
  e.pause(1);
  e.advance(.2);
  e.resume(1);
  assert.equal(e.serveDeadline, deadline);
  assert.equal(e.phase, 'serve');
  toServeLaunch(e);
  const time = e.now;
  for (const side of [0,1,0]) { e.pause(side); e.advance(.05); e.resume(side); }
  assert.equal(e.phase, 'rally');
  assert.ok(e.now > time);
  assert.equal(e.drain().some(x => x.type === 'serve' || x.type === 'pause'), false);
  runUntil(e, () => e.phase === 'serve');
  const score = [...e.score];
  e.pause(1);
  assert.equal(e.phase, 'paused');
  e.resume(1);
  assert.deepEqual(e.score, score);
  assert.ok(e.lastServe.replay);
});

// ---- USA Pickleball 2026: bếp xét theo chân (11.A.1, 11.A.3) và đà sau vô lê (11.A.2)
import { FOOT_REACH, VOLLEY_STAND, MOMENTUM_WINDOW } from '../src/shared.js';

// dựng một cú đánh của bên 1 ở chỗ đứng có |z| = standZ; volley: đánh lúc bóng chưa nảy
function hitAt(standZ, volley) {
  for (let seed = 1; seed < 80; seed++) {
    const g = playUntilIncoming(seed, 1, 3); // từ quả thứ 3 trở đi mới được vô lê (luật hai lần nảy)
    if (!g) continue;
    const { e, L } = g;
    const r = intercept(e, 1, L, (st, dt, nb) => {
      if ((volley ? nb !== 0 : nb !== 1) || st.p.z > -0.2 || st.p.y > 2 || st.p.y < 0.3) return null;
      const stand = { x: st.p.x, z: -standZ };
      return Math.hypot(stand.x - st.p.x, stand.z - st.p.z) < REACH - 0.3 ? stand : null;
    });
    if (r && r.res.ok) return { e, r };
  }
  return null;
}
// sau cú đánh, bước về phía lưới tới |z| = toZ trong `after` giây
function stepIn(e, toZ, after) {
  const p0 = e.position(1), steps = Math.max(1, Math.round(after * 120)), evs = [];
  for (let i = 1; i <= steps && e.phase === 'rally'; i++) {
    e.advance(1 / 120);
    const z = p0.z + (-toZ - p0.z) * (i / steps);
    e.move(1, { x: p0.x, z, t: e.now });
    evs.push(...e.drain());
  }
  return evs;
}

test('11.A.1/11.A.3: tâm người sau vạch bếp 10 cm (mũi chân còn trên vạch) mà vô lê là lỗi', () => {
  const g = hitAt(COURT.K + 0.1, true);
  assert.ok(g, 'không dựng được vô lê sát vạch');
  const pt = g.e.drain().find((x) => x.type === 'point');
  assert.ok(pt); assert.equal(pt.reason, 'Vô lê trong vùng bếp'); assert.equal(pt.winner, 0);
  assert.ok(COURT.K + 0.1 < COURT.K + FOOT_REACH);
});

test('11.A.2: vô lê hợp lệ rồi đà đưa chân vào bếp trong lúc bóng còn sống là lỗi', () => {
  const g = hitAt(VOLLEY_STAND + 0.05, true);
  assert.ok(g, 'không dựng được vô lê hợp lệ');
  const first = g.e.drain();
  assert.ok(first.find((x) => x.type === 'launch' && x.by === 1), 'vô lê hợp lệ thành cú đánh');
  const evs = stepIn(g.e, COURT.K - 0.2, 0.25);
  const pt = evs.find((x) => x.type === 'point');
  assert.ok(pt, 'phải có lỗi đà');
  assert.equal(pt.reason, 'Đà vào vùng bếp'); assert.equal(pt.winner, 0);
});

test('11.A.2: đánh sau khi bóng nảy rồi bước vào bếp không phải lỗi đà', () => {
  const g = hitAt(COURT.K + 1.2, false);
  assert.ok(g, 'không dựng được cú đánh sau nảy');
  g.e.drain();
  const evs = stepIn(g.e, COURT.K - 0.2, 0.25);
  assert.ok(!evs.some((x) => x.type === 'point' && x.reason === 'Đà vào vùng bếp'));
  assert.ok(MOMENTUM_WINDOW > 0.25);
});

// 11.A.2 tính cả khi bóng đã chết: bên 1 vô lê hợp lệ, bên 0 lập tức vô lê trong bếp (bên 1 thắng pha) khi bên 1 còn trong khoảng đà.
// Kết quả được giữ tới hết khoảng đà: bên 1 bước vào bếp thì bên 0 được điểm; không thì bên 1 được điểm. Chỉ ghi điểm một lần.
function volleyThenOpponentFault() {
  for (let seed = 1; seed < 120; seed++) {
    const g = playUntilIncoming(seed, 1, 3);
    if (!g) continue;
    const { e, L } = g;
    const r1 = intercept(e, 1, L, (st, dt, nb) => {
      if (nb !== 0 || st.p.z > -0.2 || st.p.y > 2 || st.p.y < 0.3) return null;
      const stand = { x: st.p.x, z: -(VOLLEY_STAND + 0.05) };
      return Math.hypot(stand.x - st.p.x, stand.z - st.p.z) < REACH - 0.3 ? stand : null;
    });
    if (!r1 || !r1.res.ok) continue;
    const L2 = e.drain().find((x) => x.type === 'launch' && x.by === 1);
    if (!L2) continue;
    const va = r1.t;
    const r0 = intercept(e, 0, L2, (st, dt, nb) => {
      if (nb !== 0 || st.p.z < 0.2 || st.p.y > 2 || st.p.y < 0.3) return null;
      const stand = { x: st.p.x, z: COURT.K - 0.4 };
      return Math.hypot(stand.x - st.p.x, stand.z - st.p.z) < REACH - 0.3 && e.now + dt < va + MOMENTUM_WINDOW - 0.3 ? stand : null;
    }, { speed: 6 });
    if (!r0 || !r0.res.ok || r0.t - va > MOMENTUM_WINDOW - 0.25) continue;
    return { e, va };
  }
  return null;
}
for (const stepIn of [false, true]) {
  test(`11.A.2 sau khi bóng chết: ${stepIn ? 'bước vào bếp trong khoảng đà thì bên kia được điểm' : 'đứng yên thì giữ kết quả cũ'}, chỉ ghi điểm một lần`, () => {
    const g = volleyThenOpponentFault();
    assert.ok(g, 'không dựng được pha');
    const { e, va } = g;
    const pts = [];
    pts.push(...e.drain().filter((x) => x.type === 'point'));
    assert.equal(pts.length, 0, 'đang giữ kết quả, chưa ghi điểm');
    const p1 = e.position(1);
    for (let i = 0; i < 240; i++) {
      e.advance(1 / 120);
      const z = stepIn && e.now <= va + MOMENTUM_WINDOW - 0.05 ? -(COURT.K - 0.2) : p1.z;
      e.move(1, { x: p1.x, z, t: e.now });
      pts.push(...e.drain().filter((x) => x.type === 'point'));
    }
    assert.equal(pts.length, 1, 'chỉ một lần ghi điểm');
    if (stepIn) assert.deepEqual([pts[0].winner, pts[0].reason], [0, 'Đà vào vùng bếp']);
    else { assert.deepEqual([pts[0].winner, pts[0].reason], [1, 'Vô lê trong vùng bếp']); assert.ok(pts[0].t >= va + MOMENTUM_WINDOW + REWIND - 1e-6, 'chốt sau khoảng đà'); }
  });
}

// ---- Codex REVIEW #127 (0cc97f3): chạm bếp trong 200 ms chờ xác nhận bóng chết (REWIND) phải được tính.
// Bên 0 vô lê lúc va (z = 2,31), bóng chết lúc va + 0,30 (bên 0 thắng, nảy lần 2), rồi bên 0 vào bếp (z = 2,26) lúc va + d, 40 ms sau lùi ra 2,40.
function pendingSetup(seed = 3) {
  const g = playUntilIncoming(seed, 1, 3);
  const { e, L } = g;
  const va = e.now;
  e['volleyAt'][0] = va;
  e['pos'][0] = { x: 0, z: 2.31 }; e['hist'][0] = [{ t: va, x: 0, z: 2.31 }];
  return { e, L, va, b: e['ball'] };
}
function runMoves(e, side, plan, until) {
  const pts = [];
  while (e.now < until) {
    e.advance(0.01);
    const z = plan(e.now);
    if (z != null) e.move(side, { x: 0, z, t: e.now });
    pts.push(...e.drain().filter((x) => x.type === 'point'));
  }
  return pts;
}
for (const d of [0.35, 0.45, 0.55, null]) {
  test(`REWIND: bóng chết lúc +0,30; ${d == null ? 'đứng yên thì bên vô lê giữ điểm' : `vào bếp lúc +${d} rồi lùi ra thì bên kia được điểm`}, ghi một lần`, () => {
    const { e, va, b } = pendingSetup();
    b.pending = { at: va + 0.3, call: { winner: 0, reason: 'Bóng nảy 2 lần' } };
    const pts = runMoves(e, 0, (t) => (d == null ? 2.31 : t >= va + d && t < va + d + 0.04 ? 2.26 : t >= va + d + 0.04 ? 2.4 : 2.31), va + 2);
    assert.equal(pts.length, 1, 'ghi điểm một lần');
    if (d == null) assert.deepEqual([pts[0].winner, pts[0].reason], [0, 'Bóng nảy 2 lần']);
    else assert.deepEqual([pts[0].winner, pts[0].reason], [1, 'Đà vào vùng bếp']);
  });
}
for (const touch of [true, false]) {
  test(`REWIND: cú trả hợp lệ báo trễ thay kết quả đang chờ; ${touch ? 'người vô lê đã chạm bếp trong lúc chờ thì lỗi đà' : 'không chạm thì pha tiếp tục'}`, () => {
    let done = false;
    for (let seed = 1; seed < 40 && !done; seed++) {
      const { e, L, va, b } = pendingSetup(seed);
      const tr = new Trajectory(L.p, L.v, L.w);
      let tc = null, P = null;
      for (let k = Math.ceil((e.now - L.t) * 120) + 8; k < 120 * 0.5 + (e.now - L.t) * 120; k++) {
        const st = tr.at(k / 120), nb = tr.bouncesBefore(k / 120).filter((x) => x.p.z < 0).length;
        if (st.p.z < -(COURT.K + 0.4) && st.p.y > 0.3 && st.p.y < 1.6 && nb < 2) { tc = L.t + k / 120; P = st.p; break; }
      }
      if (tc == null) continue;
      const sx = P.x + 0.55 * (P.x > 0 ? -1 : 1); // đứng lệch, bóng tới vợt không trúng người (10.C.3)
      e['pos'][1] = { x: sx, z: P.z }; e['hist'][1] = [{ t: e.now, x: sx, z: P.z }];
      b.pending = { at: tc + 0.05, call: { winner: 0, reason: 'Bóng nảy 2 lần' } };
      const pts = runMoves(e, 0, (t) => (touch && t >= tc + 0.07 && t < tc + 0.11 ? 2.26 : t >= tc + 0.11 ? 2.4 : 2.31), tc + 0.14);
      assert.equal(pts.length, 0, 'chưa chốt trước khi cú trả tới');
      const r = e.hit(1, { t: tc, kind: 'drive', aim: 0, rel: -0.1 });
      if (!r.ok) continue;
      const after = e.drain().filter((x) => x.type === 'point');
      if (touch) { assert.equal(after.length, 1); assert.deepEqual([after[0].winner, after[0].reason], [1, 'Đà vào vùng bếp']); }
      else assert.equal(after.length, 0, 'cú trả hợp lệ, pha tiếp tục');
      done = true;
    }
    assert.ok(done, 'không dựng được cú trả báo trễ');
  });
}

// ---- L3 (13.A): bóng chạm mép lưới trên máy chủ, mỗi pha một lần ghi điểm
import { PHYS } from '../src/shared.js';
for (const [k, want] of [[0.3, [1, 'Chạm lưới']], [0.9, [0, 'Bóng nảy 2 lần']]]) {
  test(`13.A máy chủ: chạm mép lưới ${k >= 0.6 ? 'lăn qua, không ai đỡ thì bên đánh được điểm' : 'rơi lại thì bên kia được điểm (Chạm lưới)'}, ghi một lần`, () => {
    const g = playUntilIncoming(5, 1, 3);
    assert.ok(g);
    const { e } = g;
    e['launch'](0, 5, 'dink', false, { x: 0.4, y: PHYS.NETH + k * PHYS.BR, z: 0.02 }, { x: 0, y: 0, z: -6 }, 0, e.now);
    e.drain();
    const pts = [];
    for (let i = 0; i < 400; i++) { e.advance(1 / 120); pts.push(...e.drain().filter((x) => x.type === 'point')); }
    assert.equal(pts.length, 1, 'một lần ghi điểm');
    assert.deepEqual([pts[0].winner, pts[0].reason], want);
  });
}

// ---- L2b (10.C.3): bóng trúng người trên máy chủ. Đội người bị trúng mất pha, trước hay sau khi nảy; bóng chết rồi thì thôi.
import { BODY_R, BODY_GRACE, BODY_TOL } from '../src/shared.js';
const RB = BODY_R + PHYS.BR;
const putAt = (e, q, x, z) => { e['pos'][q] = { x, z }; e['hist'][q] = [{ t: e.now - 1, x, z }]; };
/** Dựng một cú của bên 0 từ p với vận tốc v; where(st, i, tr) chọn chỗ đứng của người nhận (bên 1) trên đường bóng. */
function bodySetup(v, where, p = { x: 0.3, y: 1, z: 5.5 }) {
  const g = playUntilIncoming(5, 1, 3);
  assert.ok(g);
  const { e } = g;
  e.drain();
  const tr = new Trajectory(p, v, 0);
  tr.extend(3);
  let spot = null;
  for (let i = 1; i <= tr.steps && !spot; i++) if (where(tr.states[i], i, tr)) spot = { x: tr.states[i].p.x, z: tr.states[i].p.z, i };
  assert.ok(spot, 'không tìm được chỗ đứng');
  putAt(e, 0, p.x - 2, p.z);
  putAt(e, 1, spot.x, spot.z);
  const t0 = e.now;
  e['launch'](0, 5, 'drive', false, p, v, 0, t0);
  // lúc mép bóng bắt đầu chạm thân người đứng ở spot
  let tb = null;
  for (let i = 0; i < tr.steps && tb == null; i++) { const a = tr.states[i].p; if (Math.hypot(a.x - spot.x, a.z - spot.z) <= RB) tb = t0 + i / 120; }
  return { e, tr, t0, spot, tb };
}
function runPts(e, secs) {
  const pts = [...e.drain().filter((x) => x.type === 'point')];
  for (let i = 0; i < secs * 120; i++) { e.advance(1 / 120); pts.push(...e.drain().filter((x) => x.type === 'point')); }
  return pts;
}
const nbAt = (tr, i) => tr.bounces.filter((b) => b.dt <= i / 120 + 1e-9).length;

test('10.C.3 máy chủ: bóng đang bay ra ngoài trúng người nhận (chưa nảy) thì bên đánh được điểm, ghi một lần', () => {
  const { e, tr } = bodySetup({ x: 0, y: 3.5, z: -18 }, (st, i, T) => st.p.z < -5 && st.p.y > 0.4 && st.p.y < 1.4 && nbAt(T, i) === 0);
  assert.ok(Math.abs(tr.bounces[0].p.z) > COURT.L / 2 + PHYS.BR, 'bóng sẽ ra ngoài nếu không trúng người');
  const pts = runPts(e, 3);
  assert.equal(pts.length, 1);
  assert.deepEqual([pts[0].winner, pts[0].reason], [0, 'Trúng người']);
});

test('10.C.3 máy chủ: bóng nảy trong sân rồi trúng người nhận thì bên đánh được điểm', () => {
  let bt = 0;
  const { e, tr, t0 } = bodySetup({ x: 0, y: 2.5, z: -16 }, (st, i, T) => {
    const b = T.bounces[0];
    if (!b || b.dt > i / 120) return false;
    bt = b.dt;
    return Math.hypot(st.p.x - b.p.x, st.p.z - b.p.z) > RB + 0.1 && st.p.y < 1.2;
  });
  assert.ok(Math.abs(tr.bounces[0].p.z) < COURT.L / 2, 'nảy trong sân');
  const pts = runPts(e, 3);
  assert.equal(pts.length, 1);
  assert.deepEqual([pts[0].winner, pts[0].reason], [0, 'Trúng người']);
  assert.ok(e['points'].at(-1).t > t0 + bt, 'trúng sau lần nảy');
});

test('10.C.3 máy chủ: bóng đã nảy ra ngoài (bóng chết) rồi mới chạm người thì vẫn là Ra ngoài', () => {
  const { e, tr } = bodySetup({ x: 0, y: 2.5, z: -24 }, (st, i, T) => {
    const b = T.bounces[0];
    return !!b && b.dt <= i / 120 && Math.hypot(st.p.x - b.p.x, st.p.z - b.p.z) > RB + 0.2;
  });
  assert.ok(Math.abs(tr.bounces[0].p.z) > COURT.L / 2 + PHYS.BR, 'nảy ngoài sân');
  const pts = runPts(e, 3);
  assert.equal(pts.length, 1);
  assert.deepEqual([pts[0].winner, pts[0].reason], [1, 'Ra ngoài']);
});

test('10.C.3 máy chủ: chính người vừa đánh đứng sát chỗ chạm không bị tính trúng người trong BODY_GRACE', () => {
  const p = { x: 0.3, y: 1, z: 5.5 }, v = { x: 0, y: 2.5, z: -24 };
  const { e } = bodySetup(v, (st) => st.p.z < -8);
  putAt(e, 0, p.x, p.z); // đứng ngay chỗ bóng rời vợt
  putAt(e, 1, 3, -6); // người nhận đứng ngoài đường bóng
  const pts = runPts(e, 3);
  assert.equal(pts.length, 1);
  assert.deepEqual([pts[0].winner, pts[0].reason], [1, 'Ra ngoài']);
  assert.ok(BODY_GRACE >= 0.1);
});

for (const [when, dt] of [['trước lúc bóng trúng người', -0.03], ['ngay sau lúc bóng chạm thân, trong BODY_TOL (vợt chặn trước thân)', BODY_TOL / 2], ['sau lúc bóng đã trúng người quá BODY_TOL', BODY_TOL + 0.03]]) {
  const early = dt < BODY_TOL;
  test(`10.C.3 máy chủ: cú đánh báo trễ chạm vợt ${when} thì ${early ? 'hợp lệ' : 'bị từ chối, bên đánh được điểm'}`, () => {
    const { e, tb } = bodySetup({ x: 0, y: 3.5, z: -18 }, (st) => st.p.z < -(COURT.K + 1.2) && st.p.y > 0.5 && st.p.y < 1.4);
    assert.ok(tb);
    const pts = [];
    while (e.now < tb + 0.1) { e.advance(1 / 120); pts.push(...e.drain().filter((x) => x.type === 'point')); }
    assert.equal(pts.length, 0, 'chưa chốt trước REWIND');
    const r = e.hit(1, { t: tb + dt, kind: 'drive', aim: 0, rel: -0.1 });
    if (early) {
      assert.ok(r.ok, 'cú đánh hợp lệ: ' + r.reason);
      assert.ok(!runPts(e, 0.3).some((x) => x.reason === 'Trúng người'), 'pha tiếp tục, không trúng người');
    } else {
      assert.deepEqual(r, { ok: false, reason: 'too-late' });
      const after = runPts(e, 1);
      assert.equal(after.length, 1);
      assert.deepEqual([after[0].winner, after[0].reason], [0, 'Trúng người']);
    }
  });
}

test('10.C.3 máy chủ: người nhận báo trễ (trong REWIND) đã né khỏi đường bóng thì không bị trúng', () => {
  const { e, tb, spot } = bodySetup({ x: 0, y: 3.5, z: -18 }, (st) => st.p.z < -5 && st.p.y > 0.4 && st.p.y < 1.4);
  while (e.now < tb - 0.1) e.advance(1 / 120);
  assert.ok(e.move(1, { x: spot.x + 0.9, z: spot.z, t: tb - 0.25 }).ok);
  const pts = runPts(e, 3);
  assert.equal(pts.length, 1);
  assert.deepEqual([pts[0].winner, pts[0].reason], [1, 'Ra ngoài']);
});

// ---- Codex REVIEW #129 (25d638a): L2b-C1 ưu tiên vợt không vượt lúc bóng chết; L2b-C2 cú bị từ chối không đổi phán quyết
for (const [when, dt, ok] of [['sau lúc bóng nảy ra ngoài (bóng chết)', 0.015, false], ['ngay trước lúc bóng nảy ra ngoài, trong BODY_TOL', -0.005, true]]) {
  test(`L2b-C1 máy chủ: bóng chạm thân rồi mới nảy ra ngoài; người bị trúng báo chạm vợt ${when} thì ${ok ? 'hợp lệ' : 'bị từ chối, Trúng người một lần'}`, () => {
    const v = { x: 0, y: 2.5, z: -24 };
    const { e, tr, t0, tb } = bodySetup(v, (st, i, T) => st.p.z <= T.bounces[0].p.z + 0.2);
    const T = t0 + tr.bounces[0].dt;
    assert.ok(tb < T && T + dt < tb + BODY_TOL, 'dựng đúng ca: trúng thân trước lúc nảy, lúc đánh còn trong BODY_TOL');
    while (e.now < T + 0.025) e.advance(1 / 120);
    assert.equal(e['ball'].pending?.call.reason, 'Ra ngoài');
    const r = e.hit(1, { t: T + dt, kind: 'drive', aim: 0, rel: -0.1 });
    if (ok) { assert.ok(r.ok, r.reason); return; }
    assert.deepEqual(r, { ok: false, reason: 'too-late' });
    const pts = runPts(e, 2);
    assert.equal(pts.length, 1);
    assert.deepEqual([pts[0].winner, pts[0].reason], [0, 'Trúng người']);
  });
}

for (const tryHit of [false, true]) {
  test(`L2b-C2 máy chủ: ${tryHit ? 'có' : 'không có'} cú đánh bị từ chối trước đó, người nhận báo trễ đã né thì vẫn Ra ngoài một lần`, () => {
    const { e, tb, spot } = bodySetup({ x: 0, y: 3.5, z: -18 }, (s) => s.p.z < -5 && s.p.y > 0.4 && s.p.y < 1.4);
    while (e.now < tb + 0.085) e.advance(1 / 120);
    if (tryHit) assert.deepEqual(e.hit(1, { t: tb + 0.08, kind: 'drive', aim: 0, rel: -0.1 }), { ok: false, reason: 'too-late' });
    assert.ok(e.move(1, { x: spot.x + 0.9, z: spot.z, t: tb - 0.09 }).ok);
    const pts = runPts(e, 3);
    assert.equal(pts.length, 1);
    assert.deepEqual([pts[0].winner, pts[0].reason], [1, 'Ra ngoài']);
  });
}

test('L2b-C2 máy chủ: người nhận báo trễ (trong REWIND) đã bước vào đường bóng thì Trúng người', () => {
  const { e, tb, spot } = bodySetup({ x: 0, y: 3.5, z: -18 }, (s) => s.p.z < -5 && s.p.y > 0.4 && s.p.y < 1.4);
  putAt(e, 1, spot.x + 0.9, spot.z);
  while (e.now < tb + 0.085) e.advance(1 / 120);
  assert.ok(e.move(1, { x: spot.x, z: spot.z, t: tb - 0.09 }).ok);
  const pts = runPts(e, 3);
  assert.equal(pts.length, 1);
  assert.deepEqual([pts[0].winner, pts[0].reason], [0, 'Trúng người']);
});

// ---- L4: tầm với lao người và tốc độ trên máy chủ
import { LUNGE, RUN_L4 } from '../src/shared.js';
test('L4 máy chủ: chạm cách bóng trong (REACH, REACH + LUNGE] là cú lao hợp lệ; xa hơn bị từ chối; trần tốc độ tăng 10%', () => {
  assert.equal(MAX_SPEED, 5 * RUN_L4);
  for (const [extra, ok] of [[-0.1, true], [LUNGE / 2, true], [LUNGE - 0.02, true], [LUNGE + 0.05, false]]) {
    const g = playUntilIncoming(5, 1, 3);
    assert.ok(g);
    const { e, L } = g;
    const tr = new Trajectory(L.p, L.v, L.w);
    tr.extend(3);
    const b = tr.bounces.find((x) => x.p.z < 0);
    const i = tr.states.findIndex((s, k) => k / 120 > b.dt && s.v.y < 0 && s.p.y < 1);
    const st = tr.states[i], tHit = L.t + i / 120;
    const d = REACH + extra, x = st.p.x + (st.p.x > 0 ? -d : d);
    e['pos'][1] = { x, z: st.p.z }; e['hist'][1] = [{ t: e.now - 1, x, z: st.p.z }];
    while (e.now < tHit) e.advance(1 / 120);
    e.drain();
    const r = e.hit(1, { t: tHit, kind: 'drive', aim: 0, rel: -0.1 });
    if (ok) assert.ok(r.ok, `cách ${d.toFixed(2)} m: ${r.reason}`);
    else assert.deepEqual(r, { ok: false, reason: 'out-of-reach' });
  }
});
