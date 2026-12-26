// Mở nhân vật ẩn (docs/nhan-vat-an.md, mục Mở một nhân vật): đồ đạc đủ sẵn, ghi mã vào MO là mở, giải đang dở và bộ sưu tập giữ nguyên.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { CH, TRAIT, TRAIT_MO, NV, NV_GOC, NV_CU, NV_TRUOC, MO, AN, coTrongDs, nha } from '../site/nhan-vat.mjs';
import { createTourMatch, tourPick } from '../site/world-tour-tran.mjs';
import { SEASON } from '../site/world-tour.mjs';
import * as SN from '../site/su-nghiep.mjs';
import { deo } from '../site/portrait-deo.mjs';
import { MU, HINH, anhMu, maMu } from '../site/portrait-mu.mjs';
import { HINH as GD } from '../site/tour/giai-dau-ui.mjs';
import { nhanVatNu } from '../site/shop-art.mjs';
import { cua, cat, lap } from '../scripts/tai-nguyen.mjs';

const BON = ['serene', 'ren', 'marcus', 'luiza'], CHIN = ['moon', 'truu', 'lyn', 'su', 'ian', 'kens', 'minh', 'lan', 'camille'];
const doc = f => fs.readFileSync('site/' + f, 'utf8'), co = f => assert.ok(fs.existsSync('site/' + f), f);
// bản sao mã game với công tắc đã bật
const tam = fs.mkdtempSync(path.join(os.tmpdir(), 'mo-')); test.after(() => fs.rmSync(tam, { recursive: true, force: true }));
async function ban(mo) {
  const d = path.join(tam, mo.join('-')); fs.cpSync('site', d, { recursive: true, filter: p => { const r = path.relative('site', p); return !/^(an|full|items|lib|courts|san|sfx|cards|av|neon|shop[\\/].*webp)$/.test(r) && (fs.statSync(p).isDirectory() || /\.(mjs|js|json)$/.test(p)); } });
  const f = path.join(d, 'nhan-vat.mjs'), s = fs.readFileSync(f, 'utf8'), a = 'export const MO=[];'; assert.ok(s.includes(a), 'công tắc MO'); fs.writeFileSync(f, s.replace(a, `export const MO=${JSON.stringify(mo)};`));
  const nap = m => import(pathToFileURL(path.join(d, m)).href); return { nv: await nap('nhan-vat.mjs'), sn: await nap('su-nghiep.mjs'), tran: await nap('world-tour-tran.mjs') };
}

