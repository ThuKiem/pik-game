// Kiểm mùa xếp hạng và thưởng Sao theo kết quả trận máy chủ (20261216100000_mua_xep_hang_sao.sql) trên Postgres thật.
// Cần psql và một Postgres trống; đặt biến như psql (PGHOST, PGPORT, PGUSER, PGPASSWORD). Thiếu PGHOST thì bỏ qua.
// Chạy: PGHOST=localhost PGUSER=postgres PGPASSWORD=postgres node --test supabase/test/mua-xep-hang.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const FILES = [
  'supabase/test/gia-supabase.sql', 'supabase/tai-khoan.sql',
  'supabase/migrations/20261215100000_vi_sao_may_chu.sql', 'supabase/migrations/20261215120000_xep_hang_mmr.sql',
  'supabase/migrations/20261215140000_ve_vao_tran.sql', 'supabase/migrations/20261216100000_mua_xep_hang_sao.sql',
];
const DB = 'pik_mua_test_' + process.pid;
const skip = !process.env.PGHOST && 'đặt PGHOST để chạy kiểm thử cơ sở dữ liệu';
const CASES = JSON.parse(readFileSync(path.join(ROOT, 'supabase/test/sao-tran-cases.json'), 'utf8'));
// Cùng ngưỡng với TIERS trong packages/server/src/rating.ts
const TIER_CASES = [[0, 'Bronze'], [1099, 'Bronze'], [1100, 'Silver'], [1250, 'Gold'], [1399, 'Gold'], [1400, 'Platinum'], [1550, 'Diamond'], [1700, 'Master'], [2500, 'Master']];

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
const owner = sql => ok('owner', null, sql);

/** Tài khoản: verified (email đã xác nhận), guest (ẩn danh), played (số trận hợp lệ đã có, ghi như lần thắng máy có Sao). */
async function user({ verified = true, guest = false, played = 10 } = {}) {
  const id = randomUUID();
  await owner(`insert into auth.users(id, email, email_confirmed_at, is_anonymous) values
    ('${id}', ${guest ? 'null' : `'${id}@pik.test'`}, ${verified && !guest ? 'now()' : 'null'}, ${guest});`);
  if (played) await owner(`insert into pik_wallet(user_id) values ('${id}');
    insert into pik_star_ledger(user_id, delta, reason, ref_id, balance_after, idem_key)
      select '${id}', 0, 'ai_win', 'easy', 0, 'thu-' || g from generate_series(1, ${played}) g;`);
  return id;
}
const wallet = uid => owner(`select coalesce((select row_to_json(w)::text from pik_wallet w where user_id='${uid}'), 'null');`).then(J);
const stars = async uid => (await wallet(uid))?.stars ?? 0;
const ledger = (uid, reason) => owner(`select count(*) from pik_star_ledger where user_id='${uid}' ${reason ? `and reason='${reason}'` : `and reason not in ('open', 'ai_win')`};`).then(Number);
const match = (players, over = {}) => ({
  id: randomUUID(), mode: 'ranked', room_id: 'phong', winner: 0, score: [11, 6], forfeit: false, reason: '',
  duration: 140.5, rallies: 17, strokes: [12, 10],
  players: players.map((p, side) => (typeof p === 'string' ? { side, user_id: p } : { side, ...p })), ...over,
});
const record = m => ok('service_role', null, `select public.pik_record_match(${lit(JSON.stringify(m))}::jsonb)::text;`).then(J);
const me = uid => ok('authenticated', uid, `select public.pik_ranked_me()::text;`).then(J);
const pick = (o, uid) => o.players.find(p => p.user_id === uid);

