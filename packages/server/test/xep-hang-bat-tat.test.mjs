// Xếp hạng chỉ mở ở môi trường thử nghiệm (chưa có vé vào trận xác thực người chơi).
// Chạy máy chủ thật (src/main.ts) trong tiến trình riêng với từng bộ biến môi trường,
// rồi thử vào hàng chờ: chỉ PIK_RANKED=1 (và không phải PIK_ENV=production) mới vào được.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { Client } from '@colyseus/sdk';
import { rankedFromEnv, signTicket } from '../src/index.ts';

const SECRET = 'khoa-thu-bat-tat-xep-hang-0123456789abcdef';

const MAIN = fileURLToPath(new URL('../src/main.ts', import.meta.url));

test('rankedFromEnv: mặc định tắt; PIK_RANKED=1 với khóa vé mới bật; thiếu khóa hoặc PIK_ENV=production thì tắt', () => {
  const quiet = console.warn; console.warn = () => {};
  try {
    assert.equal(rankedFromEnv({}), false);
    assert.equal(rankedFromEnv({ PIK_RANKED: '0' }), false);
    assert.equal(rankedFromEnv({ PIK_RANKED: 'true' }), false);
    assert.equal(rankedFromEnv({ PIK_RANKED: '1' }), false, 'thiếu khóa vé');
    assert.equal(rankedFromEnv({ PIK_RANKED: '1', PIK_TICKET_SECRET: 'ngan' }), false, 'khóa quá ngắn');
    assert.equal(rankedFromEnv({ PIK_RANKED: '1', PIK_TICKET_SECRET: SECRET }), true);
    assert.equal(rankedFromEnv({ PIK_RANKED: '1', PIK_TICKET_SECRET: SECRET, PIK_ENV: 'thu-nghiem' }), true);
    assert.equal(rankedFromEnv({ PIK_RANKED: '1', PIK_TICKET_SECRET: SECRET, PIK_ENV: 'production' }), false);
    assert.equal(rankedFromEnv({ PIK_RANKED: '1', PIK_TICKET_SECRET: SECRET, PIK_ENV: 'Production' }), false);
  } finally { console.warn = quiet; }
});

/** Chạy máy chủ với biến môi trường cho trước, trả về địa chỉ và cách tắt. */
async function server(extra) {
  const env = { ...process.env, PORT: '0', HOST: '127.0.0.1', ...extra };
  for (const k of ['PIK_RANKED', 'PIK_RANKED_VERIFIED', 'PIK_ENV', 'PIK_TICKET_SECRET', 'PIK_SUPABASE_URL', 'PIK_SUPABASE_SERVICE_KEY']) if (!(k in extra)) delete env[k];
  const child = spawn(process.execPath, ['--disable-warning=MODULE_TYPELESS_PACKAGE_JSON', MAIN], { env, stdio: ['ignore', 'pipe', 'pipe'] });
  let out = '';
  const port = await new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`máy chủ không lên:\n${out}`)), 20_000);
    const on = (b) => { out += b; const m = /localhost:(\d+)/.exec(out); if (m && /Xếp hạng:/.test(out)) { clearTimeout(t); resolve(Number(m[1])); } };
    child.stdout.on('data', on); child.stderr.on('data', on);
    child.on('exit', (c) => { clearTimeout(t); reject(new Error(`máy chủ thoát (${c}):\n${out}`)); });
  });
  return {
    url: `http://127.0.0.1:${port}`,
    log: () => out,
    stop: () => new Promise((r) => { child.removeAllListeners('exit'); child.on('exit', r); child.kill('SIGTERM'); }),
  };
}

for (const [label, env, open] of [
  ['không đặt biến nào', {}, false],
  ['PIK_RANKED=1, PIK_ENV=production', { PIK_RANKED: '1', PIK_ENV: 'production', PIK_TICKET_SECRET: SECRET }, false],
  ['PIK_RANKED=1 nhưng thiếu khóa vé', { PIK_RANKED: '1' }, false],
  ['PIK_RANKED=1 và có khóa vé (môi trường thử)', { PIK_RANKED: '1', PIK_TICKET_SECRET: SECRET }, true],
]) {
  test(`máy chủ chạy thật, ${label}: hàng chờ xếp hạng ${open ? 'mở' : 'đóng'}; phòng 1v1 qua link vẫn mở`, { timeout: 40_000 }, async () => {
    const s = await server(env);
    try {
      assert.match(s.log(), open ? /Xếp hạng: BẬT/ : /Xếp hạng: tắt/);
      const join = new Client(s.url).joinOrCreate('pik_xep_hang', { ticket: signTicket({ sub: 'thu_bat_tat' }, SECRET), name: 'Thử' });
      if (open) {
        const q = await join; await q.leave(true);
        // không có vé hay vé ký bằng khóa khác: bị từ chối
        await assert.rejects(new Client(s.url).joinOrCreate('pik_xep_hang', { uid: 'thu_bat_tat' }));
        await assert.rejects(new Client(s.url).joinOrCreate('pik_xep_hang', { ticket: signTicket({ sub: 'thu_bat_tat' }, 'k'.repeat(40)) }));
      } else await assert.rejects(join);
      await assert.rejects(new Client(s.url).create('pik_hang_1v1', { matchId: 'gia' }));
      const r = await new Client(s.url).joinOrCreate('pik_1v1', { name: 'Thử' });
      await r.leave(true);
    } finally { await s.stop(); }
  });
}

test('máy chủ chạy thật, PIK_RANKED_VERIFIED=1: chỉ nhận vé của tài khoản đã xác nhận email; mặc định nhận mọi tài khoản', { timeout: 40_000 }, async () => {
  const base = { PIK_RANKED: '1', PIK_TICKET_SECRET: SECRET };
  const s = await server({ ...base, PIK_RANKED_VERIFIED: '1' });
  try {
    assert.match(s.log(), /Xếp hạng: BẬT.*chỉ tài khoản đã xác nhận email/);
    await assert.rejects(new Client(s.url).joinOrCreate('pik_xep_hang', { ticket: signTicket({ sub: 'thu_chua', verified: false }, SECRET) }), /cần xác nhận email/);
    const q = await new Client(s.url).joinOrCreate('pik_xep_hang', { ticket: signTicket({ sub: 'thu_roi', verified: true }, SECRET) });
    await q.leave(true);
  } finally { await s.stop(); }
  const d = await server(base);
  try {
    assert.match(d.log(), /Xếp hạng: BẬT.*mọi tài khoản đã đăng nhập/);
    const q = await new Client(d.url).joinOrCreate('pik_xep_hang', { ticket: signTicket({ sub: 'thu_chua', verified: false }, SECRET) });
    await q.leave(true);
  } finally { await d.stop(); }
});
