import {portrait} from './portrait-205.mjs';
// Phần "Ngoại hình" trong Tủ đồ: lọc theo ô và trạng thái, mặc/tháo, hoàn tác, 3 bộ đã lưu.
// Dùng ảnh vẽ gốc; hình 3D chỉ đổi khi vào trận. Quyền lấy từ máy chủ qua wardrobe.mjs.
import { wearables as allItems, hiddenHead, slotOf, SLOTS } from './wardrobe.mjs';
const wearables=allItems.filter(i=>!hiddenHead(i.id));
import { paintArt, gridKeys } from './shop-art.mjs';

const SOON = 3; // còn từ 3 ngày trở xuống là sắp hết hạn, như Cửa hàng
export const STATES = [
  ['all', 'Tất cả'], ['on', 'Đang dùng'], ['rent', 'Đang thuê'], ['soon', 'Sắp hết hạn'],
  ['own', 'Vĩnh viễn'], ['exp', 'Hết hạn'], ['none', 'Chưa có'],
];
// label của wardrobe.status(): 'Chưa có' | 'Vĩnh viễn' | 'Hết hạn' | 'Còn N ngày'
export function kindOf(st) {
  if (st.label === 'Vĩnh viễn') return 'own';
  if (st.label === 'Hết hạn') return 'exp';
  return st.allowed ? 'rent' : 'none';
}
export function matches(filter, st, on) {
  const k = kindOf(st);
  if (filter === 'all') return true;
  if (filter === 'on') return on;
  if (filter === 'soon') return k === 'rent' && parseInt(st.label.slice(4), 10) <= SOON;
  return k === filter;
}

const CSS = `
.wd{margin-bottom:12px;font-family:inherit}
.wd h4{display:flex;align-items:center;justify-content:space-between;gap:8px}
.wd button,.wd select,.wd input{min-height:44px;border-radius:12px;font:700 13px/1.25 system-ui;color:#fff;background:#172b48;border:1px solid #3d587a;padding:4px 10px;min-width:0}
.wd button:disabled{opacity:.45}
.wd :is(button,select,input):focus-visible{outline:3px solid #80e6eb;outline-offset:1px}
.wd .wd-note{font-size:13px;color:#b7cee8;text-align:left;min-height:18px;margin:4px 0}
.wd .wd-note.err{color:#ffb4a8}
.wd .wd-row{display:flex;gap:6px;margin:6px 0;align-items:center}
.wd .wd-row>*{flex:1 1 0}
.wd .wd-slots{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;margin:8px 0;padding:2px}
.wd .wd-slots::-webkit-scrollbar{display:none}
.wd .wd-slots button{flex:none;white-space:nowrap}
.wd .wd-slots button[aria-pressed=true],.wd .wd-sets button[aria-pressed=true]{background:#c5fc42;color:#10223b;border-color:#c5fc42}
.wd .wd-slots button.has::after{content:"";display:inline-block;width:7px;height:7px;border-radius:50%;background:currentColor;margin-left:6px;vertical-align:middle}
.wd .wd-set{border:1px solid #304963;border-radius:12px;padding:6px;margin:6px 0}
.wd .wd-set input{width:100%;box-sizing:border-box;user-select:text;-webkit-user-select:text}
.wd .wd-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,92px),1fr));gap:6px;margin-top:8px}
.wd .wd-grid button{display:flex;flex-direction:column;align-items:center;gap:3px;padding:4px 4px 8px;border:2px solid #304963;overflow-wrap:anywhere}
.wd .wd-grid button.on{border-color:#c5fc42}
.wd .wd-grid button.focus{border-color:#80e6eb}
.wd .wd-grid button.off .wd-art{filter:grayscale(.75) opacity(.6)}
.wd .wd-art{display:block;width:100%;max-width:165px;aspect-ratio:1.32;border-radius:8px;background:#fdf8ea no-repeat}
.wd .wd-grid small{margin-top:auto;font-size:12px;color:#b7cee8}
.wd .wd-grid .on small{color:#c5fc42}
.wd .wd-grid .soon small,.wd .wd-grid .exp small{color:#ffd166}
.wd .wd-empty{grid-column:1/-1;padding:12px;color:#b7cee8;font-size:13px}`;

const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const btn = (text, onclick, cls) => { const b = mk('button', cls, text); b.type = 'button'; b.onclick = onclick; return b; };
const view = { slot: 'all', state: 'all', set: -1, focus: null, sure: false };

