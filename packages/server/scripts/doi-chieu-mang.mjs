// Đối chiếu trận đôi qua mạng thật với mô phỏng không mạng (Ngày 5, PR 4): cùng seed, cùng luật, cùng người chơi tự động
// (SeatAuto, không bot), cùng cách đếm, đồng hồ trọng tài chạy tốc độ thật (timeScale 1, trừ khi truyền --scale).
// Mỗi lần chạy: một máy chủ Colyseus thật trong tiến trình này, giả lập trễ RTT/2 mỗi chiều (gs.simulateLatency),
// R phòng pik_doi_thu chạy song song, mỗi phòng 4 máy khách WebSocket thật; dừng sau K pha mỗi phòng.
// Cùng các seed đó chạy mô phỏng simDoubles (trễ một chiều RTT/2), lấy K pha đầu mỗi trận.
// Ghi số liệu ra JSON (để gộp nhiều mức RTT): số cú mỗi pha, lệnh đánh gửi/nhận/chấp nhận/từ chối, lý do từ chối,
// lý do hết pha, sai lệch thời điểm chạm, phân công người đỡ, độ trễ xử lý máy chủ.
// Chạy: node scripts/doi-chieu-mang.mjs --rtt 150 --rooms 8 --rallies 25 [--scale 1] [--seed 70000] [--out kq.json]
// Không đổi vật lý, tốc độ bóng, chỉ số hay cửa sổ đánh: chỉ đo.
import { writeFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import { startServer } from '../src/index.ts';
import { doubles, DoublesRoom, RATE_LIMIT2 } from '../src/doubles-room.ts';
import { DoublesEngine } from '../src/doubles-engine.ts';
import { AutoPlayer } from '../src/autoplayer.ts';
import { SEATS } from '../src/shared.js';
import { matchMaker } from '@colyseus/core';
import { netSeat } from '../test/helpers2.mjs';
import { SeatAuto } from '../src/seat-auto.ts';
import { seededRand } from '../src/engine.ts';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const RTT = Number(arg('rtt', 150)), ROOMS = Number(arg('rooms', 8)), K = Number(arg('rallies', 25));
const SCALE = Number(arg('scale', 1)), SEED0 = Number(arg('seed', 70000)), RULES = arg('rules', 'fast');
const OUT = arg('out', `doi-chieu-${RTT}.json`);
const seeds = Array.from({ length: ROOMS }, (_, i) => SEED0 + i);

// ---------- đo chung cho trọng tài (mô phỏng và máy chủ dùng cùng lớp) ----------
const M = new WeakMap(); // engine -> số liệu
const stat = (e) => { let s = M.get(e); if (!s) M.set(e, (s = newStat())); return s; };
function newStat() {
  return { recv: 0, ok: 0, rej: {}, lagMs: [], procUs: [], stepUs: [], points: [], reasons: {}, assigns: 0, assignHit: 0, saves: 0, assignNoHit: 0, stopAt: Infinity };
}
const origHit = DoublesEngine.prototype.hit;
DoublesEngine.prototype.hit = function (s, m) {
  const st = stat(this);
  const t0 = performance.now();
  const r = origHit.call(this, s, m);
  const us = (performance.now() - t0) * 1000;
  if (st.points.length < st.stopAt && this.phase !== 'ended') {
    st.recv++;
    st.procUs.push(us);
    if (m && typeof m.t === 'number') st.lagMs.push((this.now - m.t) * 1000);
    if (r.ok) st.ok++; else st.rej[r.reason] = (st.rej[r.reason] || 0) + 1;
  }
  return r;
};
const origAdvance = DoublesEngine.prototype.advance;
DoublesEngine.prototype.advance = function (dt) {
  const t0 = performance.now();
  const r = origAdvance.call(this, dt);
  const st = stat(this);
  if (st.points.length < st.stopAt) st.stepUs.push((performance.now() - t0) * 1000);
  return r;
};
// đọc sự kiện của trọng tài: pha, phân công, ai đánh sau phân công
const origDrain = DoublesEngine.prototype.drain;
DoublesEngine.prototype.drain = function () {
  const evs = origDrain.call(this);
  const st = stat(this);
  for (const ev of evs) {
    if (st.points.length >= st.stopAt) break;
    if (ev.type === 'assign') { st.assigns++; st.lastAssign = ev; }
    if (ev.type === 'launch' && !ev.serve && st.lastAssign && st.lastAssign.rallyId === ev.rallyId && ev.team === st.lastAssign.team) {
      if (ev.by === st.lastAssign.seat) st.assignHit++; else st.saves++;
      st.lastAssign = null;
    }
    if (ev.type === 'point') {
      if (st.lastAssign && st.lastAssign.rallyId === ev.rallyId) st.assignNoHit++;
      st.lastAssign = null;
      st.points.push(ev.hits);
      st.reasons[ev.reason] = (st.reasons[ev.reason] || 0) + 1;
    }
  }
  return evs;
};

// ---------- đo phía máy khách: bóng tới mình thì lập được kế hoạch đánh không, trễ bao lâu ----------
const C = new WeakMap(); // AutoPlayer -> số liệu
const cstat = (a) => { let s = C.get(a); if (!s) C.set(a, (s = { mine: 0, plan: 0, noPlan: 0, skip: 0, lateMs: [] })); return s; };
const origOnEvent = AutoPlayer.prototype.onEvent;
AutoPlayer.prototype.onEvent = function (ev, now) {
  const before = this.skipped;
  const r = origOnEvent.call(this, ev, now);
  if (ev.type === 'launch' && ev.by !== this.side) {
    const c = cstat(this);
    c.mine++;
    c.lateMs.push((now - ev.t) * 1000);
    if (this.skipped > before) c.skip++;
    else if (this.plan) c.plan++;
    else c.noPlan++;
  }
  return r;
};

const q = (x, p) => { if (!x.length) return null; const y = [...x].sort((a, b) => a - b); return y[Math.min(y.length - 1, Math.floor(p * y.length))]; };
const mean = (x) => (x.length ? x.reduce((a, b) => a + b, 0) / x.length : null);
const r2 = (v) => (v == null ? null : Math.round(v * 100) / 100);
function summarize(stats, clients) {
  const all = (k) => stats.flatMap((s) => s[k]);
  const sum = (k) => stats.reduce((a, s) => a + s[k], 0);
  const merge = (k) => stats.reduce((acc, s) => { for (const [r, n] of Object.entries(s[k])) acc[r] = (acc[r] || 0) + n; return acc; }, {});
  const hits = all('points');
  const cl = clients.reduce((a, c) => ({ sent: a.sent + c.sent, mine: a.mine + c.mine, plan: a.plan + c.plan, noPlan: a.noPlan + c.noPlan, skip: a.skip + c.skip, lateMs: a.lateMs.concat(c.lateMs) }),
    { sent: 0, mine: 0, plan: 0, noPlan: 0, skip: 0, lateMs: [] });
  const lag = all('lagMs');
  return {
    rallies: hits.length,
    hitsPerRally: { mean: r2(mean(hits)), median: q(hits, 0.5), p90: q(hits, 0.9) },
    hitCmd: { sent: cl.sent, received: sum('recv'), accepted: sum('ok'), rejected: sum('recv') - sum('ok'), rejectReasons: merge('rej') },
    rallyEnd: merge('reasons'),
    contactLagMs: { mean: r2(mean(lag)), p50: r2(q(lag, 0.5)), p95: r2(q(lag, 0.95)), max: r2(q(lag, 1)) },
    clientPlan: { ballsToMe: cl.mine, planned: cl.plan, noPlan: cl.noPlan, skipped: cl.skip, lateAtPlanMs: { p50: r2(q(cl.lateMs, 0.5)), p95: r2(q(cl.lateMs, 0.95)) } },
    assign: { assigns: sum('assigns'), assignedHit: sum('assignHit'), mateSaved: sum('saves'), nobodyHit: sum('assignNoHit') },
    serverUs: { hitP50: r2(q(all('procUs'), 0.5)), hitP99: r2(q(all('procUs'), 0.99)), stepP50: r2(q(all('stepUs'), 0.5)), stepP99: r2(q(all('stepUs'), 0.99)) },
  };
}

// --rate-scale k: ép giới hạn 60 tin/giây giờ thật nhân k lần (bỏ qua rateLimit2); --scale 6 --rate-scale 1 tái hiện lỗi trước khi sửa ở PR 2
const RATE_SCALE = arg('rate-scale', null) == null ? null : Number(arg('rate-scale'));
if (RATE_SCALE != null) {
  DoublesRoom.prototype.allow = function (c) {
    const now = Date.now();
    const r = this.rate.get(c.sessionId) ?? { win: now, n: 0 };
    if (now - r.win >= 1000) { r.win = now; r.n = 0; }
    r.n++;
    this.rate.set(c.sessionId, r);
    const lim = RATE_LIMIT2 * RATE_SCALE;
    if (r.n === lim + 1) c.send('reject', { type: '*', reason: 'rate-limit' });
    return r.n <= lim;
  };
}

async function runNet() {
  doubles.timeScale = SCALE;
  const srv = await startServer({ port: 0, doubles: true });
  const url = `http://localhost:${srv.port}`;
  // simulateLatency nhận độ trễ khứ hồi (mỗi chiều một nửa), tính theo giờ thật
  srv.gs.simulateLatency(RTT / SCALE);
  // tạo lần lượt từng phòng (joinOrCreate sẽ vào phòng còn chỗ), phòng khóa khi đủ bốn người
  const rooms = [];
  for (const seed of seeds) rooms.push(await (async () => {
    // ghế và seed máy khách theo đúng thứ tự của simDoubles: SEATS[i] dùng seed*7+i+1
    const first = await netSeat(url, { seed: seed * 7 + 1, name: 'A1', seat: 'A1', rules: RULES, extra: { seed } });
    const ps = [first];
    for (const [i, s] of SEATS.entries()) if (s !== 'A1') ps.push(await netSeat(url, { seed: seed * 7 + i + 1, name: s, seat: s, roomId: first.room.roomId }));
    const live = matchMaker.getLocalRoomById(first.room.roomId);
    stat(live.engine).stopAt = K;
    return { ps, live };
  })());
  const t0 = performance.now();
  // sai lệch đồng hồ máy khách so với trọng tài (cùng tiến trình nên đo được trực tiếp)
  const clockErr = [];
  const lastStep = new Map();
  for (const { live } of rooms) {
    const adv = live.engine.advance.bind(live.engine);
    live.engine.advance = (dt) => { const r = adv(dt); lastStep.set(live, performance.now()); return r; };
  }
  const probe = setInterval(() => {
    for (const { ps, live } of rooms) {
      const ls = lastStep.get(live);
      if (ls == null || live.engine.phase === 'ended') continue;
      const trueNow = live.engine.now + ((performance.now() - ls) / 1000) * SCALE;
      for (const p of ps) if (p.clock.offset != null) clockErr.push(((p.clock.now() - trueNow) * 1000) / SCALE);
    }
  }, 250);
  await new Promise((res) => {
    const iv = setInterval(() => {
      const done = rooms.every(({ live }) => stat(live.engine).points.length >= K || live.engine.phase === 'ended');
      if (done || performance.now() - t0 > 30 * 60_000) { clearInterval(iv); res(); }
    }, 500);
  });
  clearInterval(probe);
  const clients = rooms.flatMap(({ ps }) => ps.map((p) => ({ sent: p.auto?.auto.sent ?? 0, ...cstat(p.auto?.auto ?? {}) })));
  // tin bị phòng từ chối (máy khách nhận reject), kể cả rate-limit: hit bị bỏ trước khi tới trọng tài thì không có reject riêng
  const clientRejects = {};
  for (const { ps } of rooms) for (const p of ps) for (const r of p.rejects) { const k = `${r.type}:${r.reason}`; clientRejects[k] = (clientRejects[k] || 0) + 1; }
  for (const { ps } of rooms) for (const p of ps) await p.stop(true);
  await srv.close();
  return { stats: rooms.map(({ live }) => stat(live.engine)), clients, clientRejects, clockErr, wallS: (performance.now() - t0) / 1000 };
}

// mô phỏng có máy khách lộ ra (bản sao simDoubles có giữ tham chiếu SeatAuto để đếm phía máy khách)
function runSimClients() {
  const stats = [], clients = [];
  const lat = RTT / 2000, dt = 1 / 60;
  for (const seed of seeds) {
    const e = new DoublesEngine({ seed, rules: RULES, firstServer: 0 });
    stat(e).stopAt = K;
    const P = Object.fromEntries(SEATS.map((s, i) => [s, new SeatAuto(s, { rand: seededRand(seed * 7 + i + 1) }, 0)]));
    const toServer = [], toClient = Object.fromEntries(SEATS.map((s) => [s, []]));
    e.start();
    for (let i = 0; i < 2400 / dt && e.phase !== 'ended' && stat(e).points.length < K; i++) {
      e.advance(dt);
      for (const ev of e.drain()) for (const s of SEATS) toClient[s].push({ at: e.now + lat, ev });
      for (const s of SEATS) {
        while (toClient[s].length && toClient[s][0].at <= e.now) { const { ev } = toClient[s].shift(); P[s].onEvent(ev, e.now - lat); }
        for (const a of P[s].tick(e.now)) toServer.push({ at: e.now + lat, s, a });
      }
      while (toServer.length && toServer[0].at <= e.now) {
        const { s, a } = toServer.shift();
        const { type, ...m } = a;
        if (type === 'move') e.move(s, m); else if (type === 'serve') e.serve(s, m); else e.hit(s, m);
      }
    }
    stats.push(stat(e));
    for (const s of SEATS) clients.push({ sent: P[s].auto.sent, ...cstat(P[s].auto) });
  }
  return { stats, clients };
}

const sim = runSimClients();
const net = await runNet();
const out = {
  rtt: RTT, rooms: ROOMS, rallies: K, scale: SCALE, rateScale: RATE_SCALE, rules: RULES, seeds: [seeds[0], seeds.at(-1)],
  sim: summarize(sim.stats, sim.clients),
  net: { ...summarize(net.stats, net.clients), clientRejects: net.clientRejects, clientClockErrMs: { p50: r2(q(net.clockErr, 0.5)), p05: r2(q(net.clockErr, 0.05)), p95: r2(q(net.clockErr, 0.95)) }, wallS: Math.round(net.wallS) },
};
writeFileSync(OUT, JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
process.exit(0);
