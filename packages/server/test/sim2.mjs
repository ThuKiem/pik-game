// Trận đôi trên trọng tài đôi, không qua mạng nhưng có độ trễ giả lập (giống sim.mjs của 1v1).
import { DoublesEngine } from '../src/doubles-engine.ts';
import { SeatAuto } from '../src/seat-auto.ts';
import { seededRand } from '../src/engine.ts';
import { SEATS } from '../src/shared.js';

export function simDoubles({ seed = 5, rules = 'fast', lat = 0.075, dt = 1 / 60, maxT = 2400, firstServer = 0, auto = {}, bots = [], hooks = {}, contest = 0, engine = {} } = {}) {
  const e = new DoublesEngine({ seed, rules, firstServer, ...engine });
  for (const s of bots) e.setController(s, 'bot');
  const P = Object.fromEntries(SEATS.map((s, i) => [s, new SeatAuto(s, { rand: seededRand(seed * 7 + i + 1), ...auto }, contest)]));
  const toServer = [], toClient = Object.fromEntries(SEATS.map((s) => [s, []]));
  const seen = Object.fromEntries(SEATS.map((s) => [s, []]));
  const rejects = [];
  e.start();
  for (let i = 0; i < maxT / dt && e.phase !== 'ended'; i++) {
    e.advance(dt);
    hooks.step?.(e);
    for (const ev of e.drain()) for (const s of SEATS) toClient[s].push({ at: e.now + lat, ev });
    for (const s of SEATS) {
      while (toClient[s].length && toClient[s][0].at <= e.now) { const { ev } = toClient[s].shift(); seen[s].push(ev); P[s].onEvent(ev, e.now - lat); }
      for (const a of P[s].tick(e.now)) toServer.push({ at: e.now + lat, s, a });
    }
    while (toServer.length && toServer[0].at <= e.now) {
      const { s, a } = toServer.shift();
      const { type, ...m } = a;
      const r = type === 'move' ? e.move(s, m) : type === 'serve' ? e.serve(s, m) : e.hit(s, m);
      if (!r.ok && r.reason !== 'locked') rejects.push({ s, type, reason: r.reason, t: e.now });
    }
  }
  for (const ev of e.drain()) for (const s of SEATS) seen[s].push(ev);
  return { engine: e, result: e.result(), seen, rejects };
}
