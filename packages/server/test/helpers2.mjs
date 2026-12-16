// Máy khách giả lập cho trận đôi: nối WebSocket thật bằng @colyseus/sdk, ước lượng đồng hồ máy chủ bằng ping,
// và để SeatAuto chơi ghế của mình (chỉ gửi move, serve, hit).
import { Client } from '@colyseus/sdk';
import { SeatAuto } from '../src/seat-auto.ts';
import { seededRand } from '../src/engine.ts';
import { ServerClock, sleep, track } from './helpers.mjs';

export const EVENTS2 = ['countdown', 'serve', 'launch', 'assign', 'point', 'pause', 'resume', 'control', 'seat', 'end'];

export async function netSeat(url, { seed = 1, name, seat, bots, rules, roomId, play = true, roomName = 'pik_doi_thu', extra = {} } = {}) {
  const client = new Client(url);
  const opts = { name, seat, bots, rules, ...extra };
  const room = roomId ? await client.joinById(roomId, opts) : await client.joinOrCreate(roomName, opts);
  room.reconnection.minUptime = 0;
  const p = { client, room, events: [], rejects: [], welcome: [], snapshots: [], callouts: [], results: [], clock: new ServerClock(), auto: null, ended: null, stopped: !play };
  let resolveEnd;
  p.endPromise = new Promise((r) => (resolveEnd = r));
  room.onMessage('pong', (m) => p.clock.sample(m));
  room.onMessage('welcome', (m) => {
    p.welcome.push(m);
    p.seat = m.mySeat;
    p.clock.scale = m.scale;
    if (!p.auto) p.auto = new SeatAuto(m.mySeat, { rand: seededRand(seed) });
  });
  room.onMessage('snapshot', (m) => p.snapshots.push(m));
  room.onMessage('callout', (m) => p.callouts.push(m));
  room.onMessage('result', (m) => p.results.push(m));
  room.onMessage('reject', (m) => p.rejects.push(m));
  room.onMessage('cancel', () => {});
  for (const type of EVENTS2) {
    room.onMessage(type, (ev) => {
      p.events.push(ev);
      p.auto?.onEvent(ev, p.clock.now());
      if (type === 'end') { p.ended = ev; resolveEnd(ev); }
    });
  }
  const ping = () => { try { room.send('ping', { c: performance.now() }); } catch {} };
  for (let i = 0; i < 5; i++) { ping(); await sleep(20); }
  p.pingTimer = setInterval(ping, 500);
  p.tickTimer = setInterval(() => {
    if (p.stopped || !p.auto || p.clock.offset == null) return;
    for (const a of p.auto.tick(p.clock.now())) { const { type, ...msg } = a; try { p.room.send(type, msg); } catch {} }
  }, 4);
  p.stop = async (leave = true) => {
    p.stopped = true;
    clearInterval(p.pingTimer); clearInterval(p.tickTimer);
    if (leave) { try { await p.room.leave(true); } catch {} }
  };
  return track(p);
}

/** Bốn người vào cùng một phòng thử (A1, B1, A2, B2). */
export async function four(url, o = {}) {
  const a1 = await netSeat(url, { seed: 11, name: 'An', ...o });
  const rest = [];
  for (const [i, n] of [[12, 'Bình'], [13, 'Chi'], [14, 'Dũng']].entries()) rest.push(await netSeat(url, { seed: n === 'Bình' ? 12 : 13 + i, name: n, roomId: a1.room.roomId, ...o }));
  return [a1, ...rest];
}
