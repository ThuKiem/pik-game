// Thử nút xoay màn hình (#bRotateM) trong trận trên máy ảo Android: bấm nhiều lần liền, mỗi lần phải đổi hướng thật và trận vẫn chạy.
//   node scripts/thu-xoay.mjs apk thư-mục-ảnh        ứng dụng đã cài (bản thử có webContentsDebuggingEnabled = true)
//   node scripts/thu-xoay.mjs chrome thư-mục-ảnh     Chrome của máy ảo mở site/ qua adb reverse
// Bấm bằng chạm thật của trình duyệt (CDP Input) nên có quyền toàn màn hình như ngón tay. Máy ảo không thay cho điện thoại thật.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path';
const [kieu = 'apk', RA = 'anh-xoay'] = process.argv.slice(2), LAN = 8, GOI = kieu === 'apk' ? 'dev.pages.pikgame' : 'com.android.chrome'; fs.mkdirSync(RA, { recursive: true });
const adb = (...a) => execFileSync('adb', a, { encoding: 'utf8', maxBuffer: 1 << 26 }).trim(), sh = (...a) => adb('shell', ...a), ngu = ms => new Promise(r => setTimeout(r, ms));
const anh = t => fs.writeFileSync(`${RA}/${kieu}-${t}.png`, execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 1 << 27 }));
const kq = []; let loi = 0; const ghi = (ten, dat, them = '') => { kq.push(`| ${ten} | ${dat ? 'đạt' : '**hỏng**'} | ${them} |`); if (!dat) loi++; console.log((dat ? 'ĐẠT  ' : 'HỎNG ') + ten + ' ' + them); };
let ws, so = 0; const doi = new Map(), loiTrang = [];
const lenh = (method, params = {}) => new Promise((r, j) => { const id = ++so; doi.set(id, r); ws.send(JSON.stringify({ id, method, params })); setTimeout(() => { if (doi.delete(id)) j(Error('quá giờ ' + method)); }, 60000); });
const js = async (s, cu = false) => { const m = await lenh('Runtime.evaluate', { expression: s, awaitPromise: true, returnByValue: true, userGesture: cu }); if (m.result?.exceptionDetails) throw Error(m.result.exceptionDetails.exception?.description || 'lỗi js'); return m.result?.result?.value; };
const cho = async (s, ms = 240000) => { const het = Date.now() + ms; for (;;) { try { if (await js(s)) return true; } catch {} if (Date.now() > het) return false; await ngu(500); } };
async function noi(ms = 120000) {
  try { ws?.close(); } catch {} const het = Date.now() + ms;
  while (Date.now() < het) { try {
    const o = kieu === 'apk' ? 'webview_devtools_remote_' + sh('pidof', GOI) : 'chrome_devtools_remote'; adb('forward', 'tcp:9334', 'localabstract:' + o);
    const ds = (await (await fetch('http://127.0.0.1:9334/json', { signal: AbortSignal.timeout(8000) })).json()).filter(x => x.type === 'page' && /localhost/.test(x.url)); let duoc = false;
    for (const t of ds) { // Chrome có thể còn thẻ cũ chạy nền: chỉ nhận thẻ đang hiện
      ws = new WebSocket(t.webSocketDebuggerUrl.replace(/ws:\/\/[^/]*/, 'ws://127.0.0.1:9334')); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
      ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { doi.get(m.id)?.(m); doi.delete(m.id); } else if (m.method === 'Runtime.exceptionThrown') loiTrang.push(m.params.exceptionDetails.exception?.description?.split('\n')[0] || m.params.exceptionDetails.text); };
      if (await Promise.race([js('document.visibilityState').catch(() => ''), ngu(10000)]) === 'visible') { duoc = true; break; } ws.close();
    }
    if (!duoc) throw 0;
    await lenh('Runtime.enable'); return; } catch { await ngu(1500); } }
  const thu = f => { try { return f(); } catch (e) { return 'lỗi ' + e.message.split('\n')[0]; } };
  console.log('ổ devtools:', thu(() => sh('cat /proc/net/unix')).split('\n').filter(l => /devtools/.test(l)).join(' ')); console.log('trang:', JSON.stringify(await fetch('http://127.0.0.1:9334/json', { signal: AbortSignal.timeout(5000) }).then(r => r.json()).then(l => l.map(x => [x.type, x.url])).catch(e => e.message)));
  console.log('cửa sổ:', thu(() => sh('dumpsys', 'window')).split('\n').filter(l => /mCurrentFocus|mFocusedApp/.test(l)).join(' ')); thu(() => sh('uiautomator', 'dump', '/sdcard/ui.xml')); console.log('chữ trên màn:', [...thu(() => sh('cat', '/sdcard/ui.xml')).matchAll(/ text="([^"]+)"/g)].map(m => m[1]).join(' | '));
  throw Error('không nối được trang');
}
const cham = async q => { const [x, y, trung] = JSON.parse(await js(`(()=>{const e=document.querySelector('${q}'),b=e.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2,t=document.elementFromPoint(x,y);return JSON.stringify([x,y,!!t&&(t===e||e.contains(t))])})()`));
  await lenh('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await ngu(60); await lenh('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); return trung; };
