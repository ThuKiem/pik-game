// Kiểm hàm ghi kết quả trận xếp hạng và MMR (pik_record_match) trên Postgres thật.
// Cần psql và một Postgres trống; đặt biến như psql (PGHOST, PGPORT, PGUSER, PGPASSWORD). Thiếu PGHOST thì bỏ qua.
// Chạy: PGHOST=localhost PGUSER=postgres PGPASSWORD=postgres node --test supabase/test/xep-hang.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const MIG = 'supabase/migrations/20261215120000_xep_hang_mmr.sql';
const DB = 'pik_xh_test_' + process.pid;
const skip = !process.env.PGHOST && 'đặt PGHOST để chạy kiểm thử cơ sở dữ liệu';

// Cùng bảng số với packages/server/test/xep-hang-don-vi.test.mjs (rating.ts phải ra đúng các số này).
const ELO_CASES = [
  [1000, 1000, 1016, 984],
  [1200, 1000, 1208, 992],
  [1000, 1200, 1024, 1176],
  [1500, 900, 1501, 899],
  [900, 1500, 931, 1469],
  [1000, 10, 1001, 9],
  [1000, 0, 1001, 0],
];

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
const lit = v => `'${String(v).replace(/'/g, "''")}'`;
const user = async () => { const id = randomUUID(); await ok('owner', null, `insert into auth.users(id) values ('${id}');`); return id; };
const setMmr = (uid, mmr) => ok('owner', null, `insert into pik_rating(user_id, mmr) values ('${uid}', ${mmr}) on conflict (user_id) do update set mmr = excluded.mmr;`);
const rating = uid => ok('owner', null, `select coalesce((select row_to_json(r)::text from pik_rating r where user_id='${uid}'), 'null');`).then(J);
const match = (players, over = {}) => ({
  id: randomUUID(), mode: 'ranked', room_id: 'phong', winner: 0, score: [11, 6], forfeit: false, reason: '',
  duration: 140.5, rallies: 17, players: players.map((p, side) => (typeof p === 'string' ? { side, user_id: p } : { side, ...p })), ...over,
});
const record = (m, role = 'service_role') => ok(role, null, `select public.pik_record_match(${lit(JSON.stringify(m))}::jsonb)::text;`).then(J);

