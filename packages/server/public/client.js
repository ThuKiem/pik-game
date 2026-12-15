// Trang thử trận 1v1 qua máy chủ (chỉ để kiểm đồng bộ, rớt mạng và vào lại; chưa phải giao diện game).
// Máy khách chỉ gửi move, serve, hit. Tỷ số, lượt giao, điểm và kết quả đều lấy từ máy chủ.
import { COURT, PHYS, Trajectory, planContact, sideSign } from '/shared/pik-shared.js';

const $ = (id) => document.getElementById(id);
const cv = $('cv'), g = cv.getContext('2d');
const KINDS = [['dink', 'Bỏ nhỏ'], ['drop', 'Thả'], ['drive', 'Đập thẳng'], ['lob', 'Lốp'], ['slice', 'Cắt'], ['smash', 'Đập']];
const PHASE = { waiting: 'Chờ đối thủ', countdown: 'Sắp bắt đầu', serve: 'Giao bóng', rally: 'Đang đánh', point: 'Ghi điểm', paused: 'Tạm dừng: chờ người rớt mạng', ended: 'Hết trận' };
const TOKEN = 'pik-reconnect';

let room = null, side = 0, kind = 'drive', state = null, pingTimer = null;
let traj = null, launch = null, lastServe = null, plan = null, planSeq = -1;
const me = { x: 0, z: COURT.L / 2 }, keys = new Set();
let touch = null, lastMove = 0, lastText = '';
const clock = { offset: null, best: Infinity, scale: 1, now() { return this.offset == null ? 0 : performance.now() / 1000 * this.scale + this.offset; } };

function resetToLobby(msg) {
  if (pingTimer) { clearInterval(pingTimer); pingTimer = null; }
  room = null; side = 0; state = null;
  traj = null; launch = null; lastServe = null; plan = null; planSeq = -1;
  me.x = 0; me.z = COURT.L / 2;
  touch = null; lastMove = 0; lastText = '';
  clock.offset = null; clock.best = Infinity; clock.scale = 1;
  sessionStorage.removeItem(TOKEN);
  $('lobby').style.display = '';
  $('me').textContent = '–';
  $('op').textContent = '–';
  $('phase').textContent = 'Chưa vào phòng';
  $('info').textContent = '';
  $('net').textContent = '';
  $('serve').disabled = true;
  $('hit').disabled = true;
  if (msg) log(msg);
}

function leaveRoom() {
  const r = room;
  if (!r && $('lobby').style.display !== 'none') return;
  resetToLobby('Đã rời phòng');
  try { Promise.resolve(r?.leave(true)).catch(() => {}); } catch {}
}

function log(s) { const el = $('log'); el.textContent = s + '\n' + el.textContent.split('\n').slice(0, 3).join('\n'); }
for (const [k, label] of KINDS) {
  const b = document.createElement('button'); b.textContent = label; b.dataset.k = k;
  b.onclick = () => { kind = k; for (const x of $('kinds').children) x.classList.toggle('on', x.dataset.k === k); };
  $('kinds').append(b);
}
$('kinds').children[2].classList.add('on');
$('name').value = localStorage.getItem('pik-name') || '';

const client = new Colyseus.Client(location.origin.replace(/^http/, 'ws'));

async function enter(byCode) {
  localStorage.setItem('pik-name', $('name').value);
  const opts = { name: $('name').value, rules: $('fast').checked ? 'fast' : 'std' };
  try {
    const code = $('code').value.trim();
    bind(byCode && code ? await client.joinById(code, opts) : await client.joinOrCreate('pik_1v1', opts));
  } catch (e) { log('Không vào được: ' + (e.message || e)); }
}
$('join').onclick = () => enter(false);
$('joinCode').onclick = () => enter(true);

// Tải lại trang giữa trận: vào lại bằng mã đã lưu.
const saved = sessionStorage.getItem(TOKEN);
if (saved) client.reconnect(saved).then(bind, () => sessionStorage.removeItem(TOKEN));

