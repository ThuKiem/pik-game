// Kiểm cửa hàng Sao trên máy chủ (20261217100000_cua_hang.sql) trên Postgres thật.
// Cần psql và một Postgres trống; đặt biến như psql (PGHOST, PGPORT, PGUSER, PGPASSWORD). Thiếu PGHOST thì bỏ qua.
// Chạy: PGHOST=localhost PGUSER=postgres PGPASSWORD=postgres node --test supabase/test/cua-hang.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { catalog, dailyIds, quote, DAY } from '../../site/shop-catalog.mjs';
import { gearCatalog } from '../../site/gia-trang-bi.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const FILES = [
  'supabase/test/gia-supabase.sql', 'supabase/tai-khoan.sql',
  'supabase/migrations/20261215100000_vi_sao_may_chu.sql', 'supabase/migrations/20261215120000_xep_hang_mmr.sql',
  'supabase/migrations/20261215140000_ve_vao_tran.sql', 'supabase/migrations/20261216100000_mua_xep_hang_sao.sql',
  'supabase/migrations/20261217100000_cua_hang.sql',
  'supabase/migrations/20261224080000_bo_phu_kien.sql', 'supabase/migrations/20261224110000_bo_song.sql',
  'supabase/migrations/20261224150000_gia_trang_bi.sql', 'supabase/migrations/20261224210000_ban_theo_mua.sql', 'supabase/migrations/20261225090000_dong_va_tet.sql',
];
const DB = 'pik_cua_hang_test_' + process.pid;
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

async function user(starting = 0) {
  const id = randomUUID();
  await owner(`insert into auth.users(id, email, email_confirmed_at) values ('${id}', '${id}@pik.test', now());`);
  if (starting) await give(id, starting);
  return id;
}
const give = (uid, n) => owner(`select public.pik_wallet_ensure('${uid}'); select public.pik_star_apply('${uid}', ${n}, 'admin', 'thu', '${key()}');`);
const stars = uid => owner(`select stars from pik_wallet where user_id='${uid}';`).then(Number);
const state = uid => ok('authenticated', uid, `select public.pik_shop_state()::text;`).then(J);
const buy = (uid, item, term, k = key(), max = null) =>
  ok('authenticated', uid, `select public.pik_shop_buy(${lit(item)}, ${lit(term)}, ${lit(k)}, ${max === null ? 'null' : max})::text;`).then(J);
const grant = (uid, item, source, k) =>
  ok('service_role', null, `select public.pik_inventory_grant('${uid}', ${lit(item)}, ${lit(source)}, ${lit(k)})::text;`).then(J);
const row = (uid, item) => owner(`select coalesce((select row_to_json(i)::text from pik_inventory i where user_id='${uid}' and item_id=${lit(item)}), 'null');`).then(J);
const spent = uid => owner(`select coalesce(-sum(delta), 0) from pik_star_ledger where user_id='${uid}' and reason in ('shop_rent','shop_buy');`).then(Number);
/** Dời hạn của món về quá khứ / tương lai, như thời gian đã trôi qua. */
const setExpiry = (uid, item, days) =>
  owner(`update pik_inventory set expires_at = now() + make_interval(secs => ${days} * 86400) where user_id='${uid}' and item_id=${lit(item)};`);

