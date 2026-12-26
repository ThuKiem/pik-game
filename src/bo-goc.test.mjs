// Bộ Basic: bộ mặc định của từng nhân vật đúng như tranh sảnh (site/bo-goc.mjs, docs/bo-mac-dinh.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { MON_GOC, BANG_THEM, coGoc, laGoc, laThem, boGoc, maHinh, tenGoc, monDung, datMon, lapBoGoc, macBoGoc, duBoGoc } from '../site/bo-goc.mjs';
import { CH } from '../site/nhan-vat.mjs';
const votMau = fs.readFileSync(new URL('../site/vot-goc-3d.mjs', import.meta.url), 'utf8');
const NGUOI = [...Object.keys(CH), 'serene', 'ren', 'luiza', 'marcus', 'mrpick'], O = Object.keys(MON_GOC), co = p => fs.existsSync(new URL('../site/' + p, import.meta.url)), moi = () => lapBoGoc({ vot: 'vot-go', bong: null, giay: null, pk: [] });

test('14 người đều có vợt, giày, vớ riêng và đủ hình cho mọi món trong bộ', () => {
  assert.equal(NGUOI.length, 14);
  for (const k of NGUOI) {
    assert.ok(co(`items/o/bo-basic-${k}.webp`) && co(`items/mat/vot-basic-${k}.webp`) && new RegExp(`\\b${k}: \\['#[0-9a-f]{6}', '#[0-9a-f]{6}'\\]`).test(votMau), k);
    for (const o of O) { const f = `items/o/${maHinh(MON_GOC[o], k)}.webp`; assert.ok(co(f), f); if (coGoc(o, k)) assert.match(f, new RegExp(`-basic-${k}\\.webp$`)); assert.ok(tenGoc(o, k), k + o); }
  }
  for (const id of Object.values(BANG_THEM)) assert.ok(co(`items/deo/${id}.webp`), id);
});
test('món trong tranh thì không vẽ thêm, món đeo thêm và món Cửa hàng vẫn vẽ', () => {
  assert.deepEqual(boGoc({ vot: 'vot-go', giay: 'giay-basic', mu: 'mu-basic', tay: 'bang-basic', kinh: 'kinh-basic', vo: 'vo-song' }, 'su'), { mu: 'mu-basic', kinh: 'kinh-basic', vo: 'vo-song' });
  assert.deepEqual(boGoc({ vot: 'vot-go', mu: 'mu-basic', kinh: 'kinh-basic' }, 'lan'), {}); assert.ok(laGoc('vot-go', 'camille-ck') && laThem('bang-basic', 'ian') && !laGoc('vot-carbon', 'su'));
});
test('người mới và dữ liệu cũ mặc sẵn đúng Bộ Basic, chỉ lấp một lần', () => {
  for (const k of NGUOI) assert.ok(duBoGoc(moi(), k), k);
  const e = lapBoGoc({ vot: 'vot-carbon', giay: 'giay-bam', kinh: null, mu: null, pk: ['bang-tay', null] }); assert.deepEqual([e.vot, e.giay, e.kinh, e.pk], ['vot-carbon', 'giay-bam', 'kinh-basic', ['bang-tay', 'vo-basic']]);
  e.giay = null; assert.equal(lapBoGoc(e).giay, null);
});
test('tranh không có mũ thì Mũ Basic chỉ tính khi tự đeo thêm, và nhớ riêng từng người', () => {
  const e = moi(); assert.equal(monDung(e, 'su').mu, null); assert.equal(monDung(e, 'moon').mu, 'mu-basic');
  datMon(e, 'mu', 'mu-basic', 'su'); assert.equal(monDung(e, 'su').mu, 'mu-basic'); assert.equal(monDung(e, 'kens').mu, null); assert.ok(!duBoGoc(e, 'su') && duBoGoc(e, 'moon'));
  datMon(e, 'mu', null, 'su'); assert.equal(monDung(e, 'su').mu, null); assert.equal(monDung(e, 'moon').mu, 'mu-basic', 'tháo mũ của Su không làm mất mũ của Moon'); assert.equal(e.them, undefined);
  datMon(e, 'tay', 'bang-song', 'ian'); datMon(e, 'tay', null, 'ian'); assert.equal(e.pk[0], null); // món dùng chung thì tháo như trước
});
test('nút Bộ Basic đưa mọi ô về món trong tranh', () => {
  const e = { vot: 'vot-carbon', giay: 'giay-bam', mu: null, kinh: 'kinh-lua', pk: ['bang-tay', 'vo-song'], bg: 1, them: { su: ['mu'], ian: ['tay'] } }; macBoGoc(e, 'su');
  assert.ok(duBoGoc(e, 'su')); assert.deepEqual(e.them, { ian: ['tay'] });
});
