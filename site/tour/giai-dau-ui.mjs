// PIK! Giải đấu 2.0 · Đợt 3 (Thiết kế 04): lớp dựng giao diện thuần cho Giải nhóm (#gn) và Cúp cá nhân (#tour).
// Không chạm DOM toàn cục hay Three.js; có thể kiểm thử trực tiếp bằng Node.

import { nha } from '../nhan-vat.mjs';

export const GD_IC = {
  lui: 'M15 5l-7 7 7 7',
  toi: 'M9 5l7 7-7 7',
  nhom: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',
  cup: 'M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18M5 21h14M12 15v6M18 3H6v6a6 6 0 0 0 12 0V3Z',
  cong: 'M12 5v14M5 12h14',
  so: 'M4 9h16M4 15h16M10 3 8 21M16 3l-2 18',
  tich: 'M5 13l4 4L19 7',
  khien: 'M12 2 4 5v6c0 5.5 3.4 9.7 8 11 4.6-1.3 8-5.5 8-11V5l-8-3Zm-3 10 2 2 4-4',
  gio: 'M12 7v5l3 2M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z',
  bao: 'M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0ZM12 9v4M12 17h.01',
  khoa: 'M7 11V7a5 5 0 0 1 10 0v4M5 11h14v10H5z',
  matsong: 'M2 2l20 20M8.5 16.5a5 5 0 0 1 7 0M5 12.8a10 10 0 0 1 5-2.5M15.3 10.6a10 10 0 0 1 3.7 2.2M12 20h.01',
  song: 'M8.5 16.5a5 5 0 0 1 7 0M5 12.8a10 10 0 0 1 14 0M1.7 9a15 15 0 0 1 20.6 0M12 20h.01',
  xoa: 'M6 6l12 12M18 6 6 18',
  chinh: 'M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6',
  thu: 'M3 6h18v12H3zM3 7l9 7 9-7',
  chep: 'M9 9h11v11H9zM5 15H4V4h11v1',
  lap: 'M17 2l4 4-4 4M3 11V9a4 4 0 0 1 4-4h14M7 22l-4-4 4-4M21 13v2a4 4 0 0 1-4 4H3',
  nay: 'M7 4l12 8-12 8z',
};

// Số đo cân hình từng nhân vật (từ Thiết kế 04, đo bổ sung cho Mr.Pick, Camille và bốn người ẩn): cỡ tranh, đỉnh đầu, gót, trục thân; mặt trên ảnh đại diện.
export const HINH = {
  moon: { than: [570, 1200, 5, 1194, 366], mat: [160, 8, 240] },
  lan: { than: [563, 1280, 13, 1266, 375], mat: [161, 18, 262] },
  su: { co: 0.86, than: [580, 1200, 5, 1194, 390], mat: [152, 8, 250] },
  minh: { than: [552, 1280, 13, 1261, 342], mat: [163, 25, 228] },
  ian: { than: [506, 1200, 8, 1191, 338], mat: [161, 22, 245] },
  lyn: { co: 0.95, than: [599, 1200, 4, 1194, 381], mat: [151, 25, 235] },
  kens: { than: [533, 1200, 4, 1195, 349], mat: [150, 2, 240] },
  truu: { than: [546, 1200, 5, 1194, 357], mat: [150, 2, 240] },
  mrpick: { than: [565, 1200, 10, 1192, 308], mat: [150, 20, 250] },
  camille: { than: [687, 1800, 5, 1795, 452], mat: [150, 14, 246] },
  serene: { than: [798, 1800, 12, 1790, 527], mat: [155, 14, 246] },
  ren: { than: [768, 1800, 12, 1789, 488], mat: [147, 14, 246] },
  marcus: { than: [798, 1800, 10, 1790, 497], mat: [143, 14, 246] },
  luiza: { than: [780, 1800, 8, 1791, 515], mat: [152, 14, 246] },
};

export const GD_GOI = ['Cúp cuối tuần', 'Kèo tối thứ Sáu', 'Giải sân Công viên', 'Ai trùm hôm nay'];

export const GD_FMT_META = {
  ko: { ten: 'Loại trực tiếp', y: 'Thua là dừng, nhanh tìm ra vô địch', so: [4, 8, 16], min: 3 },
  ph: { ten: 'Phân hạng đầy đủ', y: '8 người, ai cũng đánh đủ 3 trận xếp hạng 1 đến 8', so: [8], min: 8 },
  rr: { ten: 'Vòng tròn', y: 'Ai cũng gặp nhau', so: [4, 5, 6, 7, 8], min: 3 },
  gko: { ten: 'Bảng + loại', y: 'Đánh vòng bảng, nhất nhì bảng vào vòng loại', so: [8, 12, 16], min: 8 },
};

