// Nhân vật ẩn (docs/nhan-vat-an.md): không lọt vào chỗ chọn, tỉ lệ gặp, bảo hiểm lần ba, giải đang dở giữ nguyên, mất mạng có đường lui.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CH, TRAIT, AN, AN_CUP, NV, NV_CU, NV_TRUOC, anChoCup, chonDuoc, coTrongDs, dangGiu, nha as thuMucNv } from '../site/nhan-vat.mjs';
import { SEASON, createWorldTour, chonAn, AN_TI_LE } from '../site/world-tour.mjs';
import { createTourMatch, tourPick, thayAn } from '../site/world-tour-tran.mjs';
import { chuGioiThieu } from '../site/nhan-vat-an-ui.mjs';
import { lap } from '../scripts/tai-nguyen.mjs';
import { deo } from '../site/portrait-deo.mjs';
import { MU, HINH, thuMuc, anhMu } from '../site/portrait-mu.mjs';

const CHIN = ['moon', 'truu', 'lyn', 'su', 'ian', 'kens', 'minh', 'lan', 'camille'], MA = Object.keys(AN), TEP = [...MA, 'camille-ck'];
const ev = id => SEASON.events.find(e => e.id === id), QT = SEASON.events.filter(e => e.region === 'intl').map(e => e.id);
const kho = s => { const m = new Map(s ? [['pik_wt_v1:guest', JSON.stringify(s)]] : []); return { m, getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), doc: () => JSON.parse(m.get('pik_wt_v1:guest')) }; };
const goc = o => ({ v: 2, season: 'mua-1', ev: {}, run: {}, mas: {}, last: null, used: [], open: SEASON.events.map(e => e.id), mates: {}, ...o });
const seo = seed => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
let gio = 1_700_000_000_000; const now = () => (gio += 1000);
const cau = (S, random) => createTourMatch({ storage: S, chars: [...NV, ...NV_CU], ds: NV, dsCu: NV_TRUOC, an: AN, tenAn: k => CH[k].name, random, now });
const buoc = (br, id, thang, gap = true) => { const m = br.begin(id); if (gap) br.gapAn(); return { m, out: br.finish(thang, thang ? 11 : 5, thang ? 5 : 11) }; };
const giai = (br, id, soThang, gap = true) => { br.tour.wtStartEvent(id, 'moon', ev(id).dbl ? 'su' : undefined); const ds = []; for (let i = 0; i <= soThang && i < 3; i++) ds.push(buoc(br, id, i < soThang, gap).m); return ds; };

