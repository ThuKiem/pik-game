// Ca trễ 150 ms khứ hồi ở tốc độ đồng hồ thật (không tua nhanh): một trận mất khoảng 3–4 phút.
// Không nằm trong `npm test` vì chậm. Chạy: npm run test:do-tre -w @pik/server
// Dùng để tách lỗi đồng bộ thật khỏi ảnh hưởng của việc tua nhanh đồng hồ trong room.test.mjs:
// ở đây độ rung của bộ hẹn giờ (kể cả mức khoảng 15,6 ms mặc định của Windows) không bị nhân lên.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, config } from './server-under-test.mjs';
import { closeServer } from './helpers.mjs';
import { latencyCase } from './latency-case.mjs';

let srv, url;
before(async () => {
  config.timeScale = 1;
  config.seed = 7;
  config.reconnectSeconds = 20;
  srv = await startServer({ port: 0 });
  url = `http://localhost:${srv.port}`;
});
after(async () => { await closeServer(srv); });

test('đồng hồ thật: trễ 150 ms khứ hồi, hai máy chơi hết trận, cùng kết quả, không có cú bị từ chối vì tới trễ', { timeout: 15 * 60_000 }, async (t) => {
  const r = await latencyCase({ srv, url, scale: 1 });
  t.diagnostic(`nền tảng ${process.platform}, tỷ số ${r.result.score.join('–')}, ${r.hits} cú, ${r.late.length} cú bị từ chối vì trễ hoặc lệch giờ, ${r.dropped} lần vượt giới hạn tin nhắn`);
  t.diagnostic(`tin hit tới máy chủ trễ hơn lúc chạm: trung vị ${r.hitLagMs.p50} ms, 95% dưới ${r.hitLagMs.p95} ms, lớn nhất ${r.hitLagMs.max} ms (máy chủ chấp nhận tới 200 ms)`);
  assert.equal(r.late.length, 0, JSON.stringify(r.late));
  assert.equal(r.dropped, 0, 'máy khách không vượt 60 tin mỗi giây');
});
