// Ca trễ khứ hồi qua WebSocket thật: hai máy khách giả lập đánh hết trận khi máy chủ giả lập độ trễ `rtt` ms (theo giờ trận).
// Dùng chung cho room.test.mjs (đồng hồ tua nhanh) và do-tre-that.mjs (đồng hồ thật).
import assert from 'node:assert/strict';
import { pair, roomOf, until, LATE } from './helpers.mjs';

/**
 * Chạy một trận và kiểm phần đồng bộ (cùng chuỗi sự kiện, lượt giao, tỷ số, kết quả).
 * Trả về số cú, các lần bị từ chối vì tới trễ/lệch giờ, và độ trễ thực tế của tin `hit` khi tới máy chủ.
 */
export async function latencyCase({ srv, url, scale, rtt = 150, seeds = [11, 12] }) {
  srv.gs.simulateLatency(rtt / scale);
  const [a, b] = await pair(url, seeds[0], seeds[1]);
  try {
    const room = roomOf(a);
    let result = null;
    room.onResult = (r) => { result = r; };
    // ghi lại máy chủ nhận tin hit trễ bao lâu so với lúc chạm máy khách báo (giây, theo giờ trận)
    const lags = [];
    // đếm lệnh hit máy khách gửi và trọng tài nhận: phòng không được bỏ lệnh đánh nào (giới hạn tin, mạng)
    let sentHits = 0, gotHits = 0;
    for (const p of [a, b]) p.sendHook = (type) => { if (type === 'hit') sentHits++; };
    const hit = room.engine.hit.bind(room.engine);
    room.engine.hit = (side, m) => { gotHits++; if (room.engine.phase === 'rally' && typeof m?.t === 'number') lags.push(room.engine.now - m.t); return hit(side, m); };
    const [ea, eb] = await Promise.all([a.endPromise, b.endPromise]);
    assert.deepEqual(ea, eb);
    assert.equal(ea.forfeit, false);
    // cùng chuỗi sự kiện, cùng thứ tự
    assert.deepEqual(a.events, b.events);
    const serves = a.events.filter((e) => e.type === 'serve');
    const points = a.events.filter((e) => e.type === 'point');
    assert.ok(points.length >= 11);
    assert.equal(serves.length, points.length, 'mỗi điểm bắt đầu bằng một lượt giao');
    // lượt giao sau mỗi điểm đúng như máy chủ báo trong sự kiện point
    for (let i = 1; i < serves.length; i++) {
      assert.equal(serves[i].server, points[i - 1].server);
      assert.deepEqual(serves[i].score, points[i - 1].score);
    }
    assert.deepEqual(points.at(-1).score, ea.score);
    // trạng thái đồng bộ khớp kết quả
    await until(() => a.room.state.phase === 'ended' && b.room.state.phase === 'ended');
    for (const p of [a, b]) {
      assert.equal(p.room.state.score0, ea.score[0]);
      assert.equal(p.room.state.score1, ea.score[1]);
      assert.equal(p.room.state.winner, ea.winner);
    }
    // kết quả trọng tài (để ghi MMR và Sao ở bước sau)
    assert.ok(result);
    assert.deepEqual(result.score, ea.score);
    assert.equal(result.winner, ea.winner);
    assert.equal(result.points.length, points.length);
    const rejects = [...a.rejects, ...b.rejects];
    const sorted = [...lags].sort((x, y) => x - y);
    const ms = (q) => (sorted.length ? Math.round(sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))] * 1000) : null);
    return {
      result, hits: result.hits[0] + result.hits[1], rejects, sentHits, gotHits,
      late: rejects.filter((r) => LATE.includes(r.reason)),
      dropped: rejects.filter((r) => r.reason === 'rate-limit').length,
      hitLagMs: { p50: ms(0.5), p95: ms(0.95), max: ms(1) },
    };
  } finally {
    srv.gs.simulateLatency(0);
    await a.stop(); await b.stop();
  }
}
