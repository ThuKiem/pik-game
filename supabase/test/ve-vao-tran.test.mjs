// Kiểm hàm cấp vé vào trận (pik_match_ticket) trên Postgres thật, rồi kiểm vé bằng đúng mã của máy chủ trận
// (packages/server/src/ticket.ts): chữ ký SQL và chữ ký Node phải khớp nhau.
// Cần psql và một Postgres trống; đặt biến như psql (PGHOST, PGPORT, PGUSER, PGPASSWORD). Thiếu PGHOST thì bỏ qua.
// Chạy: PGHOST=localhost PGUSER=postgres PGPASSWORD=postgres node --test supabase/test/ve-vao-tran.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { verifyTicket, TicketLedger, TICKET_TTL } from '../../packages/server/src/ticket.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const MIG = 'supabase/migrations/20261215140000_ve_vao_tran.sql';
const DB = 'pik_ve_test_' + process.pid;
const skip = !process.env.PGHOST && 'đặt PGHOST để chạy kiểm thử cơ sở dữ liệu';
const KEY = 'khoa-ve-vao-tran-chi-de-kiem-thu-0123456789';

function psql(args, input) {
  return new Promise(res => {
    const p = spawn('psql', ['-X', '-q', '-At', '-v', 'ON_ERROR_STOP=1', ...args], { cwd: ROOT });
    let out = '', err = '';
    p.stdout.on('data', d => out += d); p.stderr.on('data', d => err += d);
    p.on('close', code => res({ code, out: out.trim(), err: err.trim() }));
    if (input !== undefined) p.stdin.end(input); else p.stdin.end();
  });
}
function as(role, uid, sql) {
  const pre = role === 'owner' ? '' :
    `set local role ${role};\n` + (uid ? `set local request.jwt.claims = '{"sub":"${uid}","role":"${role}"}';\n` : '');
  return psql(['-d', DB, '-f', '-'], `begin;\n${pre}${sql.trim().replace(/;?$/, ';')}\ncommit;\n`);
}
async function ok(role, uid, sql) { const r = await as(role, uid, sql); assert.equal(r.code, 0, r.err); return r.out; }
async function bad(role, uid, sql, re) {
  const r = await as(role, uid, sql);
  assert.notEqual(r.code, 0, 'phải bị từ chối: ' + sql);
  if (re) assert.match(r.err, re);
}
const lit = v => `'${String(v).replace(/'/g, "''")}'`;
const user = async (cols = '') => {
  const id = randomUUID();
  await ok('owner', null, `insert into auth.users(id${cols ? ', ' + cols.split('=')[0] : ''}) values ('${id}'${cols ? ', ' + cols.split('=')[1] : ''});`);
  return id;
};
const getTicket = async (uid, mode) => JSON.parse(await ok('authenticated', uid, `select public.pik_match_ticket(${mode ? lit(mode) : ''})::text;`));

