// Giải nhóm trên Postgres thật (cục bộ hoặc CI), không đụng Supabase của game. Cần PGHOST như cua-hang.test.mjs.
// GN_GOC=đường dẫn tới giai-nhom.sql khác: chạy cùng bộ kiểm trên bản đó để so trước và sau.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const GOC = process.env.GN_GOC || 'supabase/giai-nhom.sql';
const DB = 'pik_giai_test_' + process.pid;
const skip = !process.env.PGHOST && 'đặt PGHOST để chạy kiểm thử cơ sở dữ liệu';

function psql(args, input = '') {
  return new Promise(res => {
    const p = spawn('psql', ['-X', '-q', '-At', '-v', 'ON_ERROR_STOP=1', ...args], { cwd: ROOT });
    let out = '', err = '';
    p.stdout.on('data', d => out += d); p.stderr.on('data', d => err += d);
    p.on('close', code => res({ code, out: out.trim(), err: err.trim() }));
    p.stdin.end(input);
  });
}
const lit = v => v == null ? 'null' : typeof v === 'number' ? String(v) : typeof v === 'object' ? `'${JSON.stringify(v).replace(/'/g, "''")}'::jsonb` : `'${v.replace(/'/g, "''")}'`;
// gọi như trang web gọi: vai trò anon, chỉ qua hàm gt_*
async function rpc(fn, ...a) {
  const r = await psql(['-d', DB, '-f', '-'], `begin;\nset local role anon;\nselect public.${fn}(${a.map(lit).join(',')});\ncommit;\n`);
  if (r.code) throw new Error(r.err);
  return r.out ? JSON.parse(r.out) : null;
}
const may = n => [...Array(n)].map((_, i) => ({ name: 'Máy ' + (i + 1), ch: 'su' }));
async function sanh(soNguoi, cfg = {}) {
  const c = await rpc('gt_create', 'Cúp thử', { fmt: 'ko', max: 8, to: 11, court: 'park', bots: true, ...cfg }, 'Chủ', 'moon');
  const nguoi = [c];
  for (let i = 1; i < soNguoi; i++) nguoi.push(await rpc('gt_join', c.code, 'N' + i, 'su'));
  return { code: c.code, owner: c.owner, nguoi, roi: i => rpc('gt_leave', c.code, nguoi[i].key, nguoi[i].slot) };
}

