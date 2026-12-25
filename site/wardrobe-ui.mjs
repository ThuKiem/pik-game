import {lookBonus,bonusText} from './chi-so-do.mjs';
import {portrait} from './portrait-205.mjs';
// Thẻ "Trang phục" trong Tủ đồ: quần áo, giày, mũ và hiệu ứng: lọc theo ô và trạng thái, mặc/tháo, hoàn tác, 3 bộ đã lưu.
// Dùng ảnh vẽ gốc; hình 3D chỉ đổi khi vào trận. Quyền lấy từ máy chủ qua wardrobe.mjs.
import { wearables as allItems, hiddenHead, slotOf, SLOTS } from './wardrobe.mjs';
// Vợt, bóng, vệt bóng nằm ở thẻ Vật phẩm (Trung 25/12/2026).
const O_VAT_PHAM=['vot','bong','vet'];
const wearables=allItems.filter(i=>!hiddenHead(i.id)&&!O_VAT_PHAM.includes(slotOf(i.id)));
import { paintArt, gridKeys, itemName } from './shop-art.mjs';
import { mk, btn, iconBtn, fillBar, pickBox, card, itemArt, tichMu } from './tu-do-chung.mjs';

const SOON = 3; // còn từ 3 ngày trở xuống là sắp hết hạn, như Cửa hàng
export const STATES = [
  ['all', 'Tất cả'], ['on', 'Đang dùng'], ['rent', 'Đang thuê'], ['soon', 'Sắp hết hạn'],
  ['own', 'Vĩnh viễn'],
];
// label của wardrobe.status(): 'Chưa có' | 'Vĩnh viễn' | 'Hết hạn' | 'Còn N ngày'
export function kindOf(st) {
  if (st.label === 'Vĩnh viễn') return 'own';
  if (st.label === 'Hết hạn') return 'exp';
  return st.allowed ? 'rent' : 'none';
}
export function matches(filter, st, on) {
  if(!st.allowed)return false;
  const k = kindOf(st);
  if (filter === 'all') return true;
  if (filter === 'on') return on;
  if (filter === 'soon') return k === 'rent' && parseInt(st.label.slice(4), 10) <= SOON;
  return k === filter;
}

const view = { slot: 'all', state: 'all', set: -1, focus: null, sure: false };

