// neon/qa-v2.mjs — bộ đo kỹ thuật neon v2 (#219).
// Độc lập, không import: chạy trong bản offline với đúng buildChar/loadCharacter, makeAthlete, measure và THREE của site/index.html.
// Đơn vị: A.contact[n].p là vị trí mặt vợt theo MÉT (holder ở gốc, KHÔNG nhân .01). Ngưỡng 2 mm = 0.002 m.
// Không dispose/xóa gì trong cache: chỉ mượn c.wrap rồi trả về đúng cha cũ.

export const TOL_M = 0.002;
export const EPS_M = 1e-9; // bù sai số dấu phẩy động khi so đúng bằng ngưỡng
export const STROKES = ['forehand', 'volley', 'smash', 'backhand', 'bvolley', 'dink'];
export const CYCLES = 3;
export const MAX_ABS_M = 5; // |tọa độ| lớn hơn => nghi đã nhân 100 (cm)
const REQ = ['CH', 'loadCharacter', 'makeAthlete', 'measure', 'scene', 'enable', 'renderer', 'draw', 'sha'];
const FN = ['loadCharacter', 'makeAthlete', 'measure', 'enable', 'draw', 'sha'];
// Audit mặc định bật/tắt neon cả 8 nhân vật
export const TARGETS = [['moon', 'Moon'], ['truu', 'Trung'], ['lyn', 'Hân'], ['su', 'Su'],
  ['ian', 'Lynh'], ['kens', 'Hưng'], ['minh', 'Minh'], ['lan', 'Lan']];

const r6 = v => Math.round(v * 1e6) / 1e6;
const msg = e => (e && e.message) || String(e);
export const xyz = p => [r6(p.x), r6(p.y), r6(p.z)];
export function dist(a, b) { const dx = a.x - b.x, dy = a.y - b.y, dz = a.z - b.z; return Math.sqrt(dx * dx + dy * dy + dz * dz); }
export function within(d, tol = TOL_M) { return Number.isFinite(d) && d <= tol + EPS_M; }

// So 6 cú: trả bảng tọa độ trước/sau và sai lệch (m, mm)
export function compareContacts(base, cur, tol = TOL_M) {
  const rows = []; let max = 0, pass = true, bad = false;
  for (const n of STROKES) {
    const a = base && base[n], b = cur && cur[n];
    if (!a || !b) { rows.push({ stroke: n, missing: true, pass: false }); pass = false; bad = true; continue; }
    const d = dist(a, b), ok = within(d, tol);
    if (!ok) pass = false;
    if (Number.isFinite(d)) max = Math.max(max, d); else bad = true;
    rows.push({ stroke: n, before: xyz(a), after: xyz(b), dM: +d.toPrecision(6), dMm: r6(d * 1000), pass: ok });
  }
  return { pass, maxDevM: bad ? null : +max.toPrecision(6), maxDevMm: bad ? null : r6(max * 1000), rows };
}

