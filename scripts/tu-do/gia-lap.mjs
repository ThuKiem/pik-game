// Môi trường thử cho Cửa hàng và Tủ đồ: phục vụ site/ tại máy, giả máy chủ Supabase bằng dữ liệu trong bộ nhớ.
// Không có yêu cầu nào ra máy chủ thật: mọi địa chỉ ngoài localhost đều bị chặn hoặc trả lời giả.
// Dùng: PLAYWRIGHT=<thư mục gói playwright> CHROME=<đường dẫn Chrome> node scripts/tu-do/<kịch bản>.mjs
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dailyIds, quote, DAY } from '../../site/shop-catalog.mjs';
import { gearCatalog } from '../../site/gia-trang-bi.mjs';
import { seasons, seasonCatalog, localSeasons } from '../../site/do-mua.mjs';
const trial = process.env.PIK69 === '1';
export const { catalog } = await import(trial ? './catalog69.mjs' : '../../site/shop-catalog.mjs');

const ban = [...catalog, ...gearCatalog, ...seasonCatalog]; // máy chủ thật giữ chung một bảng giá

const SITE = fileURLToPath(new URL('../../site', import.meta.url));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.wasm': 'application/wasm' };
export const KEYS = ['moon', 'truu', 'lyn', 'su', 'ian', 'kens', 'minh', 'lan', 'camille'];
// 7 cỡ màn của kế hoạch nâng cấp
export const SIZES = [[320, 568], [360, 640], [390, 844], [568, 320], [844, 390], [768, 1024], [1366, 768]];

// Máy chủ giả: cùng công thức giá với shop-catalog.mjs, chống trừ lặp theo khóa giao dịch như SQL thật.
// mua = false: máy chủ chưa có bán theo mùa. mua = số: giờ đóng của mọi mùa (thật thì để trống, bán mãi). user().wins là số trận đã thắng trong mùa.
export function fakeServer({ stars = 100000, now = Date.now, mua = true } = {}) {
  const users = new Map(), log = [];
  const user = uid => {
    if (!users.has(uid)) users.set(uid, { stars, rev: 1, invRev: 1, inv: {}, done: new Map(), wins: 0, claimed: {}, profile: null, at: null });
    return users.get(uid);
  };
  const row = (id, e) => ({ id, permanent: !!e.permanent, expiresAt: e.permanent ? null : e.expiresAt, active: !!e.permanent || e.expiresAt > now(),
    rentPaid: e.rentPaid || 0, left: Math.max(0, (ban.find(x => x.id === id)?.buy || 0) - (e.rentPaid || 0)) });
  const dsMua = () => localSeasons(now(), Number.isFinite(mua) ? seasons.map(s => ({ ...s, to: mua })) : seasons);
  const hetMua = id => { const m = seasonCatalog.find(i => i.id === id)?.season; return !!m && !dsMua().some(s => s.id === m); };
  const S = {
    users, user, log, drop: 0, down: false,
    give(uid, id, entry = { permanent: true }) { const u = user(uid); u.inv[id] = { rentPaid: 0, ...entry }; u.invRev++; },
    rpc(uid, fn, b = {}) {
      const u = user(uid), deals = dailyIds(now()), wallet = () => ({ stars: u.stars, rev: u.rev });
      log.push([fn, uid, b]);
      if (fn === 'pik_shop_state') return { now: now(), deals: { ids: deals, pct: 20, endsAt: now() + DAY }, catalog, gear: gearCatalog, wallet: wallet(),
        ...mua && { seasons: dsMua().map(s => ({ ...s, progress: Math.min(s.target, u.wins), claimed: !!u.claimed[s.id] })) },
        inventory: Object.entries(u.inv).map(([id, e]) => row(id, e)), inv_rev: u.invRev, legacy: { item: [], color: [] } };
      if (fn === 'pik_wallet_open') return { ...wallet(), owned: { item: [], color: [] } };
      if (fn === 'pik_star_spend') throw Error('không có món này'); // đường mua cũ đã khóa (20261224150000_gia_trang_bi.sql)
      if (fn === 'pik_event_claim') {
        const s = seasons.find(x => x.id === b.p_event);
        if (!u.claimed[s.id] && u.wins < s.target) return { ok: false, reason: 'not_done', progress: u.wins, target: s.target, wallet: wallet(), inv_rev: u.invRev };
        if (!u.claimed[s.id]) { u.claimed[s.id] = 1; u.inv[s.gift] = { permanent: true }; u.invRev++; }
        return { ok: true, event: s.id, item: s.gift, entry: row(s.gift, u.inv[s.gift]), wallet: wallet(), inv_rev: u.invRev };
      }
      if (trial && catalog.slice(30).some(x => x.id === b.p_item)) throw Error('preview_only');
      const item = ban.find(x => x.id === b.p_item);
      if (fn === 'pik_shop_quote' && hetMua(item.id)) throw Error('Món này đã hết mùa bán.');
      if (fn === 'pik_shop_quote') return { item: item.id, term: b.p_term, ...(quote(item, b.p_term, now(), deals, u.inv[item.id]) || { owned: true }) };
      if (fn === 'pik_shop_buy') {
        if (u.done.has(b.p_key)) return { ...u.done.get(b.p_key), dup: true, wallet: wallet() };
        const q = quote(item, b.p_term, now(), deals, u.inv[item.id]);
        if (!q) return { ok: false, reason: 'owned', wallet: wallet() };
        if (hetMua(item.id)) return { ok: false, reason: 'season', wallet: wallet() };
        if (b.p_max_cost != null && q.cost > b.p_max_cost) return { ok: false, reason: 'price_changed', quote: { item: item.id, term: b.p_term, ...q }, wallet: wallet() };
        if (q.blocked) return { ok: false, reason: 'too_long', wallet: wallet() };
        if (u.stars < q.cost) return { ok: false, reason: 'short', need: q.cost - u.stars, wallet: wallet() };
        u.stars -= q.cost; u.rev++; u.invRev++;
        u.inv[item.id] = { permanent: q.permanent, expiresAt: q.expiresAt, rentPaid: (u.inv[item.id]?.rentPaid || 0) + q.cost };
        const r = { ok: true, cost: q.cost, permanent: q.permanent, entry: row(item.id, u.inv[item.id]), inv_rev: u.invRev };
        u.done.set(b.p_key, r);
        return { ...r, wallet: wallet() };
      }
      return {};
    },
  };
  return S;
}

