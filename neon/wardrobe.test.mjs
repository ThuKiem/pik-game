// node --test neon/wardrobe.test.mjs — bản thử ?neon=1: sáu bộ Trang phục × 8 nhân vật ở Cửa hàng, Tủ đồ, trong trận.
// Chạy đúng đoạn mã giữa "// ===NEON THỬ===" và "// ===NEON THỬ HẾT===" của game với DOM giả (không cần trình duyệt).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalog } from '../site/shop-catalog.mjs';

const root = new URL('../site/', import.meta.url);
const GAME = readFileSync(new URL('index.html', root), 'utf8');
const SHOP = readFileSync(new URL('shop/index.html', root), 'utf8');
const KITS = ['bo-san-co-co-dien', 'bo-neon-dem', 'bo-pho-den-long', 'bo-cipu', 'bo-retro-80', 'bo-mua-nhiet-doi'];
const ACTORS = ['truu', 'lyn', 'ian', 'kens', 'minh', 'lan', 'moon', 'su'];
const AsyncFunction = (async () => {}).constructor;


function region(src) {
  const a = src.indexOf('// ===NEON THỬ==='), b = src.indexOf('// ===NEON THỬ HẾT===');
  assert.ok(a >= 0 && b > a, 'thiếu mốc NEON THỬ');
  return src.slice(a, b);
}
// Chạy đoạn mã trong phạm vi giả; gán cho biến toàn cục (lookPreview=…) rơi vào scope.
function run(code, scope) {
  const body = code.replaceAll("await import('./neon-v2.mjs')", "await __import('neon')")
    .replaceAll("await import('./shop-catalog.mjs')", "await __import('catalog')");
  return new AsyncFunction('__scope', 'with(__scope){' + body + '\n;return __scope}')(scope);
}

function fakeEl(id) {
  const e = {
    id, hidden: false, disabled: false, textContent: '', innerHTML: '', className: '', value: '', src: '',
    style: { setProperty() {} }, dataset: {}, attrs: {}, options: [], children: [], clicks: 0,
    classList: { set: new Set(), add(c) { this.set.add(c); }, remove(c) { this.set.delete(c); } },
    setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return this.attrs[k]; },
    add(o) { this.options.push(o); if (o.selected || this.options.length === 1) this.value = o.value; },
    append(...children){this.children.push(...children)},prepend(c) { this.children.unshift(c); }, replaceChildren() { this.children = []; },
    querySelector() { return fakeEl('sub'); }, querySelectorAll() { return []; },
    click() { this.clicks++; },
  };
  return e;
}
class Option { constructor(text, value, _d, selected) { Object.assign(this, { text, value, selected }); } }
function storage() {
  const m = new Map();
  return { m, getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) };
}
function deferred() { let resolve, reject; const p = new Promise((a, b) => { resolve = a; reject = b; }); return { p, resolve, reject }; }

// ---------- Trang game (site/index.html) ----------
async function game({ host = 'localhost', search = '?neon=1', session = storage(), prepare } = {}) {
  const els = {}, $ = id => (els[id] ??= fakeEl(id));
  const calls = { neon: [], draw: [], prepare: [], base: { look: 0, mau: 0, char: [] }, show: [], locker: 0 };
  const fits = Object.fromEntries(ACTORS.map(k => [k, {}]));
  const chars = {};
  const vec = () => ({ copy() { return this; }, applyMatrix4() { return this; } });
  const P = { name: 'P' }, AI = { name: 'AI' };
  const scope = {
    location: { hostname: host, search }, URLSearchParams, sessionStorage: session, Object, Promise, Error,
    Option, ART_FX:{}, artSrc:k=>'full/'+k+'.webp',hint(){},setTimeout: () => {}, $,
    document: { createElement: () => (els.new ||= fakeEl('new')) },
    __import: async n => n === 'catalog' ? { catalog } : {
      fits,
      prepare: prepare || (async (k, src) => { calls.prepare.push([k, src]); }),
      neon: (c, on, id) => calls.neon.push([c.key, on, id]),
    },
    CH: Object.fromEntries(ACTORS.map(k => [k, { name: k.toUpperCase() }])),
    pick: { me: 'moon', ai: 'su', mate: 'lan', ai2: 'minh' }, state: 'menu', P,
    S8: { tab: 'all' }, lkBack: '', TABS8: [['mau', 'Màu'], ['vot', 'Vợt']], lookRequest: 0,
    loadCharacter: async k => (chars[k] ??= { key: k, order: [], B: { Hips: { position: vec() } }, hipsRest: vec(), vrm: null }),
    applyLook() {}, dress() {}, eqIds: () => [], initPreview8() {},
    drawPreview8: (c, key, cv, angle) => { calls.draw.push([key, angle, cv]); },
    show: id => calls.show.push(id),
    renderLocker: () => { calls.locker++; },
    lookPreview: async () => { calls.base.look++; },
    renderMau: () => { calls.base.mau++; },
    setAthChar: async (A, key) => { calls.base.char.push(key); A.C = { key }; },
  };
  await run(region(GAME), scope);
  return { scope, els, calls, session, P, AI, review: () => els.shopPreview.neonReview };
}

