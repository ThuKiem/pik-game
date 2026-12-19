// Trận 1v1 qua máy chủ vẽ trên sân 3D của game: kiểm phần lõi (đoạn "TRẬN MÁY CHỦ: LÕI" cắt từ site/index.html) với máy chủ trận thật.
// Lõi đổi mọi thứ sang tọa độ của game: mình luôn ở phía gần (z > 0, chỉ số 0), đối thủ phía xa (z < 0, chỉ số 1).
// Hai bản lõi vào cùng một phòng pik_1v1, mỗi bên có một người chơi giả tính hoàn toàn bằng tọa độ của game
// (planContact với phía 0), nên nếu lõi đổi sai chiều cho người ở phía 1 thì cú đánh bị máy chủ từ chối và trận không chạy.
// Phần vẽ 3D (THREE, WebGL) không chạy ở đây; thử bằng trình duyệt theo docs/xep-hang.md.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from '@colyseus/sdk';
import { startServer, config } from './server-under-test.mjs';
import { until, sleep, cut, LATE, closeServer } from './helpers.mjs';
import { seededRand } from '../src/index.ts';
import { Trajectory, planContact, COURT } from '../src/shared.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const html = fs.readFileSync(path.join(here, '../../../site/index.html'), 'utf8');
function section(start, end) {
  const from = html.indexOf(start), to = html.indexOf(end, from);
  assert.ok(from >= 0 && to > from, start);
  return html.slice(from, to);
}
const CORE = section('// ===TRẬN MÁY CHỦ: LÕI===', '// ===TRẬN MÁY CHỦ: SÂN 3D===');
const GLUE = section('// ===TRẬN MÁY CHỦ: SÂN 3D===', '// ===TRẬN MÁY CHỦ HẾT===');

// Timer thô trên Windows: giới hạn hệ số tua, giữ nguyên ngưỡng kiểm độ trễ.
// Tua 6 lần thì cửa sổ lùi giờ của máy chủ (REWIND 0,2 s trận) chỉ còn 33 ms thật: khi chạy cả bộ test song song,
// vòng lặp sự kiện bị nghẽn quá mức đó nên vài cú thành 'stale'/'future' và test lúc đạt lúc hỏng. Tua 4 lần (50 ms thật).
const SCALE = process.platform === 'win32' ? 2 : 4;
let srv, url;
before(async () => {
  config.timeScale = SCALE;
  config.seed = 7;
  config.reconnectSeconds = 20;
  srv = await startServer({ port: 0 });
  url = `http://localhost:${srv.port}`;
});
after(async () => { await closeServer(srv); });

/** Lõi của game trong vm (không có THREE, DOM). */
// sự kiện tạo trong vm có nguyên mẫu (prototype) của vm: chép ra đối tượng thường để so sánh deepEqual
const plain = (e) => JSON.parse(JSON.stringify(e));

function loadCore() {
  const ctx = vm.createContext({ Trajectory, performance, setTimeout, clearTimeout, setInterval, clearInterval, console });
  vm.runInContext(CORE, ctx);
  return ctx.svxCore;
}

/**
 * Một máy chơi: lõi của game + người chơi giả chỉ biết tọa độ của game.
 * Ghi lại mọi sự kiện lõi phát ra để kiểm chiều sân.
 */
