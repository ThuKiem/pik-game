// Kiểm bán theo mùa (20261224210000_ban_theo_mua.sql) trên Postgres thật. Thiếu PGHOST thì chỉ so SQL với site/do-mua.mjs.
// Chạy: PGHOST=localhost PGUSER=postgres PGPASSWORD=postgres node --test supabase/test/ban-theo-mua.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { catalog, quote, DAY } from '../../site/shop-catalog.mjs';
import { gearCatalog } from '../../site/gia-trang-bi.mjs';
import { seasons, seasonCatalog, seasonGifts } from '../../site/do-mua.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const MOI = ['supabase/migrations/20261224210000_ban_theo_mua.sql', 'supabase/migrations/20261225090000_dong_va_tet.sql', 'supabase/migrations/20261225120000_bon_mua_2027.sql', 'supabase/migrations/20261226080000_bo_suong_nui_du_mon.sql', 'supabase/migrations/20261226210000_bo_canh_mai_du_mon.sql', 'supabase/migrations/20261226220000_mo_ban_som_mua_dong.sql', 'supabase/migrations/20261227020000_mo_ban_som_tet.sql'];
const FILES = ['supabase/test/gia-supabase.sql', 'supabase/tai-khoan.sql',
  ...'20261215100000_vi_sao_may_chu 20261215120000_xep_hang_mmr 20261215140000_ve_vao_tran 20261216100000_mua_xep_hang_sao 20261217100000_cua_hang 20261224080000_bo_phu_kien 20261224110000_bo_song 20261224150000_gia_trang_bi'
    .split(' ').map(f => `supabase/migrations/${f}.sql`), ...MOI];
const DB = 'pik_theo_mua_test_' + process.pid, skip = !process.env.PGHOST && 'đặt PGHOST để chạy kiểm thử cơ sở dữ liệu';

test('SQL và site/do-mua.mjs cùng tên, giá, ngày, món tặng', () => {
  const sql = MOI.map(f => readFileSync(path.join(ROOT, f), 'utf8')).join('\n'), gio = ms => new Date(ms + 7 * 3600e3).toISOString().slice(0, 16).replace('T', ' ') + '+07';
  for (const s of seasons) assert.ok(sql.includes(`('${s.id}', '${s.name}', '${gio(s.from)}', ${s.to == null ? 'null' : `'${gio(s.to)}'`}, ${s.target}, '${s.gift}')`), s.id);
  for (const i of seasonCatalog) assert.ok(sql.includes(`('${i.id}', '${i.name}', '${i.group}', ${i.tab}, null, ${i.week}, ${i.month}, ${i.buy}, '${i.season}', false)`), i.id);
  for (const i of seasonGifts) assert.ok(sql.includes(`('${i.id}', '${i.name}', '${i.group}', 'event')`), i.id);
});

function psql(args, input) {
  return new Promise(res => {
    const p = spawn('psql', ['-X', '-q', '-At', '-v', 'ON_ERROR_STOP=1', ...args], { cwd: ROOT }); let out = '', err = '';
    p.stdout.on('data', d => out += d); p.stderr.on('data', d => err += d); p.on('close', code => res({ code, out: out.trim(), err: err.trim() })); p.stdin.end(input);
  });
}
const as = (role, uid, sql) => psql(['-d', DB, '-f', '-'], `begin;\n${role === 'owner' ? '' : `set local role ${role};\n` + (uid ? `set local request.jwt.claims = '{"sub":"${uid}","role":"${role}"}';\n` : '')}${sql.trim().replace(/;?$/, ';')}\ncommit;\n`);
async function ok(role, uid, sql) { const r = await as(role, uid, sql); assert.equal(r.code, 0, r.err); return r.out; }
async function bad(role, uid, sql, re) { const r = await as(role, uid, sql); assert.notEqual(r.code, 0, 'phải bị từ chối: ' + sql); if (re) assert.match(r.err, re); }
const J = s => JSON.parse(s.split('\n').pop()), owner = sql => ok('owner', null, sql), key = () => randomUUID().replaceAll('-', '');
const state = uid => ok('authenticated', uid, `select public.pik_shop_state()::text;`).then(J);
const buy = (uid, item, term, k = key()) => ok('authenticated', uid, `select public.pik_shop_buy('${item}', '${term}', '${k}')::text;`).then(J);
const claim = (uid, ev) => ok('authenticated', uid, `select public.pik_event_claim('${ev}')::text;`).then(J);
async function user(n = 0) {
  const id = randomUUID(); await owner(`insert into auth.users(id, email, email_confirmed_at) values ('${id}', '${id}@pik.test', now());`);
  await owner(`select public.pik_wallet_ensure('${id}'); ${n ? `select public.pik_star_apply('${id}', ${n}, 'admin', 'thu', '${key()}');` : ''}`); return id;
}
/** Ghi n trận thắng, cách đây `truoc` ngày (ghi trận cũ trước, trận mới sau). */
const thang = (uid, n, truoc = 0, reason = 'ai_win') => owner(Array.from({ length: n }, () => `select public.pik_star_apply('${uid}', 1, '${reason}', 'mid', '${key()}');`).join('\n') +
  (truoc ? `update pik_star_ledger set created_at = now() - make_interval(secs => ${truoc * 86400}) where user_id='${uid}' and reason='${reason}' and created_at > now() - interval '1 minute';` : ''));