test('MO-1 chưa mở ai: danh sách, chỉ số, chiêu của bốn người y như trước', () => {
  assert.deepEqual(MO, []); assert.deepEqual(NV, CHIN); assert.deepEqual(NV_GOC, CHIN); for (const k of BON) assert.ok(!coTrongDs(k) && nha(k) === 'an/');
  assert.deepEqual(BON.map(k => TRAIT[k].sp), ['flash', 'softreset', 'thunder', 'speedup']); assert.deepEqual(BON.map(k => [TRAIT[k].reach, TRAIT[k].speed, TRAIT[k].power]), [[1.06, 1.08, 1.02], [1.13, 1.13, 1.04], [1.17, 1.04, 1.15], [1.11, 1.16, 1.08]]);
});
test('MO-2 bốn người có đủ đồ như Camille: tranh mặc từng món, đồ 3D, hình ô, ảnh cầm cúp', () => {
  const bo = fs.readdirSync('site/full/bo').filter(f => f.startsWith('camille-')).map(f => f.slice(8)); assert.ok(bo.length >= 27); // Bộ Cánh Mai của Camille nằm ở full/ve
  const bang = { 'portrait-paddle': 3, 'portrait-shoe': 1, 'portrait-205': 1, 'neon-v2': 1, 'boc-da-3d': 1, 'cosmetics-3d': 1 }, html = doc('index.html'), css = doc('sport-man-con.css'), cssB = doc('sport-b.css');
  for (const k of BON) {
    for (const b of bo) co(`an/full/bo/${k}-${b}`);
    for (const f of [`an/full/${k}.webp`, `an/full/${k}-m.png`, `an/full/${k}-g.png`, `an/full/deo/${k}.webp`, `an/kinh-${k}.glb`, `an/neon/${k}.mask.png`, `an/neon/${k}.mep.bin`, `an/san/wt-thang-${k}.webp`, `items/o/bo-basic-${k}.webp`, `items/o/mu-basic-${k}.webp`]) co(f);
    for (const id of [...Object.keys(MU).filter(i => !i.startsWith('mu-basic')), maMu('mu-basic', k)]) anhMu(id, k).forEach(co); assert.ok(HINH[k]);
    for (const m of Object.keys(deo.moon).filter(m => !m.startsWith('xoa-'))) assert.ok(deo[k][m]?.length, k + ' ' + m); for (const m of Object.values(deo[k]).flat()) assert.ok(m.every(Number.isInteger));
    for (const [f, n] of Object.entries(bang)) assert.ok(doc(f + '.mjs').match(new RegExp(`\\b${k}: ?[\\[{]`, 'g'))?.length >= n, f + ' ' + k);
    assert.ok(GD[k]?.than.length === 5 && GD[k].mat.length === 3); assert.match(doc('shop/try-on.mjs'), new RegExp(k + ': -\\d')); assert.match(css, new RegExp(`data-k="${k}"\\] \\{--tam:[^}]*--de:`)); assert.ok(cssB.includes(`[data-char=${k}]{--tint`));
    assert.match(html.slice(html.indexOf('const HZ8=')).slice(0, 1500), new RegExp(k + ':\\{w:')); assert.match(html.slice(html.indexOf('const lcTips={')).slice(0, 2500), new RegExp(`\\n ${k}:\\['`)); assert.match(doc('world-tour-ui.mjs'), /k==='mrpick'\?'\.png':'\.webp'/);
  }
  assert.ok(nhanVatNu.has('serene') && nhanVatNu.has('luiza') && !nhanVatNu.has('ren') && !nhanVatNu.has('marcus'));
});
test('MO-3 bật công tắc: hiện trong danh sách chọn, chiêu riêng, thôi là khách bất ngờ; người chưa mở vẫn ẩn', async () => {
  for (const mo of [['serene'], ['marcus', 'luiza'], BON]) {
    const { nv } = await ban(mo); assert.deepEqual(nv.NV, [...CHIN, ...mo]); assert.deepEqual(nv.NV_GOC, CHIN); assert.deepEqual(new Set(Object.keys(nv.CH)), new Set(nv.NV));
    for (const k of BON) { const m = mo.includes(k); assert.equal(nv.coTrongDs(k), m); assert.equal(nv.chonDuoc(k), m); assert.equal(nv.nha(k), 'an/'); assert.equal(Object.keys(nv.TRAIT).includes(k), m); assert.equal(Object.keys(nv.AN).includes(k), !m); assert.ok(nv.AN[k]); assert.deepEqual({ ...nv.TRAIT[k] }, m ? { ...TRAIT_MO[k] } : { ...TRAIT[k] }); }
    let h = 7; const R = () => (h = (h * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 4000; i++) assert.ok(!mo.includes(nv.anChoCup('hard', R)?.ma));
  }
  const tat = [...NV, ...NV_CU].map(k => TRAIT[k]).concat(Object.values(TRAIT_MO)); assert.equal(new Set(tat.map(t => t.sp)).size, 14); assert.equal(new Set(tat.map(t => t.spName)).size, 14);
  for (const [k, t] of Object.entries(TRAIT_MO)) { assert.ok(t.spDesc.length <= 68, k + t.spDesc.length); assert.ok(t.reach >= .9 && t.reach <= 1.13 && t.speed >= .94 && t.speed <= 1.16 && t.power >= .86 && t.power <= 1.13, k); assert.equal(t.bar.length, 3); }
});
const kho = s => { const m = new Map([['pik_wt_v1:guest', JSON.stringify(s)]]); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), doc: () => JSON.parse(m.get('pik_wt_v1:guest')) }; };
const goc = o => ({ v: 2, season: 'mua-1', ev: {}, run: {}, mas: {}, last: null, used: [], open: SEASON.events.map(e => e.id), mates: {}, ...o });
const seo = seed => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
test('MO-4 giải World Tour đang dở: mở thêm bốn người không đổi đối thủ vòng nào, kể cả người ẩn đã chốt gặp', async () => {
  const { nv, tran } = await ban(BON); let gap = 0, moi = 0, t = 1.7e12; const now = () => (t += 1000);
  const cau = (S, r, N, lib) => lib.createTourMatch({ storage: S, chars: [...N.NV, ...N.NV_CU], ds: N.NV, dsCu: N.NV_TRUOC, an: N.AN, tenAn: k => N.CH[k].name, random: r, now }), CU = { NV, NV_CU, NV_TRUOC, AN, CH };
  const di = (br, id) => { const m = br.begin(id); br.gapAn(); br.finish(true, 11, 5); return m; };
  for (let i = 0; i < 60; i++) for (const E of SEASON.events) {
    const S = kho(goc()), a = cau(S, seo(i), CU, { createTourMatch }); a.tour.wtStartEvent(E.id, 'moon', E.dbl ? 'su' : undefined); const S2 = kho(S.doc()), b = cau(S2, seo(i), nv, tran);
    for (let r = 0; r < Math.log2(E.size); r++) { const x = di(a, E.id), y = di(b, E.id); assert.deepEqual([x.opp, x.me, x.mate], [y.opp, y.me, y.mate]); assert.deepEqual(tourPick(x, [...NV, ...NV_CU]), tran.tourPick(y, [...nv.NV, ...nv.NV_CU])); if (BON.includes(x.opp.ch)) gap++; }
    const S3 = kho(goc()), c = cau(S3, seo(i), nv, tran); c.tour.wtStartEvent(E.id, 'moon', E.dbl ? 'su' : undefined); for (let r = 0; r < Math.log2(E.size); r++) { const o = di(c, E.id).opp; if ([o.ch, o.ch2].some(k => BON.includes(k))) moi++; }
  }
  assert.ok(gap > 5, 'có gặp người ẩn ' + gap); assert.ok(moi > 50, 'giải mới gặp người đã mở như đối thủ thường ' + moi);
});
test('MO-5 máy tự chọn người theo hạt giống chung (Giải nhóm, đấu mạng) chỉ trong chín người gốc', () => {
  const h = doc('index.html'); for (const a of ['const all=NV_GOC,f=all.filter', 'all=NV_GOC,bots=[]', 'const f=NV_GOC.filter(k=>k!==pick.ai']) assert.ok(h.includes(a), a);
});
test('MO-6 bộ sưu tập Đội hình vẫn đếm 27 thẻ của chín người; người mở thêm có thẻ riêng nằm cuối', async () => {
  const { sn } = await ban(BON), du = Object.fromEntries(SN.bo.doiHinh.map(id => [id, 1])); assert.deepEqual(sn.bo.doiHinh, SN.bo.doiHinh); assert.equal(sn.bo.doiHinh.length, 27);
  assert.deepEqual(sn.tongBo(du, ['doiHinh']), { co: 27, tong: 27 }); assert.deepEqual(sn.oCua({}, 'doiHinh').slice(27), BON.flatMap(k => [5, 15, 50].map(n => k + '-' + n))); assert.equal(sn.boCua('marcus-15'), 'doiHinh'); assert.equal(SN.boCua('marcus-15'), undefined);
});
test('MO-7 tải trước cho máy chơi khi mất mạng: đã mở thì có đủ tệp của người đó, chưa mở thì không có tệp nào', () => {
  const tep = fs.readdirSync('site/an', { recursive: true }).map(p => 'an/' + p.replaceAll('\\', '/')).filter(p => fs.statSync('site/' + p).isFile()); assert.deepEqual(tep.filter(p => !cua(p)), []);
  for (const k of BON) { const cuaK = tep.filter(p => !cat(p, [k])); assert.ok(cuaK.length >= 40 && cuaK.every(p => cua(p) === k), k); assert.ok(cat(`items/o/bo-basic-${k}.webp`, []) && !cat(`items/o/bo-basic-${k}.webp`, [k]) && !cat(`items/o/mu-basic-${k}.webp`, [k])); }
  assert.ok(!cat('items/o/bo-basic-mrpick.webp', []) && !cat('items/o/bo-basic-moon.webp', [])); assert.ok(!lap().tep.some(e => BON.some(k => new RegExp(`[-/]${k}[-.]`).test(e[0]))));
});
test('MO-8 máy chủ đánh đôi nhận đúng mọi mã đang chọn được', () => {
  const ma = fs.readFileSync('packages/server/src/doubles-room.ts', 'utf8').match(/const CHARS = new Set\(\[([^\]]*)\]\)/)[1].match(/[\w-]+/g); assert.deepEqual(new Set(ma), new Set([...NV, ...NV_CU]), 'mở ai thì thêm mã người đó vào CHARS');
});
