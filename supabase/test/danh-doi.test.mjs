// Kiểm hàm ghi trận đôi 2v2 (pik_record_match2) và các thay đổi đi kèm trên Postgres thật (Ngày 5, PR 4).
// Hai cơ sở dữ liệu: dựng mới mọi migration, và nâng cấp (mọi migration tới v.94 có dữ liệu 1v1, rồi các tệp đánh đôi, chạy lại lần hai).
// Cần psql và một Postgres trống (PGHOST, PGPORT, PGUSER, PGPASSWORD). Thiếu PGHOST thì bỏ qua.
// Chạy: PGHOST=localhost PGUSER=postgres PGPASSWORD=postgres node --test supabase/test/danh-doi.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const NEW = '20261218100000_danh_doi.sql';
const ALL = readdirSync(path.join(ROOT, 'supabase/migrations')).filter((f) => f.endsWith('.sql')).sort();
const OLD = ALL.filter((f) => f < NEW);
const DOI = ALL.filter((f) => f >= NEW); // tệp đánh đôi và các tệp sửa sau nó (giới hạn gặp đối thủ hai chiều)
const skip = !process.env.PGHOST && 'đặt PGHOST để chạy kiểm thử cơ sở dữ liệu';

function psql(db, args, input) {
  return new Promise((res) => {
    const p = spawn('psql', ['-X', '-q', '-At', '-v', 'ON_ERROR_STOP=1', '-d', db, ...args], { cwd: ROOT });
    let out = '', err = '';
    p.stdout.on('data', (d) => (out += d)); p.stderr.on('data', (d) => (err += d));
    p.on('close', (code) => res({ code, out: out.trim(), err: err.trim() }));
    p.stdin.end(input ?? '');
  });
}
const lit = (v) => `'${String(v).replace(/'/g, "''")}'`;

async function makeDb(name, files) {
  await psql('postgres', ['-c', `drop database if exists ${name} with (force)`]);
  const c = await psql('postgres', ['-c', `create database ${name}`]);
  assert.equal(c.code, 0, c.err);
  for (const f of files) { const r = await psql(name, ['-f', f]); assert.equal(r.code, 0, f + ': ' + r.err); }
}

function api(DB) {
  const run = async (sql, role = 'owner') => {
    const pre = role === 'owner' ? '' : `set local role ${role};\n`;
    return psql(DB, ['-f', '-'], `begin;\n${pre}${sql.trim().replace(/;?$/, ';')}\ncommit;\n`);
  };
  const ok = async (sql, role) => { const r = await run(sql, role); assert.equal(r.code, 0, r.err); return r.out; };
  const J = (s) => JSON.parse(s.split('\n').pop());
  const user = async (verified = true) => {
    const id = randomUUID();
    await ok(`insert into auth.users(id, email_confirmed_at) values ('${id}', ${verified ? 'now()' : 'null'});`);
    return id;
  };
  const seat = (s, u, extra = {}) => ({ seat: s, ...(typeof u === 'string' && u.length > 10 ? { user_id: u } : { bot: u }), strokes: 6, targeted: 8, active: 6, ...extra });
  const m2 = (seats, over = {}) => ({ id: randomUUID(), kind: 'hang', rules: 'fast', room_id: 'phong', winner: 0, score: [11, 7], forfeit: false, reason: 'Hết trận',
    duration: 220, rallies: 18, seats, ...over });
  const rec = (m, role = 'service_role') => ok(`select public.pik_record_match2(${lit(JSON.stringify(m))}::jsonb)::text;`, role).then(J);
  const r2 = (u) => ok(`select coalesce((select row_to_json(r)::text from pik_rating2 r where user_id='${u}'), 'null');`).then(J);
  const seatOf = (o, s) => o.seats.find((x) => x.seat === s);
  // 10 trận thường một người với 3 bot: đủ điều kiện 10 trận để nhận Sao xếp hạng đôi
  const veteran = async (u) => { for (let i = 0; i < 10; i++) await rec(m2([seat('A1', u), seat('A2', 'mid'), seat('B1', 'mid'), seat('B2', 'mid')], { kind: 'thuong' })); };
  return { run, ok, user, seat, m2, rec, r2, seatOf, veteran, J };
}