const SANH = `!!document.querySelector('#pcRoster button')&&!document.querySelector('#home').hidden`;
const xem = async () => JSON.parse(await js(`JSON.stringify({ngang:innerWidth>innerHeight,co:innerWidth+'×'+innerHeight,huong:screen.orientation&&screen.orientation.type,toan:!!document.fullscreenElement,nhan:document.querySelector('#bRotateM').title,hien:!document.querySelector('#bRotateM').hidden,hud:!document.querySelector('#hud').hidden,tamDung:!document.querySelector('#pause').hidden,bao:document.querySelector('#toast').hidden?'':document.querySelector('#toast').textContent.trim(),nk:(window.__nk||[]).splice(0)})`));
// ghi lại từng lời gọi hướng màn hình và toàn màn hình, không đổi kết quả
const NHAT_KY = `(()=>{if(window.__nk)return;const n=window.__nk=[],t0=performance.now(),g=s=>n.push(Math.round(performance.now()-t0)+'ms '+s),o=screen.orientation,D=document.documentElement;
 const boc=(vat,ten,nhan)=>{const cu=vat[ten];if(!cu){g('không có '+ten);return}vat[ten]=function(...a){g(nhan+'('+a.join()+')');let r;try{r=cu.apply(this,a)}catch(e){g(nhan+' ném '+e.name);throw e}if(r&&r.then)r.then(()=>g(nhan+' xong'),e=>g(nhan+' lỗi '+e.name+': '+e.message));return r}};
 boc(o,'lock','lock');boc(o,'unlock','unlock');boc(D,'requestFullscreen','requestFullscreen');boc(document,'exitFullscreen','exitFullscreen');
 document.addEventListener('fullscreenchange',()=>g('fullscreenchange '+!!document.fullscreenElement));o.addEventListener('change',()=>g('change '+o.type));addEventListener('resize',()=>g('resize '+innerWidth+'×'+innerHeight))})()`;