test('giải nhóm', { skip }, async t => {
  assert.equal((await psql(['-d', 'postgres', '-c', `create database ${DB}`])).code, 0);
  t.after(() => psql(['-d', 'postgres', '-c', `drop database if exists ${DB} with (force)`]));
  const chay = async f => { const r = await psql(['-d', DB, '-f', f]); assert.equal(r.code, 0, f + ': ' + r.err); };
  await chay('supabase/test/gia-supabase.sql');
  assert.equal((await psql(['-d', DB, '-c', 'create schema if not exists extensions'])).code, 0);
  await chay(GOC);

  await t.test('đủ ghế liền nhau: bốc thăm như cũ', async () => {
    const s = await sanh(4);
    const T = await rpc('gt_start', s.code, s.owner, [], [2, 0, 3, 1]);
    assert.equal(T.state, 'play'); assert.deepEqual(T.draw, [2, 0, 3, 1]);
  });
  await t.test('người ở ghế cuối rời sảnh rồi bốc thăm', async () => {
    const s = await sanh(4); await s.roi(3);
    assert.deepEqual((await rpc('gt_start', s.code, s.owner, [], [1, 0, 2])).draw, [1, 0, 2]);
  });
  await t.test('người ở ghế giữa rời sảnh rồi bốc thăm', async () => {
    const s = await sanh(4); await s.roi(1);
    const T = await rpc('gt_start', s.code, s.owner, [], [3, 0, 2]);
    assert.equal(T.state, 'play'); assert.deepEqual(T.players.map(p => p.slot), [0, 2, 3]);
  });
  await t.test('ghế trống ở giữa và thêm máy', async () => {
    const s = await sanh(3); await s.roi(1);
    const T = await rpc('gt_start', s.code, s.owner, may(2), [4, 0, 3, 2]);
    assert.deepEqual(T.players.map(p => [p.slot, p.bot]), [[0, false], [2, false], [3, true], [4, true]]);
  });
  await t.test('16 người, có người ở giữa rời và người mới vào thay', async () => {
    const s = await sanh(16, { max: 16 }); await s.roi(5);
    const moi = await rpc('gt_join', s.code, 'Mới', 'kai');
    const ghe = [...Array(16).keys()].filter(x => x !== 5).concat(moi.slot);
    assert.equal((await rpc('gt_start', s.code, s.owner, [], ghe)).players.length, 16);
  });
  await t.test('từ chối bốc thăm trùng ghế, thiếu ghế, ghế không có, không phải mảng số', async () => {
    const s = await sanh(4); await s.roi(1);
    for (const d of [[0, 0, 2], [0, 2], [0, 1, 2], [0, 2, 3, 4], ['0', '2', '3'], [], {}, null]) await assert.rejects(rpc('gt_start', s.code, s.owner, [], d), JSON.stringify(d));
    const T = await rpc('gt_get', s.code);
    assert.equal(T.state, 'lobby'); assert.equal(T.draw, null); // từ chối thì sảnh còn nguyên
    await rpc('gt_start', s.code, s.owner, [], [0, 2, 3]);
  });
  await t.test('dưới 3 hoặc quá 16 người, và người không phải chủ giải, đều không bắt đầu được', async () => {
    const s = await sanh(3); await s.roi(1);
    await assert.rejects(rpc('gt_start', s.code, s.owner, [], [0, 2]), /số người/);
    await assert.rejects(rpc('gt_start', s.code, s.nguoi[2].key, may(1), [0, 2, 3]), /chủ giải/);
    await assert.rejects(rpc('gt_start', s.code, s.owner, may(15), [0, 2, ...[...Array(15)].map((_, i) => i + 3)]), /số người/);
    assert.equal((await rpc('gt_get', s.code)).players.length, 2);
  });
  await t.test('hai lần bấm bắt đầu cùng lúc: chỉ một lần thành công', async () => {
    const s = await sanh(4); await s.roi(2);
    const r = await Promise.allSettled([[0, 1, 3], [3, 1, 0]].map(d => rpc('gt_start', s.code, s.owner, [], d)));
    assert.deepEqual(r.map(x => x.status).sort(), ['fulfilled', 'rejected']);
  });
  await t.test('bản máy chủ đang chạy + tệp Đợt 1 = giai-nhom.sql, chạy lại không đổi gì', { skip: process.env.GN_GOC && 'đang chạy trên bản khác' }, async () => {
    const D2 = DB + '_cu', q = `select md5(string_agg(pg_get_functiondef(p.oid)||(select string_agg(x::text,',' order by x::text) from unnest(p.proacl) x),'' order by p.oid::regprocedure::text)) from pg_proc p where proname like 'gt\\_%'`;
    const cot = `select string_agg(table_name||'.'||column_name||':'||data_type||':'||is_nullable||':'||coalesce(column_default,''),',' order by table_name,column_name) from information_schema.columns where table_name like 'gt\\_%'`;
    assert.equal((await psql(['-d', 'postgres', '-c', `create database ${D2}`])).code, 0);
    try {
      const r = await psql(['-d', D2, '-f', 'supabase/test/gia-supabase.sql', '-c', 'create schema if not exists extensions', '-f', 'supabase/test/giai-nhom-truoc-dot-1.sql', '-f', 'supabase/giai-nhom-dot-1.sql', '-f', 'supabase/giai-nhom-dot-1.sql']);
      assert.equal(r.code, 0, r.err);
      for (const c of [q, cot]) { const [x, y] = await Promise.all([DB, D2].map(d => psql(['-d', d, '-c', c]))); assert.ok(x.out); assert.equal(x.out, y.out); }
    } finally { await psql(['-d', 'postgres', '-c', `drop database if exists ${D2} with (force)`]); }
  });

  // ---------- Đợt 1: hai máy cùng xác nhận, máy chủ tự tính nhà vô địch ----------
  const bao = (s, i, k, a, b, sa, sb, by = 'play', champ = null) => rpc('gt_report', s.code, s.nguoi[i].key, k, a, b, sa, sb, by, champ);
  const xu = (s, k, a, b, sa, sb, by, ly) => rpc('gt_xu', s.code, s.owner, k, a, b, sa, sb, by, ly);
  const kq = (T, k) => { const m = T.matches.find(m => m.k === k); return m ? [m.a, m.b, m.sa, m.sb, m.by] : null; };
  const vao = async (n, cfg, draw = [...Array(n).keys()]) => { const s = await sanh(n, cfg); await rpc('gt_start', s.code, s.owner, [], draw); return s; };
  const hai = async (s, k, a, b, sa, sb) => { await bao(s, a, k, a, b, sa, sb); return bao(s, b, k, a, b, sa, sb); };
  const lui = (s, giay) => psql(['-d', DB, '-c', `update gt_bao set luc=luc-interval '${giay} seconds' where tour_id=(select id from gt_tour where code='${s.code}')`]);
  // ko 4 người, bốc thăm 0,1,2,3: k0-0 là 0 gặp 3, k0-1 là 1 gặp 2

  await t.test('một máy báo thì chờ, máy kia báo giống mới ghi; máy gửi lại không đổi gì', async () => {
    const s = await vao(4);
    let T = await bao(s, 1, 'k0-1', 1, 2, 11, 3);
    assert.equal(kq(T, 'k0-1'), null); assert.deepEqual(T.bao.map(b => [b.k, b.s, b.sa, b.sb]), [['k0-1', 1, 11, 3]]);
    assert.equal((await bao(s, 1, 'k0-1', 1, 2, 11, 3)).ver, T.ver); // gửi lại vì mạng chập chờn
    T = await bao(s, 2, 'k0-1', 2, 1, 3, 11); // máy kia ghi ngược chiều a,b
    assert.deepEqual(kq(T, 'k0-1'), [1, 2, 11, 3, 'play']); assert.deepEqual(T.bao, []); assert.equal(T.state, 'play');
    assert.equal((await bao(s, 1, 'k0-1', 1, 2, 11, 3)).ver, T.ver);
    assert.deepEqual(kq(await bao(s, 1, 'k0-1', 1, 2, 11, 9), 'k0-1'), [1, 2, 11, 3, 'play']); // đã chốt thì người chơi không sửa được
  });
  await t.test('người chơi không tự nhận vô địch khi giải chưa đánh xong', async () => {
    const s = await vao(4);
    const T = await bao(s, 1, 'k0-1', 1, 2, 11, 3, 'play', 1);
    assert.equal(T.state, 'play'); assert.equal(T.champ, null);
    await assert.rejects(bao(s, 1, 'k1-0', 0, 1, 3, 11, 'play', 1), /cặp đấu/); // trận chưa đủ người
    await assert.rejects(bao(s, 1, 'k9-9', 1, 2, 11, 3, 'play', 1), /cặp đấu/);
    await assert.rejects(bao(s, 1, 'k0-1', 1, 3, 11, 3), /cặp đấu/);
    await assert.rejects(bao(s, 1, 'k0-0', 0, 3, 11, 3), /không phải trận của bạn/);
    await assert.rejects(rpc('gt_report', s.code, 'vé giả', 'k0-1', 1, 2, 11, 3, 'play', 1), /vé/);
  });
  await t.test('tỷ số phải đúng luật chạm điểm của giải', async () => {
    const s = await vao(4, { to: 15 });
    for (const [x, y] of [[11, 3], [15, 15], [17, 3], [18, 15], [-1, 15], [100, 98]]) await assert.rejects(bao(s, 1, 'k0-1', 1, 2, x, y), /tỷ số/, `${x}-${y}`);
    assert.deepEqual(kq(await hai(s, 'k0-1', 1, 2, 17, 15), 'k0-1'), [1, 2, 17, 15, 'play']);
  });
  await t.test('hai máy báo khác nhau: giữ cả hai, nhánh đó dừng; nhận tỷ số của nhau thì chốt', async () => {
    const s = await vao(4);
    await bao(s, 1, 'k0-1', 1, 2, 11, 3); let T = await bao(s, 2, 'k0-1', 1, 2, 11, 9);
    assert.equal(kq(T, 'k0-1'), null); assert.equal(T.bao.length, 2);
    await hai(s, 'k0-0', 0, 3, 11, 2);
    await assert.rejects(bao(s, 0, 'k1-0', 0, 1, 11, 2), /cặp đấu/);
    T = await bao(s, 1, 'k0-1', 1, 2, 11, 9); // người 1 nhận tỷ số của người 2
    assert.deepEqual(kq(T, 'k0-1'), [1, 2, 11, 9, 'play']);
    T = await hai(s, 'k1-0', 0, 1, 11, 2);
    assert.deepEqual([T.state, T.champ], ['done', 0]);
    assert.equal((await psql(['-d', DB, '-c', `select count(*) from gt_bao b join gt_tour t on t.id=b.tour_id where code='${s.code}' and mkey='k0-1'`])).out, '3'); // nhật ký còn đủ
  });
  await t.test('đánh lại: cần cả hai đồng ý, một bên thì vẫn nhận lại được tỷ số', async () => {
    const s = await vao(4), lai = i => rpc('gt_lai', s.code, s.nguoi[i].key, 'k0-1');
    assert.deepEqual((await lai(1)).bao, []); // chưa ai báo thì không có gì để bỏ
    await bao(s, 1, 'k0-1', 1, 2, 11, 3);
    let T = await lai(2); assert.deepEqual(T.bao.map(b => [b.s, b.kieu]).sort(), [[1, 'play'], [2, 'lai']]);
    T = await lai(1); assert.deepEqual([T.bao, kq(T, 'k0-1')], [[], null]);
    T = await hai(s, 'k0-1', 1, 2, 5, 11); assert.deepEqual(kq(T, 'k0-1'), [1, 2, 5, 11, 'play']);
    await assert.rejects(lai(1), /đã chốt/); await assert.rejects(rpc('gt_lai', s.code, s.nguoi[1].key, 'k0-0'), /không phải trận/);
    await bao(s, 0, 'k0-0', 0, 3, 11, 4); await rpc('gt_lai', s.code, s.nguoi[3].key, 'k0-0');
    assert.deepEqual(kq(await bao(s, 3, 'k0-0', 0, 3, 11, 4), 'k0-0'), [0, 3, 11, 4, 'play']);
  });
  await t.test('chỉ một máy báo quá 60 giây: tự nhận thua thì chốt, báo thắng thì vẫn chờ', async () => {
    const s = await vao(4), chot = (i, k) => rpc('gt_chot', s.code, s.nguoi[i].key, k);
    await bao(s, 1, 'k0-1', 1, 2, 3, 11);
    assert.equal(kq(await chot(1, 'k0-1'), 'k0-1'), null); // chưa đủ 60 giây
    await bao(s, 0, 'k0-0', 0, 3, 11, 3); await lui(s, 61);
    assert.equal(kq(await chot(0, 'k0-0'), 'k0-0'), null); // người thắng báo một mình
    assert.deepEqual(kq(await chot(3, 'k0-1'), 'k0-1'), [1, 2, 3, 11, 'play']);
    await assert.rejects(rpc('gt_chot', s.code, 'vé giả', 'k0-0'), /vé/);
  });
  await t.test('chủ giải chỉ phân xử trận mình không đánh, và ghi lý do khi sửa', async () => {
    const s = await vao(4);
    await assert.rejects(xu(s, 'k0-0', 0, 3, 11, 0, 'owner', 'vắng'), /chính mình/);
    await assert.rejects(rpc('gt_xu', s.code, s.nguoi[1].key, 'k0-1', 1, 2, 11, 0, 'owner', 'x'), /chủ giải/);
    // bản web cũ gửi bằng vé chủ giải: với trận của chính chủ giải chỉ tính là một báo cáo
    let T = await rpc('gt_report', s.code, s.owner, 'k0-0', 0, 3, 11, 0, 'forfeit', null);
    assert.equal(kq(T, 'k0-0'), null); assert.equal(T.bao.length, 1);
    await bao(s, 1, 'k0-1', 1, 2, 11, 3); await bao(s, 2, 'k0-1', 1, 2, 3, 11);
    await assert.rejects(xu(s, 'k0-1', 1, 2, 11, 3, 'owner', ' '), /lý do/);
    await assert.rejects(rpc('gt_report', s.code, s.owner, 'k0-1', 1, 2, 11, 3, 'owner', null), /lý do/);
    T = await xu(s, 'k0-1', 1, 2, 11, 3, 'owner', 'xem lại video');
    assert.deepEqual(kq(T, 'k0-1'), [1, 2, 11, 3, 'owner']); assert.equal(T.matches[0].ly, 'xem lại video'); assert.equal(T.bao.filter(b => b.k === 'k0-1').length, 0);
    T = await xu(s, 'k0-1', 1, 2, null, null, 'lai', 'đánh lại cho công bằng');
    assert.equal(kq(T, 'k0-1'), null);
    T = await rpc('gt_report', s.code, s.owner, 'k0-1', 1, 2, 0, 11, 'forfeit', null); // bản cũ xử trận chưa ai báo: vẫn được
    assert.deepEqual(kq(T, 'k0-1'), [1, 2, 0, 11, 'forfeit']);
  });
  await t.test('người chơi tự nhận bỏ cuộc thì ghi ngay, không tự nhận đối thủ bỏ cuộc được', async () => {
    const s = await vao(4);
    assert.equal(kq(await bao(s, 1, 'k0-1', 1, 2, 11, 0, 'forfeit'), 'k0-1'), null);
    assert.deepEqual(kq(await bao(s, 2, 'k0-1', 1, 2, 11, 0, 'forfeit'), 'k0-1'), [1, 2, 11, 0, 'forfeit']);
  });
  await t.test('sửa vòng trước: kết quả vòng sau không gán cho cặp mới, sửa lại như cũ thì còn nguyên', async () => {
    const s = await vao(8), T0 = await rpc('gt_get', s.code);
    // bốc thăm 0..7: k0-0 0-7, k0-1 3-4, k0-2 1-6, k0-3 2-5
    await hai(s, 'k0-2', 1, 6, 11, 5); await hai(s, 'k0-3', 2, 5, 11, 5); await hai(s, 'k1-1', 1, 2, 11, 9);
    let T = await xu(s, 'k0-2', 1, 6, 5, 11, 'owner', 'ghi nhầm');
    await assert.rejects(bao(s, 1, 'k1-1', 1, 2, 11, 4), /cặp đấu/);
    T = await hai(s, 'k1-1', 6, 2, 11, 7); assert.deepEqual(kq(T, 'k1-1'), [6, 2, 11, 7, 'play']);
    assert.ok(T.ver > T0.ver);
    const s2 = await vao(8); await hai(s2, 'k0-2', 1, 6, 11, 5); await hai(s2, 'k0-3', 2, 5, 11, 5); await hai(s2, 'k1-1', 1, 2, 11, 9);
    await xu(s2, 'k0-2', 1, 6, 5, 11, 'owner', 'nhầm'); await xu(s2, 'k0-2', 1, 6, 11, 5, 'owner', 'sửa lại');
    await hai(s2, 'k0-0', 0, 7, 11, 5); await hai(s2, 'k0-1', 3, 4, 11, 5); await hai(s2, 'k1-0', 0, 3, 11, 5);
    T = await hai(s2, 'k2-0', 0, 1, 7, 11); assert.deepEqual([T.state, T.champ], ['done', 1]);
  });
  await t.test('gặp máy: báo cáo của người chơi là đủ; máy gặp máy do máy chủ tính, gửi tỷ số khác cũng không đổi', async () => {
    const s = await sanh(3); let T = await rpc('gt_start', s.code, s.owner, may(5), [0, 3, 4, 1, 2, 5, 6, 7]);
    // k0-0: 0-7, k0-1: 1-2, k0-2: 3-6, k0-3: 4-5 rồi k1-1 giữa hai máy thắng
    assert.deepEqual(T.matches.map(m => [m.k, m.by]).sort(), [['k0-2', 'sim'], ['k0-3', 'sim'], ['k1-1', 'sim']]);
    const x = kq(T, 'k0-2'); T = await bao(s, 1, 'k0-2', x[0], x[1], x[3], x[2], 'sim', x[0]);
    assert.deepEqual(kq(T, 'k0-2'), x); assert.equal(T.state, 'play');
    await assert.rejects(bao(s, 1, 'k0-0', 0, 7, 11, 2), /không phải trận/);
    T = await bao(s, 0, 'k0-0', 0, 7, 2, 11); assert.deepEqual(kq(T, 'k0-0'), [0, 7, 2, 11, 'play']);
    assert.deepEqual(kq(await bao(s, 0, 'k0-0', 0, 7, 11, 2), 'k0-0'), [0, 7, 2, 11, 'play']); // đánh lại sau khi thua không đổi kết quả
  });
  await t.test('hết người thật trong giải: máy chủ đánh nốt các trận máy và chốt giải', async () => {
    const s = await sanh(1); let T = await rpc('gt_start', s.code, s.owner, may(7), [0, 1, 2, 3, 4, 5, 6, 7]);
    T = await bao(s, 0, 'k0-0', 0, 7, 3, 11); assert.equal(T.state, 'done'); assert.ok(T.champ > 0); assert.equal(T.matches.length, 7);
  });
  await t.test('hai trận cuối kết thúc cùng lúc: chốt đúng một lần, đúng nhà vô địch', async () => {
    for (let v = 0; v < 6; v++) {
      const s = await vao(4, { fmt: 'rr' }, [0, 1, 2, 3]); // r1-0 0-3, r1-1 1-2, r2-0 2-0, r2-1 1-3 ...
      const M = [['r1-0', 0, 3], ['r1-1', 1, 2]], con = JSON.parse((await psql(['-d', DB, '-c', `select gt_lich(id)->'m' from gt_tour where code='${s.code}'`])).out);
      for (const m of con) if (!M.some(x => x[0] === m.k)) await hai(s, m.k, m.a, m.b, ...(m.a < m.b ? [11, 5] : [5, 11]));
      const r = await Promise.all(M.flatMap(([k, a, b]) => [[a, k, a, b], [b, k, a, b]]).map(([i, k, a, b]) => bao(s, i, k, a, b, 11, 5)));
      assert.equal(r.filter(T => T.state === 'done').length >= 1, true);
      const T = await rpc('gt_get', s.code); assert.deepEqual([T.state, T.champ, T.matches.length], ['done', 0, 6]);
      assert.equal((await bao(s, 1, 'r1-1', 1, 2, 11, 5)).ver, T.ver); // gửi lại sau khi giải xong: không báo lỗi, không ghi thêm
      await assert.rejects(bao(s, 1, 'r1-1', 1, 2, 11, 7), /không đang đánh/);
    }
  });
  await t.test('người vào sau không nhận ghế của người đã rời hoặc bị mời ra', async () => {
    const s = await sanh(3); await rpc('gt_leave', s.code, s.owner, 2);
    assert.equal((await rpc('gt_join', s.code, 'Mới', 'kai')).slot, 3);
  });
  await t.test('hình đại diện: chỉ chủ vé đổi được, máy khác thấy, mã lạ bị từ chối', async () => {
    const s = await sanh(3), av = 'v1-f03-s2-h03';
    assert.equal((await rpc('gt_av', s.code, s.nguoi[1].key, av)).players[1].av, av);
    for (const x of ['<img>', 'v2-a', 'v1-' + 'a'.repeat(61), "v1-'"]) await assert.rejects(rpc('gt_av', s.code, s.nguoi[1].key, x), /mã hình/);
    await assert.rejects(rpc('gt_av', s.code, 'vé giả', av), /vé/);
    assert.equal((await rpc('gt_av', s.code, s.nguoi[1].key, null)).players[1].av, null);
  });
  await t.test('trang web không gọi được hàm bên trong và không đọc được bảng báo cáo', async () => {
    for (const c of ["select gt_lich(gen_random_uuid())", "select gt_ghi(gen_random_uuid(),'k',0,1,1,0,'x',null)", 'select gt_tien(gen_random_uuid())', "select gt_sim('a','b',11)", 'select * from gt_bao', 'select * from gt_match', "insert into gt_bao(tour_id,mkey,slot,kieu,a,b) values(gen_random_uuid(),'k',0,'play',0,1)"]) {
      const r = await psql(['-d', DB, '-f', '-'], `set role anon;\n${c};`); assert.notEqual(r.code, 0, c); assert.match(r.err, /permission denied/, c);
    }
  });
  await t.test('giải đang đánh dở trên bản cũ: sau khi nâng cấp vẫn đánh tiếp và xong bình thường', { skip: process.env.GN_GOC && 'đang chạy trên bản khác' }, async () => {
    await chay('supabase/test/giai-nhom-truoc-dot-1.sql'); // hạ về bản cũ (cũng là đường quay lui), tạo giải, rồi nâng lại
    const s = await vao(4), cho = await sanh(3);
    await bao(s, 0, 'k0-0', 0, 3, 11, 8); // bản cũ: một máy ghi là xong
    await chay('supabase/giai-nhom-dot-1.sql');
    let T = await rpc('gt_get', s.code); assert.deepEqual(kq(T, 'k0-0'), [0, 3, 11, 8, 'play']);
    await hai(s, 'k0-1', 1, 2, 4, 11); T = await hai(s, 'k1-0', 0, 2, 9, 11); assert.deepEqual([T.state, T.champ], ['done', 2]);
    assert.equal((await rpc('gt_start', cho.code, cho.owner, [], [2, 1, 0])).state, 'play');
  });
});
