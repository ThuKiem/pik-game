// Bảng đo độ trễ khứ hồi 50 / 100 / 150 / 200 ms cho 1v1 và 2v2 qua WebSocket thật (đồng hồ trận tua 6 lần).
// Không nằm trong `npm test` (vài phút). Chạy: node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON test/do-tre-bang.mjs
// Mỗi ca: một trận đủ, kiểm các máy cùng chuỗi sự kiện và cùng kết quả, đếm cú bị từ chối vì trễ và lệnh bị giới hạn tin.
import assert from 'node:assert/strict';
import { startServer, config, matchMaker } from './server-under-test.mjs';
import { doubles } from '../src/index.ts';
import { closeServer, sleep, LATE } from './helpers.mjs';
import { latencyCase } from './latency-case.mjs';
import { four } from './helpers2.mjs';

const SCALE = 6, RTTS = (process.env.RTTS || '50,100,150,200').split(',').map(Number);
config.timeScale = SCALE; config.seed = 7; config.reconnectSeconds = 20;
doubles.timeScale = SCALE;
const srv = await startServer({ port: 0, doubles: true });
const url = `http://localhost:${srv.port}`;
const rows = [];
const q = (xs, p) => { const s = [...xs].sort((a, b) => a - b); return s.length ? Math.round(s[Math.min(s.length - 1, Math.floor(p * s.length))] * 1000) : null; };
try {
  for (const rtt of RTTS) {
    const r = await latencyCase({ srv, url, scale: SCALE, rtt, seeds: [11, 12] });
    rows.push({ mode: '1v1', rtt, points: r.result.points.length, hits: r.hits, sent: r.sentHits, got: r.gotHits, late: r.late.length, limited: r.dropped, p50: r.hitLagMs.p50, p95: r.hitLagMs.p95 });
  }
  for (const rtt of RTTS) {
    srv.gs.simulateLatency(rtt / SCALE);
    const ps = await four(url);
    try {
      const room = matchMaker.getLocalRoomById(ps[0].room.roomId);
      const lags = []; let got = 0;
      const hit = room.engine.hit.bind(room.engine);
      room.engine.hit = (s, m) => { got++; if (room.engine.phase === 'rally' && typeof m?.t === 'number') lags.push(room.engine.now - m.t); return hit(s, m); };
      const ends = await Promise.all(ps.map((p) => p.endPromise));
      await sleep(300);
      for (const p of ps.slice(1)) assert.deepEqual(p.events, ps[0].events, `${rtt} ms: cùng chuỗi sự kiện ${p.seat}`);
      for (const e of ends) assert.deepEqual(e, ends[0]);
      const pts = ps[0].events.filter((e) => e.type === 'point');
      const rejects = ps.flatMap((p) => p.rejects);
      const hits = room.outcome.result.points.reduce((s, p) => s + p.hits, 0);
      rows.push({ mode: '2v2', rtt, points: pts.length, hits, sent: ps.reduce((s, p) => s + p.auto.auto.sent, 0), got,
        late: rejects.filter((x) => LATE.includes(x.reason)).length, limited: rejects.filter((x) => x.reason === 'rate-limit' && x.type !== 'sync').length, p50: q(lags, 0.5), p95: q(lags, 0.95) });
    } finally { srv.gs.simulateLatency(0); for (const p of ps) await p.stop?.(); }
  }
} finally { await closeServer(srv); }
console.log('| Chế độ | Trễ khứ hồi | Pha | Cú | Hit gửi / tới | Bị từ chối vì trễ | Bị giới hạn tin | Hit tới trễ p50 / p95 (giờ trận) |');
console.log('|---|---|---|---|---|---|---|---|');
for (const r of rows) console.log(`| ${r.mode} | ${r.rtt} ms | ${r.points} | ${r.hits} | ${r.sent} / ${r.got} | ${r.late} | ${r.limited} | ${r.p50} / ${r.p95} ms |`);
process.exit(0);