export async function launch() {
  const dir = process.env.PLAYWRIGHT;
  const { chromium } = await import(dir ? pathToFileURL(join(dir, 'index.mjs')).href : 'playwright');
  const srv = createServer(async (q, r) => {
    try {
      const p = join(SITE, decodeURIComponent(new URL(q.url, 'http://x').pathname));
      const b = trial && p === join(SITE, 'shop-catalog.mjs') ? await readFile(new URL('./catalog69.mjs', import.meta.url)) : await readFile(p.endsWith('\\') || p.endsWith('/') ? join(p, 'index.html') : p);
      // Chỉ máy chủ kiểm tra cục bộ có cầu nối hai trang giả.
      if(process.env.PIK_PAIR==='1' && p===join(SITE,'index.html')){
        r.writeHead(200,{'content-type':'text/html'});
        r.end(b.toString().replace('window.__pik.mpx=MPX;', 'window.__pik.mpx=MPX;window.pair205={mpOnMsg,mpBegin,myCourt};').replace('remoteFx.set(show);','window.seen205=show;remoteFx.set(show);'));
        return;
      }
      if (process.env.MO && p === join(SITE, 'nhan-vat.mjs')) { // MO=serene,ren: thử game như khi đã mở các nhân vật ẩn đó (công tắc MO trong nhan-vat.mjs)
        r.writeHead(200, { 'content-type': MIME['.mjs'] }); r.end(b.toString().replace(/export const MO=\[[^\]]*\]/, 'export const MO=' + JSON.stringify(process.env.MO.split(',')))); return;
      }
      r.writeHead(200, { 'content-type': MIME[extname(p)] || 'application/octet-stream' }); r.end(b);
    } catch { r.writeHead(404); r.end(); }
  });
  await new Promise(done => srv.listen(0, '127.0.0.1', done));
  const gpu = process.env.GPU === '1' ? ['--use-angle=d3d11', '--ignore-gpu-blocklist'] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
  // Trình duyệt chỉ nối được tới máy này: yêu cầu lọt khỏi page.route (tải trước, chạy nền) cũng không ra ngoài.
  const kin = ['--no-proxy-server', '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1'];
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: [...gpu, ...kin] });
  const base = `http://127.0.0.1:${srv.address().port}`;
  return { browser, base, close: async () => { await browser.close(); srv.close(); } };
}

