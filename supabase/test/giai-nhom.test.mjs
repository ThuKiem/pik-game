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
const lit = v => v == null ? 'null' : typeof v === 'number' || typeof v === 'boolean' ? String(v) : typeof v === 'object' ? `'${JSON.stringify(v).replace(/'/g, "''")}'::jsonb` : `'${v.replace(/'/g, "''")}'`;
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
  await t.test('bản máy chủ đang chạy + tệp Đợt 4 = giai-nhom.sql, chạy lại không đổi gì (và nối Đợt 1 + 2 + 3 + 4 cũng khớp)', { skip: process.env.GN_GOC && 'đang chạy trên bản khác' }, async () => {
    const D2 = DB + '_cu', q = `select md5(string_agg(pg_get_functiondef(p.oid)||(select string_agg(x::text,',' order by x::text) from unnest(p.proacl) x),'' order by p.oid::regprocedure::text)) from pg_proc p where proname like 'gt\\_%'`;
    const cot = `select string_agg(table_name||'.'||column_name||':'||data_type||':'||is_nullable||':'||coalesce(column_default,''),',' order by table_name,column_name) from information_schema.columns where table_name like 'gt\\_%'`;
    for (const chuoi of [
      ['supabase/test/giai-nhom-truoc-dot-4.sql', 'supabase/giai-nhom-dot-4.sql', 'supabase/giai-nhom-dot-4.sql'],
      ['supabase/test/giai-nhom-truoc-dot-1.sql', 'supabase/giai-nhom-dot-1.sql', 'supabase/giai-nhom-dot-2.sql', 'supabase/giai-nhom-dot-3.sql', 'supabase/giai-nhom-dot-4.sql'],
    ]) {
      assert.equal((await psql(['-d', 'postgres', '-c', `create database ${D2}`])).code, 0);
      try {
        const r = await psql(['-d', D2, '-f', 'supabase/test/gia-supabase.sql', '-c', 'create schema if not exists extensions', ...chuoi.flatMap(f => ['-f', f])]);
        assert.equal(r.code, 0, r.err);
        for (const c of [q, cot]) { const [x, y] = await Promise.all([DB, D2].map(d => psql(['-d', d, '-c', c]))); assert.ok(x.out); assert.equal(x.out, y.out); }
      } finally { await psql(['-d', 'postgres', '-c', `drop database if exists ${D2} with (force)`]); }
    }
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
  await t.test('trang web không gọi được hàm bên trong và không đọc được bảng báo cáo, mốc, vắng, nhật ký', async () => {
    for (const c of [
      "select gt_lich(gen_random_uuid())",
      "select gt_ghi(gen_random_uuid(),'k',0,1,1,0,'x',null)",
      "select gt_ghi_ct(gen_random_uuid(),'k',0,1,1,0,'x',null,null,null,null,null,1)",
      'select gt_tien(gen_random_uuid())',
      "select gt_sim('a','b',11)",
      "select gt_han('{}'::jsonb)",
      "select gt_hang_v3(array[0,1],'[]'::jsonb,'mini')",
      "select gt_moc_khop('{}'::jsonb,'{}'::jsonb)",
      "select gt_moc_reset(gen_random_uuid(),'k',0,1)",
      "select gt_here_noi('A','k','m',null)",
      'select * from gt_bao', 'select * from gt_match', 'select * from gt_moc', 'select * from gt_vang', 'select * from gt_nhat_ky',
      "insert into gt_bao(tour_id,mkey,slot,kieu,a,b) values(gen_random_uuid(),'k',0,'play',0,1)",
    ]) {
      const r = await psql(['-d', DB, '-f', '-'], `set role anon;\n${c};`); assert.notEqual(r.code, 0, c); assert.match(r.err, /permission denied/, c);
    }
  });
  await t.test('giải đang đánh dở trên bản Đợt 1: nâng lên Đợt 2 vẫn đánh tiếp và quay lui được', { skip: process.env.GN_GOC && 'đang chạy trên bản khác' }, async () => {
    await chay('supabase/test/giai-nhom-truoc-dot-2.sql');
    const s = await vao(4), cho = await sanh(3);
    await hai(s, 'k0-0', 0, 3, 11, 8);
    await bao(s, 1, 'k0-1', 1, 2, 11, 5); // đang chờ xác nhận từ Đợt 1
    await chay('supabase/giai-nhom-dot-2.sql');
    let T = await rpc('gt_get', s.code);
    assert.equal(T.sv, 2);
    assert.deepEqual(kq(T, 'k0-0'), [0, 3, 11, 8, 'play']);
    assert.equal(T.bao.length, 1);
    T = await bao(s, 2, 'k0-1', 1, 2, 11, 5);
    assert.deepEqual(kq(T, 'k0-1'), [1, 2, 11, 5, 'play']);
    T = await hai(s, 'k1-0', 0, 1, 9, 11);
    assert.deepEqual([T.state, T.champ], ['done', 1]);
    assert.equal((await rpc('gt_start', cho.code, cho.owner, [], [2, 1, 0])).state, 'play');
    await chay('supabase/giai-nhom-dot-3.sql');
    assert.equal((await rpc('gt_get', s.code)).sv, 3);
    await chay('supabase/giai-nhom-dot-4.sql');
    assert.equal((await rpc('gt_get', s.code)).sv, 4);
  });

  // ---------- Đợt 2: mốc điểm, bỏ cuộc, xử vắng, chuyển quyền, phân xử thay, chống 2 tab ----------
  const moc = (s, i, k, ph, buoc, sa, sb, giao, ct = {}, tab = null) =>
    rpc('gt_moc_luu', s.code, s.nguoi[i].key, k, ph, buoc, sa, sb, giao, ct, tab);
  const luiBang = (s, bang, cot, giay) =>
    psql(['-d', DB, '-c', `update ${bang} set ${cot}=${cot}-interval '${giay} seconds' where tour_id=(select id from gt_tour where code='${s.code}')`]);

  await t.test('Đ2-1 lưu mốc điểm chung và riêng, không cho mốc cũ ghi đè mốc mới, đếm lệch và rớt mạng', async () => {
    const s = await vao(4);
    const ct = { sv: 1, dn: 2, ra: 1, rb: 0 };
    // A gửi bước 8 (6-4), B gửi bước 8 giống hệt -> thành mốc chung
    let r = await moc(s, 1, 'k0-1', 1, 8, 6, 4, 0, ct, 'tabA');
    assert.equal(r.chung, null);
    assert.equal(r.a_cuoi.sa, 6);
    r = await moc(s, 2, 'k0-1', 1, 8, 6, 4, 0, ct, 'tabB');
    assert.deepEqual([r.chung.buoc, r.chung.sa, r.chung.sb, r.chung.giao], [8, 6, 4, 0]);
    // A ghi điểm lên 7-4 (bước 9), B mất mạng trước khi gửi -> chung vẫn là 6-4, mốc riêng của A là 7-4
    r = await moc(s, 1, 'k0-1', 1, 9, 7, 4, 0, ct, 'tabA');
    assert.equal(r.chung.buoc, 8);
    assert.equal(r.a_cuoi.sa, 7);
    // Mốc cũ bước 7 gửi đến sau không ghi đè bước 9
    r = await moc(s, 1, 'k0-1', 1, 7, 5, 4, 0, ct, 'tabA');
    assert.equal(r.a_cuoi.buoc, 9);
    // B gửi bước 9 nhưng tỷ số khác (6-5) -> tăng lech_lan, cho phép yêu cầu phân xử
    r = await moc(s, 2, 'k0-1', 1, 9, 6, 5, 1, { ...ct, rot: true }, 'tabB');
    assert.equal(r.lech_lan, 1);
    assert.equal(r.rot_b, 1);
    const T = await rpc('gt_yeu_cau_xu', s.code, s.nguoi[1].key, 'k0-1', 'đối thủ ngắt mạng lệch mốc');
    assert.equal(T.bao.some(b => b.k === 'k0-1' && b.kieu === 'xu'), true);
    // Trận gặp máy: một máy lưu thành mốc chung ngay, đổi máy/xóa localStorage vẫn còn trên máy chủ
    const sm = await sanh(1); await rpc('gt_start', sm.code, sm.owner, may(3), [0, 1, 2, 3]);
    const rm = await moc(sm, 0, 'k0-0', 1, 5, 2, 7, 1, { me: 'moon' }, 'tab0');
    assert.deepEqual([rm.chung.sa, rm.chung.sb], [2, 7]);
  });

  await t.test('Đ2-2 một máy báo kết quả và mốc chung khớp tỷ số cuối: tự chốt sau 30 giây, chưa đủ 30 giây thì chờ; thiếu mốc chung thì không tự chốt', async () => {
    const s = await vao(4);
    await moc(s, 1, 'k0-1', 1, 20, 11, 7, 0, {});
    await moc(s, 2, 'k0-1', 1, 20, 11, 7, 0, {});
    await rpc('gt_report_v2', s.code, s.nguoi[1].key, 'k0-1', 1, 1, 2, 11, 7);
    assert.equal(kq(await rpc('gt_chot', s.code, s.nguoi[1].key, 'k0-1'), 'k0-1'), null); // mới 0 giây
    await lui(s, 25);
    assert.equal(kq(await rpc('gt_chot', s.code, s.nguoi[1].key, 'k0-1'), 'k0-1'), null); // chưa đủ 30 giây
    await lui(s, 10);
    assert.deepEqual(kq(await rpc('gt_quet_han', s.code, s.nguoi[0].key), 'k0-1'), [1, 2, 11, 7, 'play']);
    // Trận k0-0: người thắng báo 11-4 nhưng mốc chung mới 8-4 -> quá 60 giây vẫn không tự chốt
    await moc(s, 0, 'k0-0', 1, 12, 8, 4, 0, {});
    await moc(s, 3, 'k0-0', 1, 12, 8, 4, 0, {});
    await rpc('gt_report_v2', s.code, s.nguoi[0].key, 'k0-0', 1, 0, 3, 11, 4);
    await lui(s, 120);
    assert.equal(kq(await rpc('gt_quet_han', s.code, s.nguoi[0].key), 'k0-0'), null);
  });

  await t.test('Đ2-3 bỏ cuộc khi đang dẫn điểm: vẫn thua, lưu riêng tỷ số thực tế và tỷ số tính hạng', async () => {
    const s = await vao(4);
    const T = await rpc('gt_bo', s.code, s.nguoi[1].key, 'k0-1', 1, 8, 3, 'đau chân');
    const m = T.matches.find(x => x.k === 'k0-1');
    assert.deepEqual([m.sa, m.sb, m.by, m.bo, m.ta, m.tb, m.ly], [0, 11, 'forfeit', 1, 8, 3, 'đau chân']);
    assert.equal(T.nhat_ky.some(n => n.loai === 'bo_cuoc' && n.s === 1), true);
  });

  await t.test('Đ2-4 báo vắng chặt chẽ: chặn báo khi chưa có nghĩa vụ; chống ping-pong; xử vắng quá hạn; quay lại sát hạn không bị xử oan', async () => {
    const s = await vao(4);
    // Chưa hẹn sẵn sàng và trận chưa bắt đầu: vào phòng 15 phút vẫn KHÔNG được báo vắng (chặn 2 giờ sáng)
    await rpc('gt_here_v2', s.code, s.nguoi[1].key, 'k0-1', 't1');
    await luiBang(s, 'gt_vang', 'a_tu', 900);
    await assert.rejects(rpc('gt_vang_bao', s.code, s.nguoi[1].key, 'k0-1'), /chưa bắt đầu/);
    // Cả hai bấm sẵn sàng -> phát sinh nghĩa vụ, cần chờ đủ 10 phút (600s)
    await rpc('gt_vao_tran', s.code, s.nguoi[1].key, 'k0-1', 't1', true);
    await rpc('gt_vao_tran', s.code, s.nguoi[2].key, 'k0-1', 't2', true);
    await psql(['-d', DB, '-c', `update gt_vang set a_tu=now() where tour_id=(select id from gt_tour where code='${s.code}')`]);
    await rpc('gt_here_v2', s.code, s.nguoi[1].key, 'k0-1', 't1');
    await luiBang(s, 'gt_vang', 'a_tu', 300); // mới 5 phút < 10 phút -> từ chối
    await assert.rejects(rpc('gt_vang_bao', s.code, s.nguoi[1].key, 'k0-1'), /10 phút/);
    await luiBang(s, 'gt_vang', 'a_tu', 400); // đủ > 10 phút
    let T = await rpc('gt_vang_bao', s.code, s.nguoi[1].key, 'k0-1');
    assert.equal(T.vang.find(v => v.k === 'k0-1').bao_slot, 1);
    // Đối thủ vào 1 giây rồi thoát (b_tu chưa đủ 20s) -> KHÔNG hủy báo vắng
    let h = await rpc('gt_here_v2', s.code, s.nguoi[2].key, 'k0-1', 't2');
    assert.equal(h.huy, false);
    // Ở lại >= 20 giây -> hủy lần 1; lặp lại hủy lần 2; lần 3 KHÔNG hủy nữa (chống né xử vắng)
    for (const lan of [1, 2]) {
      if (lan === 2) await rpc('gt_here_v2', s.code, s.nguoi[2].key, 'k0-1', 't2');
      await luiBang(s, 'gt_vang', 'b_tu', 25);
      h = await rpc('gt_here_v2', s.code, s.nguoi[2].key, 'k0-1', 't2');
      assert.equal(h.huy, true, 'hủy lần ' + lan);
      // Báo vắng lại (lúc này trận đã có bat_dau nên chỉ cần 5 phút)
      await luiBang(s, 'gt_vang', 'b_cuoi', 400);
      await rpc('gt_here_v2', s.code, s.nguoi[1].key, 'k0-1', 't1');
      await luiBang(s, 'gt_vang', 'a_tu', 400);
      await rpc('gt_vang_bao', s.code, s.nguoi[1].key, 'k0-1');
    }
    // Lần 3: huy_lan đã bằng 2 -> vào phòng không reset đồng hồ ân hạn nữa
    await rpc('gt_here_v2', s.code, s.nguoi[2].key, 'k0-1', 't2');
    await luiBang(s, 'gt_vang', 'b_tu', 30);
    h = await rpc('gt_here_v2', s.code, s.nguoi[2].key, 'k0-1', 't2');
    assert.equal(h.huy, false);
    // Hết hạn ân hạn -> chốt xử vắng cho người chờ (ghế 1 thắng 11-0, bo_slot = 2)
    await luiBang(s, 'gt_vang', 'han', 1000);
    await luiBang(s, 'gt_vang', 'bao_luc', 1000);
    await luiBang(s, 'gt_vang', 'a_cuoi', 1000);
    T = await rpc('gt_vang_chot', s.code, s.nguoi[1].key, 'k0-1');
    const mk = T.matches.find(x => x.k === 'k0-1');
    assert.deepEqual([mk.sa, mk.sb, mk.by, mk.bo], [11, 0, 'forfeit', 2]);

    // Trận k0-0: đối thủ quay lại đúng sát hạn -> không bị xử oan; người báo mất kết nối > 60s -> không báo vắng được
    await moc(s, 0, 'k0-0', 1, 4, 3, 2, 0, {});
    await moc(s, 3, 'k0-0', 1, 4, 3, 2, 0, {});
    await rpc('gt_here_v2', s.code, s.nguoi[0].key, 'k0-0', 't0');
    await luiBang(s, 'gt_vang', 'a_cuoi', 120); // người báo cũng mất mạng > 60s
    await assert.rejects(rpc('gt_vang_bao', s.code, s.nguoi[0].key, 'k0-0'), /đang có mặt/);
    await rpc('gt_here_v2', s.code, s.nguoi[0].key, 'k0-0', 't0');
    await luiBang(s, 'gt_vang', 'a_tu', 350);
    await luiBang(s, 'gt_vang', 'b_cuoi', 350);
    await rpc('gt_vang_bao', s.code, s.nguoi[0].key, 'k0-0');
    // Đối thủ vừa ping lúc sát hạn (hạn vừa hết 5 giây nhưng đối thủ đang trực tuyến)
    await luiBang(s, 'gt_vang', 'han', 905);
    await luiBang(s, 'gt_vang', 'bao_luc', 905);
    await luiBang(s, 'gt_vang', 'a_cuoi', 905);
    await rpc('gt_here_v2', s.code, s.nguoi[3].key, 'k0-0', 't3');
    T = await rpc('gt_vang_chot', s.code, s.nguoi[0].key, 'k0-0');
    assert.equal(kq(T, 'k0-0'), null); // không xử oan khi đối thủ vừa quay lại sát hạn
  });

  await t.test('Đ2-5 mở lại trận: không có người trung lập thì đánh tiếp từ mốc chung (không xóa 10-2 về 0-0); đồng thuận mở lại chặn khi vòng sau đã bắt đầu', async () => {
    // Giải 2 người thật + 2 máy (không còn ai trung lập cho trận 0 gặp 1)
    const s = await sanh(2);
    await rpc('gt_start', s.code, s.owner, may(2), [0, 2, 3, 1]); // k0-0: 0-1, k0-1: 2-3 (sim)
    await moc(s, 0, 'k0-0', 1, 12, 10, 2, 0, {});
    await moc(s, 1, 'k0-0', 1, 12, 10, 2, 0, {});
    await bao(s, 0, 'k0-0', 0, 1, 11, 2);
    await bao(s, 1, 'k0-0', 0, 1, 2, 11);
    await assert.rejects(rpc('gt_mo_lai', s.code, s.nguoi[1].key, 'k0-0', 'tiep'), /chưa hết hạn/);
    await lui(s, 1900);
    const T = await rpc('gt_mo_lai', s.code, s.nguoi[1].key, 'k0-0', 'tiep');
    assert.equal(T.bao.length, 0);
    // Mốc chung 10-2 vẫn còn nguyên! Không bị xóa về 0-0
    assert.deepEqual([T.moc[0].chung.sa, T.moc[0].chung.sb], [10, 2]);

    // Đồng thuận mở lại trận bỏ cuộc: được khi vòng sau chưa bắt đầu, bị chặn khi vòng sau đã có mốc/kết quả
    const s2 = await vao(4);
    await rpc('gt_bo', s2.code, s2.nguoi[2].key, 'k0-1', 1, 4, 2, null);
    await rpc('gt_mo_lai', s2.code, s2.nguoi[1].key, 'k0-1', 'lai');
    let T2 = await rpc('gt_mo_lai', s2.code, s2.nguoi[2].key, 'k0-1', 'lai');
    assert.equal(kq(T2, 'k0-1'), null); // đã mở lại thành công
    // Bây giờ chốt k0-0, chốt bỏ cuộc k0-1, bắt đầu chung kết k1-0 (lưu mốc) -> không được tự mở lại k0-1 nữa
    await hai(s2, 'k0-0', 0, 3, 11, 3);
    await rpc('gt_bo', s2.code, s2.nguoi[2].key, 'k0-1', 1, 4, 2, null);
    await moc(s2, 0, 'k1-0', 1, 2, 1, 1, 0, {});
    await rpc('gt_mo_lai', s2.code, s2.nguoi[1].key, 'k0-1', 'lai');
    await assert.rejects(rpc('gt_mo_lai', s2.code, s2.nguoi[2].key, 'k0-1', 'lai'), /vòng sau đã bắt đầu/);
  });

  await t.test('Đ2-6 chuyển quyền chủ giải 2 bước, thu hồi quyền chủ cũ và phân xử thay (gồm 2 người phân xử cùng lúc)', async () => {
    const s = await vao(4);
    await assert.rejects(rpc('gt_chuyen_chu', s.code, s.owner, 0), /đang là chủ giải/);
    let T = await rpc('gt_chuyen_chu', s.code, s.owner, 2);
    assert.equal(T.owner_pend, 2);
    await assert.rejects(rpc('gt_nhan_chu', s.code, s.nguoi[1].key, true), /không phải người được đề nghị/);
    T = await rpc('gt_nhan_chu', s.code, s.nguoi[2].key, true);
    assert.deepEqual([T.owner_slot, T.owner_pend], [2, null]);
    // Quyền chủ cũ (ghế 0) bị thu hồi ngay
    await assert.rejects(rpc('gt_xu', s.code, s.owner, 'k0-1', 1, 2, 11, 5, 'owner', 'x'), /chủ giải/);
    await assert.rejects(rpc('gt_cancel', s.code, s.owner), /chủ giải/);
    // Chủ mới (ghế 2) không tự phân xử trận của mình (k0-1), nhưng phân xử được trận của chủ cũ (k0-0)
    await assert.rejects(rpc('gt_xu', s.code, s.nguoi[2].key, 'k0-1', 1, 2, 5, 11, 'owner', 'x'), /chính mình/);
    // Tranh chấp ở trận k0-1 (có chủ giải mới ghế 2): hai người trung lập (0 và 3) cùng phân xử đồng thời -> chỉ 1 người thành công
    await bao(s, 1, 'k0-1', 1, 2, 11, 8);
    await bao(s, 2, 'k0-1', 1, 2, 8, 11);
    const rs = await Promise.allSettled([
      rpc('gt_xu_thay', s.code, s.nguoi[0].key, 'k0-1', 1, 2, 11, 8, 'owner', 'xem trực tiếp'),
      rpc('gt_xu_thay', s.code, s.nguoi[3].key, 'k0-1', 1, 2, 8, 11, 'owner', 'xem lại'),
    ]);
    assert.deepEqual(rs.map(x => x.status).sort(), ['fulfilled', 'rejected']);
    // Trận k0-0 (chủ giải ghế 2 trung lập): người trung lập ghế 1 phải chờ chủ giải 30 phút mới được xử thay
    await bao(s, 0, 'k0-0', 0, 3, 11, 6);
    await bao(s, 3, 'k0-0', 0, 3, 6, 11);
    await assert.rejects(rpc('gt_xu_thay', s.code, s.nguoi[1].key, 'k0-0', 0, 3, 11, 6, 'owner', 'sớm'), /chưa hết hạn/);
    await lui(s, 1900);
    T = await rpc('gt_xu_thay', s.code, s.nguoi[1].key, 'k0-0', 0, 3, 11, 6, 'owner', 'quá hạn chủ giải');
    const m0 = T.matches.find(x => x.k === 'k0-0');
    assert.deepEqual([m0.sa, m0.sb, m0.xu], [11, 6, 1]);
  });

  await t.test('Đ2-7 chống mở nhiều tab, tiếp quản thiết bị mới và gói tin phiên cũ bị bỏ qua', async () => {
    const s = await vao(4);
    await rpc('gt_vao_tran', s.code, s.nguoi[1].key, 'k0-1', 'tab1', false);
    await moc(s, 1, 'k0-1', 1, 2, 2, 0, 0, {}, 'tab1');
    // Tab 2 chưa tiếp quản gọi thẳng bị chặn
    await assert.rejects(moc(s, 1, 'k0-1', 1, 3, 3, 0, 0, {}, 'tab2'), /thiết bị hoặc tab khác/);
    await assert.rejects(rpc('gt_here_v2', s.code, s.nguoi[1].key, 'k0-1', 'tab2'), /thiết bị hoặc tab khác/);
    // Thiết bị mới tiếp quản hợp lệ -> tab1 bị chặn ngay
    await rpc('gt_vao_tran', s.code, s.nguoi[1].key, 'k0-1', 'tab2', false);
    await moc(s, 1, 'k0-1', 1, 3, 3, 0, 0, {}, 'tab2');
    await assert.rejects(moc(s, 1, 'k0-1', 1, 4, 4, 0, 0, {}, 'tab1'), /thiết bị hoặc tab khác/);
    // Đánh lại từ đầu tăng phien lên 2 -> gói tin của phien=1 gửi muộn bị bỏ qua
    await bao(s, 1, 'k0-1', 1, 2, 11, 4);
    await rpc('gt_lai', s.code, s.nguoi[2].key, 'k0-1');
    await rpc('gt_lai', s.code, s.nguoi[1].key, 'k0-1');
    const rCu = await moc(s, 1, 'k0-1', 1, 10, 9, 8, 0, {}, 'tab2');
    assert.equal(rCu.cu, true);
    assert.equal(rCu.phien, 2);
    const T = await rpc('gt_report_v2', s.code, s.nguoi[1].key, 'k0-1', 1, 1, 2, 11, 4);
    assert.equal(T.bao.length, 0); // báo cáo phiên cũ bị bỏ qua
  });

  // ---------- Đợt 3: sẵn sàng phòng chờ và bảng phụ xét hòa vòng tròn ----------
  await t.test('Đ3-1 sẵn sàng phòng chờ (gt_ss_sanh), sv=4 và chủ mới tự sẵn sàng khi nhận quyền', async () => {
    const s = await sanh(3, { fmt: 'ko', max: 4, rules: 'fast', tb: 'mini' });
    let T = await rpc('gt_get', s.code);
    assert.equal(T.sv, 4);
    assert.deepEqual(T.players.map(p => [p.slot, p.ready]), [[0, true], [1, false], [2, false]]);
    T = await rpc('gt_ss_sanh', s.code, s.nguoi[1].key, true);
    assert.deepEqual(T.players.map(p => [p.slot, p.ready]), [[0, true], [1, true], [2, false]]);
    T = await rpc('gt_ss_sanh', s.code, s.nguoi[1].key, false);
    assert.equal(T.players.find(p => p.slot === 1).ready, false);
    // Chuyển quyền chủ giải trong phòng chờ cho ghế 2 -> ghế 2 tự sẵn sàng
    await rpc('gt_chuyen_chu', s.code, s.owner, 2);
    T = await rpc('gt_nhan_chu', s.code, s.nguoi[2].key, true);
    assert.equal(T.owner_slot, 2);
    assert.equal(T.players.find(p => p.slot === 2).ready, true);
    // Bắt đầu giải rồi thì không gọi gt_ss_sanh được nữa
    await rpc('gt_start', s.code, s.nguoi[2].key, [], [0, 1, 2]);
    await assert.rejects(rpc('gt_ss_sanh', s.code, s.nguoi[1].key, true), /phòng chờ/);
  });

  await t.test('Đ3-2 hòa 3 người vòng tròn: giải mới (tb=mini) xét bảng phụ giữa nhóm hòa, giải cũ giữ nguyên thứ tự cũ', async () => {
    // 4 người vòng tròn [0,1,2,3]: r1-0 (0-3), r1-1 (1-2), r2-0 (2-0), r2-1 (3-1), r3-0 (0-1), r3-1 (2-3)
    const chayRR = async cfg => {
      const s = await vao(4, { fmt: 'rr', max: 4, to: 11, ...cfg }, [0, 1, 2, 3]);
      await hai(s, 'r1-0', 0, 3, 11, 9);  // 0 thắng 3 (+2)
      await hai(s, 'r2-1', 3, 1, 0, 11);  // 1 thắng 3 (+11)
      await hai(s, 'r3-1', 2, 3, 11, 8);  // 2 thắng 3 (+3)
      await hai(s, 'r3-0', 0, 1, 11, 5);  // 0 thắng 1 (+6)
      await hai(s, 'r1-1', 1, 2, 11, 9);  // 1 thắng 2 (+2)
      return hai(s, 'r2-0', 2, 0, 12, 10); // 2 thắng 0 (+2) -> hòa 3 người 2 thắng: tổng HS 1(+7)>0(+6)>2(+3), bảng phụ 0(+4)>2(0)>1(-4)
    };
    const Tcu = await chayRR({});
    const Tmoi = await chayRR({ tb: 'mini', rules: 'fast' });
    assert.deepEqual([Tcu.state, Tcu.champ], ['done', 1]);
    assert.deepEqual([Tmoi.state, Tmoi.champ], ['done', 0]);
  });

  // ---------- Đợt 4 (2.1): Phân hạng đầy đủ 8 người và 2 chế độ thời gian giải ----------
  await t.test('Đ4-1 thể thức Phân hạng đầy đủ 8 người (12 trận, 3 vòng): chỉ chốt giải khi xong cả 4 trận Vòng 3', async () => {
    // draw=[0..7] -> Vòng 1: p0-0(0,7), p0-1(3,4), p0-2(1,6), p0-3(2,5)
    const s = await vao(8, { fmt: 'ph', max: 8, to: 11, rules: 'fast' }, [0, 1, 2, 3, 4, 5, 6, 7]);
    await hai(s, 'p0-0', 0, 7, 11, 4); // W=0, L=7
    await hai(s, 'p0-1', 3, 4, 11, 6); // W=3, L=4
    await hai(s, 'p0-2', 1, 6, 11, 5); // W=1, L=6
    await hai(s, 'p0-3', 2, 5, 11, 8); // W=2, L=5
    // Vòng 2: nhánh trên p1-0(0,3), p1-1(1,2); nhánh dưới p1-2(7,4), p1-3(6,5)
    await hai(s, 'p1-0', 0, 3, 11, 7); // W=0, L=3
    await hai(s, 'p1-1', 1, 2, 11, 9); // W=1, L=2
    await hai(s, 'p1-2', 7, 4, 5, 11); // W=4, L=7
    await hai(s, 'p1-3', 6, 5, 11, 3); // W=6, L=5
    // Vòng 3: Chung kết p2-0(0,1) xong TRƯỚC -> giải CHƯA đóng vì còn tranh hạng 3, 5, 7
    let T = await hai(s, 'p2-0', 0, 1, 11, 8);
    assert.deepEqual([T.state, T.champ], ['play', null]);
    await hai(s, 'p2-1', 3, 2, 11, 6); // hạng 3: 3, hạng 4: 2
    await hai(s, 'p2-2', 4, 6, 11, 9); // hạng 5: 4, hạng 6: 6
    T = await hai(s, 'p2-3', 7, 5, 6, 11); // hạng 7: 5, hạng 8: 7 -> đủ 12 trận, chốt giải!
    assert.deepEqual([T.state, T.champ], ['done', 0]);
    assert.equal(T.matches.length, 12);
  });

  await t.test('Đ4-2 hai chế độ thời gian giải (nhanh vs tu_do) trong gt_han', async () => {
    const sNhanh = await sanh(3, { fmt: 'ko', max: 4, che_do: 'nhanh' });
    const sTuDo = await sanh(3, { fmt: 'ko', max: 4, che_do: 'tu_do' });
    const tn = await rpc('gt_get', sNhanh.code);
    const tt = await rpc('gt_get', sTuDo.code);
    assert.equal(tn.han.an_han, 900);
    assert.equal(tn.han.cho_xac_nhan, 1800);
    assert.equal(tt.han.an_han, 1800);
    assert.equal(tt.han.cho_xac_nhan, 43200);
    assert.equal(tt.han.cho_chu_xu, 43200);
    assert.equal(tt.han.san_sang_hieu_luc, 86400);
  });
});
