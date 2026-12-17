import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const CODE = readFileSync(new URL('../site/cai-game.js', import.meta.url), 'utf8');

const UA_ANDROID = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131.0.0.0 Mobile Safari/537.36';
const UA_CHROME = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36';
const UA_EDGE = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0';

function createEnv({
  ua = UA_ANDROID,
  platform = 'Linux armv8l',
  maxTouchPoints = 5,
  search = '',
  hash = '',
  homeHidden = false,
  otherOverlayOpen = false,
  otherScreenOpen = false,
  bodyClasses = [],
  settingsOpen = false,
  accountSettingsHidden = false,
  ls = {},
  standalone = false,
  native = false,
  relatedAppsPromise = null,
} = {}) {
  const store = { ...ls };
  const els = {};
  const classSet = new Set(bodyClasses);

  function mkEl(tag, id = '') {
    const el = {
      tag,
      id,
      className: '',
      hidden: false,
      textContent: '',
      innerHTML: '',
      children: [],
      attrs: {},
      parentNode: {
        insertBefore(child) {
          if (child.id) els[child.id] = child;
        },
      },
      setAttribute(k, v) { this.attrs[k] = v; },
      getAttribute(k) { return this.attrs[k] || ''; },
      appendChild(child) {
        this.children.push(child);
        if (child.id) els[child.id] = child;
        return child;
      },
      addEventListener() {},
      querySelectorAll() { return []; },
      classList: {
        toggle() {},
        add() {},
        contains: (c) => classSet.has(c),
      },
    };
    if (id) els[id] = el;
    return el;
  }

  els.home = mkEl('section', 'home');
  els.home.hidden = homeHidden;
  els.bNew = mkEl('button', 'bNew');
  els.bCaiS = mkEl('button', 'bCaiS');
  els.bCaiS.hidden = true;
  els.settings = mkEl('div', 'settings');
  els.settings.hidden = !settingsOpen;
  els.accountSettings = mkEl('details', 'accountSettings');
  els.accountSettings.hidden = accountSettingsHidden;

  const listeners = {};
  const timers = [];
  let curSearch = search;
  let curHash = hash;

  const body = mkEl('body');
  const head = mkEl('head');
  const state = { otherOverlayOpen, otherScreenOpen };

  const ctx = {
    location: {
      get search() { return curSearch; },
      get hash() { return curHash; },
      pathname: '/',
      origin: 'https://pik-game.pages.dev',
      protocol: 'https:',
      hostname: 'pik-game.pages.dev',
      href: 'https://pik-game.pages.dev/' + search + hash,
    },
    history: {
      state: null,
      replaceState(_s, _t, url) {
        const iHash = url.indexOf('#');
        const beforeHash = iHash >= 0 ? url.slice(0, iHash) : url;
        curHash = iHash >= 0 ? url.slice(iHash) : '';
        const iQ = beforeHash.indexOf('?');
        curSearch = iQ >= 0 ? beforeHash.slice(iQ) : '';
      },
    },
    navigator: {
      userAgent: ua,
      platform,
      maxTouchPoints,
      standalone: false,
      getInstalledRelatedApps: () => relatedAppsPromise || Promise.resolve([]),
    },
    localStorage: {
      getItem: (k) => (k in store ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v); },
      removeItem: (k) => { delete store[k]; },
    },
    matchMedia: (q) => ({ matches: standalone && q.includes('standalone') }),
    document: {
      readyState: 'complete',
      head,
      body,
      createElement: (t) => mkEl(t),
      getElementById: (id) => els[id] || null,
      addEventListener() {},
      querySelector(sel) {
        if (sel.includes('.ov:not([hidden])') && (state.otherOverlayOpen || !els.settings.hidden)) return els.settings;
        if (sel.includes('.scr:not(#home):not([hidden])') && state.otherScreenOpen) return mkEl('section', 'other');
        return null;
      },
    },
    addEventListener(ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); },
    setTimeout(fn, ms) { timers.push({ fn, ms }); return timers.length; },
    setInterval() {},
    PIK_APP: native ? { native: true } : undefined,
    URLSearchParams,
    Date,
    Promise,
    console,
  };
  ctx.window = ctx;
  vm.runInNewContext(CODE, ctx);

  const getDialog = () => body.children.find((c) => c.className === 'cg-bg') || null;
  const isDialogOpen = () => { const d = getDialog(); return !!(d && !d.hidden); };
  const fire = (ev, payload) => (listeners[ev] || []).forEach((fn) => fn(payload));
  const flushTimers = () => { for (const t of timers.slice()) t.fn(); };

  return { ctx, els, timers, store, state, classSet, getDialog, isDialogOpen, fire, flushTimers };
}