function bind(r) {
  if (pingTimer) { clearInterval(pingTimer); pingTimer = null; }
  room = r;
  state = null; traj = null; launch = null; lastServe = null; plan = null; planSeq = -1;
  touch = null; lastMove = 0; lastText = '';
  clock.offset = null; clock.best = Infinity; clock.scale = 1;
  $('lobby').style.display = 'none';
  sessionStorage.setItem(TOKEN, r.reconnectionToken);
  r.onMessage('welcome', (m) => {
    if (room !== r) return;
    side = m.side; clock.scale = m.scale;
    log(`Phòng ${r.roomId}: bạn ở phía ${side === 0 ? 'dưới' : 'trên'}. Luật ${m.rules === 'fast' ? 'nhanh' : 'chuẩn'}, tới ${m.target}.`);
    if (m.lastServe) onServe(m.lastServe);
    if (m.lastLaunch && m.phase === 'rally') onLaunch(m.lastLaunch);
  });
  r.onMessage('pong', ({ c, t, scale }) => {
    if (room !== r) return;
    const now = performance.now(), rtt = now - c;
    if (scale) clock.scale = scale;
    $('net').textContent = `Độ trễ ${Math.round(rtt)} ms`;
    if (rtt > clock.best * 1.5 && clock.offset != null) return;
    clock.best = Math.min(clock.best, rtt);
    clock.offset = t + rtt / 2000 * clock.scale - now / 1000 * clock.scale;
  });
  r.onMessage('countdown', (e) => { if (room === r) log(`Bắt đầu sau ${Math.round(e.until - e.t)} giây`); });
  r.onMessage('serve', (e) => { if (room === r) onServe(e); });
  r.onMessage('launch', (e) => { if (room === r) onLaunch(e); });
  r.onMessage('point', (e) => { if (room !== r) return; traj = null; plan = null; log(`${e.winner === side ? 'Bạn' : 'Đối thủ'} được điểm: ${e.reason}`); });
  r.onMessage('pause', () => { if (room !== r) return; traj = null; plan = null; log('Tạm dừng: một máy vừa rớt mạng'); });
  r.onMessage('resume', (e) => { if (room === r) log(e.replay ? 'Tiếp tục: giao lại pha này' : 'Tiếp tục'); });
  r.onMessage('end', (e) => { if (room !== r) return; log(`Hết trận ${e.score[side]}–${e.score[1 - side]}. ${e.winner === side ? 'Bạn thắng' : 'Bạn thua'}${e.forfeit ? ' (' + e.reason + ')' : ''}`); sessionStorage.removeItem(TOKEN); });
  r.onMessage('reject', (e) => { if (room === r) log(`Máy chủ từ chối ${e.type}: ${e.reason}`); });
  r.onStateChange((s) => { if (room === r) state = s; });
  r.onDrop(() => { if (room === r) log('Mất kết nối, đang vào lại...'); });
  r.onReconnect(() => { if (room !== r) return; log('Đã vào lại'); sessionStorage.setItem(TOKEN, r.reconnectionToken); });
  const ping = () => { if (room !== r) return; try { r.send('ping', { c: performance.now() }); } catch {} };
  const timer = setInterval(ping, 1000);
  pingTimer = timer;
  r.onLeave(() => {
    clearInterval(timer);
    if (pingTimer === timer) pingTimer = null;
    if (room !== r) return;
    if (state?.phase === 'ended') {
      room = null;
      sessionStorage.removeItem(TOKEN);
      log('Đã rời phòng');
    } else {
      resetToLobby('Đã rời phòng');
    }
  });
  ping();
}

function onServe(e) {
  lastServe = e; traj = null; launch = null; plan = null;
  me.x = e.pos[side].x; me.z = e.pos[side].z;
  // chế độ tự chạy cũng tự giao sau 1 giây
  if (e.server === side) setTimeout(() => { if ($('assist').checked && lastServe === e && state?.phase === 'serve') hitOrServe(); }, 1000);
}
function onLaunch(e) {
  launch = e; traj = new Trajectory(e.p, e.v, e.w); plan = null; planSeq = -1;
}