// ctx: w (wardrobe), key, name, art, colors, guest, active()
export function focusItem(id) { view.focus = id; view.slot = id && !O_VAT_PHAM.includes(slotOf(id)) && slotOf(id) || 'all'; view.state = 'all'; }
export function showSlot(slot) { view.focus = null; view.slot = slot; view.state = 'all'; }
export function renderWardrobe(panel, ctx) {
  const { w, key } = ctx; panel.className = 'wd';
  const names = new Map(wearables.map(i => [i.id, itemName(i)]));
  let msg = '', bad = false, mauCu = null;
  // Thanh dưới nhân vật luôn giữ chỗ, để ảnh và lưới không nhảy khi thử món.
  const hero = ctx.art?.parentElement, bar = mk('div', 'wd-bar');
  if (ctx.active()) { hero?.querySelector('.wd-bar')?.remove(); hero?.append(bar); }
  function draw(refocus) {
    if (!ctx.active()) return;
    const on = w.active(key), saved = w.wearing(key);
    delete on.vet;delete saved.vet;ctx.refreshSlots?.(view.slot);
    const scroller=panel.closest('#lkGrid'),top=scroller?.scrollTop||0;
    if(ctx.art)portrait(ctx.art,key,ctx.previewLook?.(on)??on,ctx.colors);
    const head = mk('h4', '', 'Trang phục · ' + ctx.name);
    const note = mk('div', 'wd-note err', msg); note.setAttribute('role', 'alert');
    const customColors = !!(ctx.colors?.shirt || ctx.colors?.bottom);
    const basic = !on.bo && !customColors && !ctx.aoTrong?.();
    drawBar(on, saved, basic);
    const coSan = ctx.coSan?.() || [];
    // Hai ô chọn như Cửa hàng: đủ mọi loại mà luôn vừa khung, không phải vuốt ngang.
    const slotSel = pickBox('slot', 'Lọc theo loại', [['all', 'Tất cả'], ...SLOTS.filter(([k])=>!O_VAT_PHAM.includes(k)).map(([k, n]) => [k, (on[k] || (k==='bo' && basic) || coSan.some(x => x.slot === k && x.on())) ? n + ' ✓' : n])], view.slot, k => { view.slot = k; msg = ''; draw('slot'); });
    const state = pickBox('state', 'Lọc theo trạng thái', STATES.map(([k, n]) => [k, k === 'all' ? 'Trạng thái' : n]), view.state, k => { view.state = k; msg = ''; draw('state'); });

    const sets = mk('div', 'wd-row wd-sets'), list = w.sets(key);
    list.forEach((s, i) => { const b = btn(s ? s.name : 'Bộ ' + (i + 1) + ' (trống)', () => { view.set = view.set === i ? -1 : i; view.sure = false; msg = ''; draw('set' + i); }); b.dataset.f = 'set' + i; if (!s) b.className = 'empty'; b.setAttribute('aria-pressed', String(view.set === i)); b.setAttribute('aria-expanded', String(view.set === i)); sets.append(b); });
    const open = view.set >= 0 ? setBox(view.set, list[view.set]) : null;

    const filter = mk('div', 'wd-filter'); filter.append(slotSel, state);

    const grid = mk('div', 'wd-grid'); grid.setAttribute('role', 'group'); grid.setAttribute('aria-label', 'Món ngoại hình');
    const items = wearables.filter(({ id }) => (view.slot === 'all' || slotOf(id) === view.slot) && matches(view.state, w.status(id), on[slotOf(id)] === id));
    // Bộ gốc là trạng thái mặc định của chính nhân vật, không cần quyền từ cửa hàng.
    if (['all','bo'].includes(view.slot) && matches(view.state,{allowed:true,label:'Vĩnh viễn'},basic)) {
      grid.append(card({
        f:'i-bo-basic', id:'bo-basic', name:'Bộ Basic', art:itemArt('bo-basic-'+key),
        cls:basic?'on':'', thuong:'Mặc định', state:basic?'✓ Đang dùng':'Có sẵn',thao:()=>ctx.thaoBasic?.(),
        onclick:()=>{
          if(!ctx.active() || (!saved.bo && !customColors && !ctx.aoTrong?.()))return;
          if(saved.bo && !w.equip(key,null))return;
          if(customColors){
            const {shirt,bottom,...other}=ctx.colors;
            ctx.colors=Object.keys(other).length?other:undefined;
            ctx.datMau?.(ctx.colors);
          }
          ctx.macBasic?.();
          msg='Đã mặc Bộ Basic.';bad=false;mauCu=null;
          draw('i-bo-basic');ctx.changed?.();
        }
      }));
    }
    // Giày và mũ vốn có nằm dưới món ngoại hình cùng ô: tháo món kia ra thì món này hiện lại.
    for (const x of coSan) {
      const mang = !on[x.slot] && x.on(); if (!['all', x.slot].includes(view.slot) || !matches(view.state, x.quyen, mang)) continue;
      const han = x.quyen.label === 'Vĩnh viễn' ? '' : x.quyen.label;
      grid.append(card({
        f: 'i-' + x.id, id: x.id, name: x.ten, art: itemArt(x.art), cls: [mang && 'on', matches('soon', x.quyen) && 'soon'].filter(Boolean).join(' '), phu: x.phu, thuong: x.goc ? 'Mặc định' : '',
        state: mang ? '✓ Đang dùng' + (han ? ' · ' + han : '') : x.goc ? 'Có sẵn' : han || 'Vĩnh viễn',
        onclick: () => {
          if (!ctx.active() || on[x.slot] && !w.put(key, x.slot, null)) return;
          x.dat(!mang); if (x.slot === 'mu' && !mang && !ctx.mu.on()) ctx.mu.doi();
          msg = (mang ? 'Đã tháo ' : 'Đã mặc ') + x.ten + '.'; bad = false; mauCu = null; draw('i-' + x.id); ctx.changed?.();
        } }));
    }
    for (const { id } of items) {
      const name = names.get(id);
      const slot = slotOf(id), st = w.status(id), kind = kindOf(st), worn = on[slot] === id;
      const art = mk('span', 'wd-art'); paintArt(art, id, key);
      const b = card({ f: 'i-' + id, id, art, name,
        phu:bonusText(lookBonus(id,slot)),cls: [worn && 'on', id === view.focus && 'focus', matches('soon', st) && 'soon'].filter(Boolean).join(' '),
        state: worn ? '✓ Đang dùng' + (kind === 'own' ? '' : ' · ' + st.label) : st.label,
        onclick: () => {
          if (slot === 'mu' && !worn && ctx.mu && !ctx.mu.on()) ctx.mu.doi(); // vừa đội mũ thì cho hiện
          change(() => w.put(key, slot, worn ? null : id), (worn ? 'Đã tháo ' : 'Đã mặc ') + name + '.', 'i-' + id);
        } });
      grid.append(b);
    }
    // Xếp theo loại: quần áo, giày, mũ, rồi hiệu ứng; trong mỗi loại món có sẵn đứng đầu.
    const hang = b => b.dataset.id === 'bo-basic' ? 0 : SLOTS.findIndex(([k]) => k === (coSan.find(x => x.id === b.dataset.id)?.slot || slotOf(b.dataset.id)));
    grid.append(...[...grid.children].sort((a, b) => hang(a) - hang(b)));
    if (!grid.children.length) { const e = mk('div', 'wd-empty', 'Không có món nào khớp bộ lọc. '); e.append(btn('Bỏ lọc', () => { view.slot = view.state = 'all'; draw('slot'); })); grid.append(e); }
    gridKeys(grid); gridKeys(sets);
    const mu = (on.mu || coSan.some(x => x.slot === 'mu' && x.on())) && ctx.mu && ['all', 'mu'].includes(view.slot) ? [tichMu({ on: ctx.mu.on, doi: () => { ctx.mu.doi(); msg = ''; bad = false; draw('hien-mu'); } })] : [];
    panel.replaceChildren(head, ...(bad && msg ? [note] : []), filter, ...mu, grid, sets, ...(open ? [open] : []));
    if(ctx.guest)sets.hidden=true;
    if(scroller)scroller.scrollTop=['slot','state'].includes(refocus)?0:top;
    const pick = k => hero?.querySelector(`[data-f="${k}"]`) || panel.querySelector(`[data-f="${k}"]`);
    // Nút vừa bấm có thể đã ẩn: đưa tiêu điểm về nút còn lại cạnh đó.
    const f = refocus && (pick(refocus) || (['undo', 'reset'].includes(refocus) && (bar.querySelector('button') || pick('slot'))));
    if (f) f.focus({ preventScroll: true });
    if (refocus?.startsWith('set') && open)open.scrollIntoView({block:'nearest'});
    if (view.focus && !refocus && w.status(view.focus).allowed) panel.querySelector('.focus')?.scrollIntoView({ block: 'center' });
    if (refocus) view.focus = null;
  }
  function drawBar(on, saved, basic) {
    const n = Object.keys(on).length + Number(basic), coMau = Object.keys(ctx.colors || {}).length > 0;
    // Đã về mặc định mà áo quần còn màu phối từ trước thì cho về màu gốc, lui lại được.
    const datMau = (mau, ok) => () => { mauCu = mau ? null : ctx.colors; ctx.colors = mau; ctx.datMau?.(mau); msg = ok; bad = false; draw('reset'); };
    const cau = !bad && msg || (basic && n===1 ? 'Đang mặc Bộ Basic' : n ? 'Đang mặc ' + n + ' món' : 'Chọn món đã có để mặc');
    const tich = (slot, ten) => ({ ten, f: 'sanh-' + slot, on: ctx.sanh.on(slot), doi: () => {
      ctx.sanh.doi(slot); msg = ''; bad = false; draw('sanh-' + slot);
    } });
    fillBar(bar, ctx.sanh ? { phu: cau, tich: [tich('mu', 'Hiện mũ'), tich('kinh', 'Hiện kính')] } : cau,
      mauCu ? iconBtn('lui', 'Hoàn tác', 'undo', datMau(mauCu, 'Đã lấy lại màu cũ.')) : !ctx.guest && w.canUndo(key) && iconBtn('lui', 'Hoàn tác', 'undo', () => change(() => w.undo(key), 'Đã hoàn tác.')),
      Object.keys(saved).some(k => !['dau', 'mat'].includes(k)) && iconBtn('lai', 'Về mặc định', 'reset', () => change(() => w.clear(key), 'Đã tháo hết đồ ngoại hình.'))
        || coMau && iconBtn('lai', 'Về màu gốc', 'reset', datMau(undefined, 'Đã về màu gốc.')));
  }
  function change(run, ok, refocus) {
    if (!ctx.active()) return;

    mauCu = null; const done = run(); bad = !done; msg = done ? ok : 'Không đổi được: quyền dùng món này đã thay đổi. Hãy tải lại Tủ đồ.';
    draw(refocus || 'undo'); ctx.changed?.();
  }
  function setBox(i, s) {
    const box = mk('div', 'wd-set'), name = mk('input'), row = mk('div', 'wd-row'), wear = w.wearing(key), any = Object.keys(wear).some(k=>k!=='vet'&&!hiddenHead(wear[k]));
    name.maxLength = 20; name.value = s ? s.name : ''; name.placeholder = 'Tên bộ (tối đa 20 ký tự)'; name.setAttribute('aria-label', 'Tên bộ ' + (i + 1)); name.dataset.f = 'name';
    const store = () => change(() => w.saveSet(key, i, name.value), 'Đã lưu ' + (name.value.trim() || 'Bộ ' + (i + 1)) + '.', 'set' + i);
    if (s) {
      row.append(btn('Mặc bộ này', () => { let miss = []; change(() => { const r = w.applySet(key, i); miss = r.missing; return r.ok; }, 'Đã mặc ' + s.name + '.', 'set' + i); if (miss.length) { msg = 'Đã mặc ' + s.name + ', trừ món chưa có quyền dùng: ' + miss.map(id => names.get(id)).join(', ') + '.'; bad = true; draw('set' + i); } }),
        btn('Lưu đè', store), btn(view.sure ? 'Bấm lại để xóa' : 'Xóa', () => { if (!view.sure) { view.sure = true; draw(); return; } view.sure = false; view.set = -1; change(() => w.saveSet(key, i, '', null), 'Đã xóa ' + s.name + '.', 'set' + i); }));
      name.onchange = () => { if (name.value.trim() && name.value.trim() !== s.name) change(() => w.saveSet(key, i, name.value, s.items), 'Đã đổi tên bộ.', 'set' + i); };
      row.children[1].disabled = !any;
      box.append(name, row, mk('div', 'wd-note', Object.values(s.items).filter(id=>!hiddenHead(id)&&slotOf(id)!=='vet'&&w.status(id).allowed).map(id => names.get(id)).join(' · ') || 'Bộ này trống.'));
    } else {
      const b = btn('Lưu đồ đang mặc', store); b.disabled = !any; row.append(b); name.onkeydown = e => { if (e.key === 'Enter' && any) { e.preventDefault(); store(); } };
      box.append(name, row); if (!any) box.append(mk('div', 'wd-note', 'Hãy mặc ít nhất một món rồi lưu.'));
    }
    return box;
  }
  function message(text, ...more) { bar.replaceChildren(); const head = mk('h4', '', 'Trang phục · ' + ctx.name);  const n = mk('div', 'wd-note', text); n.setAttribute('role', 'status'); n.append(...more); panel.replaceChildren(head, n); }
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