test('catalog: sáu bộ Trang phục đúng slug, giá không đổi', () => {
  const kits = catalog.filter(i => i.group === 'Trang phục');
  assert.deepEqual(kits.map(i => i.id), KITS);
  for (const i of kits) assert.deepEqual([i.week, i.month, i.buy], [350, 1000, 3000], i.id);
});

test('game: chỉ bật ở localhost với ?neon=1', async () => {
  for (const [host, search] of [['pik.vn', '?neon=1'], ['localhost', ''], ['localhost', '?neon=0']]) {
    const g = await game({ host, search });
    assert.equal(g.els.shopPreview, undefined, host + search);
  }
  for (const host of ['localhost', '127.0.0.1']) assert.ok((await game({ host })).review(), host);
});

test('game: neonReview có 8 nhân vật, 6 bộ, không có API mua', async () => {
  const g = await game();
  const r = g.review();
  assert.equal(g.els.shopPreview.shopApi, null);
  assert.deepEqual(r.roster.map(x => x[0]), ACTORS);
  assert.deepEqual(r.kits.map(x => x[0]), KITS);
  assert.equal(g.scope.TABS8[0][1], 'Bộ đồ');
  for (const k of ['buy', 'rpc', 'quote']) assert.equal(r[k], undefined);
});

test('game: select giữ đội hình hợp lệ, bỏ qua nhân vật lạ', async () => {
  const g = await game(), r = g.review();
  r.select('su');
  assert.deepEqual(g.scope.pick, { me: 'su', ai: 'moon', mate: 'lan', ai2: 'minh' });
  r.select('khong-co');
  assert.equal(r.current(), 'su');
});

test('game: wear lưu riêng từng nhân vật, mở Tủ đồ, không động ví', async () => {
  const g = await game(), r = g.review();
  for (const [i, k] of ACTORS.entries()) { r.select(k); await r.wear(KITS[i % 6]); }
  for (const [i, k] of ACTORS.entries()) assert.equal(g.session.getItem('trial.kit.' + k), KITS[i % 6], k);
  for (const k of g.session.m.keys()) assert.match(k, /^trial\.kit\./);
  assert.equal(g.calls.show.at(-1), 'locker');
  assert.equal(g.scope.S8.tab, 'mau');
  r.select('lan');
  assert.equal(r.worn(), KITS[5]);
  await r.wear('bo-neon-dem');
  assert.equal(r.worn(), 'bo-neon-dem');
});

