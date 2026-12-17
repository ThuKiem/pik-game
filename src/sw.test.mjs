// Kiểm service worker (site/sw.js) trong node: dựng self, caches, fetch giả rồi bắn sự kiện fetch/activate.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const SRC=fs.readFileSync(new URL('../site/sw.js',import.meta.url),'utf8');
const ORIGIN='https://pik-game.pages.dev';

/** Bộ nhớ đệm giả theo spec: put ghi đè = bỏ mục cũ rồi thêm vào cuối; put lỗi thì giữ nguyên (nguyên tử).
    fail(url) trả lỗi để ném khi ghi url đó; nonAtomic=true giả trình duyệt xóa mục cũ rồi mới ghi lỗi. */
function fakeCaches(){
  const store=new Map();
  const ctl={fail:()=>null,nonAtomic:false,puts:0};
  const open=async name=>{
    if(!store.has(name))store.set(name,new Map());
    const m=store.get(name);
    const reqs=(m.reqs??=new Map());
    return {
      async put(req,res){
        ctl.puts++;
        const err=ctl.fail(req.url,name);
        if(err){if(ctl.nonAtomic)m.delete(req.url);throw err}
        m.delete(req.url);m.set(req.url,res);reqs.set(req.url,req);
      },
      async delete(req){return m.delete(typeof req==='string'?req:req.url)},
      async keys(){return [...m.keys()].map(u=>reqs.get(u)||new Request(u))}, // giữ header như Cache API thật
      async match(req){return m.get(req.url)?.clone()},
      ctl,
    };
  };
  return {store,ctl,open,
    async keys(){return [...store.keys()]},
    async delete(n){return store.delete(n)},
    async match(req){for(const m of store.values())if(m.has(req.url))return m.get(req.url).clone()},
  };
}
function load(net){
  const on={},caches=fakeCaches();
  const self={location:new URL(ORIGIN+'/sw.js'),addEventListener:(t,f)=>on[t]=f,skipWaiting(){},clients:{claim:async()=>{}}};
  vm.runInNewContext(SRC,{self,caches,fetch:(...a)=>net(...a),Request,Response,URL,Headers,console});
  /** Gửi một yêu cầu qua service worker. Trả {handled, res, done} (done: chờ ghi bộ nhớ xong). */
  async function go(url,init={},mode='cors'){
    const req=new Request(url,init);Object.defineProperty(req,'mode',{value:mode});
    let p=null;const waits=[];
    on.fetch({request:req,respondWith:x=>p=x,waitUntil:x=>waits.push(x)});
    if(!p)return {handled:false};
    const res=await p;await Promise.all(waits);return {handled:true,res};
  }
  const keys=async()=>[...(caches.store.get('pik-v2')?.keys()||[])].map(u=>u.replace(ORIGIN,''));
  return {on,caches,go,keys};
}
const ok=(body='x',headers={})=>Object.assign(new Response(body,{status:200,headers}),{});
// Response tạo trong node có type 'default'; sw chỉ lưu 'basic'/'cors' như trình duyệt, nên giả type.
const basic=(body,headers)=>{const r=ok(body,headers);Object.defineProperty(r,'type',{value:'basic'});Object.defineProperty(r,'clone',{value:()=>basic(body,headers)});return r};

test('mạng trước, lưu để dùng khi mất mạng; trang chính bỏ query', async()=>{
  let online=true;
  const s=load(async r=>{if(!online)throw new TypeError('offline');return basic('v1:'+new URL(r.url).pathname)});
  await s.go(ORIGIN+'/?cai=1',{},'navigate');
  await s.go(ORIGIN+'/doi/preview.mjs');
  assert.deepEqual(await s.keys(),['/','/doi/preview.mjs']);
  online=false;
  const a=await s.go(ORIGIN+'/?h=ABC',{},'navigate');assert.equal(await a.res.text(),'v1:/');
  const b=await s.go(ORIGIN+'/khong-co',{},'navigate');assert.equal(await b.res.text(),'v1:/','trang lạ khi mất mạng mở trang chính');
  await assert.rejects(s.go(ORIGIN+'/khong-co.mjs'),/offline/);
});