// Mở một "máy" mới (bộ nhớ riêng). uid = null: khách.
export async function openGame(env, server, { uid = 'thu-a', size = [390, 844], prefs = {}, seed = {}, hash = '', init = '', may = {} } = {}) { // may: tuỳ chọn thêm của trình duyệt, vd {hasTouch:true,isMobile:true}
  const context = await env.browser.newContext({ viewport: { width: size[0], height: size[1] }, serviceWorkers: 'block', ...may });
  const page = await context.newPage(), errs = [];
  page.on('pageerror', e => errs.push(e.message));
  await page.route(u => !u.href.startsWith(env.base) && /^https?:/.test(u.protocol), async route => {
    const q = route.request(), u = new URL(q.url());
    if (!/supabase\.co$/.test(u.hostname) || server.down) return route.abort();
    const h = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'content-type': 'application/json' };
    if (q.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: h });
    const who = (q.headers().authorization || '').replace('Bearer thu:', ''), body = q.postData() ? JSON.parse(q.postData()) : {};
    const fn = u.pathname.match(/\/rpc\/(\w+)/)?.[1];
    if (fn) {
      const out = server.rpc(who, fn, body);
      if (fn === 'pik_shop_buy' && server.drop > 0) { server.drop--; return route.abort(); } // máy chủ đã ghi, phản hồi bị mất
      return route.fulfill({ status: 200, headers: h, body: JSON.stringify(out) });
    }
    if (u.pathname.endsWith('/pik_profile')) {
      const me = server.user(who);
      if (q.method() === 'POST') { me.profile = body.data; me.at = new Date().toISOString(); }
      return route.fulfill({ status: 200, headers: h, body: JSON.stringify(me.profile ? [{ data: me.profile, updated_at: me.at, name: 'Thử' }] : []) });
    }
    return route.fulfill({ status: 200, headers: h, body: '{}' });
  });
  await page.addInitScript(([uid, prefs, seed]) => {
    if (sessionStorage.getItem('thu')) return;
    sessionStorage.setItem('thu', '1');
    localStorage.setItem('pik3d', JSON.stringify({ name: 'Thử', sound: false, assist: true, learned: true, me: 'moon', ai: 'truu', ...prefs }));
    for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, JSON.stringify(v));
    if (uid) localStorage.setItem('pik_acc', JSON.stringify({ at: 'thu:' + uid, rt: 'thu', exp: 4e9, uid, email: 'thu@pik.test', prov: 'email', meta: {} }));
  }, [uid, prefs, seed]);
  if (init) await page.addInitScript(init);
  await page.goto(env.base + '/index.html' + hash);
  const san = () => page.waitForFunction(() => window.__pik && document.querySelector('#hShop')?.onclick, null, { timeout: 60000 });
  await san();
  // Từ v.227, máy vừa đăng nhập mở lịch sử của tài khoản rồi tải lại trang một lần (accReload sau 350 ms). Chờ xong mới thao tác.
  // #test bỏ qua đồng bộ tài khoản và không tải lại sảnh.
  if (uid && !server.down && !hash.startsWith('#test')) {
    await page.waitForFunction(u => { try { return JSON.parse(localStorage.getItem('pik_luu_cua')) === u; } catch { return false; } }, uid, { timeout: 10000 });
    await page.waitForTimeout(900); await san();
  }
  return { page, context, errs };
}

export function report(name) {
  const rows = []; let fail = 0;
  return {
    check(label, ok, info) { rows.push(label); if (!ok) { fail++; console.log('KHÔNG ĐẠT  ' + label, info === undefined ? '' : JSON.stringify(info)); } else console.log('đạt        ' + label); },
    end() { console.log(`${name}: ${rows.length - fail}/${rows.length} đạt`); process.exitCode = fail ? 1 : 0; },
  };
}