/** Dời mùa so với bây giờ (ngày). */
const mua = (id, tu, den) => owner(`update pik_event set starts_at = now() + make_interval(secs => ${tu * 86400}), ends_at = now() + make_interval(secs => ${den * 86400}) where id='${id}';`);
const [GS, NM] = seasons.map(s => s.id);

test('bán theo mùa trên máy chủ', { skip }, async t => {
  await psql(['-d', 'postgres', '-c', `drop database if exists ${DB}`]);
  assert.equal((await psql(['-d', 'postgres', '-c', `create database ${DB}`])).code, 0);
  t.after(() => psql(['-d', 'postgres', '-c', `drop database if exists ${DB} with (force)`]));
  for (const f of [...FILES, ...MOI, ...MOI]) { const r = await psql(['-d', DB, '-f', f]); assert.equal(r.code, 0, f + ': ' + r.err); }

  await t.test('không có ngày đóng: mười năm sau vẫn bán, vẫn đếm trận, vẫn nhận quà', async () => {
    assert.equal(await owner(`select count(*)::text from pik_event where ends_at is null;`), String(seasons.length));
    await owner(`update pik_event set starts_at = now() - interval '10 years';`);
    const u = await user(9000), i = seasonCatalog[0], s = await state(u); assert.ok(s.seasons.every(x => x.open && x.endsAt === null && x.items.length === seasonCatalog.filter(i => i.season === x.id).length));
    assert.equal((await buy(u, i.id, 'week')).ok, true); await thang(u, 5, 3000); assert.equal((await claim(u, GS)).ok, true);
  });
  for (const s of seasons) await mua(s.id, -3, 10);

  await t.test('mùa chưa tới ngày: không hiện trên Cửa hàng, không mua được', async () => {
    const x = seasons.at(-1), i = seasonCatalog.find(i => i.season === x.id), u = await user(9000); await mua(x.id, 2, 10);
    assert.deepEqual((await state(u)).seasons.map(s => s.id).sort(), seasons.slice(0, -1).map(s => s.id).sort()); assert.equal((await buy(u, i.id, 'week')).reason, 'season');
    await mua(x.id, -3, 10); assert.equal((await buy(u, i.id, 'week')).ok, true);
  });

  await t.test('bản game cũ vẫn thấy đúng 30 món và 20 món; mùa nằm ở khóa riêng', async () => {
    const s = await state(await user());
    assert.deepEqual(s.catalog.map(i => i.id), catalog.map(i => i.id)); assert.equal(s.gear.length, gearCatalog.length);
    assert.ok(!s.gear.some(i => seasonCatalog.some(x => x.id === i.id)));
    assert.deepEqual(s.seasons.map(x => [x.id, x.open, x.target, x.progress, x.claimed, x.gift.id]).sort((a, b) => a[0] < b[0] ? -1 : 1), seasons.map(x => [x.id, true, 5, 0, false, x.gift]).sort((a, b) => a[0] < b[0] ? -1 : 1));
    for (const x of s.seasons) assert.deepEqual(x.items.map(({ id, name, group, tab, week, month, buy }) => ({ id, name, group, tab, week, month, buy })),
      seasonCatalog.filter(i => i.season === x.id).map(({ id, name, group, tab, week, month, buy }) => ({ id, name, group, tab, week, month, buy })));
    for (let d = 0; d < 40; d++) assert.ok(!J(await owner(`select public.pik_shop_deals(current_date + ${d})::text;`)).ids.some(i => seasonCatalog.some(x => x.id === i)));
  });

  await t.test('trong mùa: báo giá, thuê, mua đứt như món thường, khớp quote()', async () => {
    const u = await user(9000), i = seasonCatalog[0];
    const q = J(await ok('authenticated', u, `select public.pik_shop_quote('${i.id}', 'month')::text;`)), m = quote(i, 'month', Date.now(), [], {});
    assert.deepEqual([q.cost, q.left, q.discount], [m.cost, m.left, 0]);
    const a = await buy(u, i.id, 'week'); assert.deepEqual([a.ok, a.cost, a.permanent], [true, i.week, false]);
    const b = await buy(u, i.id, 'buy'); assert.deepEqual([b.ok, b.cost, b.permanent, b.wallet.stars], [true, i.buy - i.week, true, 9000 - i.buy]);
  });

  await t.test('ngoài mùa: không báo giá, không bán, không trừ Sao; đồ đang thuê và tiền đã trả còn nguyên', async () => {
    const u = await user(9000), i = seasonCatalog.find(x => x.season === GS && x.group === 'Vợt'), k = key(); await buy(u, i.id, 'week', k);
    for (const [tu, den] of [[1, 5], [-5, -1]]) {
      await mua(GS, tu, den); const r = await buy(u, i.id, 'month');
      assert.deepEqual([r.ok, r.reason, r.wallet.stars], [false, 'season', 9000 - i.week]);
      await bad('authenticated', u, `select public.pik_shop_quote('${i.id}', 'week');`, /hết mùa bán/);
    }
    assert.equal((await buy(u, i.id, 'week', k)).dup, true); // mất mạng rồi gửi lại sau khi mùa đóng: trả kết quả cũ
    const e = (await state(u)).inventory.find(x => x.id === i.id); assert.deepEqual([e.active, e.rentPaid], [true, i.week]);
    await mua(GS, -3, 10); assert.equal((await buy(u, i.id, 'buy')).cost, i.buy - i.week); // mùa sau bán lại: tiền thuê vẫn được trừ
    assert.equal((await buy(u, catalog[0].id, 'week')).ok, true);
  });

  await t.test('món tặng: đủ 5 trận thắng trong mùa, một người một lần, bấm cùng lúc không cấp trùng', async () => {
    const u = await user(); await thang(u, 3, 5); await thang(u, 4); // ba trận trước mùa không tính
    let r = await claim(u, GS); assert.deepEqual([r.ok, r.reason, r.progress, r.target], [false, 'not_done', 4, 5]);
    await thang(u, 1, 0, 'daily'); assert.equal((await claim(u, GS)).ok, false); // thưởng ngày không phải trận thắng
    await thang(u, 1); const nhieu = await Promise.all(Array.from({ length: 6 }, () => claim(u, GS)));
    assert.ok(nhieu.every(x => x.ok && x.item === seasons[0].gift && x.entry.permanent)); assert.equal(nhieu.filter(x => !x.dup).length, 1);
    const s = await state(u); assert.equal(s.inventory.filter(x => x.id === seasons[0].gift).length, 1); assert.equal(s.inventory[0].source, 'event');
    assert.equal(s.seasons.find(x => x.id === GS).claimed, true); assert.equal(s.seasons.find(x => x.id === NM).claimed, false); assert.equal(s.seasons.find(x => x.id === NM).progress, 5);
    assert.equal((await claim(u, NM)).item, seasons[1].gift);
  });

  await t.test('nhận muộn tới 7 ngày sau khi mùa đóng, sau đó đóng hẳn; trận thắng sau mùa không tính', async () => {
    const a = await user(), b = await user(), c = await user(); await thang(a, 5, 2); await thang(b, 5, 9); await thang(c, 5);
    await mua(GS, -6, -1); const s = (await state(a)).seasons.find(x => x.id === GS); assert.deepEqual([s.open, s.items, s.progress], [false, [], 5]);
    assert.equal((await claim(a, GS)).ok, true); assert.equal((await claim(c, GS)).reason, 'not_done');
    await mua(GS, -12, -8); assert.equal((await claim(b, GS)).reason, 'closed'); assert.ok(!(await state(b)).seasons.some(x => x.id === GS));
    assert.equal((await claim(a, GS)).dup, true); await mua(GS, -3, 10);
  });

  await t.test('quyền: không đăng nhập, mã lạ, tự ghi bảng hay gọi hàm nội bộ đều bị chặn', async () => {
    const u = await user();
    await bad('authenticated', u, `select public.pik_event_claim('khong-co');`, /không có mùa/);
    await bad('anon', null, `select public.pik_event_claim('${GS}');`, /permission denied/);
    for (const q of [`insert into pik_event_claim(user_id, event_id, item_id) values ('${u}', '${GS}', 'vo-tuan-loc')`, `update pik_event set target = 1`,
      `select public.pik_event_state('${u}', now())`, `select public.pik_event_wins('${u}', e) from pik_event e`]) await bad('authenticated', u, q, /permission denied/);
    assert.equal(await ok('anon', null, `select count(*)::text from pik_event;`), String(seasons.length));
  });
});
