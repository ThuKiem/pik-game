import {catalog, dailyIds, quote} from './shop-catalog.mjs';
import {gearPrice} from './gia-trang-bi.mjs';
import {seasonCatalog, seasonGifts, phuKienMua} from './do-mua.mjs';
import {tourWear, laVoDich} from './do-tour.mjs';

// Áo và vợt World Tour (do-tour.mjs) không nằm trong kho máy chủ: quyền dùng do phần thưởng World Tour giữ (tham số tour).
// Đồ ngoại hình: danh mục, đồ theo mùa, vệt bóng và bóng tặng theo mùa. Thẻ Trang phục bày quần áo, giày, mũ, hiệu ứng; vợt và bóng bày ở thẻ Vật phẩm. Vớ, băng tay, kính tặng hoặc bán theo mùa nằm ở Vật phẩm (index.html) như các vớ khác.
const all = [...catalog, ...seasonCatalog, ...seasonGifts.filter(i => ['Vệt bóng', 'Bóng'].includes(i.group)), ...tourWear], gifts = new Set([...seasonGifts, ...phuKienMua].map(i => i.id));
export const outfits = all.filter(item => item.group === 'Trang phục');
// Ô trang bị của đồ ngoại hình. Mỗi ô một món; ID và giá vẫn lấy từ shop-catalog.mjs.
const storedSlots = [
  ['bo', 'Quần áo'], ['vot', 'Vợt'], ['giay', 'Giày'], ['mu', 'Mũ'], ['dau', 'Đầu'], ['mat', 'Mắt'],
  ['vet', 'Vệt bóng'], ['cham', 'Chạm bóng'], ['mung', 'Ăn mừng'], ['giao', 'Giao bóng'],
  ['tay','Băng tay'], ['can','Quấn cán'], ['tui','Túi'], ['bong','Bóng'],
  ['intro', 'Ra sân'], ['sticker', 'Sticker'],
];
const BY_GROUP = { 'Mũ':'mu', 'Túi':'tui', 'Bóng':'bong', 'Vệt bóng':'vet', 'Trang phục': 'bo', 'Vợt': 'vot', 'Giày': 'giay', 'Sticker': 'sticker' };
const BY_ID = {
  'visor-trang-san':'dau','visor-bo-vang':'dau','kinh-trang-guong':'mat',
  'bang-tay-doi':'tay','quan-can-chanh':'can','quan-can-cau-vong':'can',
  'an-mung-cui-chao':'mung','an-mung-nhay-sap':'mung',
  'mu-luoi-trai': 'dau', 'bang-do-soc': 'dau', 'mu-bucket': 'dau', 'kinh-the-thao': 'mat',
  'vet-sao-bang': 'vet', 'vet-lua': 'vet', 'vet-phao-hoa': 'vet', pock: 'cham',
  'an-mung-xoay-vot': 'mung', 'an-mung-nhay-cang': 'mung', 'giao-bong-tung-cao': 'giao', 'intro-buoc-ra-san': 'intro',
};
export const hiddenHead = id => ['dau','mat'].includes(BY_ID[id]);
export const SLOTS = storedSlots.filter(([k]) => !['dau','mat'].includes(k) && all.some(i => itemSlotFor(i) === k));
function itemSlotFor(i){return BY_ID[i.id] || BY_GROUP[i.group]}
export const itemSlot = itemSlotFor;
const slots = new Map(all.map(i => [i.id, itemSlot(i)]).filter(([, s]) => s));
export const slotOf = id => slots.get(id) || null;
export const wearables = all.filter(i => slots.has(i.id));
export const SETS = 3;
const quaTour = new Set(tourWear.map(i => i.id));
const known = id => slots.has(id) && !quaTour.has(id);
const isOutfit = id => slots.get(id) === 'bo';