// ctx: w (wardrobe), key, name, art, colors, guest, active(), siblings() — phần Màu đồ bên dưới, ẩn khi đang mặc bộ
export function focusItem(id) { view.focus = id; view.slot = id && slotOf(id) || 'all'; view.state = 'all'; }
export function renderWardrobe(panel, ctx) {
  if (!document.getElementById('wdCss')) { const c = mk('style', '', CSS); c.id = 'wdCss'; document.head.append(c); }
  const { w, key } = ctx; panel.className = 'wd';
  const names = new Map(wearables.map(i => [i.id, i.name]));
  let msg = '', bad = false, trying={};
  function draw(refocus) {
    if (!ctx.active()) return;
    const on = w.active(key), saved = w.wearing(key), scroll = panel.querySelector('.wd-slots')?.scrollLeft || 0;
    const scroller=panel.closest('#lkGrid'),top=scroller?.scrollTop||0;
    if(ctx.art)portrait(ctx.art,key,{...on,...trying},ctx.colors);
    panel.dataset.trial=Object.values(trying).at(-1)||'';
    const head = mk('h4', '', 'Ngoại hình · ' + ctx.name);
    const note = mk('div', 'wd-note' + (bad ? ' err' : ''), msg); note.setAttribute('role', 'status');
    const act = mk('div', 'wd-row'), undo = btn('Hoàn tác', () => change(() => w.undo(key), 'Đã hoàn tác.')), reset = btn(Object.keys(trying).length?'Bỏ thử':'Về mặc định', () => {
      if(Object.keys(trying).length){trying={};msg='Đã bỏ thử.';draw('reset');return}
      change(() => w.clear(key), 'Đã tháo hết đồ ngoại hình. Bấm Hoàn tác để lấy lại.');
    });
    undo.dataset.f = 'undo'; reset.dataset.f = 'reset'; undo.disabled = !w.canUndo(key); reset.disabled = !Object.keys(saved).some(k=>!['dau','mat'].includes(k)) && !Object.keys(trying).length;
    const state = mk('select'); state.dataset.f = 'state'; state.setAttribute('aria-label', 'Lọc theo trạng thái');
    for (const [k, n] of STATES) state.append(new Option(n, k, false, k === view.state));
    state.onchange = () => { view.state = state.value; msg = ''; draw('state'); };
    act.append(undo, reset, state);if(ctx.guest)undo.hidden=true;

    const sets = mk('div', 'wd-row wd-sets'), list = w.sets(key);
    list.forEach((s, i) => { const b = btn(s ? s.name : 'Bộ ' + (i + 1) + ' (trống)', () => { view.set = view.set === i ? -1 : i; view.sure = false; msg = ''; draw('set' + i); }); b.dataset.f = 'set' + i; b.setAttribute('aria-pressed', String(view.set === i)); b.setAttribute('aria-expanded', String(view.set === i)); sets.append(b); });
    const open = view.set >= 0 ? setBox(view.set, list[view.set]) : null;

    const chips = mk('div', 'wd-slots'); chips.setAttribute('role', 'group'); chips.setAttribute('aria-label', 'Lọc theo ô');
    for (const [k, n] of [['all', 'Tất cả'], ...SLOTS]) { const b = btn(n, () => { view.slot = k; msg = ''; draw('slot-' + k); }, on[k] ? 'has' : ''); b.dataset.f = 'slot-' + k; b.setAttribute('aria-pressed', String(view.slot === k)); chips.append(b); }

    const grid = mk('div', 'wd-grid'); grid.setAttribute('role', 'group'); grid.setAttribute('aria-label', 'Món ngoại hình');
    const items = wearables.filter(({ id }) => (view.slot === 'all' || slotOf(id) === view.slot) && matches(view.state, w.status(id), on[slotOf(id)] === id));
    for (const { id, name } of items) {
      const slot = slotOf(id), st = w.status(id), kind = kindOf(st), worn = on[slot] === id, waiting = !worn && saved[slot] === id;
      const b = btn('', () => {
        if(!st.allowed){
          const remove=trying[slot]===id;delete trying[slot];if(!remove)trying[slot]=id;
          msg=trying[slot]?'Đang thử '+name+'. Chưa lưu.':'Đã bỏ thử '+name+'.';
          bad=false;draw('i-'+id);return;
        }
        delete trying[slot];
        change(() => w.put(key, slot, worn ? null : id), (worn ? 'Đã tháo ' : 'Đã mặc ') + name + '.', 'i-' + id);
      }, [trying[slot]===id && 'trying',worn && 'on', id === view.focus && 'focus', !st.allowed && 'off', matches('soon', st) && 'soon', kind === 'exp' && 'exp'].filter(Boolean).join(' '));
      b.dataset.f = 'i-' + id; b.dataset.id = id; b.setAttribute('aria-pressed', String(worn));
      const art = mk('span', 'wd-art'); paintArt(art, id);
      b.append(art, name, mk('small', '', worn ? 'Đang dùng · ' + st.label : kind === 'exp' ? (waiting ? 'Hết hạn · đang chờ thuê lại' : 'Hết hạn · thuê lại') : kind === 'none' ? (trying[slot]===id?'Đang thử':'Thử đồ') : st.label));
      grid.append(b);
    }
    if (!items.length) { const e = mk('div', 'wd-empty', 'Không có món nào khớp bộ lọc. '); e.append(btn('Bỏ lọc', () => { view.slot = view.state = 'all'; draw('slot-all'); })); grid.append(e); }
    gridKeys(grid); gridKeys(chips); gridKeys(sets);
    panel.replaceChildren(head, act, note, chips, grid, sets, ...(open ? [open] : []));
    if(ctx.guest)sets.hidden=true;
    if(scroller)scroller.scrollTop=refocus?.startsWith('slot-')||refocus==='state'?0:top;
    chips.scrollLeft = scroll;
    for (const s of ctx.siblings()) s.hidden = !!on.bo;
    const f = refocus && panel.querySelector(`[data-f="${refocus}"]`);
    if (f && !f.disabled) f.focus({ preventScroll: true });
    if (refocus?.startsWith('set') && open)open.scrollIntoView({block:'nearest'});
    if (view.focus && !refocus && w.status(view.focus).allowed) panel.querySelector('.focus')?.scrollIntoView({ block: 'center' });
    if (refocus) view.focus = null;
  }
  function change(run, ok, refocus) {
    if (!ctx.active()) return;
    if(!refocus || refocus.startsWith('set'))trying={};
    const done = run(); bad = !done; msg = done ? ok : 'Không đổi được: quyền dùng món này đã thay đổi. Hãy tải lại Tủ đồ.';
    draw(refocus || 'undo'); ctx.changed?.();
  }
  function setBox(i, s) {
    const box = mk('div', 'wd-set'), name = mk('input'), row = mk('div', 'wd-row'), wear = w.wearing(key), any = Object.keys(wear).length;
    name.maxLength = 20; name.value = s ? s.name : ''; name.placeholder = 'Tên bộ (tối đa 20 ký tự)'; name.setAttribute('aria-label', 'Tên bộ ' + (i + 1)); name.dataset.f = 'name';
    const store = () => change(() => w.saveSet(key, i, name.value), 'Đã lưu ' + (name.value.trim() || 'Bộ ' + (i + 1)) + '.', 'set' + i);
    if (s) {
      row.append(btn('Mặc bộ này', () => { let miss = []; change(() => { const r = w.applySet(key, i); miss = r.missing; return r.ok; }, 'Đã mặc ' + s.name + '.', 'set' + i); if (miss.length) { msg = 'Đã mặc ' + s.name + ', trừ món chưa có quyền dùng: ' + miss.map(id => names.get(id)).join(', ') + '.'; bad = true; draw('set' + i); } }),
        btn('Lưu đè', store), btn(view.sure ? 'Bấm lại để xóa' : 'Xóa', () => { if (!view.sure) { view.sure = true; draw(); return; } view.sure = false; view.set = -1; change(() => w.saveSet(key, i, '', null), 'Đã xóa ' + s.name + '.', 'set' + i); }));
      name.onchange = () => { if (name.value.trim() && name.value.trim() !== s.name) change(() => w.saveSet(key, i, name.value, s.items), 'Đã đổi tên bộ.', 'set' + i); };
      row.children[1].disabled = !any;
      box.append(name, row, mk('div', 'wd-note', Object.values(s.items).filter(id=>!hiddenHead(id)).map(id => names.get(id)).join(' · ') || 'Bộ này trống.'));
    } else {
      const b = btn('Lưu đồ đang mặc', store); b.disabled = !any; row.append(b); name.onkeydown = e => { if (e.key === 'Enter' && any) { e.preventDefault(); store(); } };
      box.append(name, row); if (!any) box.append(mk('div', 'wd-note', 'Hãy mặc ít nhất một món rồi lưu.'));
    }
    return box;
  }
  function message(text, ...more) { const head = mk('h4', '', 'Ngoại hình · ' + ctx.name);  const n = mk('div', 'wd-note', text); n.setAttribute('role', 'status'); n.append(...more); panel.replaceChildren(head, n); }
  async function load() {
    message('Đang kiểm tra tủ đồ…');
    const ok = ctx.guest || await w.refresh(true).catch(() => false);
    if (!ctx.active()) return;
    if (!ok) return message('Chưa tải được tủ đồ nên chưa đổi được ngoại hình. Lựa chọn đã lưu vẫn còn. ', btn('Thử lại', load));
    // Chỉ thu về một ô khi món mang sang dùng được; mở Tủ đồ chung thì thấy đủ đồ.
    if (view.focus && !w.status(view.focus).allowed) { view.focus=null;view.slot='all'; }
    draw();
  }
  return load();
}
