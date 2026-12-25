// PIK! Giải đấu 2.0 · Đợt 4 (2.1): tính lịch sử nhóm, đối đầu (H2H), cúp truyền tay và trận đang trực tiếp.
// Thuần dữ liệu, không phụ thuộc DOM; kiểm thử trực tiếp bằng Node.

export const groupKeyOf = T => (T && T.cfg && T.cfg.nhom_id) || (T && T.code) || '';
const normName = s => String(s || '').trim().toLowerCase();
const timeOf = T => Date.parse((T && (T.updated || T.created)) || '') || 0;

export function findLiveMatches(T, M, nowMs = Date.now()) {
  if (!T || T.state !== 'play' || !M || !M.all) return [];
  const pOf = s => (T.players || []).find(p => p.slot === s) || { slot: s, name: '?', ch: 'moon' };
  const out = [];
  for (const m of M.all) {
    if (m.wait || m.res || m.a == null || m.b == null) continue;
    const pa = pOf(m.a), pb = pOf(m.b);
    const bothHere = !pa.bot && !pb.bot && pa.here === m.k && pb.here === m.k;
    const mc = m.moc;
    const best = mc && (mc.chung || mc.a_cuoi || mc.b_cuoi);
    const updMs = mc && mc.updated ? Date.parse(mc.updated) : 0;
    const fresh = updMs > 0 && nowMs - updMs <= 300000;
    if (!bothHere && !(best && fresh)) continue;
    out.push({
      k: m.k,
      stage: m.stage || '',
      a: m.a,
      b: m.b,
      pa,
      pb,
      sa: best ? best.sa : 0,
      sb: best ? best.sb : 0,
      giao: best ? best.giao : 0,
      buoc: best ? best.buoc || 0 : 0,
      chung: !!(mc && mc.chung),
      live: bothHere || fresh,
    });
  }
  return out;
}

export function computeGroupHistory(tours, modelFn, myName = '') {
  const done = (tours || [])
    .filter(T => T && T.state !== 'cancel')
    .map(T => {
      const M = modelFn(T);
      const champ = T.champ != null ? T.champ : M.champ;
      return champ != null ? { T, M, champ, at: timeOf(T) } : null;
    })
    .filter(Boolean)
    .sort((a, b) => a.at - b.at);

  const groupsMap = new Map();
  const h2hMap = new Map();
  const meNorm = normName(myName);

  for (const item of done) {
    const { T, M, champ } = item;
    const gk = groupKeyOf(T);
    const pOf = s => (T.players || []).find(p => p.slot === s) || { slot: s, name: '?', ch: 'moon' };
    const winP = pOf(champ);

    if (!groupsMap.has(gk)) {
      groupsMap.set(gk, {
        id: gk,
        name: String(T.name || gk).replace(/\s*·\s*lần\s*\d+$/i, '').trim(),
        tours: [],
        players: new Map(),
      });
    }
    const g = groupsMap.get(gk);
    g.tours.push({ code: T.code, name: T.name, at: item.at, champName: winP.name, champCh: winP.ch, champKey: normName(winP.name) });

    const touch = p => {
      const k = normName(p.name);
      if (!g.players.has(k)) g.players.set(k, { key: k, name: p.name, ch: p.ch || 'moon', bot: !!p.bot, titles: 0, w: 0, l: 0, pf: 0, pa: 0, tours: 0 });
      const r = g.players.get(k);
      r.name = p.name;
      if (p.ch) r.ch = p.ch;
      return r;
    };

    const seenInTour = new Set();
    for (const p of T.players || []) {
      const r = touch(p);
      if (!seenInTour.has(r.key)) { r.tours++; seenInTour.add(r.key); }
    }
    touch(winP).titles++;

    for (const m of M.all || []) {
      if (!m.res || m.a == null || m.b == null) continue;
      const pa = pOf(m.a), pb = pOf(m.b);
      const ra = touch(pa), rb = touch(pb);
      const sa = m.res.sa, sb = m.res.sb;
      ra.pf += sa; ra.pa += sb; rb.pf += sb; rb.pa += sa;
      if (sa > sb) { ra.w++; rb.l++; } else { rb.w++; ra.l++; }

      if (meNorm) {
        const ka = normName(pa.name), kb = normName(pb.name);
        if (ka === meNorm || kb === meNorm) {
          const opp = ka === meNorm ? pb : pa;
          const ok = normName(opp.name);
          if (ok && ok !== meNorm) {
            if (!h2hMap.has(ok)) h2hMap.set(ok, { key: ok, name: opp.name, ch: opp.ch || 'moon', bot: !!opp.bot, w: 0, l: 0, pf: 0, pa: 0 });
            const h = h2hMap.get(ok);
            const myS = ka === meNorm ? sa : sb, opS = ka === meNorm ? sb : sa;
            h.name = opp.name;
            if (opp.ch) h.ch = opp.ch;
            h.pf += myS; h.pa += opS;
            if (myS > opS) h.w++; else h.l++;
          }
        }
      }
    }
  }

  const groups = [...groupsMap.values()].map(g => {
    const latest = g.tours[g.tours.length - 1];
    let streak = 0;
    for (let i = g.tours.length - 1; i >= 0; i--) {
      if (g.tours[i].champKey === latest.champKey) streak++;
      else break;
    }
    const board = [...g.players.values()].sort((a, b) => b.titles - a.titles || b.w - a.w || (b.pf - b.pa) - (a.pf - a.pa) || b.pf - a.pf);
    const holder = g.players.get(latest.champKey) || { name: latest.champName, ch: latest.champCh, titles: 1 };
    return {
      id: g.id,
      name: g.name,
      seriesCount: g.tours.length,
      latestCode: latest.code,
      latestAt: latest.at,
      cupHolder: { name: holder.name, ch: holder.ch, streak, totalTitles: holder.titles },
      board,
      tours: g.tours.slice().reverse(),
    };
  }).sort((a, b) => b.latestAt - a.latestAt);

  const h2h = [...h2hMap.values()].sort((a, b) => (b.w + b.l) - (a.w + a.l) || b.w - a.w || (b.pf - b.pa) - (a.pf - a.pa));

  return { totalTours: done.length, groups, h2h };
}