test('không đi qua sw: /api/, POST, Range, Authorization, máy lạ, http', async()=>{
  const s=load(async()=>basic('x'));
  for(const [u,init] of [[ORIGIN+'/api/ice'],[ORIGIN+'/a.js',{method:'POST',body:'1'}],[ORIGIN+'/sfx/a.mp3',{headers:{range:'bytes=0-'}}],
    [ORIGIN+'/a.js',{headers:{authorization:'Bearer t'}}],['https://xyz.supabase.co/rest/v1/rpc/pik_match_ticket'],['https://pik-server.example/colyseus'],['http://cdn.jsdelivr.net/npm/three']])
    assert.equal((await s.go(u,init)).handled,false,u);
  assert.equal((await s.go('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js')).handled,true);
  assert.deepEqual(await s.keys(),['https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js']);
});

test('không lưu phản hồi riêng tư, no-store, Vary *, lỗi', async()=>{
  const by={'/a':{'cache-control':'no-store'},'/b':{'cache-control':'private, max-age=60'},'/c':{vary:'*'},'/d':{'cache-control':'public, max-age=60'}};
  const s=load(async r=>{const p=new URL(r.url).pathname;if(p==='/e')return Object.defineProperty(new Response('no',{status:404}),'type',{value:'basic'});return basic('x',by[p])});
  for(const p of ['/a','/b','/c','/d','/e'])assert.equal((await s.go(ORIGIN+p)).handled,true);
  assert.deepEqual(await s.keys(),['/d']);
});

test('giữ tối đa 200 mục, xóa mục lâu chưa dùng nhất', async()=>{
  const s=load(async()=>basic('x'));
  for(let i=0;i<205;i++)await s.go(ORIGIN+'/f'+i+'.png');
  let k=await s.keys();
  assert.equal(k.length,200);assert.equal(k[0],'/f5.png');
  await s.go(ORIGIN+'/f5.png'); // dùng lại: lên cuối
  await s.go(ORIGIN+'/moi.png'); // đầy: xóa mục lâu chưa dùng nhất là f6, không phải f5
  k=await s.keys();
  assert.equal(k.length,200);
  assert.ok(!k.includes('/f6.png')&&k.includes('/f5.png')&&k.at(-1)==='/moi.png');
});

const quota=()=>Object.assign(new Error('quota'),{name:'QuotaExceededError'});
const body=async m=>m&&await m.text();

test('ghi lỗi QuotaExceededError giữ bản cũ; mất mạng ngay sau đó vẫn mở bản cũ', async()=>{
  let ver='v1',online=true;
  const s=load(async r=>{if(!online)throw new TypeError('offline');return basic(ver+':'+new URL(r.url).pathname)});
  for(let i=0;i<30;i++)await s.go(ORIGIN+'/f'+i+'.png');
  await s.go(ORIGIN+'/',{},'navigate');
  await s.go(ORIGIN+'/doi/preview.mjs');
  ver='v2';s.caches.ctl.fail=()=>quota();
  const a=await s.go(ORIGIN+'/?cai=1',{},'navigate');
  assert.equal(await a.res.text(),'v2:/','vẫn trả bản mới từ mạng cho trang');
  await s.go(ORIGIN+'/doi/preview.mjs');
  const k=await s.keys();
  assert.ok(k.includes('/')&&k.includes('/doi/preview.mjs'),'không mất mục đang ghi');
  assert.ok(!k.includes('/f0.png')&&k.length<32,'nhường chỗ bằng mục cũ khác');
  online=false;
  assert.equal(await (await s.go(ORIGIN+'/',{},'navigate')).res.text(),'v1:/');
  assert.equal(await (await s.go(ORIGIN+'/doi/preview.mjs')).res.text(),'v1:/doi/preview.mjs');
  assert.equal(await (await s.go(ORIGIN+'/la',{},'navigate')).res.text(),'v1:/','trang lạ mở trang chính bản cũ');
  // hết lỗi: lần ghi sau thành công, bản mới thay bản cũ
  online=true;s.caches.ctl.fail=()=>null;
  await s.go(ORIGIN+'/',{},'navigate');online=false;
  assert.equal(await (await s.go(ORIGIN+'/',{},'navigate')).res.text(),'v2:/');
});

test('trình duyệt xóa mục cũ khi ghi lỗi: đặt lại bản cũ', async()=>{
  let ver='v1',online=true;
  const s=load(async r=>{if(!online)throw new TypeError('offline');return basic(ver)});
  await s.go(ORIGIN+'/',{},'navigate');
  ver='v2';s.caches.ctl.nonAtomic=true;
  let n=0;s.caches.ctl.fail=()=>n++===0?quota():null; // lần ghi bản mới lỗi, lần đặt lại bản cũ được
  await s.go(ORIGIN+'/',{},'navigate');
  online=false;
  assert.equal(await (await s.go(ORIGIN+'/',{},'navigate')).res.text(),'v1');
});