test('mùa xếp hạng và thưởng Sao trận máy chủ', { skip }, async t => {
  await psql(['-d', 'postgres', '-c', `drop database if exists ${DB}`]);
  const c = await psql(['-d', 'postgres', '-c', `create database ${DB}`]);
  assert.equal(c.code, 0, c.err);
  t.after(() => psql(['-d', 'postgres', '-c', `drop database if exists ${DB} with (force)`]));
  for (const f of [...FILES, ...FILES.slice(2)]) {
    const r = await psql(['-d', DB, '-f', f]);
    assert.equal(r.code, 0, f + ': ' + r.err);
  }

  await t.test('luật thưởng khớp bảng chung với rewards.ts', async () => {
    for (const [i, row] of CASES.rule.entries()) {
      const [vsBot, bot, won, forfeit, dur, ral, str, ver, played, pair, want, reason] = row;
      const got = J(await ok('service_role', null, `select pik_match_star_rule(${vsBot}, ${bot ? `'${bot}'` : 'null'}, ${won}, ${forfeit}, ${dur}, ${ral}, ${str}, ${ver}, ${played}, ${pair})::text;`));
      assert.deepEqual(got, { want, reason }, `dòng ${i}: ${JSON.stringify(row)}`);
    }
    for (const [mmr, tier] of TIER_CASES) assert.equal(await ok('anon', null, `select pik_tier_of(${mmr});`), tier, `bậc của ${mmr}`);
  });

  await t.test('thắng +20, thua đánh hết +8, ghi sổ cái và rev của ví', async () => {
    const a = await user(), b = await user();
    const o = await record(match([a, b]));
    assert.equal(o.dup, false);
    assert.deepEqual([pick(o, a).stars, pick(o, a).stars_reason, pick(o, a).stars_want], [20, 'win', 20]);
    assert.deepEqual([pick(o, b).stars, pick(o, b).stars_reason], [8, 'loss']);
    assert.deepEqual(pick(o, a).wallet, { stars: 20, rev: 1 });
    assert.deepEqual([pick(o, a).tier, pick(o, a).mmr_delta], ['Bronze', 16]);
    assert.equal(await ledger(a, 'ranked_win'), 1);
    assert.equal(await ledger(b, 'ranked_loss'), 1);
    assert.equal(await owner(`select idem_key || ' ' || ref_id from pik_star_ledger where user_id='${a}' and reason='ranked_win';`), `match:${o.id} ${o.id}`);
  });

  await t.test('gọi lại cùng mã trận (thử lại, vào lại phòng): trả kết quả cũ, không cộng thêm', async () => {
    const a = await user(), b = await user();
    const m = match([a, b]);
    await record(m);
    for (const over of [{}, { winner: 1 }, { forfeit: true }, { duration: 999 }]) {
      const o = await record({ ...m, ...over });
      assert.equal(o.dup, true);
      assert.deepEqual([pick(o, a).stars, pick(o, b).stars], [20, 8]);
    }
    assert.deepEqual([await stars(a), await stars(b)], [20, 8]);
    assert.deepEqual([await ledger(a), await ledger(b)], [1, 1]);
  });

  await t.test('8 lần gọi cùng lúc với cùng mã trận: Sao chỉ cộng một lần', async () => {
    const a = await user(), b = await user();
    const m = match([a, b], { winner: 1 });
    const all = await Promise.all(Array.from({ length: 8 }, () => record(m)));
    assert.equal(all.filter(o => !o.dup).length, 1);
    for (const o of all) assert.deepEqual([pick(o, a).stars, pick(o, b).stars], [8, 20]);
    assert.deepEqual([await stars(a), await stars(b)], [8, 20]);
    assert.deepEqual([await ledger(a), await ledger(b)], [1, 1]);
    assert.equal((await wallet(b)).rev, 1);
  });

  await t.test('cùng cặp: từ trận thứ 4 trong ngày 0 Sao, kể cả khi 6 trận ghi cùng lúc', async () => {
    const a = await user(), b = await user();
    const ms = Array.from({ length: 6 }, () => match([a, b]));
    const outs = await Promise.all([...ms, ...ms].map(record));
    assert.equal(outs.filter(o => !o.dup).length, 6);
    assert.deepEqual([await stars(a), await stars(b)], [60, 24]);
    const reasons = (await owner(`select stars_reason from pik_match_player where user_id='${a}' order by stars_reason;`)).split('\n');
    assert.deepEqual(reasons, ['pair_limit', 'pair_limit', 'pair_limit', 'win', 'win', 'win']);
    assert.equal((await owner(`select ranked_played from pik_rating where user_id='${a}';`)), '6', 'MMR vẫn tính đủ 6 trận');
    // gặp người khác vẫn có thưởng
    const c2 = await user();
    assert.equal(pick(await record(match([a, c2])), a).stars, 20);
  });

  await t.test('bỏ trận: người bỏ 0 Sao; trận đủ điều kiện thì bên còn lại được thắng; trận ngắn thì cả hai 0', async () => {
    const a = await user(), b = await user();
    let o = await record(match([a, b], { winner: 1, forfeit: true, reason: 'Đối thủ rời trận' }));
    assert.deepEqual([pick(o, a).stars, pick(o, a).stars_reason, pick(o, b).stars], [0, 'forfeit', 20]);
    assert.equal(await ledger(a), 0);
    o = await record(match([a, b], { winner: 0, forfeit: true, duration: 25, rallies: 3 }));
    assert.deepEqual([pick(o, a).stars_reason, pick(o, b).stars_reason], ['short', 'forfeit']);
    o = await record(match([a, b], { strokes: [1, 9] }));
    assert.deepEqual([pick(o, a).stars_reason, pick(o, b).stars], ['idle', 8]);
    o = await record({ ...match([a, b]), strokes: undefined });
    assert.deepEqual([pick(o, a).stars_reason, pick(o, b).stars_reason], ['idle', 'idle'], 'thiếu strokes thì không thưởng');
  });

  await t.test('điều kiện tài khoản: chưa xác minh, khách, chưa đủ 10 trận thì xếp hạng 0 Sao (MMR vẫn tính)', async () => {
    const v = await user(), un = await user({ verified: false }), guest = await user({ guest: true }), fresh = await user({ played: 9 });
    let o = await record(match([v, un]));
    assert.deepEqual([pick(o, v).stars, pick(o, un).stars_reason, pick(o, un).mmr_delta], [20, 'unverified', -16]);
    o = await record(match([guest, v], { winner: 0 }));
    assert.deepEqual([pick(o, guest).stars_reason, pick(o, v).stars], ['unverified', 8]);
    o = await record(match([fresh, v]));
    assert.deepEqual([pick(o, fresh).stars_reason, pick(o, fresh).mmr_delta], ['new_account', 16]);
    // trận vừa rồi là trận thứ 10: từ trận sau có thưởng
    o = await record(match([fresh, await user()]));
    assert.equal(pick(o, fresh).stars, 20);
    // thắng máy đã nhận Sao (ví) cũng tính vào 10 trận
    const ai = await user({ played: 0 });
    await owner(`insert into pik_wallet(user_id) values ('${ai}');`);
    for (let i = 0; i < 10; i++) await ok('authenticated', ai, `select pik_star_earn('ai_win', 'easy', 'khoa-tran-ai-${i}');`);
    o = await record(match([ai, v]));
    assert.equal(pick(o, ai).stars, 20);
  });

  await t.test('gặp bot: Sao như đấu AI theo mức, thua đánh hết 3, MMR không đổi, tài khoản khách cũng nhận', async () => {
    const guest = await user({ guest: true, played: 0 });
    const want = { easy: 6, mid: 10, hard: 14, pro: 18 };
    let total = 0;
    for (const [bot, n] of Object.entries(want)) {
      const o = await record(match([{ bot }, guest], { winner: 1 }));
      assert.deepEqual([pick(o, guest).stars, pick(o, guest).stars_reason, pick(o, guest).mmr_delta], [n, 'win', 0]);
      total += n;
    }
    const l = await record(match([guest, { bot: 'pro' }], { winner: 1 }));
    assert.deepEqual([pick(l, guest).stars, pick(l, guest).stars_reason], [3, 'loss']);
    const f = await record(match([guest, { bot: 'easy' }], { winner: 1, forfeit: true }));
    assert.equal(pick(f, guest).stars_reason, 'forfeit');
    assert.equal(await stars(guest), total + 3);
    assert.equal(await ledger(guest, 'bot_win'), 4);
    assert.equal(await ledger(guest, 'bot_loss'), 1);
    assert.equal(await owner(`select mmr from pik_rating where user_id='${guest}';`), '1000');
  });

  await t.test('trần 200 Sao từ trận mỗi ngày, chung với Sao trận AI của ví', async () => {
    const a = await user(), b = await user();
    await owner(`update pik_wallet set match_day = (now() at time zone 'Asia/Ho_Chi_Minh')::date, match_today = 190 where user_id = '${a}';`);
    let o = await record(match([a, b]));
    assert.deepEqual([pick(o, a).stars, pick(o, a).stars_want], [10, 20]);
    o = await record(match([a, await user()]));
    assert.deepEqual([pick(o, a).stars, pick(o, a).stars_reason], [0, 'win']);
    assert.equal(await ledger(a, 'ranked_win'), 1, 'trận 0 Sao không ghi sổ cái');
    // trận AI của ví cũng bị trần
    const r = J(await ok('authenticated', a, `select pik_star_earn('ai_win', 'pro', 'khoa-tran-ai-cap')::text;`));
    assert.equal(r.capped, true);
    // ngày hôm qua không tính
    const y = await user();
    await owner(`update pik_wallet set match_day = (now() at time zone 'Asia/Ho_Chi_Minh')::date - 1, match_today = 200 where user_id = '${y}';`);
    assert.equal(pick(await record(match([y, await user()])), y).stars, 20);
  });

  await t.test('mùa: mở, ghi số liệu mùa, hồ sơ xếp hạng, chốt mùa, lịch sử, kéo MMR', async () => {
    await bad('service_role', null, `select pik_season_start('ngan', 'Mùa ngắn', now(), now() + interval '10 days');`, /pik_season_check|check/);
    const s1 = J(await ok('service_role', null, `select pik_season_start('S1', 'Mùa 1', now() - interval '1 day', now() + interval '34 days')::text;`));
    assert.equal(s1.dup, false);
    assert.equal(J(await ok('service_role', null, `select pik_season_start('S1', 'Mùa 1', now(), now() + interval '30 days')::text;`)).dup, true);
    await bad('service_role', null, `select pik_season_start('S2', 'Mùa 2', now() + interval '5 days', now() + interval '40 days');`, /trùng thời gian/);

    const a = await user(), b = await user();
    await owner(`insert into pik_rating(user_id, mmr) values ('${a}', 1300);`);
    let o = await record(match([a, b]));
    assert.equal(o.season, 'S1');
    assert.equal(pick(o, a).tier, 'Gold');
    await record(match([b, a]));
    await record(match([a, { bot: 'mid' }]));
    const sp = J(await owner(`select row_to_json(s)::text from pik_season_player s where season_id='S1' and user_id='${a}';`));
    const ra = Number(await owner(`select mmr from pik_rating where user_id='${a}';`));
    assert.deepEqual([sp.played, sp.won, sp.bot_played, sp.bot_won, sp.mmr, sp.tier], [2, 1, 1, 1, ra, 'Gold']);
    assert.equal(sp.peak_tier, 'Gold');
    assert.equal(sp.stars, 20 + 8 + 10);
    assert.ok(sp.peak_mmr >= sp.mmr);

    const m = await me(a);
    assert.equal(m.season.id, 'S1');
    assert.deepEqual([m.mmr, m.tier, m.next_tier.name, m.next_tier.min_mmr], [ra, 'Gold', 'Platinum', 1400]);
    assert.deepEqual([m.season_stats.played, m.season_stats.stars], [2, 38]);
    assert.deepEqual(m.stars, { balance: 38, rev: 3, match_today: 38, match_cap: 200, match_left: 162 });
    assert.deepEqual(m.eligible, { verified: true, played: 13, need_played: 10, ranked_stars: true });
    assert.equal(m.rules.ranked_win, 20);
    assert.deepEqual(m.history, []);
    const nobody = await user({ verified: false, played: 0 });
    const m0 = await me(nobody);
    assert.deepEqual([m0.mmr, m0.tier, m0.season_stats, m0.eligible.ranked_stars, m0.stars.balance], [1000, 'Bronze', null, false, 0]);

    await bad('service_role', null, `select pik_season_close('S1');`, /chưa kết thúc/);
    const cl = J(await ok('service_role', null, `select pik_season_close('S1', 0.5, true)::text;`));
    assert.equal(cl.dup, false);
    assert.equal(J(await ok('service_role', null, `select pik_season_close('S1', 0.5, true)::text;`)).dup, true);
    const after = Number(await owner(`select mmr from pik_rating where user_id='${a}';`));
    assert.equal(after, Math.round(1000 + (ra - 1000) * 0.5));
    const hist = (await me(a)).history;
    assert.deepEqual(hist.map(h => [h.season_id, h.final_mmr, h.final_tier, h.played]), [['S1', ra, 'Gold', 2]]);
    assert.equal((await me(a)).season, null);
    // sau khi chốt: trận không còn thuộc mùa, Sao vẫn cộng
    o = await record(match([a, await user()]));
    assert.deepEqual([o.season, pick(o, a).stars > 0], [null, true]);
    assert.equal(await owner(`select played from pik_season_player where season_id='S1' and user_id='${a}';`), '2');
    // mùa mới mở được sau khi mùa cũ chốt
    assert.equal(J(await ok('service_role', null, `select pik_season_start('S2', 'Mùa 2', now(), now() + interval '28 days')::text;`)).dup, false);
  });

  await t.test('hồi quy: bỏ ngay 10 trận bot, trận ngắn, đứng im không tính vào điều kiện 10 trận', async () => {
    const a = await user({ played: 0 }), b = await user();
    for (let i = 0; i < 10; i++) await record(match([a, { bot: 'easy' }], { winner: 1, forfeit: true, duration: 5, rallies: 0, strokes: [0, 0] }));
    for (let i = 0; i < 3; i++) await record(match([a, { bot: 'easy' }], { duration: 59.96 }));
    for (let i = 0; i < 3; i++) await record(match([a, { bot: 'easy' }], { strokes: [2, 9] }));
    assert.equal(await owner(`select bot_played from pik_rating where user_id='${a}';`), '16');
    assert.equal(await owner(`select pik_matches_played('${a}');`), '0');
    let o = await record(match([a, b]));
    assert.deepEqual([pick(o, a).stars, pick(o, a).stars_reason], [0, 'new_account']);
    for (let i = 0; i < 9; i++) await record(match([a, { bot: 'easy' }]));
    assert.equal(await owner(`select pik_matches_played('${a}');`), '10');
    o = await record(match([a, await user()]));
    assert.deepEqual([pick(o, a).stars, pick(o, a).stars_reason], [20, 'win']);
    assert.equal((await me(a)).eligible.played, 11);
  });

  await t.test('hồi quy: chốt mùa muộn — trận mùa sau chờ mùa trước chốt, MMR cuối mùa lấy từ dữ liệu mùa', async () => {
    // Đưa mọi mùa còn mở về đã chốt để bài này tự đứng
    await ok('service_role', null, `select pik_season_close(id, null, true) from pik_season where closed_at is null;`);
    const a = await user(), b = await user();
    await ok('service_role', null, `select pik_season_start('L1', 'Mùa L1', now() - interval '1 day', now() + interval '30 days');`);
    let o = await record(match([a, b]));
    assert.deepEqual([o.season, pick(o, a).mmr_after], ['L1', 1016]);
    // Mùa L1 hết giờ nhưng tác vụ chốt chưa chạy; mùa L2 đã mở
    await owner(`update pik_season set starts_at = now() - interval '31 days', ends_at = now() - interval '1 minute' where id = 'L1';`);
    await ok('service_role', null, `select pik_season_start('L2', 'Mùa L2', now() - interval '1 minute', now() + interval '30 days');`);
    // Trận đầu mùa L2: L1 được chốt trước (1016 → kéo về 1008), trận tính từ 1008
    o = await record(match([a, b]));
    assert.deepEqual([o.season, pick(o, a).mmr_before], ['L2', 1008]);
    const l1 = J(await owner(`select row_to_json(s)::text from pik_season_player s where season_id='L1' and user_id='${a}';`));
    assert.deepEqual([l1.final_mmr, l1.final_tier, l1.played], [1016, 'Bronze', 1]);
    assert.notEqual(await owner(`select closed_at is not null from pik_season where id='L1';`), 'f');
    // Tác vụ chốt chạy muộn: không ghi đè số cuối mùa, không kéo MMR mùa L2 lần nữa
    const mmrNow = Number(await owner(`select mmr from pik_rating where user_id='${a}';`));
    assert.equal(J(await ok('service_role', null, `select pik_season_close('L1')::text;`)).dup, true);
    assert.equal(Number(await owner(`select mmr from pik_rating where user_id='${a}';`)), mmrNow);
    assert.equal(await owner(`select final_mmr from pik_season_player where season_id='L1' and user_id='${a}';`), '1016');
    // Chốt L2 (sớm) cũng lấy số cuối từ dữ liệu mùa L2
    const l2 = Number(await owner(`select mmr from pik_season_player where season_id='L2' and user_id='${a}';`));
    await ok('service_role', null, `select pik_season_close('L2', null, true);`);
    assert.equal(Number(await owner(`select final_mmr from pik_season_player where season_id='L2' and user_id='${a}';`)), l2);
  });

  await t.test('hồi quy: nhiều trận ghi cùng lúc ngay khi mùa hết giờ: mùa chốt đúng một lần, kéo MMR một lần', async () => {
    const a = await user(), b = await user();
    await ok('service_role', null, `select pik_season_start('L3', 'Mùa L3', now() - interval '1 day', now() + interval '30 days');`);
    await record(match([a, b]));
    await owner(`update pik_season set starts_at = now() - interval '31 days', ends_at = now() - interval '1 second' where id = 'L3';`);
    const ms = Array.from({ length: 3 }, () => match([a, b]));
    const xs = await Promise.all(Array.from({ length: 4 }, () => user()));
    const outs = await Promise.all([...ms.map(record), ...xs.map(x => record(match([x, { bot: 'mid' }])))]);
    assert.ok(outs.every(o => o.season === null));
    // 1016 → 1008 rồi 3 trận thắng liền; tổng chênh khớp MMR, chỉ kéo một lần
    const sum = Number(await owner(`select coalesce(sum(mmr_delta), 0) from pik_match_player p join pik_match m on m.id = p.match_id where p.user_id='${a}' and m.season_id is null;`));
    assert.equal(Number(await owner(`select mmr from pik_rating where user_id='${a}';`)), 1008 + sum);
    assert.equal(await owner(`select final_mmr from pik_season_player where season_id='L3' and user_id='${a}';`), '1016');
    assert.equal(await owner(`select count(*) from pik_season where id='L3' and closed_at is not null;`), '1');
  });

  await t.test('quyền: máy khách không ghi trận, không cộng Sao, không mở hay chốt mùa; chỉ đọc của mình', async () => {
    const a = await user(), b = await user();
    await record(match([a, b]));
    const m = match([a, b]);
    await bad('authenticated', a, `select pik_record_match(${lit(JSON.stringify(m))}::jsonb);`, /permission denied/);
    await bad('anon', null, `select pik_record_match(${lit(JSON.stringify(m))}::jsonb);`, /permission denied/);
    await bad('authenticated', a, `select pik_match_star_pay('${a}', 100, 'ranked_win', 'abcdefgh1');`, /permission denied/);
    await bad('authenticated', a, `select pik_season_start('X', 'X', now(), now() + interval '30 days');`, /permission denied/);
    await bad('authenticated', a, `select pik_season_close('S2', 0, true);`, /permission denied/);
    await bad('authenticated', a, `select pik_season_close_due();`, /permission denied/);
    await bad('authenticated', a, `update pik_season_player set stars = 999 where user_id='${a}';`, /permission denied/);
    await bad('authenticated', a, `update pik_match_player set stars = 999 where user_id='${a}';`, /permission denied/);
    await bad('authenticated', a, `insert into pik_season(id, name, starts_at, ends_at) values ('Y', 'Y', now(), now() + interval '30 days');`, /permission denied/);
    await bad('anon', null, `select pik_ranked_me();`, /permission denied/);
    assert.equal(await ok('authenticated', a, `select stars from pik_match_player;`), '20');
    await owner(`insert into pik_season_player(season_id, user_id, mmr, peak_mmr, tier, peak_tier) values ('S2', '${a}', 1, 1, 'Bronze', 'Bronze'), ('S2', '${b}', 1, 1, 'Bronze', 'Bronze');`);
    assert.equal(await ok('authenticated', b, `select count(*) from pik_season_player where season_id = 'S2';`), '1');
    assert.equal(await ok('authenticated', b, `select count(*) from pik_season_player where user_id <> '${b}';`), '0');
    assert.ok(Number(await ok('anon', null, `select count(*) from pik_season;`)) >= 2);
    assert.equal(await ok('anon', null, `select count(*) from pik_tier;`), '6');
    assert.equal(await stars(a), 20);
  });
});
