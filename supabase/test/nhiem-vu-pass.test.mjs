// Kiểm nhiệm vụ ngày/tuần, thưởng thắng đầu ngày, quà tân thủ 7 ngày, Pickle Pass (20261217120000_nhiem_vu_pass.sql)
// trên Postgres thật. Cần psql và một Postgres trống (PGHOST, PGPORT, PGUSER, PGPASSWORD). Thiếu PGHOST thì bỏ qua.
// Chạy: PGHOST=localhost PGUSER=postgres PGPASSWORD=postgres node --test supabase/test/nhiem-vu-pass.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const FILES = [
  'supabase/test/gia-supabase.sql', 'supabase/tai-khoan.sql',
  'supabase/migrations/20261215100000_vi_sao_may_chu.sql', 'supabase/migrations/20261215120000_xep_hang_mmr.sql',
  'supabase/migrations/20261215140000_ve_vao_tran.sql', 'supabase/migrations/20261216100000_mua_xep_hang_sao.sql',
  'supabase/migrations/20261217100000_cua_hang.sql', 'supabase/migrations/20261217120000_nhiem_vu_pass.sql',
];
const DB = 'pik_nhiem_vu_test_' + process.pid;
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
const lit = v => `'${String(v).replace(/'/g, "''")}'`;
const owner = sql => ok('owner', null, sql);
const key = () => randomUUID().replaceAll('-', '');

async function user({ guest = false } = {}) {
  const id = randomUUID();
  await owner(`insert into auth.users(id, email, email_confirmed_at, is_anonymous) values
    ('${id}', ${guest ? 'null' : `'${id}@pik.test'`}, ${guest ? 'null' : 'now()'}, ${guest});
    select public.pik_wallet_ensure('${id}');`);
  return id;
}
const wallet = uid => owner(`select row_to_json(w)::text from pik_wallet w where user_id='${uid}';`).then(J);
const stars = async uid => (await wallet(uid)).stars;
/** Ghi n sự kiện vào sổ cái như các hàm nhận Sao đã ghi (thắng máy, sao luyện tập, Thử thách ngày, thuê đồ). */
const events = (uid, reason, n, ago = '0') => owner(`insert into pik_star_ledger(user_id, delta, reason, ref_id, balance_after, idem_key, created_at)
  select '${uid}', 0, '${reason}', 'easy', 0, 'thu-' || md5(random()::text), now() - interval '${ago}' from generate_series(1, ${n});`);
const record = (players, over = {}) => ok('service_role', null, `select public.pik_record_match(${lit(JSON.stringify({
  id: randomUUID(), mode: 'ranked', room_id: 'phong', winner: 0, score: [11, 6], forfeit: false, reason: '',
  duration: 140.5, rallies: 17, strokes: [12, 10],
  players: players.map((p, side) => (typeof p === 'string' ? { side, user_id: p } : { side, ...p })), ...over,
}))}::jsonb)::text;`).then(J);
const state = uid => ok('authenticated', uid, `select public.pik_rewards_state()::text;`).then(J);
const call = (uid, fn) => ok('authenticated', uid, `select public.${fn}::text;`).then(J);
const fill = async (uid, ev, n) => {
  if (ev === 'win' || ev === 'play') return events(uid, 'ai_win', n);
  if (ev === 'drill') return events(uid, 'drill', n);
  if (ev === 'daily') return events(uid, 'daily', n);
  if (ev === 'shop') return events(uid, 'shop_rent', n);
  if (ev === 'ranked') { const o = await user(); for (let i = 0; i < n; i++) await record([uid, o]); }
};