// Only preferences go into pik_equip. Rights never come from the profile.
export function createWardrobe({uid, read, equipment, save, now = Date.now, tour = () => null}) {
  let snapshot, pending;
  function invalidate() { snapshot = pending = undefined; }
  function current() {
    return snapshot && snapshot.owner === uid() ? snapshot : null;
  }
  async function refresh(force = false) {
    const owner = uid();
    if (!owner) { invalidate(); return false; }
    if (pending?.owner === owner) return pending.promise;
    if (!force && current() && now() >= snapshot.at && now() - snapshot.at < 30000) return true;
    const request = {owner};
    pending = request;
    request.promise = Promise.resolve().then(() => read(owner)).then(data => {
      if (request !== pending || owner !== uid()) return false;
      if (!Number.isFinite(data?.now) || !Array.isArray(data.inventory)) throw Error('inventory');
      const entries = new Map(data.inventory.filter(e => known(e?.id) || gearPrice.has(e?.id) || gifts.has(e?.id)).map(e => [e.id, e]));
      snapshot = {owner, entries, at: now(), server: data.now, deals: data.deals?.ids, catalog: data.catalog};
      return true;
    }).catch(() => {
      if (pending === request) snapshot = undefined;
      return false;
    }).finally(() => { if (pending === request) pending = undefined; });
    return request.promise;
  }
  function status(id) {
    if (quaTour.has(id)) return uid() && tour()?.has(id) ? {allowed:true, label:'Vĩnh viễn'} : {allowed:false, label:'Chưa có'};
    const s = current(), e = s?.entries.get(id);
    if (!e) return {allowed:false, label:'Chưa có'};
    if (e.permanent === true) return {allowed:true, label:'Vĩnh viễn'};
    const remaining = e.expiresAt - s.server - Math.max(0, now() - s.at);
    if (e.active === false || !Number.isFinite(e.expiresAt) || remaining <= 0)
      return {allowed:false, label:'Hết hạn'};
    return {allowed:true, label:'Còn '+Math.ceil(remaining/86400000)+' ngày'};
  }
  // Giá thuê 7 ngày để xem trước. Cửa hàng vẫn hỏi lại máy chủ khi thuê. Mã chưa mở bán trả về null.
  function price(id) {
    const s = current(), i = catalog.findIndex(x => x.id === id);
    if (i < 0 || (catalog.length === 69 && i >= 30)) return null;
    const row = Array.isArray(s?.catalog) && s.catalog.find(x => x?.id === id);
    const item = Number.isFinite(row?.week) && Number.isFinite(row?.buy) ? row : catalog[i];
    const t = s ? s.server + Math.max(0, now() - s.at) : now();
    const q = quote(item, 'week', t, Array.isArray(s?.deals) ? s.deals : dailyIds(t), s?.entries.get(id) || {});
    return q && {cost: q.cost, discount: q.discount, permanent: q.permanent};
  }
  function selected(key) {
    const pref = equipment().outfits;
    const id = uid() && pref?.owner === uid() && pref.byCharacter?.[key];
    return isOutfit(id) ? id : null;
  }
  function equip(key, id) {
    const owner = uid();
    if (!owner || (id !== null && !(isOutfit(id) && status(id).allowed))) return false;
    remember(key);
    const eq = equipment(), old = eq.outfits;
    const byCharacter = old?.owner === owner ? {...old.byCharacter} : {};
    if (id) byCharacter[key] = id;
    else delete byCharacter[key];
    eq.outfits = {owner, byCharacter};
    save();
    return true;
  }
  async function match(key) {
    const owner = uid(), id = selected(key);
    if (!id || !await refresh() || owner !== uid() || selected(key) !== id) return null;
    return status(id).allowed ? id : null;
  }
  // ---- Các ô còn lại, hoàn tác và bộ đã lưu: pik_equip.cosmetics = {owner, v, byCharacter, sets} ----
  const history = [];
  function store() {
    const c = equipment().cosmetics;
    return uid() && c?.owner === uid() ? c : null;
  }
  // Hồ sơ có thể hỏng hoặc đến từ bản khác: chỉ giữ mã đúng ô.
  function clean(items) {
    const out = {};
    for (const [slot] of storedSlots) if (slotOf(items?.[slot]) === slot) out[slot] = items[slot];
    return out;
  }
  // Lựa chọn đã lưu của nhân vật, kể cả món đã hết hạn (để thuê lại là dùng tiếp).
  function wearing(key) {
    const out = clean(store()?.byCharacter?.[key]), kit = selected(key);
    delete out.bo;
    if (kit) out.bo = kit;
    return out;
  }
  const usable = items => Object.fromEntries(Object.entries(items).filter(([, id]) => !hiddenHead(id) && status(id).allowed));
  const active = key => usable(wearing(key));
  function write(key, items, changeTrail=false) {
    const owner = uid(), eq = equipment(), old = store(), kits = eq.outfits?.owner === owner ? {...eq.outfits.byCharacter} : {};
    const {bo, ...rest} = clean(items);
    for(const k of ['dau','mat']) if(hiddenHead(old?.byCharacter?.[key]?.[k])) rest[k]=old.byCharacter[key][k];
    // Ô Bóng độc lập với thao tác đổi bộ, hoàn tác và đặt lại ngoại hình.
    if(!changeTrail){
      const trail=wearing(key).vet;
      if(trail)rest.vet=trail;else delete rest.vet;
    }
    if (bo) kits[key] = bo; else delete kits[key];
    eq.outfits = {owner, byCharacter: kits};
    eq.cosmetics = {owner, v: 1, byCharacter: {...old?.byCharacter, [key]: rest}, sets: {...old?.sets}};
    save();
  }
  function remember(key) {
    history.push({owner: uid(), key, items: wearing(key)});
    if (history.length > 20) history.shift();
  }
  function put(key, slot, id) {
    if (['dau','mat'].includes(slot) || !uid() || (id !== null && (slotOf(id) !== slot || !status(id).allowed))) return false;
    if(slot!=='vet')remember(key);
    const items = wearing(key);
    if (id) items[slot] = id; else delete items[slot];
    // Bóng vô địch và vệt bóng dùng chung ô Bóng trong khung: chọn món này thì tháo món kia.
    const bongCup=slot==='bong'&&laVoDich(id);
    if(bongCup)delete items.vet;
    if(slot==='vet'&&id&&laVoDich(items.bong))delete items.bong;
    write(key, items, slot==='vet'||bongCup);
    return true;
  }
  const canUndo = key => history.some(h => h.owner === uid() && h.key === key);
  function undo(key) {
    const i = history.findLastIndex(h => h.owner === uid() && h.key === key);
    if (!uid() || i < 0) return false;
    write(key, history.splice(i, 1)[0].items);
    return true;
  }
  function clear(key) {
    if (!uid()) return false;
    remember(key);
    write(key, {});
    return true;
  }
  function sets(key) {
    const list = store()?.sets?.[key];
    return Array.from({length: SETS}, (_, i) => {
      const s = Array.isArray(list) ? list[i] : null;
      return s && typeof s === 'object' ? {name: String(s.name || 'Bộ ' + (i + 1)).slice(0, 20), items: clean({...s.items,vet:null})} : null;
    });
  }
  function saveSet(key, i, name, items = wearing(key)) {
    if (!uid() || !(i >= 0 && i < SETS)) return false;
    const list = sets(key);
    list[i] = items && {name: String(name || '').trim().slice(0, 20) || 'Bộ ' + (i + 1), items: clean({...items,vet:null})};
    write(key, wearing(key));
    equipment().cosmetics.sets[key] = list;
    save();
    return true;
  }
  // Mặc một bộ đã lưu: món không còn quyền được bỏ qua và báo lại, không chặn các món khác.
  function applySet(key, i) {
    const s = sets(key)[i];
    if (!uid() || !s) return {ok: false, missing: []};
    const items = usable(s.items);
    remember(key);
    write(key, items);
    return {ok: true, missing: Object.values(s.items).filter(id => !hiddenHead(id) && !Object.values(items).includes(id))};
  }
  // Dùng lúc vào trận: luôn hỏi lại quyền từ máy chủ, không xác minh được thì trả về rỗng.
  async function matchAll(key) {
    const owner = uid();
    if (!Object.keys(wearing(key)).length || !await refresh() || owner !== uid()) return {};
    return active(key);
  }
  return {refresh, invalidate, status, price, selected, equip, match, wearing, active, put, undo, canUndo, clear, sets, saveSet, applySet, matchAll};
}