export async function audit(env = {}, opts = {}) {
  const t0 = Date.now(), tol = opts.tol ?? TOL_M, cycles = opts.cycles ?? CYCLES;
  const R = { id: 'neon-qa-v2', issue: 219, pass: false, unit: 'm', tolM: tol, tolMm: tol * 1000, cycles, strokes: STROKES,
    errors: [], warnings: [], baseline: {}, repeatability: null, neon: {}, renderer: {}, hashes: {}, finalNeon: false, durationMs: 0 };
  const err = s => R.errors.push(s), warn = s => R.warnings.push(s);

  const missing = REQ.filter(k => env[k] == null);
  if (missing.length) err('thiếu tham số: ' + missing.join(', '));
  for (const k of FN) if (env[k] != null && typeof env[k] !== 'function') err(`${k} không phải hàm`);
  if (R.errors.length) { R.durationMs = Date.now() - t0; return R; }

  const { CH, scene, renderer } = env;
  const mem = () => { const m = renderer && renderer.info && renderer.info.memory; return m ? { geometries: m.geometries, textures: m.textures } : null; };
  const hash = async s => String(await env.sha(s));
  const home = new Map(); // c -> cha gốc của c.wrap (để trả lại)
  let A = null;

  // trả wrap của c về cha gốc (hoặc gỡ khỏi holder nếu ban đầu không có cha)
  const restore = c => {
    const parent = home.has(c) ? home.get(c) : null;
    if (parent) { if (c.wrap.parent !== parent) parent.add(c.wrap); }
    else if (A && c.wrap.parent === A.holder) A.holder.remove(c.wrap);
  };
  // gỡ mọi nhân vật khác khỏi holder trước khi gắn c => holder chỉ có đúng 1 nhân vật
  const attach = c => {
    for (const o of home.keys()) if (o !== c && o.wrap.parent === A.holder) restore(o);
    if (c.wrap.parent !== A.holder) A.holder.add(c.wrap);
    A.C = c;
  };
  const snap = c => {
    const prevC = A.C;
    attach(c);
    try {
      A.contact = {}; env.measure(A);
      const out = {};
      for (const n of STROKES) { const p = A.contact[n] && A.contact[n].p; if (p) out[n] = { x: p.x, y: p.y, z: p.z }; }
      return out;
    } finally { restore(c); A.C = prevC; } // đo xong trả wrap về đúng chỗ cũ
  };
  const checkUnits = (key, cs) => {
    for (const n in cs) for (const v of xyz(cs[n]))
      if (!Number.isFinite(v)) return err(`${key}.${n}: tọa độ không hữu hạn`);
      else if (Math.abs(v) > MAX_ABS_M) return err(`${key}.${n}: |p|>${MAX_ABS_M} — p có vẻ đã nhân 100, yêu cầu mét`);
  };
  const setNeon = async (c, on) => {
    const r = env.enable(c, on);
    if (r && typeof r.then === 'function') { err(`enable(${c.key},${on}) trả Promise — yêu cầu đồng bộ`); await r; }
  };
  const doDraw = async c => {
    const r = await env.draw(c);
    if (!r || !Number.isFinite(r.calls) || !Number.isFinite(r.triangles)) { err(`draw(${c.key}) không trả {calls,triangles} hợp lệ`); return { calls: null, triangles: null }; }
    return { calls: r.calls, triangles: r.triangles };
  };
  const look = c => {
    let nodes = 0; if (c.wrap && typeof c.wrap.traverse === 'function') c.wrap.traverse(() => nodes++);
    return JSON.stringify({
      meshes: (c.meshes || []).map(o => ({ u: o.uuid, m: [].concat(o.material).map(m => m && m.uuid), v: o.visible })),
      outlines: (c.outlines || []).map(o => ({ u: o.uuid, v: o.visible })), nodes,
    });
  };
  const same = (a, b) => a.calls === b.calls && a.triangles === b.triangles;

  try {
    A = env.makeAthlete(0);
    if (!A || !A.holder || typeof A.holder.add !== 'function') throw new Error('makeAthlete không trả athlete có holder');
    R.renderer.before = mem();

    // ---- nạp 8 nhân vật (dùng cache, không xóa) ----
    const keys = Object.keys(CH), chars = {};
    if (keys.length !== 8) err(`CH có ${keys.length} nhân vật, cần 8`);
    for (const k of keys) {
      try {
        const c = await env.loadCharacter(k);
        if (!c || !c.wrap || !c.padG) throw new Error('thiếu wrap/padG');
        if (!home.has(c)) home.set(c, c.wrap.parent || null);
        chars[k] = c;
      } catch (e) { err(`nạp ${k}: ${msg(e)}`); }
    }

    // ---- baseline 8 người x 6 cú, đo 2 lần để kiểm tất định ----
    let rep = 0;
    const raw = {};
    for (const k in chars) {
      const c = chars[k], a = snap(c), b = snap(c);
      raw[k] = a; checkUnits(k, a);
      const miss = STROKES.filter(n => !a[n]);
      if (miss.length) err(`${k}: thiếu cú ${miss.join(', ')}`);
      const cmp = compareContacts(a, b, tol);
      if (cmp.maxDevM != null) rep = Math.max(rep, cmp.maxDevM);
      R.baseline[k] = { name: CH[k].name, h: CH[k].h, contacts: Object.fromEntries(STROKES.filter(n => a[n]).map(n => [n, xyz(a[n])])), missing: miss };
    }
    R.repeatability = { maxDevM: rep, maxDevMm: r6(rep * 1000), pass: within(rep, tol) };
    if (!R.repeatability.pass) err(`measure không tất định: lệch ${R.repeatability.maxDevMm} mm giữa 2 lần đo`);
    else if (rep > 1e-9) warn(`measure lệch ${R.repeatability.maxDevMm} mm giữa 2 lần đo (dưới ngưỡng)`);
    R.hashes.baseline = await hash(JSON.stringify(R.baseline));

    // ---- cả 8 nhân vật: trước/sau bật neon, bật tắt lặp ----
    for (const [key, name] of TARGETS) {
      const k = chars[key] ? key : Object.keys(chars).find(x => CH[x].name === name);
      if (!k) { err(`không có nhân vật ${name}`); continue; }
      const c = chars[k], T = { key: k, name, pass: false };
      R.neon[k] = T;
      await setNeon(c, false);
      const look0 = look(c), before = snap(c), d0 = await doDraw(c);
      T.vsBaseline = compareContacts(raw[k], before, tol); // nếu lệch: neon đã bật sẵn trước khi audit
      if (!T.vsBaseline.pass) warn(`${k}: tắt neon lệch baseline ${T.vsBaseline.maxDevMm} mm (neon bật sẵn?)`);
      T.hashOff = await hash(look0);
      T.cycles = [];
      let max = 0, ok = true; const dOns = [], dOffs = [];
      for (let i = 0; i < cycles; i++) {
        await setNeon(c, true);
        const on = snap(c), dOn = await doDraw(c), hOn = await hash(look(c));
        await setNeon(c, false);
        const off = snap(c), dOff = await doDraw(c), hOff = await hash(look(c));
        const cOn = compareContacts(before, on, tol), cOff = compareContacts(before, off, tol);
        for (const x of [cOn, cOff]) { if (!x.pass) ok = false; max = x.maxDevM == null ? NaN : Math.max(max, x.maxDevM); }
        dOns.push(dOn); dOffs.push(dOff);
        const lookRestored = hOff === T.hashOff;
        if (!lookRestored) { ok = false; err(`${k} vòng ${i + 1}: tắt neon không khôi phục vật liệu/hiển thị/node`); }
        T.cycles.push({ i: i + 1, on: cOn, off: cOff, drawOn: dOn, drawOff: dOff, hashOn: hOn, hashOff: hOff, lookRestored });
      }
      if (!ok || !Number.isFinite(max)) err(`${k}: lệch tiếp xúc vượt ${tol * 1000} mm hoặc thiếu cú (max ${Number.isFinite(max) ? r6(max * 1000) : 'n/a'} mm)`);
      const onStable = dOns.every(d => same(d, dOns[0])), offRestores = dOffs.every(d => same(d, d0));
      if (!onStable) err(`${k}: draw calls/triangles khi bật neon không ổn định giữa các vòng`);
      if (!offRestores) err(`${k}: tắt neon không trả draw calls/triangles về như trước`);
      const noIncrease = d0.calls != null && dOns.every(d => d.calls != null && d.calls <= d0.calls && d.triangles <= d0.triangles);
      if (!noIncrease) err(`${k}: bật neon làm tăng draw calls/triangles (${d0.calls}/${d0.triangles} -> ${dOns.map(d => `${d.calls}/${d.triangles}`).join(', ')})`);
      // neon thay vật liệu chứ không thêm lệnh vẽ: chỉ cảnh báo khi hash vật liệu/hiển thị không đổi
      if (T.cycles.length && T.cycles.every(x => x.hashOn === T.hashOff)) warn(`${k}: bật neon không đổi hash vật liệu/hiển thị — neon có hiển thị thật?`);
      T.draw = { before: d0, on: dOns[0] || null, offAfter: dOffs[dOffs.length - 1] || null,
        delta: dOns[0] && d0.calls != null && dOns[0].calls != null ? { calls: dOns[0].calls - d0.calls, triangles: dOns[0].triangles - d0.triangles } : null,
        onStable, offRestores, noIncrease };
      T.maxDevM = Number.isFinite(max) ? +max.toPrecision(6) : null;
      T.maxDevMm = Number.isFinite(max) ? r6(max * 1000) : null;
      T.table = T.cycles[0] ? T.cycles[0].on.rows : []; // bảng tọa độ tắt->bật vòng 1 (các vòng khác trong T.cycles)
      T.pass = ok && Number.isFinite(max) && onStable && offRestores && noIncrease && R.errors.every(e => !e.startsWith(`enable(${k}`));
    }
  } catch (e) {
    err('lỗi không mong đợi: ' + msg(e));
  } finally {
    // trả wrap về cha cũ, gỡ athlete tạm; KHÔNG dispose geometry/material/texture của cache
    for (const c of home.keys()) {
      try { restore(c); } catch (e) { warn(`trả wrap ${c.key}: ${msg(e)}`); }
    }
    if (A) {
      try { A.mixer && A.mixer.stopAllAction && A.mixer.stopAllAction(); A.mixer && A.mixer.uncacheRoot && A.mixer.uncacheRoot(A.root); } catch (e) { warn('dừng mixer: ' + msg(e)); }
      try { scene.remove(A.holder); } catch (e) { warn('gỡ holder: ' + msg(e)); }
    }
    R.renderer.after = mem();
    const b = R.renderer.before, a = R.renderer.after;
    if (b && a && (a.geometries > b.geometries || a.textures > b.textures)) warn(`bộ nhớ GPU tăng: geometries ${b.geometries}->${a.geometries}, textures ${b.textures}->${a.textures}`);
  }

  R.finalNeon = false; // cả 8 nhân vật để ở trạng thái tắt sau audit
  R.pass = R.errors.length === 0 && TARGETS.every(([k, n]) => Object.values(R.neon).some(T => (T.key === k || T.name === n) && T.pass)) && !!(R.repeatability && R.repeatability.pass);
  R.durationMs = Date.now() - t0;
  return R;
}