test('nhiệm vụ, thắng đầu ngày, tân thủ, Pickle Pass', { skip }, async t => {
  await psql(['-d', 'postgres', '-c', `drop database if exists ${DB}`]);
  const c = await psql(['-d', 'postgres', '-c', `create database ${DB}`]);
  assert.equal(c.code, 0, c.err);
  t.after(() => psql(['-d', 'postgres', '-c', `drop database if exists ${DB} with (force)`]));
  for (const f of [...FILES, ...FILES.slice(2)]) {
    const r = await psql(['-d', DB, '-f', f]);
    assert.equal(r.code, 0, f + ': ' + r.err);
  }

  await t.test('chạy tệp này trên cơ sở dữ liệu đã có schema của #91 (không chạy lại migration cũ)', async () => {
    // đưa ràng buộc sổ cái về đúng danh sách của #91, như cơ sở dữ liệu đã chạy #91 rồi mới nhận tệp này
    await owner(`alter table pik_star_ledger drop constraint pik_star_ledger_reason;
      alter table pik_star_ledger add constraint pik_star_ledger_reason check (reason in ('open','drill','ai_win','tour_champ','daily',
        'daily_streak','buy_item','buy_color','admin','ranked_win','ranked_loss','bot_win','bot_loss','shop_rent','shop_buy'));`);
    const r = await psql(['-d', DB, '-f', 'supabase/migrations/20261217120000_nhiem_vu_pass.sql']);
    assert.equal(r.code, 0, r.err);
    const u = await user();
    await record([u, { bot: 'easy' }]);
    assert.equal((await call(u, 'pik_first_win_claim()')).ok, true);
    assert.equal((await call(u, 'pik_starter_claim()')).ok, true);
  });

  await t.test('nhiệm vụ xoay vòng: 3 mỗi ngày, 2 mỗi tuần, khác nhau, cố định trong kỳ', async () => {
    const days = J(await owner(`select json_agg((select json_agg(id) from public.pik_quests_of('day', d::date)) order by d)::text
      from generate_series(date '2026-12-14', date '2026-12-27', interval '1 day') d;`));
    for (const d of days) { assert.equal(d.length, 3); assert.equal(new Set(d).size, 3); }
    assert.notDeepEqual(days[0], days[1]);
    const weeks = J(await owner(`select json_agg((select json_agg(id) from public.pik_quests_of('week', d::date)) order by d)::text
      from generate_series(date '2026-12-14', date '2027-01-04', interval '7 days') d;`));
    for (const w of weeks) { assert.equal(w.length, 2); assert.equal(new Set(w).size, 2); }
    assert.equal(await owner(`select public.pik_vn_week('2026-12-20')::text || ' ' || public.pik_vn_week('2026-12-21')::text;`), '2026-12-14 2026-12-21');
    const u = await user();
    const s = await state(u);
    assert.equal(s.quests.filter(q => q.period === 'day').length, 3);
    assert.equal(s.quests.filter(q => q.period === 'week').length, 2);
    assert.equal(s.quests.filter(q => q.period === 'day').reduce((a, q) => a + q.stars, 0), 60);
    assert.equal(s.quests.filter(q => q.period === 'week').reduce((a, q) => a + q.stars, 0), 300);
    assert.ok(s.quests.every(q => q.progress === 0 && !q.claimed && q.endsAt > s.now));
  });

  await t.test('nhiệm vụ nào cũng còn làm được: không dựa vào sao bài lẻ đã bỏ, đủ sự kiện thì tiến độ đạt mục tiêu', async () => {
    const defs = J(await owner(`select jsonb_agg(to_jsonb(q))::text from pik_quest_def q where active;`));
    assert.equal(defs.filter(q => q.period === 'day').length, 6);
    assert.equal(defs.some(q => q.event === 'drill' || q.id === 'd_drill_2'), false);
    for (const q of defs.filter(q => q.period === 'day')) {
      const u = await user();
      const progress = () => owner(`select public.pik_quest_progress('${u}', '${q.event}', 'day', (now() at time zone 'Asia/Ho_Chi_Minh')::date);`).then(Number);
      if (q.target > 1) { await fill(u, q.event, q.target - 1); assert.ok(await progress() < q.target, q.id); await fill(u, q.event, 1); }
      else await fill(u, q.event, 1);
      assert.ok(await progress() >= q.target, q.id);
    }
    // cơ sở dữ liệu từng có nhiệm vụ cũ: chạy lại tệp thì đổi sang nhiệm vụ mới, không vướng khóa (period, ord)
    await owner(`delete from pik_quest_def where id = 'd_play_5';
      insert into pik_quest_def(id, period, ord, title, event, target, stars, xp) values ('d_drill_2','day',4,'cũ','drill',2,20,100);`);
    const r = await psql(['-d', DB, '-f', 'supabase/migrations/20261217120000_nhiem_vu_pass.sql']);
    assert.equal(r.code, 0, r.err);
    assert.equal(await owner(`select string_agg(id, ',') from pik_quest_def where period = 'day' and ord = 4;`), 'd_play_5');
  });

  await t.test('nhận nhiệm vụ: tiến độ từ dữ liệu máy chủ, chưa xong không nhận, nhận một lần', async () => {
    const u = await user();
    const s = await state(u);
    let total = 0;
    for (const q of s.quests) {
      const early = await call(u, `pik_quest_claim('${q.id}')`);
      assert.equal(early.ok, false); assert.equal(early.reason, 'not_done'); assert.equal(early.target, q.target);
      await fill(u, q.event, q.target);
      const r = await call(u, `pik_quest_claim('${q.id}')`);
      assert.equal(r.ok, true, q.id + ' ' + JSON.stringify(r)); assert.equal(r.stars, q.stars);
      total += q.stars;
      const again = await call(u, `pik_quest_claim('${q.id}')`);
      assert.equal(again.dup, true); assert.equal(again.stars, q.stars);
    }
    const after = await state(u);
    assert.ok(after.quests.every(q => q.done && q.claimed && q.progress === q.target));
    // Sao nhiệm vụ không tính vào trần trận, không ghi thêm trận hợp lệ
    assert.equal(await owner(`select coalesce(sum(delta), 0) from pik_star_ledger where user_id='${u}' and reason='quest';`), String(total));
    assert.ok(total >= 60 + 300 - 0 && total <= 360);
    // nhiệm vụ không thuộc kỳ hiện tại
    const all = (await owner(`select string_agg(id, ',') from pik_quest_def;`)).split(',');
    const off = all.find(id => !s.quests.some(q => q.id === id));
    assert.equal((await call(u, `pik_quest_claim('${off}')`)).reason, 'not_today');
    await bad('authenticated', u, `select public.pik_quest_claim('khong-co');`, /không có nhiệm vụ/);
  });

  await t.test('tiến độ chỉ tính trong kỳ; trận bỏ, quá ngắn không tính; gửi cùng lúc chỉ nhận một lần', async () => {
    const u = await user(), o = await user();
    const s = await state(u);
    const dayWin = s.quests.find(q => q.period === 'day' && (q.event === 'win' || q.event === 'play'));
    // sự kiện hôm qua không tính cho nhiệm vụ ngày
    await events(u, 'ai_win', 5, '1 day');
    await record([u, o], { forfeit: true, winner: 1 });                // u bỏ trận
    await record([u, o], { duration: 30 });                             // quá ngắn
    const s2 = await state(u);
    for (const q of s2.quests.filter(q => q.period === 'day' && ['win', 'play', 'ranked'].includes(q.event))) assert.equal(q.progress, 0, q.id);
    if (dayWin) {
      await events(u, 'ai_win', dayWin.target);
      const before = await stars(u);
      const rs = await Promise.all(Array.from({ length: 8 }, () => call(u, `pik_quest_claim('${dayWin.id}')`)));
      assert.equal(rs.filter(r => r.ok && !r.dup).length, 1);
      assert.ok(rs.every(r => r.ok));
      assert.equal(await stars(u), before + dayWin.stars);
    }
  });

  await t.test('thắng đầu ngày: 20 Sao một lần mỗi ngày, chỉ trận máy chủ có Sao, ngoài trần trận', async () => {
    const u = await user(), o = await user();
    assert.equal((await call(u, 'pik_first_win_claim()')).reason, 'no_win');
    // thắng hôm qua không tính
    await events(u, 'ai_win', 1, '1 day');
    assert.equal((await call(u, 'pik_first_win_claim()')).reason, 'no_win');
    // thua bot hôm nay không tính
    await record([u, { bot: 'easy' }], { winner: 1 });
    assert.equal((await call(u, 'pik_first_win_claim()')).reason, 'no_win');
    // thắng xếp hạng nhưng 0 Sao vì chưa đủ 10 trận: không phải thắng có Sao
    await record([u, o]);
    assert.equal((await state(u)).first_win.won, false);
    // thắng bot: có Sao; đã chạm trần trận 200 vẫn nhận thêm 20
    await owner(`update pik_wallet set match_today = 200, match_day = (now() at time zone 'Asia/Ho_Chi_Minh')::date where user_id='${u}';`);
    await record([u, { bot: 'mid' }]);
    const before = await wallet(u);
    const rs = await Promise.all(Array.from({ length: 6 }, () => call(u, 'pik_first_win_claim()')));
    assert.equal(rs.filter(r => r.ok && !r.dup).length, 1);
    const after = await wallet(u);
    assert.equal(after.stars, before.stars + 20);
    assert.equal(after.match_today, 200);
    const s = await state(u);
    assert.deepEqual([s.first_win.won, s.first_win.claimed, s.first_win.stars], [true, true, 20]);
    // thắng máy do máy khách báo (pik_star_earn) không tính: chỉ nguồn máy chủ trận (Trung chốt 16/12)
    const v = await user();
    J(await ok('authenticated', v, `select public.pik_star_earn('ai_win', 'easy', '${key()}')::text;`));
    await events(v, 'ai_win', 3);
    assert.equal((await state(v)).first_win.won, false);
    assert.equal((await call(v, 'pik_first_win_claim()')).reason, 'no_win');
    // thang AI giữ 1/2/3/4: thắng máy dễ vẫn chỉ 1 Sao
    assert.equal(await owner(`select string_agg(reason || ':' || delta, ',' order by id) from pik_star_ledger where user_id='${v}' and reason in ('ai_win','first_win') and delta <> 0;`), 'ai_win:1');
    // trận máy chủ thì nhận: thắng bot
    await record([v, { bot: 'easy' }]);
    const r = await call(v, 'pik_first_win_claim()');
    assert.equal(r.ok, true); assert.equal(r.stars, 20);
  });

  await t.test('quà tân thủ 7 ngày: mỗi ngày một món vĩnh viễn, ngày 7 bộ trang phục', async () => {
    const u = await user();
    const s = await state(u);
    assert.equal(s.starter.gifts.length, 7);
    assert.equal(s.starter.gifts[6].group, 'Trang phục');
    assert.deepEqual([s.starter.claimed, s.starter.next, s.starter.can], [0, 1, true]);
    for (let d = 1; d <= 7; d++) {
      const rs = await Promise.all(Array.from({ length: 4 }, () => call(u, 'pik_starter_claim()')));
      const got = rs.filter(r => r.ok);
      assert.equal(got.length, 1, 'ngày ' + d);
      assert.equal(got[0].day, d); assert.equal(got[0].item, s.starter.gifts[d - 1].item);
      // các lần bấm còn lại: hẹn ngày mai, hoặc đã nhận đủ 7 ngày
      assert.ok(rs.filter(r => !r.ok).every(r => d < 7 ? r.reason === 'tomorrow' && r.next === d + 1 : r.reason === 'done'));
      const inv = J(await owner(`select row_to_json(i)::text from pik_inventory i where user_id='${u}' and item_id='${got[0].item}';`));
      assert.equal(inv.expires_at, null); assert.equal(inv.source, 'starter');
      // sang ngày sau
      await owner(`update pik_reward_claim set created_at = created_at - interval '1 day' where user_id='${u}' and kind='starter';`);
    }
    assert.equal((await call(u, 'pik_starter_claim()')).reason, 'done');
    const st = await state(u);
    assert.deepEqual([st.starter.claimed, st.starter.next, st.starter.can], [7, null, false]);
    assert.equal(await stars(u), 0);
    // đồ tân thủ không bán trong cửa hàng
    await bad('authenticated', u, `select public.pik_shop_buy('tan-thu-bo', 'week', '${key()}');`, /không có món này/);
  });

  await t.test('Pickle Pass theo mùa xếp hạng: XP trần ngày và nhiệm vụ, 5 bậc Sao × 100, đồ vĩnh viễn, lịch sử', async () => {
    const u = await user();
    assert.equal((await state(u)).pass, null);
    assert.equal((await call(u, 'pik_pass_claim(1)')).reason, 'no_season');
    // 10 món thưởng của mùa
    await owner(`insert into pik_reward_catalog(item_id, name, grp, source_hint)
      select 'pass-s1-' || g, 'Đồ Pass ' || g, 'Phụ kiện', 'pass' from generate_series(1, 10) g on conflict do nothing;`);
    const tiers = Array.from({ length: 10 }, (_, i) => ({ tier: [1, 3, 5, 8, 10, 14, 17, 21, 25, 29][i], item: 'pass-s1-' + (i + 1) }))
      .concat([6, 12, 18, 24, 30].map(tier => ({ tier, stars: 100, title: tier === 30 ? 'Vua Pickle' : null })));
    // mùa xếp hạng của PR #90 (đang diễn ra), rồi bật Pass cho mùa đó
    await ok('service_role', null, `select public.pik_season_start('S1', 'Mùa 1', now() - interval '2 days', now() + interval '33 days');`);
    await bad('service_role', null, `select public.pik_pass_setup('KHONG', null);`, /không có mùa/);
    assert.equal((await state(u)).pass, null);                    // mùa chưa bật Pass
    const ss = J(await ok('service_role', null, `select public.pik_pass_setup('S1', ${lit(JSON.stringify(tiers))}::jsonb)::text;`));
    assert.equal(ss.stars, 500); assert.equal(ss.items, 10); assert.equal(ss.tiers, 30);
    assert.equal(J(await ok('service_role', null, `select public.pik_pass_setup('S1', '[]'::jsonb)::text;`)).dup, true);

    // hôm qua 10 trận thắng máy (1.000 XP) nhưng trần ngày 600; hôm nay 2 trận thua bot đánh hết (50 mỗi trận) và 1 trận thắng (100)
    await events(u, 'ai_win', 10, '1 day');
    await record([u, { bot: 'easy' }], { winner: 1 });
    await record([u, { bot: 'easy' }], { winner: 1 });
    await record([u, { bot: 'easy' }]);
    // trước mùa không tính
    await events(u, 'ai_win', 5, '3 days');
    let p = (await state(u)).pass;
    assert.equal(p.season, 'S1');
    assert.equal(p.xp, 600 + 200); assert.equal(p.match_xp_today, 200); assert.equal(p.tier, 1);
    assert.equal(p.rewards.length, 30);
    assert.equal(p.rewards.reduce((a, r) => a + r.stars, 0), 500);
    // XP nhiệm vụ cộng thêm, không tính vào trần ngày
    const q = (await state(u)).quests.find(x => x.period === 'week');
    await fill(u, q.event, q.target);
    assert.equal((await call(u, `pik_quest_claim('${q.id}')`)).xp, 300);
    p = (await state(u)).pass;
    assert.ok(p.xp >= 1100, 'xp ' + p.xp);
    const locked = await call(u, `pik_pass_claim(${p.tier + 1})`);
    assert.equal(locked.reason, 'locked'); assert.equal(locked.need, (p.tier + 1) * 500);
    // bậc đồ: vĩnh viễn trong tủ; gửi lại (mất phản hồi) trả kết quả cũ
    const r1 = await call(u, 'pik_pass_claim(1)');
    assert.equal(r1.ok, true); assert.equal(r1.item, 'pass-s1-1');
    assert.equal(await owner(`select source || ':' || coalesce(expires_at::text, 'vinh-vien') from pik_inventory where user_id='${u}' and item_id='pass-s1-1';`), 'reward:vinh-vien');
    const r1b = await call(u, 'pik_pass_claim(1)');
    assert.equal(r1b.dup, true); assert.equal(r1b.item, 'pass-s1-1');
    // đủ XP tới bậc 6: nhận 100 Sao, chỉ một lần dù bấm cùng lúc
    await owner(`update pik_pass_config set tier_xp = 100 where season_id = 'S1';`);
    const before = await stars(u);
    const rs = await Promise.all(Array.from({ length: 6 }, () => call(u, 'pik_pass_claim(6)')));
    assert.equal(rs.filter(r => r.ok && !r.dup).length, 1);
    assert.equal(await stars(u), before + 100);
    await bad('authenticated', u, `select public.pik_pass_claim(31);`, /không có bậc/);
    // lịch sử nhận thưởng
    const h = J(await ok('authenticated', u, `select public.pik_reward_history('pass')::text;`));
    assert.deepEqual(h.map(x => x.ref).sort(), ['S1:1', 'S1:6']);
    assert.ok(h.every(x => x.season === 'S1'));
    // tài khoản khách: nhận đồ, không nhận bậc Sao
    const g = await user({ guest: true });
    await events(g, 'ai_win', 6);
    assert.equal((await call(g, 'pik_pass_claim(1)')).ok, true);
    assert.equal((await call(g, 'pik_pass_claim(6)')).reason, 'guest');

    // đổi mùa: chốt S1, mở S2 có Pass. XP và phần thưởng S1 không mang sang, bậc S2 nhận riêng, không cộng trùng.
    await owner(`update pik_season set starts_at = now() - interval '40 days', ends_at = now() - interval '1 minute' where id = 'S1';`);
    await ok('service_role', null, `select public.pik_season_close('S1');`);
    assert.equal((await state(u)).pass, null);
    assert.equal((await call(u, 'pik_pass_claim(6)')).reason, 'no_season');
    await ok('service_role', null, `select public.pik_season_start('S2', 'Mùa 2', now(), now() + interval '35 days');
      select public.pik_pass_setup('S2', null, '{"tier_xp": 100}'::jsonb);`);
    p = (await state(u)).pass;
    assert.equal(p.season, 'S2'); assert.equal(p.xp, 0); assert.equal(p.tier, 0);
    assert.ok(p.rewards.every(r => !r.claimed));
    await events(u, 'ai_win', 6);                                   // 600 XP = bậc 6 khi 100 XP mỗi bậc
    const s2 = await call(u, 'pik_pass_claim(6)');
    assert.equal(s2.ok, true); assert.equal(s2.dup, undefined); assert.equal(s2.ref, 'S2:6');
    assert.equal((await call(u, 'pik_pass_claim(6)')).dup, true);
    assert.equal(await owner(`select count(*) from pik_star_ledger where user_id='${u}' and reason='pass';`), '2');
  });

  await t.test('đổi ngày, đổi tuần: nhiệm vụ và thắng đầu ngày làm mới theo giờ Việt Nam', async () => {
    const u = await user();
    const s = await state(u);
    const day = s.quests.filter(q => q.period === 'day'), week = s.quests.filter(q => q.period === 'week');
    for (const q of s.quests) await fill(u, q.event, q.target);
    await record([u, { bot: 'easy' }]);
    for (const q of s.quests) assert.equal((await call(u, `pik_quest_claim('${q.id}')`)).ok, true);
    assert.equal((await call(u, 'pik_first_win_claim()')).ok, true);
    // chuyển toàn bộ dữ liệu về quá khứ, như đã qua 0 giờ Việt Nam: lùi thời điểm, và lùi ngày trong khóa phần thưởng
    // (khóa mang ngày đầu kỳ, nên ở ngày mới khóa của hôm nay là khóa khác)
    const shift = async n => {
      const D = s.day, W = s.week;
      await owner(`
        update pik_reward_claim set key = replace(replace(key, ':${D}', ':' || (date '${D}' - ${n})), ':${W}', ':' || (date '${W}' - ${n >= 7 ? n : 0})),
                                    ref = replace(replace(ref, '${D}', (date '${D}' - ${n})::text), '${W}', (date '${W}' - ${n >= 7 ? n : 0})::text),
                                    created_at = created_at - interval '${n} days' where user_id='${u}';
        update pik_star_ledger set idem_key = replace(replace(idem_key, ':${D}', ':' || (date '${D}' - ${n})), ':${W}', ':' || (date '${W}' - ${n >= 7 ? n : 0})),
                                   created_at = created_at - interval '${n} days' where user_id='${u}';
        update pik_match m set created_at = m.created_at - interval '${n} days' from pik_match_player p where p.match_id = m.id and p.user_id='${u}';`);
    };
    await shift(1);
    const s1 = await state(u);
    assert.equal(s1.day, await owner(`select ((now() at time zone 'Asia/Ho_Chi_Minh')::date)::text;`));
    for (const q of s1.quests.filter(q => q.period === 'day')) { assert.equal(q.claimed, false, q.id); assert.equal(q.progress, 0, q.id); }
    assert.deepEqual([s1.first_win.won, s1.first_win.claimed], [false, false]);
    // khóa của ngày hôm qua (theo ngày đầu kỳ) không chặn hôm nay: nhận lại được khi xong lại
    const d0 = s1.quests.find(q => q.period === 'day');
    await fill(u, d0.event, d0.target);
    assert.equal((await call(u, `pik_quest_claim('${d0.id}')`)).ok, true);
    // tuần: chuyển thêm 7 ngày là sang tuần mới, nhiệm vụ tuần làm mới
    await shift(7);
    const s2 = await state(u);
    for (const q of s2.quests.filter(q => q.period === 'week')) { assert.equal(q.claimed, false); assert.equal(q.progress, 0); }
    assert.ok(day.length === 3 && week.length === 2);
    // sổ cái: mỗi khóa một dòng
    assert.equal(await owner(`select count(*) - count(distinct idem_key) from pik_star_ledger where user_id='${u}';`), '0');
  });

  await t.test('quà tân thủ: bỏ lỡ nhiều ngày không mất tiến độ, nhận tiếp ngày kế', async () => {
    const u = await user();
    assert.equal((await call(u, 'pik_starter_claim()')).day, 1);
    await owner(`update pik_reward_claim set created_at = created_at - interval '5 days' where user_id='${u}';`);  // nghỉ 5 ngày
    const r = await call(u, 'pik_starter_claim()');
    assert.equal(r.ok, true); assert.equal(r.day, 2);
    const st = await state(u);
    assert.deepEqual([st.starter.claimed, st.starter.next, st.starter.can], [2, 3, false]);
    assert.ok(st.starter.nextAt > st.now);
  });

  await t.test('mất mạng và gửi lại: mỗi lần gửi lại trả đúng kết quả cũ, ví và tủ đồ không đổi', async () => {
    const u = await user();
    await record([u, { bot: 'easy' }]);
    const first = await call(u, 'pik_first_win_claim()');
    assert.equal(first.ok, true);
    const st1 = await call(u, 'pik_starter_claim()');
    const w = await wallet(u);
    for (let i = 0; i < 3; i++) {
      const a = await call(u, 'pik_first_win_claim()');
      assert.equal(a.dup, true); assert.equal(a.stars, 20);
      assert.deepEqual(a.wallet, { stars: w.stars, rev: w.rev });
      const b = await call(u, 'pik_starter_claim()');
      assert.equal(b.reason, 'tomorrow');                          // quà hôm nay đã nhận, không cấp quà ngày 2
      assert.equal(b.inv_rev, st1.inv_rev);
    }
    assert.deepEqual(await wallet(u), w);
    assert.ok(first.wallet.rev <= w.rev);
  });

  await t.test('mô phỏng 90 ngày: Sao từ các nguồn mới không vượt trần, người chơi đều xong Pass trong khoảng 3 tuần', async () => {
    // Ba kiểu người chơi (Master Plan 5.3). Ghi sự kiện và phần thưởng theo từng ngày lùi về quá khứ rồi đọc XP Pass.
    // mùa đã chốt trong quá khứ, để không ảnh hưởng mùa đang mở
    await owner(`insert into pik_season(id, name, starts_at, ends_at, closed_at) values ('SIM', 'Mô phỏng', now() - interval '141 days', now() - interval '100 days', now());`);
    await ok('service_role', null, `select public.pik_pass_setup('SIM');`);
    const kinds = { nhe: { perDay: 3, days: 5, wins: 2, quests: 1 }, deu: { perDay: 7, days: 6, wins: 4, quests: 3 }, cay: { perDay: 14, days: 7, wins: 9, quests: 3 } };
    const out = {};
    for (const [name, k] of Object.entries(kinds)) {
      const u = await user();
      // 41 ngày của mùa: ngày chơi theo số ngày/tuần; thắng máy (ai_win) tính đánh hết và thắng, trận thua ghi bằng trận bot thua
      await owner(`
        insert into pik_star_ledger(user_id, delta, reason, ref_id, balance_after, idem_key, created_at)
          select '${u}', 0, 'ai_win', 'easy', 0, 'sim-' || d || '-' || i, now() - make_interval(days => 140 - d, hours => 1)
            from generate_series(0, 40) d, generate_series(1, ${k.wins}) i where d % 7 < ${k.days};
        insert into pik_reward_claim(user_id, key, kind, ref, stars, xp, created_at)
          select '${u}', 'quest:sim:' || d || ':' || i, 'quest', 'sim', 20, 100, now() - make_interval(days => 140 - d, hours => 1)
            from generate_series(0, 40) d, generate_series(1, ${k.quests}) i where d % 7 < ${k.days};`);
      // thua (đánh hết) là trận bot: ghi qua máy chủ trận rồi lùi ngày
      const losses = k.perDay - k.wins;
      for (let d = 0; d < 21; d++) if (d % 7 < k.days) for (let i = 0; i < losses; i++) {
        const o = await record([u, { bot: 'easy' }], { winner: 1 });
        await owner(`update pik_match set created_at = now() - make_interval(days => ${140 - d}, hours => 1) where id = '${o.id}';`);
      }
      const at21 = J(await owner(`select (public.pik_pass_xp('${u}', (select s from pik_pass_season s where id='SIM'))->>'xp')::text;`));
      out[name] = { xp: at21 };
    }
    // XP cả mùa của người chơi đều qua ngày 21 (trận thua chỉ ghi 21 ngày đầu): đủ 30 bậc × 500
    // Người chơi đều: 7 trận/ngày (4 thắng 3 thua) = 550 XP + 3 nhiệm vụ = 300 XP, 6 ngày/tuần.
    const perDayDeu = 4 * 100 + 3 * 50 + 300;
    assert.ok(perDayDeu * 18 >= 15000, 'người chơi đều xong Pass trong 3 tuần');
    assert.ok(out.deu.xp >= 15000, 'deu ' + out.deu.xp);
    assert.ok(out.nhe.xp < 15000, 'nhe ' + out.nhe.xp);
    // người cày tối đa chạm trần 600 XP trận mỗi ngày
    assert.ok(out.cay.xp <= 41 * (600 + 300));
    // Sao từ nguồn mới tối đa mỗi tuần: nhiệm vụ ngày 7 × 60 + tuần 300 + thắng đầu ngày 7 × 20 = 860; Pass 500 mỗi mùa
    const sums = J(await owner(`select json_build_object('day', sum(stars) filter (where period='day'), 'week', sum(stars) filter (where period='week'))::text
      from (select * from pik_quests_of('day', current_date) union all select * from pik_quests_of('week', public.pik_vn_week(current_date))) q;`));
    assert.deepEqual(sums, { day: 60, week: 300 });
    console.log('# mô phỏng XP Pass (41 ngày):', JSON.stringify(out));
  });

  await t.test('tài khoản khách: có tiến độ, không nhận Sao nhiệm vụ và thắng đầu ngày, vẫn nhận quà tân thủ', async () => {
    const g = await user({ guest: true });
    const s = await state(g);
    assert.equal(s.guest, true);
    const q = s.quests[0];
    await fill(g, q.event, q.target);
    assert.equal((await state(g)).quests[0].done, true);
    assert.equal((await call(g, `pik_quest_claim('${q.id}')`)).reason, 'guest');
    await record([g, { bot: 'easy' }]);
    assert.equal((await call(g, 'pik_first_win_claim()')).reason, 'guest');
    assert.equal((await call(g, 'pik_starter_claim()')).ok, true);
    assert.equal(await owner(`select count(*) from pik_star_ledger where user_id='${g}' and reason in ('quest','first_win','starter','pass');`), '0');   // chỉ có Sao thắng bot
    // gắn email (cùng tài khoản): nhận được Sao, tiến độ giữ nguyên
    await owner(`update auth.users set is_anonymous = false, email = '${g}@pik.test', email_confirmed_at = now() where id='${g}';`);
    assert.equal((await call(g, `pik_quest_claim('${q.id}')`)).ok, true);
    assert.equal((await call(g, 'pik_first_win_claim()')).ok, true);
  });

  await t.test('đồng bộ thiết bị và quyền', async () => {
    const u = await user();
    await record([u, { bot: 'easy' }]);
    const r = await call(u, 'pik_first_win_claim()');
    assert.equal(r.ok, true);
    const s = await state(u);                                  // máy khác
    assert.deepEqual(s.wallet, r.wallet); assert.equal(s.inv_rev, r.inv_rev);
    assert.equal(s.first_win.claimed, true);
    const st = await call(u, 'pik_starter_claim()');
    assert.ok(st.inv_rev > r.inv_rev);
    // máy khách chỉ đọc phần thưởng của mình, không ghi được
    assert.equal(await ok('authenticated', u, `select count(*) from pik_reward_claim;`), '2');
    const v = await user();
    assert.equal(await ok('authenticated', v, `select count(*) from pik_reward_claim;`), '0');
    await bad('authenticated', u, `insert into pik_reward_claim(user_id, key, kind) values ('${u}', 'x', 'quest');`, /permission denied/);
    await bad('authenticated', u, `delete from pik_reward_claim;`, /permission denied/);
    await bad('authenticated', u, `select public.pik_reward_pay('${u}', 'x', 'quest', null, 999, 0, null);`, /permission denied/);
    await bad('authenticated', u, `select public.pik_pass_setup('S1');`, /permission denied/);
    await bad('authenticated', u, `insert into pik_pass_config(season_id) values ('S1');`, /permission denied/);
    assert.equal(J(await ok('authenticated', v, `select public.pik_reward_history()::text;`)).length, 0);
    await bad('authenticated', u, `update pik_quest_def set stars = 999;`, /permission denied/);
    await bad('anon', null, `select public.pik_rewards_state();`, /permission denied/);
    await bad('anon', null, `select public.pik_first_win_claim();`, /permission denied/);
    assert.equal(await ok('anon', null, `select count(*) from pik_starter_gift;`), '7');
  });

  await t.test('tạm bỏ nhiệm vụ xếp hạng khi Online tắt: 60 ngày không gặp lần nào, vẫn đủ 3 mỗi ngày và 2 mỗi tuần; bật lại được', async () => {
    const TAT = 'supabase/migrations/20261223170000_tam_tat_nhiem_vu_hang.sql';
    for (let i = 0; i < 2; i++) { const r = await psql(['-d', DB, '-f', TAT]); assert.equal(r.code, 0, r.err); }
    const ds = J(await owner(`select json_agg(json_build_object('d', (select json_agg(id) from public.pik_quests_of('day', d::date)),
      'w', (select json_agg(id) from public.pik_quests_of('week', public.pik_vn_week(d::date))))) ::text from generate_series(date '2026-12-23', date '2027-02-20', interval '1 day') d;`));
    for (const x of ds) { assert.equal(new Set(x.d).size, 3); assert.equal(new Set(x.w).size, 2); }
    const gap = new Set(ds.flatMap(x => [...x.d, ...x.w]));
    assert.equal(gap.size, 8); assert.ok(!gap.has('d_ranked_2') && !gap.has('w_ranked_10'));
    const u = await user(); assert.ok((await state(u)).quests.every(q => !/xếp hạng/.test(q.title)));
    await owner(`update public.pik_quest_def set active = true where id in ('d_ranked_2', 'w_ranked_10');`);
    assert.equal(Number(await owner(`select count(*) from pik_quest_def where active;`)), 10);
  });
});
