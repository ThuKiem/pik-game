// L2b: bóng trúng người (USA Pickleball 2026, 10.C.3) trong game offline. Chạy trang thật trong Chromium (chế độ #test),
// chèn móc lúc phục vụ trang, không sửa mã game. Đường bóng và chỗ đứng tính bằng lõi chung (Trajectory, cùng stepBall).
// Ca: người tự lái đứng trên đường bóng bay ra ngoài thì mất pha; bật Hỗ trợ chạy thì tự né; bóng đã nảy ra ngoài rồi mới chạm
// người là bóng chết (Ra ngoài); máy tự né bóng ra ngoài; đánh đôi: bóng của đồng đội trúng mình thì đội mình mất pha.
// Chạy: node scripts/kiem-trung-nguoi.mjs  (CHROME=<đường dẫn Chrome>, PLAYWRIGHT=<thư mục gói playwright>)
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import { Trajectory, BODY_R, PHYS } from '../site/shared/pik-shared.js';
const { chromium } = await import(process.env.PLAYWRIGHT ? join(process.env.PLAYWRIGHT, 'index.mjs') : 'playwright');
const SITE = resolve(new URL('../site', import.meta.url).pathname);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.vrm': 'model/gltf-binary', '.png': 'image/png', '.webp': 'image/webp', '.css': 'text/css', '.wasm': 'application/wasm' };
const HOOK = `window.__N={
 ok:()=>!!(P.C&&AI.C&&(!dbl||(P2.C&&AI2.C))),
 run:(c)=>{paused=false;state='rally';HOLD=null;noAssist=!!c.manual;const X=c.lastA==='P2'?P2:c.by===0?P:AI;
  for(const A of ATH){A.plan=null;A.walkTo=null;A.volAt=0;A.swing=null;A.drib=null;A.srv=null;A.read=null;A.reach=null;A.dg=null;A.vel.set(0,0,0);
   const q=c.pos[A===P?'P':A===AI?'AI':A===P2?'P2':'AI2'];A.holder.position.set(q[0],0,q[1]);A.home.set(q[0],0,q[1])}
  FETCH=null;B.kin=null;B.drop=false;B.kick=0;B.live=true;B.held=null;B.last=c.by;B.lastA=X;B.ht=now;B.hits=c.hits;B.bounces=0;B.netted=false;B.w=0;B.p.set(...c.p);B.v.set(...c.v);
  const n0=stats.rallies.length;let t=0;
  for(;t<4&&state==='rally'&&B.hits===c.hits;t+=1/60)update(1/60);
  const v=ATH.find(A=>A===({P,AI,P2,AI2})[c.watch]);
  return{state,danh_tra:B.hits>c.hits,ly_do:stats.rallies.length>n0?Object.keys(stats.faults).find(k=>stats.faults[k]>(c.f0[k]||0)):null,
   thang:state==='point'?(score[0]+score[1]>c.s0?(score[0]>c.sc[0]?0:1):null):null,lech:v?+Math.hypot(v.holder.position.x-c.pos[c.watch][0],v.holder.position.z-c.pos[c.watch][1]).toFixed(2):null}},
 snap:()=>({f0:{...stats.faults},sc:[score[0],score[1]],s0:score[0]+score[1]})};
`;
const srv = createServer(async (q, r) => { try { const p = join(SITE, decodeURIComponent(new URL(q.url, 'http://x').pathname)); let b = await readFile(p);
  if (p.endsWith('index.html')) { const t = b.toString(), k = "if(!HASH.startsWith('#test')){(function frame()"; if (!t.includes(k)) throw 0; b = Buffer.from(t.replace(k, HOOK + k)) }
  r.writeHead(200, { 'content-type': MIME[extname(p)] || 'application/octet-stream' }); r.end(b) } catch { r.writeHead(404); r.end() } }).listen(0);
const port = srv.address().port;
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });

