// Kiểm thử ví Sao trên máy chủ (v.83) với Postgres thật.
// Cần psql và một Postgres trống; đặt biến môi trường như psql (PGHOST, PGPORT, PGUSER, PGPASSWORD).
// Thiếu PGHOST thì bỏ qua cả tệp (npm test trên máy không có Postgres vẫn chạy được).
// Chạy: PGHOST=localhost PGUSER=postgres PGPASSWORD=postgres node --test supabase/test/vi-sao.test.mjs
// Mỗi lần chạy tạo một cơ sở dữ liệu riêng, dựng phần Supabase tối thiểu (gia-supabase.sql),
// chạy supabase/tai-khoan.sql rồi migration ví hai lần (kiểm chạy lại được).
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const MIG = 'supabase/migrations/20261215100000_vi_sao_may_chu.sql';
const DB = 'pik_vi_test_' + process.pid;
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
// chạy SQL trong một giao dịch, đóng vai: 'authenticated' (kèm uid), 'anon', 'service_role' hoặc chủ cơ sở dữ liệu
function as(role, uid, sql) {
  const pre = role === 'owner' ? '' :
    `set local role ${role};\n` + (uid ? `set local request.jwt.claims = '{"sub":"${uid}","role":"${role}"}';\n` : '');
  return psql(['-d', DB, '-f', '-'], `begin;\n${pre}${sql.trim().replace(/;?$/, ';')}\ncommit;\n`);
}
async function ok(role, uid, sql) {
  const r = await as(role, uid, sql);
  assert.equal(r.code, 0, r.err);
  return r.out;
}
async function bad(role, uid, sql, re) {
  const r = await as(role, uid, sql);
  assert.notEqual(r.code, 0, 'phải bị từ chối: ' + sql);
  if (re) assert.match(r.err, re);
  return r.err;
}
const J = s => JSON.parse(s.split('\n').pop());
const user = async () => { const id = randomUUID(); await ok('owner', null, `insert into auth.users(id) values ('${id}');`); return id; };
const open = uid => ok('authenticated', uid, 'select public.pik_wallet_open()::text;').then(J);
const earn = (uid, reason, ref, key) => ok('authenticated', uid,
  `select public.pik_star_earn(${lit(reason)}, ${lit(ref)}, ${lit(key)})::text;`).then(J);
const spend = (uid, kind, id) => ok('authenticated', uid, `select public.pik_star_spend(${lit(kind)}, ${lit(id)})::text;`).then(J);
const stars = uid => ok('owner', null, `select stars from pik_wallet where user_id='${uid}';`).then(Number);
const lit = v => v == null ? 'null' : `'${String(v).replace(/'/g, "''")}'`;
// hồ sơ do máy khách ghi (như accPush: upsert pik_profile qua PostgREST)
const pushProfile = (uid, data) => ok('authenticated', uid,
  `insert into pik_profile(user_id,name,data) values ('${uid}','Test',${lit(JSON.stringify(data))}::jsonb)
   on conflict (user_id) do update set name=excluded.name, data=excluded.data;`);
const profile = uid => ok('owner', null, `select data::text from pik_profile where user_id='${uid}';`).then(s => JSON.parse(s));

// tiến độ mẫu của một người chơi v.82
const V82 = {
  pik_wallet: 57,
  pik_items: ['vot-carbon', 'giay-bam', 'vot-vang'],
  pik_equip: { vot: 'vot-carbon', bong: null, giay: 'giay-bam', ao: null, pk: [] },
  pik_colors: ['xla'], pik_looks: { moon: { shirt: '#2f9e55' } },
  pik_cups: { easy: 1, mid: 1, hard: 0 }, pik_wins: 12,
  pik3d: { drills: { dink: 3, serve: 2 }, learned: true },
  pik_drill_paid: { dink: 3, serve: 2 },
  pik_tour: { mid: { round: 2, state: 'play' } },
  pik_daily: { day: '2026-12-15', prog: 1, done: true, streak: 3, last: '2026-12-15' },
};

