// So lịch, người vào vòng sau, thứ hạng và nhà vô địch giữa trang web (gnModel) và máy chủ (gt_lich) trên giải ngẫu nhiên.
// Mỗi thể thức GN_SO giải (mặc định 1000), so ở mọi chặng: đang đánh dở, đã xong, và khi có kết quả cũ không còn đúng cặp.
// GN_HAT: hạt giống, in ra khi sai để chạy lại đúng giải đó. Cần PGHOST, không đụng Supabase của game.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const SO = +(process.env.GN_SO || 1000), HAT = +(process.env.GN_HAT || 20261225), DB = 'pik_giai_mp_' + process.pid;
const skip = !process.env.PGHOST && 'đặt PGHOST để chạy kiểm thử cơ sở dữ liệu';
const psql = (db, args, input = '') => execFileSync('psql', ['-X', '-q', '-At', '-v', 'ON_ERROR_STOP=1', '-d', db, ...args], { cwd: ROOT, input, encoding: 'utf8', maxBuffer: 1 << 29 }).trim();

const HTML = fs.readFileSync(path.join(ROOT, 'site/index.html'), 'utf8').replaceAll('\r\n', '\n');
const i = HTML.indexOf('function gnHash('), j = HTML.indexOf('const gnP=');
const g = vm.createContext({ GN_COURTS: ['park'], COURTS_INFO: { park: { name: '' } } });
vm.runInContext(HTML.slice(i, j).replaceAll('\nconst ', '\nvar '), g);

function rng(a) { return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const KHOANG = { rr: [3, 8], ko: [3, 16], gko: [8, 16], ph: [8, 8] };
function taoGiai(fmt, so) {
  const r = rng(HAT + so * 7919 + fmt.length * 104729), n0 = KHOANG[fmt][0] + Math.floor(r() * (KHOANG[fmt][1] - KHOANG[fmt][0] + 1));
  const rnd = n => Math.floor(r() * n), ghe = []; for (let s = 0; ghe.length < n0; s++) if (!s || r() > .15) ghe.push(s); // có ghế trống
  const draw = ghe.map(v => [r(), v]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const T = { code: 'S' + fmt[0] + so.toString(36).toUpperCase().padStart(4, '0'), cfg: { fmt, to: [11, 15, 21][rnd(3)], max: 16, ...(fmt !== 'ko' && r() < .5 ? { tb: 'mini' } : {}) }, draw, matches: [] };
  const tyso = () => { const to = T.cfg.to, lo = [0, 5, 9, to - 2, to - 1 + rnd(4)][rnd(5)], hi = lo >= to - 1 ? lo + 2 : to; return rnd(2) ? [hi, lo] : [lo, hi]; }; // ít giá trị để hay hòa điểm
  const dung = r() < .5 ? Infinity : rnd(30); let dem = 0;
  for (;;) {
    const c = g.gnModel(T).all.filter(m => !m.wait && !m.res); if (!c.length || dem++ >= dung) break;
    const m = c[rnd(c.length)], [sa, sb] = tyso(); T.matches.push(rnd(2) ? { k: m.k, a: m.a, b: m.b, sa, sb } : { k: m.k, a: m.b, b: m.a, sa: sb, sb: sa });
  }
  // một phần ba số giải: chủ giải sửa vài trận đã đánh, các kết quả phía sau có thể không còn đúng cặp
  if (r() < .34) for (let x = 0; x < 1 + rnd(3) && T.matches.length; x++) { const m = T.matches[rnd(T.matches.length)]; [m.sa, m.sb] = tyso(); }
  return T;
}
const gon = L => L.map(m => [m.k, m.a, m.b, m.r ? [m.r.sa, m.r.sb] : null]).sort((a, b) => a[0] < b[0] ? -1 : 1);

test('máy chủ và trang web tính cùng lịch, cùng nhà vô địch', { skip }, async t => {
  psql('postgres', ['-c', `create database ${DB}`]);
  t.after(() => psql('postgres', ['-c', `drop database if exists ${DB} with (force)`]));
  psql(DB, ['-f', 'supabase/test/gia-supabase.sql', '-c', 'create schema if not exists extensions', '-f', 'supabase/giai-nhom.sql']);
  for (const fmt of ['rr', 'ko', 'gko', 'ph']) await t.test(`${fmt}: ${SO} giải, hạt ${HAT}`, () => {
    const L = [...Array(SO)].map((_, x) => taoGiai(fmt, x));
    const ra = psql(DB, ['-f', '-'], `create temp table v(j jsonb);
copy v from stdin csv quote e'\\x01' delimiter e'\\x02';
${L.map(x => JSON.stringify(x)).join('\n')}
\\.
insert into gt_tour(code,name,cfg,state,draw,owner_hash) select j->>'code','T',j->'cfg','play',j->'draw','x' from v;
insert into gt_match(tour_id,mkey,a,b,sa,sb) select t.id,m->>'k',(m->>'a')::int,(m->>'b')::int,(m->>'sa')::int,(m->>'sb')::int from v join gt_tour t on t.code=j->>'code',jsonb_array_elements(j->'matches') m;
select jsonb_build_object('code',code,'l',gt_lich(id)) from gt_tour where cfg->>'fmt'='${fmt}';
`);
    const S = new Map(ra.split('\n').map(x => JSON.parse(x)).map(x => [x.code, x.l])); let xong = 0, lech = 0;
    assert.equal(S.size, SO);
    for (const T of L) {
      const M = g.gnModel(T), s = S.get(T.code), w = M.all.filter(m => !m.wait).map(m => ({ k: m.k, a: m.a, b: m.b, r: m.res }));
      assert.deepEqual(gon(s.m), JSON.parse(JSON.stringify(gon(w))), 'lịch khác nhau: ' + JSON.stringify(T));
      assert.equal(s.champ, M.champ, 'vô địch khác nhau: ' + JSON.stringify(T));
      if (M.champ != null) xong++; if (T.matches.some(x => !w.find(m => m.k === x.k && m.r))) lech++;
    }
    assert.ok(xong > SO / 5 && (fmt === 'rr' || lech > SO / 50), `mẫu thử quá nghèo: ${xong} giải xong, ${lech} giải có kết quả khác cặp`);
    t.diagnostic(`${fmt}: ${xong} giải đã xong, ${lech} giải có kết quả không còn đúng cặp`);
  });
  await t.test('máy gặp máy: cùng tỷ số trên trang web và máy chủ', () => {
    const r = rng(HAT), V = [...Array(2000)].map((_, x) => [Math.floor(r() * 2 ** 30).toString(36).toUpperCase().slice(0, 6), ['r1-0', 'k0-3', 'g2-1-1'][x % 3], [11, 15, 21][x % 3 ^ x % 2] || 11]);
    const S = psql(DB, ['-f', '-'], `select array_to_string(gt_sim(c,k,t),',') from (values ${V.map(([c, k, t], o) => `(${o},'${c}','${k}',${t})`).join(',')}) v(o,c,k,t) order by o;`).split('\n');
    V.forEach(([code, k, to], x) => assert.equal(S[x], g.gnSim({ code, cfg: { to } }, k, 0, 1).slice(2).join(','), code + k));
  });
});
