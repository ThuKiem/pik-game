// T2 (FIX-197): xóa tài khoản trên Postgres thật, đủ mọi migration. Cần PGHOST như cua-hang.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const FILES = ['supabase/test/gia-supabase.sql', 'supabase/tai-khoan.sql',
  ...fs.readdirSync(path.join(ROOT, 'supabase/migrations')).filter(f => f.endsWith('.sql')).sort().map(f => 'supabase/migrations/' + f)];
const DB = 'pik_xoa_test_' + process.pid;
const skip = !process.env.PGHOST && 'đặt PGHOST để chạy kiểm thử cơ sở dữ liệu';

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
const J = s => JSON.parse(s.split('\n').pop());
const lit = v => v === null || v === undefined ? 'null' : `'${String(v).replace(/'/g, "''")}'`;
const owner = sql => ok('owner', null, sql);
const key = () => randomUUID().replaceAll('-', '');

async function user() {
  const id = randomUUID();
  await owner(`insert into auth.users(id, email, email_confirmed_at) values ('${id}', '${id}@pik.test', now());`);
  return id;
}

test('xóa tài khoản', { skip }, async t => {
  await psql(['-d', 'postgres', '-c', `drop database if exists ${DB}`]);
  assert.equal((await psql(['-d', 'postgres', '-c', `create database ${DB}`])).code, 0);
  t.after(() => psql(['-d', 'postgres', '-c', `drop database if exists ${DB} with (force)`]));
  for (const f of FILES) { const r = await psql(['-d', DB, '-f', f]); assert.equal(r.code, 0, f + ': ' + r.err); }
  const dem = async uid => J(await owner(`create temp table x(b text, n int) on commit drop;
    do $$ declare r record; c int; begin
      for r in select c.table_name t, c.column_name k from information_schema.columns c join information_schema.tables b using (table_schema, table_name)
        where table_schema='public' and b.table_type='BASE TABLE' and c.data_type='uuid' loop
        execute format('select count(*) from public.%I where %I = $1', r.t, r.k) into c using '${uid}'::uuid;
        if c > 0 then insert into x values (r.t || '.' || r.k, c); end if;
      end loop; end $$;
    select coalesce(json_object_agg(b, n), '{}')::text from x;`));
  const A = await user(), B = await user();
  for (const u of [A, B]) {
    await ok('authenticated', u, `insert into pik_profile(user_id, name, data) values ('${u}', 'T', '{"pik_wins":3}');`);
    await owner(`select public.pik_wallet_ensure('${u}'); select public.pik_star_apply('${u}', 5000, 'admin', 'thu', '${key()}');`);
    assert.equal(J(await ok('authenticated', u, `select public.pik_shop_buy('bo-neon-dem', 'week', '${key()}', null)::text;`)).ok, true);
  }
  const truocB = await dem(B);
  await t.test('khách không gọi được; A xóa thì hết sạch dữ liệu gắn mã của A, B còn nguyên', async () => {
    await bad('anon', null, 'select public.pik_delete_me();', /permission denied/);
    assert.ok(Object.keys(await dem(A)).length >= 3);
    await ok('authenticated', A, 'select public.pik_delete_me();');
    assert.deepEqual(await dem(A), {}); assert.deepEqual(await dem(B), truocB);
  });
  await t.test('phiên cũ của tài khoản đã xóa: không mở lại ví, không mua, không ghi tiến độ', async () => {
    await bad('authenticated', A, 'select public.pik_wallet_open();');
    await bad('authenticated', A, `select public.pik_shop_buy('bo-neon-dem', 'week', '${key()}', null);`);
    await bad('authenticated', A, `insert into pik_profile(user_id, name, data) values ('${A}', 'T', '{}');`);
    assert.deepEqual(await dem(A), {});
  });
});
