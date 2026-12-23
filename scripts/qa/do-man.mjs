// Phép đo bố cục chạy trong trang (page.evaluate). Trả về [{loai, ai, so}], không phụ thuộc gì bên ngoài hàm.
export function doMan(goc) {
  const W = innerWidth, H = innerHeight, kq = new Map();
  const ten = e => {
    const chu = (e.getAttribute('aria-label') || e.textContent || '').trim().replace(/\s+/g, ' ').replace(/\d+/g, '#').slice(0, 24);
    const lop = typeof e.className === 'string' ? e.className.trim().split(/\s+/)[0] : '';
    const cha = e.id ? null : e.parentElement && e.parentElement.closest('[id]');
    return (cha ? '#' + cha.id + ' ' : '') + (e.id ? '#' + e.id : e.tagName.toLowerCase() + (lop ? '.' + lop : '')) + (chu ? ' "' + chu + '"' : '');
  };
  const ghi = (loai, e, so) => { const k = loai + '|' + ten(e); if (!kq.has(k)) kq.set(k, { loai, ai: ten(e), so }); };
  const hien = e => {
    if (e.closest('[hidden],[inert]')) return false;
    const d = e.closest('details:not([open])'); if (d && !(e.closest('summary') && e.closest('summary').parentElement === d)) return false;
    const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false;
    for (let p = e; p && p !== document.documentElement; p = p.parentElement) { const c = getComputedStyle(p); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity < .05) return false; }
    return true;
  };
  // khung của phần chữ nằm trực tiếp trong phần tử (không tính biểu tượng, nhãn phím bên trong)
  const oChu = e => { const o = { left: 1e9, top: 1e9, right: -1e9, bottom: -1e9 }; for (const n of e.childNodes) if (n.nodeType === 3 && n.textContent.trim()) { const g = document.createRange(); g.selectNodeContents(n); const q = g.getBoundingClientRect(); o.left = Math.min(o.left, q.left); o.top = Math.min(o.top, q.top); o.right = Math.max(o.right, q.right); o.bottom = Math.max(o.bottom, q.bottom); } return o; };
  const cuon = e => { for (let p = e.parentElement; p; p = p.parentElement) { const c = getComputedStyle(p); if (/auto|scroll/.test(c.overflowX) && p.scrollWidth > p.clientWidth + 1) return true; } return false; };
  if (document.documentElement.scrollWidth > W + 1) kq.set('TRAN-NGANG', { loai: 'TRAN-NGANG', ai: 'trang', so: document.documentElement.scrollWidth + '>' + W });
  const goc0 = [...document.querySelectorAll(goc)].filter(hien);
  if (!goc0.length) return [{ loai: 'THIEU-MAN', ai: goc, so: 0 }];
  const all = goc0.flatMap(g => [g, ...g.querySelectorAll('*')]).filter(e => !e.closest('svg') && hien(e));

  for (const e of all) {
    if (e.closest('[data-qa-bo]')) continue;
    const cs = getComputedStyle(e), chu = [...e.childNodes].filter(n => n.nodeType === 3 && n.textContent.trim());
    if (chu.length) {
      const f = parseFloat(cs.fontSize); if (f < 1 || (/, 0\)$/.test(cs.color) && cs.webkitBackgroundClip !== "text")) continue; let z = 1; for (let p = e; p; p = p.parentElement) z *= +getComputedStyle(p).zoom || 1;
      if (f * (e.currentCSSZoom ? 1 : z) < 10.95) ghi('CHU-NHO', e, +f.toFixed(1));
      const q = oChu(e);
      if (!cuon(e) && (q.left < -1 || q.right > W + 1)) ghi('TRAN-NGANG', e, Math.round(q.left) + '..' + Math.round(q.right));
      // chữ tràn ra ngoài khung của chính nó, dễ đè lên phần bên cạnh
      let kh = e; while (kh && getComputedStyle(kh).display === 'inline') kh = kh.parentElement;
      if (kh && cs.position !== 'absolute' && !/hidden|clip|auto|scroll/.test(getComputedStyle(kh).overflowX)) { const r = kh.getBoundingClientRect(); if (q.right > r.right + 3 || q.left < r.left - 3) ghi('CHU-TRAN', e, Math.round(Math.max(q.right - r.right, r.left - q.left))); }
      // chữ bị khung cắt: chính nó hoặc tổ tiên có overflow hidden/clip
      for (let p = e, i = 0; p && i < 6; p = p.parentElement, i++) {
        const c = getComputedStyle(p), r = p.getBoundingClientRect(); if (c.display === 'inline') continue;
        const x = /hidden|clip/.test(c.overflowX), y = /hidden|clip/.test(c.overflowY);
        if (x && (q.right > r.right + 1.5 || q.left < r.left - 1.5)) { ghi('CHU-CAT', e, 'ngang ' + Math.round(Math.max(q.right - r.right, r.left - q.left))); break; }
        if (y && (q.bottom > r.bottom + 4 || q.top < r.top - 4)) { ghi('CHU-CAT', e, 'dọc ' + Math.round(Math.max(q.bottom - r.bottom, r.top - q.top))); break; }
        if (/auto|scroll/.test(c.overflowX + c.overflowY)) break;
      }
    }
  }
  const nut = all.filter(e => e.matches('button,a[href],summary,input:not([type=hidden]),select,textarea,[role=button],[role=tab]') && !e.disabled && getComputedStyle(e).pointerEvents !== 'none');
  const trung = (e, x, y) => { const t = document.elementFromPoint(x, y); return !!t && (t === e || e.contains(t) || (t.contains(e) && t.matches('label'))); };
  for (const e of nut) {
    e.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
    const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (x < 0 || x > W || y < 0 || y > H || r.left < -2 || r.right > W + 2 || (r.height < H && (r.top < -2 || r.bottom > H + 2))) { ghi('NUT-KHUAT', e, 'ngoài màn'); continue; }
    if (!trung(e, x, y)) { const t = document.elementFromPoint(x, y); if (t && t.closest('button,a') && t.closest('button,a').getAttribute('aria-label') === e.getAttribute('aria-label') && e.getAttribute('aria-label')) continue; ghi('NUT-KHUAT', e, 'bị che bởi ' + (t ? ten(t) : '?')); continue; }
    // vùng chạm: tính cả phần nới bằng ::before, ::after
    const du = (dx, dy) => trung(e, x + dx, y + dy);
    const rong = r.width >= 39.5 || (du(-19, 0) && du(19, 0)), cao = r.height >= 39.5 || (du(0, -19) && du(0, 19));
    if (!rong || !cao) ghi('CHAM-NHO', e, Math.round(r.width) + 'x' + Math.round(r.height));
  }
  // chữ đè chữ, chữ bị thứ khác che. Mỗi chữ được cuộn vào giữa màn, rồi cắt theo khung chứa nó.
  const khungChu = e => {
    const q = oChu(e), o = { l: Math.max(0, q.left), t: Math.max(0, q.top), r: Math.min(W, q.right), b: Math.min(H, q.bottom) };
    for (let p = e; p && p !== document.documentElement; p = p.parentElement) { const c = getComputedStyle(p); if (c.display !== 'inline' && /auto|scroll|hidden|clip/.test(c.overflowX + c.overflowY)) { const r = p.getBoundingClientRect(); o.l = Math.max(o.l, r.left); o.t = Math.max(o.t, r.top); o.r = Math.min(o.r, r.right); o.b = Math.min(o.b, r.bottom); } }
    return o;
  };
  const dinh = e => { for (let p = e; p; p = p.parentElement) if (/sticky|fixed/.test(getComputedStyle(p).position)) return p; return null; };
  const coChu = all.filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) >= 1);
  for (const e of coChu) {
    if (getComputedStyle(e).pointerEvents === 'none') continue;
    let o = khungChu(e); if (o.t < 60 || o.b > H - 60) { e.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' }); o = khungChu(e); }
    if (o.r - o.l < 4 || o.b - o.t < 4) continue;
    // Chữ đang nằm dưới thanh dính của danh sách (ô lọc) là do vị trí cuộn: cuộn nó ra giữa rồi đo lại, còn bị che mới là lỗi.
    const giua = document.elementFromPoint((o.l + o.r) / 2, (o.t + o.b) / 2), tDinh = giua && dinh(giua);
    if (tDinh && getComputedStyle(tDinh).position === 'sticky' && tDinh !== dinh(e) && !tDinh.contains(e)) { e.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' }); o = khungChu(e); if (o.r - o.l < 4 || o.b - o.t < 4) continue; }
    const w = o.r - o.l, m4 = Math.min(4, w / 4);
    for (const x of [o.l + m4, o.l + w / 2, o.r - m4]) {
      const y = (o.t + o.b) / 2, t = document.elementFromPoint(x, y);
      if (t && t !== e && !e.contains(t) && !t.contains(e) && !(e.closest('button,a,label') && e.closest('button,a,label').contains(t))) { const n = t.closest('button,a'), m = e.closest('button,a'); if (n && m && n.getAttribute('aria-label') && n.getAttribute('aria-label') === m.getAttribute('aria-label')) break; ghi('CHU-BI-CHE', e, 'bởi ' + ten(t)); break; }
    }
  }
  const chuR = coChu.map(e => ({ e, d: dinh(e), ...khungChu(e) })).filter(q => q.r - q.l > 2 && q.b - q.t > 2);
  for (let i = 0; i < chuR.length; i++) for (let j = i + 1; j < chuR.length; j++) {
    const a = chuR[i], b = chuR[j]; if (a.e.parentElement === b.e.parentElement && getComputedStyle(a.e).display === 'inline' && getComputedStyle(b.e).display === 'inline') continue; // hai cụm chữ đậm trong cùng một câu
    if (a.d !== b.d || a.e.contains(b.e) || b.e.contains(a.e)) continue; // thanh dính: nội dung cuộn qua dưới là bình thường
    const x = Math.min(a.r, b.r) - Math.max(a.l, b.l), y = Math.min(a.b, b.b) - Math.max(a.t, b.t);
    if (x > 3 && y > 5) ghi('CHU-DE', a.e, 'với ' + ten(b.e) + ' ' + Math.round(x) + 'x' + Math.round(y));
  }
  return [...kq.values()];
}
