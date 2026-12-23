// T2 (FIX-197): đồng bộ tiến độ tài khoản. Lấy đúng mã trong site/index.html, chạy với máy chủ giả.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html = fs.readFileSync('site/index.html', 'utf8');
const doan = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return html.slice(i, j); };
const MA = [doan('const ACC_KEYS=', '\n'), doan('const ACC_LOCAL3D=', '\n'), doan('const accSaveSync=', '\n'),
  doan('function accSnap(){', 'function accReload('), doan('async function accPull(', '// ---------- giao diện ----------')].join('\n');
const nhip = () => new Promise(r => setTimeout(r, 0));
const J = JSON.stringify;

function may({local = {}, uid = 'A', sync = null, bang = {}} = {}) {
  const mem = new Map(Object.entries(local).map(([k, v]) => [k, J(v)]));
  const store = {getItem: k => mem.get(k) ?? null, setItem(k, v) { mem.set(k, String(v)); ctx.store.onset?.(k); }, removeItem(k) { mem.delete(k); }};
  const S = {bang, giu: null, goi: [], mat: false, gio: 100};
  class Storage { setItem() {} removeItem() {} }
  const on = {};
  const ctx = {
    store, Storage, on, console, setTimeout: () => 1, clearTimeout() {}, prefs: {name: 'T'}, savePrefs() {}, HASH: '',
    LS: {get(k, d) { const v = store.getItem(k); return v ? JSON.parse(v) : d; }, set(k, v) { store.setItem(k, J(v)); }},
    ACC: {s: uid ? {uid, meta: {}} : null, sync, applying: false, cloud: null, st: '', view: 'me'},
    document: {addEventListener(t, f) { on[t] = f; }}, $: () => ({hidden: false}), show() {}, renderAcc() {}, accHomeBtn() {},
    walAttach() {}, walOpen: async () => {}, walFlush: async () => {}, accReload() { ctx.taiLai = (ctx.taiLai || 0) + 1; },
    DIFF: {}, TOUR_ROUNDS: [], loiGhi() {},
    async accFetch(p, o = {}) {
      const s = ctx.ACC.s; if (!s) throw Object.assign(Error('Phiên đăng nhập đã hết.'), {status: 401});
      if (o.uid && s.uid !== o.uid) throw Object.assign(Error('Đã đổi tài khoản.'), {status: 401, stale: true});
      const ai = s.uid; S.goi.push({p, ai, body: o.body && JSON.parse(J(o.body))});
      if (S.mat) throw Object.assign(Error('Không có mạng'), {net: true});
      let r;
      if (o.method === 'POST') { assert.equal(o.body.user_id, ai, 'ghi hồ sơ bằng phiên của người khác'); S.bang[ai] = {data: JSON.parse(J(o.body.data)), updated_at: 't' + ++S.gio}; r = [S.bang[ai]]; }
      else r = S.bang[ai] ? [S.bang[ai]] : [];
      r = JSON.parse(J(r)); if (S.giu) await S.giu; return r;
    },
  };
  vm.runInNewContext(MA + '\nObject.assign(this,{accPush,accPull,accAfterLogin,accDirty,accSnap,accApply});', ctx);
  ctx.store.onset = k => { if (ctx.ACC && /^pik_(cups|wins|hoc_vien|items)$|^pik3d$/.test(k)) ctx.accDirty(); };
  return {ctx, S, mem};
}
const cong = () => { let mo; const p = new Promise(r => { mo = r; }); p.mo = mo; return p; };

test('chơi tiếp trong lúc đang lưu: phần mới vẫn được ghi nhận là chưa lưu', async () => {
  const {ctx, S} = may({local: {pik_wins: 1}, sync: {uid: 'A', at: 't1', dirty: true}});
  S.giu = cong(); const p = ctx.accPush(); await nhip();
  ctx.LS.set('pik_wins', 2);                         // thắng thêm một trận khi yêu cầu còn chờ
  S.giu.mo(); S.giu = null; await p;
  assert.equal(S.bang.A.data.pik_wins, 1);
  assert.equal(ctx.ACC.sync.dirty, true, 'đóng game lúc này rồi mở lại sẽ không lưu trận thứ hai');
  // mở lại game: phải đẩy lên, không coi là đã đồng bộ
  await ctx.accAfterLogin(true); assert.equal(S.bang.A.data.pik_wins, 2);
  assert.equal(ctx.ACC.sync.dirty, false);
});