const RB = BODY_R + PHYS.BR;
/** Chỗ đứng trên đường bóng từ p với vận tốc v: trước lần nảy đầu (fly) hoặc sau lần nảy đầu cách chỗ nảy hơn RB + 0,2 m. */
function spotOn(p, v, after) {
  const tr = new Trajectory({ x: p[0], y: p[1], z: p[2] }, { x: v[0], y: v[1], z: v[2] }, 0);
  tr.extend(3);
  const b = tr.bounces[0];
  for (let i = 1; i <= tr.steps; i++) {
    const s = tr.states[i].p, dt = i / 120;
    if (!after && b && dt >= b.dt) break;
    if (!after && Math.abs(s.z) > 4.6 && s.y > 0.4 && s.y < 1.3 && Math.sign(s.z) === Math.sign(v[2])) return { spot: [s.x, s.z], bz: b.p.z };
    if (after && dt > b.dt && Math.hypot(s.x - b.p.x, s.z - b.p.z) > RB + 0.2 && s.y < 1.2) return { spot: [s.x, s.z], bz: b.p.z };
  }
  return null;
}
const far = { P: [-2.2, 6.2], AI: [2.2, -6.2], P2: [2.4, 6.2], AI2: [-2.4, -6.2] };
const mk = (o) => {
  const s = spotOn(o.p, o.v, o.after);
  if (!s) throw new Error('không dựng được ca ' + o.ten);
  const pos = { ...far, ...(o.pos || {}), [o.watch]: s.spot };
  return { ...o, pos, bz: s.bz };
};
// by 1 (máy) đánh từ z = -5,5 sang phía bạn; by 0 đánh từ z = 5,5 sang phía máy. Bóng 3,5 / 18 m/s bay ra ngoài (nảy ở |z| ≈ 7,3).
const CASES = [
  mk({ ten: 'bạn tự lái, đứng trên đường bóng đang bay ra ngoài: Trúng người, máy được điểm', dbl: false, manual: true, by: 1, hits: 5, p: [0.3, 1, -5.5], v: [0, 3.5, 18], watch: 'P', want: ['Trúng người', 1] }),
  mk({ ten: 'bạn bật Hỗ trợ chạy: tự né, bóng ra ngoài, bạn được điểm', dbl: false, manual: false, by: 1, hits: 5, p: [0.3, 1, -5.5], v: [0, 3.5, 18], watch: 'P', want: ['Ra ngoài', 0], dodge: true }),
  mk({ ten: 'bóng đã nảy ra ngoài rồi mới chạm bạn: bóng chết, Ra ngoài', dbl: false, manual: true, by: 1, hits: 5, p: [0.3, 1, -5.5], v: [0, 2.5, 24], after: true, watch: 'P', want: ['Ra ngoài', 0] }),
  mk({ ten: 'máy đứng trên đường bóng bạn đánh ra ngoài: máy tự né, bạn mất pha (Ra ngoài)', dbl: false, manual: false, by: 0, hits: 5, p: [0.3, 1, 5.5], v: [0, 3.5, -18], watch: 'AI', want: ['Ra ngoài', 1], dodge: true }),
  mk({ ten: 'đánh đôi: bóng đồng đội đánh trúng bạn (tự lái) đứng phía trước: đội bạn mất pha', dbl: true, manual: true, by: 0, lastA: 'P2', hits: 5, p: [0.3, 1, 5.9], v: [0, 3.5, -18], watch: 'P', want: ['Trúng người', 1], pos: { P2: [2.4, 6.6] } }),
  mk({ ten: 'đánh đôi: máy đứng trên đường bóng bạn đánh ra ngoài: tự né, Ra ngoài', dbl: true, manual: false, by: 0, hits: 5, p: [0.3, 1, 5.5], v: [0, 3.5, -18], watch: 'AI2', want: ['Ra ngoài', 1], dodge: true }),
];
// ca đôi thứ nhất: người bị trúng phải ở phía bạn, trước người đánh (đường bóng còn ở sân mình)
CASES[4] = (() => { const c = CASES[4]; const tr = new Trajectory({ x: c.p[0], y: c.p[1], z: c.p[2] }, { x: c.v[0], y: c.v[1], z: c.v[2] }, 0); tr.extend(1);
  const s = tr.states.find((x) => x.p.z < 4.3); return { ...c, pos: { ...c.pos, P: [s.p.x, s.p.z] } }; })();

const out = {}; let fail = 0;
for (const dbl of [false, true]) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.route(/peerjs|supabase\.co|fonts\./, r => r.abort());
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.goto(`http://localhost:${port}/index.html#test,1,human,hard,fast,moon,truu,bot${dbl ? ',dbl' : ''}`);
  await page.waitForFunction(() => window.__N && window.__N.ok(), null, { timeout: 240000 });
  for (const c of CASES.filter((x) => x.dbl === dbl)) {
    const r = await page.evaluate(c => { const s = window.__N.snap(); return window.__N.run({ ...c, ...s }) }, c);
    const ok = r.ly_do === c.want[0] && r.thang === c.want[1] && (!c.dodge || r.lech >= 0.3);
    if (!ok) fail++;
    out[(dbl ? 'đôi · ' : 'đơn · ') + c.ten] = { dat: ok, ...r };
  }
  if (errs.length) { fail++; out[(dbl ? 'đôi' : 'đơn') + ' · lỗi trang'] = errs.slice(0, 3) }
  await page.close();
}
await browser.close(); srv.close();
console.log(JSON.stringify(out, null, 1));
console.log(fail ? `KHÔNG ĐẠT ${fail} ca` : 'ĐẠT tất cả');
process.exit(fail ? 1 : 0);
