// Đồng hồ trận Online (lõi svxCore trong site/index.html): máy chủ dừng đồng hồ khi có người rớt mạng.
// Máy còn lại phải theo đúng giờ máy chủ ngay khi trận chạy tiếp, kể cả khi mạng chậm hơn lúc đầu trận,
// nếu không mọi cú đánh sau đó bị máy chủ từ chối vì "future".
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
const html = readFileSync(new URL('../site/index.html', import.meta.url), 'utf8');
const CORE = html.slice(html.indexOf('// ===TRẬN MÁY CHỦ: LÕI==='), html.indexOf('// ===TRẬN MÁY CHỦ: SÂN 3D==='));

/** Phòng giả với giờ giả: rtt là độ trễ khứ hồi (ms), chay là đồng hồ máy chủ có chạy hay không. */
function dung(rtt = 40) {
  const w = { ms: 1000, t: 5, chay: true, rtt, viec: [], on: {}, pong: true };
  const hen = (f, d) => { w.viec.push({ at: w.ms + d, f }); return w.viec.length; };
  const ctx = vm.createContext({ console, Trajectory: class {}, performance: { now: () => w.ms }, setTimeout: hen, clearTimeout() {}, clearInterval() {},
    setInterval: (f, d) => { const lap = () => { f(); hen(lap, d); }; hen(lap, d); return 1; } });
  vm.runInContext(CORE + ';this.svxCore=svxCore', ctx);
  const nhan = (k, m) => hen(() => w.on[k](m), w.rtt / 2);
  w.phat = (k, m) => nhan(k, { t: w.t, ...m });
  const room = { onMessage: (k, f) => { w.on[k] = f; }, onStateChange() {}, onLeave() {}, onReconnect: (f) => { w.noiLai = f; },
    send: (k, m) => { if (k === 'ping') hen(() => { nhan('pong', { c: m.c, t: w.t, scale: 1, phase: 'rally' }); }, w.rtt / 2); } };
  w.chayToi = (ms) => { const het = w.ms + ms; while (w.ms < het) { w.ms += 1; if (w.chay) w.t += 0.001; const den = w.viec.filter((v) => v.at <= w.ms); w.viec = w.viec.filter((v) => v.at > w.ms); den.forEach((v) => v.f()); } };
  w.c = ctx.svxCore(room);
  w.lech = () => Math.abs(w.c.now() - w.t);
  return w;
}

test('trận chạy tiếp sau khi đối thủ rớt mạng: giờ khớp ngay, lệch dưới 50 ms', () => {
  const w = dung(40);
  w.chayToi(3000); assert.ok(w.lech() < 0.01, 'đầu trận lệch ' + w.lech());
  w.phat('pause', { side: 1 }); w.chay = false; w.chayToi(6700);
  w.chay = true; w.phat('resume', { replay: true }); w.chayToi(30);
  assert.ok(w.lech() < 0.05, 'vừa chạy tiếp lệch ' + w.lech());
});

test('mạng chậm gấp đôi so với đầu trận: sau lúc dừng 8 giây vẫn khớp giờ', () => {
  const w = dung(40);
  w.chayToi(3000);
  w.rtt = 90; w.phat('pause', { side: 1 }); w.chay = false; w.chayToi(8000);
  w.chay = true; w.phat('resume', { replay: true });
  w.chayToi(100); assert.ok(w.lech() < 0.05, 'vừa chạy tiếp lệch ' + w.lech());
  w.chayToi(3000); assert.ok(w.lech() < 0.05, '3 giây sau lệch ' + w.lech());
});

test('mạng chậm hẳn đi giữa trận: đồng hồ vẫn được chỉnh lại, không bỏ mọi mẫu đo mãi', () => {
  const w = dung(20);
  w.chayToi(3000); w.rtt = 200;
  w.t -= 0.3; // đồng hồ hai máy trôi
  w.chayToi(30_000);
  assert.ok(w.lech() < 0.05, 'lệch ' + w.lech());
});

test('mạng đều: một mẫu đo chậm lẻ tẻ không làm giờ nhảy', () => {
  const w = dung(40);
  w.chayToi(3000); w.rtt = 400; w.chayToi(700); w.rtt = 40; w.chayToi(500);
  assert.ok(w.lech() < 0.02, 'lệch ' + w.lech());
});

test('2v2: trận chạy tiếp sau lúc dừng thì giờ khớp ngay dù mạng chậm hơn lúc đầu', async (t) => {
  const { court } = await import('../site/doi/court.mjs');
  const goc = performance.now; let gio = 1000; performance.now = () => gio; t.after(() => { performance.now = goc; });
  const h = {}, room = { reconnection: {}, onMessage: (k, f) => { h[k] = f; }, onStateChange() {}, onLeave() {}, onDrop() {}, onReconnect() {}, send() {} };
  const c = court(room, class {}, new Proxy({}, { get: () => () => {} })); t.after(() => c.stop());
  h.welcome({ mySeat: 'A1', matchId: 'm', snapshot: { phase: 'waiting', seq: 0, serverTime: 5, score: [0, 0], seats: [] } }); c.start?.();
  gio += 20; h.pong({ c: (gio - 20) / 1000, t: 5.01 }); // 20 ms khứ hồi
  gio += 8000; h.pong({ c: (gio - 90) / 1000, t: 5.01 }); // máy chủ đang dừng, mẫu chậm bị bỏ
  assert.ok(c.now() > 12, 'trước khi chạy tiếp giờ máy đã chạy trước');
  h.resume({ seq: 1, t: 5.01, replay: true });
  assert.ok(Math.abs(c.now() - 5.055) < 0.01, 'giờ sau khi chạy tiếp ' + c.now());
});