test('đổi tài khoản khi đang tải tiến độ của A: dữ liệu A không vào máy của B, không lên tài khoản B', async () => {
  const {ctx, S} = may({local: {}, bang: {A: {data: {pik_wins: 50, pik_items: ['vot-vang']}, updated_at: 'ta'}, B: {data: {pik_wins: 3}, updated_at: 'tb'}}});
  S.giu = cong(); const pA = ctx.accAfterLogin(); await nhip(); await nhip(); await nhip();
  assert.ok(S.goi.length === 1);
  ctx.ACC.s = {uid: 'B', meta: {}}; const g = S.giu; S.giu = null;
  await ctx.accAfterLogin(); assert.equal(ctx.LS.get('pik_wins'), 3);
  g.mo(); await pA;
  assert.equal(ctx.LS.get('pik_wins'), 3); assert.equal(ctx.LS.get('pik_items', null), null);
  assert.equal(S.bang.B.data.pik_wins, 3); assert.equal(ctx.ACC.sync.uid, 'B'); assert.equal(ctx.ACC.sync.at, 'tb');
});

test('đổi tài khoản hoặc đăng xuất khi đang lưu của A: mốc đồng bộ không gán cho người khác', async () => {
  for (const sau of ['B', null]) {
    const {ctx, S} = may({local: {pik_wins: 9}, sync: {uid: 'A', at: 't1', dirty: true}});
    S.giu = cong(); const p = ctx.accPush(); await nhip();
    ctx.ACC.s = sau ? {uid: sau, meta: {}} : null; ctx.ACC.sync = null;
    S.giu.mo(); S.giu = null; await p.catch(() => {});
    assert.equal(S.bang.A.data.pik_wins, 9);
    assert.equal(ctx.ACC.sync, null, 'sau: ' + sau);
    assert.doesNotMatch(ctx.ACC.st, /Cannot|undefined|null/);
  }
});

test('mất mạng khi lưu: giữ cờ chưa lưu, mở lại thì lưu', async () => {
  const {ctx, S} = may({local: {pik_wins: 4}, sync: {uid: 'A', at: 't1', dirty: true}, bang: {A: {data: {pik_wins: 1}, updated_at: 't1'}}});
  S.mat = true; await assert.rejects(ctx.accPush()); assert.equal(ctx.ACC.sync.dirty, true);
  S.mat = false; await ctx.accAfterLogin(true); assert.equal(S.bang.A.data.pik_wins, 4);
});

test('hai máy có tiến độ khác nhau: hỏi người chơi, không tự ghi đè bên nào', async () => {
  const {ctx, S} = may({local: {pik_wins: 4}, sync: {uid: 'A', at: 't1', dirty: true}, bang: {A: {data: {pik_wins: 7}, updated_at: 't2'}}});
  await ctx.accAfterLogin(true);
  assert.equal(ctx.ACC.view, 'pick'); assert.equal(ctx.LS.get('pik_wins'), 4); assert.equal(S.bang.A.data.pik_wins, 7);
});

test('nâng từ v.196: mọi khóa cũ còn nguyên qua một vòng lưu và tải; thiếu khóa mới không lỗi', async () => {
  const cu = {pik3d: {name: 'Trung', me: 'truu', diff: 'hard', drills: {dink: 3, drop: 2}, learned: true, practiceHistory: {'dink-mid': {best: 9, last: 8}}, pLv: 'pro', bsz: 1.1},
    pik_items: ['vot-carbon', 'giay-bam'], pik_looks: {truu: {shirt: 'dao'}}, pik_colors: ['daiduong'], pik_equip: {vot: 'vot-carbon', pk: ['bang-tay']},
    pik_cups: {easy: 1, mid: 2, hard: 0}, pik_wins: 31, pik_drill_paid: {dink: 3, drop: 2}, pik_daily: {day: '2026-12-22', prog: 1, done: true, streak: 6, last: '2026-12-22'}};
  const {ctx, S} = may({local: cu, sync: {uid: 'A', at: null, dirty: true}});
  await ctx.accAfterLogin();
  const {bsz, ...p3} = cu.pik3d; assert.deepEqual(S.bang.A.data, {...cu, pik3d: p3});
  const m2 = may({local: {pik3d: {bsz: 0.9}}, bang: S.bang}); await m2.ctx.accAfterLogin();
  assert.deepEqual(JSON.parse(J(m2.ctx.accSnap())), {...cu, pik3d: p3}); assert.equal(m2.ctx.LS.get('pik3d').bsz, 0.9);
});