// Điều khiển: phím mũi tên hoặc WASD, kéo trên sân để chạy, Space để đánh.
addEventListener('keydown', (e) => { keys.add(e.key.toLowerCase()); if (e.key === ' ') { e.preventDefault(); hitOrServe(); } });
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
cv.addEventListener('pointerdown', (e) => { touch = toCourt(e); });
cv.addEventListener('pointermove', (e) => { if (touch) touch = toCourt(e); });
addEventListener('pointerup', () => { touch = null; });
$('hit').onclick = hitOrServe;
$('serve').onclick = hitOrServe;
$('leave').onclick = leaveRoom;
$('drop').onclick = () => {
  if (!room) return;
  // đóng kết nối như mất sóng; thư viện tự vào lại sau đó
  try { room.connection.transport.ws.close(4010); } catch { try { room.connection.close(); } catch {} }
};

function hitOrServe() {
  if (!room || !state) return;
  if (state.phase === 'serve' && state.server === side) { room.send('serve', { k: kind === 'lob' ? 'bat' : kind === 'drive' ? 'tan' : 'giu', aim: aimX() }); return; }
  if (state.phase !== 'rally' || !launch || launch.by === side) return;
  const now = clock.now();
  const p = contactPlan();
  if (p && launch.t + p.dt >= now && launch.t + p.dt - now <= 0.5) {
    // bấm sớm trong cửa sổ: hẹn đánh đúng lúc bóng tới, rel âm là chuẩn bị sớm
    plan = { at: launch.t + p.dt, rel: now - (launch.t + p.dt), manual: true };
  } else {
    room.send('hit', { t: now, kind, aim: aimX(), rel: 0.05 });
  }
}
function aimX() { return (keys.has('a') || keys.has('arrowleft') ? -0.6 : keys.has('d') || keys.has('arrowright') ? 0.6 : 0) * (side === 0 ? 1 : -1); }
function contactPlan() {
  if (!traj || !launch) return null;
  const from = Math.max(0, clock.now() - launch.t);
  return planContact(traj, side, launch.hits, me, 4.2, 0, from, true);
}

function toCourt(e) {
  const r = cv.getBoundingClientRect();
  const sx = (e.clientX - r.left) / r.width * cv.width, sy = (e.clientY - r.top) / r.height * cv.height;
  const f = side === 0 ? 1 : -1;
  return { x: (sx - cv.width / 2) / S * f, z: (sy - cv.height / 2) / S * f };
}
const S = 32; // điểm ảnh mỗi mét
function scr(p) { const f = side === 0 ? 1 : -1; return [cv.width / 2 + p.x * S * f, cv.height / 2 + p.z * S * f]; }