let may;
if (kieu === 'chrome') {
  const GOC = path.resolve('site'), LOAI = { html: 'text/html; charset=utf-8', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', webmanifest: 'application/manifest+json', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', svg: 'image/svg+xml', woff2: 'font/woff2', wasm: 'application/wasm', glb: 'model/gltf-binary' };
  may = http.createServer((q, r) => { let f = path.join(GOC, path.normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname))); if (!f.startsWith(GOC)) { r.writeHead(403); return r.end(); } if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html'); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': LOAI[f.split('.').pop()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(8099);
  adb('reverse', 'tcp:8099', 'tcp:8099'); try { sh('pm', 'grant', GOI, 'android.permission.POST_NOTIFICATIONS'); } catch {} sh('am', 'set-debug-app', '--persistent', GOI); sh(`echo '_ --disable-fre --no-default-browser-check --no-first-run --disable-notifications --remote-allow-origins=*' > /data/local/tmp/chrome-command-line; chmod 644 /data/local/tmp/chrome-command-line`);
}
sh('settings', 'put', 'secure', 'immersive_mode_confirmations', 'confirmed');
const mo = () => { sh('am', 'force-stop', GOI); kieu === 'apk' ? sh('am', 'start', '-W', '-n', GOI + '/.MainActivity') : sh('am', 'start', '-W', '-a', 'android.intent.action.VIEW', '-d', 'http://localhost:8099/', '-n', GOI + '/com.google.android.apps.chrome.Main'); };
try {
  // Chrome lần đầu có thể tự khởi động lại nên được mở lần hai
  mo(); try { await noi(60000); } catch { anh('khong-noi'); mo(); await noi(); } await cho(`!!document.querySelector('#load')`, 120000); const ban = await js('navigator.userAgent.match(/Chrome\\/([\\d.]+)/)?.[1]'), API = sh('getprop', 'ro.build.version.sdk');
  kq.unshift(`Nút xoay, ${kieu === 'apk' ? 'APK (WebView ' : 'Chrome ('}${ban}), API ${API}.`, '', '| Ca | Kết quả | Ghi chú |', '|---|---|---|');
  if (await js('!!window.PIK_MAY_CU')) { loiTrang.length = 0; console.log('bỏ qua: trình duyệt quá cũ', ban); kq.push('| Trình duyệt quá cũ, game không chạy | bỏ qua | |'); }
  else for (const tuXoay of ['1', '0']) {
    sh('settings', 'put', 'system', 'accelerometer_rotation', tuXoay); sh('settings', 'put', 'system', 'user_rotation', '0'); mo(); await noi(); await cho(`!!document.querySelector('#load')`);
    await js(`(()=>{const p=JSON.parse(localStorage.getItem('pik3d')||'{}');localStorage.setItem('pik3d',JSON.stringify({...p,name:'ThuXoay',learned:true,sound:false}));location.reload()})()`).catch(() => {}); await ngu(4000); await noi();
    const ten = tuXoay === '1' ? 'Máy bật tự xoay' : 'Máy khóa xoay'; if (!await cho(SANH)) { anh('khong-toi-sanh'); ghi(ten + ': tới Sảnh', false); continue; }
    await js(NHAT_KY); await ngu(1500); let vao = false; for (let i = 0; i < 3 && !vao; i++) { await cham('#bQuick'); vao = await cho(`document.querySelector('#home').hidden`, 15000); } vao = vao && await cho(`!document.querySelector('#hud').hidden&&!document.querySelector('#bRotateM').hidden`); await ngu(4000);
    if (vao) { await cham('#bMore'); await cho(`document.body.classList.contains('mo-nut')`, 3000); await ngu(500); } // nút xoay và nút thoát nằm trong nút ⋯
    let truoc = await xem(); console.log(ten, 'vào trận', JSON.stringify(truoc)); if (!vao) { anh('khong-vao-tran'); ghi(ten + ': vào trận', false); continue; }
    let dat = 0; const day = [truoc.co];
    for (let i = 1; i <= LAN; i++) { const trung = await cham('#bRotateM'); await ngu(3500); const s = await xem(); console.log(ten, 'lần', i, trung ? '' : 'NÚT BỊ CHE', JSON.stringify(s)); if (i < 4) anh(`${tuXoay === '1' ? 'tu-xoay' : 'khoa-xoay'}-${i}`); if (s.ngang !== truoc.ngang && s.hien && s.hud && !s.tamDung) dat++; day.push(s.co); truoc = s; }
    ghi(`${ten}: bấm ${LAN} lần đổi hướng ${LAN} lần, trận không dừng`, dat === LAN, `${dat}/${LAN}: ` + day.join(' → '));
    // về Sảnh thì trả lại hướng của máy (đang dọc). Nút thoát chỉ chờ lần chạm hai trong 3 giây, máy ảo màn ngang chậm hơn thế, nên hai lần bấm để thoát gọi ngay trong trang.
    if (!truoc.ngang) { await cham('#bRotateM'); await ngu(3500); } const VE = `!document.querySelector('#home').hidden`; const cheNut = !await cham('#bBackM'); const hoi = await cho(`document.querySelector('#bBackM').classList.contains('arm')`, 2500); console.log('chạm nút thoát: hỏi lại', hoi, cheNut ? 'NÚT BỊ CHE' : ''); await ngu(3500);
    if (!await js(VE)) await js(`(b=>{b.click();setTimeout(()=>b.click(),300)})(document.querySelector('#bBackM'))`); await cho(VE, 20000); await ngu(4000); const ve = JSON.parse(await js(`JSON.stringify([!document.querySelector('#home').hidden,innerWidth<innerHeight,!!document.fullscreenElement])`)); console.log('về sảnh', ve, JSON.stringify((await xem()).nk)); ghi(ten + ': thoát trận lúc đang ngang thì Sảnh về dọc', ve[0] && ve[1] && !ve[2], ve.join());
  }
} catch (e) { ghi('Chạy hết kịch bản', false, e.message); }
ghi('Không lỗi trang', !loiTrang.length, [...new Set(loiTrang)].slice(0, 3).join(' · '));
fs.writeFileSync(`${RA}/ket-qua-${kieu}.md`, kq.join('\n') + '\n'); try { ws.close(); } catch {} may?.close(); process.exit(loi ? 1 : 0);