test('game: khóa cũ trial.bo-neon-dem vẫn đọc được và được thay khi đổi bộ', async () => {
  const s = storage();
  s.setItem('trial.bo-neon-dem.moon', '1');
  s.setItem('trial.bo-neon-dem.su', '0');
  const g = await game({ session: s }), r = g.review();
  assert.equal(r.worn(), 'bo-neon-dem');
  r.select('su');
  assert.equal(r.worn(), null);
  r.select('moon');
  await r.wear('bo-retro-80');
  assert.equal(s.getItem('trial.bo-neon-dem.moon'), null);
  assert.equal(r.worn(), 'bo-retro-80');
  s.setItem('trial.kit.moon', 'vot-den-long');
  assert.equal(r.worn(), null);
});
test('game: Tủ đồ có dropdown nhân vật + 6 bộ, đổi bộ ghi sessionStorage và giữ ID cũ', async () => {
  const g = await game();
  g.scope.renderMau();
  const html = g.els.new.innerHTML;
  for (const id of ['trialChar', 'trialKit', 'trialWear', 'trialShop', 'trialPlay']) assert.ok(html.includes('id="' + id + '"'), id);
  assert.deepEqual(g.els.trialChar.options.map(o => o.value), ACTORS);
  assert.equal(g.els.trialChar.value, 'moon');
  assert.deepEqual(g.els.trialKit.options.map(o => o.value), KITS);
  assert.equal(g.els.trialKit.value, 'bo-neon-dem');
  assert.ok(html.includes('>Trang bị<'));
  g.els.trialKit.value = 'bo-pho-den-long';
  await g.els.trialKit.onchange();
  assert.equal(g.session.getItem('trial.kit.moon'), 'bo-pho-den-long');
  assert.equal(g.calls.locker, 1);
  // Vẽ lại: dropdown chọn bộ đang mặc, nút thành Tháo.
  g.els.trialKit.options = [];
  g.scope.renderMau();
  assert.equal(g.els.trialKit.value, 'bo-pho-den-long');
  assert.ok(g.els.new.innerHTML.includes('>Tháo<'));
  await g.els.trialWear.onclick();
  assert.equal(g.session.getItem('trial.kit.moon'), '');
  g.els.trialChar.value = 'kens';
  g.els.trialChar.onchange();
  assert.equal(g.scope.pick.me, 'kens');
  g.els.trialPlay.onclick();
  assert.equal(g.els.bQuick.clicks, 1);
  g.els.trialShop.onclick();
  assert.equal(g.els.hShop.clicks, 1);
});
test('game: trong trận chỉ người chơi mặc bộ đã chọn của đúng nhân vật', async () => {
  const g = await game(), r = g.review();
  r.select('ian'); await r.wear('bo-retro-80');
  r.select('kens'); await r.wear('bo-san-co-co-dien');
  g.calls.neon.length = 0;
  await g.scope.setAthChar(g.P, 'ian');
  await g.scope.setAthChar(g.AI, 'kens');
  await g.scope.setAthChar(g.P, 'lan');
  assert.deepEqual(g.calls.neon, [['ian', true, 'bo-retro-80'], ['kens', false, 'bo-neon-dem'], ['lan', false, 'bo-neon-dem']]);
});
test('48 lựa chọn giữ ảnh vẽ đến khi vào sân, tải mặt nạ một lần mỗi nhân vật', async()=>{
 const g=await game(), r=g.review();
 assert.equal(r.preview,undefined);
 for(const k of ACTORS){
  r.select(k);
  for(const id of KITS){
   const before=g.calls.neon.length;
   r.wear(id);
   g.scope.lookPreview();
   assert.equal(g.els.lkImg.src,'full/'+k+'.webp');
   assert.equal(g.calls.neon.length,before);
   await g.scope.setAthChar(g.P,k);
   assert.deepEqual(g.calls.neon.at(-1),[k,true,id]);
  }
 }
 assert.equal(g.calls.prepare.length,8);
 assert.throws(()=>r.wear('vot-den-long'));
 assert.doesNotMatch(SHOP,/neonCanvas|neonFront|neonBack/);
 assert.match(SHOP,/trialPortrait/);
});
test('Mặt nạ lỗi dùng đồ gốc và tải lại ở trận sau',async()=>{
 let count=0;
 const g=await game({prepare:async()=>{if(!count++)throw Error('offline')}});
 g.review().wear(KITS[0]);
 assert.equal(count,0);
 await g.scope.setAthChar(g.P,'moon');
 assert.equal(g.calls.neon.at(-1)[1],false);
 await g.scope.setAthChar(g.P,'moon');
 assert.deepEqual(g.calls.neon.at(-1),['moon',true,KITS[0]]);
});

