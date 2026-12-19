// Chạy trận trên trọng tài không qua mạng nhưng có độ trễ giả lập: ý định tới máy chủ trễ `lat` giây,
// sự kiện tới máy khách trễ `lat` giây. Đồng hồ máy khách khớp đồng hồ máy chủ (như sau khi đồng bộ bằng ping).
import { MatchEngine, AutoPlayer, seededRand } from '../src/index.ts';
import { COURT, Trajectory, sideSign } from '../src/shared.js';

export function simMatch({ seed = 5, seeds = [11, 12], lat = 0.075, rules = 'fast', dt = 1 / 60, maxT = 1800, auto = {}, engine = {} } = {}) {
  const e = new MatchEngine({ seed, rules, ...engine });
  const P = [new AutoPlayer({ side: 0, rand: seededRand(seeds[0]), ...auto }), new AutoPlayer({ side: 1, rand: seededRand(seeds[1]), ...auto })];
  const toServer = [], toClient = [[], []];
  const seen = [[], []];
  const rejects = [];
  e.start();
  for (let i = 0; i < maxT / dt && e.phase !== 'ended'; i++) {
    e.advance(dt);
    for (const ev of e.drain()) for (const s of [0, 1]) toClient[s].push({ at: e.now + lat, ev });
    for (const s of [0, 1]) {
      while (toClient[s].length && toClient[s][0].at <= e.now) { const { ev } = toClient[s].shift(); seen[s].push(ev); P[s].onEvent(ev, e.now - lat); }
      // máy khách thấy thời gian trễ hơn máy chủ lat giây khi nhận sự kiện, nhưng đồng hồ của nó khớp máy chủ
      for (const a of P[s].tick(e.now)) toServer.push({ at: e.now + lat, s, a });
    }
    while (toServer.length && toServer[0].at <= e.now) {
      const { s, a } = toServer.shift();
      const { type, ...m } = a;
      const r = type === 'move' ? e.move(s, m) : type === 'serve' ? e.serve(s, m) : e.hit(s, m);
      if (!r.ok && r.reason !== 'locked') rejects.push({ s, type, reason: r.reason });
    }
  }
  for (const ev of e.drain()) for (const s of [0, 1]) seen[s].push(ev);
  for (const s of [0, 1]) for (const q of toClient[s]) seen[s].push(q.ev);
  return { engine: e, result: e.result(), seen, rejects };
}

/** Cho trọng tài chạy tới khi điều kiện đúng. Trả các sự kiện đã phát. */
export function runUntil(e, cond, maxT = 60, dt = 1 / 120) {
  const evs = [];
  for (let i = 0; i < maxT / dt && !cond(evs); i++) { e.advance(dt); evs.push(...e.drain()); }
  return evs;
}

/** Đưa trận tới lúc bên giao đã giao. Trả sự kiện launch của quả giao. */
export function toServeLaunch(e, k = 'giu') {
  if (e.phase === 'waiting') e.start();
  runUntil(e, () => e.phase === 'serve');
  const r = e.serve(e.server, { k, aim: 0 });
  if (!r.ok) throw new Error('giao không được: ' + r.reason);
  const ev = e.drain().find((x) => x.type === 'launch');
  return ev;
}

/**
 * Cho `side` chạy hợp lệ (dưới tốc độ tối đa) tới chỗ đón bóng thoả `want`, rồi báo chạm đúng lúc đó.
 * want(st, dt, nb): st là trạng thái bóng sau dt giây, nb là số lần nảy bên `side` trước đó. Trả vị trí đứng hoặc null.
 * Trả { res, t, stand } hoặc null nếu không kịp.
 */
export function intercept(e, side, launch, want, { speed = 4.8, kind = 'drive', late = 0 } = {}) {
  const tr = new Trajectory(launch.p, launch.v, launch.w);
  const s = sideSign(side);
  const start = e.position(side);
  const from = e.now - launch.t;
  for (let i = Math.ceil(from * 120) + 6; i < 600; i++) {
    const dt = i / 120;
    const st = tr.at(dt);
    const nb = tr.bouncesBefore(dt).filter((b) => b.p.z * s > 0).length;
    const stand = want(st, dt, nb);
    if (!stand) continue;
    const d = Math.hypot(stand.x - start.x, stand.z - start.z);
    if (d / speed > dt - from - 0.05) continue;
    // chạy tới chỗ đứng rồi chờ
    let pos = { ...start };
    const tHit = launch.t + dt;
    while (e.now < tHit - 1e-9) {
      const step = Math.min(1 / 120, tHit - e.now);
      e.advance(step);
      const dx = stand.x - pos.x, dz = stand.z - pos.z, dd = Math.hypot(dx, dz), mv = speed * step;
      pos = dd <= mv ? { ...stand } : { x: pos.x + dx / dd * mv, z: pos.z + dz / dd * mv };
      const r = e.move(side, { x: pos.x, z: pos.z, t: e.now });
      if (!r.ok) throw new Error('chạy bị từ chối: ' + r.reason);
      if (e.phase !== 'rally') return null;
    }
    // late: ý định tới máy chủ trễ `late` giây sau lúc chạm (mạng chậm)
    const evs = late > 0 ? runUntil(e, () => e.now >= tHit + late - 1e-9, late + 1) : [];
    return { res: e.hit(side, { t: tHit, kind, aim: 0, rel: -0.1 }), t: tHit, stand, st, evs };
  }
  return null;
}

export { COURT };