function player(room, seed) {
  const rand = seededRand(seed);
  const { L, K } = COURT;
  const st = { events: [], serves: [], launches: [], points: [], end: null, oppZ: [], welcome: 0, pause: 0, resume: 0, drop: 0, reconnect: 0, myHits: 0 };
  let me = { x: 0, z: L / 2 }, target = { ...me }, plan = null, serveAt = null, live = false, lastMove = -1, lastMs = 0, lastT = null;
  const on = {
    welcome: () => { st.welcome++; },
    serve: (e) => {
      st.serves.push(plain(e)); plan = null; live = false;
      me = { ...e.pos[0] }; target = { ...me };
      serveAt = e.server === 0 ? core.now() + 0.6 : null;
    },
    launch: (e) => {
      st.launches.push(plain(e)); plan = null; live = true;
      if (e.by === 0) { target = { x: 0, z: e.hits <= 2 ? L / 2 - 0.8 : K + 1.5 }; return; }
      if (rand() < 0.15) return; // có lúc bỏ bóng để pha bóng kết thúc
      // tính hoàn toàn bằng tọa độ của game: mình ở phía 0 (z > 0)
      const pl = planContact(core.tr, 0, e.hits, me, 4.2, 0.12, Math.max(0, core.now() - e.t), true);
      if (!pl) return;
      const sx = Math.sign(pl.P.x) || 1;
      let z = pl.P.z;
      if (pl.volley && Math.abs(z) < K + 0.2) z = K + 0.2;
      target = { x: pl.P.x - sx * 0.55, z };
      plan = { at: e.t + pl.dt, kind: ['dink', 'drop', 'drive', 'lob', 'slice'][Math.floor(rand() * 5)], aim: (rand() - 0.5) * 1.2 };
    },
    point: (e) => { st.points.push(plain(e)); plan = null; live = false; serveAt = null; },
    pause: () => { st.pause++; plan = null; live = false; serveAt = null; },
    resume: () => { st.resume++; },
    drop: () => { st.drop++; },
    reconnect: () => { st.reconnect++; },
    end: (e) => { st.end = plain(e); },
  };
  const core = loadCore()(room, { on });
  room.reconnection.minUptime = 0;
  const tick = setInterval(() => {
    if (!core.synced() || st.end) return;
    const now = core.now();
    const dt = lastT == null ? 0 : Math.max(0, now - lastT);
    lastT = now;
    const dx = target.x - me.x, dz = target.z - me.z, d = Math.hypot(dx, dz), step = 4.2 * dt;
    if (live && d > 1e-6) { const f = d <= step ? 1 : step / d; me = { x: me.x + dx * f, z: me.z + dz * f }; }
    const ms = performance.now();
    if (live && now - lastMove >= 1 / 15 && ms - lastMs >= 25) { lastMove = now; lastMs = ms; core.move(me.x, me.z); }
    if (core.phase === 'rally' || core.phase === 'point') { const q = core.oppAt(now - 0.12); if (q) st.oppZ.push(q.z); }
    if (serveAt != null && now >= serveAt && core.phase === 'serve') { serveAt = null; core.serve('giu', 0); }
    // máy chủ chạy nhanh gấp SCALE lần nên đồng hồ trận chỉ nhích theo bước 1/60 s thật (0,1 s trận): gửi trễ một chút để không bị "future"
    if (plan && now >= plan.at + 0.07 * SCALE / 6) { const p = plan; plan = null; st.myHits++; core.hit(p.at, p.kind, p.aim, -0.05); }
  }, 4);
  return { core, st, room, stop: () => { clearInterval(tick); core.leave(true); } };
}

async function twoPlayers() {
  // gắn lõi ngay khi vào phòng (như svxStart trong game), vì máy chủ gửi welcome ngay sau khi vào
  const ra = await new Client(url).joinOrCreate('pik_1v1', { name: 'An', rules: 'fast' });
  const a = player(ra, 31);
  const rb = await new Client(url).joinById(ra.roomId, { name: 'Bình' });
  return [a, player(rb, 32)];
}

function checkSides(p) {
  const { st } = p;
  assert.ok(st.serves.length > 0, 'có lượt giao');
  for (const e of st.serves) {
    assert.ok(e.pos[0].z > 0, 'mình đứng phía gần lúc giao: ' + JSON.stringify(e.pos));
    assert.ok(e.pos[1].z < 0, 'đối thủ đứng phía xa lúc giao: ' + JSON.stringify(e.pos));
    assert.ok(e.server === 0 || e.server === 1);
  }
  for (const e of st.launches) {
    if (e.by === 0) assert.ok(e.p.z > 0 && e.v.z < 0, 'cú của mình đánh từ phía gần sang phía xa');
    else assert.ok(e.p.z < 0 && e.v.z > 0, 'cú của đối thủ bay về phía mình');
  }
  assert.ok(st.oppZ.length > 50, 'có vị trí đối thủ');
  assert.ok(st.oppZ.every((z) => z < 0), 'đối thủ luôn ở phía xa');
  // sai chiều sân hay sai tọa độ sẽ ra 'out-of-reach' hoặc 'bad-input' (và rất nhiều 'too-fast'): không được có cái nào
  const rej = plain(p.core.rejects);
  assert.deepEqual(rej.filter((r) => ['out-of-reach', 'bad-input'].includes(r.reason)), [], 'không có cú đánh hay bước chạy bị từ chối vì sai vị trí');
  // 'stale'/'future'/'too-fast' lẻ tẻ chỉ do đồng hồ trận ở máy thử chạy nhanh gấp SCALE lần
  // (máy chủ nhích 0,1 s trận mỗi bước): cho phép rất ít
  const timing = rej.filter((r) => LATE.includes(r.reason)).length;
  assert.ok(timing <= Math.max(2, p.st.myHits / 10), 'quá nhiều cú bị từ chối vì lệch giờ: ' + timing);
}