function shopRegion() {
  const a = SHOP.indexOf('// ===NEON THỬ===');
  assert.ok(a >= 0, 'thiếu mốc NEON THỬ trong Cửa hàng');
  const end = SHOP.indexOf('// ===NEON THỬ HẾT===', a);
  const b = SHOP.indexOf('\nrender();', a);
  return SHOP.slice(a, Math.max(end, b));
}
async function shop({ review = true } = {}) {
  const els = {}, el = s => (els[s] ??= fakeEl(s));
  const calls = { wear: [], select: [], tryOn: [], art: [] };
  let me = 'moon';
  const sel = el('#shopChar');
  Object.defineProperty(sel, 'selectedOptions', { get() { return [{ textContent: this.options.find(o => o.value === this.value)?.text }]; } });
  const api = review ? {
    roster: ACTORS.map(k => [k, k.toUpperCase()]), current: () => me,
    select: k => { calls.select.push(k); me = k; },
    wear: async id => { calls.wear.push([me, id]); },
  } : undefined;
  const body = { classList: { set: new Set(), add(c) { this.set.add(c); } } };
  const scope = {
    el, Option, host: { neonReview: api }, baseCatalog: catalog, selectedId: null, previous: undefined,
    colors: [[1, 2]], shoes: [], tryOn: p => calls.tryOn.push(p), art: (e, i) => calls.art.push(i.id),
    document: { createElement: () => fakeEl('x'), body },
  };
  await run(shopRegion() + '\n;__scope.preview=preview;', scope);
  const show = id => { scope.selectedId = id; scope.preview(catalog.find(i => i.id === id)); };
  return { scope, els, calls, body, show };
}

test('shop: cả sáu bộ hiện chân dung + nút Trang bị, món khác thì không', async () => {
  const s = await shop();
  assert.ok(s.body.classList.set.has('trial'));
  for (const id of KITS) {
    s.show(id);
    assert.equal(s.els['#neonCtl'].hidden, false, id);
    assert.equal(s.els['#trialPortrait'].hidden, false, id);
    assert.equal(s.els['#tryOn'].hidden, true, id);
    assert.equal(s.els['#trialPortrait'].src, '../full/moon.webp');
  }
  s.show('vot-den-long');
  assert.equal(s.els['#neonCtl'].hidden, true);
  assert.equal(s.els['#trialPortrait'].hidden, true);
});

test('shop: không có neonReview thì Trang phục dùng ảnh thử thường', async () => {
  const s = await shop({ review: false });
  for (const id of KITS) { s.show(id); assert.equal(s.els['#neonCtl'].hidden, true, id); }
  assert.equal(s.els['#shopChar'].options.length, 0);
  assert.equal(s.els['#neonWear']?.onclick, undefined);
});

test('shop: shopChar có 8 nhân vật, đổi nhân vật gọi select và đổi chân dung', async () => {
  const s = await shop(), sel = s.els['#shopChar'];
  s.show('bo-cipu');
  assert.deepEqual(sel.options.map(o => o.value), ACTORS);
  sel.value = 'kens';
  sel.onchange();
  assert.deepEqual(s.calls.select, ['kens']);
  assert.equal(s.els['#trialPortrait'].src, '../full/kens.webp');
  assert.equal(s.els['#trialPortrait'].alt, 'KENS');
});

test('shop: Trang bị gửi đúng id bộ đang xem cho nhân vật đang chọn', async () => {
  const s = await shop();
  for (const [i, id] of KITS.entries()) {
    s.els['#shopChar'].value = ACTORS[i];
    s.els['#shopChar'].onchange();
    s.show(id);
    s.els['#neonWear'].onclick();
    assert.deepEqual(s.calls.wear.at(-1), [ACTORS[i], id]);
  }
});

test('shop/game: giữ DOM ID và không gọi mua trong đoạn thử', () => {
  for (const id of ['shopChar', 'neonWear', 'neonCtl']) assert.ok(SHOP.includes('id="' + id + '"'), id);
  for (const id of ['trialChar', 'trialPlay', 'trialWear', 'trialShop']) assert.ok(GAME.includes('id="' + id + '"'), id);
  for (const code of [shopRegion(), region(GAME)]) assert.doesNotMatch(code, /buyItem|quoteItem|requestQuote|confirmBuy|syncWallet|\.price|\.buy\b/);
  assert.match(readFileSync(new URL('shop/shop.css', root), 'utf8'), /\.trial \.shop-actions\{display:none\}/);
});
