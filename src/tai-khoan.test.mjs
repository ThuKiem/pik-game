import * as SN from '../site/su-nghiep.mjs';
// T2 (FIX-197): đồng bộ tiến độ tài khoản. Lấy đúng mã trong site/index.html, chạy với máy chủ giả.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html = fs.readFileSync('site/index.html', 'utf8');
const doan = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return html.slice(i, j); };
const MA = [doan('const ACC_KEYS=', '\n'), doan('const ACC_LOCAL3D=', '\n'), doan('const ACC_WT=', '\n'), doan('const accChu=', '\n'), doan('const accSaveSync=', '\n'), doan('const accSaveS=', '\n'),
  doan('async function accSignOut(', 'async function accDelete('), doan('function accSnap(){', '// Khóa ghi tới lúc tải lại trang'), doan('async function accPull(', '// ---------- giao diện ----------')].join('\n');
const nhip = () => new Promise(r => setTimeout(r, 0));
const J = JSON.stringify;

// cua: lịch sử đang mở trên máy là của ai (mặc định là của người đang đăng nhập; null = lịch sử khách)
function may({local = {}, uid = 'A', sync = null, bang = {}, cua = uid, meta = {}} = {}) {
  if (cua) local = {...local, pik_luu_cua: cua};
  const mem = new Map(Object.entries(local).map(([k, v]) => [k, J(v)]));
  const store = {getItem: k => mem.get(k) ?? null, setItem(k, v) { mem.set(k, String(v)); ctx.store.onset?.(k); }, removeItem(k) { mem.delete(k); }};
  const S = {bang, giu: null, goi: [], mat: false, gio: 100};
  class Storage { setItem() {} removeItem() {} }
  const on = {};
  const ctx = { SN,
    store, Storage, on, console, setTimeout: () => 1, clearTimeout() {}, prefs: {name: 'T'}, savePrefs() {}, HASH: '',
    LS: {get(k, d) { const v = store.getItem(k); return v ? JSON.parse(v) : d; }, set(k, v) { store.setItem(k, J(v)); }},
    ACC: {s: uid ? {uid, meta} : null, sync, applying: false, khoa: false, st: '', view: 'me'},
    document: {addEventListener(t, f) { on[t] = f; }}, $: () => ({hidden: false}), show() {}, renderAcc() {}, accHomeBtn() {},
    walAttach() {}, walOpen: async () => {}, walFlush: async () => {}, accReload() { ctx.taiLai = (ctx.taiLai || 0) + 1; },
    ACC_SB: '', ACC_KEY: '', fetch: async () => ({}),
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
  vm.runInNewContext(MA + '\nObject.assign(this,{accPush,accPull,accAfterLogin,accDirty,accSnap,accApply,accSignOut,accGopHo,accVeKhach,accCho});', ctx);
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

test('cùng tài khoản chơi trên hai máy khi mất mạng: gộp, không hỏi, không mất cúp hay đồ', async () => {
  const {ctx, S} = may({local: {pik_wins: 4, pik_items: ['a', 'b'], pik_cups: {easy: 2, mid: 0}, pik_looks: {moon: 1}}, sync: {uid: 'A', at: 't1', dirty: true},
    bang: {A: {data: {pik_wins: 7, pik_items: ['a', 'c'], pik_cups: {easy: 1, mid: 3}, pik_looks: {moon: 2}}, updated_at: 't2'}}});
  await ctx.accAfterLogin(true); assert.equal(ctx.taiLai, 1); assert.notEqual(ctx.ACC.view, 'pick');
  const d = () => JSON.parse(J(ctx.accSnap()));
  assert.deepEqual(d(), {pik_items: ['a', 'c', 'b'], pik_looks: {moon: 2}, pik_cups: {easy: 2, mid: 3}, pik_wins: 7});
  await ctx.accAfterLogin(true); assert.deepEqual(S.bang.A.data, d()); assert.equal(ctx.ACC.sync.dirty, false);
});

test('khách đăng nhập tài khoản có sẵn: mở lịch sử tài khoản, lịch sử khách cất riêng, đăng xuất thì có lại', async () => {
  const khach = {pik_wins: 5, pik_items: ['mu-khach'], pik3d: {name: 'Khách', drills: {}}};
  const {ctx, S, mem} = may({local: khach, cua: null, bang: {A: {data: {pik_wins: 40, pik3d: {name: 'Trung'}}, updated_at: 't1'}}});
  await ctx.accAfterLogin(); const d = () => JSON.parse(J(ctx.accSnap()));
  assert.deepEqual(d(), {pik3d: {name: 'Trung'}, pik_wins: 40}); assert.equal(ctx.taiLai, 1);
  assert.deepEqual(S.bang.A.data, {pik_wins: 40, pik3d: {name: 'Trung'}}, 'tiến độ khách không lên tài khoản');
  ctx.LS.set('pik_wins', 41); await ctx.accSignOut();
  assert.equal(S.bang.A.data.pik_wins, 41); assert.deepEqual(d(), khach); assert.equal(mem.has('pik_luu_cua'), false);
  // khách chơi tiếp: không gửi gì; đăng nhập lại thì tài khoản không dính phần của khách
  const n = S.goi.length; ctx.LS.set('pik_wins', 6); await ctx.accPush(); assert.equal(S.goi.length, n);
  ctx.ACC.s = {uid: 'A', meta: {}}; await ctx.accAfterLogin(); assert.equal(ctx.LS.get('pik_wins'), 41);
  await ctx.accSignOut(); assert.equal(ctx.LS.get('pik_wins'), 6);
});

test('chưa tải được tiến độ tài khoản (mất mạng): vẫn là lịch sử khách, không gửi nhầm lên tài khoản', async () => {
  const {ctx, S} = may({local: {pik_wins: 5}, cua: null, bang: {A: {data: {pik_wins: 40}, updated_at: 't1'}}});
  S.mat = true; await ctx.accAfterLogin(); assert.equal(ctx.LS.get('pik_wins'), 5);
  ctx.LS.set('pik_wins', 6); S.mat = false; await ctx.accPush(); assert.equal(S.bang.A.data.pik_wins, 40);
  await ctx.accAfterLogin(); assert.equal(ctx.LS.get('pik_wins'), 40); await ctx.accSignOut(); assert.equal(ctx.LS.get('pik_wins'), 6);
});

test('đăng xuất khi mất mạng: phần chưa gửi được giữ lại và vào tài khoản ở lần đăng nhập sau', async () => {
  const {ctx, S} = may({local: {pik_wins: 9, pik_items: ['x']}, sync: {uid: 'A', at: 't1', dirty: true}, bang: {A: {data: {pik_wins: 7}, updated_at: 't1'}}});
  S.mat = true; await ctx.accSignOut(); assert.equal(ctx.LS.get('pik_wins', 0), 0); assert.equal(S.bang.A.data.pik_wins, 7);
  S.mat = false; ctx.ACC.s = {uid: 'A', meta: {}}; await ctx.accAfterLogin(); assert.equal(ctx.LS.get('pik_wins'), 9);
  await ctx.accAfterLogin(true); assert.equal(S.bang.A.data.pik_wins, 9); assert.deepEqual(S.bang.A.data.pik_items, ['x']); assert.deepEqual(ctx.LS.get('pik_luu_cho'), {});
});

test('tài khoản mới nhận tiến độ khách đúng một lần; tài khoản mới thứ hai trên cùng máy bắt đầu trống', async () => {
  const {ctx, S} = may({local: {pik_wins: 5, 'pik_wt_v1:guest': {ev: {hcm: {best: 3}}}, pik3d: {name: 'An', ctl: 'shot', drills: {x: 3}}}, cua: null});
  await ctx.accAfterLogin(); assert.equal(S.bang.A.data.pik_wins, 5); assert.equal(S.bang.A.data.pik_wt.ev.hcm.best, 3); assert.equal(ctx.taiLai, undefined);
  await ctx.accSignOut(); assert.equal(ctx.LS.get('pik_wins'), 5);
  ctx.ACC.s = {uid: 'B', meta: {name: 'Bình'}}; await ctx.accAfterLogin(); await ctx.accAfterLogin(true);
  assert.deepEqual(S.bang.B.data, {pik3d: {ctl: 'shot', name: 'Bình'}}); assert.equal(S.bang.A.data.pik_wins, 5);
});

test('World Tour theo tài khoản: đưa phần có sẵn trên máy lên, máy khác nhận được, không xóa khi hồ sơ cũ chưa có', async () => {
  const wt = {ev: {hcm: {best: 4, titles: 1}}, mas: {}, run: {}, used: ['t1']};
  const a = may({local: {pik_wins: 1, 'pik_wt_v1:u:A': wt}, sync: {uid: 'A', at: 't1', dirty: false}, bang: {A: {data: {pik_wins: 1}, updated_at: 't1'}}});
  await a.ctx.accAfterLogin(true); assert.deepEqual(a.S.bang.A.data.pik_wt, wt);
  const b = may({local: {}, cua: null, bang: a.S.bang}); await b.ctx.accAfterLogin(); assert.deepEqual(b.ctx.LS.get('pik_wt_v1:u:A'), wt);
  const g = JSON.parse(J(a.ctx.accGopHo({pik_wt: wt}, {pik_wt: {ev: {hcm: {best: 6, titles: 0}, dn: {best: 1}}, mas: {}, run: {dn: 1}, used: ['t2']}})));
  assert.deepEqual(g.pik_wt, {ev: {hcm: {best: 6, titles: 1}, dn: {best: 1}}, mas: {}, run: {dn: 1}, used: ['t2', 't1']});
});

test('mở game khi hai bên giống nhau: máy chủ trả khóa theo thứ tự khác cũng không gửi lại, không tải lại trang', async () => {
  const {ctx, S} = may({local: {pik3d: {name: 'T', me: 'su'}, pik_wins: 2}, sync: {uid: 'A', at: 't0', dirty: false}, bang: {A: {data: {pik_wins: 2, pik3d: {me: 'su', name: 'T'}}, updated_at: 't9'}}});
  await ctx.accAfterLogin(true); assert.equal(ctx.taiLai, undefined); assert.equal(S.goi.filter(x => x.body).length, 0); assert.equal(ctx.ACC.sync.at, 't9');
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

test('Avatar khách theo đăng ký, đồng bộ sang máy khác và tách khi đăng xuất',async()=>{
 const avatar='v1-f1-s1-h01-c1-e1-m1-a4-t1-b1'
 const first=may({cua:null,local:{pik3d:{avatar}}})
 await first.ctx.accAfterLogin(false,true)
 assert.equal(first.S.bang.A.data.pik3d.avatar,avatar)
 const second=may({cua:null,bang:first.S.bang,local:{pik3d:{avatar:'v2-guest'}}})
 await second.ctx.accAfterLogin()
 assert.equal(second.ctx.accSnap().pik3d.avatar,avatar)
 second.ctx.accVeKhach()
 assert.equal(second.ctx.accSnap().pik3d.avatar,'v2-guest')
})
test('Gộp không làm mất mã chưa hỗ trợ, không phục hồi hình tài khoản sang khách',()=>{
 const {ctx}=may({local:{pik3d:{avatar:'v2-new'}}})
 const merged=ctx.accGopHo({pik3d:{avatar:'v2-new',avatarAt:15}},{pik3d:{name:'Lan',avatar:'v1-old',avatarAt:11}})
 assert.equal(merged.pik3d.avatar,'v2-new')
 assert.equal(merged.pik3d.name,'Lan')
 ctx.accVeKhach()
 assert.equal(ctx.accSnap().pik3d.avatar,undefined)
})

test('Sự nghiệp theo khách đúng một lần, đổi tài khoản không lẫn dữ liệu',async()=>{
  const sn=SN.gop({v:1,may:{a:{them:2}}})
  const {ctx,S}=may({local:{'pik_sn_v1:guest':sn},cua:null})
  await ctx.accAfterLogin()
  assert.deepEqual(S.bang.A.data.pik_sn,sn)
  await ctx.accSignOut()
  ctx.ACC.s={uid:'B',meta:{}}
  await ctx.accAfterLogin()
  assert.equal(ctx.accSnap().pik_sn,undefined)
  assert.deepEqual(ctx.LS.get('pik_sn_v1:u:A'),sn)
})

test('Sự nghiệp còn trên máy sau bản cũ, gộp hai máy qua accGopHo',async()=>{
  const sn=SN.gop({v:1,may:{a:{them:2}}})
  const {ctx,S}=may({local:{'pik_sn_v1:u:A':sn},sync:{uid:'A',at:'t1',dirty:false},
    bang:{A:{data:{pik_wins:1},updated_at:'t2'}}})
  await ctx.accAfterLogin(true)
  assert.deepEqual(ctx.accSnap().pik_sn,sn)
  assert.ok(ctx.ACC.sync.dirty)
  const m=ctx.accGopHo(ctx.accSnap(),{pik_sn:{v:1,may:{a:{them:1},b:{them:3}}}})
  assert.equal(SN.tienDo(m.pik_sn).thang,5)
  assert.equal(S.bang.A.data.pik_sn,undefined)
})
