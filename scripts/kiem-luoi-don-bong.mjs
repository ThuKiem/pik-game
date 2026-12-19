// L3 (#128): bóng sượt mép lưới rồi sang thì người nhận (máy, người có hỗ trợ chạy, đánh đôi) vẫn lập kế hoạch đón và đánh trả;
// bóng chạm mép rồi rơi lại thì không đón và bên kia được điểm "Chạm lưới". Chạy trang thật trong Chromium (chế độ #test),
// chèn móc lúc phục vụ trang, không sửa mã game. Cần playwright và Chrome.
// Chạy: node scripts/kiem-luoi-don-bong.mjs  (CHROME=<đường dẫn Chrome>, PLAYWRIGHT=<thư mục gói playwright>)
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
const { chromium } = await import(process.env.PLAYWRIGHT ? join(process.env.PLAYWRIGHT, 'index.mjs') : 'playwright');
const SITE = resolve(new URL('../site', import.meta.url).pathname);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.vrm': 'model/gltf-binary', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.css': 'text/css' };
const HOOK = `window.__N={
 ok:()=>!!(P.C&&AI.C&&(!dbl||(P2.C&&AI2.C))),
 run:(c)=>{paused=false;state='rally';HOLD=null;const by=c.by,X=by===0?P:AI;
  for(const A of ATH){A.plan=null;A.walkTo=null;A.volAt=0;A.swing=null;A.drib=null;A.srv=null;A.read=null;A.reach=null;A.vel.set(0,0,0);A.holder.position.set(A===P||A===AI?0.3:-0.9*A.s,0,A.s*(L/2-0.6))}
  FETCH=null;B.kin=null;B.drop=false;B.kick=0;B.live=true;B.held=null;B.last=by;B.lastA=X;B.hits=c.hits;B.bounces=0;B.netted=false;B.w=0;B.p.set(c.p[0],c.p[1],c.p[2]);B.v.set(c.v[0],c.v[1],c.v[2]);
  const recv=ATH.filter(A=>A.idx!==by),plans=recv.map(A=>{const pl=predict(A);return pl?{n:pl.n,out:!!pl.out,z:+pl.D.z.toFixed(2)}:null});
  for(const A of recv){A.plan=predict(A)}
  const h0=B.hits;let why=null;const pt=point;let t=0;
  for(;t<4&&state==='rally'&&B.hits===h0;t+=1/60)update(1/60);
  return{plans,netted:B.netted,danh_tra:B.hits>h0,state,ly_do:state==='point'?(stats.rallies.length,Object.keys(stats.faults).pop()):null}}};
`;
const srv = createServer(async (q, r) => { try { const p = join(SITE, decodeURIComponent(new URL(q.url, 'http://x').pathname)); let b = await readFile(p);
  if (p.endsWith('index.html')) { const t = b.toString(), k = "if(!HASH.startsWith('#test')){(function frame()"; if (!t.includes(k)) throw 0; b = Buffer.from(t.replace(k, HOOK + k)) }
  r.writeHead(200, { 'content-type': MIME[extname(p)] || 'application/octet-stream' }); r.end(b) } catch { r.writeHead(404); r.end() } }).listen(0);
const port = srv.address().port;
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const NETH = 0.89, BR = 0.037;
// k: tâm bóng cao hơn mép lưới k bán kính lúc qua; ca giao của luoi.test.mjs (Codex): p=(-0.6, NETH+0.9BR, 0.02), v=(-0.4,0,-8)
const CASES = [
  { ten: 'sang phía máy, k=0,9 (ca Codex)', by: 0, hits: 4, p: [-0.6, NETH + 0.9 * BR, 0.02], v: [-0.4, 0, -8], qua: true },
  { ten: 'sang phía bạn (hỗ trợ chạy), k=0,9', by: 1, hits: 4, p: [0.6, NETH + 0.9 * BR, -0.02], v: [0.4, 0, 8], qua: true },
  { ten: 'drive sang phía máy, k=0,7', by: 0, hits: 5, p: [0.5, NETH + 0.7 * BR, 0.02], v: [0.3, 0, -13], qua: true },
  { ten: 'rơi lại phía bạn, k=0,3', by: 0, hits: 4, p: [-0.6, NETH + 0.3 * BR, 0.02], v: [-0.4, 0, -8], qua: false },
  { ten: 'rơi lại phía máy, k=0,3', by: 1, hits: 4, p: [0.6, NETH + 0.3 * BR, -0.02], v: [0.4, 0, 8], qua: false },
];
const out = {}; let fail = 0;
for (const dbl of [false, true]) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.route(/peerjs|supabase\.co|fonts\./, r => r.abort());
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.goto(`http://localhost:${port}/index.html#test,1,human,hard,std,moon,truu,bot${dbl ? ',dbl' : ''}`);
  await page.waitForFunction(() => window.__N && window.__N.ok(), null, { timeout: 240000 });
  for (const c of CASES) {
    const r = await page.evaluate(c => window.__N.run(c), c);
    const ok = c.qua ? r.plans.some(x => x && !x.out) && r.danh_tra : r.plans.every(x => x === null) && !r.danh_tra && r.ly_do === 'Chạm lưới';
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
