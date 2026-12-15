// Máy khách giả lập cho kiểm thử: nối WebSocket thật bằng @colyseus/sdk, ước lượng đồng hồ máy chủ bằng ping,
// và để AutoPlayer chơi như người thật (chỉ gửi move, serve, hit).
import { Client } from '@colyseus/sdk';
import { matchMaker } from '@colyseus/core';
import { AutoPlayer, seededRand } from '../src/index.ts';

export const EVENTS = ['countdown', 'serve', 'launch', 'point', 'pause', 'resume', 'end'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Đồng hồ máy chủ theo máy khách: lấy mẫu ping có độ trễ thấp nhất. */
export class ServerClock {
  constructor(scale = 1) { this.scale = scale; this.offset = null; this.best = Infinity; }
  local() { return performance.now(); }
  sample({ c, t, scale }) {
    if (scale) this.scale = scale;
    const now = this.local(), rtt = now - c;
    if (rtt > this.best * 1.5 && this.offset != null) return;
    this.best = Math.min(this.best, rtt);
    this.offset = t + (rtt / 2000) * this.scale - (now / 1000) * this.scale;
  }
  now() { return this.offset == null ? 0 : (this.local() / 1000) * this.scale + this.offset; }
}

/**
 * Một người chơi giả lập qua mạng.
 * opts: { url, seed, name, rules, auto (tuỳ chọn AutoPlayer), room (đã có sẵn), roomId }
 */
export async function netPlayer(opts) {
  const client = new Client(opts.url);
  const room = opts.room ?? (opts.roomId ? await client.joinById(opts.roomId, { name: opts.name }) : await client.joinOrCreate('pik_1v1', { name: opts.name, rules: opts.rules }));
  room.reconnection.minUptime = 0;
  const p = {
    client, room, events: [], rejects: [], welcome: [], clock: new ServerClock(),
    auto: null, ended: null, stopped: false, sendHook: null,
  };
  let resolveEnd;
  p.endPromise = new Promise((r) => (resolveEnd = r));
  room.onMessage('pong', (m) => p.clock.sample(m));
  room.onMessage('welcome', (m) => {
    p.welcome.push(m);
    p.side = m.side;
    p.clock.scale = m.scale;
    if (!p.auto) p.auto = new AutoPlayer({ side: m.side, rand: seededRand(opts.seed ?? 1), ...opts.auto });
  });
  room.onMessage('reject', (m) => p.rejects.push(m));
  for (const type of EVENTS) {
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
    for (const a of p.auto.tick(p.clock.now())) {
      const { type, ...msg } = a;
      if (p.sendHook && p.sendHook(type, msg) === false) continue;
      try { room.send(type, msg); } catch {}
    }
  }, 4);
  p.stop = async (leave = true) => {
    p.stopped = true;
    clearInterval(p.pingTimer); clearInterval(p.tickTimer);
    if (leave) { try { await room.leave(true); } catch {} }
  };
  return p;
}

/** Chờ tới khi điều kiện đúng hoặc hết giờ. */
export async function until(cond, ms = 10_000, step = 10) {
  const t0 = Date.now();
  while (!cond()) {
    if (Date.now() - t0 > ms) throw new Error('hết giờ chờ');
    await sleep(step);
  }
}

export { sleep };

/** Hai người chơi giả lập vào cùng một phòng. */
export async function pair(url, seedA = 11, seedB = 12, opts = {}) {
  const a = await netPlayer({ url, seed: seedA, name: 'A', ...opts });
  const b = await netPlayer({ url, seed: seedB, name: 'B', roomId: a.room.roomId, ...opts });
  return [a, b];
}
/** Phòng trên máy chủ (cùng tiến trình) của một người chơi giả lập. */
export const roomOf = (p) => matchMaker.getLocalRoomById(p.room.roomId);
/** Cắt kết nối như mất sóng (mã 4010: được phép vào lại), giống nút "Thử rớt mạng" của trang thử. */
export const cut = (p) => p.room.connection.transport.ws.close(4010);
/** Các lý do từ chối cho thấy cú đánh hay bước chạy tới máy chủ trễ hoặc lệch giờ. */
export const LATE = ['stale', 'future', 'too-fast', 'out-of-reach'];