test('cửa hàng Sao trên máy chủ', { skip }, async t => {
  await psql(['-d', 'postgres', '-c', `drop database if exists ${DB}`]);
  const c = await psql(['-d', 'postgres', '-c', `create database ${DB}`]);
  assert.equal(c.code, 0, c.err);
  t.after(() => psql(['-d', 'postgres', '-c', `drop database if exists ${DB} with (force)`]));
  for (const f of [...FILES, ...FILES.slice(2)]) {         // chạy migration hai lần: phải chạy lại được
    const r = await psql(['-d', DB, '-f', f]);
    assert.equal(r.code, 0, f + ': ' + r.err);
  }

  // Ưu đãi hôm nay theo máy chủ; chọn món ngoài ưu đãi để giá tròn, món trong ưu đãi để kiểm 20%.
  const probe = await user();
  const today = (await state(probe)).deals;
  const plain = catalog.filter(x => !today.ids.includes(x.id));
  const neon = plain.find(x => x.group === 'Trang phục');
  const racket = plain.find(x => x.group === 'Vợt');
  const shoe = plain.find(x => x.group === 'Giày');
  const hat = plain.find(x => x.group === 'Phụ kiện');
  const deal = catalog.find(x => x.id === today.ids[0]);

  await t.test('đúng 30 món của shop-catalog.mjs và 20 món của gia-trang-bi.mjs, không có cột chỉ số', async () => {
    const rows = J(await owner(`select json_agg(json_build_object('id', item_id, 'name', name, 'group', grp, 'tab', tab,
      'week', price_7d, 'month', price_30d, 'buy', price_buy) order by ord nulls last, item_id)::text from pik_shop_catalog where active and season_id is null;`));
    const theoMa = [...gearCatalog].sort((a, b) => a.id < b.id ? -1 : 1), ban = [...catalog, ...theoMa];
    assert.equal(gearCatalog.length, 20);
    assert.deepEqual(rows, ban.map(i => ({ ...i })).map(({ id, name, group, tab, week, month, buy }) => ({ id, name, group, tab, week, month, buy })));
    const cols = (await owner(`select string_agg(column_name, ',') from information_schema.columns where table_name='pik_shop_catalog';`)).split(',');
    for (const col of cols) assert.doesNotMatch(col, /stat|power|speed|reach|luc|toc/);
    const s = await state(probe);
    const cot = ({ id, name, group, tab, week, month, buy }) => ({ id, name, group, tab, week, month, buy });
    assert.deepEqual(s.catalog, catalog.map(cot)); // bản game cũ vẫn thấy đúng 30 món
    assert.deepEqual(s.gear, theoMa.map(cot));
    assert.deepEqual(s.renew, { pct: 10, beforeDays: 3, afterDays: 7 });
    assert.equal(s.maxDays, 60);
  });

  await t.test('ưu đãi ngày giống dailyIds() trong 90 ngày, đổi lúc 0 giờ Việt Nam', async () => {
    const start = Date.parse('2026-12-16T00:00:00+07:00');
    const got = J(await owner(`select json_agg(public.pik_shop_deals(d::date)->'ids' order by d)::text
      from generate_series(date '2026-12-16', date '2026-12-16' + 89, interval '1 day') d;`));
    for (let i = 0; i < 90; i++) assert.deepEqual(got[i], dailyIds(start + i * DAY), 'ngày ' + i);
    // 23:59 và 0:00 giờ Việt Nam thuộc hai ngày khác nhau
    assert.equal(await owner(`select public.pik_vn_day('2026-12-16 16:59:59+00')::text || ' ' || public.pik_vn_day('2026-12-16 17:00:00+00')::text;`),
      '2026-12-16 2026-12-17');
    const s = await state(probe);
    assert.deepEqual(s.deals.ids, dailyIds(s.now));
    assert.equal(s.deals.pct, 20);
    assert.ok(s.deals.endsAt > s.now && s.deals.endsAt - s.now <= DAY);
    // đặt tay ưu đãi một ngày thì dùng danh sách đặt tay
    await owner(`insert into pik_shop_rotation(day, item_ids, discount_pct) values ('2030-01-01', array['pock','vet-lua'], 30);`);
    assert.deepEqual(J(await owner(`select public.pik_shop_deals('2030-01-01')::text;`)), { ids: ['pock', 'vet-lua'], pct: 30 });
    await owner(`delete from pik_shop_rotation;`);
  });

  await t.test('trang bị chuyển từ Tủ đồ: thuê, gia hạn, mua đứt theo giá mới; đường mua cũ đã khóa, đồ đã mua còn nguyên', async () => {
    const u = await user(5000), g = gearCatalog.find(x => x.id === 'bang-tay');
    // người đã đổi theo giá cũ: sổ cái giữ quyền
    await owner(`select public.pik_star_apply('${u}', -15, 'buy_item', 'vo-song', 'buy:item:vo-song');`);
    for (const id of ['bang-tay', 'vot-carbon', 'kinh-lua', 'ao-doi', 'bong-sang'])
      await bad('authenticated', u, `select public.pik_star_spend('item', '${id}');`, /không có món này/);
    assert.deepEqual((await state(u)).legacy.item, ['vo-song']);
    let r = await buy(u, g.id, 'week');
    assert.deepEqual([r.ok, r.cost, r.permanent, r.discount], [true, 180, false, 0]);
    assert.equal(await stars(u), 5000 - 15 - 180);
    await setExpiry(u, g.id, 2); r = await buy(u, g.id, 'week');
    assert.deepEqual([r.cost, r.discount], [162, 10]);          // gia hạn đúng lúc giảm 10%
    r = await buy(u, g.id, 'buy');
    assert.deepEqual([r.cost, r.permanent], [1500 - 180 - 162, true]); // tiền thuê trừ vào giá mua đứt
    for (let d = 0; d < 30; d++) assert.ok(!J(await owner(`select public.pik_shop_deals(current_date + ${d})::text;`)).ids.some(i => gearCatalog.some(x => x.id === i)));
  });

  await t.test('báo giá máy chủ khớp quote() của shop-catalog.mjs', async () => {
    const at = Date.parse('2026-12-16T10:00:00+07:00');
    const deals = dailyIds(at);
    const items = [catalog.find(x => deals.includes(x.id)), ...catalog.filter(x => !deals.includes(x.id)).slice(0, 3)];
    const cases = [];
    for (const item of items) for (const term of ['week', 'month', 'buy'])
      for (const exp of [null, -9, -8, -7, -1, 0, 2.5, 3, 4, 29, 31, 55])
        for (const paid of [0, 350, 1000, 2000, 2940, item.buy]) cases.push({ item: item.id, term, exp, paid });
    const sqlCases = JSON.stringify(cases.map(x => ({ ...x, expMs: x.exp === null ? null : at + x.exp * DAY })));
    const got = J(await owner(`select json_agg(public.pik_shop_quote_of(c,
        case when (k->>'expMs') is null and (k->>'paid')::int = 0 then null::pik_inventory
             else row(gen_random_uuid(), c.item_id, 'purchase', now(),
                      case when k->>'expMs' is null then now() else to_timestamp((k->>'expMs')::numeric / 1000) end,
                      (k->>'paid')::int, null, null, now())::pik_inventory end,
        k->>'term', to_timestamp(${at} / 1000.0)) order by n)::text
      from jsonb_array_elements(${lit(sqlCases)}::jsonb) with ordinality e(k, n)
      join pik_shop_catalog c on c.item_id = k->>'item';`));
    assert.equal(got.length, cases.length);
    let compared = 0;
    cases.forEach((k, i) => {
      const item = catalog.find(x => x.id === k.item);
      // Dòng tủ đồ có rent_paid mà không có hạn ở máy chủ chỉ xảy ra khi đã vĩnh viễn; mjs coi expiresAt null là chưa thuê.
      if (k.exp === null && k.paid > 0) return;
      const want = quote(item, k.term, at, deals, k.exp === null ? {} : { expiresAt: at + k.exp * DAY, rentPaid: k.paid });
      const g = got[i];
      if (want === null) { assert.equal(g.owned, true, JSON.stringify(k)); return; }
      const msg = JSON.stringify({ k, want, g });
      assert.equal(g.cost, want.cost, msg);
      assert.equal(g.discount, want.discount, msg);
      assert.equal(g.permanent, want.permanent, msg);
      assert.equal(g.expiresAt, want.expiresAt, msg);
      assert.equal(g.blocked, want.blocked, msg);
      assert.equal(g.left, want.left, msg);
      compared++;
    });
    assert.ok(compared > 600, 'so được ' + compared + ' trường hợp');
  });

  await t.test('thuê 7 ngày, gia hạn 30 ngày cộng dồn, chặn quá 60 ngày, sổ cái và tủ đồ', async () => {
    const u = await user(5000);
    const t0 = Date.now();
    const r1 = await buy(u, neon.id, 'week');
    assert.equal(r1.ok, true); assert.equal(r1.cost, 350); assert.equal(r1.discount, 0);
    assert.equal(r1.permanent, false); assert.equal(r1.rentPaid, 350); assert.equal(r1.left, 2650);
    assert.ok(Math.abs(r1.expiresAt - (t0 + 7 * DAY)) < 60000);
    assert.deepEqual(r1.wallet, { stars: 4650, rev: 2 });
    assert.equal(r1.inv_rev, 1);
    assert.equal(r1.entry.active, true); assert.equal(r1.entry.source, 'purchase');
    // gia hạn khi còn 7 ngày (chưa tới 3 ngày cuối): giá thường, hạn cộng dồn
    const r2 = await buy(u, neon.id, 'month');
    assert.equal(r2.cost, 1000); assert.equal(r2.discount, 0);
    assert.equal(r2.expiresAt, r1.expiresAt + 30 * DAY);
    assert.equal(r2.rentPaid, 1350);
    // thêm 30 ngày nữa là 67 ngày: chặn, không trừ
    const r3 = await buy(u, neon.id, 'month');
    assert.equal(r3.ok, false); assert.equal(r3.reason, 'too_long'); assert.equal(r3.quote.blocked, true);
    assert.equal(await stars(u), 3650);
    assert.equal((await row(u, neon.id)).rent_paid, 1350);
    // sổ cái: hai dòng shop_rent, số dư sau mỗi dòng khớp
    const led = J(await owner(`select json_agg(json_build_object('d', delta, 'r', reason, 'ref', ref_id, 'b', balance_after) order by id)::text
      from pik_star_ledger where user_id='${u}' and reason like 'shop%';`));
    assert.deepEqual(led, [{ d: -350, r: 'shop_rent', ref: neon.id + ':week', b: 4650 }, { d: -1000, r: 'shop_rent', ref: neon.id + ':month', b: 3650 }]);
    assert.equal(J(await owner(`select count(*)::text from pik_shop_order where user_id='${u}';`)), 2);
  });

  await t.test('giảm 10% khi gia hạn đúng lúc, 20% ưu đãi ngày, không cộng dồn', async () => {
    const u = await user(20000);
    await buy(u, racket.id, 'week');
    for (const [days, want] of [[2.5, 630], [-6.5, 630], [-7.5, 700], [3.5, 700]]) {
      await setExpiry(u, racket.id, days);
      const before = (await row(u, racket.id)).expires_at;
      const r = await buy(u, racket.id, 'month');
      assert.equal(r.cost, want, 'còn ' + days + ' ngày');
      assert.equal(r.discount, want === 630 ? 10 : 0);
      const base = Math.max(Date.now(), Date.parse(before));
      assert.ok(Math.abs(r.expiresAt - (base + 30 * DAY)) < 60000);
      await owner(`update pik_inventory set rent_paid = 250 where user_id='${u}' and item_id='${racket.id}';`);
    }
    // món ưu đãi: 20% dù đang trong 3 ngày cuối, không thành 30%
    await buy(u, deal.id, 'week');
    await setExpiry(u, deal.id, 1);
    const d = await buy(u, deal.id, 'month');
    assert.equal(d.discount, 20); assert.equal(d.cost, Math.round(deal.month * 0.8));
    // mua đứt món ưu đãi: giảm trước rồi trừ tiền thuê đã trả
    const paid = (await row(u, deal.id)).rent_paid;
    const b = await buy(u, deal.id, 'buy');
    assert.equal(b.cost, Math.round(deal.buy * 0.8) - paid);
    assert.equal(b.permanent, true); assert.equal(b.expiresAt, null); assert.equal(b.entry.source, 'buyout');
  });

  await t.test('cộng dồn Sao thuê thành vĩnh viễn; hết hạn giữ tiến độ; mua đứt phần còn thiếu', async () => {
    const u = await user(10000);
    // ba lần thuê 30 ngày, mỗi lần sau khi đã hết hạn quá 7 ngày (giá đầy đủ)
    for (let i = 0; i < 3; i++) {
      if (i) await setExpiry(u, neon.id, -10);
      const r = await buy(u, neon.id, 'month');
      assert.equal(r.cost, 1000);
      assert.equal(r.permanent, i === 2, 'lần ' + (i + 1));
    }
    const rw = await row(u, neon.id);
    assert.equal(rw.source, 'buyout'); assert.equal(rw.expires_at, null); assert.equal(rw.rent_paid, 3000);
    assert.equal((await buy(u, neon.id, 'week')).reason, 'owned');
    assert.equal((await buy(u, neon.id, 'buy')).reason, 'owned');
    assert.equal(await stars(u), 7000);

    // hết hạn: tủ đồ vẫn giữ món, không hiệu lực, giữ Sao đã trả và số còn thiếu
    await buy(u, shoe.id, 'month');
    await setExpiry(u, shoe.id, -20);
    const s = await state(u);
    const e = s.inventory.find(x => x.id === shoe.id);
    assert.equal(e.active, false); assert.equal(e.permanent, false);
    assert.equal(e.rentPaid, 600); assert.equal(e.left, 1200);
    assert.equal(await ok('service_role', null, `select public.pik_inventory_active('${u}', '${shoe.id}');`), 'f');
    assert.equal(await ok('service_role', null, `select public.pik_inventory_active('${u}', '${neon.id}');`), 't');
    // mua đứt: chỉ trả phần còn thiếu
    const b = await buy(u, shoe.id, 'buy');
    assert.equal(b.cost, 1200); assert.equal(b.permanent, true);
    assert.equal((await row(u, shoe.id)).rent_paid, 1800);
    // lần thuê cuối chỉ trả phần còn thiếu khi ít hơn giá thuê
    await owner(`insert into pik_inventory(user_id, item_id, source, expires_at, rent_paid) values ('${u}', '${hat.id}', 'purchase', now() - interval '30 days', ${hat.buy - 60});`);
    const last = await buy(u, hat.id, 'month');
    assert.equal(last.cost, 60); assert.equal(last.permanent, true);
  });

  await t.test('thiếu Sao: không trừ, không ghi tủ đồ, báo số còn thiếu', async () => {
    const u = await user(300);
    const r = await buy(u, neon.id, 'week');
    assert.equal(r.ok, false); assert.equal(r.reason, 'short'); assert.equal(r.need, 50);
    assert.deepEqual(r.wallet, { stars: 300, rev: 1 });
    assert.equal(await row(u, neon.id), null);
    assert.equal(await spent(u), 0);
    // chưa có ví: tự tạo từ 0, báo thiếu
    const u2 = await user();
    const r2 = await buy(u2, hat.id, 'week');
    assert.equal(r2.reason, 'short'); assert.equal(r2.need, hat.week);
    // giá đổi so với lúc máy khách hiện (qua 0 giờ, hết ưu đãi): không trừ
    const r3 = await buy(u, hat.id, 'week', key(), hat.week - 1);
    assert.equal(r3.ok, false); assert.equal(r3.reason, 'price_changed'); assert.equal(r3.quote.cost, hat.week);
    assert.equal(await stars(u), 300);
    // tham số sai
    await bad('authenticated', u, `select public.pik_shop_buy('khong-co', 'week', '${key()}');`, /không có món này/);
    await bad('authenticated', u, `select public.pik_shop_buy('${hat.id}', 'year', '${key()}');`, /thời hạn/);
    await bad('authenticated', u, `select public.pik_shop_buy('${hat.id}', 'week', 'ngan');`, /khóa đơn/);
    await owner(`update pik_shop_catalog set active=false where item_id='${hat.id}';`);
    await bad('authenticated', u, `select public.pik_shop_buy('${hat.id}', 'week', '${key()}');`, /không có món này/);
    await owner(`update pik_shop_catalog set active=true where item_id='${hat.id}';`);
  });

  await t.test('mua trùng: gửi lại cùng khóa chỉ trừ một lần, kể cả gửi cùng lúc', async () => {
    const u = await user(2000);
    const k = key();
    const r1 = await buy(u, racket.id, 'week', k);
    const r2 = await buy(u, racket.id, 'week', k);
    assert.equal(r2.dup, true); assert.equal(r2.cost, r1.cost); assert.equal(r2.expiresAt, r1.expiresAt);
    assert.equal(await stars(u), 1750);
    // gia hạn bằng khóa khác, rồi gửi lại khóa cũ (máy khách thử lại muộn): entry là dòng hiện tại đi cùng inv_rev hiện tại
    const r3 = await buy(u, racket.id, 'month');
    const late = await buy(u, racket.id, 'week', k);
    assert.equal(late.dup, true); assert.equal(late.inv_rev, r3.inv_rev);
    assert.deepEqual(late.entry, r3.entry);
    assert.equal(await stars(u), 1750 - racket.month);
    await owner(`update pik_wallet set stars = stars + ${racket.month} where user_id='${u}';`);
    await bad('authenticated', u, `select public.pik_shop_buy('${neon.id}', 'week', '${k}');`, /khóa đơn đã dùng/);
    // 10 lần cùng khóa cùng lúc
    const k2 = key();
    const rs = await Promise.all(Array.from({ length: 10 }, () => buy(u, shoe.id, 'week', k2)));
    assert.equal(rs.filter(r => r.ok && !r.dup).length, 1);
    assert.ok(rs.every(r => r.ok && r.cost === shoe.week && r.expiresAt === rs[0].expiresAt));
    assert.equal(await stars(u), 1550);
    assert.equal((await row(u, shoe.id)).rent_paid, shoe.week);
  });

  await t.test('giao dịch đồng thời: không âm ví, không quá 60 ngày, sổ cái khớp tủ đồ', async () => {
    // 12 lần thuê 7 ngày khác khóa cùng lúc, đủ Sao cho 5 lần: chỉ tối đa 8 lần lọt (60 ngày), và không âm
    const u = await user(neon.week * 5);
    const rs = await Promise.all(Array.from({ length: 12 }, () => buy(u, neon.id, 'week')));
    const okN = rs.filter(r => r.ok).length;
    assert.equal(okN, 5);
    assert.ok(rs.filter(r => !r.ok).every(r => r.reason === 'short'));
    assert.equal(await stars(u), 0);
    const rw = await row(u, neon.id);
    assert.equal(rw.rent_paid, neon.week * 5);
    const days = (Date.parse(rw.expires_at) - Date.now()) / DAY;
    assert.ok(days > 34.9 && days <= 35, 'hạn ' + days);
    // rev ví và inv_rev tăng đúng một mỗi lần mua thành công, mỗi phản hồi một số khác nhau
    const revs = rs.filter(r => r.ok).map(r => r.inv_rev).sort((a, b) => a - b);
    assert.deepEqual(revs, [1, 2, 3, 4, 5]);

    // nhiều Sao: 12 lần thuê 30 ngày cùng lúc. Hai lần đầu đưa hạn tới 60 ngày; lần thứ ba đủ giá mua đứt (3 × 30 ngày)
    // nên thành vĩnh viễn, không bị chặn 60 ngày; các lần sau báo owned. Tổng trừ đúng 3 lần.
    const u2 = await user(50000);
    const rs2 = await Promise.all(Array.from({ length: 12 }, () => buy(u2, racket.id, 'month')));
    assert.equal(rs2.filter(r => r.ok).length, 3);
    assert.equal(rs2.filter(r => r.ok && r.permanent).length, 1);
    assert.ok(rs2.filter(r => !r.ok).every(r => r.reason === 'owned'));
    assert.equal(await stars(u2), 50000 - racket.buy);
    // gói sticker (9 × 80 < 750): 8 lần thuê 7 ngày cùng lúc là 56 ngày, thêm lần nữa thì quá 60 ngày (too_long)
    const sticker = plain.find(x => x.group === 'Sticker');
    const u4 = await user(10000);
    const rs4 = await Promise.all(Array.from({ length: 8 }, () => buy(u4, sticker.id, 'week')));
    const ok4 = rs4.filter(r => r.ok);
    assert.equal(ok4.length, 8);           // 8 × 7 = 56 ngày, chưa quá 60
    const rs5 = await Promise.all(Array.from({ length: 4 }, () => buy(u4, sticker.id, 'week')));
    assert.ok(rs5.every(r => !r.ok && r.reason === 'too_long'));
    assert.equal(await stars(u4), 10000 - 8 * sticker.week);

    // mua nhiều món khác nhau và nhận thưởng cùng lúc: tổng trừ khớp sổ cái và rent_paid
    const u3 = await user(3000);
    const items = catalog.filter(x => !today.ids.includes(x.id)).slice(0, 8);
    const ops = [...items.map(x => buy(u3, x.id, 'week')), grant(u3, items[0].id, 'reward', 'thu:1'), grant(u3, items[1].id, 'gift', 'thu:2')];
    await Promise.all(ops);
    const paid = Number(await owner(`select sum(rent_paid) from pik_inventory where user_id='${u3}';`));
    assert.equal(await spent(u3), paid);
    assert.equal(await stars(u3), 3000 - paid);
    for (const x of items.slice(0, 2)) {
      const r = await row(u3, x.id);
      assert.equal(r.expires_at, null, x.id + ' phải vĩnh viễn');
    }
  });

  await t.test('quà tặng và phần thưởng vĩnh viễn; trùng món đang thuê thì chuyển vĩnh viễn, không hoàn Sao', async () => {
    const u = await user(1000);
    await buy(u, racket.id, 'week');
    const g = await grant(u, racket.id, 'reward', 'pass:S1:3');
    assert.equal(g.granted, true); assert.equal(g.was, 'rented');
    const rw = await row(u, racket.id);
    assert.equal(rw.expires_at, null); assert.equal(rw.source, 'reward'); assert.equal(rw.rent_paid, racket.week);
    assert.equal(await stars(u), 1000 - racket.week);
    // cấp lại cùng khóa: không làm gì
    const g2 = await grant(u, racket.id, 'reward', 'pass:S1:3');
    assert.equal(g2.dup, true); assert.equal(g2.granted, true);
    // khóa khác mà đã vĩnh viễn: already
    const g3 = await grant(u, racket.id, 'gift', 'gift:x');
    assert.equal(g3.granted, false); assert.equal(g3.already, true);
    assert.equal((await row(u, racket.id)).source, 'reward');
    // cửa hàng không bán món đã có vĩnh viễn
    assert.equal((await buy(u, racket.id, 'week')).reason, 'owned');
    // món đã hết hạn cũng được chuyển vĩnh viễn
    await buy(u, hat.id, 'week');
    await setExpiry(u, hat.id, -30);
    assert.equal((await grant(u, hat.id, 'compensation', 'den-bu:1')).was, 'expired');
    // đồ thưởng riêng (không bán) cấp được, cửa hàng không bán
    await owner(`insert into pik_reward_catalog(item_id, name, grp, source_hint) values ('ao-tan-thu', 'Áo tân thủ', 'Trang phục', 'starter') on conflict do nothing;`);
    assert.equal((await grant(u, 'ao-tan-thu', 'starter', 'starter:1')).granted, true);
    await bad('authenticated', u, `select public.pik_shop_buy('ao-tan-thu', 'week', '${key()}');`, /không có món này/);
    const e = (await state(u)).inventory.find(x => x.id === 'ao-tan-thu');
    assert.equal(e.permanent, true); assert.equal(e.active, true); assert.equal(e.left, 0);
    // sai món, sai nguồn
    await bad('service_role', null, `select public.pik_inventory_grant('${u}', 'khong-co', 'gift', 'k');`, /không có món này/);
    await bad('service_role', null, `select public.pik_inventory_grant('${u}', '${neon.id}', 'purchase', 'k');`, /nguồn/);
  });

  await t.test('giữ đồ v.82 và không đổi chỉ số, hồ sơ khi mua đồ thời trang', async () => {
    const u = await user(5000);
    const profile = { items: ['vot-song'], equip: { paddle: 'vot-song' }, stats: { power: 3 }, cups: 2 };
    await ok('authenticated', u, `insert into pik_profile(user_id, name, data) values ('${u}', 'Lan', ${lit(JSON.stringify(profile))}::jsonb);`);
    // đồ v.82 đã mua trước ngày đổi giá (đúng dòng sổ cái mà pik_star_spend từng ghi)
    await owner(`select public.pik_star_apply('${u}', -15, 'buy_item', 'vot-song', 'buy:item:vot-song');`);
    await buy(u, neon.id, 'week');
    await buy(u, racket.id, 'buy');
    // hồ sơ (đồ, trang bị, chỉ số) giữ nguyên
    assert.deepEqual(J(await owner(`select data::text from pik_profile where user_id='${u}';`)), profile);
    // owned của ví v.82 chỉ có đồ v.82; trạng thái cửa hàng trả cả hai phần
    const w = J(await ok('authenticated', u, `select public.pik_wallet_open()::text;`));
    assert.deepEqual(w.owned, { item: ['vot-song'], color: [] });
    const s = await state(u);
    assert.deepEqual(s.legacy, { item: ['vot-song'], color: [] });
    assert.deepEqual(s.inventory.map(x => x.id).sort(), [neon.id, racket.id].sort());
    // đường mua cũ đã khóa: bản game cũ gọi lại thì bị từ chối, không trừ Sao
    await bad('authenticated', u, `select public.pik_star_spend('item', 'vot-song');`, /không có món này/);
    assert.equal(await stars(u), 5000 - 15 - neon.week - racket.buy);
  });

  await t.test('đổi thiết bị và khôi phục hồ sơ: tủ đồ và số dư lấy từ máy chủ', async () => {
    const u = await user(3000);
    // máy A mua
    const a = await buy(u, neon.id, 'month');
    // máy B (phiên khác) mở cửa hàng: thấy món, hạn, số dư, rev giống hệt
    const b = await state(u);
    const e = b.inventory.find(x => x.id === neon.id);
    assert.equal(e.expiresAt, a.expiresAt); assert.equal(e.rentPaid, a.rentPaid);
    assert.deepEqual(b.wallet, a.wallet); assert.equal(b.inv_rev, a.inv_rev);
    // máy B gửi lại đơn của máy A (cùng khóa, ví dụ máy A mất phản hồi rồi đồng bộ hàng chờ): không trừ lần hai
    // máy B mua tiếp: inv_rev tăng, phản hồi cũ của máy A có inv_rev nhỏ hơn nên máy khách bỏ
    const b2 = await buy(u, racket.id, 'week');
    assert.ok(b2.inv_rev > a.inv_rev && b2.wallet.rev > a.wallet.rev);
    // khôi phục hồ sơ cũ (máy cũ ghi đè pik_profile.data, hoặc xóa trắng): tủ đồ và ví không đổi
    await ok('authenticated', u, `insert into pik_profile(user_id, data) values ('${u}', '{"items":[],"pik_wallet":99999}') on conflict (user_id) do update set data = excluded.data;`);
    await ok('authenticated', u, `update pik_profile set data='{}' where user_id='${u}';`);
    const after = await state(u);
    assert.deepEqual(after.inventory, (await state(u)).inventory);
    assert.equal(after.inventory.length, 2);
    assert.equal(after.wallet.stars, 3000 - neon.month - racket.week);
    // đăng nhập lại (mở ví) không tạo ví mới, không đổi gì
    const w = J(await ok('authenticated', u, `select public.pik_wallet_open()::text;`));
    assert.equal(w.new, false); assert.equal(w.stars, after.wallet.stars);
  });

  await t.test('quyền: máy khách chỉ đọc tủ đồ của mình, không tự ghi đồ, giá hay Sao', async () => {
    const u = await user(1000), v = await user(1000);
    await buy(u, neon.id, 'week');
    assert.equal(await ok('authenticated', u, `select count(*) from pik_inventory;`), '1');
    assert.equal(await ok('authenticated', v, `select count(*) from pik_inventory;`), '0');
    await bad('authenticated', u, `update pik_inventory set expires_at = null where user_id='${u}';`, /permission denied/);
    await bad('authenticated', u, `insert into pik_inventory(user_id, item_id, source) values ('${u}', '${racket.id}', 'gift');`, /permission denied/);
    await bad('authenticated', u, `delete from pik_inventory where user_id='${u}';`, /permission denied/);
    await bad('authenticated', u, `update pik_shop_catalog set price_7d = 1;`, /permission denied/);
    await bad('authenticated', u, `select * from pik_shop_order;`, /permission denied/);
    await bad('authenticated', u, `select public.pik_inventory_grant('${u}', '${racket.id}', 'gift', 'x');`, /permission denied/);
    await bad('authenticated', u, `select public.pik_star_apply('${u}', 999, 'admin', null, 'x');`, /permission denied/);
    await bad('authenticated', u, `select public.pik_wallet_ensure('${u}');`, /permission denied/);
    await bad('authenticated', u, `select public.pik_inventory_active('${u}', '${neon.id}');`, /permission denied/);
    await bad('authenticated', u, `update pik_wallet set inv_rev = 0 where user_id='${u}';`, /permission denied/);
    // khách chưa đăng nhập: đọc danh mục, không mua, không đọc trạng thái
    assert.equal(await ok('anon', null, `select count(*) from pik_shop_catalog;`), '58'); // 30 món thường, 20 trang bị, 8 món theo mùa
    await bad('anon', null, `select public.pik_shop_state();`, /permission denied/);
    await bad('anon', null, `select public.pik_shop_buy('${neon.id}', 'week', '${key()}');`, /permission denied/);
    await bad('anon', null, `select * from pik_inventory;`, /permission denied/);
    // báo giá đọc được, không ghi gì
    const q = J(await ok('authenticated', v, `select public.pik_shop_quote('${neon.id}', 'month')::text;`));
    assert.equal(q.cost, neon.month); assert.equal(q.permanent, false);
    assert.equal(await row(v, neon.id), null);
  });
});