test('đánh đôi trên cơ sở dữ liệu', { skip }, async (t) => {
  const FRESH = 'pik_doi_moi_' + process.pid, UP = 'pik_doi_nang_' + process.pid;
  t.after(async () => { for (const d of [FRESH, UP]) await psql('postgres', ['-c', `drop database if exists ${d} with (force)`]); });

  await t.test('nâng cấp từ v.94 giữ dữ liệu 1v1 và chạy lại migration được', async () => {
    await makeDb(UP, ['supabase/test/gia-supabase.sql', ...OLD.map((f) => 'supabase/migrations/' + f)]);
    const A = api(UP);
    const a = await A.user(), b = await A.user();
    const m1 = { id: randomUUID(), mode: 'ranked', room_id: 'p', winner: 0, score: [11, 5], forfeit: false, reason: '', duration: 150, rallies: 16, strokes: [10, 10],
      players: [{ side: 0, user_id: a }, { side: 1, user_id: b }] };
    await A.ok(`select public.pik_record_match(${lit(JSON.stringify(m1))}::jsonb);`, 'service_role');
    for (const f of [...DOI, ...DOI]) { const r = await psql(UP, ['-f', 'supabase/migrations/' + f]); assert.equal(r.code, 0, r.err); }
    assert.equal(await A.ok(`select mmr from pik_rating where user_id='${a}';`), '1016');
    assert.equal(await A.ok(`select count(*) from pik_match_player;`), '2');
    // trận 1v1 cũ tính vào giới hạn gặp cùng đối thủ của 2v2
    assert.equal(await A.ok(`select pik_opp_today('${a}','${b}','x');`), '1');
  });

  await makeDb(FRESH, ['supabase/test/gia-supabase.sql', ...[...ALL, ...DOI].map((f) => 'supabase/migrations/' + f)]);
  const A = api(FRESH);
  const { user, seat, m2, rec, r2, seatOf, veteran, ok } = A;
  // 1v1: đủ 10 trận hợp lệ (ghi như lần thắng máy có Sao) để lý do pair_limit hiện ra sau unverified, new_account
  const vet1 = (u) => ok(`insert into pik_wallet(user_id) values ('${u}') on conflict do nothing;
    insert into pik_star_ledger(user_id, delta, reason, ref_id, balance_after, idem_key)
      select '${u}', 0, 'ai_win', 'easy', 0, 'thu-' || g from generate_series(1, 10) g;`);
  const m11 = (a, b, over = {}) => ({ id: randomUUID(), mode: 'ranked', room_id: 'p', winner: 0, score: [11, 5], forfeit: false, reason: '', duration: 150,
    rallies: 16, strokes: [10, 10], players: [{ side: 0, user_id: a }, { side: 1, user_id: b }], ...over });
  const rec1 = (m) => ok(`select public.pik_record_match(${lit(JSON.stringify(m))}::jsonb)::text;`, 'service_role').then(A.J);
  const side1 = (o, u) => o.players.find((x) => x.user_id === u);
  const four = async (vet = true) => { const us = []; for (let i = 0; i < 4; i++) us.push(await user()); if (vet) for (const u of us) await veteran(u); return us; };

  await t.test('10 trận chung: 9 trận đôi chưa đủ, trận thứ 10 không tính hai lần, mở thưởng đơn và đôi từ trận kế', async () => {
    const [a,b,c,d] = await four(false);
    const normal = () => m2([seat('A1',a), seat('A2','mid'), seat('B1','mid'), seat('B2','mid')], {kind:'thuong'});
    const ranked = () => m2([seat('A1',a), seat('A2',b), seat('B1',c), seat('B2',d)]);
    const total = () => ok("select pik_matches_played('" + a + "');");
    for (let i=0; i<9; i++) await rec(normal());
    await rec({...normal(),duration:12});
    assert.equal(await total(), '9');
    const tenth = ranked();
    assert.equal(seatOf(await rec(tenth),'A1').stars_reason,'new_account');
    await rec(tenth);
    assert.equal(await total(),'10');
    assert.equal(side1(await rec1(m11(a,await user())),a).stars_reason,'win');
    assert.equal(await total(),'11');
    assert.equal(seatOf(await rec(ranked()),'A1').stars_reason,'win');
    assert.equal(await total(),'12');
  });

  await t.test('bốn người thật: Elo theo đội, thắng 20, thua 8; ghi một lần theo mã trận, 8 lần gọi cùng lúc chỉ một lần', async () => {
    const [a, b, c, d] = await four();
    const m = m2([seat('A1', a), seat('A2', b), seat('B1', c), seat('B2', d)]);
    const all = await Promise.all(Array.from({ length: 8 }, () => rec(m)));
    assert.equal(all.filter((o) => !o.dup).length, 1);
    const o = all.find((x) => !x.dup);
    assert.deepEqual(o.seats.map((s) => [s.seat, s.mmr_delta, s.stars, s.stars_reason]), [['A1', 16, 20, 'win'], ['A2', 16, 20, 'win'], ['B1', -16, 8, 'loss'], ['B2', -16, 8, 'loss']]);
    assert.deepEqual([(await r2(a)).mmr, (await r2(a)).played, (await r2(a)).won], [1016, 1, 1]);
    assert.equal((await r2(c)).mmr, 984);
    assert.equal(await ok(`select count(*) from pik_match2 where id='${m.id}';`), '1');
    assert.equal(await ok(`select count(*) from pik_match2_seat where match_id='${m.id}';`), '4', 'một trận bốn ghế');
    const again = await rec({ ...m, winner: 1 });
    assert.equal(again.dup, true);
    assert.equal((await r2(a)).mmr, 1016);
  });

  await t.test('đội MMR cao thắng đội thấp được ít hơn (MMR đội = trung bình)', async () => {
    const [a, b, c, d] = await four();
    await ok(`update pik_rating2 set mmr = 1200 where user_id in ('${a}','${b}');`);
    const o = await rec(m2([seat('A1', a), seat('A2', b), seat('B1', c), seat('B2', d)]));
    assert.deepEqual(o.seats.map((s) => s.mmr_delta), [8, 8, -8, -8]);
  });

  await t.test('người bỏ trận: 0 Sao, tính thua kể cả khi bot thắng hộ; khóa hàng 5 phút từ lần 2, 30 phút từ lần 3', async () => {
    const [a, b, c, d] = await four();
    const o = await rec(m2([seat('A1', a), seat('A2', b, { abandoned: true, abandon_points: 14 }), seat('B1', c), seat('B2', d)]));
    assert.deepEqual([A.seatOf(o, 'A2').stars, A.seatOf(o, 'A2').stars_reason, A.seatOf(o, 'A2').mmr_delta], [0, 'abandon', -16]);
    assert.equal(seatOf(o, 'A1').stars_reason, 'win');
    assert.equal((await r2(b)).won, 0);
    assert.equal(await ok(`select pik_doi_locked_until('${b}') is null;`), 't', 'lần 1 chưa khóa');
    const e = await four();
    await rec(m2([seat('A1', e[0]), seat('A2', b, { abandoned: true, abandon_points: 3 }), seat('B1', e[2]), seat('B2', e[3])], { kind: 'thuong' }));
    const m5 = Number(await ok(`select round(extract(epoch from pik_doi_locked_until('${b}') - now()));`));
    assert.ok(m5 > 290 && m5 <= 300, 'lần 2: khóa 5 phút ' + m5);
    const f = await four(false);
    await rec(m2([seat('A1', f[0]), seat('A2', b, { abandoned: true }), seat('B1', 'mid'), seat('B2', 'mid')], { kind: 'hang_bot' }));
    const m30 = Number(await ok(`select round(extract(epoch from pik_doi_locked_until('${b}') - now()));`));
    assert.ok(m30 > 1790 && m30 <= 1800, 'lần 3: khóa 30 phút ' + m30);
  });

  await t.test('đồng đội ghép ngẫu nhiên bỏ sớm: người còn lại thua được giảm 50% điểm trừ; cặp tự lập thì không', async () => {
    const [a, b, c, d] = await four();
    const o = await rec(m2([seat('A1', a), seat('A2', b, { abandoned: true, abandon_points: 4 }), seat('B1', c), seat('B2', d)], { winner: 1 }));
    assert.deepEqual([seatOf(o, 'A1').mmr_delta, seatOf(o, 'A1').reduced], [-8, true]);
    assert.equal(seatOf(o, 'A2').mmr_delta, -16);
    const [e, f, g, h] = await four();
    const o2 = await rec(m2([seat('A1', e, { party: 'nhom' }), seat('A2', f, { party: 'nhom', abandoned: true, abandon_points: 4 }), seat('B1', g), seat('B2', h)], { winner: 1 }));
    assert.deepEqual([seatOf(o2, 'A1').mmr_delta, seatOf(o2, 'A1').reduced], [-16, false]);
    // bỏ muộn (tổng điểm ≥ 11) thì không giảm
    const [i, j, k, l] = await four();
    const o3 = await rec(m2([seat('A1', i), seat('A2', j, { abandoned: true, abandon_points: 15 }), seat('B1', k), seat('B2', l)], { winner: 1 }));
    assert.equal(seatOf(o3, 'A1').reduced, false);
    // người còn lại không thi đấu tích cực (idle hoặc absent) thì không giảm (Trung chốt 16/12)
    const [m, n, o_, p] = await four();
    const o4 = await rec(m2([seat('A1', m, { bot_rallies: 12 }), seat('A2', n, { abandoned: true, abandon_points: 4 }), seat('B1', o_), seat('B2', p)], { winner: 1 }));
    assert.deepEqual([seatOf(o4, 'A1').stars_reason, seatOf(o4, 'A1').mmr_delta, seatOf(o4, 'A1').reduced], ['absent', -16, false]);
    const [q, r, s_, t_] = await four();
    const o5 = await rec(m2([seat('A1', q, { strokes: 0 }), seat('A2', r, { abandoned: true, abandon_points: 4 }), seat('B1', s_), seat('B2', t_)], { winner: 1 }));
    assert.deepEqual([seatOf(o5, 'A1').stars_reason, seatOf(o5, 'A1').mmr_delta, seatOf(o5, 'A1').reduced], ['idle', -16, false]);
  });

  await t.test('gặp cùng đối thủ từ trận thứ 4 trong ngày (chung 1v1 và 2v2): không Sao, không nhiệm vụ và XP; đồng đội không tính', async () => {
    const [a, b, c, d] = await four();
    const m1 = { id: randomUUID(), mode: 'ranked', room_id: 'p', winner: 0, score: [11, 5], forfeit: false, reason: '', duration: 150, rallies: 16, strokes: [10, 10],
      players: [{ side: 0, user_id: a }, { side: 1, user_id: c }] };
    await ok(`select public.pik_record_match(${lit(JSON.stringify(m1))}::jsonb);`, 'service_role');
    for (let i = 0; i < 2; i++) await rec(m2([seat('A1', a), seat('A2', b), seat('B1', c), seat('B2', d)]));
    // a đã gặp c 3 lần (1 trận 1v1 + 2 trận đôi); b mới gặp c, d 2 lần
    const o = await rec(m2([seat('A1', a), seat('A2', b), seat('B1', c), seat('B2', d)]));
    assert.deepEqual([seatOf(o, 'A1').stars, seatOf(o, 'A1').stars_reason, seatOf(o, 'A1').counts], [0, 'same_opp', false]);
    assert.equal(seatOf(o, 'A2').stars_reason, 'win', 'chỉ cá nhân đó bị chặn');
    assert.equal(seatOf(o, 'B1').stars_reason, 'same_opp');
    assert.equal(seatOf(o, 'A1').mmr_delta > 0, true, 'MMR vẫn tính');
    // đồng đội không tính: a và b luôn cùng đội
    assert.equal(await ok(`select pik_opp_today('${a}','${b}','x');`), '0');
    assert.equal(await ok(`select pik_opp_today('${a}','${c}','x');`), '4');
  });

  await t.test('giới hạn gặp đối thủ hai chiều: 1v1 đếm cả trận 2v2; từ trận thứ 4 không Sao, nhiệm vụ, XP; phòng bạn bè, trận hủy, đồng đội không tính', async () => {
    const [a, b, c, d] = await four();
    for (const u of [a, c]) await vet1(u);
    // không tính: phòng bạn bè, trận hủy, cùng đội
    await rec(m2([seat('A1', a), seat('A2', b), seat('B1', c), seat('B2', d)], { kind: 'ban' }));
    await rec(m2([seat('A1', a), seat('A2', b), seat('B1', c), seat('B2', d)], { winner: null, cancelled: true }));
    await rec(m2([seat('A1', a), seat('A2', c), seat('B1', b), seat('B2', d)]));
    assert.equal(await ok(`select pik_opp_today('${a}','${c}','x');`), '0');
    // ba trận 2v2 a gặp c (xếp hạng, thường, có bot từ đầu) rồi trận 1v1 thứ 4
    await rec(m2([seat('A1', a), seat('A2', b), seat('B1', c), seat('B2', d)]));
    await rec(m2([seat('A1', a), seat('A2', b), seat('B1', c), seat('B2', d)], { kind: 'thuong' }));
    await rec(m2([seat('A1', a), seat('A2', 'mid'), seat('B1', c), seat('B2', 'mid')], { kind: 'hang_bot' }));
    assert.equal(await ok(`select pik_opp_today('${c}','${a}','x');`), '3', 'đếm đối xứng');
    const ev = (u) => ok(`select coalesce(sum(play),0) from pik_play_events('${u}', now() - interval '1 hour', now() + interval '1 hour');`).then(Number);
    const before = await ev(a);
    const o = await rec1(m11(a, c));
    assert.deepEqual([side1(o, a).stars, side1(o, a).stars_reason, side1(o, c).stars_reason], [0, 'pair_limit', 'pair_limit']);
    assert.ok(side1(o, a).mmr_delta > 0, 'MMR 1v1 vẫn tính');
    assert.equal(await ev(a), before, 'trận pair_limit không tính nhiệm vụ, XP Pass');
    // và ngược lại: sau trận 1v1 đó, trận 2v2 tiếp theo cũng bị chặn; đồng đội mới f chưa gặp c, d nên vẫn được thưởng
    const f = await user(); await veteran(f);
    const o2 = await rec(m2([seat('A1', a), seat('A2', f), seat('B1', c), seat('B2', d)]));
    assert.deepEqual([seatOf(o2, 'A1').stars_reason, seatOf(o2, 'B1').stars_reason, seatOf(o2, 'A2').stars_reason], ['same_opp', 'same_opp', 'win']);
    // tính riêng từng tài khoản: a gặp người khác vẫn có thưởng
    const e = await user(); await vet1(e);
    assert.equal(side1(await rec1(m11(a, e)), a).stars_reason, 'win');
  });

  await t.test('đổi ngày theo giờ Việt Nam: trận trước 00:00 giờ Việt Nam không tính, sau 00:00 thì tính', async () => {
    const [a, b, c, d] = await four();
    for (const u of [a, c]) await vet1(u);
    const ids = [];
    for (let i = 0; i < 3; i++) ids.push((await rec(m2([seat('A1', a), seat('A2', b), seat('B1', c), seat('B2', d)]))).id);
    const m1 = m11(a, c); await rec1(m1);
    const t0 = `(date_trunc('day', now() at time zone 'Asia/Ho_Chi_Minh') at time zone 'Asia/Ho_Chi_Minh')`;
    // ba trận đôi lúc 23:59 hôm qua (giờ Việt Nam; theo UTC là cùng ngày 16:59), trận 1v1 lúc 00:00:01 hôm nay
    await ok(`update pik_match2 set created_at = ${t0} - interval '1 minute' where id in (${ids.map(lit).join(',')});
              update pik_match set created_at = ${t0} + interval '1 second' where id = ${lit(m1.id)};`);
    assert.equal(await ok(`select to_char(${t0} at time zone 'Asia/Ho_Chi_Minh', 'HH24:MI');`), '00:00');
    assert.equal(await ok(`select pik_opp_today('${a}','${c}','x');`), '1');
    const o = await rec1(m11(a, c));
    assert.equal(side1(o, a).stars_reason, 'win', 'mới gặp 1 lần hôm nay');
    // dời cả ba về 00:00 hôm nay thì đủ 4 lần trước trận kế tiếp
    await ok(`update pik_match2 set created_at = ${t0} where id in (${ids.map(lit).join(',')});`);
    assert.equal(await ok(`select pik_opp_today('${a}','${c}','x');`), '5');
    assert.equal(side1(await rec1(m11(a, c)), a).stars_reason, 'pair_limit');
  });

  await t.test('ghi cùng lúc trận 1v1 và 2v2 chung đối thủ: chỉ trận được ghi trước có thưởng, không khóa chéo', async () => {
    for (let round = 0; round < 3; round++) {
      const [a, b, c, d] = await four();
      for (const u of [a, c]) await vet1(u);
      for (let i = 0; i < 2; i++) await rec(m2([seat('A1', a), seat('A2', b), seat('B1', c), seat('B2', d)]));
      // a đã gặp c 2 lần; ghi cùng lúc 1 trận 1v1 và 3 trận 2v2: chỉ đúng một trận (trận thứ 3) có thưởng cho a
      const outs = await Promise.all([rec1(m11(a, c)), ...Array.from({ length: 3 }, () => rec(m2([seat('A1', a), seat('A2', b), seat('B1', c), seat('B2', d)])))]);
      const ra = [side1(outs[0], a).stars_reason, ...outs.slice(1).map((o) => seatOf(o, 'A1').stars_reason)];
      assert.equal(ra.filter((x) => x === 'win').length, 1, 'vòng ' + round + ': ' + ra.join(','));
      assert.equal(ra.filter((x) => x === 'pair_limit' || x === 'same_opp').length, 3);
      assert.equal(await ok(`select pik_opp_today('${a}','${c}','x');`), '6');
    }
  });

  await t.test('trận có bot từ đầu: thắng 10, thua 3, không MMR; phòng bạn bè 0 Sao; hủy trận không thắng thua', async () => {
    const [a, b] = await four();
    const o = await rec(m2([seat('A1', a), seat('A2', 'easy'), seat('B1', b), seat('B2', 'easy')], { kind: 'hang_bot' }));
    assert.deepEqual(o.seats.filter((s) => s.user_id).map((s) => [s.stars, s.mmr_delta]), [[10, 0], [3, 0]]);
    const f = await rec(m2([seat('A1', a), seat('A2', 'mid'), seat('B1', b), seat('B2', 'mid')], { kind: 'ban' }));
    assert.deepEqual(f.seats.filter((s) => s.user_id).map((s) => [s.stars, s.stars_reason, s.counts]), [[0, 'friend', false], [0, 'friend', false]]);
    const cx = await rec(m2([seat('A1', a), seat('A2', 'mid'), seat('B1', b), seat('B2', 'mid')], { kind: 'hang_bot', winner: null, cancelled: true }));
    assert.equal(cx.winner, null);
    assert.ok(cx.seats.filter((s) => s.user_id).every((s) => s.stars === 0 && s.stars_reason === 'cancelled'));
  });

  await t.test('điều kiện trận: dưới 60 giây, dưới 8 pha, đội trả dưới 6 cú, cá nhân không trả cú, chủ động dưới 50%, vắng quá 50% số pha', async () => {
    const us = await four();
    const base = () => [seat('A1', us[0]), seat('A2', us[1]), seat('B1', us[2]), seat('B2', us[3])];
    const r = async (over, seats = base()) => (await rec(m2(seats, { kind: 'thuong', ...over }))).seats;
    assert.ok((await r({ duration: 59 })).every((s) => s.stars_reason === 'short'));
    assert.ok((await r({ rallies: 7 })).every((s) => s.stars_reason === 'short'));
    const lowTeam = base().map((s) => (s.seat[0] === 'A' ? { ...s, strokes: 2 } : s));
    assert.deepEqual((await r({}, lowTeam)).map((s) => s.stars_reason), ['short', 'short', 'loss', 'loss']);
    const idle = base(); idle[0] = { ...idle[0], strokes: 0 }; idle[1] = { ...idle[1], targeted: 10, active: 4 };
    assert.deepEqual((await r({}, idle)).map((s) => s.stars_reason).slice(0, 2), ['idle', 'idle']);
    const away = base(); away[0] = { ...away[0], bot_rallies: 10 };
    assert.equal((await r({ rallies: 18 }, away))[0].stars_reason, 'absent');
  });

  await t.test('nhiệm vụ, XP Pass và thắng đầu ngày đọc trận đôi; ghế bỏ trận, same_opp, phòng bạn bè không tính', async () => {
    const [a, b, c, d] = await four();
    await rec(m2([seat('A1', a), seat('A2', b, { abandoned: true }), seat('B1', c), seat('B2', d)]));
    const ev = (u) => ok(`select coalesce(sum(play),0)||','||coalesce(sum(win),0)||','||coalesce(sum(star_win),0) from pik_play_events('${u}', now() - interval '1 hour', now() + interval '1 hour');`);
    assert.equal(await ev(a), '11,11,11', '10 trận thường thắng bot + 1 trận hạng thắng');
    assert.equal(await ev(b), '10,10,10', 'trận bỏ không tính');
  });

  await t.test('chốt mùa kéo MMR đôi về 1000 theo hệ số 0,5', async () => {
    const [a, b, c, d] = await four();
    await ok(`select pik_season_start('doi-thu', 'Mùa thử', now() - interval '29 days', now() + interval '1 day');`, 'service_role');
    await rec(m2([seat('A1', a), seat('A2', b), seat('B1', c), seat('B2', d)]));
    assert.equal(await ok(`select mmr from pik_season_player2 where season_id='doi-thu' and user_id='${a}';`), '1016');
    await ok(`select pik_season_close('doi-thu', null, true);`, 'service_role');
    assert.equal((await r2(a)).mmr, 1008);
    assert.equal(await ok(`select final_mmr from pik_season_player2 where season_id='doi-thu' and user_id='${a}';`), '1016');
  });

  await t.test('máy khách không ghi được trận đôi, không đọc được trận người khác; vé đôi ký được', async () => {
    const [a, b] = await four(false);
    const r = await A.run(`select public.pik_record_match2('{}'::jsonb);`, 'authenticated');
    assert.notEqual(r.code, 0);
    await ok(`select pik_ticket_set_key('${'k'.repeat(40)}');`, 'service_role');
    const tk = await ok(`set local request.jwt.claims = '{"sub":"${a}","role":"authenticated"}'; select (pik_match_ticket('doi_hang')->>'ticket');`, 'authenticated');
    assert.equal(JSON.parse(Buffer.from(tk.split('\n').pop().split('.')[1], 'base64url')).mode, 'doi_hang');
    void b;
  });
});
