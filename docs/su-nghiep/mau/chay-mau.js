// Chạy các trang mẫu trong thư mục này, thay cho trình thiết kế gốc. Chỉ dùng để xem mẫu, không đưa vào game.
// Trong <template id="mau">: {{ a.b }} lấy giá trị từ renderVals(), <sc-for list as> lặp, <sc-if value> ẩn hiện, onClick gọi hàm.
class Mau {
  constructor() { this.state = this.state || {}; queueMicrotask(() => this.ve()); }
  setState(x) { Object.assign(this.state, x); this.ve(); }
  ve() {
    const dich = document.getElementById('man');
    dich.replaceChildren(...this.dung(document.getElementById('mau').content, this.renderVals()));
  }
  dung(goc, v) {
    const lay = (p, s) => p.trim().split('.').reduce((o, k) => (o == null ? o : o[k]), { true: true, false: false, ...s });
    const mot = (chu, s) => { const m = /^\{\{([^}]+)\}\}$/.exec(chu.trim()); return m ? lay(m[1], s) : chu.replace(/\{\{([^}]+)\}\}/g, (_, p) => lay(p, s) ?? ''); };
    const ra = [];
    for (const n of goc.childNodes) {
      if (n.nodeType === 3) { ra.push(document.createTextNode(String(mot(n.data, v) ?? ''))); continue; }
      if (n.nodeType !== 1) continue;
      const the = n.localName;
      if (the === 'sc-for') { for (const x of mot(n.getAttribute('list'), v) || []) ra.push(...this.dung(n, { ...v, [n.getAttribute('as')]: x })); continue; }
      if (the === 'sc-if') { if (mot(n.getAttribute('value'), v)) ra.push(...this.dung(n, v)); continue; }
      const e = n.cloneNode(false);
      for (const a of [...e.attributes]) {
        const g = mot(a.value, v);
        if (a.name.startsWith('on')) { e.removeAttribute(a.name); e.addEventListener(a.name.slice(2), g); } else e.setAttribute(a.name, g ?? '');
      }
      e.append(...this.dung(n, v)); ra.push(e);
    }
    return ra;
  }
}