let lastT = performance.now();
function frame() {
  const t = performance.now(), dt = Math.min(0.1, (t - lastT) / 1000) * clock.scale; lastT = t;
  const now = clock.now();
  const live = state && (state.phase === 'rally' || state.phase === 'point');
  const s = sideSign(side);
  // chạy
  let tx = null, tz = null;
  if ($('assist').checked && launch && launch.by !== side && state?.phase === 'rally') {
    if (planSeq !== launch.seq) {
      const p = contactPlan();
      planSeq = launch.seq;
      if (p) {
        const sx = Math.sign(p.P.x) || 1;
        let z = p.P.z; if (p.volley && Math.abs(z) < COURT.K + 0.2) z = s * (COURT.K + 0.2);
        plan = { at: launch.t + p.dt, rel: -0.1, tx: p.P.x - sx * 0.55, tz: z };
      }
    }
    if (plan?.tx != null) { tx = plan.tx; tz = plan.tz; }
  }
  if (touch) { tx = touch.x; tz = touch.z; }
  let vx = 0, vz = 0;
  const f = side === 0 ? 1 : -1;
  if (keys.has('arrowleft') || keys.has('a')) vx -= f; if (keys.has('arrowright') || keys.has('d')) vx += f;
  if (keys.has('arrowup') || keys.has('w')) vz -= f; if (keys.has('arrowdown') || keys.has('s')) vz += f;
  if (tx != null && !vx && !vz) { const dx = tx - me.x, dz = tz - me.z, d = Math.hypot(dx, dz); if (d > 0.02) { vx = dx / d; vz = dz / d; } }
  if (live && (vx || vz)) {
    const d = Math.hypot(vx, vz), step = 4.2 * dt;
    me.x += vx / d * step; me.z += vz / d * step;
    me.x = Math.max(-COURT.W / 2 - 3, Math.min(COURT.W / 2 + 3, me.x));
    me.z = s * Math.max(0.1, Math.min(COURT.L / 2 + 3, me.z * s));
  }
  if (room && live && now - lastMove >= 1 / 15) { lastMove = now; room.send('move', { x: me.x, z: me.z, t: now }); }
  if (room && plan && now >= plan.at && state?.phase === 'rally') {
    room.send('hit', { t: plan.at, kind, aim: aimX(), rel: plan.rel });
    plan = null;
  }
  draw(now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

function draw(now) {
  g.clearRect(0, 0, cv.width, cv.height);
  const W = COURT.W, L = COURT.L, K = COURT.K;
  g.strokeStyle = '#f4f4f4'; g.lineWidth = 2;
  const [x0, y0] = scr({ x: -W / 2, z: -L / 2 }), [x1, y1] = scr({ x: W / 2, z: L / 2 });
  g.strokeRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0));
  for (const z of [-K, K]) { const [a, b] = scr({ x: -W / 2, z }), [c, d] = scr({ x: W / 2, z }); g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }
  for (const zz of [[K, L / 2], [-L / 2, -K]]) { const [a, b] = scr({ x: 0, z: zz[0] }), [c, d] = scr({ x: 0, z: zz[1] }); g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }
  g.strokeStyle = '#ddd'; g.lineWidth = 4; { const [a, b] = scr({ x: -W / 2 - .3, z: 0 }), [c, d] = scr({ x: W / 2 + .3, z: 0 }); g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }
  // người chơi
  if (state) state.players.forEach((p) => {
    const mine = p.side === side;
    const [x, y] = scr(mine ? me : p);
    g.fillStyle = mine ? '#e0b84a' : p.connected ? '#6fb7ff' : '#777';
    g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.font = '12px system-ui'; g.fillText(p.name + (p.connected ? '' : ' (mất mạng)'), x + 12, y + 4);
  });
  // bóng
  if (traj && launch) {
    const b = traj.at(Math.max(0, now - launch.t)).p;
    const [x, y] = scr(b);
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill();
    g.fillStyle = '#f3f36b'; g.beginPath(); g.arc(x, y - b.y * 14, 5 + b.y * .6, 0, 7); g.fill();
  }
  // bảng điểm
  if (state) {
    const my = side === 0 ? state.score0 : state.score1, op = side === 0 ? state.score1 : state.score0;
    $('me').textContent = `${my}${state.server === side ? ' •' : ''}`;
    $('op').textContent = `${state.server !== side ? '• ' : ''}${op}`;
    let ph = PHASE[state.phase] || state.phase;
    if (state.phase === 'serve') ph = state.server === side ? `Bạn giao (${Math.max(0, Math.ceil(state.serveDeadline - now))} giây)` : 'Đối thủ giao';
    if (state.phase === 'ended') ph = `Hết trận: ${state.winner === side ? 'bạn thắng' : 'bạn thua'}`;
    $('phase').textContent = ph;
    const text = `Tới ${state.target} điểm, ${state.rules === 'fast' ? 'luật nhanh' : 'luật chuẩn'}`;
    if (text !== lastText) { $('info').textContent = text; lastText = text; }
    $('serve').disabled = !(state.phase === 'serve' && state.server === side);
    $('hit').disabled = state.phase !== 'rally';
  }
}
