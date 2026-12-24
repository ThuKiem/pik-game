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
  await t.test('tệp vá Đợt 0 cho cùng kết quả với giai-nhom.sql khi chạy đè lên bản cũ', { skip: process.env.GN_GOC && 'đang chạy trên bản gốc' }, async () => {
    const than = f => fs.readFileSync(path.join(ROOT, f), 'utf8').match(/create or replace function public\.gt_start[\s\S]*?end \$\$;/)[0];
    assert.equal(than('supabase/giai-nhom-dot-0.sql'), than('supabase/giai-nhom.sql'));
    await chay('supabase/giai-nhom-dot-0.sql'); await chay('supabase/giai-nhom-dot-0.sql');
    const s = await sanh(4); await s.roi(1); // quyền gọi của anon còn nguyên sau khi thay hàm
    await rpc('gt_start', s.code, s.owner, [], [0, 2, 3]);
  });
  // Lỗi đã tái hiện, sửa ở Đợt 1 cùng luồng hai máy xác nhận kết quả (docs/giai-dau-2-dot-0.md)
  await t.test('Đợt 1: người chơi không tự nhận vô địch khi giải chưa đánh xong', { todo: 'máy chủ còn tin p_champ của máy khách' }, async () => {
    const s = await sanh(4); await rpc('gt_start', s.code, s.owner, [], [0, 1, 2, 3]);
    const T = await rpc('gt_report', s.code, s.nguoi[1].key, 'k0-1', 1, 2, 11, 3, 'play', 1);
    assert.equal(T.state, 'play');
  });
});
