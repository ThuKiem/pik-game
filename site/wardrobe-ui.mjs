import {portrait} from './portrait-205.mjs';
// Phần "Ngoại hình" trong Tủ đồ: lọc theo ô và trạng thái, mặc/tháo, hoàn tác, 3 bộ đã lưu.
// Dùng ảnh vẽ gốc; hình 3D chỉ đổi khi vào trận. Quyền lấy từ máy chủ qua wardrobe.mjs.
import { wearables as allItems, hiddenHead, slotOf, SLOTS } from './wardrobe.mjs';
const wearables=allItems.filter(i=>!hiddenHead(i.id));
import { paintArt, gridKeys, itemName } from './shop-art.mjs';
import { mk, btn, stars, iconBtn, mainBtn, fillBar, pickBox, card, fillSlots } from './tu-do-chung.mjs';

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

const view = { slot: 'all', state: 'all', set: -1, focus: null, sure: false };

// ctx: w (wardrobe), key, name, art, colors, guest, active()
export function focusItem(id) { view.focus = id; view.slot = id && slotOf(id) || 'all'; view.state = 'all'; }
// Tám ô ngoại hình hay xem nhất cho hai hàng bên nhân vật. Loại còn lại chọn ở ô lọc.
const SIDE = [['bo', 'Bộ đồ'], ['vot', 'Vợt'], ['giay', 'Giày'], ['sticker', 'Sticker'], ['vet', 'Vệt bóng'], ['cham', 'Chạm bóng'], ['mung', 'Ăn mừng'], ['intro', 'Ra sân']];
function lookSlots(on, trying, slot, pick) {
  return SIDE.map(([k, ten]) => {
    const id = trying[k] || on[k], mon = id && wearables.find(i => i.id === id); let art = null;
    if (mon) { art = mk('span', 'wd-art'); paintArt(art, id); }
    return { ten, f: k, art, mon: mon && itemName(mon), xem: !!trying[k], chon: slot === k, bam: () => pick(k) };
  });
}
export function renderWardrobe(panel, ctx) {
  const { w, key } = ctx; panel.className = 'wd';
  const names = new Map(wearables.map(i => [i.id, itemName(i)]));
  let msg = '', bad = false, trying={}, mauCu = null;
  // Thanh dưới nhân vật luôn giữ chỗ, để ảnh và lưới không nhảy khi thử món.
  const hero = ctx.art?.parentElement, bar = mk('div', 'wd-bar');
  if (ctx.active()) { hero?.querySelector('.wd-bar')?.remove(); hero?.append(bar); }
  function draw(refocus) {
    if (!ctx.active()) return;
    const on = w.active(key), saved = w.wearing(key);
    const scroller=panel.closest('#lkGrid'),top=scroller?.scrollTop||0;
    if(ctx.art)portrait(ctx.art,key,{...on,...trying},ctx.colors);
    panel.dataset.trial=Object.values(trying).at(-1)||'';
    const head = mk('h4', '', 'Ngoại hình · ' + ctx.name);
    const note = mk('div', 'wd-note err', msg); note.setAttribute('role', 'alert');
    const tryId = Object.values(trying).at(-1);
    drawBar(tryId, on, saved);
    if (hero) fillSlots(hero, lookSlots(on, trying, view.slot, k => { view.slot = view.slot === k ? 'all' : k; view.state = 'all'; msg = ''; draw('o-' + k); }));
    // Hai ô chọn như Cửa hàng: đủ mọi loại mà luôn vừa khung, không phải vuốt ngang.
    const slotSel = pickBox('slot', 'Lọc theo loại', [['all', 'Mọi loại'], ...SLOTS.map(([k, n]) => [k, on[k] ? n + ' ✓' : n])], view.slot, k => { view.slot = k; msg = ''; draw('slot'); });
    const state = pickBox('state', 'Lọc theo trạng thái', STATES.map(([k, n]) => [k, k === 'all' ? 'Mọi trạng thái' : n]), view.state, k => { view.state = k; msg = ''; draw('state'); });

    const sets = mk('div', 'wd-row wd-sets'), list = w.sets(key);
    list.forEach((s, i) => { const b = btn(s ? s.name : 'Bộ ' + (i + 1) + ' (trống)', () => { view.set = view.set === i ? -1 : i; view.sure = false; msg = ''; draw('set' + i); }); b.dataset.f = 'set' + i; if (!s) b.className = 'empty'; b.setAttribute('aria-pressed', String(view.set === i)); b.setAttribute('aria-expanded', String(view.set === i)); sets.append(b); });
    const open = view.set >= 0 ? setBox(view.set, list[view.set]) : null;

    const filter = mk('div', 'wd-filter'); filter.append(slotSel, state);

    const grid = mk('div', 'wd-grid'); grid.setAttribute('role', 'group'); grid.setAttribute('aria-label', 'Món ngoại hình');
    const items = wearables.filter(({ id }) => (view.slot === 'all' || slotOf(id) === view.slot) && matches(view.state, w.status(id), on[slotOf(id)] === id));
    for (const { id } of items) {
      const name = names.get(id);
      const slot = slotOf(id), st = w.status(id), kind = kindOf(st), worn = on[slot] === id, waiting = !worn && saved[slot] === id;
      const art = mk('span', 'wd-art'); paintArt(art, id);
      const b = card({ f: 'i-' + id, id, art, name,
        cls: [trying[slot]===id && 'trying',worn && 'on', id === view.focus && 'focus', !st.allowed && 'off', matches('soon', st) && 'soon', kind === 'exp' && 'exp'].filter(Boolean).join(' '),
        state: trying[slot] === id ? 'Đang thử' : worn ? '✓ Đang dùng' + (kind === 'own' ? '' : ' · ' + st.label) : kind === 'exp' ? (waiting ? 'Hết hạn · đang chờ thuê lại' : 'Hết hạn · thuê lại') : kind === 'none' ? 'Thử đồ' : st.label,
        onclick: () => {
          if(!st.allowed){
            const remove=trying[slot]===id;delete trying[slot];if(!remove)trying[slot]=id;
            msg=trying[slot]?'':'Đã bỏ thử '+name+'.';
            bad=false;draw('i-'+id);return;
          }
          delete trying[slot];
          change(() => w.put(key, slot, worn ? null : id), (worn ? 'Đã tháo ' : 'Đã mặc ') + name + '.', 'i-' + id);
        } });
      grid.append(b);
    }
    if (!items.length) { const e = mk('div', 'wd-empty', 'Không có món nào khớp bộ lọc. '); e.append(btn('Bỏ lọc', () => { view.slot = view.state = 'all'; draw('slot'); })); grid.append(e); }
    gridKeys(grid); gridKeys(sets);
    panel.replaceChildren(head, ...(bad && msg ? [note] : []), filter, grid, sets, ...(open ? [open] : []));
    if(ctx.guest)sets.hidden=true;
    if(scroller)scroller.scrollTop=['slot','state'].includes(refocus)||refocus?.startsWith('o-')?0:top;
    const pick = k => hero?.querySelector(`[data-f="${k}"]`) || panel.querySelector(`[data-f="${k}"]`);
    // Nút vừa bấm có thể đã ẩn: đưa tiêu điểm về nút còn lại cạnh đó.
    const f = refocus && (pick(refocus) || (['undo', 'reset'].includes(refocus) && (bar.querySelector('button') || pick('slot'))));
    if (f) f.focus({ preventScroll: true });
    if (refocus?.startsWith('set') && open)open.scrollIntoView({block:'nearest'});
    if (view.focus && !refocus && w.status(view.focus).allowed) panel.querySelector('.focus')?.scrollIntoView({ block: 'center' });
    if (refocus) view.focus = null;
  }
  function drawBar(tryId, on, saved) {
    if (tryId) {
      const name = names.get(tryId), p = w.price(tryId);
      fillBar(bar, { ten: 'Đang thử ' + name, xem: true, gia: p ? stars(p.cost) + (p.permanent ? ' · mua đứt' : ' / 7\u00a0ngày') + (p.discount ? ' · −' + p.discount + '%' : '') : 'Chưa mở bán' },
        iconBtn('bo', 'Bỏ thử', 'reset', () => { trying = {}; msg = 'Đã bỏ thử.'; bad = false; draw('reset'); }),
        p && mainBtn(p.permanent ? 'Mua' : 'Thuê', (p.permanent ? 'Mua ' : 'Thuê ') + name + ' ở Cửa hàng', 'rent', () => ctx.openShop?.()));
      return;
    }
    const n = Object.keys(on).length, coMau = Object.keys(ctx.colors || {}).length > 0;
    // Đã về mặc định mà áo quần còn màu phối từ trước thì cho về màu gốc, lui lại được.
    const datMau = (mau, ok) => () => { mauCu = mau ? null : ctx.colors; ctx.colors = mau; ctx.datMau?.(mau); msg = ok; bad = false; draw('reset'); };
    fillBar(bar, !bad && msg || (n ? 'Đang mặc ' + n + ' món' : 'Chọn món để mặc hoặc thử'),
      mauCu ? iconBtn('lui', 'Hoàn tác', 'undo', datMau(mauCu, 'Đã lấy lại màu cũ.')) : !ctx.guest && w.canUndo(key) && iconBtn('lui', 'Hoàn tác', 'undo', () => change(() => w.undo(key), 'Đã hoàn tác.')),
      Object.keys(saved).some(k => !['dau', 'mat'].includes(k)) && iconBtn('lai', 'Về mặc định', 'reset', () => change(() => w.clear(key), 'Đã tháo hết đồ ngoại hình.'))
        || coMau && iconBtn('lai', 'Về màu gốc', 'reset', datMau(undefined, 'Đã về màu gốc.')));
  }
  function change(run, ok, refocus) {
    if (!ctx.active()) return;
    if(!refocus || refocus.startsWith('set'))trying={};
    mauCu = null; const done = run(); bad = !done; msg = done ? ok : 'Không đổi được: quyền dùng món này đã thay đổi. Hãy tải lại Tủ đồ.';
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
  function message(text, ...more) { bar.replaceChildren(); const head = mk('h4', '', 'Ngoại hình · ' + ctx.name);  const n = mk('div', 'wd-note', text); n.setAttribute('role', 'status'); n.append(...more); panel.replaceChildren(head, n); }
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