test('lỗi ghi khác (không phải hạn mức) không xóa mục nào', async()=>{
  const s=load(async r=>basic('x'));
  for(let i=0;i<5;i++)await s.go(ORIGIN+'/f'+i+'.png');
  s.caches.ctl.fail=()=>new TypeError('disk');
  await s.go(ORIGIN+'/f0.png');await s.go(ORIGIN+'/moi.png');
  assert.deepEqual(await s.keys(),['/f0.png','/f1.png','/f2.png','/f3.png','/f4.png']);
});

test('đầy 200 mục rồi ghi lỗi: không vượt 200, không mất mục đang ghi', async()=>{
  const s=load(async()=>basic('x'));
  for(let i=0;i<200;i++)await s.go(ORIGIN+'/f'+i+'.png');
  s.caches.ctl.fail=u=>u.endsWith('/f199.png')||u.endsWith('/moi.png')?quota():null;
  await s.go(ORIGIN+'/f199.png');await s.go(ORIGIN+'/moi.png');
  let k=await s.keys();
  assert.ok(k.length<=200&&k.includes('/f199.png')&&!k.includes('/moi.png'));
  s.caches.ctl.fail=()=>null;
  for(let i=0;i<50;i++)await s.go(ORIGIN+'/g'+i+'.png');
  k=await s.keys();assert.equal(k.length,200);assert.equal(k.at(-1),'/g49.png');
});

test('kích hoạt: chép mục hợp lệ của bản cũ rồi xóa bản cũ; mở lại offline sau cập nhật', async()=>{
  let online=true;
  const s=load(async r=>{if(!online)throw new TypeError('offline');return basic('moi')});
  const v1=await s.caches.open('pik-v1');
  await v1.put(new Request(ORIGIN+'/'),basic('cu-trang'));
  await v1.put(new Request(ORIGIN+'/a.js'),basic('cu-a'));
  await v1.put(new Request(ORIGIN+'/rieng.json'),basic('bi-mat',{'cache-control':'private'}));
  await v1.put(new Request(ORIGIN+'/ns.json'),basic('x',{'cache-control':'no-store'}));
  await v1.put(new Request(ORIGIN+'/api/ice'),basic('x'));
  await v1.put(new Request('https://xyz.supabase.co/rest/v1/x'),basic('x'));
  await (await s.caches.open('khac-app')).put(new Request(ORIGIN+'/k'),basic('k'));
  await s.go(ORIGIN+'/a.js'); // bản mới đã có a.js: không bị bản cũ đè
  let p;s.on.activate({waitUntil:x=>p=x});await p;
  assert.deepEqual((await s.caches.keys()).sort(),['khac-app','pik-v2']);
  assert.deepEqual(await s.keys(),['/a.js','/']);
  online=false;
  assert.equal(await (await s.go(ORIGIN+'/?h=1',{},'navigate')).res.text(),'cu-trang');
  assert.equal(await (await s.go(ORIGIN+'/a.js')).res.text(),'moi');
  await assert.rejects(s.go(ORIGIN+'/rieng.json'),/offline/);
});

test('kích hoạt: chép tối đa 200 mục, có trang chính', async()=>{
  const s=load(async()=>basic('x'));
  const v1=await s.caches.open('pik-v1');
  await v1.put(new Request(ORIGIN+'/'),basic('x'));
  for(let i=0;i<250;i++)await v1.put(new Request(ORIGIN+'/f'+i+'.png'),basic('x'));
  let p;s.on.activate({waitUntil:x=>p=x});await p;
  const k=await s.keys();
  assert.equal(k.length,200);assert.ok(k.includes('/'));assert.equal(k.at(-1),'/f249.png','giữ mục mới dùng gần nhất');
  assert.deepEqual(await s.caches.keys(),['pik-v2']);
});

const activate=async s=>{let p;s.on.activate({waitUntil:x=>p=x});await p};
async function seedV1(s,before=0){
  const v1=await s.caches.open('pik-v1');
  for(let i=0;i<before;i++)await v1.put(new Request(ORIGIN+'/f'+i+'.png'),basic('x'));
  await v1.put(new Request(ORIGIN+'/'),basic('cu-trang'));
  await v1.put(new Request(ORIGIN+'/a.js'),basic('cu-a'));
  await v1.put(new Request(ORIGIN+'/rieng.json'),basic('bi-mat',{'cache-control':'private'}));
  await v1.put(new Request(ORIGIN+'/ns.json'),basic('x',{'cache-control':'no-store'}));
  await v1.put(new Request(ORIGIN+'/api/me'),basic('x'));
  await v1.put(new Request(ORIGIN+'/auth.js',{headers:{authorization:'Bearer t'}}),basic('x'));
  return v1;
}

