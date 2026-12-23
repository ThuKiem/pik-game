// Chế độ đo máy thật (H1, H2, H7 · FIX-197). Chỉ nạp khi mở game với ?do=1, người chơi thường không gặp.
//   ?do=1            đo mỗi 10 giây: FPS, khung chậm nhất, số lần vẽ, số lệnh vẽ, số điểm ảnh, bộ nhớ, pin
//   ?do=1&tran=2     thử trần độ phân giải 2x (H2), so với lần đo không có tran
// Bấm vào ô đo để chép bảng số. Không gửi số liệu đi đâu.
export function batDau({ R, VE, resize }) {
  const q = new URLSearchParams(location.search), t = +q.get('tran');
  if (t >= .5 && t <= 3) { VE.tran = t; resize(); }
  const o = document.createElement('button');
  o.id = 'doMay'; o.style.cssText = 'position:fixed;left:4px;bottom:calc(4px + env(safe-area-inset-bottom));z-index:99;max-width:min(320px,70vw);padding:5px 8px;border:0;border-radius:8px;background:#000c;color:#9f9;font:600 11px/1.35 monospace;text-align:left;white-space:pre-wrap';
  document.body.append(o);
  const hang = [], dau = performance.now(); let khung = [], cu = performance.now(), moc = cu, v0 = VE.ve, k0 = VE.khung, lenh = 0, tam = 0, pin = null;
  if (navigator.getBattery) navigator.getBattery().then(b => { pin = b; }).catch(() => {});
  (function vong(n) {
    requestAnimationFrame(vong); khung.push(n - cu); cu = n; lenh = Math.max(lenh, R.info.render.calls); tam = Math.max(tam, R.info.render.triangles);
    if (n - moc < 10000) return;
    const s = khung.slice().sort((a, b) => a - b), giay = (n - moc) / 1000, c = R.domElement;
    hang.push({ phut: +((n - dau) / 60000).toFixed(1), fps: +(khung.length / giay).toFixed(1), p95: +s[Math.floor(s.length * .95)].toFixed(1), max: +s[s.length - 1].toFixed(0),
      ve: Math.round((VE.ve - v0) / giay * 60), lenh, tam, rong: c.width, cao: c.height, mb: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : '', hinh: R.info.memory.textures, luoi: R.info.memory.geometries, pin: pin ? Math.round(pin.level * 100) : '' });
    if (hang.length > 400) hang.shift();
    const h = hang[hang.length - 1]; o.textContent = `phút ${h.phut} · ${h.fps} FPS · p95 ${h.p95} ms · chậm nhất ${h.max} ms\nvẽ ${h.ve} lần/phút · ${h.lenh} lệnh · ${h.rong}×${h.cao}\nảnh ${h.hinh} · lưới ${h.luoi} · JS ${h.mb} MB · pin ${h.pin}%`;
    khung = []; moc = n; v0 = VE.ve; k0 = VE.khung; lenh = tam = 0;
  })(cu);
  o.textContent = 'Đang đo, 10 giây một lần…';
  const bang = () => { const k = Object.keys(hang[0] || {}); return [navigator.userAgent, `DPR ${devicePixelRatio} · ${innerWidth}×${innerHeight} · trần ${VE.tran || 'không'} · ${document.getElementById('appVer').textContent}`, k.join('\t'), ...hang.map(h => k.map(x => h[x]).join('\t'))].join('\n'); };
  o.onclick = async e => { e.stopPropagation(); try { await navigator.clipboard.writeText(bang()); o.textContent = 'Đã chép ' + hang.length + ' dòng'; } catch { prompt('Chép:', bang()); } };
  window.__pik.may.bang = bang; window.__pik.may.hang = hang;
}
