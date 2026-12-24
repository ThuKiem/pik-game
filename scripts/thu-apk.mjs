// D1, D6 (FIX-197): thử APK trên máy ảo Android qua adb: cài mới, mở khi không có mạng, vào trận, xuống nền, xoay, nút Quay lại, nâng cấp giữ dữ liệu, gỡ rồi cài lại.
//   node scripts/thu-apk.mjs cu.apk moi.apk thư-mục-ảnh
// Cần hai APK cùng khóa ký, dựng với webContentsDebuggingEnabled = true (chỉ bản thử) để đọc được trang bên trong. Máy ảo không thay cho điện thoại thật.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
const [cu, moi, RA = 'anh-apk'] = process.argv.slice(2), GOI = 'dev.pages.pikgame'; fs.mkdirSync(RA, { recursive: true });
const adb = (...a) => execFileSync('adb', a, { encoding: 'utf8', maxBuffer: 1 << 26 }).trim(), sh = (...a) => adb('shell', ...a), ngu = ms => new Promise(r => setTimeout(r, ms));
const anh = t => fs.writeFileSync(`${RA}/${t}.png`, execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 1 << 27 }));
const kq = []; let loi = 0;
const ghi = (ten, dat, them = '') => { kq.push(`| ${ten} | ${dat ? 'đạt' : '**hỏng**'} | ${them} |`); if (!dat) loi++; console.log((dat ? 'ĐẠT  ' : 'HỎNG ') + ten + ' ' + them); };
const pid = () => { try { return sh('pidof', GOI); } catch { return ''; } };
const mo = () => sh('am', 'start', '-W', '-n', GOI + '/.MainActivity');
const hienTruoc = () => /mCurrentFocus=.*dev\.pages\.pikgame|topResumedActivity=.*dev\.pages\.pikgame|mResumedActivity.*dev\.pages\.pikgame/.test(sh('dumpsys', 'activity', 'activities') + sh('dumpsys', 'window', 'windows'));
// trạng thái thật của màn ứng dụng: chỉ khi STOPPED thì Android mới báo đã xuống nền
const trangThai = () => { const d = sh('dumpsys', 'activity', 'activities'); return [...d.matchAll(/\* Hist[^\n]*dev\.pages\.pikgame[\s\S]*?\bstate=(\w+)/g)].map(m => m[1]).join(','); };
let ws, so = 0; const doi = new Map(), loiTrang = [];
async function noi(ms = 90000) {
  try { ws?.close(); } catch {} const het = Date.now() + ms;
  while (Date.now() < het) { try {
    const p = pid(); if (!p) throw 0; adb('forward', 'tcp:9333', 'localabstract:webview_devtools_remote_' + p);
    const t = (await (await fetch('http://127.0.0.1:9333/json')).json()).find(x => x.type === 'page' && /localhost/.test(x.url)); if (!t) throw 0;
    ws = new WebSocket(t.webSocketDebuggerUrl.replace(/ws:\/\/[^/]*/, 'ws://127.0.0.1:9333')); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
    ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { doi.get(m.id)?.(m); doi.delete(m.id); } else if (m.method === 'Runtime.exceptionThrown') loiTrang.push(m.params.exceptionDetails.exception?.description?.split('\n')[0] || m.params.exceptionDetails.text); };
    await lenh('Runtime.enable'); return; } catch { await ngu(1500); } }
  throw Error('không nối được trang trong ứng dụng');
}
const lenh = (method, params = {}) => new Promise((r, j) => { const id = ++so; doi.set(id, r); ws.send(JSON.stringify({ id, method, params })); setTimeout(() => { if (doi.delete(id)) j(Error('quá giờ ' + method)); }, 60000); });
const js = async s => { const m = await lenh('Runtime.evaluate', { expression: s, awaitPromise: true, returnByValue: true }); if (m.result?.exceptionDetails) throw Error(m.result.exceptionDetails.exception?.description || 'lỗi js'); return m.result?.result?.value; };
const cho = async (s, ms = 240000) => { const het = Date.now() + ms; for (;;) { try { if (await js(s)) return true; } catch {} if (Date.now() > het) return false; await ngu(1000); } };
const SANH = `!!document.querySelector('#pcRoster button')&&!document.querySelector('#home').hidden`;
// chạm thật như ngón tay (game chỉ nhận nút Quay lại sau lần chạm đầu)
// ô WebView không bắt đầu từ mép trên khi máy có tai thỏ: lấy khung thật từ hệ thống
const khung = async () => { try { sh('rm', '-f', '/sdcard/ui.xml'); sh('uiautomator', 'dump', '/sdcard/ui.xml'); const m = /class="android\.webkit\.WebView"[^>]*bounds="\[(\d+),(\d+)\]/.exec(sh('cat', '/sdcard/ui.xml')); if (m) return [+m[1], +m[2]]; } catch {} return [0, await js('Math.max(0,Math.round((screen.height-innerHeight)*devicePixelRatio))')]; }; // Sảnh có hình động nên đôi khi không đọc được khung: màn dọc, phần thiếu là tai thỏ ở trên
const cham = async q => { const [kx, ky] = await khung(), [x, y] = JSON.parse(await js(`(()=>{const b=document.querySelector('${q}').getBoundingClientRect(),d=devicePixelRatio;return JSON.stringify([(b.left+b.width/2)*d,(b.top+b.height/2)*d])})()`)); sh('input', 'tap', String(Math.round(kx + x)), String(Math.round(ky + y))); console.log('chạm', q, Math.round(kx + x), Math.round(ky + y), 'khung', kx, ky); };
const tt = () => js(`JSON.stringify({giay:Math.round(performance.now()/1000),hud:!document.querySelector('#hud').hidden,tamDung:!document.querySelector('#pause').hidden,sanh:!document.querySelector('#home').hidden,an:document.hidden,app:Capacitor.isPluginAvailable('App'),lui:history.length,nen:window.__nen||0})`).catch(e => 'không đọc được: ' + e.message);
const phien = () => (/versionCode=(\d+)/.exec(sh('dumpsys', 'package', GOI)) || [])[1];
const ver = `(document.querySelector('#appVer')||{}).textContent`;

try { adb('uninstall', GOI); } catch {}
adb('logcat', '-c'); sh('settings', 'put', 'secure', 'immersive_mode_confirmations', 'confirmed'); // tắt bảng nhắc toàn màn hình của Android, nó ăn mất lần chạm đầu
 ghi('Cài mới bản cũ', /Success/.test(adb('install', cu)), 'mã bản ' + phien());
sh('svc', 'wifi', 'disable'); sh('svc', 'data', 'disable'); await ngu(2000);
mo(); await noi(); await cho(`!!document.querySelector('#load')`, 120000); // cờ máy cũ đặt trong <head>: máy ảo chậm nối được trước khi trang đọc tới đó, phải chờ thân trang có mặt
const cuMay = await js('!!window.PIK_MAY_CU'), wv = await js('navigator.userAgent.match(/Chrome\\/([\\d.]+)/)?.[1]');
kq.unshift(`Android ${sh('getprop', 'ro.build.version.release')} (API ${sh('getprop', 'ro.build.version.sdk')}), WebView ${wv}.`, '', '| Ca | Kết quả | Ghi chú |', '|---|---|---|');
if (cuMay) { const t = await js(`document.querySelector('#load').textContent`); anh('webview-cu'); ghi('WebView quá cũ: hiện lời nhắn cập nhật', /WebView/.test(t), t); }
else {
  const t0 = Date.now(); ghi('Mở lần đầu khi không có mạng, tới Sảnh', await cho(SANH), Math.round((Date.now() - t0) / 1000) + ' giây trên máy ảo'); anh('1-sanh');
  ghi('Nhận đúng là ứng dụng', await js('PIK_APP.platform') === 'android');
  await js(`(()=>{const p=JSON.parse(localStorage.getItem('pik3d')||'{}');localStorage.setItem('pik3d',JSON.stringify({...p,name:'ThuNangCap',learned:true,sound:false}));localStorage.setItem('pik_cups','{"easy":2}');localStorage.setItem('pik_wt_v1:guest_thu','1');location.reload()})()`).catch(() => {});
  await ngu(4000); await noi(); await cho(SANH);
  await js(`addEventListener('pik:nen',()=>{window.__nen=(window.__nen||0)+1})`); let vao = false, lanCham = 0; while (!vao && lanCham < 3) { lanCham++; await cham('#bQuick'); vao = await cho(`document.querySelector('#home').hidden`, 15000); if (!vao) { anh('cham-hong-' + lanCham); console.log('chạm lần', lanCham, 'chưa ăn, cửa sổ đang nhận:', (/mCurrentFocus=.*/.exec(sh('dumpsys', 'window')) || [''])[0]); } } // máy ảo đôi khi hiện bảng "không phản hồi" của hệ thống che mất lần chạm
  if (vao) vao = await cho(`!document.querySelector('#hud').hidden`, 240000); await ngu(5000); ghi('Chạm nút Đấu với máy thì vào trận', vao, vao ? (lanCham > 1 ? 'chạm lần ' + lanCham : '') : await tt()); anh('2-tran');
  sh('settings', 'put', 'system', 'accelerometer_rotation', '0'); sh('settings', 'put', 'system', 'user_rotation', '1'); await ngu(5000);
  ghi('Xoay ngang trong trận', await js('innerWidth>innerHeight'), await js('innerWidth+"×"+innerHeight')); anh('3-ngang'); sh('settings', 'put', 'system', 'user_rotation', '0'); await ngu(4000);
  ghi('Xoay dọc lại', await js('innerWidth<innerHeight'));
  const p0 = pid(); sh('input', 'keyevent', 'KEYCODE_HOME'); for (let i = 0; i < 20 && hienTruoc(); i++) await ngu(500); let tt0 = ''; for (let i = 0; i < 60; i++) { tt0 = trangThai(); if (/STOPPED/.test(tt0)) break; await ngu(500); } const nenThat = /STOPPED/.test(tt0); await ngu(1000); const lucNen = await tt(); mo(); await noi(); await ngu(1500); const dung = `!!document.querySelector('#pause')&&!document.querySelector('#pause').hidden`;
  ghi('Xuống nền thì trận tạm dừng, quay lại còn nguyên trận', await js(`!document.querySelector('#hud').hidden||${dung}`) && await cho(dung, 5000), (nenThat ? 'lúc ở nền ' + lucNen + ' · khi về ' : 'máy ảo chưa dừng ứng dụng (' + tt0 + ') ') + (pid() === p0 ? '' : 'tiến trình đã đổi ') + await tt()); anh('4-tam-dung');
  const cu0 = pid(); sh('input', 'keyevent', 'KEYCODE_BACK'); await ngu(2500); ghi('Quay lại trong trận không tắt ứng dụng', pid() === cu0 && hienTruoc());
  sh('am', 'force-stop', GOI); mo(); await noi(); await cho(SANH); await ngu(2500);
  await cham('#hMe'); const con = await cho(`!document.querySelector('#pick').hidden`, 15000); await ngu(1000); sh('input', 'keyevent', 'KEYCODE_BACK'); const ve = await cho(SANH, 15000); ghi('Màn con: Quay lại về Sảnh', con && ve && hienTruoc(), con && ve ? '' : `mở màn con ${con} ` + await tt());
  await ngu(1000); sh('input', 'keyevent', 'KEYCODE_BACK'); await cho(`(document.querySelector('#navT')||{className:''}).className.includes('on')`, 1500); const nhac = await js(`(document.querySelector('#navT')||{}).textContent||''`); sh('input', 'keyevent', 'KEYCODE_BACK'); await ngu(3000); ghi('Ở Sảnh: Quay lại lần một nhắc, lần hai thu nhỏ mà không tắt', /lần nữa/.test(nhac) && !hienTruoc() && !!pid(), nhac);
}
ghi('Nâng cấp đè bản cũ', /Success/.test(adb('install', '-r', moi)), 'mã bản ' + phien());
mo(); await noi(); if (!cuMay) {
  ghi('Mở bản mới tới Sảnh', await cho(SANH)); const d = await js(`JSON.stringify([JSON.parse(localStorage.getItem('pik3d')).name,localStorage.getItem('pik_cups'),localStorage.getItem('pik_wt_v1:guest_thu')])`);
  ghi('Nâng cấp giữ dữ liệu trên máy', d === JSON.stringify(['ThuNangCap', '{"easy":2}', '1']), await js(ver)); anh('5-sau-nang-cap');
}
let haCap = ''; try { haCap = adb('install', '-r', cu); } catch (e) { haCap = String(e.stderr || e.message); } ghi('Cài lùi bản cũ hơn bị chặn', !/Success/.test(haCap));
if (!cuMay) { adb('uninstall', GOI); adb('install', moi); mo(); await noi(); await cho(SANH); ghi('Gỡ rồi cài lại: chơi được, dữ liệu trên máy mất như dự kiến', await js(`!localStorage.getItem('pik_cups')`)); }
const log = adb('logcat', '-d'), sap = log.split('\n').filter(l => /FATAL EXCEPTION|Fatal signal|ANR in dev\.pages/.test(l)), lyDo = log.split('\n').filter(l => /ActivityManager: (ANR in|Reason:)/.test(l)); fs.writeFileSync(`${RA}/logcat.txt`, log);
ghi('Không sập, không treo', !sap.length, [...sap.slice(0, 2), ...(sap.length ? lyDo.slice(0, 6) : [])].join(' ')); ghi(cuMay ? 'Lỗi trang chỉ do WebView cũ' : 'Không lỗi trang', cuMay ? loiTrang.every(x => /reserved word|Unexpected token|module specifier|is not a function|undefined/.test(x)) : !loiTrang.length, [...new Set(loiTrang)].slice(0, 3).join(' · '));
fs.writeFileSync(`${RA}/ket-qua.md`, kq.join('\n') + '\n'); console.log('\n' + kq.join('\n')); try { ws.close(); } catch {} process.exit(loi ? 1 : 0);