test('AN-1 không lọt vào danh sách chọn, nhưng đủ dữ liệu, mô hình và tranh', () => {
  assert.deepEqual(NV, CHIN); assert.deepEqual(Object.keys(CH), CHIN); assert.deepEqual(Object.keys(TRAIT).sort(), CHIN.slice().sort()); assert.deepEqual(Object.keys({ ...CH }), CHIN);
  for (const k of CHIN) assert.ok(chonDuoc(k));
  for (const k of TEP) {
    assert.ok(!coTrongDs(k), k); assert.equal(chonDuoc(k), k === 'mrpick', k); assert.equal(CH[k].an, 1); assert.equal(thuMucNv(k), 'an/'); assert.ok(TRAIT[k].spName && TRAIT[k].spDesc.length <= 68);
    for (const f of [CH[k].file, `an/full/${k}.webp`, `an/full/${k}-m.png`, `an/cards/${k}.jpg`, `an/av/${k}.png`, `an/neon/${k}.mask.png`]) assert.ok(fs.existsSync('site/' + f), f);
  }
  for (const x of [undefined, null, '', 'toString', '__proto__', {}]) assert.equal(chonDuoc(x), false);
  assert.deepEqual([CH.serene.h, CH.ren.h, CH.camille.h, CH.marcus.h, CH.luiza.h], [1.66, 1.74, 1.80, 1.94, 1.78]);
});
test('AN-2 không tải trước tệp nào của nhân vật ẩn', () => assert.ok(!lap().tep.some(e => e[0].startsWith('an/') || /(serene|ren|marcus|luiza)\./.test(e[0]))));
test('AN-3 index.html: dữ liệu đã lưu và dữ liệu máy khác gửi phải hỏi chonDuoc, không hỏi CH[mã]', () => {
  const h = fs.readFileSync('site/index.html', 'utf8');
  assert.ok(h.includes('coTrongDs(prefs.me)') && h.includes('coTrongDs(prefs.ai)'));
  for (const x of ['pr.ch', 'p.ch', 'o.ch', 'o.presence.ch', 's.me', 's.ai', 'pCh', 'moc.ct.me', 'moc.ct.ma', 'moc.ct.hm', 'moc.ct.gm', 'cfg.hm', 'cfg.gm', 'd.cfg.hc', 'd.cfg.gc']) {
    assert.ok(h.includes('chonDuoc(' + x + ')'), x); assert.ok(!new RegExp('CH\\[' + x.replace(/\./g, '\\.') + '\\](\\?[^.]|&&|\\)|\\|\\|)').test(h), 'còn CH[' + x + ']');
  }
});
test('AN-4 tỉ lệ: chủ nhà 35%, khách 10% (Mr.Pick một nửa), chỉ từ bán kết; chặng Việt Nam không có', () => {
  for (const E of SEASON.events) {
    const R = seo(7 + E.tier), n = 40000, d = {}, vong = {};
    for (let i = 0; i < n; i++) { const x = chonAn(E, AN, {}, R); if (x) { d[x.ma] = (d[x.ma] || 0) + 1; vong[x.r] = (vong[x.r] || 0) + 1; } }
    if (E.region !== 'intl') { assert.deepEqual(d, {}); continue; }
    const nha = MA.find(k => AN[k].nha === E.id), gan = (a, b) => assert.ok(Math.abs(a / n - b) < .01, E.id + ' ' + a / n + ' ~ ' + b);
    gan(d[nha], .35); gan(d.mrpick, .05); for (const k of MA) if (k !== nha && k !== 'mrpick') gan(d[k], .05 / 3);
    assert.deepEqual(Object.keys(vong), ['1', '2']);
  }
  assert.equal(AN_TI_LE.baoHiem, 2);
});
test('AN-5 mỗi lượt giải tối đa một người ẩn, đúng vòng, không trùng đội mình; tải lại không đổi', () => {
  let gap = 0;
  for (let s = 0; s < 400; s++) for (const id of QT) {
    const S = kho(goc()), br = cau(S, seo(s * 31 + 5)), ds = giai(br, id, 3), an = ds.filter(m => m.opp.an);
    assert.ok(an.length <= 1); if (!an.length) continue; gap++;
    const m = an[0]; assert.ok(m.roundIdx >= 1); assert.equal(m.opp.name, CH[m.opp.an].name);
    assert.equal(m.opp.ch, m.opp.an);
    assert.equal(m.opp.nha, AN[m.opp.an].nha === id); assert.ok(CHIN.includes(m.opp.thay.ch));
    const p = tourPick(m, CHIN); assert.equal(p.ai, m.opp.ch); assert.equal(new Set(Object.values(p)).size, m.dbl ? 4 : 2);
  }
  assert.ok(gap > 400);
  const S = kho(goc()); let r = 0, br; do { S.m.clear(); S.setItem('pik_wt_v1:guest', JSON.stringify(goc())); br = cau(S, seo(++r)); br.tour.wtStartEvent('tokyo-masters', 'moon'); } while (S.doc().run['tokyo-masters'].an?.r !== 1);
  buoc(br, 'tokyo-masters', true); const a = br.begin('tokyo-masters'), b = cau(S, seo(99)).begin('tokyo-masters'); assert.deepEqual(a.opp, b.opp); assert.ok(a.opp.an);
});
test('AN-6 bảo hiểm: hai lần vào bán kết sân nhà chưa gặp thì lần ba chắc chắn gặp ngay ở bán kết', () => {
  for (const [id, ma] of MA.filter(k => AN[k].nha).map(k => [AN[k].nha, k])) {
    const S = kho(goc()), khong = () => .999; // không bao giờ trúng ngẫu nhiên
    giai(cau(S, khong), id, 0); assert.deepEqual(S.doc().an.cho, {}, 'thua tứ kết không tính');
    giai(cau(S, khong), id, 1); assert.equal(S.doc().an.cho[ma], 1);
    giai(cau(S, khong), id, 3); assert.equal(S.doc().an.cho[ma], 2);
    const ds = giai(cau(S, khong), id, 2); assert.equal(ds[1].opp.an, ma); assert.equal(ds[1].roundName, 'Bán kết'); assert.ok(!ds[2].opp.an);
    assert.equal(S.doc().an.cho[ma], undefined, 'gặp rồi thì đếm lại từ đầu'); assert.deepEqual(S.doc().an.gap[ma], { g: 1, t: 1 });
  }
});
test('AN-7 mất mạng: đánh với đối thủ thường của ô đó, không tính đã gặp, bảo hiểm vẫn còn', () => {
  const S = kho(goc({ an: { gap: {}, cho: { ren: 2 } } })), br = cau(S, () => .999);
  br.tour.wtStartEvent('tokyo-masters', 'moon'); buoc(br, 'tokyo-masters', true);
  const m = br.begin('tokyo-masters'); assert.equal(m.opp.an, 'ren'); const thay = m.opp.thay; thayAn(m);
  assert.deepEqual(m.opp, thay); assert.ok(CHIN.includes(tourPick(m, CHIN).ai)); br.finish(false, 3, 11);
  assert.deepEqual(S.doc().an, { gap: {}, cho: { ren: 3 } });
});
test('AN-8 đã gặp, đã thắng: ghi một lần mỗi lượt; thua hoặc chơi lại không ghi thêm; chưa có thưởng', () => {
  const S = kho(goc({ an: { gap: {}, cho: { marcus: 2 } } })), br = cau(S, () => .999);
  br.tour.wtStartEvent('world-finals', 'moon'); buoc(br, 'world-finals', true);
  br.begin('world-finals'); br.gapAn(); br.gapAn(); br.begin('world-finals'); br.gapAn(); br.finish(false, 9, 11);
  assert.deepEqual(br.tour.wtGetSummary().an, { marcus: { gap: 1, thang: 0 } });
});
test('AN-9 giải đang dở từ bản trước: đối thủ mọi vòng giữ nguyên như khi chưa có nhân vật ẩn', () => {
  for (let i = 0; i < 60; i++) for (const id of QT) {
    const run = { id: 'x', eventId: id, char: 'moon', ...(ev(id).dbl ? { mate: 'su' } : {}), seed: 1000 + i * 77, round: 0, res: [], pend: null, n: 0, t: 1 };
    const moi = cau(kho(goc({ run: { [id]: run } })), seo(i)), cu = createTourMatch({ storage: kho(goc({ run: { [id]: structuredClone(run) } })), chars: NV_TRUOC });
    for (let r = 0; r < 3; r++) assert.deepEqual(buoc(moi, id, true).m.opp, buoc(cu, id, true).m.opp);
  }
});
test('AN-10 giải mới: hạt giống và đối thủ thường không đổi so với khi chưa có nhân vật ẩn', () => {
  for (let s = 1; s < 60; s++) {
    const S1 = kho(goc()), S2 = kho(goc()), a = cau(S1, seo(s)), b = createTourMatch({ storage: S2, chars: CHIN, random: seo(s) });
    a.tour.wtStartEvent('tokyo-masters', 'moon'); b.tour.wtStartEvent('tokyo-masters', 'moon');
    for (let r = 0; r < 3; r++) { const x = buoc(a, 'tokyo-masters', true).m.opp, y = buoc(b, 'tokyo-masters', true).m.opp; assert.deepEqual(x.an ? x.thay : x, y); }
  }
});
test('AN-11 dữ liệu hỏng: bỏ người lạ, vòng sai, chặng Việt Nam; không ném lỗi', () => {
  const run = (id, an) => ({ id: 'x', eventId: id, char: 'moon', seed: 5, round: 1, res: [{ won: true, sa: 11, sb: 1 }], pend: null, n: 0, t: 1, an });
  for (const an of [{ ma: 'toString', r: 1 }, { ma: 'ai-do', r: 1 }, { ma: 'ren', r: 0 }, { ma: 'ren', r: 3 }, 'ren', null, []]) { const m = cau(kho(goc({ run: { 'tokyo-masters': run('tokyo-masters', an) } }))).begin('tokyo-masters'); assert.ok(m && !m.opp.an); }
  assert.ok(!cau(kho(goc({ run: { 'arena-finals': run('arena-finals', { ma: 'ren', r: 1 }) } }))).begin('arena-finals').opp.an);
  for (const an of [5, null, { gap: 3, cho: 'x' }, { gap: { ren: 'x', la: { g: 9 } }, cho: { ren: -4, la: 9 } }]) assert.deepEqual(createWorldTour({ storage: kho(goc({ an })), chars: CHIN, an: AN }).wtGetSummary().an, {});
});
test('AN-12 chữ trên màn giới thiệu', () => {
  const m = { dbl: true, roundName: 'Bán kết', opp: { an: 'camille', ch: 'camille', nha: true, que: 'Paris', name2: 'Linh' } };
  assert.deepEqual(chuGioiThieu({ m, ten: 'Camille', note: 'n', chieu: 'c', giai: 'Paris Invitational', gap: { gap: 2, thang: 1 } }), { dau: 'Chủ nhà xuất hiện', ten: 'Camille & Linh', phu: 'Paris · Bán kết Paris Invitational', note: 'n', chieu: 'c', gap: 'Đã gặp 2 lần · thắng 1' });
  assert.equal(chuGioiThieu({ m: { ...m, dbl: false, opp: { ...m.opp, nha: false } }, ten: 'Luiza' }).gap, 'Lần đầu gặp');
});
test('AN-20 Camille có đủ hình mặc từng món, chọn được từ 26/12/2026; Mr.Pick cất ở an/ vẫn đủ hình', () => {
  const co = f => assert.ok(fs.existsSync('site/' + f), f), bo = fs.readdirSync('site/full/bo').filter(f => f.startsWith('moon-')).map(f => f.slice(5));
  assert.ok(coTrongDs('camille')); assert.ok(bo.length >= 27); // Bộ Cánh Mai của tám người đã chuyển sang full/ve (portrait-ve.mjs)
  for (const b of bo) { co('full/bo/camille-' + b); co('an/full/bo/mrpick-' + b); }
  for (const f of ['full/camille-g.png', 'full/mu/camille.webp', 'full/mu/camille-m.png', 'full/deo/camille.webp', 'san/wt-thang-camille.webp', 'kinh-camille.glb', 'neon/camille.mask.png', 'items/o/bo-basic-camille.webp', 'items/o/mu-basic-camille.webp', 'an/kinh-mrpick.glb', 'an/san/wt-thang-mrpick.png', 'an/full/deo/mrpick.webp']) co(f);
  const chung = Object.keys(deo.moon).filter(k => !k.startsWith('xoa-')); assert.ok(chung.length > 25); for (const k of chung) assert.ok(deo.camille[k]?.length, k);
  assert.equal(thuMuc('camille'), 'full/'); assert.equal(thuMuc('mrpick'), 'an/full/'); for (const id of Object.keys(MU)) anhMu(id, 'mrpick').forEach(co); assert.equal(thuMuc('moon'), 'full/'); assert.ok(HINH.camille); for (const id of Object.keys(MU)) anhMu(id, 'camille').forEach(co);
  for (const f of ['portrait-paddle', 'portrait-shoe', 'portrait-205']) assert.match(fs.readFileSync(`site/${f}.mjs`, 'utf8'), /camille:\[/, f);
  for (const m of [Object.keys(deo.camille)].flat()) for (const o of deo.camille[m]) assert.ok(o.every(Number.isInteger), m);
});
test('AN-21 Cúp: chỉ mức Khó, 10% mỗi giải, một người, Bán kết hoặc Chung kết, Mr.Pick hiếm nhất', () => {
  const R = seo(11), n = 200000, d = {}, v = {};
  for (const lvl of ['easy', 'mid', 'pro', undefined]) for (let i = 0; i < 3000; i++) assert.equal(anChoCup(lvl, R), null);
  for (let i = 0; i < n; i++) { const x = anChoCup('hard', R); if (x) { assert.ok(AN[x.ma]); d[x.ma] = (d[x.ma] || 0) + 1; v[x.r] = (v[x.r] || 0) + 1; } }
  const tong = Object.values(d).reduce((a, b) => a + b, 0), gan = (a, b, s) => assert.ok(Math.abs(a - b) < s, a + ' ~ ' + b);
  gan(tong / n, AN_CUP.tiLe, .004); assert.deepEqual(Object.keys(v), ['4', '5']); gan(v[4] / tong, .5, .02);
  for (const k of MA) gan(d[k] / tong, k === 'mrpick' ? 1 / 9 : 2 / 9, .015);
});
test('AN-22 Cúp: ghi đã gặp, đã thắng vào chung sổ với World Tour, không đụng lượt giải đang đánh', () => {
  const S = kho(goc()), br = cau(S, () => .5); br.tour.wtStartEvent('tokyo-masters', 'moon'); const run = JSON.stringify(S.doc().run);
  assert.deepEqual(br.tour.wtGhiAn('ren', false), { gap: 1, thang: 0 }); assert.deepEqual(br.tour.wtGhiAn('ren', true), { gap: 1, thang: 1 });
  assert.deepEqual(br.tour.wtGetSummary().an.ren, { gap: 1, thang: 1 }); assert.equal(JSON.stringify(S.doc().run), run);
  for (const x of ['moon', 'camille-ck', '__proto__', undefined]) assert.equal(br.tour.wtGhiAn(x, true), null);
});
test('AN-23 Cúp: giải lập từ bản trước không có người ẩn nên giữ nguyên đối thủ; sơ đồ chỉ đổi tên sau khi đã gặp', () => {
  const h = fs.readFileSync('site/index.html', 'utf8'), doan = h.slice(h.indexOf('const anCua='), h.indexOf('const grpOf='));
  const f = new Function('CH', 'AN', 'pick', 'myName', doan + ';return{slotName,slotCh,slotNv,anCua}')(CH, AN, { me: 'moon' }, () => 'Mình');
  const t = o => ({ dbl: false, slots: [{ me: true }, ...Array.from({ length: 15 }, (_, i) => ({ name: 'N' + i, ch: 'su' }))], ...o });
  const cu = t(); for (let i = 1; i < 16; i++) assert.deepEqual([f.slotName(cu, i), f.slotCh(cu, i)], ['N' + (i - 1), 'su']);
  const chua = t({ an: { ma: 'camille', r: 5 } }); assert.deepEqual([f.slotName(chua, 8), f.slotCh(chua, 8)], ['N7', 'su']);
  const gap = t({ an: { ma: 'camille', r: 5, g: 1, o: 8 } }); assert.deepEqual([f.slotName(gap, 8), f.slotCh(gap, 8), f.slotNv(gap, 8)], ['Camille', 'camille-ck', '']); assert.equal(f.slotName(gap, 9), 'N8');
  assert.equal(f.anCua(t({ an: { ma: 'constructor', r: 4 } })), null); // dữ liệu lạ: coi như không có
  assert.match(h, /const an=anChoCup\(lvl\)/); assert.ok(!/anChoCup/.test(fs.readFileSync('site/tour/giai-dau-ui.mjs', 'utf8')));
});

// ---- Camille thay Mr.Pick (Trung chốt 25/12/2026, vào game 26/12/2026) ----
const rieng = async ten => import('../site/nhan-vat.mjs?' + ten); // bản nạp riêng: giuCu đổi bảng dùng chung nên không thử trên bản của các bài khác
test('AN-24 Camille vào đúng chỗ Mr.Pick; Luiza làm chủ nhà Paris; Mr.Pick thành khách mời lưu động', () => {
  assert.deepEqual(NV_TRUOC.map(k => k === 'mrpick' ? 'camille' : k), NV); assert.deepEqual(NV_CU, ['mrpick']);
  assert.deepEqual(MA, ['serene', 'ren', 'luiza', 'marcus', 'mrpick']); assert.equal(AN.luiza.nha, 'paris-invitational'); assert.equal(AN.mrpick.nha, undefined);
  assert.ok(AN.camille && !MA.includes('camille')); // giải Paris vào từ trước vẫn đọc được
});
test('AN-25 ai đang dùng Mr.Pick thì giữ: hiện lại trong danh sách, thôi là khách bất ngờ; người khác không đổi', async () => {
  const K = o => { const e = Object.entries(o).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]); return { length: e.length, key: i => e[i][0], getItem: k => e.find(x => x[0] === k)?.[1] ?? null }; };
  for (const [ten, prefs, store, giu] of [
    ['người mới', { me: 'moon' }, {}, false], ['đang chọn', { me: 'mrpick' }, {}, true], ['đã giữ từ trước', { me: 'su', giu: ['mrpick'] }, {}, true],
    ['từng thắng', { me: 'su' }, { 'pik_sn_v1:u:a': { v: 1, mo: {}, may: { m1: { mrpick: 3 } } } }, true], ['từng chơi', { me: 'su' }, { 'pik_sn_v1:guest': { v: 1, mo: { 'choi-mrpick': 5 }, may: {} } }, true],
    ['thạo nghề ở World Tour', { me: 'su' }, { 'pik_wt_v1:u:a': goc({ mas: { mrpick: { m: 2, w: 0, titles: 0, xp: 6 } } }) }, true], ['đang dở giải', { me: 'su' }, { 'pik_wt_v1:guest': goc({ run: { 'park-series': { char: 'mrpick' } } }) }, true],
    ['chỉ gặp làm đối thủ', { me: 'moon', ai: 'mrpick', mate: 'mrpick' }, { 'pik_sn_v1:guest': { v: 1, mo: {}, may: { m1: { ai: 'mrpick', thua: 2, 'ban-mrpick': 4 } } } }, false], ['kho hỏng', { me: 'moon' }, { 'pik_sn_v1:guest': '{hỏng', 'pik_wt_v1:guest': 'null' }, false]
  ]) assert.deepEqual(dangGiu(prefs, K(store)), giu ? ['mrpick'] : [], ten);
  assert.deepEqual(dangGiu({ me: 'mrpick' }, null), ['mrpick']); assert.deepEqual(dangGiu({ me: 'moon' }, null), []);
  const m = await rieng('giu'); assert.ok(!m.giuCu('moon') && !m.giuCu('ren')); assert.ok(m.giuCu('mrpick')); assert.ok(m.giuCu('mrpick'), 'gọi lại không lỗi');
  assert.deepEqual(Object.keys(m.CH), [...CHIN, 'mrpick']); assert.ok(Object.keys(m.TRAIT).includes('mrpick')); assert.ok(!Object.keys(m.AN).includes('mrpick')); assert.deepEqual(m.NV, CHIN);
  const R = seo(3); for (let i = 0; i < 30000; i++) assert.notEqual(m.anChoCup('hard', R)?.ma, 'mrpick');
  assert.deepEqual(Object.keys(CH), CHIN); // bản dùng chung không bị đụng
});
test('AN-26 World Tour đang dở từ bản trước: đối thủ mọi vòng y như danh sách cũ, kể cả khi đó là Mr.Pick; giải mới không có Mr.Pick làm đối thủ thường', () => {
  let coPick = 0;
  for (let i = 0; i < 80; i++) for (const E of SEASON.events) for (const char of ['moon', 'mrpick']) {
    const run = { id: 'x', eventId: E.id, char, ...(E.dbl ? { mate: i % 2 && char !== 'mrpick' ? 'mrpick' : 'su' } : {}), seed: 500 + i * 91, round: 0, res: [], pend: null, n: 0, t: 1 }, n = Math.log2(E.size);
    const moi = cau(kho(goc({ run: { [E.id]: run } })), seo(i)), cu = createTourMatch({ storage: kho(goc({ run: { [E.id]: structuredClone(run) } })), chars: NV_TRUOC });
    for (let r = 0; r < n; r++) { const a = buoc(moi, E.id, true).m, b = buoc(cu, E.id, true).m; assert.deepEqual([a.opp, a.me, a.mate], [b.opp, b.me, b.mate]); assert.deepEqual(tourPick(a, [...NV, ...NV_CU]), tourPick(b, NV_TRUOC)); if ([a.opp.ch, a.opp.ch2].includes('mrpick')) coPick++; }
  }
  assert.ok(coPick > 50);
  let coCam = 0; for (let i = 0; i < 200; i++) { const S = kho(goc()), br = cau(S, seo(i)); for (const m of giai(br, 'tokyo-masters', 3)) { const o = m.opp.thay || m.opp; assert.notEqual(o.ch, 'mrpick'); if (o.ch === 'camille') coCam++; } }
  assert.ok(coCam > 20);
});
test('AN-27 giải mới tự mang danh sách đối thủ: sau này đổi danh sách thì giải đang dở vẫn giữ nguyên', () => {
  const S = kho(goc()), a = cau(S, seo(5)); a.tour.wtStartEvent('park-series', 'moon'); assert.deepEqual(S.doc().run['park-series'].ds, NV);
  const S2 = kho(S.doc()), sau = createTourMatch({ storage: S2, chars: ['serene', ...NV, 'ren'], ds: ['serene', 'ren'], dsCu: ['ren'] });
  for (let r = 0; r < 3; r++) assert.deepEqual(buoc(a, 'park-series', true).m.opp, buoc(sau, 'park-series', true).m.opp);
  for (const ds of [null, 'moon', [], ['moon', 'la'], [1, 2, 3, 4]]) { const d = goc({ run: { 'park-series': { id: 'x', eventId: 'park-series', char: 'moon', seed: 9, round: 0, res: [], pend: null, n: 0, t: 1, ds } } }), m = cau(kho(d)).begin('park-series'); assert.ok(NV_TRUOC.includes(m.opp.ch)); }
});
test('AN-28 giải Paris vào từ trước đã chốt Camille: vẫn gặp Camille, chung kết mặc đầm mận chín; lượt sau chủ nhà là Luiza', () => {
  const run = r => ({ id: 'x', eventId: 'paris-invitational', char: 'moon', mate: 'su', seed: 77, round: 0, res: [], pend: null, n: 0, t: 1, an: { ma: 'camille', r } });
  for (const [r, ch] of [[1, 'camille'], [2, 'camille-ck']]) { const S = kho(goc({ run: { 'paris-invitational': run(r) } })), br = cau(S, () => .999), ds = giai(br, 'paris-invitational', 3); assert.deepEqual([ds[r].opp.an, ds[r].opp.ch, ds[r].opp.nha], ['camille', ch, true]); assert.equal(S.doc().an.cho.luiza, 1); }
});

test('ảnh cầm cúp World Tour: đủ mọi người, đúng tên tệp màn thắng xin', async () => {
  const { existsSync, readFileSync } = await import('node:fs'); const { CH, AN, nha } = await import('../site/nhan-vat.mjs'); const goc = new URL('../site/', import.meta.url);
  assert.match(readFileSync(new URL('world-tour-ui.mjs', goc), 'utf8'), /k==='mrpick'\?'\.png':'\.webp'/);
  for (const k of [...Object.keys(CH), ...Object.keys(AN || {})]) assert.ok(existsSync(new URL(`${nha(k)}san/wt-thang-${k}.${k === 'mrpick' ? 'png' : 'webp'}`, goc)), k);
});