test('hồi quy Codex 1: QuotaExceededError khi migrate không làm mất trang chủ offline, không giữ dữ liệu riêng tư', async()=>{
  let online=true;
  const s=load(async()=>{if(!online)throw new TypeError('offline');return basic('moi')});
  await seedV1(s);
  s.caches.ctl.fail=(u,name)=>name==='pik-v2'?quota():null; // pik-v2 không ghi được gì
  await activate(s);
  const v1=s.caches.store.get('pik-v1');
  assert.deepEqual([...v1.keys()],[ORIGIN+'/'],'bản cũ chỉ còn trang chính');
  online=false;
  assert.equal(await (await s.go(ORIGIN+'/?cai=1',{},'navigate')).res.text(),'cu-trang');
  assert.equal(await (await s.go(ORIGIN+'/la',{},'navigate')).res.text(),'cu-trang');
  for(const u of ['/rieng.json','/ns.json','/a.js'])await assert.rejects(s.go(ORIGIN+u),/offline/,u);
  // ghi được trang chính vào pik-v2 thì dọn bản cũ
  online=true;s.caches.ctl.fail=()=>null;
  await s.go(ORIGIN+'/',{},'navigate');
  assert.deepEqual(await s.caches.keys(),['pik-v2']);
  online=false;
  assert.equal(await (await s.go(ORIGIN+'/',{},'navigate')).res.text(),'moi');
});

test('hồi quy Codex 1b: migrate hết hạn mức một lần ở trang chủ thì nhường chỗ rồi chép được', async()=>{
  const s=load(async()=>basic('moi'));
  for(let i=0;i<30;i++)await s.go(ORIGIN+'/n'+i+'.png');
  await seedV1(s);
  let n=0;s.caches.ctl.fail=(u,name)=>name==='pik-v2'&&u===ORIGIN+'/'&&n++===0?quota():null;
  await activate(s);
  assert.ok((await s.keys()).includes('/'));
  assert.deepEqual(await s.caches.keys(),['pik-v2']);
});

test('hồi quy Codex 2: bản cũ có 200 mục đứng trước trang chủ vẫn chép trang chủ; không chép private/no-store/Authorization/API', async()=>{
  const s=load(async()=>{throw new TypeError('offline')});
  await seedV1(s,200);
  await activate(s);
  const k=await s.keys();
  assert.equal(k.length,200);
  assert.ok(k.includes('/')&&k.includes('/a.js'));
  for(const u of ['/rieng.json','/ns.json','/api/me','/auth.js'])assert.ok(!k.includes(u),u);
  assert.deepEqual(await s.caches.keys(),['pik-v2']);
  assert.equal(await (await s.go(ORIGIN+'/?h=1',{},'navigate')).res.text(),'cu-trang');
});

test('hồi quy Codex 3: trim khi ghi thành công không xóa trang chủ dù là mục cũ nhất', async()=>{
  let online=true;
  const s=load(async r=>{if(!online)throw new TypeError('offline');return basic('v:'+new URL(r.url).pathname)});
  await s.go(ORIGIN+'/',{},'navigate');
  for(let i=0;i<250;i++)await s.go(ORIGIN+'/f'+i+'.png');
  const k=await s.keys();
  assert.equal(k.length,200);assert.equal(k[0],'/');assert.equal(k[1],'/f51.png');assert.equal(k.at(-1),'/f249.png');
  online=false;
  assert.equal(await (await s.go(ORIGIN+'/?cai=1',{},'navigate')).res.text(),'v:/');
});