test('kết quả trận xếp hạng và MMR trên máy chủ', { skip }, async t => {
  await psql(['-d', 'postgres', '-c', `drop database if exists ${DB}`]);
  const c = await psql(['-d', 'postgres', '-c', `create database ${DB}`]);
  assert.equal(c.code, 0, c.err);
  t.after(() => psql(['-d', 'postgres', '-c', `drop database if exists ${DB} with (force)`]));
  for (const f of ['supabase/test/gia-supabase.sql', MIG, MIG]) {
    const r = await psql(['-d', DB, '-f', f]);
    assert.equal(r.code, 0, f + ': ' + r.err);
  }

  await t.test('MMR theo Elo, K = 32, khớp rating.ts của máy chủ trận', async () => {
    for (const [wm, lm, wa, la] of ELO_CASES) {
      const w = await user(), l = await user();
      await setMmr(w, wm); await setMmr(l, lm);
      const o = await record(match([l, w], { winner: 1 }));
      assert.equal(o.dup, false);
      assert.deepEqual(o.players.map(p => [p.mmr_before, p.mmr_after]), [[lm, la], [wm, wa]], `${wm} thắng ${lm}`);
      assert.equal((await rating(w)).mmr, wa);
      assert.equal((await rating(l)).mmr, la);
    }
  });

  await t.test('một mã trận chỉ ghi một lần: gọi lại, đổi bên thắng hay đổi tỷ số đều trả kết quả cũ', async () => {
    const a = await user(), b = await user();
    const m = match([a, b]);
    const o1 = await record(m);
    assert.equal(o1.dup, false);
    assert.deepEqual(o1.players.map(p => p.mmr_delta), [16, -16]);
    for (const over of [{}, { winner: 1 }, { score: [0, 11] }, { players: [{ side: 0, user_id: a }, { side: 1, bot: 'easy' }] }]) {
      const o = await record({ ...m, ...over });
      assert.equal(o.dup, true);
      assert.deepEqual(o.players.map(p => p.mmr_delta), [16, -16]);
    }
    const ra = await rating(a), rb = await rating(b);
    assert.deepEqual([ra.mmr, ra.ranked_played, ra.ranked_won], [1016, 1, 1]);
    assert.deepEqual([rb.mmr, rb.ranked_played, rb.ranked_won], [984, 1, 0]);
    assert.equal(await ok('owner', null, `select count(*) from pik_match_player where match_id='${m.id}';`), '2');
  });

  await t.test('8 lần gọi cùng lúc với cùng mã trận: chỉ một lần đổi MMR', async () => {
    const a = await user(), b = await user();
    const m = match([a, b], { winner: 1 });
    const all = await Promise.all(Array.from({ length: 8 }, () => record(m)));
    assert.equal(all.filter(o => !o.dup).length, 1);
    for (const o of all) assert.deepEqual(o.players.map(p => p.mmr_delta), [-16, 16]);
    assert.deepEqual([(await rating(a)).mmr, (await rating(b)).mmr], [984, 1016]);
    assert.equal((await rating(a)).ranked_played, 1);
    assert.equal(await ok('owner', null, `select count(*) from pik_match where id='${m.id}';`), '1');
  });

  await t.test('nhiều trận khác nhau của cùng hai người ghi cùng lúc: trận nào cũng ghi đúng một lần', async () => {
    const a = await user(), b = await user();
    const ms = Array.from({ length: 6 }, () => match([a, b]));
    await Promise.all([...ms, ...ms].map(m => record(m)));
    const ra = await rating(a), rb = await rating(b);
    assert.equal(ra.ranked_played, 6);
    assert.equal(ra.ranked_won, 6);
    assert.equal(rb.ranked_played, 6);
    const sum = await ok('owner', null, `select sum(mmr_delta) from pik_match_player where user_id='${a}';`);
    assert.equal(Number(sum), ra.mmr - 1000, 'tổng điểm cộng khớp MMR');
    assert.equal(await ok('owner', null, `select count(*) from pik_match_player where user_id='${a}';`), '6');
  });

  await t.test('trận gặp bot: thắng, thua hay bỏ trận, MMR đều không đổi', async () => {
    const a = await user();
    await setMmr(a, 1300);
    for (const [i, over] of [{ winner: 0 }, { winner: 1 }, { winner: 1, forfeit: true }].entries()) {
      const players = i % 2 ? [{ bot: 'hard' }, a] : [a, { bot: 'hard' }];
      const o = await record(match(players, over));
      assert.equal(o.vs_bot, true);
      assert.deepEqual(o.players.map(p => p.mmr_delta), [0, 0]);
      const me = o.players.find(p => p.user_id === a), bot = o.players.find(p => p.bot);
      assert.deepEqual([me.mmr_before, me.mmr_after], [1300, 1300]);
      assert.equal(bot.bot, 'hard');
      assert.equal(bot.mmr_before, null);
    }
    const r = await rating(a);
    assert.deepEqual([r.mmr, r.ranked_played, r.ranked_won, r.bot_played], [1300, 0, 0, 3]);
    // người mới gặp bot ngay trận đầu: có dòng MMR 1000, không đổi
    const n = await user();
    await record(match([{ bot: 'easy' }, n]));
    assert.deepEqual([(await rating(n)).mmr, (await rating(n)).bot_played], [1000, 1]);
  });

  await t.test('bỏ trận tính là thua', async () => {
    const a = await user(), b = await user();
    const o = await record(match([a, b], { winner: 1, forfeit: true, reason: 'Đối thủ rời trận' }));
    assert.deepEqual(o.players.map(p => p.mmr_delta), [-16, 16]);
    assert.equal(await ok('owner', null, `select forfeit from pik_match where id='${o.id}';`), 't');
  });

  await t.test('dữ liệu sai bị từ chối, không ghi gì', async () => {
    const a = await user(), b = await user();
    const call = m => `select public.pik_record_match(${lit(JSON.stringify(m))}::jsonb);`;
    await bad('service_role', null, call(match([{ bot: 'easy' }, { bot: 'pro' }])), /người thật/);
    await bad('service_role', null, call(match([a, a])), /chính mình/);
    await bad('service_role', null, call(match([a, b], { id: 'x' })), /mã trận/);
    await bad('service_role', null, call(match([a, b], { winner: 2 })), /bên thắng/);
    await bad('service_role', null, call(match([a, b], { mode: 'friendly' })), /chế độ/);
    await bad('service_role', null, call(match([a, { bot: 'god' }])), /mức bot/);
    await bad('service_role', null, call({ ...match([a, b]), players: [{ side: 0, user_id: a }] }), /hai bên/);
    assert.equal(await rating(a), null);
  });

  await t.test('máy khách không ghi được kết quả hay MMR, chỉ đọc được của mình', async () => {
    const a = await user(), b = await user();
    const o = await record(match([a, b]));
    const m = match([a, b]);
    await bad('authenticated', a, `select public.pik_record_match(${lit(JSON.stringify(m))}::jsonb);`, /permission denied/);
    await bad('anon', null, `select public.pik_record_match(${lit(JSON.stringify(m))}::jsonb);`, /permission denied/);
    await bad('authenticated', a, `update pik_rating set mmr = 3000 where user_id='${a}';`, /permission denied/);
    await bad('authenticated', a, `insert into pik_match(id,mode,vs_bot,winner,score) values ('abcdefgh1','ranked',false,0,'[]');`, /permission denied/);
    await bad('authenticated', a, `update pik_match_player set mmr_delta = 100 where user_id='${a}';`, /permission denied/);
    assert.equal(await ok('authenticated', a, `select mmr from pik_rating;`), '1016');
    assert.equal(await ok('authenticated', b, `select count(*) from pik_rating;`), '1');
    assert.equal(await ok('authenticated', a, `select count(*) from pik_match where id='${o.id}';`), '1');
    assert.equal(await ok('authenticated', a, `select mmr_delta from pik_match_player where match_id='${o.id}';`), '16');
    const c = await user();
    assert.equal(await ok('authenticated', c, `select count(*) from pik_match where id='${o.id}';`), '0');
    assert.equal(await ok('authenticated', c, `select count(*) from pik_rating;`), '0');
    assert.equal((await rating(a)).mmr, 1016);
  });
});