test('1a. Popup tự động sau 1.500ms mở khi vẫn đang ở trang chủ', () => {
  const env = createEnv({ ua: UA_ANDROID, homeHidden: false });
  assert.equal(env.timers.length, 1);
  assert.equal(env.timers[0].ms, 1500);
  env.flushTimers();
  assert.equal(env.isDialogOpen(), true);
});

test('1b. Popup tự động sau 1.500ms bỏ qua nếu người chơi đã rời trang chủ hoặc vào trận', () => {
  const env = createEnv({ ua: UA_ANDROID, homeHidden: false });
  assert.equal(env.timers.length, 1);
  // Giả lập người chơi bấm vào trận trước mốc 1500ms
  env.els.home.hidden = true;
  env.flushTimers();
  assert.equal(env.isDialogOpen(), false);
});

test('1c. Popup tự động sau 1.500ms bỏ qua nếu đang mở hộp thoại khác hoặc đang ở màn trong trận', () => {
  const envModal = createEnv({ ua: UA_ANDROID, homeHidden: false });
  envModal.state.otherOverlayOpen = true;
  envModal.flushTimers();
  assert.equal(envModal.isDialogOpen(), false);

  const envDuo = createEnv({ ua: UA_ANDROID, homeHidden: false });
  envDuo.classSet.add('duoCourt');
  envDuo.flushTimers();
  assert.equal(envDuo.isDialogOpen(), false);
});

test('2a. Link mời phòng/nhóm/giải có ?cai=1&h=... ưu tiên vào phòng, không bật popup che luồng', () => {
  for (const h of ['nhom=ABC234', 'phong=XYZ999', 'pik-1234', 'giai-42']) {
    const envDesktop = createEnv({ ua: UA_CHROME, search: `?cai=1&h=${encodeURIComponent(h)}` });
    assert.equal(envDesktop.timers.length, 0, `Desktop phải bỏ qua popup với h=${h}`);
    assert.equal(envDesktop.isDialogOpen(), false);

    const envMobile = createEnv({ ua: UA_ANDROID, search: `?cai=1&h=${encodeURIComponent(h)}` });
    assert.equal(envMobile.timers.length, 0, `Mobile phải bỏ qua popup với h=${h}`);
    assert.equal(envMobile.isDialogOpen(), false);
  }
});

test('2b. ?cai=1 thuần (không có link mời) vẫn tự mở popup trên trang chủ', () => {
  const env = createEnv({ ua: UA_CHROME, search: '?cai=1', homeHidden: false });
  assert.equal(env.timers.length, 1);
  assert.equal(env.timers[0].ms, 400);
  env.flushTimers();
  assert.equal(env.isDialogOpen(), true);
});

test('3. Sự kiện đến muộn (beforeinstallprompt, appinstalled, getInstalledRelatedApps) không làm hiện #bCaiS trong trận', async () => {
  let resolveRelated;
  const relatedAppsPromise = new Promise((r) => { resolveRelated = r; });

  // Đang trong trận: #home ẩn, Cài đặt đang mở từ trận (#accountSettings ẩn, #bCaiS ẩn)
  const env = createEnv({
    ua: UA_EDGE,
    homeHidden: true,
    settingsOpen: true,
    accountSettingsHidden: true,
    relatedAppsPromise,
  });
  assert.equal(env.els.bCaiS.hidden, true);

  // beforeinstallprompt đến muộn giữa trận -> không được hiện #bCaiS, nhưng vẫn cập nhật nhãn sẵn
  env.fire('beforeinstallprompt', { preventDefault() {}, prompt() {}, userChoice: Promise.resolve({ outcome: 'dismissed' }) });
  assert.equal(env.els.bCaiS.hidden, true);
  assert.equal(env.els.bCaiS.textContent, 'Cài PIK! ngay');

  // appinstalled đến muộn giữa trận -> vẫn ẩn #bCaiS
  env.fire('appinstalled');
  assert.equal(env.els.bCaiS.hidden, true);

  // getInstalledRelatedApps trả về muộn giữa trận -> vẫn ẩn #bCaiS
  resolveRelated([{ platform: 'webapp' }]);
  await relatedAppsPromise;
  await Promise.resolve();
  assert.equal(env.els.bCaiS.hidden, true);

  // Khi quay về trang chủ (không còn trong trận), beforeinstallprompt làm hiện lại #bCaiS bình thường
  env.els.home.hidden = false;
  env.els.accountSettings.hidden = false;
  env.fire('beforeinstallprompt', { preventDefault() {}, prompt() {}, userChoice: Promise.resolve({ outcome: 'dismissed' }) });
  assert.equal(env.els.bCaiS.hidden, false);
  assert.equal(env.els.bCaiS.textContent, 'Cài PIK! ngay');
});