test('lõi sân 3D: hai máy chơi hết trận trong phòng 1v1, mỗi máy thấy mình ở phía gần, tỷ số và kết quả khớp', { timeout: 150_000 }, async () => {
  const [a, b] = await twoPlayers();
  try {
    await until(() => a.st.end && b.st.end, 140_000, 50);
    assert.equal(a.core.side + b.core.side, 1, 'hai người ở hai phía');
    assert.equal(a.core.f, a.core.side === 1 ? -1 : 1);
    for (const p of [a, b]) checkSides(p);
    assert.ok(a.st.myHits > 3 && b.st.myHits > 3, 'hai bên đều đánh được');
    // kết quả nhìn từ hai phía: người thắng của bên này là người thua của bên kia, tỷ số đảo chiều
    assert.equal(a.st.end.winner, 1 - b.st.end.winner);
    assert.deepEqual(a.st.end.score, [...b.st.end.score].reverse());
    // thắng cách 2 điểm: điểm cao nhất có thể quá target (ví dụ 12-10)
    { const sc = a.st.end.score; assert.ok(Math.max(...sc) >= a.core.target && Math.abs(sc[0] - sc[1]) >= 2, JSON.stringify(sc)); }
    // điểm từng pha cũng đảo chiều và khớp
    assert.equal(a.st.points.length, b.st.points.length);
    a.st.points.forEach((e, i) => {
      const o = b.st.points[i];
      assert.equal(e.winner, 1 - o.winner);
      assert.equal(e.server, 1 - o.server);
      assert.deepEqual(e.score, [...o.score].reverse());
    });
    // lượt giao: cùng một người giao, nhìn từ hai phía
    a.st.serves.forEach((e, i) => { const o = b.st.serves[i]; if (o) assert.equal(e.server, 1 - o.server); });
  } finally { a.stop(); b.stop(); }
});

test('lõi sân 3D: rớt mạng giữa trận thì bên kia thấy tạm dừng, máy rớt tự vào lại, vẽ lại đúng phía và chơi tiếp tới hết trận', { timeout: 150_000 }, async () => {
  const [a, b] = await twoPlayers();
  try {
    await until(() => a.st.launches.length >= 4, 60_000, 20);
    cut(a);
    await until(() => b.st.pause > 0, 15_000);
    await until(() => a.st.reconnect > 0 && a.st.welcome >= 2, 20_000);
    await until(() => b.st.resume > 0, 15_000);
    await until(() => a.st.end && b.st.end, 140_000, 50);
    assert.equal(a.st.end.winner, 1 - b.st.end.winner);
    assert.deepEqual(a.st.end.score, [...b.st.end.score].reverse());
    assert.equal(a.st.drop, 1);
    for (const p of [a, b]) checkSides(p);
  } finally { a.stop(); b.stop(); }
});

test('lõi sân 3D: rời trận giữa chừng là thua do bỏ trận, bên kia nhận kết quả thắng', { timeout: 60_000 }, async () => {
  const [a, b] = await twoPlayers();
  try {
    await until(() => a.st.serves.length > 0 && b.st.serves.length > 0, 20_000);
    await a.core.leave(true);
    await until(() => b.st.end, 15_000);
    assert.equal(b.st.end.winner, 0);
    assert.equal(b.st.end.forfeit, true);
    // gửi sau khi rời không làm hỏng gì
    assert.equal(a.core.move(0, 3), false);
  } finally { a.stop(); b.stop(); }
});