test('hồi quy Codex 4: không phục hồi trang chủ từ request có Authorization trong bản cũ', async()=>{
  // a) pik-v2 ghi được: không chép trang chủ có Authorization
  const a=load(async()=>{throw new TypeError('offline')});
  const v1=await a.caches.open('pik-v1');
  await v1.put(new Request(ORIGIN+'/',{headers:{Authorization:'Bearer test'}}),basic('restricted'));
  await v1.put(new Request(ORIGIN+'/a.js'),basic('cu-a'));
  await activate(a);
  assert.ok(!(await a.keys()).includes('/'));
  assert.deepEqual(await a.caches.keys(),['pik-v2']);
  await assert.rejects(a.go(ORIGIN+'/?cai=1',{},'navigate'),/offline/);
  // b) pik-v2 không ghi được (nhánh phục hồi): cũng không giữ trang chủ có Authorization
  const b=load(async()=>{throw new TypeError('offline')});
  await (await b.caches.open('pik-v1')).put(new Request(ORIGIN+'/',{headers:{Authorization:'Bearer test'}}),basic('restricted'));
  b.caches.ctl.fail=(u,name)=>name==='pik-v2'?quota():null;
  await activate(b);
  assert.deepEqual(await b.caches.keys(),['pik-v2']);
  await assert.rejects(b.go(ORIGIN+'/?cai=1',{},'navigate'),/offline/);
  // c) bản cũ còn sót (activate chưa dọn) có trang chủ Authorization: lookup không trả
  const c=load(async()=>{throw new TypeError('offline')});
  await (await c.caches.open('pik-v1')).put(new Request(ORIGIN+'/',{headers:{Authorization:'Bearer test'}}),basic('restricted'));
  await assert.rejects(c.go(ORIGIN+'/?cai=1',{},'navigate'),/offline/);
});

// ---- Bộ tài nguyên chơi offline: site/tai-nguyen.json (scripts/tai-nguyen.mjs), tải trước bởi site/cai-game.js
import {lap} from '../scripts/tai-nguyen.mjs';
const TN=JSON.parse(fs.readFileSync(new URL('../site/tai-nguyen.json',import.meta.url),'utf8'));
const SITE=new URL('../site/',import.meta.url);

