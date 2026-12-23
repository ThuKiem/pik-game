import {catalog} from './shop-catalog.mjs';

export const outfits = catalog.filter(item => item.group === 'Trang phục');
const known = id => outfits.some(item => item.id === id);

// Only preferences go into pik_equip. Rights never come from the profile.
export function createWardrobe({uid, read, equipment, save, now = Date.now}) {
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
      const entries = new Map(data.inventory.filter(e => known(e?.id)).map(e => [e.id, e]));
      snapshot = {owner, entries, at: now(), server: data.now};
      return true;
    }).catch(() => {
      if (pending === request) snapshot = undefined;
      return false;
    }).finally(() => { if (pending === request) pending = undefined; });
    return request.promise;
  }
  function status(id) {
    const s = current(), e = s?.entries.get(id);
    if (!e) return {allowed:false, label:'Chưa có'};
    if (e.permanent === true) return {allowed:true, label:'Vĩnh viễn'};
    const remaining = e.expiresAt - s.server - Math.max(0, now() - s.at);
    if (e.active === false || !Number.isFinite(e.expiresAt) || remaining <= 0)
      return {allowed:false, label:'Hết hạn'};
    return {allowed:true, label:'Còn '+Math.ceil(remaining/86400000)+' ngày'};
  }
  function selected(key) {
    const pref = equipment().outfits;
    const id = uid() && pref?.owner === uid() && pref.byCharacter?.[key];
    return known(id) ? id : null;
  }
  function equip(key, id) {
    const owner = uid();
    if (!owner || (id !== null && !status(id).allowed)) return false;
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
  return {refresh, invalidate, status, selected, equip, match};
}