test('game: trận xếp hạng vào sân 3D bằng chỗ đã giữ, trang 2D cũ chỉ còn khi có cờ xh2d; trận qua máy chủ không cộng sao', () => {
  assert.match(html, /import \{[^}]*\bTrajectory\b[^}]*\} from '\.\/shared\/pik-shared\.js'/);
  assert.match(html, /import \{[^}]*\bSHOT_KINDS\b[^}]*\} from '\.\/shared\/pik-shared\.js'/);
  const xh = section('// ===XẾP HẠNG THỬ: LUỒNG===', '// ===XẾP HẠNG THỬ HẾT===');
  assert.match(xh, /function xhOpenMatch\(m\)\{if\(String\(HASH\)\.includes\('xh2d'\)\)\{xhOpenFrame\(m\);return\}/);
  assert.match(xh, /consumeSeatReservation\(m\.reservation\)[\s\S]*svxStart\(r,\{ranked:true,back:'xh'\}\)/);
  // không cộng sao, không tính thử thách ngày, không tính trận thắng: đặt S8.kind khác 'match' và chặn dailyAdd
  assert.match(GLUE, /onHook\('start',\(\)=>\{if\(SVX\.on\)S8\.kind='rank'\}\)/);
  assert.match(GLUE, /dailyAdd=\(\.\.\.a\)=>\{if\(SVX\.on\)return;/);
  // địa chỉ thử chỉ nhận máy cục bộ
  assert.match(GLUE, /\/\^\(localhost\|127\\\.0\\\.0\\\.1\)\(:\\d\+\)\?\$\//);
});

test('1v1 bỏ chọn Đôi tạm thời, hủy lượt vào muộn không mở sân', async () => {
  const ctx = vm.createContext({ SVX: { on: true }, prefs: { dbl: true }, DBLQ: [], XH: { st: 'idle', gen: 0 },
    xhRender() {}, myName: () => 'An', svxStart: () => assert.fail('đã hủy') });
  vm.runInContext(html.match(/const wantDbl=.*/)[0] + '\n' + GLUE.match(/DBLQ.unshift.*/)[0], ctx);
  assert.equal(vm.runInContext('wantDbl()', ctx), false);
  ctx.SVX.on = false;
  assert.equal(vm.runInContext('wantDbl()', ctx), true);
  let resolve, left = false;
  ctx.xhLib = () => ({ Client: class { joinOrCreate() { return new Promise(r => resolve = r); } } });
  const p = vm.runInContext(section('async function svxQuick()', '// mỗi khung hình, sau update') + '\nsvxQuick()', ctx);
  await until(() => !!resolve);
  ctx.XH.gen++;
  ctx.XH.st = 'queue';
  resolve({ leave: async consent => { left = consent; } });
  await p;
  assert.equal(left, true);
  assert.equal(ctx.XH.st, 'queue');
});

test('reload 3D chỉ dùng lại phiếu của cùng tài khoản, đúng máy chủ và còn hạn', async () => {
  const data = new Map();
  const sessionStorage = { getItem: k => data.get(k), setItem: (k,v) => data.set(k,v), removeItem: k => data.delete(k) };
  let save, uid = 'an', calls = 0, starts = 0;
  const XH = { url: 'http://localhost:2567', gen: 0 };
  const SVX = { on: true, ranked: true, c: { room: { reconnectionToken: 'room:token' } } };
  const ctx = vm.createContext({ XH, SVX, sessionStorage, walUid: () => uid,
    window: { addEventListener: (_, fn) => { save = fn; } }, show() {}, xhRender() {},
    xhLib: () => ({ Client: class { async reconnect(t) { calls++; assert.equal(t, 'room:token'); return {}; } } }),
    svxStart: (_, opts) => { if (opts.ranked) starts++; } });
  vm.runInContext(section('function svxForget()', 'const SVX_DELAY'), ctx);
  save(); uid = 'binh'; await ctx.svxRestore();
  assert.equal(data.size, 0);
  uid = 'an'; save(); XH.url += '/other'; await ctx.svxRestore();
  save(); const key = 'pik_3d_session';
  data.set(key, JSON.stringify({ ...JSON.parse(data.get(key)), until: 1 }));
  await ctx.svxRestore();
  assert.equal(calls, 0);
  save(); await ctx.svxRestore(); await ctx.svxRestore();
  assert.equal(calls, 1);
  assert.equal(starts, 1);
  SVX.ended = {}; save(); assert.equal(data.size, 0);
});