export const gdEsc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const gdIc = k => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="${GD_IC[k] || ''}"/></svg>`;
export const gdCleanCode = s => String(s || '').toUpperCase().replace(/[^A-HJKMNP-Z2-9]/g, '').slice(0, 6);
export const gdSoTran = (f, n) => f === 'ph' ? 12 : f === 'ko' ? Math.max(1, n - 1) : f === 'rr' ? n * (n - 1) / 2 : n <= 8 ? 15 : n <= 12 ? 19 : 31;
export const gdMoiNguoi = (f, n) => f === 'ph' ? '3' : f === 'ko' ? '1 đến ' + Math.max(1, Math.ceil(Math.log2(Math.max(2, n)))) : f === 'rr' ? String(Math.max(1, n - 1)) : n <= 8 ? '3 đến 5' : n <= 12 ? '2 đến 5' : '3 đến 6';
export const gdHoaTxt = n => `Hòa ${(n || 11) - 1}–${(n || 11) - 1} thì đánh tiếp, ai hơn 2 điểm trước là thắng.`;
export const gdLuatTxt = cfg => `${cfg && cfg.rules === 'fast' ? 'Nhanh' : 'Chuẩn'} ${(cfg && cfg.to) || 11}`;
export const gdTieBreakTxt = cfg => cfg && cfg.tb === 'mini'
  ? 'Bằng số trận thắng thì xét bảng phụ giữa nhóm hòa (trận thắng, hiệu số, tổng điểm trong nhóm), rồi tới hiệu số toàn giải.'
  : 'Bằng số trận thắng thì xét đối đầu (khi 2 người hòa), rồi tới hiệu số và tổng điểm.';

export function gdLayoutInfo(w, h, tls = 1) {
  const z = Math.max(1, Number(tls) || 1);
  const ew = w / z, eh = h / z;
  // Ngang mà hẹp dưới 560px (phóng to trình duyệt): hai cột chỉ còn khoảng 200px, tên bị bẻ từng chữ, nên xếp một cột như máy dọc.
  const k = h >= w ? (w < 600 ? 'doc' : 'docto') : (h < 541 ? (w < 560 ? 'doc' : 'ngang') : 'ngangto');
  return { k, hep: k === 'doc' && ew <= 350, thap: (k === 'ngang' && eh < 376) || (k === 'doc' && eh < 420), cao: Math.round(eh) };
}

export function gdApplyLayout(el, w = globalThis.innerWidth || 390, h = globalThis.innerHeight || 844) {
  if (!el) return { k: 'doc', hep: false, thap: false, cao: 844 };
  let tls = 1;
  try { tls = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--tls')) || 1; } catch {}
  const info = gdLayoutInfo(w, h, tls);
  el.dataset.k = info.k;
  el.toggleAttribute('data-hep', info.hep);
  el.toggleAttribute('data-thap', info.thap);
  el.style.setProperty('--cao', info.cao + 'px');
  return info;
}

export function gdToanHtml(chKey, lat = false) {
  const k = HINH[chKey] ? chKey : 'moon';
  const [w, h, dinh, got, truc] = HINH[k].than;
  const co = HINH[k].co || 1;
  const f = x => +x.toFixed(4);
  return `<img class="${lat ? 'lat' : ''}" src="${nha(k)}full/${k}.webp" alt="" data-nv="${k}" style="--co:${co};--cao-hinh:${f(co * h / (got - dinh))};--truc:${f(truc / w * 100)}%;--dinh:${f(dinh / h * 100)}%">`;
}

export function gdAvHtml(chKey, customSrc = '') {
  if (customSrc && !/^av\/[a-z0-9_-]+\.png$/i.test(customSrc)) {
    return `<span class="gd-av raw"><img src="${gdEsc(customSrc)}" alt=""></span>`;
  }
  const k = HINH[chKey] ? chKey : 'moon';
  const [t, d, b] = HINH[k].mat.map(x => x / 300);
  const q = Math.max(t, 1 - t);
  const z = Math.min(1.24, Math.max(0.88 / (b - d), 0.5 / (1 - q)));
  const kep = (x, lo) => Math.min(0, Math.max(lo, x));
  const f = x => (x * 100).toFixed(1) + '%';
  return `<span class="gd-av"><img src="${nha(k)}av/${k}.png" alt="" style="width:${f(z)};height:${f(z)};left:${f(kep(0.5 - t * z, 1 - z))};top:${f(kep(0.03 - d * z, 1 - z))}"></span>`;
}

// ---------- mảnh HTML dùng chung ----------
const btn = (a, v, h, cls = 'gd-btn', extra = '') => `<button type="button" class="${cls}" data-a="${gdEsc(a)}" data-v="${gdEsc(v)}" ${extra}>${h}</button>`;
const chinh = (a, v, h, s = '', dis = false) => btn(a, v, `<span>${h}</span>${s ? `<small>${s}</small>` : ''}`, dis ? 'gd-btn' : 'gd-btn primary', dis ? 'disabled aria-disabled="true"' : '');
const phu = (a, v, h, c = '') => btn(a, v, h, 'gd-btn trong ' + c);
const vien = (c, h, i = '') => `<span class="gd-vien ${c}">${i ? gdIc(i) : ''}${h}</span>`;
const bao = (i, h, c = '') => `<div class="gd-bao ${c}">${gdIc(i)}<span>${h}</span></div>`;
const chips = a => `<div class="gd-chips">${a.filter(Boolean).map(x => `<span class="gd-chip">${gdEsc(x)}</span>`).join('')}</div>`;
const the = (h, c = '') => `<section class="gd-the ${c}">${h}</section>`;
const dauThe = (n, r = '', c = '') => `<div class="gd-ngang2"><span class="gd-nhan ${c}">${n}</span>${r}</div>`;
const tom = a => `<div class="gd-tom">${a.map(([k, v]) => `<div><small>${k}</small><b>${v}</b></div>`).join('')}</div>`;
const congBang = () => bao('khien', '<b>Công bằng:</b> đồ mặc chỉ để ngắm, trong giải nhóm không cộng chỉ số cho ai.');
const hinh = k => `<img class="gd-hinh" src="tour/tranh/${k}.webp" alt="">`;
const cupImg = (m, cls = 'gd-cup-ve') => `<img class="${cls}" src="tour/tranh/cup-${m}.webp" alt="">`;
const maBox = (s, c = '') => `<div class="gd-ma ${c}" role="img" aria-label="Mã giải ${gdEsc(s)}">${[...String(s || '').padEnd(6)].slice(0, 6).map(x => `<i>${gdEsc(x.trim())}</i>`).join('')}</div>`;

export function buildShellHtml({ title, backAction = 'back', tab = '', rightBtn = '', mot = '', trai = '', phai = '', dock = '', err = '', layoutK = 'doc' }) {
  const tabHtml = tab ? `<nav class="gd-tab to" aria-label="Loại giải">
    <button type="button" data-a="tab" data-v="gn" ${tab === 'gn' ? 'aria-current="page"' : ''}>${gdIc('nhom')}Giải nhóm</button>
    <button type="button" data-a="tab" data-v="cup" ${tab === 'cup' ? 'aria-current="page"' : ''}>${gdIc('cup')}Cúp cá nhân</button>
  </nav>` : '';
  const trongDau = !!tab && layoutK === 'ngang';
  const phaiNut = rightBtn || '<span class="gd-tron trong" aria-hidden="true"></span>';
  const errHtml = err ? `<div class="gd-err-bar">${gdEsc(err)}</div>` : '';
  return `<div class="gd-shell" data-mot="${mot ? '1' : ''}">
    <header class="gd-dau ${trongDau ? 'co-tab' : ''}">
      <button type="button" class="gd-tron" data-a="${gdEsc(backAction)}" data-v="" aria-label="Quay lại">${gdIc('lui')}</button>
      <h1>${gdEsc(title)}</h1>
      ${trongDau ? tabHtml.replace(' to"', '"') : ''}
      ${phaiNut}
    </header>
    ${trongDau ? '' : tabHtml}
    <main class="gd-than ${dock ? '' : 'khong'}">
      ${mot
        ? `<div class="gd-cuon"><div class="gd-cot gd-mot-cot">${errHtml}${mot}</div></div>`
        : `<div class="gd-cuon"><div class="gd-cot gd-trai">${errHtml}${trai}</div><div class="gd-cot gd-phai">${phai}</div></div>`}
      ${dock ? `<div class="gd-dock">${dock}</div>` : ''}
    </main>
  </div>`;
}

// ---------- CÚP CÁ NHÂN (Thiết kế 04: #tour) ----------
export function buildCupHtml(ctx) {
  const { lvl, dbl, detail, bang = 0, tour, cups = {}, proOpen = false, chMap = {}, courts = {}, tourLv = {}, tourRounds = [], tourCourt = [], standingsFn, oppSlotFn, slotNameFn, slotChFn, meAvFn, avFn, myName = 'Bạn', layoutK = 'doc' } = ctx;
  const cupFile = { easy: 'dong', mid: 'bac', hard: 'vang' };
  const t = tour;
  const L = tourLv[lvl] || { name: 'Mức Vừa', cup: 'Cúp bạc' };

  if (detail) {
    const g = Math.max(0, Math.min(3, bang || 0));
    const GN = ['A', 'B', 'C', 'D'];
    const st = standingsFn(t, g);
    const played = (t.gres || []).some(m => Math.floor(m.a / 4) === g);
    const bangHtml = `<table class="gd-bang"><thead><tr><th>#</th><th>${t.dbl ? 'Cặp đấu' : 'Tay vợt'}</th><th>T–B</th><th>HS</th></tr></thead><tbody>${st.map((o, i) => {
      const ch = slotChFn(t, o.s), isMe = !!t.slots[o.s]?.me, d = o.pf - o.pa;
      const av = gdAvHtml(ch, isMe ? meAvFn(ch) : avFn(ch));
      return `<tr class="${isMe ? 'gd-me' : ''} ${i === 1 ? 'cat' : ''}"><td>${played ? i + 1 : '–'}</td><td><div>${av}<b>${gdEsc(slotNameFn(t, o.s))}</b></div></td><td>${o.w}–${o.l}</td><td>${d > 0 ? '+' + d : d < 0 ? '−' + (-d) : 0}</td></tr>`;
    }).join('')}</tbody></table>`;

    const rows = [];
    for (let r = 0; r < 3; r++) {
      const res = (t.gres || []).find(m => m.a === 0 && m.d === r);
      const opp = res ? res.b : oppSlotFn(t, r);
      const known = opp != null && (r <= t.round || t.state !== 'play');
      const ch = known ? slotChFn(t, opp) : 'moon';
      const stV = res && res.w === 0 ? vien('ok', `${res.sa}–${res.sb}`, 'tich')
        : res ? vien('xau', `${res.sa}–${res.sb}`)
        : r === t.round && t.state === 'play' ? vien('ban', 'Trận tới', 'nay') : vien('', 'Khóa', 'khoa');
      rows.push(`<div class="gd-ng ${r === t.round && t.state === 'play' ? 'toi' : ''}">${known ? gdAvHtml(ch, avFn(ch)) : `<span class="gd-o-trong">?</span>`}<span class="t"><b>${known ? gdEsc(slotNameFn(t, opp)) : 'Chưa rõ'}</b><small>${gdEsc(tourRounds[r]?.name || 'Lượt ' + (r + 1))} · sân ${gdEsc(courts[tourCourt[r]] || '')}</small></span>${stV}</div>`);
    }
    for (let k = 0; k < 3; k++) {
      const r = 3 + k;
      const res = (t.res && t.res[k] || []).find(m => m.a === 0);
      const opp = res ? res.b : oppSlotFn(t, r);
      const known = opp != null && (r <= t.round || t.state !== 'play');
      const ch = known ? slotChFn(t, opp) : 'moon';
      const stV = res && res.w === 0 ? vien('ok', `${res.sa}–${res.sb}`, 'tich')
        : res ? vien('xau', `${res.sa}–${res.sb}`)
        : r === t.round && t.state === 'play' ? vien('ban', 'Trận tới', 'nay') : vien('', 'Khóa', 'khoa');
      rows.push(`<div class="gd-ng ${r === t.round && t.state === 'play' ? 'toi' : ''}">${known ? gdAvHtml(ch, avFn(ch)) : `<span class="gd-o-trong">?</span>`}<span class="t"><b>${known ? gdEsc(slotNameFn(t, opp)) : 'Chưa rõ'}</b><small>${gdEsc(tourRounds[r]?.name || '')} · sân ${gdEsc(courts[tourCourt[r]] || '')}</small></span>${stV}</div>`);
    }

    const rNow = tourRounds[t.round] || { name: 'Vòng bảng' };
    const oNow = t.state === 'play' ? oppSlotFn(t, t.round) : null;
    const dock = t.state === 'play'
      ? chinh('cupPlay', '', `Vào trận ${gdEsc(rNow.name)}`, oNow != null ? `${gdEsc(myName)} gặp ${gdEsc(slotNameFn(t, oNow))}` : '')
      : chinh('cupReset', '', 'Chơi giải mới', t.state === 'champ' ? `Bạn đã vô địch ${gdEsc(L.name)}` : 'Bốc lại bảng đấu');

    const trai = the(`${dauThe('Đường tới cúp', t.state === 'play' ? vien('v', t.round < 3 ? 'Vòng bảng không đánh lại' : t.retry > 0 ? 'Còn 1 lần đánh lại' : 'Hết lượt đánh lại', 'lap') : vien(t.state === 'champ' ? 'ok' : 'xau', t.state === 'champ' ? 'Đã vô địch' : 'Đã dừng'))}<div class="gd-ds">${rows.join('')}</div>`, 'gian');
    const phai = the(`${dauThe(`Bảng ${GN[g]} · hai ${t.dbl ? 'cặp' : 'người'} đầu đi tiếp`, t.round >= 3 ? vien('ok', 'Đã qua vòng bảng', 'tich') : '')}<div class="gd-tab" role="radiogroup" aria-label="Chọn bảng">${GN.map((n, gi) => `<button type="button" role="radio" data-a="cupBang" data-v="${gi}" aria-checked="${gi === g}">Bảng ${n}</button>`).join('')}</div>${bangHtml}`, 'gian');
    return buildShellHtml({ title: `${L.cup}${t.dbl ? ' · đôi' : ''}`, backAction: 'cupBack', trai, phai, dock, layoutK });
  }

  // Màn tổng quan Cúp cá nhân
  const stageIdx = t.state === 'champ' ? 4 : t.state === 'out' ? -1 : t.round < 3 ? 0 : t.round === 3 ? 1 : t.round === 4 ? 2 : 3;
  const oNow = t.state === 'play' ? oppSlotFn(t, t.round) : null;
  const rNow = tourRounds[t.round] || { name: 'Vòng bảng' };
  const statusLine = t.state === 'champ'
    ? 'Bạn đã vô địch mức này. Chơi lại lúc nào cũng được.'
    : t.state === 'out'
    ? 'Giải này đã dừng. Bốc lại bảng mới để tranh cúp.'
    : lvl === 'hard' && !proOpen && t.round === 0
    ? 'Vô địch mức Khó để mở mức Pro khi đấu với máy.'
    : `Trận tới: ${rNow.name}${oNow != null ? ' gặp ' + slotNameFn(t, oNow) : ''}. ${t.round < 3 ? 'Vòng bảng không đánh lại.' : t.retry > 0 ? 'Còn 1 lần đánh lại.' : 'Hết lượt đánh lại.'}`;

  const trai = the(`${cupImg(cupFile[lvl] || 'bac')}
    <div><h2 class="gd-h1">${gdEsc(L.cup)} · ${gdEsc(L.name.toLowerCase())}</h2>
    <p class="gd-phu">${t.dbl ? `16 cặp, bạn đánh cùng ${gdEsc(chMap[t.mate]?.name || 'đồng đội')}` : '16 tay vợt'} · luật Chuẩn 11</p></div>
    <div class="gd-duong">${['Vòng bảng', 'Tứ kết', 'Bán kết', 'Chung kết'].map((v, i) => `<div class="${i < stageIdx ? 'xong' : i === stageIdx ? 'nay' : ''}">${gdIc(i < stageIdx ? 'tich' : i === stageIdx ? 'nay' : 'khoa')}${v}</div>`).join('')}</div>
    <p class="gd-nho">${gdEsc(statusLine)}</p>`, 'cup giua gian');

  const levelsHtml = ['easy', 'mid', 'hard'].map(k => {
    const lk = tourLv[k] || { name: k, cup: k };
    const tk = ctx.tourOfFn(k);
    const hasCup = (cups[k] || 0) > 0;
    const tag = hasCup ? vien('ok', `Đã có cúp${cups[k] > 1 ? ' ×' + cups[k] : ''}`, 'tich')
      : tk.state === 'play' && (tk.round > 0 || tk.retry < 1) ? vien('ban', (tourRounds[tk.round]?.name || 'Đang đấu'))
      : vien('', 'Chưa chơi');
    return btn('cupLvl', k, `${cupImg(cupFile[k], 'gd-hc')}<span class="t"><b>${gdEsc(lk.name)}</b><small>${gdEsc(lk.cup)}</small></span>${tag}`, 'gd-muc', `role="radio" aria-checked="${k === lvl}"`);
  }).join('');

  const phai = `<div class="gd-tab" role="radiogroup" aria-label="Kiểu đánh">
    <button type="button" role="radio" data-a="cupDbl" data-v="0" aria-checked="${!dbl}">Đơn</button>
    <button type="button" role="radio" data-a="cupDbl" data-v="1" aria-checked="${!!dbl}">Đôi cùng máy</button>
  </div>
  ${the(`<div class="gd-xep" role="radiogroup" aria-label="Chọn mức">${levelsHtml}</div>
    ${proOpen
      ? bao('tich', '<b>Mức Pro đã mở.</b> Giải đơn và giải đôi lưu tiến độ riêng.', 'ok')
      : bao('khoa', '<b>Mức Pro đang khóa.</b> Vô địch mức Khó để mở. Giải đơn và giải đôi lưu riêng.')}`, 'gian')}`;

  const ctaTxt = t.state === 'champ' ? 'Chơi giải mới' : t.state === 'out' ? 'Chơi lại giải mới' : t.round > 0 ? `Vào ${rNow.name}` : `Bắt đầu ${L.name}`;
  const dock = chinh(t.state === 'play' ? 'cupPlay' : 'cupReset', '', gdEsc(ctaTxt), t.state === 'play' && oNow != null ? `Gặp ${gdEsc(slotNameFn(t, oNow))}` : '')
    + phu('cupDetail', '', 'Xem bảng điểm & nhánh đấu');

  return buildShellHtml({ title: 'Giải đấu', backAction: 'back', tab: 'cup', trai, phai, dock, layoutK });
}

// ---------- GIẢI NHÓM (Thiết kế 04: #gn) ----------
function playerAvatar(T, p, me, avFn) {
  return gdAvHtml(p?.ch || 'moon', avFn ? avFn(p, me) : '');
}

function courtLabel(T, courtsInfo) {
  if (!T || !T.cfg) return 'Công viên';
  if (T.cfg.court === 'random') return 'Ngẫu nhiên';
  return courtsInfo[T.cfg.court]?.name || 'Công viên';
}

function buildBracketMatchCard(T, m, me, avFn, opts = {}) {
  const pOf = s => (T.players || []).find(p => p.slot === s) || { slot: s, name: '?', ch: 'moon' };
  const r = m.res, wa = r && r.sa > r.sb, wb = r && r.sb > r.sa;
  const c = m.moc && m.moc.chung, vg = m.vang;
  const isMe = m.a === me || m.b === me;
  const row = (s, sc, win, lose) => {
    if (s == null) return `<p class="thua"><em>?</em><span>${gdEsc(opts.waitTxt || 'Chưa rõ')}</span><strong></strong></p>`;
    const p = pOf(s);
    return `<p class="${s === me ? 'gd-me' : ''} ${win ? 'thang' : lose ? 'thua' : ''}">${playerAvatar(T, p, me, avFn)}<span>${gdEsc(p.name)}</span><strong>${sc != null ? sc : ''}</strong></p>`;
  };
  let ft = '';
  if (r && r.by === 'forfeit') ft = `<span>Bỏ cuộc${r.ta != null ? ` · thực tế ${r.ta}–${r.tb}` : ''}</span>`;
  else if (r && r.by === 'owner') ft = `<span>Phân xử${r.ly ? ': ' + gdEsc(r.ly) : ''}</span>`;
  else if (m.cho) ft = `<span style="color:var(--gd-bad)">${m.cho === 'xu' ? 'Chờ phân xử' : m.cho === 'lech' ? 'Hai máy báo lệch' : 'Chờ xác nhận'}</span>`;
  else if (vg && vg.bao_slot != null) ft = `<span style="color:var(--gd-gold)">Đang báo vắng</span>`;
  else if (c) ft = `<span style="color:var(--gd-sky)">Đang dở ${c.sa}–${c.sb}</span>`;
  else if (!m.wait && !r && pOf(m.a).here === m.k && pOf(m.b).here === m.k) ft = `<span style="color:var(--gd-ok)">Đang đấu</span>`;
  const cls = `gd-tr ${isMe ? 'toi' : ''} ${opts.cup ? 'cup' : ''} ${m.cho ? 'cho' : ''}`;
  const inner = `${row(m.a, r ? r.sa : null, wa, wb)}${row(m.b, r ? r.sb : null, wb, wa)}${ft ? `<div class="gd-tr-ft">${ft}</div>` : ''}`;
  return opts.clickable
    ? `<button type="button" class="${cls}" data-a="openMatch" data-v="${gdEsc(m.k)}">${inner}</button>`
    : `<div class="${cls}">${inner}</div>`;
}

function buildScoreboard(T, m, sa, sb, subTxt, me, avFn, opts = {}) {
  const pOf = s => (T.players || []).find(p => p.slot === s) || { slot: s, name: '?', ch: 'moon' };
  const pa = pOf(m.a), pb = pOf(m.b);
  return `<div class="gd-bs">
    <div>${playerAvatar(T, pa, me, avFn)}<b class="${m.a === me ? 'gd-me' : ''}">${gdEsc(pa.name)}${m.a === me ? ' (bạn)' : ''}</b>${opts.p ? `<small>${gdEsc(opts.p)}</small>` : ''}</div>
    <div><span class="gd-diem"><span class="${sa < sb && !opts.dang ? 'kem' : ''}">${sa}</span><i>–</i><span class="${sb < sa && !opts.dang ? 'kem' : ''}">${sb}</span></span><small>${gdEsc(subTxt)}</small></div>
    <div>${playerAvatar(T, pb, me, avFn)}<b class="${m.b === me ? 'gd-me' : ''}">${gdEsc(pb.name)}${m.b === me ? ' (bạn)' : ''}</b>${opts.q ? `<small>${gdEsc(opts.q)}</small>` : ''}</div>
  </div>`;
}

function buildStandTable(T, table, me, avFn) {
  const pOf = s => (T.players || []).find(p => p.slot === s) || { slot: s, name: '?', ch: 'moon' };
  return `<table class="gd-bang"><thead><tr><th>#</th><th>Tay vợt</th><th>T–B</th><th>Hiệu số</th></tr></thead><tbody>${table.rows.map((o, i) => {
    const p = pOf(o.s), d = o.pf - o.pa;
    return `<tr class="${o.s === me ? 'gd-me' : ''} ${table.up && i + 1 === table.up ? 'cat' : ''}"><td>${i + 1}</td><td><div>${playerAvatar(T, p, me, avFn)}<b>${gdEsc(p.name)}${o.s === me ? ' (bạn)' : ''}</b></div></td><td>${o.w}–${o.l}</td><td>${d > 0 ? '+' + d : d < 0 ? '−' + (-d) : 0}</td></tr>`;
  }).join('')}</tbody></table>`;
}

function buildLogHtml(T) {
  if (!T || !T.nhat_ky || !T.nhat_ky.length) return '';
  const pOf = s => s == null ? 'Hệ thống' : ((T.players || []).find(p => p.slot === s)?.name || '?');
  const mo = {
    san_sang: 'xác nhận sẵn sàng', rot_mang: 'báo mất kết nối', bo_cuoc: 'bỏ cuộc',
    bao_vang: 'báo đối thủ vắng', huy_vang: 'hủy báo vắng', chot_vang: 'chốt xử vắng',
    phan_xu: 'phân xử', mo_lai: 'mở lại trận', de_nghi_chu: 'đề nghị chuyển quyền chủ giải',
    chuyen_chu: 'nhận quyền chủ giải', tu_choi_chu: 'từ chối quyền chủ giải',
    yeu_cau_xu: 'yêu cầu phân xử bất thường', chot: 'chốt kết quả',
  };
  const rows = T.nhat_ky.slice(0, 20).map(n => {
    const tm = n.luc ? new Date(n.luc).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : '';
    const ct = n.ct || {};
    const extra = ct.ly ? ` (“${gdEsc(ct.ly)}”)` : ct.ta != null && ct.tb != null ? ` (thực tế ${ct.ta}–${ct.tb})` : ct.sa != null && ct.sb != null ? ` (${ct.sa}–${ct.sb})` : '';
    return `<li>${tm ? tm + ' · ' : ''}<b>${gdEsc(pOf(n.s))}</b> ${mo[n.loai] || gdEsc(n.loai)}${n.k ? ' [' + gdEsc(n.k) + ']' : ''}${extra}</li>`;
  }).join('');
  return `<details class="gd-log"><summary>Nhật ký giải đấu (${T.nhat_ky.length})</summary><ul>${rows}</ul></details>`;
}

export function buildGroupHtml(ctx) {
  const {
    view, sub = '', T, list = [], listErr = false, mine = {}, err = '', form = null,
    typed = '', preview = null, previewErr = '', invited = null, rematchFrom = null,
    tabVong = 0, tabBang = 0, openMatch = null, uiState = {},
    groupStats = null, liveMatches = [],
    myName = 'Bạn', myChar = 'moon', chMap = {}, courtsInfo = {}, gnCourts = [], diffMap = {},
    avFn, modelFn, meFn, ownerSlotFn, isOwnerFn, trungLapFn, coTheXuThayFn, alertOfFn,
    fmtSecFn, conFn, nowMs = Date.now(), linkFn, layoutK = 'doc',
  } = ctx;

  // 1. MÀN TẠO GIẢI NHANH (create / standard)
  if (view === 'new') {
    const F = form || { name: GD_GOI[0], fmt: 'ko', max: 4, to: 11, court: 'park', diff: 'mid', bots: false, dbl: false, rules: 'fast' };
    const isStd = F.rules === 'std';
    const meta = GD_FMT_META[F.fmt] || GD_FMT_META.ko;
    const sanImg = F.court === 'random' ? 'tour/tranh/san-dem.webp' : `courts/${F.court}.jpg`;
    const sanTen = F.court === 'random' ? 'Sân ngẫu nhiên' : 'Sân ' + (courtsInfo[F.court]?.name || 'Công viên');

    if (sub === 'advanced') {
      const trai = the(`<span class="gd-nhan">Thể thức</span>
        <div class="gd-xep" role="radiogroup" aria-label="Thể thức">${Object.entries(GD_FMT_META).map(([k, t]) =>
          btn('fFmt', k, `<span class="gd-dongb"><b>${t.ten}</b><i class="gd-cham"></i></span><small>${t.y}</small>`, 'gd-chon', `role="radio" aria-checked="${F.fmt === k}"`)
        ).join('')}</div>
        <span class="gd-nhan">Số người</span>
        <div class="gd-nut-chon" role="radiogroup" aria-label="Số người">${meta.so.map(n =>
          btn('fMax', String(n), String(n), '', `role="radio" aria-checked="${F.max === n}"`)
        ).join('')}</div>
        ${tom([['Tổng số trận', gdSoTran(F.fmt, F.max) + ' trận'], ['Mỗi người đánh', gdMoiNguoi(F.fmt, F.max) + ' trận']])}`, 'gian');

      const phai = the(`<span class="gd-nhan">Kiểu đánh</span>
        <div class="gd-nut-chon" role="radiogroup" aria-label="Kiểu đánh">
          ${btn('fDbl', '0', 'Đơn', '', `role="radio" aria-checked="${!F.dbl}"`)}
          ${btn('fDbl', '1', 'Đôi, mỗi người 1 máy', '', `role="radio" aria-checked="${!!F.dbl}"`)}
        </div>
        <span class="gd-nhan">Trận chạm</span>
        <div class="gd-nut-chon" role="radiogroup" aria-label="Trận chạm">${[11, 15, 21].map(n =>
          btn('fTo', String(n), n + ' điểm', '', `role="radio" aria-checked="${F.to === n}"`)
        ).join('')}</div>
        <span class="gd-nhan">Sân đấu</span>
        <div class="gd-sans" role="radiogroup" aria-label="Sân đấu">
          ${gnCourts.map(k => btn('fCourt', k, `<img src="courts/${k}.jpg" alt=""><span>${gdEsc(courtsInfo[k]?.name || k)}</span>`, '', `role="radio" aria-checked="${F.court === k}"`)).join('')}
          ${btn('fCourt', 'random', `<img class="xx" src="tour/tranh/xuc-xac.webp" alt=""><span>Ngẫu nhiên</span>`, '', `role="radio" aria-checked="${F.court === 'random'}"`)}
        </div>
        ${btn('fBots', '', `<span><b>Thiếu người thì thêm máy</b><small>Đang ${F.bots ? 'bật' : 'tắt'}. Trận gặp máy đánh ngay trên máy của bạn.</small></span><i></i>`, 'gd-gat', `role="switch" aria-checked="${!!F.bots}"`)}
        ${F.bots || F.dbl ? `<span class="gd-nhan">Mức của máy</span><div class="gd-nut-chon" role="radiogroup" aria-label="Mức của máy">${['easy', 'mid', 'hard', 'pro'].filter(k => diffMap[k]).map(k => btn('fDiff', k, gdEsc(diffMap[k].name), '', `role="radio" aria-checked="${F.diff === k}"`)).join('')}</div>` : ''}
        <span class="gd-nhan">Nhịp giải (hạn chờ vắng &amp; tranh chấp)</span>
        <div class="gd-xep" role="radiogroup" aria-label="Nhịp giải">
          ${btn('fCheDo', 'nhanh', `<span class="gd-dongb"><b>Giải nhanh · 1 buổi</b><i class="gd-cham"></i></span><small>Ân hạn vắng 15 phút, hạn tranh chấp 30 phút.</small>`, 'gd-chon', `role="radio" aria-checked="${F.che_do !== 'tu_do'}"`)}
          ${btn('fCheDo', 'tu_do', `<span class="gd-dongb"><b>Giải tự do · nhiều ngày</b><i class="gd-cham"></i></span><small>Ân hạn vắng 30 phút, hạn tranh chấp 12 giờ.</small>`, 'gd-chon', `role="radio" aria-checked="${F.che_do === 'tu_do'}"`)}
        </div>`, 'gian');

      return buildShellHtml({ title: 'Tùy chỉnh giải', backAction: 'newSimple', trai, phai, dock: chinh('newSimple', '', 'Dùng cài đặt này'), err, layoutK });
    }

    const hoa = gdHoaTxt(F.to);
    const trai = the(`<label class="gd-nhan" for="gdTenGiai">Tên giải</label>
      <input class="gd-nhap" id="gdTenGiai" maxlength="40" value="${gdEsc(F.name)}" autocomplete="off">
      ${btn('fGoi', '', gdIc('lap') + 'Gợi ý tên khác', 'gd-lien', 'style="align-self:flex-start;margin:-6px 0 -8px"')}
      <div class="gd-anh-san"><img src="${gdEsc(sanImg)}" alt=""><div class="gd-h3">${gdEsc(sanTen)}</div></div>
      ${tom([['Thể thức', meta.ten], ['Số người', F.max + ' người'], ['Kiểu đánh', F.dbl ? 'Đôi cùng máy' : 'Đơn'], ['Thiếu người', F.bots ? 'Thêm máy' : 'Không thêm máy']])}
      ${phu('newAdv', '', gdIc('chinh') + 'Đổi thể thức, số người, sân')}`, 'gian');

    const phai = the(`<span class="gd-nhan">Cách tính điểm</span>
      <div class="gd-xep" role="radiogroup" aria-label="Cách tính điểm">
        ${btn('fRules', 'fast', `<span class="gd-dongb"><b>Nhanh ${F.to} · mặc định</b><i class="gd-cham"></i></span><small>Pha nào thắng cũng được 1 điểm. Trận gọn, dễ theo dõi.</small>`, 'gd-chon', `role="radio" aria-checked="${!isStd}"`)}
        ${btn('fRules', 'std', `<span class="gd-dongb"><b>Chuẩn ${F.to}</b><i class="gd-cham"></i></span><small>Chỉ bên đang giao bóng mới được điểm. Trận dài hơn.</small>`, 'gd-chon', `role="radio" aria-checked="${isStd}"`)}
      </div>
      ${bao('bao', `<b>${gdEsc(hoa.split(',')[0])},</b>${gdEsc(hoa.split(',').slice(1).join(','))} Luật khóa lại khi bốc thăm.${F.fmt !== 'ko' ? ' Hòa điểm vòng tròn xét bảng phụ giữa nhóm hòa trước hiệu số toàn bảng.' : ''}`, 'v')}
      ${congBang()}`, 'gian');

    const dock = chinh('createGo', '', 'Tạo giải và nhận mã', `${F.max} người · ${gdSoTran(F.fmt, F.max)} trận`);
    return buildShellHtml({ title: 'Tạo giải nhanh', backAction: 'list', trai, phai, dock, err, layoutK });
  }

  // 2. MÀN NHẬP MÃ & XEM TRƯỚC LỜI MỜI (join / found / error / full / started / finished)
  if (view === 'join') {
    if (previewErr) {
      const trai = the(`${hinh('ve-rach')}${maBox(typed, 'loi')}<h2 class="gd-h2">Không có giải nào mang mã này</h2><p class="gd-phu">${gdEsc(previewErr)}</p>`, 'giua gian loi');
      const phai = the(`<h3 class="gd-h3">Thử cách này</h3>${[['So lại từng ký tự', 'Hay nhầm nhất là hai ký tự đổi chỗ'], ['Xin link mời', 'Bấm link là vào thẳng, không cần mã']].map(([a, b], i) => `<div class="gd-buoc"><i>${i + 1}</i><div><div class="gd-h3">${a}</div><div class="gd-nho">${b}</div></div></div>`).join('')}`, 'gian');
      return buildShellHtml({ title: 'Nhập mã giải', backAction: 'joinReset', trai, phai, dock: chinh('joinReset', '', 'Nhập lại mã') + phu('goNew', '', 'Tạo giải của bạn'), layoutK });
    }
    if (preview) {
      const P = preview, M = modelFn(P), f = GD_FMT_META[P.cfg?.fmt] || GD_FMT_META.ko;
      const own = (P.players || []).find(x => x.slot === ownerSlotFn(P)) || P.players?.[0] || { name: 'Chủ giải', ch: 'moon' };
      const ds = (P.players || []).map(p => `<div class="gd-ng">${playerAvatar(P, p, -1, avFn)}<span class="t"><b>${gdEsc(p.name)}</b><small>${p.slot === ownerSlotFn(P) ? 'Chủ giải · ' : ''}${gdEsc(chMap[p.ch]?.name || '')}</small></span></div>`).join('');

      if (P.state === 'cancel') {
        const trai = the(`${hinh('coi')}${vien('xau', 'Đã hủy', 'xoa')}<h2 class="gd-h1">${gdEsc(own.name)} đã hủy giải này</h2><p class="gd-phu">Giải không còn nhận người chơi mới.</p>`, 'giua gian loi');
        const phai = the(`<h3 class="gd-h3">Vẫn muốn đấu?</h3><p class="gd-phu">Tạo giải mới và gửi mã cho cả nhóm.</p>`, 'gian');
        return buildShellHtml({ title: P.name, backAction: 'list', trai, phai, dock: chinh('goNew', '', 'Tạo giải mới') + phu('list', '', 'Về Giải đấu'), layoutK });
      }
      if (P.state === 'done' || M.champ != null) {
        const chSlot = P.champ != null ? P.champ : M.champ;
        const winP = (P.players || []).find(x => x.slot === chSlot) || { name: '?' };
        const trai = the(`${cupImg('vang')}${vien('v', 'Đã trao cúp', 'cup')}<h2 class="gd-h1">${gdEsc(winP.name)} vô địch</h2><p class="gd-phu">${P.players.length} người · ${f.ten}</p>`, 'cup giua gian');
        const phai = the(`<h3 class="gd-h3">Kết quả giải</h3><p class="gd-phu">Giải này đã kết thúc. Bạn có thể mở xem toàn bộ sơ đồ và bảng điểm.</p>`, 'gian');
        return buildShellHtml({ title: P.name, backAction: 'list', trai, phai, dock: chinh('openTour', P.code, 'Xem kết quả giải') + phu('goNew', '', 'Tạo giải của bạn'), layoutK });
      }
      if (P.state === 'play') {
        const trai = the(`${hinh('coi')}${vien('cho', 'Đang đấu', 'nay')}<h2 class="gd-h1">Giải đã bốc thăm rồi</h2><p class="gd-phu">Không vào thêm được, nhưng bạn xem sơ đồ và kết quả trực tiếp được.</p>`, 'giua gian');
        const phai = the(`<div class="gd-ngang2"><h3 class="gd-h3">Người tham gia</h3>${vien('', `${P.players.length} người`)}</div><div class="gd-ds">${ds}</div>`, 'gian');
        return buildShellHtml({ title: P.name, backAction: 'list', trai, phai, dock: chinh('openTour', P.code, 'Xem sơ đồ giải') + phu('goNew', '', 'Tạo giải của bạn'), layoutK });
      }
      const conCho = Math.max(0, (P.cfg?.max || 8) - (P.players?.length || 0));
      if (conCho <= 0) {
        const trai = the(`${hinh('ghe')}${maBox(P.code, 'tat')}<h2 class="gd-h2">Giải đã đủ ${P.cfg?.max || P.players.length} người</h2><p class="gd-phu">Có người rời phòng thì bạn vào được ngay bằng mã này.</p>`, 'giua gian');
        const phai = the(`<div class="gd-ngang2"><h3 class="gd-h3">Đang chờ bốc thăm</h3>${vien('v', `${P.players.length}/${P.cfg?.max || P.players.length} người`)}</div><div class="gd-ds">${ds}</div>`, 'gian');
        return buildShellHtml({ title: P.name, backAction: 'joinReset', trai, phai, dock: chinh('goNew', '', 'Tạo giải của bạn') + phu('joinReset', '', 'Nhập mã khác'), layoutK });
      }
      // Tìm thấy giải còn chỗ (found)
      const trai = the(`${dauThe(`${gdEsc(own.name)} mời bạn vào`, vien('ok', `Còn ${conCho} chỗ`, 'tich'))}
        <h2 class="gd-h1">${gdEsc(P.name)}</h2>
        ${tom([['Thể thức', f.ten], ['Luật', gdLuatTxt(P.cfg)], ['Kiểu đánh', P.cfg?.dbl ? 'Đôi cùng máy' : 'Đơn'], ['Sân', courtLabel(P, courtsInfo)]])}
        <p class="gd-nho">${gdHoaTxt(P.cfg?.to)}</p>${congBang()}`, 'gian');
      const phai = the(`<div class="gd-ngang2"><h3 class="gd-h3">Đã vào</h3>${vien('cho', `${P.players.length}/${P.cfg?.max || 8} người`)}</div><div class="gd-ds">${ds}</div>`)
        + the(`<span class="gd-nhan">Bạn sẽ vào với</span><div class="gd-ng toi">${gdAvHtml(myChar, avFn ? avFn({ slot: -9, ch: myChar }, -9) : '')}<span class="t"><b>${gdEsc(myName)}</b><small>Nhân vật ${gdEsc(chMap[myChar]?.name || myChar)}</small></span></div>`, 'gian');
      return buildShellHtml({ title: 'Lời mời vào giải', backAction: 'joinReset', trai, phai, dock: chinh('joinConfirm', P.code, 'Vào giải') + phu('joinReset', '', 'Nhập mã khác'), err, layoutK });
    }

    // Màn nhập 6 ô mã
    const s = gdCleanCode(typed);
    const oMa = `<div class="gd-ma">${[...s.padEnd(6)].map((c, i) => `<i class="${i === s.length ? 'con' : ''}">${gdEsc(c.trim())}</i>`).join('')}<input id="gdCodeIn" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Mã giải 6 ký tự" value="${gdEsc(s)}"></div>`;
    const trai = the(`<h2 class="gd-h2">Mã giải có 6 ký tự</h2>${oMa}<p class="gd-nho">Gõ chữ thường cũng được. Có link mời thì bấm thẳng vào link, không cần nhập mã.</p>`, 'giua gian');
    const phai = the(`<h3 class="gd-h3">Mã nằm ở đâu?</h3><p class="gd-phu">Trong tin nhắn chủ giải gửi, hoặc trên phòng chờ của chủ giải.</p>${bao('so', 'Mã không bao giờ có chữ <b>I, L, O</b> hay số <b>0, 1</b>, nên không lo nhìn nhầm.')}`, 'gian');
    const dock = chinh('joinLookup', s, 'Tìm giải', s.length < 6 ? `Còn thiếu ${6 - s.length} ký tự` : '', s.length < 6);
    return buildShellHtml({ title: 'Nhập mã giải', backAction: 'list', trai, phai, dock, err, layoutK });
  }

  // 3a. MÀN LỊCH SỬ NHÓM, CÚP TRUYỀN TAY & ĐỐI ĐẦU (stats)
  if (view === 'stats') {
    const st = groupStats || { totalTours: 0, groups: [], h2h: [] };
    const cupCards = st.groups.length
      ? st.groups.map(g => {
          const h = g.cupHolder;
          const boardRows = g.board.slice(0, 6).map((r, i) => {
            const d = r.pf - r.pa;
            return `<tr><td>${i + 1}</td><td><div>${gdAvHtml(r.ch, '')}<b>${gdEsc(r.name)}</b></div></td><td>${r.titles}</td><td>${r.w}–${r.l} (${d >= 0 ? '+' + d : d})</td></tr>`;
          }).join('');
          return the(`${dauThe(`${g.seriesCount} giải đã đấu`, vien('v', h.streak >= 2 ? `Giữ cúp ${h.streak} lần liền` : 'Đang giữ cúp', 'cup'))}
            <h2 class="gd-h2">${gdEsc(g.name)}</h2>
            <div class="gd-ds"><div class="gd-ng toi">${gdAvHtml(h.ch, '')}<span class="t"><b>${gdEsc(h.name)}</b><small>Đang giữ cúp truyền tay · tổng ${h.totalTitles} cúp</small></span>${vien('v', 'Giữ cúp', 'cup')}</div></div>
            <table class="gd-bang"><thead><tr><th>#</th><th>Tay vợt</th><th>Cúp</th><th>T–B (HS)</th></tr></thead><tbody>${boardRows}</tbody></table>
            <div class="gd-hang">${phu('openTour', g.latestCode, 'Giải mới nhất')}${phu('rematchStart', g.latestCode, gdIc('lap') + 'Tái đấu nhóm')}</div>`, 'cup gian');
        }).join('')
      : the(`${cupImg('vang')}<h2 class="gd-h2">Chưa có lịch sử nhóm</h2><p class="gd-phu">Hoàn thành giải nhóm hoặc tái đấu cùng nhóm bạn để theo dõi Cúp truyền tay tại đây.</p>`, 'giua gian');

    const h2hHtml = st.h2h.length
      ? the(`<h3 class="gd-h3">Đối đầu của bạn (${gdEsc(myName)})</h3>
          <table class="gd-bang"><thead><tr><th>#</th><th>Đối thủ</th><th>T–B</th><th>Hiệu số</th></tr></thead><tbody>${st.h2h.slice(0, 10).map((r, i) => {
            const d = r.pf - r.pa;
            return `<tr><td>${i + 1}</td><td><div>${gdAvHtml(r.ch, '')}<b>${gdEsc(r.name)}</b></div></td><td>${r.w}–${r.l}</td><td>${d > 0 ? '+' + d : d < 0 ? '−' + (-d) : 0}</td></tr>`;
          }).join('')}</tbody></table>`, 'gian')
      : the(`<h3 class="gd-h3">Đối đầu của bạn</h3><p class="gd-phu">Hoàn thành trận đấu trong Giải nhóm để ghi thành tích đối đầu với từng người bạn.</p>`, 'gian');

    return buildShellHtml({ title: 'Lịch sử nhóm & Cúp', backAction: 'goHistory', trai: cupCards, phai: h2hHtml, dock: phu('list', '', 'Về Giải đấu'), layoutK });
  }

  // 3. MÀN GIẢI GẦN ĐÂY (history)
  if (view === 'history') {
    const done = (list || []).filter(x => x && (x.state === 'done' || x.state === 'cancel' || (x.state === 'play' && modelFn(x).champ != null)));
    const cards = done.map(x => {
      const M = modelFn(x), me = meFn(x), f = GD_FMT_META[x.cfg?.fmt] || GD_FMT_META.ko;
      const cSlot = x.champ != null ? x.champ : M.champ;
      const winP = cSlot != null ? (x.players || []).find(p => p.slot === cSlot) : null;
      const dStr = x.updated ? new Date(x.updated).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }) : '';
      return the(`${dauThe(`${dStr ? dStr + ' · ' : ''}${x.players.length} người · ${f.ten}`)}
        <h2 class="gd-h2">${gdEsc(x.name)}</h2>
        ${x.state === 'cancel' ? `<p class="gd-phu">Giải đã hủy.</p>` : winP ? `<div class="gd-ds"><div class="gd-ng ${cSlot === me ? 'toi' : ''}">${playerAvatar(x, winP, me, avFn)}<span class="t"><b>${gdEsc(winP.name)}${cSlot === me ? ' (bạn)' : ''}</b><small>${gdLuatTxt(x.cfg)} · sân ${gdEsc(courtLabel(x, courtsInfo))}</small></span>${vien('v', 'Vô địch', 'cup')}</div></div>` : ''}
        <div class="gd-hang gd-cuoi">${phu('openTour', x.code, x.cfg?.fmt === 'rr' ? 'Xem bảng' : 'Xem sơ đồ')}${x.state !== 'cancel' ? phu('shareImg', x.code, 'Ảnh kết quả') : ''}${x.state !== 'cancel' ? phu('rematchStart', x.code, gdIc('lap') + 'Tái đấu') : ''}</div>`, 'gian');
    });
    const trai = cards.filter((_, i) => i % 2 === 0).join('') || the('<h2 class="gd-h2">Chưa có giải đã xong</h2><p class="gd-phu">Hoàn thành một giải nhóm là kết quả lưu ở đây.</p>', 'giua gian');
    const phai = cards.filter((_, i) => i % 2 === 1).join('');
    const dock = done.length ? chinh('goStats', '', 'Lịch sử nhóm & Cúp truyền tay', 'Xem thành tích đối đầu và người đang giữ cúp') : '';
    return buildShellHtml({ title: 'Giải gần đây', backAction: 'list', mot: phai ? '' : trai, trai: phai ? trai : '', phai, dock, layoutK });
  }

  // 4. SẢNH GIẢI ĐẤU (list: home / rivalaway / empty / invited / offline)
  if (view === 'list') {
    const codes = Object.keys(mine || {}).sort((a, b) => (mine[b].t || 0) - (mine[a].t || 0));
    const loaded = codes.map(c => (list || []).find(x => x && x.code === c)).filter(Boolean);
    const active = loaded.filter(x => x.state === 'lobby' || (x.state === 'play' && modelFn(x).champ == null));
    const recent = loaded.filter(x => x.state === 'done' || x.state === 'cancel' || (x.state === 'play' && modelFn(x).champ != null));

    if (listErr && !loaded.length && codes.length) {
      const savedRows = codes.slice(0, 4).map(c => `<div class="gd-ng">${gdAvHtml(myChar, avFn ? avFn({ slot: -9, ch: myChar }, -9) : '')}<span class="t"><b>${gdEsc(mine[c].name || c)}</b><small>Mã ${gdEsc(c)}</small></span></div>`).join('');
      const trai = the(`${hinh('dien-thoai')}${vien('xau', 'Chưa kết nối được', 'matsong')}<h2 class="gd-h1">Chưa tải được giải của bạn</h2><p class="gd-phu">Kiểm tra mạng rồi thử lại. Kết quả đã xác nhận vẫn còn nguyên trên máy chủ.</p>`, 'giua gian loi');
      const phai = the(`${dauThe('Giải đã lưu trên máy', vien('', 'Có thể đã cũ', 'gio'))}<div class="gd-ds">${savedRows}</div>${bao('cup', 'Trong lúc chờ mạng, <b>Cúp cá nhân</b> vẫn chơi được bình thường.')}`, 'gian');
      return buildShellHtml({ title: 'Giải đấu', backAction: 'back', tab: 'gn', trai, phai, dock: chinh('retryList', '', 'Thử lại') + phu('tab', 'cup', 'Chơi Cúp cá nhân'), err, layoutK });
    }

    if (!codes.length && !invited) {
      const trai = the(`${cupImg('vang')}<h2 class="gd-h1">Rủ bạn tranh cúp</h2><p class="gd-phu">Tạo giải, gửi mã cho nhóm, ai thắng tới cuối là vô địch.</p>`, 'cup giua gian');
      const phai = the(`<h3 class="gd-h3">Ba bước là đấu được</h3>${[['Tạo giải', 'Bốn người, luật Nhanh 11, đổi được'], ['Gửi mã cho nhóm', 'Bạn bè bấm link hoặc nhập 6 ký tự'], ['Bốc thăm rồi đấu', 'Kết quả tự ghi vào sơ đồ']].map(([a, b], i) => `<div class="gd-buoc"><i>${i + 1}</i><div><div class="gd-h3">${a}</div><div class="gd-nho">${b}</div></div></div>`).join('')}`, 'gian');
      return buildShellHtml({ title: 'Giải đấu', backAction: 'back', tab: 'gn', trai, phai, dock: chinh('goNew', '', 'Tạo giải nhanh') + phu('goJoin', '', gdIc('so') + 'Tôi có mã giải'), err, layoutK });
    }

    // Tìm trận quan trọng nhất để hiện ngay khối Sân đấu (1 bấm vào trận từ sảnh!)
    let hero = null;
    for (const x of active) {
      if (x.state !== 'play') continue;
      const me = meFn(x); if (me < 0) continue;
      const M = modelFn(x);
      const ms = M.all.filter(m => !m.wait && !m.res && (m.a === me || m.b === me));
      for (const m of ms) {
        const kia = m.a === me ? m.b : m.a;
        const o = (x.players || []).find(p => p.slot === kia) || { slot: kia, name: '?', ch: 'moon' };
        const here = !o.bot && o.here === m.k;
        const isVang = !!(m.vang && m.vang.bao_slot != null && m.vang.bao_slot !== me);
        const pri = isVang ? 1 : here ? 2 : m.cho ? 3 : o.bot ? 4 : 5;
        if (!hero || pri < hero.pri) hero = { pri, T: x, m, me, o, here, isVang, isFinal: /Chung kết/i.test(m.stage || '') };
      }
    }

    let trai = '';
    if (hero) {
      const { T: HT, m, me, o, here, isVang, isFinal } = hero;
      const pMe = (HT.players || []).find(p => p.slot === me) || { slot: me, name: myName, ch: myChar };
      const c = m.moc && m.moc.chung;
      const scTxt = c ? (m.a === me ? `${c.sa}–${c.sb}` : `${c.sb}–${c.sa}`) : '';
      const nhan = isVang ? vien('xau', `Bị báo vắng · còn ${fmtSecFn(conFn(m.vang.han))}`, 'bao')
        : m.cho ? vien('xau', m.cho === 'mot' ? 'Chờ xác nhận kết quả' : 'Tranh chấp tỷ số', 'bao')
        : here ? vien('ban', 'Đến lượt bạn', 'nay')
        : o.bot ? vien('ban', 'Trận gặp máy', 'nay')
        : vien('cho', `Chờ ${gdEsc(o.name)} vào phòng`, 'gio');
      const dx = o.bot ? 'Đánh ngay' : here ? '✓ Đã vào' : 'Chưa vào phòng';
      const chan = m.cho
        ? chinh('openTourMatch', `${HT.code}|${m.k}`, 'Xem và xác nhận kết quả')
        : o.bot
        ? chinh('quickPlay', `${HT.code}|${m.k}`, scTxt ? `Đánh tiếp (${scTxt})` : 'Vào trận gặp máy')
        : here || isVang
        ? chinh('quickPlay', `${HT.code}|${m.k}`, scTxt ? `Vào trận (${scTxt})` : 'Vào trận')
        : `<div class="gd-nho an-ngang" style="text-align:center">Bạn vào trước cũng được. Trận mở khi đủ hai người.</div><div class="gd-doi">${chinh('quickPlay', `${HT.code}|${m.k}`, scTxt ? `Vào phòng (${scTxt})` : 'Vào phòng đấu')}${phu('openTour', HT.code, 'Xem giải')}</div>`;
      trai = `<section class="gd-san gian ${isFinal ? 'cup' : ''}">
        <div class="gd-san-dau">${nhan}<h2 class="gd-h1">${gdEsc(HT.name)} · ${gdEsc(m.stage || '')}</h2>${chips([HT.cfg?.dbl ? 'Đôi' : 'Đơn', gdLuatTxt(HT.cfg), 'Sân ' + courtLabel(HT, courtsInfo)])}</div>
        <div class="gd-san-giua"><div class="gd-vdv">${gdToanHtml(pMe.ch, true)}</div><div class="gd-vdv ${!here && !o.bot ? 'vang' : ''}">${gdToanHtml(o.ch, false)}</div><span class="gd-vs" aria-hidden="true">VS</span></div>
        <div class="gd-ten2">
          <div class="gd-bien toi">${playerAvatar(HT, pMe, me, avFn)}<span><b>${gdEsc(pMe.name)} (bạn)</b><small>${gdEsc(chMap[pMe.ch]?.name || '')}</small></span></div>
          <div class="gd-bien ${!here && !o.bot ? 'vang' : ''}">${playerAvatar(HT, o, me, avFn)}<span><b>${gdEsc(o.name)}</b><small class="${here || o.bot ? 'ok' : 'cho'}">${dx}</small></span></div>
        </div>
        <div class="gd-san-chan">${chan}</div>
      </section>`;
    } else if (active.length) {
      const f0 = active[0], me0 = meFn(f0);
      const isLobby = f0.state === 'lobby';
      trai = the(`${cupImg('bac')}${vien('cho', isLobby ? `Phòng chờ · ${f0.players.length}/${f0.cfg?.max || 8}` : 'Đang chờ vòng tiếp theo', 'gio')}
        <h2 class="gd-h1">${gdEsc(f0.name)}</h2>
        <p class="gd-phu">${isLobby ? (isOwnerFn(f0) ? 'Mời thêm bạn bè rồi bấm bốc thăm bắt đầu giải.' : 'Chờ chủ giải bốc thăm và bắt đầu.') : 'Bạn chưa có trận đánh lúc này. Mở giải để xem các cặp khác.'}</p>
        ${chinh('openTour', f0.code, isLobby ? 'Mở phòng chờ' : 'Xem sơ đồ giải')}`, 'giua gian');
    } else {
      trai = the(`${cupImg('vang')}<h2 class="gd-h1">Sẵn sàng giải mới?</h2><p class="gd-phu">Các giải trước của bạn đã xong. Tạo giải mới hoặc tái đấu nhóm cũ ngay.</p>${chinh('goNew', '', 'Tạo giải nhanh')}`, 'cup giua gian');
    }

    const invitedCard = invited ? the(`${dauThe('Lời mời đến lúc bạn đang đấu', vien('cho', 'Vừa giữ lại', 'thu'))}
      <div class="gd-h3">Lời mời vào giải ${gdEsc(invited.name || invited.code)}</div>
      <div class="gd-nho">Mã giải ${gdEsc(invited.code)}</div>
      <div class="gd-hang">${phu('openInvite', invited.code, 'Xem lời mời')}${phu('dropInvite', '', 'Để sau')}</div>`, 'toi') : '';

    const activeRows = (active.length ? active : codes.filter(c => !recent.some(r => r.code === c)).map(c => ({ code: c, name: mine[c].name || c, _loading: true }))).map(x => {
      if (x._loading) return btn('openTour', x.code, `${gdAvHtml(myChar, '')}<span class="t"><b>${gdEsc(x.name)}</b><small>Đang tải mã ${gdEsc(x.code)}…</small></span>${gdIc('toi')}`, 'gd-ng');
      const me = meFn(x), al = alertOfFn ? alertOfFn(x) : null;
      const subTxt = x.state === 'lobby' ? `Phòng chờ · ${x.players.length}/${x.cfg?.max || 8} người` : al ? al.label : `${(GD_FMT_META[x.cfg?.fmt] || GD_FMT_META.ko).ten} · ${x.players.length} người`;
      const lead = (x.players || []).find(p => p.slot === (me >= 0 ? me : ownerSlotFn(x))) || x.players?.[0];
      return btn('openTour', x.code, `${playerAvatar(x, lead, me, avFn)}<span class="t"><b>${gdEsc(x.name)}</b><small>${gdEsc(subTxt)}</small></span>${al && al.urgent ? vien('v', 'Cần xử lý') : ''}${gdIc('toi')}`, 'gd-ng');
    }).join('');

    const recentRows = recent.slice(0, 3).map(x => {
      const M = modelFn(x), me = meFn(x), cSlot = x.champ != null ? x.champ : M.champ;
      const wp = cSlot != null ? (x.players || []).find(p => p.slot === cSlot) : x.players?.[0];
      const subTxt = x.state === 'cancel' ? 'Đã hủy' : `${cSlot === me ? 'Bạn' : (wp?.name || '?')} vô địch · ${x.players.length} người`;
      return btn('openTour', x.code, `${playerAvatar(x, wp, me, avFn)}<span class="t"><b>${gdEsc(x.name)}</b><small>${gdEsc(subTxt)}</small></span>${gdIc('toi')}`, 'gd-ng');
    }).join('');

    const phai = `${invitedCard}
      <div class="gd-lua">${btn('goNew', '', gdIc('cong') + 'Tạo nhanh', 'gd-o-vao')}${btn('goJoin', '', gdIc('so') + 'Nhập mã', 'gd-o-vao')}</div>
      ${activeRows ? the(`<h3 class="gd-h3">Đang tham gia</h3><div class="gd-ds">${activeRows}</div>`) : ''}
      ${recentRows ? the(`<div class="gd-ngang2"><h3 class="gd-h3">Giải gần đây</h3>${btn('goHistory', '', 'Xem tất cả' + gdIc('toi'), 'gd-lien')}</div><div class="gd-ds">${recentRows}</div>${btn('goStats', '', gdIc('cup') + 'Lịch sử nhóm & Cúp truyền tay', 'gd-lien')}`, 'gian an-ngang') : ''}`;

    return buildShellHtml({ title: 'Giải đấu', backAction: 'back', tab: 'gn', trai, phai, err, layoutK });
  }

  // 5. TRONG MỘT GIẢI CỤ THỂ (tour: lobby / invite / manage / rematch / play / done / cancel)
  if (!T) {
    return buildShellHtml({ title: 'Giải nhóm', backAction: 'list', mot: the('<p class="gd-phu">Đang tải giải…</p>', 'giua gian'), err, layoutK });
  }

  const me = meFn(T), ownSlot = ownerSlotFn(T), isOwn = isOwnerFn(T);
  const fMeta = GD_FMT_META[T.cfg?.fmt] || GD_FMT_META.ko;
  const pOf = s => (T.players || []).find(p => p.slot === s) || { slot: s, name: '?', ch: 'moon' };
  const gearBtn = isOwn && (T.state === 'lobby' || T.state === 'play')
    ? `<button type="button" class="gd-tron" data-a="sub" data-v="manage" aria-label="Quản lý giải">${gdIc('chinh')}</button>`
    : '';

  // 5a. Giải bị hủy
  if (T.state === 'cancel') {
    const own = pOf(ownSlot);
    const trai = the(`${hinh('coi')}${vien('xau', 'Đã hủy', 'xoa')}<h2 class="gd-h1">${gdEsc(own.name)} đã hủy giải này</h2><p class="gd-phu">Không ai bị tính thắng thua cho các trận chưa chốt.</p>`, 'giua gian loi');
    const phai = the(`<h3 class="gd-h3">Vẫn muốn đấu?</h3><p class="gd-phu">Tạo giải mới rồi mời lại cả nhóm.</p><div class="gd-ds">${(T.players || []).slice(0, 6).map(p => `<div class="gd-ng">${playerAvatar(T, p, me, avFn)}<span class="t"><b>${gdEsc(p.name)}</b><small>${gdEsc(chMap[p.ch]?.name || '')}</small></span></div>`).join('')}</div>`, 'gian');
    return buildShellHtml({ title: T.name, backAction: 'list', trai, phai, dock: chinh('goNew', '', 'Tạo giải mới') + phu('forgetTour', T.code, 'Xóa khỏi danh sách'), err, layoutK });
  }

  // 5b. Màn mời vào giải (invite) hoặc Tái đấu (rematch)
  if (sub === 'invite' || sub === 'rematch') {
    const link = linkFn(T.code);
    const isRematch = sub === 'rematch';
    const trai = the(`${isRematch ? vien('ban', 'Giải mới, mã mới', 'lap') : hinh('thu')}${!isRematch ? '<span class="gd-nhan">Cả nhóm sẽ thấy</span>' : ''}<h2 class="gd-h1">${gdEsc(T.name)}</h2>${maBox(T.code)}${chips([fMeta.ten, `${T.cfg?.max || 4} người`, T.cfg?.dbl ? 'Đôi' : 'Đơn', gdLuatTxt(T.cfg), 'Sân ' + courtLabel(T, courtsInfo)])}<p class="gd-nho">${isRematch ? 'Giải cũ vẫn nằm trong Giải gần đây.' : gdHoaTxt(T.cfg?.to)}</p>`, isRematch ? 'giua gian' : 'cup giua gian');
    const prevList = isRematch && rematchFrom ? (rematchFrom.players || []).filter(p => !p.bot && p.name !== pOf(me).name) : [];
    const phai = isRematch
      ? the(`<h3 class="gd-h3">Nhóm lần trước</h3><div class="gd-ds">
          <div class="gd-ng toi">${playerAvatar(T, pOf(me), me, avFn)}<span class="t"><b>${gdEsc(pOf(me).name)} (bạn)</b><small>Chủ giải</small></span>${vien('ok', 'Sẵn sàng', 'tich')}</div>
          ${prevList.map(p => `<div class="gd-ng">${playerAvatar(rematchFrom, p, -1, avFn)}<span class="t"><b>${gdEsc(p.name)}</b><small>Chưa vào giải mới</small></span>${vien('cho', 'Chờ mời', 'thu')}</div>`).join('')}
        </div><p class="gd-nho">Không ai bị tự thêm vào. Bạn gửi lời mời, ai bấm vào thì mới có tên.</p>`, 'gian')
      : the(`<h3 class="gd-h3">Lời nhắn gửi đi</h3><div class="gd-lom">Vào <b>${gdEsc(T.name)}</b> đánh pickleball với mình nhé! Bấm link là vào thẳng phòng chờ, hoặc mở PIK! nhập mã <b>${gdEsc(T.code)}</b>.<br><span style="color:var(--gd-sky)">${gdEsc(link)}</span></div>${bao('thu', 'Ai đang đấu dở mà bấm link thì lời mời được giữ lại, đấu xong sẽ thấy.')}`, 'gian');
    const dock = chinh('shareLink', T.code, isRematch ? 'Gửi lời mời cho cả nhóm' : 'Gửi qua Zalo, Messenger')
      + phu('copyLink', T.code, gdIc(uiState.copied ? 'tich' : 'chep') + (uiState.copied ? 'Đã chép lời nhắn' : 'Chép lời nhắn'));
    return buildShellHtml({ title: isRematch ? 'Tái đấu' : 'Mời vào giải', backAction: 'subNone', trai, phai, dock, err, layoutK });
  }

  // 5c. Màn Quản lý giải (manage: mời ra, chuyển chủ giải 2 bước, hủy giải)
  if (sub === 'manage' && isOwn) {
    const others = (T.players || []).filter(p => !p.bot && p.slot !== ownSlot);
    const kickList = T.state === 'lobby'
      ? the(`<h3 class="gd-h3">Mời ra khỏi giải</h3><div class="gd-ds">${others.length ? others.map(p => `<div class="gd-ng">${playerAvatar(T, p, me, avFn)}<span class="t"><b>${gdEsc(p.name)}</b><small>${gdEsc(chMap[p.ch]?.name || '')}</small></span>${btn('kick', String(p.slot), gdIc('xoa'), 'gd-x', `aria-label="Mời ${gdEsc(p.name)} ra"`)}</div>`).join('') : '<p class="gd-nho">Chưa có người chơi khác trong phòng.</p>'}</div><p class="gd-nho">Người bị mời ra vẫn vào lại được nếu có mã.</p>`, 'gian')
      : the(`<h3 class="gd-h3">Thông tin giải</h3>${tom([['Mã giải', T.code], ['Thể thức', fMeta.ten], ['Luật', gdLuatTxt(T.cfg)], ['Sân', courtLabel(T, courtsInfo)]])}<p class="gd-nho">${gdHoaTxt(T.cfg?.to)}</p>${buildLogHtml(T)}`, 'gian');

    let transferHtml = '';
    if (T.sv >= 2 && others.length) {
      if (T.owner_pend != null) {
        transferHtml = the(`<h3 class="gd-h3">Giao quyền chủ giải</h3><p class="gd-phu">Đã gửi đề nghị chuyển quyền chủ giải cho <b>${gdEsc(pOf(T.owner_pend).name)}</b> (đang chờ đồng ý).</p>${phu('transferCancel', '', 'Hủy đề nghị')}`);
      } else {
        const chon = uiState.transferSlot;
        transferHtml = the(`<h3 class="gd-h3">Giao quyền chủ giải</h3><p class="gd-nho">Chủ giải bốc thăm, mời ra và phân xử. Người nhận cần đồng ý, quyền chủ cũ thu hồi ngay.</p>
          <div class="gd-nut-chon" role="radiogroup" aria-label="Chủ giải mới">${others.map(p => btn('pickTransfer', String(p.slot), gdEsc(p.name), '', `role="radio" aria-checked="${String(chon) === String(p.slot)}"`)).join('')}</div>
          ${chon != null && others.some(p => String(p.slot) === String(chon)) ? chinh('transferGo', String(chon), 'Gửi đề nghị cho ' + gdEsc(pOf(+chon).name)) : ''}`);
      }
    }
    const cancelCard = the(`<h3 class="gd-h3">Hủy giải</h3><p class="gd-nho">Mọi người sẽ thấy giải đã hủy. Không khôi phục được.</p>${btn('cancelTour', '', uiState.confirm === 'cancel' ? 'Bấm lần nữa để xác nhận hủy giải' : 'Hủy giải này', 'gd-btn xau')}`, 'gian');
    return buildShellHtml({ title: 'Quản lý giải', backAction: 'subNone', trai: kickList, phai: transferHtml + cancelCard, dock: phu('subNone', '', T.state === 'lobby' ? 'Về phòng chờ' : 'Về giải'), err, layoutK });
  }

  // 5d. PHÒNG CHỜ (lobby: waiting / lobby / lobbylost / guest / guestready)
  if (T.state === 'lobby') {
    const n = T.players.length, max = T.cfg?.max || 4;
    const readyCount = T.sv >= 3 ? T.players.filter(p => p.slot === ownSlot || p.ready).length : n;
    const nb = T.cfg?.bots ? Math.max(0, max - n) : 0;
    const tot = n + nb;
    const canStart = tot >= fMeta.min;
    const pendCard = T.owner_pend === me ? the(`<h3 class="gd-h3">Mời nhận quyền chủ giải</h3><p class="gd-phu">${gdEsc(pOf(ownSlot).name)} đề nghị chuyển quyền chủ giải cho bạn.</p><div class="gd-hang">${chinh('acceptOwner', '1', 'Nhận quyền')}${phu('acceptOwner', '0', 'Từ chối')}</div>`, 'toi') : '';

    const trai = the(`<span class="gd-nhan">Mã giải</span>${maBox(T.code)}<h2 class="gd-h1">${gdEsc(T.name)}</h2>
      ${chips([fMeta.ten, `${max} người`, T.cfg?.dbl ? 'Đôi' : 'Đơn', gdLuatTxt(T.cfg), 'Sân ' + courtLabel(T, courtsInfo)])}
      <p class="gd-nho">${gdHoaTxt(T.cfg?.to)}</p>
      ${btn('copyLink', T.code, gdIc(uiState.copied ? 'tich' : 'chep') + (uiState.copied ? 'Đã chép link' : 'Chép link mời'), 'gd-lien')}`, 'giua gian');

    const rows = T.players.map(p => {
      const isP = p.slot === me, isO = p.slot === ownSlot;
      const isReady = T.sv >= 3 ? (isO || !!p.ready) : true;
      const lostMs = p.seen ? nowMs - Date.parse(p.seen) : 0;
      const isLost = !isP && !p.bot && p.seen && lostMs > 90000;
      const badge = isLost ? vien('xau', 'Mất mạng', 'matsong')
        : isReady ? vien('ok', 'Sẵn sàng', 'tich')
        : vien('cho', 'Chưa sẵn sàng', 'gio');
      const subP = `${isO ? 'Chủ giải · ' : ''}${chMap[p.ch]?.name || ''}${isLost ? ` · rớt mạng ${Math.max(1, Math.floor(lostMs / 60000))} phút trước` : ''}`;
      return `<div class="gd-ng ${isP ? 'toi' : ''} ${isLost ? 'vang' : ''}">${playerAvatar(T, p, me, avFn)}<span class="t"><b>${gdEsc(p.name)}${isP ? ' (bạn)' : ''}</b><small>${gdEsc(subP)}</small></span>${badge}</div>`;
    }).join('');
    const empties = [...Array(Math.max(0, max - n))].map(() => `<div class="gd-ng"><span class="gd-o-trong">${gdIc('cong')}</span><span class="t"><b>Còn 1 chỗ</b><small>${T.cfg?.bots ? 'Thêm máy nếu thiếu' : 'Chờ người vào'}</small></span></div>`).join('');

    const myP = T.players.find(p => p.slot === me);
    const myReady = !!(myP && (myP.slot === ownSlot || myP.ready));
    const syncMeBtn = myP && (myP.name !== myName || myP.ch !== myChar)
      ? phu('syncMe', '', `Cập nhật thành ${gdEsc(myName)} · ${gdEsc(chMap[myChar]?.name || '')}`)
      : '';

    const phai = `${pendCard}${the(`<div class="gd-ngang2"><h3 class="gd-h3">Người chơi</h3>${vien(readyCount === max ? 'ok' : 'cho', T.sv >= 3 ? `${readyCount}/${max} sẵn sàng` : `${n}/${max} người`, readyCount === max ? 'tich' : '')}</div>
      <div class="gd-ds">${rows}${empties}</div>
      ${isOwn ? `<p class="gd-nho an-ngang">Từ ${fMeta.min} người là bốc thăm được${T.cfg?.bots ? ' (thiếu tự thêm máy)' : ''}.</p>` : ''}`, 'gian')}
      ${me >= 0 && !isOwn && myReady && T.sv >= 3 ? bao('tich', `<b>Bạn đã sẵn sàng.</b> ${gdEsc(pOf(ownSlot).name)} bốc thăm là giải bắt đầu, sơ đồ tự hiện ra.`, 'ok') : ''}
      ${syncMeBtn}`;

    let dock = '';
    if (me < 0) {
      dock = n < max ? chinh('joinConfirm', T.code, 'Vào giải', gdEsc(T.name)) : chinh('goNew', '', 'Tạo giải của bạn');
    } else if (isOwn) {
      const waitNotReady = T.sv >= 3 && n >= fMeta.min && readyCount < n && !nb;
      const startSub = !canStart ? `Cần ít nhất ${fMeta.min} người` : `${n} người${nb ? ' + ' + nb + ' máy' : ''} · ${gdSoTran(T.cfg?.fmt || 'ko', tot)} trận`;
      dock = n < max && !T.cfg?.bots
        ? chinh('sub', 'invite', 'Gửi lời mời', `Còn thiếu ${max - n} người`) + chinh('startTour', '', 'Bốc thăm, bắt đầu', waitNotReady ? `${readyCount}/${n} sẵn sàng` : startSub, !canStart)
        : chinh('startTour', '', 'Bốc thăm, bắt đầu', startSub, !canStart) + phu('sub', 'invite', gdIc('thu') + 'Gửi lời mời');
    } else {
      dock = (T.sv >= 3 ? (myReady ? phu('lobbyReady', '0', 'Khoan, chưa sẵn sàng') : chinh('lobbyReady', '1', 'Tôi sẵn sàng')) : '')
        + `<div class="gd-hang">${phu('leaveLobby', '', 'Rời giải', 'xau')}</div>`;
    }
    return buildShellHtml({ title: 'Phòng chờ', backAction: 'list', rightBtn: gearBtn, trai, phai, dock, err, layoutK });
  }

  // 5e. GIẢI ĐANG ĐẤU HOẶC ĐÃ XONG (play / done)
  const M = modelFn(T);
  const champ = T.champ != null ? T.champ : M.champ;

  // Màn phụ: Hỏi lại trước khi bỏ cuộc (forfeit)
  if (sub === 'forfeit' && openMatch) {
    const m = M.all.find(x => x.k === openMatch);
    if (m && !m.res && (m.a === me || m.b === me)) {
      const kia = m.a === me ? m.b : m.a, o = pOf(kia), c = m.moc && m.moc.chung;
      const ta = c ? c.sa : 0, tb = c ? c.sb : 0;
      const mySc = m.a === me ? ta : tb, opSc = m.a === me ? tb : ta;
      const dan = mySc > opSc;
      const trai = the(`${vien('xau', 'Trận đang đấu dở', 'bao')}${buildScoreboard(T, m, ta, tb, m.stage || '', me, avFn, { dang: 1 })}<h2 class="gd-h2">${dan ? 'Bạn đang dẫn điểm' : 'Xác nhận bỏ cuộc'}</h2>`, 'giua gian loi');
      const phai = the(`<h3 class="gd-h3">Bỏ cuộc thì sao?</h3><p class="gd-phu">${gdEsc(o.name)} sẽ thắng trận này (tính hạng 0–${T.cfg?.to || 11})${dan ? ', dù bạn đang dẫn' : ''}. Lịch sử giải vẫn lưu tỷ số thực tế ${ta}–${tb} và ghi rõ bạn bỏ cuộc.</p>${bao('matsong', 'Chỉ bị rớt mạng thì không cần bỏ cuộc. Trận tự giữ chỗ cho bạn.')}`, 'gian');
      return buildShellHtml({ title: 'Bỏ cuộc?', backAction: 'subNone', trai, phai, dock: chinh('subNone', '', 'Đấu tiếp') + btn('doForfeit', m.k, 'Xác nhận bỏ cuộc', 'gd-btn xau'), err, layoutK });
    }
  }

  // Màn phụ: Xem / phân xử chi tiết một trận (resolve / dispute)
  if (openMatch && sub === 'matchDetail') {
    const m = M.all.find(x => x.k === openMatch);
    if (m) {
      const pa = pOf(m.a), pb = pOf(m.b), r = m.res, c = m.moc && m.moc.chung;
      const canXu = isOwn || coTheXuThayFn(T, m, me);
      const isSide = me === m.a || me === m.b;
      const laThay = !isOwn && canXu;
      const canLy = laThay || (T.sv && (r || m.cho));
      const evLines = [];
      if (c) evLines.push(`Mốc chung cuối: <b>${gdEsc(pa.name)} ${c.sa}–${c.sb} ${gdEsc(pb.name)}</b> (bước ${c.buoc})`);
      if (m.moc && (m.moc.a_cuoi || m.moc.b_cuoi)) evLines.push(`Mốc riêng: ${gdEsc(pa.name)} ${m.moc.a_cuoi ? m.moc.a_cuoi.sa + '–' + m.moc.a_cuoi.sb : 'chưa có'} · ${gdEsc(pb.name)} ${m.moc.b_cuoi ? m.moc.b_cuoi.sa + '–' + m.moc.b_cuoi.sb : 'chưa có'}`);
      if (m.moc && (m.moc.rot_a || m.moc.rot_b || m.moc.lech_lan)) evLines.push(`Gián đoạn: ${gdEsc(pa.name)} ${m.moc.rot_a} lần, ${gdEsc(pb.name)} ${m.moc.rot_b} lần · Lệch mốc: ${m.moc.lech_lan}`);

      const baoCards = m.cho ? `<div class="gd-haibao">${[m.a, m.b].map(s => {
        const b = m.bao && m.bao[s], ps = pOf(s);
        const sel = uiState.xuPick === String(s);
        const scTxt = !b ? 'Chưa báo' : b.kieu === 'lai' ? 'Đánh lại' : b.kieu === 'xu' ? 'Yêu cầu xử' : `${b.sa}<i>–</i>${b.sb}`;
        const subB = !b ? 'Đang chờ' : b.kieu === 'play' ? `${b.sa > b.sb ? pa.name : pb.name} thắng` : (b.ly || '');
        return canXu && !isSide && b && b.kieu === 'play'
          ? btn('xuPick', String(s), `${playerAvatar(T, ps, me, avFn)}<b>Máy của ${gdEsc(ps.name)}</b><span class="gd-diem">${scTxt}</span><small>${gdEsc(subB)}</small>`, 'gd-bao-cao', `role="radio" aria-checked="${sel}"`)
          : `<div class="gd-bao-cao">${playerAvatar(T, ps, me, avFn)}<b>Máy của ${gdEsc(ps.name)}</b><span class="gd-diem">${scTxt}</span><small>${gdEsc(subB)}</small></div>`;
      }).join('')}</div>` : '';

      const trai = the(`${dauThe(`${gdEsc(m.stage || '')} · ${gdEsc(T.name)}`, r ? vien('ok', 'Đã chốt', 'tich') : m.cho ? vien('xau', 'Chờ xử lý', 'bao') : vien('cho', 'Chưa chốt', 'gio'))}
        ${r ? buildScoreboard(T, m, r.sa, r.sb, r.by === 'forfeit' ? 'Bỏ cuộc' : r.by === 'owner' ? 'Phân xử' : 'Đã xác nhận', me, avFn) : baoCards || buildScoreboard(T, m, c ? c.sa : 0, c ? c.sb : 0, c ? 'Mốc chung' : 'Chưa đấu', me, avFn, { dang: 1 })}
        ${evLines.length ? bao('gio', evLines.join('<br>')) : ''}
        ${r && r.by === 'forfeit' && r.bo != null ? bao('bao', `<b>${gdEsc(pOf(r.bo).name)} bỏ cuộc.</b>${r.ta != null ? ` Tỷ số thực tế ${r.ta}–${r.tb}, tính hạng ${r.sa}–${r.sb}.` : ''}${r.ly ? ' ' + gdEsc(r.ly) : ''}`, 'v') : ''}
        ${r && r.ly && r.by !== 'forfeit' ? bao('khien', `<b>${r.xu != null ? gdEsc(pOf(r.xu).name) + ' phân xử' : 'Chủ giải sửa'}:</b> ${gdEsc(r.ly)}`) : ''}`, 'gian');

      let phai = '', dock = '';
      if (canXu && (!isOwn || trungLapFn(T, m)) && (T.state === 'play' || !T.sv)) {
        const saVal = uiState.xuA != null ? uiState.xuA : (r ? r.sa : (T.cfg?.to || 11));
        const sbVal = uiState.xuB != null ? uiState.xuB : (r ? r.sb : 0);
        const lyVal = uiState.xuLy || '';
        const step = (k, p, val) => `<div><div class="gd-nho" style="text-align:center;margin-bottom:5px">${gdEsc(p.name)}</div><div class="gd-so">${btn('xuStep', k + ':-1', '−', '', 'aria-label="Bớt 1"')}<b>${val}</b>${btn('xuStep', k + ':1', '+', '', 'aria-label="Thêm 1"')}</div></div>`;
        phai = the(`${laThay ? bao('khien', 'Bạn không đấu trận này nên được quyền phân xử thay (ghi rõ lý do cho cả nhóm).', 'ok') : ''}
          <h3 class="gd-h3">Nhập tỷ số chốt</h3>
          <div class="gd-haibao">${step('a', pa, saVal)}${step('b', pb, sbVal)}</div>
          ${canLy ? `<label class="gd-nhan" for="gdXuLy">Lý do phân xử (cả nhóm đều đọc được)</label><input class="gd-nhap" id="gdXuLy" maxlength="80" placeholder="Ví dụ: đối chiếu mốc chung / xem trực tiếp" value="${gdEsc(lyVal)}" autocomplete="off">` : ''}
          <div class="gd-hang">${phu('xuForfeit', String(m.a), gdEsc(pa.name) + ' bỏ cuộc', 'xau')}${phu('xuForfeit', String(m.b), gdEsc(pb.name) + ' bỏ cuộc', 'xau')}</div>
          ${T.sv >= 2 && !r && c ? phu('xuAction', 'tiep', `Đánh tiếp từ mốc chung ${c.sa}–${c.sb}`) : ''}
          ${canLy && !(pa.bot && pb.bot) ? phu('xuAction', 'lai', 'Cho đánh lại từ 0–0') : ''}`, 'gian');
        dock = chinh('xuSave', m.k, `Chốt ${saVal}–${sbVal}`, uiState.xuWarn || '');
      } else if (isSide && r && r.by === 'forfeit' && T.sv >= 2 && T.state === 'play') {
        const vg = m.vang, daMo = vg && (me === m.a ? vg.mo_a : vg.mo_b), kiaMo = vg && (me === m.a ? vg.mo_b : vg.mo_a);
        phai = the(`<h3 class="gd-h3">Mở lại trận</h3><p class="gd-phu">Hai bên cùng đồng ý có thể mở lại trận đã bỏ cuộc hoặc xử vắng (khi vòng sau chưa bắt đầu).</p>`, 'gian');
        dock = chinh('moLai', m.k + '|lai', daMo ? 'Đã đề nghị mở lại (chờ đối thủ)' : kiaMo ? 'Đồng ý mở lại trận này' : 'Đề nghị mở lại trận', '', !!daMo);
      } else {
        phai = the(`<h3 class="gd-h3">Thông tin trận</h3><p class="gd-phu">${isSide ? 'Bạn đánh trận này nên không tự phân xử được.' : 'Chỉ chủ giải trung lập hoặc người trung lập khi quá hạn mới phân xử được.'}</p>`, 'gian');
        dock = phu('subNone', '', 'Về giải');
      }
      return buildShellHtml({ title: 'Chi tiết trận', backAction: 'subNone', trai, phai, dock, err, layoutK });
    }
  }

  // 5f. GIẢI ĐÃ KẾT THÚC (win / standings)
  if (champ != null) {
    const winP = pOf(champ);
    if (T.cfg?.fmt === 'rr' && M.tables[0]) {
      const rows = M.tables[0].rows;
      const top3 = [rows[1], rows[0], rows[2]].filter(Boolean);
      const buc = `<div class="gd-buc">${top3.map((o, idx) => {
        const rank = idx === 1 ? 1 : idx === 0 ? 2 : 3;
        const p = pOf(o.s);
        return `<div class="${rank === 1 ? 'nhat' : ''}"><span class="gd-hang-so">${rank}</span>${playerAvatar(T, p, me, avFn)}<b>${gdEsc(p.name)}${o.s === me ? ' (bạn)' : ''}</b><small>${o.w} trận thắng</small></div>`;
      }).join('')}</div>`;
      const trai = the(`${buc}<h2 class="gd-h1">${champ === me ? 'Bạn vô địch!' : gdEsc(winP.name) + ' vô địch'}</h2><p class="gd-phu">${T.players.length} người · ${fMeta.ten} · ${gdLuatTxt(T.cfg)}</p>`, 'cup giua gian');
      const phai = the(`${dauThe('Bảng xếp hạng cuối', vien('ok', `Xong ${M.all.length}/${M.all.length} trận`, 'tich'))}${buildStandTable(T, M.tables[0], me, avFn)}<p class="gd-nho">${gdTieBreakTxt(T.cfg)}</p>${buildLogHtml(T)}`, 'gian');
      return buildShellHtml({ title: T.name, backAction: 'list', trai, phai, dock: chinh('rematchStart', T.code, 'Tái đấu nhóm này') + `<div class="gd-hang">${phu('shareImg', T.code, 'Chia sẻ ảnh kết quả')}${phu('goStats', '', 'Cúp truyền tay')}</div>`, err, layoutK });
    }
    const winStats = M.all.filter(m => m.res && (m.a === champ || m.b === champ));
    const hs = winStats.reduce((s, m) => s + (m.a === champ ? m.res.sa - m.res.sb : m.res.sb - m.res.sa), 0);
    const trai = `<section class="gd-san gian cup">
      <div class="gd-san-dau">${vien('v', 'Nhà vô địch', 'cup')}<h2 class="gd-h1">${gdEsc(T.name)}</h2></div>
      <div class="gd-san-giua mot"><div class="gd-vdv">${gdToanHtml(winP.ch, false)}</div></div>
      <div class="gd-san-chan">
        <div class="gd-bien ${champ === me ? 'toi' : ''}">${playerAvatar(T, winP, me, avFn)}<span><b>${gdEsc(winP.name)}${champ === me ? ' (bạn)' : ''}</b><small>${winStats.length} trận · hiệu số ${hs >= 0 ? '+' + hs : hs}</small></span></div>
        ${chinh('rematchStart', T.code, 'Tái đấu nhóm này')}
      </div>
    </section>`;
    const phRankHtml = T.cfg?.fmt === 'ph' && M.ranks && M.ranks.length
      ? `<table class="gd-bang"><thead><tr><th>Hạng</th><th>Tay vợt</th><th>T–B</th></tr></thead><tbody>${M.ranks.map((s, idx) => {
          const p = pOf(s);
          const msP = M.all.filter(m => m.res && (m.a === s || m.b === s));
          const wP = msP.filter(m => (m.a === s) === (m.res.sa > m.res.sb)).length;
          return `<tr class="${s === me ? 'gd-me' : ''}"><td>#${idx + 1}</td><td><div>${playerAvatar(T, p, me, avFn)}<b>${gdEsc(p.name)}${s === me ? ' (bạn)' : ''}</b></div></td><td>${wP}–${msP.length - wP}</td></tr>`;
        }).join('')}</tbody></table>`
      : '';
    const koStages = M.stages.filter(s => !s.grp && s.ms.length);
    const bracketHtml = `<div class="gd-nhanh">${koStages.map((st, idx) => `<div class="gd-vong"><span class="gd-nhan ${idx === koStages.length - 1 ? 'v' : ''}">${gdEsc(st.name)}</span>${st.ms.map(m => `<div class="gd-o">${buildBracketMatchCard(T, m, me, avFn, { cup: idx === koStages.length - 1, clickable: true })}</div>`).join('')}</div>`).join('')}</div>`;
    const phai = the(`<h3 class="gd-h3">${phRankHtml ? 'Bảng xếp hạng 1–8' : 'Kết quả giải'}</h3>${phRankHtml || bracketHtml}${buildLogHtml(T)}<div class="gd-hang">${phu('shareImg', T.code, 'Chia sẻ ảnh kết quả')}${phu('goStats', '', 'Cúp truyền tay')}</div><div class="gd-hang">${phu('list', '', 'Về Giải đấu')}${phu('forgetTour', T.code, 'Xóa khỏi danh sách')}</div>`, 'gian');
    return buildShellHtml({ title: 'Kết quả giải', backAction: 'list', trai, phai, err, layoutK });
  }

  // 5g. GIẢI ĐANG ĐẤU: kiểm tra trận đang chờ xác nhận / tranh chấp của mình trước
  const myDispute = M.all.find(m => m.cho && (m.a === me || m.b === me));
  const myPlayable = M.all.filter(m => !m.wait && !m.res && !m.cho && (m.a === me || m.b === me));
  const pendOwnerCard = T.owner_pend === me ? the(`<h3 class="gd-h3">Mời nhận quyền chủ giải</h3><p class="gd-phu">${gdEsc(pOf(ownSlot).name)} đề nghị chuyển quyền chủ giải cho bạn. Quyền chủ cũ tự thu hồi khi bạn đồng ý.</p><div class="gd-hang">${chinh('acceptOwner', '1', 'Nhận quyền')}${phu('acceptOwner', '0', 'Từ chối')}</div>`, 'toi') : '';

  if (myDispute) {
    const m = myDispute, kia = m.a === me ? m.b : m.a, o = pOf(kia);
    const toi = m.bao && m.bao[me], ho = m.bao && m.bao[kia];
    const ts = r => m.a === me ? `${r.sa}–${r.sb}` : `${r.sb}–${r.sa}`;
    const laT = toi && toi.kieu === 'lai', laH = ho && ho.kieu === 'lai', laXu = m.cho === 'xu';
    const coTL = (T.players || []).some(p => !p.bot && p.slot !== m.a && p.slot !== m.b);
    const tsAll = Object.values(m.bao || {}).map(x => Date.parse(x.luc) || 0).filter(Boolean);
    const dau = tsAll.length ? Math.min(...tsAll) : 0;
    const hanXn = dau ? new Date(dau + ((T.han && T.han.cho_xac_nhan) || 1800) * 1000).toISOString() : null;
    const conXn = hanXn ? conFn(hanXn) : 0;
    const c = m.moc && m.moc.chung;
    const noi = laXu ? 'Trận đang có yêu cầu phân xử bất thường kết nối / mốc điểm.'
      : !ho ? `Máy của bạn báo ${ts(toi)}. Đang chờ ${o.name} xác nhận.`
      : !toi ? `${o.name} báo tỷ số ${ts(ho)}. Tỷ số này đúng không?`
      : laH ? `${o.name} đề nghị đánh lại từ 0–0. Máy của bạn báo ${ts(toi)}.`
      : laT ? `Bạn đã đề nghị đánh lại, chờ ${o.name} đồng ý.`
      : `Hai máy báo khác nhau: máy bạn ${ts(toi)}, máy ${o.name} ${ts(ho)}.`;

    const trai = the(`${dauThe(`${gdEsc(m.stage || '')} · ${gdEsc(T.name)}`, vien(m.cho === 'mot' ? 'cho' : 'xau', laXu ? 'Chờ phân xử' : m.cho === 'mot' ? 'Chờ xác nhận' : 'Hai máy báo lệch', m.cho === 'mot' ? 'gio' : 'bao'))}
      <h2 class="gd-h2">${laXu ? 'Đang chờ người trung lập phân xử' : m.cho === 'mot' ? 'Chờ hai máy khớp kết quả' : 'Hai máy báo tỷ số khác nhau'}</h2>
      <div class="gd-haibao">
        <div class="gd-bao-cao">${playerAvatar(T, pOf(me), me, avFn)}<b>Máy của bạn</b><span class="gd-diem">${toi && toi.kieu === 'play' ? `${m.a === me ? toi.sa : toi.sb}<i>–</i>${m.a === me ? toi.sb : toi.sa}` : laT ? 'Đánh lại' : '–'}</span><small>${toi ? (toi.kieu === 'play' ? 'Đã gửi' : 'Đề nghị') : 'Chưa báo'}</small></div>
        <div class="gd-bao-cao">${playerAvatar(T, o, me, avFn)}<b>Máy của ${gdEsc(o.name)}</b><span class="gd-diem">${ho && ho.kieu === 'play' ? `${m.a === me ? ho.sa : ho.sb}<i>–</i>${m.a === me ? ho.sb : ho.sa}` : laH ? 'Đánh lại' : '–'}</span><small>${ho ? (ho.kieu === 'play' ? 'Đã gửi' : 'Đề nghị') : 'Chưa báo'}</small></div>
      </div>
      ${c ? bao('gio', `Mốc chung cuối hai máy cùng lưu: <b>${gdEsc(pOf(m.a).name)} ${c.sa}–${c.sb} ${gdEsc(pOf(m.b).name)}</b>.`) : ''}
      <p class="gd-nho">${gdEsc(noi)}${hanXn ? (conXn > 0 ? ` Hạn xử lý còn ${fmtSecFn(conXn)}.` : ' Đã quá hạn chờ thống nhất.') : ''}</p>`, m.cho === 'mot' ? 'gian' : 'loi gian');

    const phai = `${pendOwnerCard}${the(`<h3 class="gd-h3">Việc cần làm</h3>
      <p class="gd-phu">${m.cho === 'mot' && !ho ? 'Quá 30 giây, nếu mốc chung khớp đúng tỷ số cuối (hoặc bạn tự nhận thua) thì máy chủ tự chốt. Thiếu căn cứ thì chờ xác nhận hoặc phân xử.' : 'Nếu tỷ số đối thủ báo đúng thì bấm xác nhận để chốt ngay, hoặc đề nghị đánh lại từ 0–0.'}</p>
      ${isOwn ? bao('khien', 'Bạn là chủ giải nhưng đang đấu trận này, nên không tự phân xử được.') : ''}
      ${buildLogHtml(T)}`, 'gian')}`;

    let dock = '';
    if (ho && !laH && ho.kieu === 'play') dock += chinh('confirmScore', `${m.k}|${ho.sa}|${ho.sb}`, toi && !laT ? `Nhận ${ts(ho)} của ${gdEsc(o.name)}` : `Đúng, xác nhận ${ts(ho)}`);
    if (!laT && !laXu) dock += phu('askRematch', m.k, laH ? 'Đồng ý đánh lại từ 0–0' : 'Đề nghị đánh lại 0–0');
    if (T.sv >= 2 && hanXn && conXn === 0 && !coTL) {
      dock += chinh('moLai', m.k + '|tiep', c ? `Quá hạn · Đánh tiếp ${m.a === me ? c.sa + '–' + c.sb : c.sb + '–' + c.sa}` : 'Quá hạn · Mở lại từ 0–0');
    }
    if (!dock) dock = phu('list', '', 'Về Giải đấu');
    return buildShellHtml({ title: 'Kết quả chưa chốt', backAction: 'list', rightBtn: gearBtn, trai, phai, dock, err, layoutK });
  }

  // 5h. Xây khối Trận của bạn (nếu có trận đánh được) + Sơ đồ / Bảng điểm
  let myBox = '';
  let dock = '';
  const sel = myPlayable.find(m => m.k === uiState.pickM) || myPlayable[0] || null;

  if (sel) {
    const kia = sel.a === me ? sel.b : sel.a, o = pOf(kia);
    const here = !o.bot && o.here === sel.k, c = sel.moc && sel.moc.chung, vg = sel.vang;
    const scTxt = c ? (sel.a === me ? `${c.sa}–${c.sb}` : `${c.sb}–${c.sa}`) : '';
    const ssMe = vg && (sel.a === me ? vg.ss_a : vg.ss_b);
    const ssKia = vg && (sel.a === me ? vg.ss_b : vg.ss_a);
    const hl = ((T.han && T.han.san_sang_hieu_luc) || 7200) * 1000;
    const bothReady = !!(ssMe && ssKia && nowMs - Date.parse(ssMe) <= hl && nowMs - Date.parse(ssKia) <= hl);
    const subO = o.bot ? (scTxt ? `Đang dở ${scTxt}` : 'Máy đánh ngay trên máy mình')
      : here ? `Đang chờ trong phòng đấu${scTxt ? ' · ' + scTxt : ''}`
      : scTxt ? `Mốc chung ${scTxt} · vào phòng đánh tiếp`
      : bothReady ? 'Cả hai đã sẵn sàng' : ssKia ? 'Đã sẵn sàng đánh trận này' : 'Chưa vào phòng';

    const vangHtml = vg && vg.bao_slot != null && vg.han ? (() => {
      const con = conFn(vg.han), toiBao = vg.bao_slot === me;
      return bao(toiBao ? 'gio' : 'bao', toiBao
        ? `<b>Đã báo vắng ${gdEsc(o.name)}</b> · còn ${fmtSecFn(con)}.${con === 0 ? ' Đã hết hạn ân hạn, có thể chốt xử vắng.' : ''}`
        : `<b>${gdEsc(o.name)} đã báo vắng bạn</b> · còn ${fmtSecFn(con)}. Vào phòng đấu ngay để hủy báo vắng.`, toiBao ? 'v' : 'xau');
    })() : '';

    const moreActs = [];
    if (T.sv >= 2 && !o.bot && !bothReady && !(vg && vg.bat_dau)) {
      moreActs.push(btn('matchReady', sel.k, ssMe ? '✓ Bạn đã sẵn sàng' : 'Sẵn sàng đánh trận này', 'gd-btn trong', ssMe ? 'disabled' : ''));
    }
    if (T.sv >= 2) {
      moreActs.push(phu('openForfeit', sel.k, 'Bỏ cuộc', 'xau'));
    }
    if (T.sv >= 2 && !o.bot && sel.moc && (sel.moc.lech_lan >= 1 || sel.moc.rot_a + sel.moc.rot_b >= 2)) {
      moreActs.push(phu('askArbiter', sel.k, 'Yêu cầu phân xử bất thường'));
    }
    const otherBtns = myPlayable.length > 1
      ? `<div class="gd-nut-chon cap">${myPlayable.filter(m => m !== sel).map(m => btn('pickMatch', m.k, 'Đấu ' + gdEsc(pOf(m.a === me ? m.b : m.a).name))).join('')}</div>`
      : '';

    myBox = the(`${dauThe(`Trận của bạn · ${gdEsc(sel.stage || '')}`, here ? vien('ok', 'Đã vào phòng', 'tich') : vien('ban', 'Đến lượt bạn', 'nay'))}
      <div class="gd-ds">
        <div class="gd-ng toi">${playerAvatar(T, pOf(me), me, avFn)}<span class="t"><b>${gdEsc(pOf(me).name)} (bạn)</b><small>${gdEsc(chMap[pOf(me).ch]?.name || '')}</small></span></div>
        <div class="gd-ng">${playerAvatar(T, o, me, avFn)}<span class="t"><b>${gdEsc(o.name)}</b><small>${gdEsc(subO)}</small></span>${here ? vien('ok', 'Đã vào', 'tich') : o.bot ? vien('', 'Máy') : ''}</div>
      </div>
      ${chips([T.cfg?.dbl ? 'Đôi' : 'Đơn', gdLuatTxt(T.cfg), 'Sân ' + courtLabel(T, courtsInfo)])}
      ${vangHtml}
      ${vg && vg.bao_slot === me && conFn(vg.han) === 0 ? chinh('vangChot', sel.k, 'Chốt xử vắng') : ''}
      ${moreActs.length ? `<div class="gd-hang">${moreActs.join('')}</div>` : ''}
      ${otherBtns}`, 'gian');

    dock = chinh('playMatch', sel.k, o.bot ? (scTxt ? `Đánh tiếp (${scTxt})` : 'Vào trận gặp máy') : (scTxt ? `Vào phòng đánh tiếp (${scTxt})` : 'Vào trận'), `Gặp ${gdEsc(o.name)} · ${gdLuatTxt(T.cfg)}`);
  } else if (me >= 0) {
    // Kiểm tra bị loại hay đang chờ miễn/vòng sau
    const lostKo = T.cfg?.fmt !== 'rr' && M.all.some(m => m.res && !m.g && (m.a === me || m.b === me) && ((m.a === me) !== (m.res.sa > m.res.sb)));
    if (lostKo) {
      const mLost = M.all.findLast(m => m.res && (m.a === me || m.b === me));
      myBox = the(`${hinh('khan')}${vien('', `Dừng ở ${gdEsc(mLost?.stage || 'giải')}`)}${mLost ? buildScoreboard(T, mLost, mLost.res.sa, mLost.res.sb, mLost.stage || '', me, avFn) : ''}<h2 class="gd-h1">Hẹn bạn giải sau!</h2><p class="gd-phu">Giải vẫn đang diễn ra. Xong giải là có nút Tái đấu cho cả nhóm.</p>`, 'giua gian');
    } else {
      myBox = the(`${hinh('khan')}${vien('ok', 'Đang chờ đối thủ vòng sau', 'tich')}<h2 class="gd-h2">Chưa tới lượt bạn</h2><p class="gd-phu">Các cặp còn lại đang đấu. Xong trận quyết định đối thủ là nút vào trận sáng lên ngay.</p>`, 'giua gian');
    }
    dock = phu('list', '', 'Về Giải đấu');
  } else {
    myBox = the(`${vien('cho', 'Đang xem giải', 'nay')}<p class="gd-phu">Giải đã bắt đầu nên không vào thêm được. Bạn có thể theo dõi sơ đồ và kết quả trực tiếp.</p>`, 'gian');
    dock = phu('list', '', 'Về Giải đấu');
  }

  // Bảng tỷ số trực tiếp cho người đang theo dõi giải
  const liveBox = liveMatches && liveMatches.length
    ? the(`${dauThe('Đang diễn ra trực tiếp', `<span class="gd-vien ok"><i class="gd-live-dot"></i>TRỰC TIẾP</span>`)}
        <div class="gd-xep">${liveMatches.map(lm => `<div class="gd-live-row">
          <div class="gd-live-side">${playerAvatar(T, lm.pa, me, avFn)}<b>${gdEsc(lm.pa.name)}</b>${lm.giao === 0 ? '<i class="gd-srv-dot" aria-hidden="true"></i>' : ''}</div>
          <div class="gd-live-sc"><strong>${lm.sa}–${lm.sb}</strong><small>${gdEsc(lm.stage)}</small></div>
          <div class="gd-live-side">${lm.giao === 1 ? '<i class="gd-srv-dot" aria-hidden="true"></i>' : ''}<b>${gdEsc(lm.pb.name)}</b>${playerAvatar(T, lm.pb, me, avFn)}</div>
        </div>`).join('')}</div>`, 'toi')
    : '';

  // Xây phần Sơ đồ / Bảng điểm tùy thể thức
  let phai = '';
  if (T.cfg?.fmt === 'rr') {
    const t0 = M.tables[0];
    const doneN = M.all.filter(m => m.res).length;
    const otherMatches = M.all.filter(m => !m.wait).map(m => buildBracketMatchCard(T, m, me, avFn, { clickable: isOwn || coTheXuThayFn(T, m, me) || (m.res && m.res.by === 'forfeit' && (m.a === me || m.b === me)) })).join('');
    phai = `${pendOwnerCard}${liveBox}${t0 ? the(`${dauThe(`Bảng xếp hạng · ${doneN}/${M.all.length} trận`)}${buildStandTable(T, t0, me, avFn)}<p class="gd-nho">${gdTieBreakTxt(T.cfg)}</p>`, 'gian') : ''}
      ${the(`<h3 class="gd-h3">Các trận đấu</h3><div class="gd-xep">${otherMatches}</div>${buildLogHtml(T)}`, 'gian')}`;
  } else if (T.cfg?.fmt === 'gko') {
    const gIdx = Math.max(0, Math.min(M.tables.length - 1, tabBang || 0));
    const tabB = `<div class="gd-tab" role="radiogroup" aria-label="Chọn bảng">${M.tables.map((t, i) => `<button type="button" role="radio" data-a="tabBang" data-v="${i}" aria-checked="${i === gIdx}">${gdEsc(t.name)}</button>`).join('')}</div>`;
    const gTableHtml = M.tables[gIdx] ? `${tabB}${buildStandTable(T, M.tables[gIdx], me, avFn)}<p class="gd-nho">Hai người trên vạch xanh vào vòng loại. ${gdTieBreakTxt(T.cfg)}</p>` : '';
    const koSt = M.stages.filter(s => !s.grp);
    const koHtml = `<div class="gd-nhanh">${koSt.map((st, idx) => `<div class="gd-vong"><span class="gd-nhan ${idx === koSt.length - 1 ? 'v' : ''}">${gdEsc(st.name)}</span>${st.ms.map(m => `<div class="gd-o">${buildBracketMatchCard(T, m, me, avFn, { cup: idx === koSt.length - 1, clickable: !m.wait })}</div>`).join('')}</div>`).join('')}</div>`;
    const gMatches = M.all.filter(m => m.g === gIdx).map(m => buildBracketMatchCard(T, m, me, avFn, { clickable: !m.wait })).join('');
    phai = `${pendOwnerCard}${liveBox}${the(gTableHtml + `<div class="gd-xep">${gMatches}</div>`, 'gian')}${the(`<h3 class="gd-h3">Vòng loại trực tiếp</h3>${koHtml}${buildLogHtml(T)}`, 'gian')}`;
  } else {
    // Loại trực tiếp (KO) & Phân hạng đầy đủ (PH): 4 người hiện full nhánh; 8-16 người ở điện thoại (dọc và ngang) xem theo tab vòng, máy tính bảng và PC xem cả sơ đồ nhánh.
    const stages = M.stages.filter(s => s.ms.length);
    const manyRounds = stages.length >= 3;
    let brHtml = '';
    if (manyRounds && (layoutK === 'doc' || layoutK === 'ngang')) {
      const vi = Math.max(0, Math.min(stages.length - 1, tabVong || 0));
      const curSt = stages[vi];
      brHtml = `<div class="gd-tab" role="radiogroup" aria-label="Vòng đấu">${stages.map((st, i) => `<button type="button" role="radio" data-a="tabVong" data-v="${i}" aria-checked="${i === vi}">${gdEsc(st.name)}</button>`).join('')}</div>
        <div class="gd-xep">${curSt.ms.map(m => buildBracketMatchCard(T, m, me, avFn, { cup: vi === stages.length - 1 && m.k !== 'p2-1' && m.k !== 'p2-2' && m.k !== 'p2-3', clickable: !m.wait })).join('')}</div>`;
    } else {
      brHtml = `<div class="gd-nhanh">${stages.map((st, idx) => `<div class="gd-vong"><span class="gd-nhan ${idx === stages.length - 1 ? 'v' : ''}">${gdEsc(st.name)}</span>${st.ms.map(m => `<div class="gd-o">${buildBracketMatchCard(T, m, me, avFn, { cup: idx === stages.length - 1 && m.k !== 'p2-1' && m.k !== 'p2-2' && m.k !== 'p2-3', clickable: !m.wait })}</div>`).join('')}</div>`).join('')}</div>`;
    }
    phai = `${pendOwnerCard}${liveBox}${the(`<h3 class="gd-h3">${T.cfg?.fmt === 'ph' ? 'Phân hạng đầy đủ (12 trận)' : 'Sơ đồ giải'}</h3>${brHtml}${buildLogHtml(T)}`, 'gian')}`;
  }

  return buildShellHtml({ title: T.name, backAction: 'list', rightBtn: gearBtn, trai: myBox, phai, dock, err, layoutK });
}
