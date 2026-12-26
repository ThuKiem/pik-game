// Dựng hình Mũ Basic: hình bóng thêu (items/mu/mu-basic.webp) và hình món trong ô của chín nhân vật (items/o/mu-basic-<mã>.webp),
// nhuộm bằng chính mã vẽ mũ của game. Lynh vẽ riêng một vòng băng trán vì trên tranh băng nằm trong tóc. Lan dùng dáng mũ nửa đầu của Moon.
// Serene, Luiza (băng đô), Marcus (băng trán) dùng chung hình vòng băng với Lynh.
// Người có mũ sẵn trong tranh sảnh (TRON) thì hình ô đúng chiếc mũ đó: vải trơn, không hình thêu. Từ 27/12/2026 hình ô của bảy người có mũ trong tranh là hình Gemini (scripts/bo-goc/cat_gemini.py), lệnh này không đè lên trừ khi gọi đúng mã.
// Dùng: node scripts/tu-do/dung-mu-basic.mjs [mã nhân vật ...], hoặc kèm một mã mũ khác (mu-canh-mai) để chỉ dựng items/o/<mã>.webp theo dáng mũ của Hưng.
import fs from 'node:fs';
import { launch, KEYS } from './gia-lap.mjs';
const O = new URL('../../site/items/', import.meta.url).pathname, env = await launch(), RIENG = process.argv[2]?.startsWith('mu-') && process.argv[2], chon = RIENG ? [] : process.argv.slice(2);
const TRON = { moon: ['#f4f4f7', '#d5d7e0'], lan: ['#f4f4f7', '#d5d7e0'], minh: ['#34353c', '#2a2b31'], serene: ['#b5283c', '#8f1d30'], luiza: ['#ee4f93', '#c93a7a'] };
try {
  const c = await env.browser.newContext({ serviceWorkers: 'block' }), p = await c.newPage(); await p.goto(env.base + '/index.html');
  const ghi = (f, u) => fs.writeFileSync(O + f, Buffer.from(u.split(',')[1], 'base64'));
  const bong = await p.evaluate(() => { const o = document.createElement('canvas'), W = o.width = 560, H = o.height = 152, x = o.getContext('2d'), r = 66, cx = W / 2, cy = H / 2;
    x.fillStyle = 'rgba(20,18,30,.55)'; x.beginPath(); x.arc(cx, cy, r + 5, 0, 7); x.fill(); const g = x.createRadialGradient(cx - 22, cy - 26, 6, cx, cy, r); g.addColorStop(0, '#fffbe9'); g.addColorStop(1, '#ecd9b2'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill();
    x.globalCompositeOperation = 'destination-out'; const lo = (a, d, s) => { x.beginPath(); x.ellipse(cx + Math.cos(a) * d, cy + Math.sin(a) * d, s * (d > 40 ? .72 : 1), s, a, 0, 7); x.fill(); };
    lo(0, 0, 10.5); for (let i = 0; i < 6; i++) lo(i / 6 * Math.PI * 2 + .3, 29, 9.5); for (let i = 0; i < 10; i++) lo(i / 10 * Math.PI * 2, 53, 7.6); return o.toDataURL('image/webp', .95); });
  if (!RIENG && !chon.length) ghi('mu/mu-basic.webp', bong);
  for (const k of RIENG ? ['kens'] : chon.length ? chon : KEYS) {
    if (!RIENG && (['lyn', 'camille'].includes(k) || !chon.length && TRON[k])) continue;
    const u = await p.evaluate(async ([k, bong, rieng, tron]) => {
      const { MU, HINH, nhuomVai, thuMuc } = await import('./portrait-mu.mjs'), tai = async s => { const i = new Image(); i.src = s; await i.decode(); return i; }, id = rieng || 'mu-basic-' + k, m = tron ? Object.assign(MU[id], { vai: tron[0], vien: tron[1] }) : MU[id], S = 4;
      const tao = (w, h) => { const o = document.createElement('canvas'); o.width = w; o.height = h; return o; }, hinh = await tai(bong); let q;
      if (['ian', 'serene', 'marcus', 'luiza'].includes(k)) { q = tao(1100, 640); const x = q.getContext('2d'), net = '#262230', dai = (y0, y1) => { x.beginPath(); x.moveTo(70, y0); x.bezierCurveTo(90, y0 + 230, 1010, y0 + 230, 1030, y0); x.lineTo(1030, y1); x.bezierCurveTo(1010, y1 + 240, 90, y1 + 240, 70, y1); x.closePath(); };
        const toi = (h, f) => '#' + [1, 3, 5].map(i => Math.min(255, Math.round(parseInt(h.slice(i, i + 2), 16) * f)).toString(16).padStart(2, '0')).join('');
        x.lineJoin = 'round'; x.lineWidth = 13; x.strokeStyle = net; x.beginPath(); x.moveTo(70, 215); x.bezierCurveTo(90, 20, 1010, 20, 1030, 215); x.lineTo(1030, 330); x.bezierCurveTo(1010, 150, 90, 150, 70, 330); x.closePath(); x.fillStyle = toi(m.vai, .62); x.fill(); x.stroke();
        dai(215, 385); x.save(); const g = x.createLinearGradient(70, 0, 1030, 0); g.addColorStop(0, toi(m.vai, .78)); g.addColorStop(.32, toi(m.vai, 1.22)); g.addColorStop(.7, m.vai); g.addColorStop(1, toi(m.vai, .72)); x.fillStyle = g; x.fill(); x.clip();
        x.strokeStyle = m.vien; x.lineWidth = 16; for (const y of [238, 372]) { x.beginPath(); x.moveTo(60, y); x.bezierCurveTo(90, y + 234, 1010, y + 234, 1040, y); x.stroke(); }
        const w = 420, h = w * hinh.naturalHeight / hinh.naturalWidth; if (!tron) x.drawImage(hinh, 550 - w / 2, 480 - h / 2, w, h); x.restore(); dai(215, 385); x.stroke();
      } else {
        const g0 = k === 'lan' ? 'moon' : k, goc = await tai(thuMuc(g0) + 'mu/' + g0 + '.webp'), mat = await tai(thuMuc(g0) + 'mu/' + g0 + '-m.png'), { o, M } = nhuomVai(goc, mat, id), w = o.width, h = o.height;
        // Chỉ giữ vải và viền, bỏ tóc và mặt trong mảnh; mép làm mịn ở cỡ lớn rồi vẽ lại một nét viền đều.
        const nh = new Int32Array(w * h), co = []; for (let i = 0; i < w * h; i++) { if (nh[i] || M[i * 4] + M[i * 4 + 1] <= 110) continue; const st = [i], ma = co.length + 1; nh[i] = ma; let n = 0; while (st.length) { const q = st.pop(); n++; for (const j of [q - 1, q + 1, q - w, q + w]) if (j >= 0 && j < w * h && !nh[j] && M[j * 4] + M[j * 4 + 1] > 110) { nh[j] = ma; st.push(j); } } co.push(n); }
        const lon = Math.max(...co), che = tao(w, h), cd = new ImageData(w, h); for (let i = 0; i < w * h; i++) if (nh[i] && co[nh[i] - 1] > lon * (k === 'lyn' ? .05 : .5)) cd.data[i * 4 + 3] = 255; if (k === 'su') cd.data.fill(0, w * 180 * 4); // mẩu lưỡi mũ mảnh còn sót ở gáy, dưới dòng 180 của full/mu/su-m.png
        che.getContext('2d').putImageData(cd, 0, 0);
        const mo = (b, nguong) => { const m = tao(w * S, h * S), x = m.getContext('2d', { willReadFrequently: true }); x.filter = `blur(${b}px)`; x.drawImage(che, 0, 0, w * S, h * S); const d = x.getImageData(0, 0, m.width, m.height); for (let i = 3; i < d.data.length; i += 4) d.data[i] = Math.min(255, Math.max(0, (d.data[i] / 255 - nguong) / .1 + .5) * 255); x.filter = 'none'; x.putImageData(d, 0, 0); return m; };
        const trong = mo(k === 'ren' ? 11 : 5, .5), ve = tao(w * S, h * S), v = ve.getContext('2d'); v.imageSmoothingQuality = 'high'; v.drawImage(o, 0, 0, w * S, h * S); v.globalCompositeOperation = 'destination-in'; v.drawImage(trong, 0, 0);
        const day = 5.2, net = tao(w * S, h * S), n = net.getContext('2d'); for (let a = 0; a < 40; a++) n.drawImage(trong, Math.cos(a / 40 * 6.2832) * day, Math.sin(a / 40 * 6.2832) * day); n.drawImage(trong, 0, 0); n.globalCompositeOperation = 'source-in'; n.fillStyle = '#262230'; n.fillRect(0, 0, w * S, h * S);
        q = tao(w * S, h * S); const x = q.getContext('2d'); x.drawImage(net, 0, 0); x.drawImage(ve, 0, 0);
        if (!tron) for (const [cx, cy, rong, nghieng] of Array.isArray(HINH[g0][0]) ? HINH[g0] : [HINH[g0]]) { x.save(); x.translate(cx * S, cy * S); x.rotate(nghieng * Math.PI / 180); const W = rong * S * 1.12, C = W * hinh.naturalHeight / hinh.naturalWidth; x.drawImage(hinh, -W / 2, -C / 2, W, C); x.restore(); }
      }
      if (k === 'lyn') { // hai nơ đứng cạnh nhau cho vừa ô
        const W = q.width, H = q.height, hop = (x0, x1) => { const d = q.getContext('2d').getImageData(x0, 0, x1 - x0, H).data; let l = 1e9, r = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) { const c = (i >> 2) % (x1 - x0); l = Math.min(l, c); r = Math.max(r, c); } return [x0 + l, r - l + 1]; }, [a, aw] = hop(0, W >> 1), [b, bw] = hop(W >> 1, W), m = tao(aw + bw + 70, H), y = m.getContext('2d');
        y.drawImage(q, a, 0, aw, H, 0, 0, aw, H); y.drawImage(q, b, 0, bw, H, aw + 70, 0, bw, H); q = m;
      }
      const x = q.getContext('2d'), D = x.getImageData(0, 0, q.width, q.height).data; let l = 1e9, t = 1e9, R = 0, B = 0; for (let y = 0; y < q.height; y++) for (let c = 0; c < q.width; c++) if (D[(y * q.width + c) * 4 + 3] > 40) { l = Math.min(l, c); R = Math.max(R, c); t = Math.min(t, y); B = Math.max(B, y); }
      let w = R - l + 1, h = B - t + 1, ra = tao(w, h); ra.getContext('2d').drawImage(q, -l, -t); while (Math.max(w, h) > 720) { const b = tao(w >> 1, h >> 1); b.getContext('2d').drawImage(ra, 0, 0, w >> 1, h >> 1); ra = b; w >>= 1; h >>= 1; }
      const f = 360 / Math.max(w, h), z = tao(Math.round(w * f), Math.round(h * f)), y = z.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(ra, 0, 0, z.width, z.height); return z.toDataURL('image/webp', .92);
    }, [k, RIENG ? 'items/mu/' + RIENG + '.webp' : bong, RIENG, !RIENG && TRON[k]]);
    if (RIENG) { ghi('o/' + RIENG + '.webp', u); continue; }
    ghi('o/mu-basic-' + k + '.webp', u); if (k === 'truu') ghi('o/mu-basic.webp', u);
  }
  console.log('Đã dựng hình ' + (RIENG || 'Mũ Basic'));
} finally { await env.close(); }