test('vé vào trận ký trên cơ sở dữ liệu', { skip }, async t => {
  await psql(['-d', 'postgres', '-c', `drop database if exists ${DB}`]);
  const c = await psql(['-d', 'postgres', '-c', `create database ${DB}`]);
  assert.equal(c.code, 0, c.err);
  t.after(() => psql(['-d', 'postgres', '-c', `drop database if exists ${DB} with (force)`]));
  for (const f of ['supabase/test/gia-supabase.sql', MIG, MIG]) {
    const r = await psql(['-d', DB, '-f', f]);
    assert.equal(r.code, 0, f + ': ' + r.err);
  }

  await t.test('chưa đặt khóa: không cấp vé; khóa ngắn bị từ chối; chỉ service_role đặt được khóa', async () => {
    const u = await user();
    await bad('authenticated', u, `select public.pik_match_ticket();`, /chưa có khóa/);
    await bad('service_role', null, `select public.pik_ticket_set_key('ngan');`, /32 ký tự/);
    await bad('authenticated', u, `select public.pik_ticket_set_key(${lit(KEY)});`, /permission denied/);
    await bad('anon', null, `select public.pik_ticket_set_key(${lit(KEY)});`, /permission denied/);
    await ok('service_role', null, `select public.pik_ticket_set_key(${lit(KEY)});`);
  });

  await t.test('vé do SQL ký được máy chủ trận chấp nhận; mã người chơi là của người đang đăng nhập', async () => {
    const u = await user('email_confirmed_at=now()');
    const r = await getTicket(u);
    const c = verifyTicket(r.ticket, KEY, 'ranked');
    assert.equal(c.sub, u);
    assert.equal(c.mode, 'ranked');
    assert.equal(c.verified, true);
    assert.equal(c.exp - c.iat, TICKET_TTL);
    assert.equal(r.exp, c.exp);
    assert.ok(Math.abs(c.iat - Date.now() / 1000) < 30);
    // khóa khác hoặc chế độ khác: máy chủ từ chối
    assert.throws(() => verifyTicket(r.ticket, 'k'.repeat(40), 'ranked'), /chữ ký/);
    assert.throws(() => verifyTicket(r.ticket, KEY, 'casual'), /chế độ/);
    // mỗi lần gọi là một vé mới, mỗi vé dùng một lần
    const L = new TicketLedger();
    const c2 = verifyTicket((await getTicket(u)).ticket, KEY, 'ranked');
    assert.notEqual(c2.jti, c.jti);
    assert.equal(L.use(c), true);
    assert.equal(L.use(c), false);
    assert.equal(L.use(c2), true);
  });

  await t.test('cờ verified: chưa xác nhận email hoặc tài khoản khách thì false', async () => {
    const a = await user();
    const g = await user('email_confirmed_at, is_anonymous=now(), true');
    assert.equal(verifyTicket((await getTicket(a)).ticket, KEY, 'ranked').verified, false);
    assert.equal(verifyTicket((await getTicket(g)).ticket, KEY, 'ranked').verified, false);
  });

  await t.test('không đăng nhập, tài khoản đã xóa hay chế độ lạ: không cấp vé', async () => {
    await bad('anon', null, `select public.pik_match_ticket();`, /permission denied/);
    await bad('authenticated', null, `select public.pik_match_ticket();`, /cần đăng nhập/);
    await bad('authenticated', randomUUID(), `select public.pik_match_ticket();`, /không tìm thấy tài khoản/);
    const u = await user();
    await bad('authenticated', u, `select public.pik_match_ticket('casual');`, /chế độ không hợp lệ/);
  });

  await t.test('máy khách không đọc hay sửa được khóa', async () => {
    const u = await user();
    for (const role of ['authenticated', 'anon', 'service_role']) {
      await bad(role, role === 'authenticated' ? u : null, `select secret from public.pik_ticket_key;`, /permission denied/);
      await bad(role, role === 'authenticated' ? u : null, `update public.pik_ticket_key set secret = 'x';`, /permission denied/);
    }
    await bad('authenticated', u, `select public.pik_b64url('x'::bytea);`, /permission denied/);
  });

  await t.test('đổi khóa: vé ký bằng khóa cũ không còn qua được', async () => {
    const u = await user();
    const old = (await getTicket(u)).ticket;
    const KEY2 = KEY + '-moi';
    await ok('service_role', null, `select public.pik_ticket_set_key(${lit(KEY2)});`);
    assert.throws(() => verifyTicket(old, KEY2, 'ranked'), /chữ ký/);
    assert.equal(verifyTicket((await getTicket(u)).ticket, KEY2, 'ranked').sub, u);
  });

  await t.test('tắt khẩn cấp rồi mở lại: tắt thì không cấp vé, chạy lại hai lần vẫn vậy; mở lại thì cấp vé, khóa giữ nguyên', async () => {
    const u = await user();
    for (let i = 0; i < 2; i++) { const r = await psql(['-d', DB, '-f', 'supabase/tat-online.sql']); assert.equal(r.code, 0, r.err); assert.match(r.out, /đã tắt/); }
    await bad('authenticated', u, `select public.pik_match_ticket();`, /permission denied/);
    await bad('authenticated', u, `select public.pik_match_ticket('doi_ban');`, /permission denied/);
    const r = await psql(['-d', DB, '-f', 'supabase/mo-online.sql']); assert.equal(r.code, 0, r.err); assert.match(r.out, /đã mở/);
    assert.equal(verifyTicket((await getTicket(u)).ticket, KEY + '-moi', 'ranked').sub, u);
    await bad('anon', null, `select public.pik_match_ticket();`, /permission denied/);
  });
});