test('tai-nguyen.json khớp các tệp trong site/ (lệch thì chạy: node scripts/tai-nguyen.mjs)',()=>{
  // đường dẫn và mã băm nội dung (trang chính không có mã băm, xác minh bằng appVer)
  assert.deepEqual(TN.tep.map(e=>[e[0],e[2]]),lap().tep.map(e=>[e[0],e[2]]));
  assert.equal(TN.tep.find(e=>e[0]==='./')[2],null);
  for(const [p,b] of TN.tep){
    assert.ok(fs.existsSync(new URL(p==='./'?'index.html':p,SITE)),p);
    assert.ok(Number.isInteger(b)&&b>0,p);
  }
});
test('tai-nguyen.json có đủ thứ cần để chơi offline: Three.js, mọi nhân vật, sân, âm thanh; không có API hay tệp máy chủ',()=>{
  const P=new Set(TN.tep.map(e=>e[0])),HTML=fs.readFileSync(new URL('index.html',SITE),'utf8');
  for(const p of ['./','cai-game.js','manifest.webmanifest','clips.json','shared/pik-shared.js','lib/three-vrm.module.min.js',
    'lib/three/0.170.0/build/three.module.min.js','lib/three/0.170.0/examples/jsm/loaders/GLTFLoader.js','lib/three/0.170.0/examples/jsm/utils/BufferGeometryUtils.js'])
    assert.ok(P.has(p),p);
  // mọi mô hình, ảnh sân và âm thanh mà index.html nhắc tới
  const refs=[...HTML.matchAll(/['"`]((?:san|sfx)\/[\w.-]+|[\w-]+\.(?:glb|vrm))['"`]/g)].map(m=>m[1]);
  assert.ok(refs.length>=10);
  for(const r of refs)assert.ok(P.has(r),r);
  for(const d of ['av/','cards/','full/','courts/','drills/','items/','doi/'])assert.ok([...P].some(p=>p.startsWith(d)),d);
  for(const p of P){
    assert.ok(!/^(api\/|_|sw\.js$|shop\/|rewards\/)/.test(p),p);
    assert.ok(!/^https?:|\.\./.test(p),p);
  }
  assert.ok(!P.has('ian.glb'),'ian.glb không dùng');
});

const listed=['lib/three/0.170.0/build/three.module.min.js','moon.glb','ian.vrm'];
async function withList(s){
  const ca=await s.caches.open('pik-v2');
  await ca.put(new Request(ORIGIN+'/tai-nguyen.json'),basic(JSON.stringify({tep:listed.map(p=>[p,1])})));
  for(const p of listed)await ca.put(new Request(ORIGIN+'/'+p),basic(p));
}
test('Hết dung lượng: nhường chỗ không xóa bộ tài nguyên offline (chỉ xóa mục ngoài bộ)',async()=>{
  const s=load(async()=>basic('x'));
  await withList(s);
  for(let i=0;i<5;i++)await s.go(ORIGIN+'/f'+i+'.png');
  s.caches.ctl.fail=u=>u.endsWith('/moi.png')?quota():null;
  await s.go(ORIGIN+'/moi.png');
  const k=await s.keys();
  for(const p of listed)assert.ok(k.includes('/'+p),p);
  assert.ok(k.includes('/tai-nguyen.json'));
  assert.ok(!k.some(p=>/^\/f\d\.png$/.test(p)),'mục ngoài bộ bị xóa để nhường chỗ');
  // chỉ còn bộ tài nguyên: ghi lỗi tiếp cũng không xóa gì
  await s.go(ORIGIN+'/moi.png');
  assert.deepEqual((await s.keys()).sort(),k.sort());
});
test('Quá 200 mục: xóa mục ngoài bộ tài nguyên offline trước, dù bộ đó cũ hơn',async()=>{
  const s=load(async()=>basic('x'));
  await withList(s);
  for(let i=0;i<220;i++)await s.go(ORIGIN+'/f'+i+'.png');
  const k=await s.keys();
  assert.equal(k.length,200);
  for(const p of listed)assert.ok(k.includes('/'+p),p);
  assert.equal(k.at(-1),'/f219.png');
});
test('Hỏi lại bằng ETag: 304 trả nguyên cho trang, không ghi đè bản đã lưu',async()=>{
  let net=async r=>r.headers.get('if-none-match')==='"v1"'?new Response(null,{status:304}):basic('v2',{etag:'"v2"'});
  const s=load(async r=>net(r));
  const ca=await s.caches.open('pik-v2');
  await ca.put(new Request(ORIGIN+'/moon.glb'),basic('v1',{etag:'"v1"'}));
  const a=await s.go(ORIGIN+'/moon.glb',{headers:{'If-None-Match':'"v1"'},cache:'no-store'});
  assert.equal(a.res.status,304);
  assert.equal(await (await ca.match(new Request(ORIGIN+'/moon.glb'))).text(),'v1');
  const b=await s.go(ORIGIN+'/moon.glb',{headers:{'If-None-Match':'"cu"'},cache:'no-store'});
  assert.equal(b.res.status,200);
  assert.equal(await (await ca.match(new Request(ORIGIN+'/moon.glb'))).text(),'v2');
});

// ---- site/ngoai-tuyen.js: tải sẵn, trạng thái offline, chặn nhẹ chức năng cần mạng
const NTJS=fs.readFileSync(new URL('ngoai-tuyen.js',SITE),'utf8');
test('ngoai-tuyen.js: được nạp trong <head> sau cai-game.js; chức năng cần mạng trỏ tới ID có thật; chỉ ghi khóa của riêng nó',()=>{
  const HTML=fs.readFileSync(new URL('index.html',SITE),'utf8');
  assert.match(HTML,/<script src="cai-game\.js"><\/script>\n<script src="may-app\.js"><\/script>\n<script src="ngoai-tuyen\.js"><\/script>/);
  const ids=[...NTJS.match(/CAN_MANG=\[([\s\S]*?)\n\];/)[1].matchAll(/\['(\w+)','/g)].map(m=>m[1]);
  assert.deepEqual(ids,['bMp','bOnl','hAcc','bAccS']);
  for(const id of ids)assert.ok(HTML.includes(`id="${id}"`)||HTML.includes(`b.id='${id}'`),id);
  assert.deepEqual([...new Set([...NTJS.matchAll(/localStorage\.(?:setItem|removeItem)\('([^']+)'/g)].map(m=>m[1]))],['pik_ngoai_tuyen']);
  for(const k of ['chua-du','dang-tai','san-sang','mat-mang','loi'])assert.ok(NTJS.includes(`'${k}'`),k);
  assert.ok(!/=>|\basync\b|\bawait\b|\blet\b|\bconst\b|`/.test(NTJS.replace(/\/\*[\s\S]*?\*\//g,'').replace(/\/\/.*$/gm,'')),'ES5: tệp còn chạy trong trình duyệt nhúng cũ');
});


// ---- Hồi quy cập nhật offline (Codex, #113): chỉ tính xong khi bản lưu đúng phiên bản mới.
// Chạy đúng site/ngoai-tuyen.js trong vm; trang, bộ nhớ đệm và sw được giả lập. Bộ nhớ đệm và localStorage giữ qua các lần mở.
import {bam} from '../scripts/tai-nguyen.mjs';
function offlineWorld(){
  const store=new Map(),ls=new Map(),net={up:true,quota:false,swOld:false,files:new Map(),calls:[]};
  const res=(body,etag)=>new Response(body,{status:200,headers:etag?{etag}:{}});
  const withUrl=(r,u)=>(Object.defineProperty(r,'url',{value:u}),r);
  const caches={async match(u){const c=store.get(String(u));return c?res(c.body,c.etag):undefined},
    async keys(){return ['pik-v2']},
    async open(){return {async keys(){return [...store.keys()].map(u=>new Request(u))},
      async matchAll(){return [...store].map(([u,c])=>withUrl(res(c.body,c.etag),u))}}}};
  // sw.js giả: mạng trước; lưu khi 200 (hết dung lượng thì giữ bản cũ); mất mạng thì trả bản lưu, trừ khi có X-PIK-Chi-Mang
  // (swOld: sw cũ chưa biết header, vẫn trả bản lưu)
  async function fetch(u,o={}){
    u=new URL(String(u),ORIGIN+'/').href;net.calls.push(u.replace(ORIGIN,''));
    const chiMang=o.headers&&o.headers['X-PIK-Chi-Mang'];
    try{
      if(!net.up)throw new TypeError('Failed to fetch');
      const f=net.files.get(u.replace(ORIGIN,''));if(!f)return new Response('',{status:404});
      if(!(net.quota&&store.has(u)))store.set(u,{...f});
      return res(f.body,f.etag);
    }catch(e){
      if(chiMang&&!net.swOld)throw e;
      const c=store.get(u);if(c)return res(c.body,c.etag);throw e;
    }
  }
  function open(appVer){
    const on={},el={appVer:{textContent:appVer},home:{hidden:false}};
    const W={
      matchMedia:q=>({matches:/standalone/.test(q)}),
      document:{hidden:false,baseURI:ORIGIN+'/',getElementById:id=>el[id],querySelector:()=>null,addEventListener(){},
        createElement:()=>({}),head:{appendChild(){}},body:{appendChild(){}}},
      navigator:{onLine:true,serviceWorker:{controller:{},addEventListener(){}},storage:{estimate:async()=>({quota:1e12,usage:0}),persist:async()=>true}},
      localStorage:{getItem:k=>ls.has(k)?ls.get(k):null,setItem:(k,v)=>ls.set(k,String(v))},
      location:{hash:'',href:ORIGIN+'/'},caches,fetch,crypto:globalThis.crypto,TextDecoder,URL,Response,Promise,Uint8Array,Error,JSON,
      addEventListener:(t,f)=>on[t]=f,
      setTimeout:(f,ms)=>{if(ms<=5000)setImmediate(f);return 0},clearTimeout(){},
    };
    W.window=W;
    vm.runInNewContext(fs.readFileSync(new URL('ngoai-tuyen.js',SITE),'utf8'),W);
    return {W,on,el};
  }
  async function launch(appVer){
    const g=open(appVer);g.on.load();
    // chờ theo thời gian thật: crypto.subtle băm trên luồng riêng
    for(let i=0;i<1000;i++){await new Promise(r=>setTimeout(r,3));const k=g.W.PIK_NGOAI_TUYEN;if(k.ly_do!=='dang-kiem'&&k.trang_thai!=='dang-tai')break}
    await new Promise(r=>setTimeout(r,30));
    return g.W.PIK_NGOAI_TUYEN;
  }
  function serve(path,body,etag){net.files.set(path,{body,etag})}
  return {store,ls,net,launch,serve,st:()=>JSON.parse(ls.get('pik_ngoai_tuyen')||'{}'),body:p=>store.get(ORIGIN+p)?.body};
}
// v.112: core.js "cu", moon.glb; v.113: core.js "moi", moon.glb không đổi
function setup(){
  const w=offlineWorld();
  const list=(ver,core)=>JSON.stringify({tep:[['./',10,null],['core.js',3,bam(core)],['moon.glb',4,bam('moon')]]});
  w.serve('/','<b id="appVer">PIK! v.112</b>','"i112"');w.serve('/core.js','cu','"cu"');w.serve('/moon.glb','moon','"m"');
  w.serve('/tai-nguyen.json',list(112,'cu'),'"l112"');
  return {w,deploy113(){w.serve('/','<b id="appVer">PIK! v.113</b>','"i113"');w.serve('/core.js','moi','"moi"');w.serve('/tai-nguyen.json',list(113,'moi'),'"l113"');
    w.store.set(ORIGIN+'/',{body:'<b id="appVer">PIK! v.113</b>',etag:'"i113"'})}}; // trang v.113 đã mở và được lưu
}
test('Hồi quy 1: bản mới tải về nhưng lưu không được (hết dung lượng) → giữ bản cũ, không đánh dấu xong, lần sau thử lại',async()=>{
  const {w,deploy113}=setup();
  let k=await w.launch('PIK! v.112');assert.equal(k.trang_thai,'san-sang');
  deploy113();w.net.quota=true;w.net.calls.length=0;
  k=await w.launch('PIK! v.113');
  assert.equal(k.trang_thai,'loi');assert.equal(k.ly_do,'thieu-dung-luong');
  assert.equal(w.body('/core.js'),'cu','bản cũ còn nguyên để chơi');
  assert.notEqual(w.st().h['core.js'],bam('moi'),'không ghi đã xác minh bản mới');
  assert.ok(!w.net.calls.includes('/moon.glb'),'tệp không đổi không tải lại');
  // mở lại khi đủ dung lượng: tải lại đúng tệp đổi, xác minh xong
  w.net.quota=false;w.net.calls.length=0;
  k=await w.launch('PIK! v.113');
  assert.equal(k.trang_thai,'san-sang');assert.equal(w.body('/core.js'),'moi');assert.equal(w.st().h['core.js'],bam('moi'));
  assert.deepEqual(w.net.calls.sort(),['/core.js','/tai-nguyen.json']);
});
for(const swOld of [false,true])test(`Hồi quy 2: đang cập nhật thì mất mạng mà máy vẫn báo có mạng (${swOld?'sw cũ vẫn trả bản lưu':'sw báo lỗi theo X-PIK-Chi-Mang'}) → không coi bản cũ là bản mới`,async()=>{
  const {w,deploy113}=setup();
  await w.launch('PIK! v.112');
  deploy113();
  // danh sách v.113 lấy được, rồi mạng đứt ở tệp đầu tiên cần tải (navigator.onLine vẫn true)
  w.net.swOld=swOld;let n=0;const g=w.net;
  Object.defineProperty(g,'up',{get(){return n++===0},configurable:true});
  let k=await w.launch('PIK! v.113');
  assert.equal(k.trang_thai,'mat-mang');
  assert.equal(w.body('/core.js'),'cu','bản cũ còn để chơi');
  assert.notEqual(w.st().h['core.js'],bam('moi'));
  // có mạng lại: tải xong
  Object.defineProperty(g,'up',{value:true,writable:true,configurable:true});
  k=await w.launch('PIK! v.113');
  assert.equal(k.trang_thai,'san-sang');assert.equal(w.body('/core.js'),'moi');
});
test('Không tải lại tệp không đổi: mở lại cùng phiên bản không gọi mạng ngoài danh sách; đổi phiên bản chỉ tải tệp khác mã băm',async()=>{
  const {w,deploy113}=setup();
  await w.launch('PIK! v.112');w.net.calls.length=0;
  let k=await w.launch('PIK! v.112');assert.equal(k.trang_thai,'san-sang');assert.deepEqual(w.net.calls,['/tai-nguyen.json']);
  deploy113();w.net.calls.length=0;
  k=await w.launch('PIK! v.113');assert.equal(k.trang_thai,'san-sang');assert.deepEqual(w.net.calls.sort(),['/core.js','/tai-nguyen.json']);
  // trang chính lưu là bản cũ (v.112) trong khi trang đang chạy là v.113: chưa sẵn sàng cho tới khi lưu được trang mới
  w.store.set(ORIGIN+'/',{body:'<b id="appVer">PIK! v.112</b>',etag:'"i112"'});w.net.calls.length=0;
  k=await w.launch('PIK! v.113');assert.equal(k.trang_thai,'san-sang');assert.ok(w.net.calls.includes('/'));assert.match(w.body('/'),/v\.113/);
});
test('sw: yêu cầu có X-PIK-Chi-Mang khi mất mạng báo lỗi, không trả bản lưu; yêu cầu thường vẫn nhận bản lưu',async()=>{
  let up=true;const s=load(async()=>{if(!up)throw new TypeError('offline');return basic('v1')});
  await s.go(ORIGIN+'/core.js');up=false;
  await assert.rejects(s.go(ORIGIN+'/core.js',{headers:{'X-PIK-Chi-Mang':'1'}}),/offline/);
  assert.equal(await (await s.go(ORIGIN+'/core.js')).res.text(),'v1');
});