test('ví Sao trên máy chủ', { skip }, async t => {
  await psql(['-d', 'postgres', '-c', `drop database if exists ${DB}`]);
  const c = await psql(['-d', 'postgres', '-c', `create database ${DB}`]);
  assert.equal(c.code, 0, c.err);
  t.after(() => psql(['-d', 'postgres', '-c', `drop database if exists ${DB} with (force)`]));
  for (const f of ['supabase/test/gia-supabase.sql', 'supabase/tai-khoan.sql', MIG, MIG]) {
    const r = await psql(['-d', DB, '-f', f]);
    assert.equal(r.code, 0, f + ': ' + r.err);
  }

  await t.test('1. ví tạo một lần cho mỗi tài khoản, từ 0 Sao', async () => {
    const u = await user();
    await pushProfile(u, V82);
    const a = await open(u);
    assert.equal(a.stars, 0); assert.equal(a.new, true);
    const b = await open(u);
    assert.equal(b.stars, 0); assert.equal(b.new, false);
    assert.equal(await ok('owner', null, `select count(*) from pik_wallet where user_id='${u}'`), '1');
    assert.equal(await ok('owner', null, `select count(*) from pik_star_ledger where user_id='${u}' and reason='open'`), '1');
    // số Sao v.82 ghi lại để tra, không cộng vào ví
    assert.equal(await ok('owner', null, `select v82_stars from pik_wallet where user_id='${u}'`), '57');

    // 12 máy mở ví cùng lúc: vẫn một ví, đúng một lần "mới"
    const u2 = await user();
    const rs = await Promise.all(Array.from({ length: 12 }, () => open(u2)));
    assert.equal(rs.filter(r => r.new).length, 1);
    assert.ok(rs.every(r => r.stars === 0));
    assert.equal(await ok('owner', null, `select count(*) from pik_wallet where user_id='${u2}'`), '1');
    assert.equal(await ok('owner', null, `select count(*) from pik_star_ledger where user_id='${u2}'`), '1');

    // nhận Sao trước khi mở ví (máy gửi hàng chờ trước): ví tự tạo từ 0, mở sau không tạo lại
    const u3 = await user();
    const e = await earn(u3, 'daily', null, null);
    assert.equal(e.stars, 3);
    const o = await open(u3);
    assert.equal(o.new, false); assert.equal(o.stars, 3);
  });

  await t.test('2. đăng nhập lại giữ đúng số dư', async () => {
    const u = await user();
    await pushProfile(u, V82);
    await open(u);
    await earn(u, 'drill', 'dink:1', null);          // 1
    await earn(u, 'daily', null, null);              // 3
    await earn(u, 'ai_win', 'mid', randomUUID());    // 2
    assert.equal(await stars(u), 6);
    for (let i = 0; i < 3; i++) {                    // đăng nhập lại 3 lần, mỗi lần mở ví và ghi hồ sơ
      const o = await open(u);
      assert.equal(o.stars, 6); assert.equal(o.new, false);
      await pushProfile(u, { ...V82, pik_wallet: 0 });
    }
    // máy khách đọc ví của mình như PostgREST select=stars
    assert.equal(await ok('authenticated', u, `select stars from pik_wallet;`), '6');
    assert.equal(await stars(u), 6);
  });

  await t.test('3. đồng bộ từ máy cũ không ghi đè hay thổi phồng số dư', async () => {
    const u = await user();
    await open(u);
    const k = randomUUID();
    await earn(u, 'ai_win', 'hard', k);              // 3
    await earn(u, 'drill', 'serve:1', null);         // 1
    assert.equal(await stars(u), 4);
    // máy v.82 cũ đẩy hồ sơ có pik_wallet lớn, rồi đẩy pik_wallet 0
    await pushProfile(u, { ...V82, pik_wallet: 99999 });
    assert.equal(await stars(u), 4);
    await pushProfile(u, { ...V82, pik_wallet: 0 });
    assert.equal(await stars(u), 4);
    // máy cũ gửi lại hàng chờ đã gửi: không cộng lần hai
    const d1 = await earn(u, 'ai_win', 'hard', k);
    assert.equal(d1.dup, true); assert.equal(d1.stars, 4);
    const d2 = await earn(u, 'drill', 'serve:1', 'khac-khoa-123');
    assert.equal(d2.dup, true);
    // 20 máy gửi cùng một trận thắng một lúc: cộng đúng một lần
    const k2 = randomUUID();
    await Promise.all(Array.from({ length: 20 }, () => earn(u, 'ai_win', 'pro', k2)));
    assert.equal(await stars(u), 8);
    // thử thách ngày: hai máy cùng báo xong trong ngày, chỉ một lần
    await Promise.all([earn(u, 'daily', null, null), earn(u, 'daily', null, null)]);
    assert.equal(await stars(u), 11);
    // hai máy cùng đổi một món: trừ một lần
    const rs = await Promise.all([spend(u, 'item', 'bong-sang'), spend(u, 'item', 'bong-sang')]);
    assert.ok(rs.every(r => r.ok));
    assert.equal(rs.filter(r => r.owned).length, 1);
    assert.equal(await stars(u), 1);
    // sổ cái khớp số dư
    assert.equal(await ok('owner', null, `select sum(delta) from pik_star_ledger where user_id='${u}'`), '1');
    assert.equal(await ok('owner', null,
      `select balance_after from pik_star_ledger where user_id='${u}' order by id desc limit 1`), '1');
  });

  await t.test('4. đồ, trang bị và tiến độ v.82 được giữ', async () => {
    const u = await user();
    await pushProfile(u, V82);
    const before = await profile(u);
    await open(u);
    await earn(u, 'drill', 'dink:1', null); await earn(u, 'drill', 'dink:2', null); await earn(u, 'drill', 'dink:3', null);
    await earn(u, 'ai_win', 'pro', randomUUID()); await earn(u, 'tour_champ', 'easy', randomUUID());
    assert.equal(await stars(u), 12);
    await spend(u, 'color', 'ngoc');
    assert.equal(await stars(u), 4);
    assert.deepEqual(await profile(u), before);       // ví không đụng tới hồ sơ
    assert.deepEqual((await profile(u)).pik_items, V82.pik_items);
    // máy khách vẫn ghi hồ sơ như cũ (đồ mới, trang bị mới)
    await pushProfile(u, { ...V82, pik_items: [...V82.pik_items, 'bong-sang'], pik_equip: { ...V82.pik_equip, bong: 'bong-sang' } });
    const after = await profile(u);
    assert.deepEqual(after.pik_items, [...V82.pik_items, 'bong-sang']);
    assert.equal(after.pik_equip.bong, 'bong-sang');
    assert.deepEqual(after.pik_tour, V82.pik_tour);
    assert.equal(await stars(u), 4);
  });

  await t.test('5. máy khách không ghi Sao trực tiếp được', async () => {
    const u = await user(), v = await user();
    await open(u); await open(v);
    await earn(v, 'daily', null, null);
    // bảng ví, sổ cái, bảng giá: không ghi được
    await bad('authenticated', u, `update pik_wallet set stars=1000 where user_id='${u}';`, /permission denied/);
    await bad('authenticated', u, `insert into pik_wallet(user_id,stars) values ('${u}',1000);`, /permission denied/);
    await bad('authenticated', u, `delete from pik_wallet where user_id='${u}';`, /permission denied/);
    await bad('authenticated', u,
      `insert into pik_star_ledger(user_id,delta,reason,balance_after,idem_key) values ('${u}',1000,'admin',1000,'x');`, /permission denied/);
    await bad('authenticated', u, `select * from pik_star_ledger;`, /permission denied/);
    await bad('authenticated', u, `update pik_star_shop set price=1;`, /permission denied/);
    await bad('anon', null, `select * from pik_wallet;`, /permission denied/);
    // hàm đổi số dư chỉ máy chủ gọi được
    await bad('authenticated', u, `select pik_star_apply('${u}', 1000, 'admin', null, 'hack');`, /permission denied/);
    await bad('anon', null, `select pik_star_apply('${u}', 1000, 'admin', null, 'hack');`, /permission denied/);
    await bad('anon', null, `select pik_wallet_open();`, /permission denied/);
    await bad('anon', null, `select pik_star_earn('daily', null, null);`, /permission denied/);
    // không có tham số số Sao, nguồn và mức lạ bị từ chối
    await bad('authenticated', u, `select pik_star_earn('ai_win','mid','abcdefgh123',1000);`, /does not exist/);
    await bad('authenticated', u, `select pik_star_earn('admin',null,null);`, /không có nguồn Sao/);
    await bad('authenticated', u, `select pik_star_earn('ai_win','god','${randomUUID()}');`, /mức không hợp lệ/);
    await bad('authenticated', u, `select pik_star_earn('ai_win','mid','x');`, /thiếu khóa trận/);
    await bad('authenticated', u, `select pik_star_earn('drill','dink:4',null);`, /bài tập không hợp lệ/);
    await bad('authenticated', u, `select pik_star_earn('drill','hack:1',null);`, /bài tập không hợp lệ/);
    await bad('authenticated', u, `select pik_star_earn('daily_streak',null,null);`, /chưa xong thử thách/);
    await bad('authenticated', u, `select pik_star_spend('item','vot-vang');`, /không có món này/);
    await bad('authenticated', u, `select pik_star_spend('item','vot-sam', 1);`, /does not exist/);
    // không đủ Sao thì không trừ, không cho món
    const s = await spend(u, 'item', 'vot-sam');
    assert.equal(s.ok, false); assert.equal(s.short, true); assert.equal(s.stars, 0);
    assert.equal(await ok('owner', null, `select count(*) from pik_star_ledger where user_id='${u}' and reason like 'buy%'`), '0');
    // không thấy ví người khác
    assert.equal(await ok('authenticated', u, `select count(*) from pik_wallet where user_id='${v}';`), '0');
    assert.equal(await ok('authenticated', u, `select count(*) from pik_wallet;`), '1');
    // trần Sao từ trận: 200 mỗi ngày
    let last;
    for (let i = 0; i < 52; i++) last = await earn(u, 'ai_win', 'pro', randomUUID());
    assert.equal(await stars(u), 200);
    assert.equal(last.capped, true); assert.equal(last.delta, 0);
    // thử thách ngày nằm ngoài trần trận
    await earn(u, 'daily', null, null);
    assert.equal(await stars(u), 203);
    // máy chủ (service_role) vẫn chỉnh được qua đúng một hàm, có sổ cái
    const a = JSON.parse(await ok('service_role', null, `select pik_star_apply('${u}', -3, 'admin', 'thu', 'admin-1')::text;`));
    assert.equal(a.stars, 200);
    assert.equal(await ok('owner', null, `select count(*) from pik_star_ledger where user_id='${u}' and reason='admin'`), '1');
    // không thể âm
    const n = JSON.parse(await ok('service_role', null, `select pik_star_apply('${u}', -100000, 'admin', null, 'admin-2')::text;`));
    assert.equal(n.short, true); assert.equal(await stars(u), 200);
  });

  await t.test('6. mua món rồi mất phản hồi: máy khác vẫn có món, chỉ trừ một lần', async () => {
    const u = await user();
    const o = await open(u);
    assert.equal(JSON.stringify(o.owned), '{"item":[],"color":[]}');
    // số dư đúng bằng giá vợt sâm (30) và màu xanh lá (8)
    await ok('service_role', null, `select pik_star_apply('${u}', 38, 'admin', 'thu', 'nap-38');`);
    // máy 1 mua; coi như phản hồi không về tới máy (máy không thêm món vào tủ)
    const b1 = await spend(u, 'item', 'vot-sam'), c1 = await spend(u, 'color', 'xla');
    assert.equal(b1.ok, true); assert.equal(c1.ok, true); assert.equal(await stars(u), 0);
    // máy cũ đẩy hồ sơ không có món mới
    await pushProfile(u, { pik_items: ['vot-carbon'], pik_colors: [] });
    // máy 2 đăng nhập: mở ví thấy hai món đã trả, số dư vẫn 0
    const o2 = await open(u);
    assert.equal(o2.stars, 0); assert.equal(o2.new, false);
    assert.equal(JSON.stringify(o2.owned), '{"item":["vot-sam"],"color":["xla"]}');
    // máy 1 thử mua lại (số dư 0, thấp hơn giá): máy chủ báo đã có, không trừ lần nữa
    const b2 = await spend(u, 'item', 'vot-sam');
    assert.equal(b2.ok, true); assert.equal(b2.owned, true); assert.equal(b2.short, false); assert.equal(await stars(u), 0);
    // gửi song song cùng món: vẫn chỉ trừ một lần
    await ok('service_role', null, `select pik_star_apply('${u}', 20, 'admin', 'thu', 'nap-20');`);
    const rs = await Promise.all(Array.from({ length: 8 }, () => spend(u, 'item', 'ao-doi')));
    assert.equal(rs.filter(r => !r.owned).length, 1); assert.equal(await stars(u), 0);
    assert.equal(await ok('owner', null, `select count(*) from pik_star_ledger where user_id='${u}' and reason like 'buy%'`), '3');
    // thắng trận, phản hồi mất, gửi lại cùng khóa: cộng một lần
    const key = randomUUID();
    await earn(u, 'ai_win', 'mid', key);
    const again = await earn(u, 'ai_win', 'mid', key);
    assert.equal(again.dup, true); assert.equal(await stars(u), 2);
    // người khác không thấy món của u
    const v = await user();
    assert.equal(JSON.stringify((await open(v)).owned), '{"item":[],"color":[]}');
    assert.equal((await open(u)).owned.item.length, 2);
  });

  await t.test('7. số thứ tự số dư (rev): phản hồi nào mới hơn thì rev lớn hơn', async () => {
    const u = await user();
    const o = await open(u);
    assert.equal(o.rev, 0); assert.equal(o.stars, 0);
    const e1 = await earn(u, 'ai_win', 'mid', randomUUID());
    assert.equal(e1.rev, 1); assert.equal(e1.stars, 2);
    // mở ví sau khi nhận: rev và số dư khớp nhau
    const o2 = await open(u);
    assert.equal(o2.rev, 1); assert.equal(o2.stars, 2);
    // nhận trùng, thiếu Sao: không đổi số dư, trả rev hiện tại
    const k = randomUUID();
    await earn(u, 'ai_win', 'easy', k);
    const d = await earn(u, 'ai_win', 'easy', k);
    assert.equal(d.dup, true); assert.equal(d.rev, 2); assert.equal(d.stars, 3);
    const sh = await spend(u, 'item', 'vot-sam');
    assert.equal(sh.short, true); assert.equal(sh.rev, 2);
    const n = JSON.parse(await ok('service_role', null, `select pik_star_apply('${u}', 10, 'admin', 'thu', 'nap-rev')::text;`));
    assert.equal(n.rev, 3); assert.equal(n.stars, 13);
    const sp = await spend(u, 'color', 'xla');
    assert.equal(sp.ok, true); assert.equal(sp.rev, 4); assert.equal(sp.stars, 5);
    // 15 lần nhận cùng lúc: mỗi lần một rev khác nhau, rev lớn nhất ứng với số dư cuối
    const rs = await Promise.all(Array.from({ length: 15 }, () => earn(u, 'ai_win', 'easy', randomUUID())));
    const revs = rs.map(r => r.rev).sort((a, b) => a - b);
    assert.equal(JSON.stringify(revs), JSON.stringify(Array.from({ length: 15 }, (_, i) => 5 + i)));
    const last = rs.find(r => r.rev === 19);
    assert.equal(last.stars, await stars(u));
    for (const r of rs) assert.equal(r.stars, (await stars(u)) - (19 - r.rev));
    // rev bằng số lần số dư đổi trong sổ cái
    assert.equal(await ok('owner', null, `select rev from pik_wallet where user_id='${u}'`), '19');
    assert.equal(await ok('owner', null, `select count(*) from pik_star_ledger where user_id='${u}' and reason<>'open'`), '19');
    // máy khách không đọc hay ghi rev được
    await bad('authenticated', u, `update pik_wallet set rev=999 where user_id='${u}';`, /permission denied/);
  });
});
