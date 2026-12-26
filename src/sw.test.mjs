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

test('giữ tối đa 400 mục, xóa mục lâu chưa dùng nhất', async()=>{
  const s=load(async()=>basic('x'));
  for(let i=0;i<405;i++)await s.go(ORIGIN+'/f'+i+'.png');
  let k=await s.keys();
  assert.equal(k.length,400);assert.equal(k[0],'/f5.png');
  await s.go(ORIGIN+'/f5.png'); // dùng lại: lên cuối
  await s.go(ORIGIN+'/moi.png'); // đầy: xóa mục lâu chưa dùng nhất là f6, không phải f5
  k=await s.keys();
  assert.equal(k.length,400);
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

test('đầy 400 mục rồi ghi lỗi: không vượt 400, không mất mục đang ghi', async()=>{
  const s=load(async()=>basic('x'));
  for(let i=0;i<400;i++)await s.go(ORIGIN+'/f'+i+'.png');
  s.caches.ctl.fail=u=>u.endsWith('/f399.png')||u.endsWith('/moi.png')?quota():null;
  await s.go(ORIGIN+'/f399.png');await s.go(ORIGIN+'/moi.png');
  let k=await s.keys();
  assert.ok(k.length<=400&&k.includes('/f399.png')&&!k.includes('/moi.png'));
  s.caches.ctl.fail=()=>null;
  for(let i=0;i<50;i++)await s.go(ORIGIN+'/g'+i+'.png');
  k=await s.keys();assert.equal(k.length,400);assert.equal(k.at(-1),'/g49.png');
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

test('kích hoạt: chép tối đa 400 mục, có trang chính', async()=>{
  const s=load(async()=>basic('x'));
  const v1=await s.caches.open('pik-v1');
  await v1.put(new Request(ORIGIN+'/'),basic('x'));
  for(let i=0;i<450;i++)await v1.put(new Request(ORIGIN+'/f'+i+'.png'),basic('x'));
  let p;s.on.activate({waitUntil:x=>p=x});await p;
  const k=await s.keys();
  assert.equal(k.length,400);assert.ok(k.includes('/'));assert.equal(k.at(-1),'/f449.png','giữ mục mới dùng gần nhất');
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

test('hồi quy Codex 2: bản cũ có 400 mục đứng trước trang chủ vẫn chép trang chủ; không chép private/no-store/Authorization/API', async()=>{
  const s=load(async()=>{throw new TypeError('offline')});
  await seedV1(s,400);
  await activate(s);
  const k=await s.keys();
  assert.equal(k.length,400);
  assert.ok(k.includes('/')&&k.includes('/a.js'));
  for(const u of ['/rieng.json','/ns.json','/api/me','/auth.js'])assert.ok(!k.includes(u),u);
  assert.deepEqual(await s.caches.keys(),['pik-v2']);
  assert.equal(await (await s.go(ORIGIN+'/?h=1',{},'navigate')).res.text(),'cu-trang');
});

test('hồi quy Codex 3: trim khi ghi thành công không xóa trang chủ dù là mục cũ nhất', async()=>{
  let online=true;
  const s=load(async r=>{if(!online)throw new TypeError('offline');return basic('v:'+new URL(r.url).pathname)});
  await s.go(ORIGIN+'/',{},'navigate');
  for(let i=0;i<450;i++)await s.go(ORIGIN+'/f'+i+'.png');
  const k=await s.keys();
  assert.equal(k.length,400);assert.equal(k[0],'/');assert.equal(k[1],'/f51.png');assert.equal(k.at(-1),'/f449.png');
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
  // đường dẫn và mã băm nội dung, kể cả trang chính; so_tep và bam_ds khớp các mục
  const L=lap();
  assert.deepEqual(TN.tep.map(e=>[e[0],e[2]]),L.tep.map(e=>[e[0],e[2]]));
  assert.match(TN.tep.find(e=>e[0]==='./')[2],/^[0-9a-f]{16}$/);
  assert.equal(TN.so_tep,TN.tep.length);assert.equal(TN.bam_ds,bamDs(TN.tep));
  for(const [p,b] of TN.tep){
    assert.ok(fs.existsSync(new URL(p==='./'?'index.html':p,SITE)),p);
    assert.ok(Number.isInteger(b)&&b>0,p);
  }
});
test('tai-nguyen.json có đủ thứ cần để chơi offline: Three.js, mọi nhân vật, sân, âm thanh; không có API hay tệp máy chủ',()=>{
  const P=new Set(TN.tep.map(e=>e[0])),HTML=fs.readFileSync(new URL('index.html',SITE),'utf8');
  for(const p of ['./','cai-game.js','manifest.webmanifest','clips.json','shared/pik-shared.js',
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
  assert.ok(P.has('ian.glb'),'mô hình Lynh');assert.ok(![...P].some(p=>/vrm/i.test(p)),'không còn mô hình hay thư viện VRM');
});

const listed=['lib/three/0.170.0/build/three.module.min.js','moon.glb','ian.glb'];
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
test('Quá 400 mục: xóa mục ngoài bộ tài nguyên offline trước, dù bộ đó cũ hơn',async()=>{
  const s=load(async()=>basic('x'));
  await withList(s);
  for(let i=0;i<420;i++)await s.go(ORIGIN+'/f'+i+'.png');
  const k=await s.keys();
  assert.equal(k.length,400);
  for(const p of listed)assert.ok(k.includes('/'+p),p);
  assert.equal(k.at(-1),'/f419.png');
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


test('sw: yêu cầu có X-PIK-Chi-Mang khi mất mạng báo lỗi, không trả bản lưu; yêu cầu thường vẫn nhận bản lưu',async()=>{
  let up=true;const s=load(async()=>{if(!up)throw new TypeError('offline');return basic('v1')});
  await s.go(ORIGIN+'/core.js');up=false;
  await assert.rejects(s.go(ORIGIN+'/core.js',{headers:{'X-PIK-Chi-Mang':'1'}}),/offline/);
  assert.equal(await (await s.go(ORIGIN+'/core.js')).res.text(),'v1');
});


// ==== Kho phiên bản (Đợt A): kho theo mã băm, chuyển phiên bản offline trọn gói ====================================
// "Thế giới" giả: một máy chủ, bộ nhớ đệm dùng chung (nhiều bộ, matchAll, giả hết dung lượng), sw.js thật và các trang
// chạy ngoai-tuyen.js thật. Mọi yêu cầu của trang đi qua sw.js như trong trình duyệt.
import {bam,bamDs} from '../scripts/tai-nguyen.mjs';
const SW_V114=fs.readFileSync(new URL('./mau/sw-v114.js',import.meta.url),'utf8');
const NT_NEW=fs.readFileSync(new URL('ngoai-tuyen.js',SITE),'utf8');
function world(){
  const W={files:new Map(),up:true,ops:0,net:[],quota:()=>false,dropAfter:Infinity,served:0,ls:new Map(),gate:{},tabFiles:{},reloads:[],tua:0};
  // ---- bộ nhớ đệm
  const store=new Map(); // tên -> Map(url -> {status, headers, body, url})
  const key=q=>typeof q==='string'?q:q.url;
  const toRes=e=>{const r=new Response(e.status===304?null:e.body.slice(0),{status:e.status,headers:e.headers});
    Object.defineProperty(r,'url',{value:e.url});Object.defineProperty(r,'type',{value:'basic'});Object.defineProperty(r,'clone',{value:()=>toRes(e)});return r};
  const track=async f=>{W.ops++;try{return await f()}finally{W.ops--}};
  function open(name){
    if(!store.has(name))store.set(name,new Map());
    const m=store.get(name);
    return {
      put:(q,res)=>track(async()=>{const u=key(q),body=new Uint8Array(await res.arrayBuffer());
        if(W.quota(u,name,body.length)){const e=new Error('quota');e.name='QuotaExceededError';throw e}
        m.delete(u);m.set(u,{status:res.status,headers:Object.fromEntries(res.headers),body,url:res.url||''});}),
      match:q=>track(async()=>{const e=m.get(key(q));return e?toRes(e):undefined}),
      delete:q=>track(async()=>m.delete(key(q))),
      keys:()=>track(async()=>[...m.keys()].map(u=>new Request(u))),
      matchAll:()=>track(async()=>[...m.values()].map(toRes)),
    };
  }
  const caches={open:async n=>open(n),has:async n=>store.has(n),keys:async()=>[...store.keys()],delete:async n=>store.delete(n),
    match:async q=>{for(const m of store.values()){const e=m.get(key(q));if(e)return toRes(e)}}};
  // ---- máy chủ
  async function net(req){
    const u=new URL(req.url);
    const tab=req.headers.get('x-tab');if(tab&&W.gate[tab]){const g=W.gate[tab](u.pathname);if(g)await g}
    if(!W.up||W.served>=W.dropAfter)throw new TypeError('Failed to fetch');
    W.served++;W.net.push(u.pathname);
    const f=(tab&&W.tabFiles[tab]||W.files).get(u.pathname==='/'?'/':u.pathname);
    // như trình duyệt: phản hồi mạng có url và type, clone() giữ nguyên
    const mk=()=>{const r=f?new Response(f.body,{status:200,headers:{etag:f.etag,'content-type':f.type,...(f.extra||{})}}):new Response('',{status:404});
      Object.defineProperty(r,'url',{value:req.url});Object.defineProperty(r,'type',{value:'basic'});Object.defineProperty(r,'clone',{value:mk});return r};
    return mk();
  }
  // ---- service worker
  let sw=null;
  function installSw(src){
    const on={};const self={location:new URL(ORIGIN+'/sw.js'),addEventListener:(t,f)=>on[t]=f,skipWaiting(){},
      clients:{claim:async()=>{},matchAll:async()=>[...live].map(id=>({id})),
        get:async id=>live.has(id)&&ports.has(id)?{id,postMessage:d=>ports.get(id).slice().forEach(f=>f({data:d}))}:undefined}};
    // đồng hồ của worker tua được (W.tua): để thử quy tắc giữ ghim 60 giây mà không phải chờ
    const Clock=class extends Date{static now(){return Date.now()+W.tua}};
    vm.runInNewContext(src,{self,caches,fetch:net,Request,Response,URL,Headers,console,crypto:globalThis.crypto,Date:Clock});
    sw=on;
  }
  async function activate(){let p;sw.activate({waitUntil:x=>p=x});await p}
  const live=new Set();let nextId=0;
  async function viaSw(url,init={},mode='cors',ev={}){
    const req=new Request(new URL(url,ORIGIN+'/').href,init);Object.defineProperty(req,'mode',{value:mode});
    let p=null;const waits=[];
    sw.fetch({request:req,respondWith:x=>p=x,waitUntil:x=>waits.push(x),clientId:ev.clientId||'',resultingClientId:ev.resultingClientId||''});
    if(!p)return net(req);
    try{return await p}finally{await Promise.allSettled(waits)}
  }
  // ---- kênh postMessage giữa trang và sw (sw v.114 không có trình nghe 'message': không trả lời)
  const ports=new Map();
  function swPort(id){const ls=[];ports.set(id,ls);return {addEventListener:(t,f)=>{if(t==='message')ls.push(f)},removeEventListener:(t,f)=>{const i=ls.indexOf(f);if(i>=0)ls.splice(i,1)},
    controller:{postMessage:m=>{if(sw.message)sw.message({data:m,source:{id,postMessage:d=>ls.slice().forEach(f=>f({data:d}))},waitUntil(){}})}}}}
  // ---- trang (ngoai-tuyen.js thật). Khóa Web Locks giả: lần lượt; đóng trang thì nhả khóa.
  let lockQ=Promise.resolve();
  function page(appVer,{installed=true,locks=true,src=NT_NEW,tab='',id='c'+(++nextId)}={}){
    const on={},el={appVer:{textContent:appVer},home:{hidden:false}};let alive=true,release=null;live.add(id);const ss=new Map();
    const Wn={
      matchMedia:q=>({matches:installed&&/standalone/.test(q)}),
      document:{hidden:false,baseURI:ORIGIN+'/',getElementById:id=>el[id],querySelector:()=>null,addEventListener:(t,f)=>{if(t==='visibilitychange')on.vis=f},createElement:()=>({}),head:{appendChild(){}},body:{appendChild(){}}},
      navigator:{get onLine(){return true},serviceWorker:swPort(id),storage:{estimate:async()=>({quota:1e12,usage:0}),persist:async()=>true},
        locks:locks?{request:(n,f)=>{const run=lockQ.then(()=>alive?new Promise((res,rej)=>{release=res;Promise.resolve().then(f).then(res,rej)}):undefined);lockQ=run.catch(()=>{});return run}}:undefined},
      localStorage:{getItem:k=>W.ls.has(k)?W.ls.get(k):null,setItem:(k,v)=>W.ls.set(k,String(v)),removeItem:k=>W.ls.delete(k)},
      location:{hash:'',href:ORIGIN+'/',reload:()=>W.reloads.push(id)},caches,fetch:(u,o={})=>alive?viaSw(u,tab?{...o,headers:{...(o.headers||{}),'x-tab':tab}}:o,'cors',{clientId:id}):new Promise(()=>{}),
      sessionStorage:{getItem:k=>ss.has(k)?ss.get(k):null,setItem:(k,v)=>ss.set(k,String(v))},
      crypto:globalThis.crypto,TextEncoder,TextDecoder,URL,Request,Response,Promise,Uint8Array,Error,JSON,
      addEventListener:(t,f)=>on[t]=f,
      // hẹn giờ: chờ 5 giây trước khi tải và hỏi worker 3 giây thì chạy ngay; vòng chờ 2 giây (trong trận, chờ về trang chủ)
      // nghỉ 3 ms thật để không quay vô tận; trang đã đóng thì không hẹn nữa; mọi hẹn giờ thật đều unref
      setTimeout:(f,ms)=>{if(!alive||ms>5000)return 0;if(ms===2000){const t=setTimeout(f,3);t.unref?.();return 0}setImmediate(f);return 0},clearTimeout(){},
    };
    Wn.window=Wn;vm.runInNewContext(src,Wn);
    return {id,nt:()=>Wn.PIK_NGOAI_TUYEN,load:()=>on.load(),close(){alive=false;live.delete(id);if(release)release()},
      inMatch(v){el.home.hidden=v},pageshow:()=>on.pageshow&&on.pageshow({persisted:true}),visible:()=>on.vis&&on.vis(),
      // tệp tải muộn của trang này (đi qua sw với clientId của trang)
      get:async path=>{try{const r=await viaSw(path,{},'cors',{clientId:id});return r.ok?await r.text():'('+r.status+')'}catch(e){return '(lỗi)'}}};
  }
  async function settle(p){
    for(let i=0;i<4000;i++){await new Promise(r=>setTimeout(r,2));const k=p.nt();
      if(k.ly_do!=='dang-kiem'&&k.trang_thai!=='dang-tai'&&W.ops===0){await new Promise(r=>setTimeout(r,20));if(W.ops===0&&p.nt().trang_thai!=='dang-tai')return k}}
    return p.nt();
  }
  // mở game: điều hướng tới trang chính qua sw, rồi chạy ngoai-tuyen.js
  // mở game: điều hướng tới trang chính qua sw (trang mới nhận resultingClientId), rồi chạy ngoai-tuyen.js
  async function openPage(o={}){const id='c'+(++nextId);let html='';try{const r=await viaSw('/',{},'navigate',{resultingClientId:id});html=await r.text()}catch(_){}
    const v=(html.match(/PIK! v\.\d+/)||['PIK! v.?'])[0];const p=page(v,{...o,id});p.html=html;return p}
  async function launch(appVer,o={}){const p=await openPage(o);p.load();return settle(p).then(k=>({...k,page:p}))}
  const body=async(path,mode='cors')=>{try{const r=await viaSw(path,{},mode);return r.ok?await r.text():'('+r.status+')'}catch(e){return '(lỗi)'}};
  // một bản triển khai như script thật: index ghi appVer; danh sách có mã băm mọi tệp (cả trang chính), so_tep, bam_ds
  function build(v,files){
    const M=new Map();
    const idx=`<b id="appVer">PIK! v.${v}</b>`+(files.__idx||'');
    M.set('/',{body:idx,etag:'"i'+bam(idx)+'"',type:'text/html'});
    const tep=[['./',idx.length,bam(idx)]];
    for(const [p,b] of Object.entries(files))if(!p.startsWith('__')){M.set('/'+p,{body:b,etag:'"'+bam(b)+'"',type:p.endsWith('.js')?'text/javascript':'application/octet-stream'});tep.push([p,b.length,bam(b)])}
    const list=JSON.stringify(files.__list||{so_tep:tep.length,bam_ds:bamDs(tep),tep,...(files.__kho===false?{kho:false}:{})});
    M.set('/tai-nguyen.json',{body:list,etag:'"l'+bam(list)+'"',type:'application/json'});
    return M;
  }
  const deploy=(v,files)=>{
    const m=build(v,files);W.files.clear();for(const [k,f] of m)W.files.set(k,f);
    return `PIK! v.${v}`;
  };
  const kho=()=>({tep:[...(store.get('kho-pik-tep')?.keys()||[])].length,ban:[...(store.get('kho-pik-ban')?.keys()||[])].map(u=>u.replace(ORIGIN,''))});
  const ptr=()=>{const e=store.get('kho-pik-ban')?.get(ORIGIN+'/__kho/hien-tai');return e?JSON.parse(new TextDecoder().decode(e.body)):null};
  const bytes=()=>{let n=0;for(const m of store.values())for(const e of m.values())n+=e.body.length;return n};
  return {W,store,caches,installSw,activate,viaSw,page,openPage,launch,settle,body,deploy,build,kho,ptr,bytes,live};
}
const F1={'core.js':'core-1','lib/three.js':'three-1','moon.glb':'moon-1','su.glb':'su-1','san/a.webp':'san-1'};
const F2={...F1,'core.js':'core-2','su.glb':'su-2','san/a.webp':'san-2'}; // 3 tệp đổi
async function offlineView(w){w.W.up=false;const v={};for(const p of ['/','core.js','moon.glb','su.glb','san/a.webp','lib/three.js'])v[p]=await w.body(p,p==='/'?'navigate':'cors');w.W.up=true;return v}

test('Kho: cài mới tải đủ rồi mới chuyển con trỏ; mất mạng nhận trọn một phiên bản; mỗi nội dung một bản',async()=>{
  const w=world();w.installSw(SRC);await w.activate();
  const v1=w.deploy(1,F1);
  const k=await w.launch(v1);
  assert.equal(k.trang_thai,'san-sang');
  assert.ok(w.ptr()?.id);assert.equal(w.kho().tep,6); // 5 tệp + trang chính
  const off=await offlineView(w);
  assert.match(off['/'],/v\.1/);assert.equal(off['core.js'],'core-1');assert.equal(off['su.glb'],'su-1');
  // lần mở sau: sw đã ghi dấu đọc được kho, nên bỏ bản trùng trong pik-v2 (giữ trang chính và danh sách)
  await w.launch(v1);
  const rt=[...w.store.get('pik-v2').keys()].map(u=>u.replace(ORIGIN,''));
  assert.deepEqual(rt.sort(),['/','/tai-nguyen.json']); // trang chính và danh sách luôn giữ trong pik-v2
  // mở lại cùng bản: không tải lại tệp nào ngoài danh sách và trang chính (hỏi lại bằng no-cache)
  w.W.net.length=0;await w.launch(v1);
  assert.equal(w.W.net.filter(p=>p==='/tai-nguyen.json').length,1,'kho đủ chỉ hỏi danh sách một lần');
  assert.equal(w.W.net.filter(p=>p==='/').length,0,'dùng trang đã ghim');
  assert.deepEqual(w.W.net.filter(p=>!['/','/tai-nguyen.json'].includes(p)),[]);
});
for(const pct of [10,50,99])test(`Kho: mất mạng ở ${pct}% khi cập nhật → giữ bản cũ trọn vẹn; có mạng lại chỉ tải phần thiếu`,async()=>{
  const w=world();w.installSw(SRC);await w.activate();
  const v1=w.deploy(1,F1);await w.launch(v1);const id1=w.ptr().id;
  // bản 2: nhiều tệp đổi để có chỗ đứt ở 10/50/99%
  const many={...F2};for(let i=0;i<20;i++)many['m'+i+'.glb']='m2-'+i;
  const v2=w.deploy(2,many);
  const need=23; // 3 tệp đổi + 20 tệp mới (trang chính và danh sách tính riêng)
  w.W.served=0;w.W.dropAfter=2+Math.max(1,Math.floor(need*pct/100)); // 2 = danh sách + trang chính (mở game lấy từ kho, đợt B)
  let k=await w.launch(v2);
  assert.equal(k.trang_thai,'mat-mang');assert.equal(w.ptr().id,id1,'con trỏ đứng yên');
  const off=await offlineView(w);
  assert.match(off['/'],/v\.1/,'mất mạng: trang bản 1');assert.equal(off['core.js'],'core-1');assert.equal(off['su.glb'],'su-1');
  w.W.dropAfter=Infinity;w.W.net.length=0;
  k=await w.launch(v2);
  assert.equal(k.trang_thai,'san-sang');assert.notEqual(w.ptr().id,id1);
  const got=w.W.net.filter(p=>!['/','/tai-nguyen.json'].includes(p));
  assert.equal(got.length,need-(Math.max(1,Math.floor(need*pct/100))),'chỉ tải phần còn thiếu');
  const off2=await offlineView(w);assert.match(off2['/'],/v\.2/);assert.equal(off2['core.js'],'core-2');assert.equal(off2['moon.glb'],'moon-1');
});
test('Kho: hết dung lượng khi đang chuyển phiên bản (ghi nội dung, hoặc ghi con trỏ) → giữ bản cũ, thử lại được',async()=>{
  for(const where of ['tep','con-tro']){
    const w=world();w.installSw(SRC);await w.activate();
    const v1=w.deploy(1,F1);await w.launch(v1);const id1=w.ptr().id;
    const v2=w.deploy(2,F2);
    w.W.quota=(u,n)=>where==='tep'?n==='kho-pik-tep'&&u.includes('/__kho/'):n==='kho-pik-ban'&&u.endsWith('/__kho/hien-tai');
    let k=await w.launch(v2);
    assert.equal(k.trang_thai,'loi',where);assert.equal(k.ly_do,'thieu-dung-luong',where);assert.equal(w.ptr().id,id1,where);
    const off=await offlineView(w);assert.match(off['/'],/v\.1/,where);assert.equal(off['core.js'],'core-1',where);assert.equal(off['su.glb'],'su-1',where);
    w.W.quota=()=>false;k=await w.launch(v2);
    assert.equal(k.trang_thai,'san-sang',where);assert.notEqual(w.ptr().id,id1,where);
  }
});
test('Kho: đóng trình duyệt giữa lúc cập nhật → mở lại làm tiếp, không tải lại phần đã có; bản cũ vẫn dùng được',async()=>{
  const w=world();w.installSw(SRC);await w.activate();
  const v1=w.deploy(1,F1);await w.launch(v1);const id1=w.ptr().id;
  const v2=w.deploy(2,F2);
  await w.viaSw('/',{},'navigate');
  const p=w.page(v2);w.W.served=0;w.W.net.length=0;
  // mạng treo sau 3 yêu cầu (danh sách, trang chính, một tệp), rồi đóng trang
  const realUp=()=>w.W.served<3;Object.defineProperty(w.W,'up',{get:realUp,configurable:true});
  p.load();await new Promise(r=>setTimeout(r,300));p.close();
  Object.defineProperty(w.W,'up',{value:true,writable:true,configurable:true});
  assert.equal(w.ptr().id,id1);
  const done=w.W.net.filter(x=>!['/','/tai-nguyen.json'].includes(x));
  w.W.net.length=0;const k=await w.launch(v2);
  assert.equal(k.trang_thai,'san-sang');
  const again=w.W.net.filter(x=>!['/','/tai-nguyen.json'].includes(x));
  for(const x of done)assert.ok(!again.includes(x),'không tải lại '+x);
});
test('Kho: hai tab cùng cập nhật (có và không có Web Locks) → một con trỏ đúng, mỗi tệp tải tối đa một lần khi có khóa',async()=>{
  for(const locks of [true,false]){
    const w=world();w.installSw(SRC);await w.activate();
    const v1=w.deploy(1,F1);await w.launch(v1);
    const v2=w.deploy(2,F2);w.W.net.length=0;
    await w.viaSw('/',{},'navigate');
    const a=w.page(v2,{locks}),b=w.page(v2,{locks});a.load();b.load();
    const [ka,kb]=[await w.settle(a),await w.settle(b)];
    assert.equal(ka.trang_thai,'san-sang');assert.equal(kb.trang_thai,'san-sang');
    const off=await offlineView(w);assert.match(off['/'],/v\.2/);assert.equal(off['su.glb'],'su-2');
    const per={};for(const x of w.W.net)per[x]=(per[x]||0)+1;
    if(locks)for(const f of ['/core.js','/su.glb','/san/a.webp'])assert.equal(per[f],1,f);
    // có khóa: dọn ngay, chỉ còn bảng của bản đang dùng. Không khóa: hoãn dọn bảng mới ghi (tab khác có thể đang chuẩn bị)
    assert.equal(w.kho().ban.filter(u=>u.startsWith('/__kho/ban/')).length,locks?1:2);
  }
});
test('Kho: một tệp sai mã băm hoặc thiếu trên máy chủ → không chuyển, bản cũ giữ nguyên; sửa xong thì chuyển',async()=>{
  for(const bad of ['sai','thieu']){
    const w=world();w.installSw(SRC);await w.activate();
    const v1=w.deploy(1,F1);await w.launch(v1);const id1=w.ptr().id;
    const v2=w.deploy(2,F2);
    const f=w.W.files.get('/su.glb');if(bad==='sai')w.W.files.set('/su.glb',{...f,body:'hong'});else w.W.files.delete('/su.glb');
    let k=await w.launch(v2);
    assert.equal(k.trang_thai,'loi',bad);assert.equal(w.ptr().id,id1,bad);
    const off=await offlineView(w);assert.equal(off['su.glb'],'su-1',bad);assert.match(off['/'],/v\.1/,bad);
    w.W.files.set('/su.glb',f);k=await w.launch(v2);assert.equal(k.trang_thai,'san-sang',bad);
  }
});
test('Kho: hai bản cùng appVer khác nội dung trang chính là hai phiên bản',async()=>{
  const w=world();w.installSw(SRC);await w.activate();
  const v=w.deploy(5,{...F1,__idx:'A'});await w.launch(v);const id1=w.ptr().id;
  w.deploy(5,{...F1,__idx:'B'});const k=await w.launch(v);
  assert.equal(k.trang_thai,'san-sang');assert.notEqual(w.ptr().id,id1);
  w.W.up=false;assert.match(await w.body('/',  'navigate'),/B$/);
});
test('Kho: nâng cấp từ v.113–114 (pik-v2 đủ, khóa #113) và v.112 (pik-v2 thiếu) → chép, không tải lại; xóa khóa #113',async()=>{
  for(const from of ['v114','v112']){
    const w=world();w.installSw(SW_V114);await w.activate();
    const v1=w.deploy(1,F1);
    // trạng thái trước: sw v.114 đã lưu các tệp đã dùng vào pik-v2
    await w.viaSw('/',{},'navigate');for(const p of (from==='v114'?Object.keys(F1):['core.js','lib/three.js']))await w.viaSw(p);
    if(from==='v114')w.W.ls.set('pik_ngoai_tuyen','{"h":{},"e":{}}');
    w.W.ls.set('pik_ten','An');w.W.ls.set('pik_sao','120');
    // triển khai bản mới: sw mới kích hoạt (pik-v2 giữ nguyên, kho chưa có)
    w.installSw(SRC);await w.activate();
    assert.ok(w.store.has('pik-v2'));
    w.W.net.length=0;const k=await w.launch(v1);
    assert.equal(k.trang_thai,'san-sang',from);
    const fetched=w.W.net.filter(x=>!['/','/tai-nguyen.json'].includes(x));
    assert.deepEqual(fetched.sort(),from==='v114'?[]:['/moon.glb','/san/a.webp','/su.glb'],from);
    assert.equal(w.W.ls.get('pik_ngoai_tuyen'),undefined);assert.equal(w.W.ls.get('pik_ten'),'An');assert.equal(w.W.ls.get('pik_sao'),'120');
    const off=await offlineView(w);assert.equal(off['moon.glb'],'moon-1',from);
  }
});
test('Kho: quay lui có công tắc "kho": false → chép về pik-v2; sw v.114 giữ kho, mở lại offline được, không tải lại; bật lại không tải',async()=>{
  const w=world();w.installSw(SRC);await w.activate();
  const v1=w.deploy(1,F1);await w.launch(v1);await w.launch(v1); // lần 2 bỏ bản trùng trong pik-v2
  assert.deepEqual([...w.store.get('pik-v2').keys()].map(u=>u.replace(ORIGIN,'')).sort(),['/','/tai-nguyen.json']);
  // bước 1: triển khai công tắc
  w.deploy(1,{...F1,__kho:false});let k=await w.launch(v1);
  assert.equal(w.ptr().tat,true);assert.equal(k.trang_thai,'san-sang');
  // bước 2: revert về v.114 (sw và ngoai-tuyen.js của v.114)
  w.installSw(SW_V114);await w.activate();
  assert.ok(w.store.has('kho-pik-tep')&&w.store.has('kho-pik-ban'),'sw v.114 không xóa kho');
  w.deploy(1,F1);
  const off=await offlineView(w);
  assert.match(off['/'],/v\.1/);for(const [p,b] of Object.entries(F1))assert.equal(off[p],b,'v.114 offline: '+p);
  // ngoai-tuyen.js v.114 không đọc nhầm kho (tên không bắt đầu bằng pik-)
  w.W.net.length=0;const old=await w.launch(v1,{src:fs.readFileSync(new URL('./mau/ngoai-tuyen-v114.js',import.meta.url),'utf8')});
  assert.equal(old.trang_thai,'san-sang');
  assert.deepEqual(w.W.net.filter(x=>!['/','/tai-nguyen.json'].includes(x)),[],'v.114 không phải tải lại');
  // bật lại: sw mới, không có công tắc → chuyển con trỏ không tải gì
  w.installSw(SRC);await w.activate();w.W.net.length=0;k=await w.launch(v1);
  assert.equal(k.trang_thai,'san-sang');assert.ok(!w.ptr().tat);
  assert.deepEqual(w.W.net.filter(x=>!['/','/tai-nguyen.json'].includes(x)),[]);
});
test('Kho: quay lui không có công tắc → sw v.114 không xóa kho; v.114 tải lại phần thiếu vào pik-v2 rồi chơi offline được',async()=>{
  const w=world();w.installSw(SRC);await w.activate();
  const v1=w.deploy(1,F1);await w.launch(v1);await w.launch(v1);
  w.installSw(SW_V114);await w.activate();
  assert.ok(w.store.has('kho-pik-tep'));
  const old=await w.launch(v1,{src:fs.readFileSync(new URL('./mau/ngoai-tuyen-v114.js',import.meta.url),'utf8')});
  assert.equal(old.trang_thai,'san-sang');
  const off=await offlineView(w);for(const [p,b] of Object.entries(F1))assert.equal(off[p],b,p);
});
test('Kho: chưa cài không tạo kho; dung lượng thực tế khi chuyển bản',async()=>{
  const w=world();w.installSw(SRC);await w.activate();
  const v1=w.deploy(1,F1);const k=await w.launch(v1,{installed:false});
  assert.equal(k.trang_thai,'chua-du');assert.ok(!w.store.has('kho-pik-tep')&&!w.store.has('kho-pik-ban'));
  // đã cài: sau khi dọn, kho chỉ còn nội dung của bản đang dùng
  (await w.launch(v1)).page.close();(await w.launch(v1)).page.close(); // đóng tab: không còn tab ghim bản 1
  w.W.tua+=61000; // quá 60 giây: worker bỏ ghim của tab đã đóng
  // mở sau khi máy chủ lên bản 2: trang vẫn là bản 1 (ghim), chuẩn bị bản 2 rồi tải lại ở trang chủ sang bản 2
  const v2=w.deploy(2,F2);(await w.launch(v2)).page.close();w.W.tua+=61000;await w.launch(v2);
  assert.equal(w.kho().tep,6,'bản 1 hết dùng thì nội dung riêng của nó bị xóa');
});
test('Kho: tab trình duyệt (chưa cài) dùng chung kho với bản đã cài → vẫn cập nhật kho khi máy chủ lên bản mới, rồi tải lại sang bản mới',async()=>{
  // Trung 19/12: Chrome mở tab thường sau khi #150 lên main vẫn hiện v.148 (trang ghim bản cũ trong kho, ngoai-tuyen.js thấy chưa cài nên không tải)
  const w=world();w.installSw(SRC);await w.activate();
  const v1=w.deploy(1,F1);(await w.launch(v1)).page.close();w.W.tua+=61000; // bản đã cài chạy bản 1: kho có bản 1
  const v2=w.deploy(2,F2);w.W.reloads.length=0;
  const k=await w.launch(v2,{installed:false});
  assert.equal(k.page.html.match(/PIK! v\.\d+/)[0],'PIK! v.1','mở tab: trang ghim bản đang có trong kho (không chờ mạng)');
  assert.equal(k.trang_thai,'san-sang');assert.equal(k.ban,JSON.parse(w.W.files.get('/tai-nguyen.json').body).bam_ds,'kho đã chuẩn bị bản 2');
  assert.equal(w.ptr().id,k.ban,'con trỏ chuyển sang bản 2');
  assert.deepEqual(w.W.reloads,[k.page.id],'ở trang chủ: tải lại một lần sang bản 2');
  const k2=await w.launch(v2,{installed:false});
  assert.equal(k2.page.html.match(/PIK! v\.\d+/)[0],'PIK! v.2','lần mở sau ra bản 2');
});
test('Kho: trang mới mà sw v.114 còn điều khiển → không bỏ bản trùng trong pik-v2 (sw cũ không đọc kho)',async()=>{
  const w=world();w.installSw(SW_V114);await w.activate();
  const v1=w.deploy(1,F1);await w.viaSw('/',{},'navigate');for(const p of Object.keys(F1))await w.viaSw(p);
  const k=await w.launch(v1);
  assert.equal(k.trang_thai,'san-sang');
  const rt=[...w.store.get('pik-v2').keys()].map(u=>u.replace(ORIGIN+'/',''));for(const p of Object.keys(F1))assert.ok(rt.includes(p),'pik-v2 giữ '+p);
  w.W.up=false;assert.equal(await w.body('su.glb'),'su-1');
});
test('Kho: quay lui, trang v.114 chạy cùng sw mới (kho đã tắt) trong lúc chuyển giao → vẫn lưu và sẵn sàng',async()=>{
  const w=world();w.installSw(SRC);await w.activate();
  const v1=w.deploy(1,F1);await w.launch(v1);await w.launch(v1);
  w.deploy(1,{...F1,__kho:false});await w.launch(v1);assert.equal(w.ptr().tat,true);
  // máy chủ về v.114 với một tệp khác; sw mới vẫn điều khiển, trang là v.114
  w.deploy(1,{...F1,'core.js':'core-114'});
  const old=await w.launch(v1,{src:fs.readFileSync(new URL('./mau/ngoai-tuyen-v114.js',import.meta.url),'utf8')});
  assert.equal(old.trang_thai,'san-sang');
  w.W.up=false;assert.equal(await w.body('core.js'),'core-114');
});


// ---- Hồi quy theo kiểm độc lập của Codex (#115 tại 0a7601e)
async function v1World(){const w=world();w.installSw(SRC);await w.activate();const v1=w.deploy(1,F1);await w.launch(v1);await w.launch(v1);return {w,v1,id1:w.ptr().id,tep1:w.kho().tep}}
async function giuBan1(w,why){ // con trỏ, nội dung kho và bản cũ khi mất mạng
  assert.equal(w.ptr().id,w._id1,why+': con trỏ đứng yên');
  const off=await offlineView(w);
  assert.match(off['/'],/v\.1/,why);for(const [p,b] of Object.entries(F1))assert.equal(off[p],b,why+': '+p);
}
test('Codex 1: HTML v3 đi cùng danh sách và tài nguyên v2 → không chuyển, không lưu HTML lạ, bản cũ chạy offline',async()=>{
  const {w,id1}=await v1World();w._id1=id1;
  const v2=w.deploy(2,F2);const v3=w.build(3,F2);w.W.files.set('/',v3.get('/'));
  const k=await w.launch(v2);
  assert.equal(k.trang_thai,'loi');
  const html3=bam(v3.get('/').body);
  assert.ok(![...w.store.get('kho-pik-tep').keys()].some(u=>u.endsWith('/'+html3)),'không lưu HTML v3');
  await giuBan1(w,'HTML v3');
});
test('Codex 2 + danh sách hỏng: rỗng, thiếu trang chính, trùng, mã băm sai dạng, đường dẫn lạ, bị cắt → không ghi, không chuyển, không dọn',async()=>{
  const good=JSON.parse(world().build(2,F2).get('/tai-nguyen.json').body);
  const cut=good.tep.slice(0,-1);
  const bad={
    rong:{tep:[]},
    rong_du:{tep:[],so_tep:0,bam_ds:bamDs([])},
    thieu_trang:(t=>({tep:t,so_tep:t.length,bam_ds:bamDs(t)}))(good.tep.filter(e=>e[0]!=='./')),
    trung:(t=>({tep:t,so_tep:t.length,bam_ds:bamDs(t)}))([...good.tep,good.tep[1]]),
    bam_sai:(t=>({tep:t,so_tep:t.length,bam_ds:bamDs(t)}))(good.tep.map((e,i)=>i===1?[e[0],e[1],'XYZ']:e)),
    duong_dan:(t=>({tep:t,so_tep:t.length,bam_ds:bamDs(t)}))([...good.tep,['../ngoai.js',1,'0123456789abcdef']]),
    api:(t=>({tep:t,so_tep:t.length,bam_ds:bamDs(t)}))([...good.tep,['api/ice',1,'0123456789abcdef']]),
    bi_cat:{...good,tep:cut},
    sai_bam_ds:{...good,tep:cut,so_tep:cut.length},
  };
  for(const [ten,list] of Object.entries(bad)){
    const {w,id1,tep1}=await v1World();w._id1=id1;
    const v2=w.deploy(2,{...F2,__list:list});
    const k=await w.launch(v2);
    assert.equal(k.trang_thai,'loi',ten);
    assert.equal(w.kho().tep,tep1,ten+': kho giữ nguyên');
    assert.equal(w.kho().ban.filter(u=>u.startsWith('/__kho/ban/')).length,1,ten+': không ghi bảng mới');
    await giuBan1(w,ten);
  }
});
for(const [ten,extra] of [['Cache-Control: private',{'cache-control':'private'}],['Cache-Control: no-store',{'cache-control':'no-store'}],['Vary: *',{vary:'*'}],
  ['Cache-Control: private, max-age=60',{'cache-control':'max-age=60, private'}]])
test(`Codex 3–5: core.js đúng mã băm nhưng có ${ten} → không vào kho, không chuyển, bản cũ chạy offline`,async()=>{
  const {w,id1}=await v1World();w._id1=id1;
  const v2=w.deploy(2,F2);w.W.files.get('/core.js').extra=extra;
  const k=await w.launch(v2);
  assert.equal(k.trang_thai,'loi',ten);
  assert.ok(![...w.store.get('kho-pik-tep').keys()].some(u=>u.endsWith('/'+bam('core-2'))),ten+': core.js v2 không vào kho');
  await giuBan1(w,ten);
});
test('Header cấm: trang chính no-store, và tệp chép từ pik-v2 mang private → không lưu vào kho',async()=>{
  {const {w,id1}=await v1World();w._id1=id1;const v2=w.deploy(2,F2);w.W.files.get('/').extra={'cache-control':'no-store'};
   assert.equal((await w.launch(v2)).trang_thai,'loi');await giuBan1(w,'trang no-store')}
  {const w=world();w.installSw(SW_V114);await w.activate();const v1=w.deploy(1,F1);
   // bản ghi cũ trong pik-v2 mang private (giả bản lưu từ trước); máy chủ không còn trả core.js
   const rt=await w.caches.open('pik-v2');const r=new Response('core-1',{headers:{'cache-control':'private','content-type':'text/javascript'}});Object.defineProperty(r,'url',{value:ORIGIN+'/core.js'});
   await rt.put(ORIGIN+'/core.js',r);w.W.files.delete('/core.js');
   w.installSw(SRC);await w.activate();
   const k=await w.launch(v1);
   assert.notEqual(k.trang_thai,'san-sang');assert.equal(w.ptr(),null,'không chuyển con trỏ');
   assert.ok(!w.store.has('kho-pik-tep')||![...w.store.get('kho-pik-tep').keys()].some(u=>u.endsWith('/'+bam('core-1'))))}
});
const F3={...F2,'core.js':'core-3','moon.glb':'moon-3'};
// tab a chuẩn bị bản 2, tab b chuẩn bị bản 3 (máy chủ triển khai giữa hai lần lấy danh sách). gate: giữ tab ở trước các tệp nội dung.
// thả ra thì tab thấy đúng bản máy chủ đang phục vụ (tabFiles chỉ là bản tab thấy lúc đầu)
function chan(w,tab){let mo;const p=new Promise(r=>mo=r);w.W.gate[tab]=path=>/^\/(tai-nguyen\.json)?$/.test(path)?null:p;return ()=>{w.W.gate[tab]=null;delete w.W.tabFiles[tab];mo()}}
for(const locks of [false,true])test(`Hai tab khác phiên bản (${locks?'có':'không có'} Web Locks): xen kẽ ghi, chuyển con trỏ, dọn, đóng tab → không xóa bản đang dùng hay đang chuẩn bị`,async()=>{
  // S1: a thấy bản 2 rồi dừng giữa chừng; máy chủ đã là bản 3; b (bản 3) làm xong, chuyển, dọn; a làm tiếp
  //     → a nhận nội dung bản 3 (sai mã băm bản 2) nên không chuyển; con trỏ ở bản 3, nội dung bản 3 còn đủ
  {const {w,id1}=await v1World();w.deploy(3,F3);w.W.tabFiles.a=w.build(2,F2);
   const tha=chan(w,'a');const a=w.page('PIK! v.2',{locks,tab:'a'});a.load();await new Promise(r=>setTimeout(r,80));
   const b=w.page('PIK! v.3',{locks,tab:'b'});b.load();
   if(!locks){assert.equal((await w.settle(b)).trang_thai,'san-sang');const id3=w.ptr().id;assert.notEqual(id3,id1);
     tha();await w.settle(a);assert.equal(w.ptr().id,id3,'không chuyển lùi về bản 2');}
   else{tha();await w.settle(a);await w.settle(b)}
   const off=await offlineView(w);assert.match(off['/'],/v\.3/);assert.equal(off['core.js'],'core-3');assert.equal(off['moon.glb'],'moon-3');assert.equal(off['su.glb'],'su-2');}
  // S2: b thấy bản 3 sớm (máy chủ còn bản 2) rồi dừng giữa chừng; a (bản 2) làm xong, chuyển, dọn; máy chủ lên bản 3; b làm tiếp
  //     → nội dung b đã chuẩn bị không bị dọn (không khóa); b chuyển sang bản 3
  {const {w}=await v1World();w.deploy(2,F2);w.W.tabFiles.b=w.build(3,F3);
   const thb=chan(w,'b');const b=w.page('PIK! v.3',{locks,tab:'b'});b.load();await new Promise(r=>setTimeout(r,80));
   const a=w.page('PIK! v.2',{locks,tab:'a'});a.load();
   if(!locks){assert.equal((await w.settle(a)).trang_thai,'san-sang');
     assert.ok(w.kho().ban.filter(u=>u.startsWith('/__kho/ban/')).length>=2,'bảng bản 3 đang chuẩn bị không bị xóa');}
   w.deploy(3,F3);thb();assert.equal((await w.settle(b)).trang_thai,'san-sang');if(locks)await w.settle(a);
   const off=await offlineView(w);assert.match(off['/'],/v\.3/);assert.equal(off['core.js'],'core-3');assert.equal(off['su.glb'],'su-2');}
  // S3: a (bản 2) đóng giữa chừng; b (bản 3) làm xong → bản 3 đủ, offline đúng
  {const {w}=await v1World();w.W.tabFiles.a=w.build(2,F2);w.deploy(3,F3);
   chan(w,'a');const a=w.page('PIK! v.2',{locks,tab:'a'});a.load();await new Promise(r=>setTimeout(r,80));a.close();
   const k=await w.launch('PIK! v.3');assert.equal(k.trang_thai,'san-sang');
   const off=await offlineView(w);assert.match(off['/'],/v\.3/);assert.equal(off['core.js'],'core-3');}
});
// S4 (Codex, kiểm 62eb838): tab A liệt kê bảng rồi dừng; tab B tạo bản 3 và chuyển con trỏ; A chạy tiếp không được xóa nội dung bản 3.
test('S4: old cleanup resumes after new commit',{timeout:5000},async()=>{
  const {w}=await v1World();
  let resume,pause;
  const held=new Promise(r=>resume=r),entered=new Promise(r=>pause=r);
  const open=w.caches.open;
  w.caches.open=async name=>{
    const c=await open(name),keys=c.keys;
    if(name==='kho-pik-ban')c.keys=async()=>{
      const snapshot=await keys();
      if(pause){pause();pause=null;await held}
      return snapshot;
    };
    return c;
  };
  w.deploy(2,F2);
  const a=w.page('PIK! v.2',{locks:false,tab:'a'});a.load();
  await Promise.race([entered,w.settle(a)]);
  w.deploy(3,F3);
  const b=w.page('PIK! v.3',{locks:false,tab:'b'});b.load();
  assert.equal((await w.settle(b)).trang_thai,'san-sang');
  const id=w.ptr().id;
  assert.equal((await offlineView(w))['core.js'],'core-3');
  resume();await w.settle(a);
  const off=await offlineView(w);
  assert.equal(w.ptr().id,id);
  assert.equal(off['core.js'],'core-3');assert.equal(off['moon.glb'],'moon-3');assert.match(off['/'],/v\.3/);
});
test('Dọn kho: không có Web Locks thì không xóa gì (kho và pik-v2); có Web Locks thì dọn bản cũ và bản trùng',async()=>{
  for(const locks of [false,true]){
    const w=world();w.installSw(SRC);await w.activate();
    const v1=w.deploy(1,F1);(await w.launch(v1,{locks})).page.close();(await w.launch(v1,{locks})).page.close();
    w.W.tua+=61000;const v2=w.deploy(2,F2);(await w.launch(v2,{locks})).page.close();w.W.tua+=61000;await w.launch(v2,{locks});
    const ban=w.kho().ban.filter(u=>u.startsWith('/__kho/ban/')).length,rt=[...w.store.get('pik-v2').keys()].length;
    if(locks){assert.equal(ban,1);assert.equal(w.kho().tep,6);assert.ok(rt<=2)}
    else{assert.equal(ban,2,'giữ bảng bản 1');assert.equal(w.kho().tep,10,'giữ nội dung riêng của bản 1 (6 tệp bản 1 + 3 tệp đổi và trang chính bản 2)');assert.ok(rt>=6,'giữ bản trùng trong pik-v2')}
    const off=await offlineView(w);assert.match(off['/'],/v\.2/);assert.equal(off['core.js'],'core-2');
  }
});

// ==== Đợt B: ghim phiên bản theo từng trang (Issue #117) ==========================================================
// trang A mở khi kho ở bản 1 (ghim bản 1); trả về {w, A}
async function ghimV1({locks=true}={}){
  const w=world();w.installSw(SRC);await w.activate();
  const v1=w.deploy(1,F1);(await w.launch(v1,{locks})).page.close();
  const A=(await w.launch(v1,{locks})).page;
  assert.match(A.html,/v\.1/);
  w.W.reloads.length=0; // lần cài đầu (trang chưa ghim) đã tải lại một lần sau khi kho đủ: xem B8
  return {w,A,v1};
}
// một tab khác cập nhật kho lên bản 2 (mở trang: vẫn bản 1, chuẩn bị bản 2, chuyển con trỏ), rồi đóng
async function capNhat(w,v,files,o={}){const vv=w.deploy(v,files);const k=await w.launch(vv,o);k.page.close();return k}
test('Ghim B1: có mạng, máy chủ lên bản 2 → trang đang mở vẫn nhận tệp bản 1, kể cả tệp tải muộn',async()=>{
  const {w,A}=await ghimV1();
  w.deploy(2,F2);
  assert.equal(await A.get('core.js'),'core-1');assert.equal(await A.get('su.glb'),'su-1');assert.equal(await A.get('san/a.webp'),'san-1');
  w.W.net.length=0;await A.get('core.js');assert.deepEqual(w.W.net,[],'không hỏi mạng');
});
test('Ghim B2: hai tab hai bản cùng lúc, có mạng và mất mạng',async()=>{
  const {w,A}=await ghimV1();
  await capNhat(w,2,F2);
  const B=(await w.launch('PIK! v.2')).page; // mở sau khi con trỏ đã sang bản 2
  assert.match(B.html,/v\.2/);
  for(const up of [true,false]){
    w.W.up=up;
    assert.equal(await A.get('core.js'),'core-1',up?'có mạng':'mất mạng');assert.equal(await A.get('su.glb'),'su-1');
    assert.equal(await B.get('core.js'),'core-2');assert.equal(await B.get('su.glb'),'su-2');
    assert.equal(await A.get('moon.glb'),'moon-1');assert.equal(await B.get('moon.glb'),'moon-1'); // tệp chung
  }
});
test('Ghim B3: triển khai mới giữa trận → không tải lại giữa trận, tệp tải muộn vẫn bản cũ; về trang chủ mới tải lại',async()=>{
  const {w,A}=await ghimV1();
  A.inMatch(true);w.deploy(2,F2);
  A.load(); // ngoai-tuyen.js của A chạy lại (ví dụ có mạng lại): thấy bản 2 nhưng đang trong trận
  await new Promise(r=>setTimeout(r,300));
  assert.equal(A.nt().ly_do,'tam-dung');assert.deepEqual(w.W.reloads,[],'không tải lại giữa trận');
  assert.equal(await A.get('su.glb'),'su-1');assert.equal(await A.get('core.js'),'core-1');
  A.inMatch(false);await w.settle(A);await new Promise(r=>setTimeout(r,50));
  assert.equal(A.nt().trang_thai,'san-sang');assert.deepEqual(w.W.reloads,[A.id],'về trang chủ: tải lại một lần');
  const A2=(await w.launch('PIK! v.2')).page;assert.match(A2.html,/v\.2/);assert.equal(await A2.get('core.js'),'core-2');
});
test('Ghim B4: mạng chập chờn → trang đã ghim luôn nhận đúng bản của mình',async()=>{
  const {w,A}=await ghimV1();w.deploy(2,F2);
  const seen=new Set();for(let i=0;i<10;i++){w.W.up=i%2===0;seen.add(await A.get('core.js'));seen.add(await A.get('su.glb'))}
  assert.deepEqual([...seen].sort(),['core-1','su-1']);
});
test('Ghim B5: worker khởi động lại (mất bộ nhớ tạm) → ghim đọc lại từ kho, vẫn đúng bản',async()=>{
  const {w,A}=await ghimV1();await capNhat(w,2,F2);
  w.installSw(SRC); // worker mới: ghimMemo, banMemo rỗng
  assert.equal(await A.get('core.js'),'core-1');assert.equal(await A.get('su.glb'),'su-1');
  const B=(await w.launch('PIK! v.2')).page;assert.equal(await B.get('core.js'),'core-2');
});
test('Ghim B6: còn tab ghim bản 1 thì dọn kho không xóa bản 1; đóng tab rồi dọn thì xóa',async()=>{
  const {w,A}=await ghimV1();await capNhat(w,2,F2);
  w.W.tua+=61000;await w.launch('PIK! v.2'); // dọn với A vẫn mở
  assert.equal(await A.get('core.js'),'core-1','bản 1 còn cho A');
  assert.ok(w.kho().ban.filter(u=>u.startsWith('/__kho/ban/')).length>=2);
  A.close();w.W.tua+=61000;(await w.launch('PIK! v.2')).page.close();
  assert.equal(w.kho().ban.filter(u=>u.startsWith('/__kho/ban/')).length,1,'A đóng: bỏ bảng bản 1');
  assert.ok(![...w.store.get('kho-pik-tep').keys()].some(u=>u.endsWith('/'+bam('core-1'))),'bỏ nội dung riêng của bản 1');
});
test('Ghim B7: khôi phục từ bfcache → ghim lại; bản đã bị dọn thì tải lại khi ở trang chủ',async()=>{
  // bản 1 còn: ghim lại được, không tải lại
  {const {w,A}=await ghimV1();A.load();await w.settle(A);
   w.live.delete(A.id);w.W.tua+=61000;await w.viaSw('x',{}).catch(()=>{}); // A nằm trong bfcache: không còn trong clients
   await capNhat(w,2,F2);                                                   // tab cập nhật cũng ghim bản 1 tới khi tải lại
   w.W.tua+=61000;(await w.launch('PIK! v.2')).page.close();               // dọn: không còn tab nào ghim bản 1 → xóa
   assert.equal(w.kho().ban.filter(u=>u.startsWith('/__kho/ban/')).length,1);
   w.W.reloads.length=0;
   w.live.add(A.id);A.pageshow();await new Promise(r=>setTimeout(r,50));
   assert.deepEqual(w.W.reloads,[A.id],'bản 1 đã bị dọn: tải lại để sang bản 2');}
  {const {w,A}=await ghimV1();A.load();await w.settle(A);
   w.live.delete(A.id);w.W.tua+=61000;
   await w.viaSw('/',{},'navigate',{resultingClientId:'khac'});const P=w.page('PIK! v.1',{id:'khac'});P.load();await w.settle(P); // dọn không có bản mới
   w.live.add(A.id);A.pageshow();await new Promise(r=>setTimeout(r,50));
   assert.deepEqual(w.W.reloads,[],'bản 1 còn: ghim lại, không tải lại');assert.equal(await A.get('core.js'),'core-1');}
});
test('Ghim B8: lần đầu chưa đủ kho → trang không ghim (mạng trước); tải đủ thì tải lại một lần ở trang chủ rồi thôi',async()=>{
  const w=world();w.installSw(SRC);await w.activate();
  const v1=w.deploy(1,F1);const k=await w.launch(v1);await new Promise(r=>setTimeout(r,50));
  assert.equal(k.trang_thai,'san-sang');assert.deepEqual(w.W.reloads,[k.page.id]);
  k.page.load();await w.settle(k.page);await new Promise(r=>setTimeout(r,50));
  assert.deepEqual(w.W.reloads,[k.page.id],'cùng trang không tải lại lần nữa');
});
test('Ghim B9: cập nhật lỗi hay thiếu dung lượng → con trỏ đứng yên, trang ghim bản 1 không tải lại',async()=>{
  for(const loi of ['quota','sai']){
    const {w,A}=await ghimV1();const v2=w.deploy(2,F2);
    if(loi==='quota')w.W.quota=(u,n)=>n==='kho-pik-tep';else w.W.files.get('/su.glb').body='hong';
    A.load();await w.settle(A);
    assert.equal(A.nt().trang_thai,'loi',loi);assert.deepEqual(w.W.reloads,[],loi);assert.equal(await A.get('core.js'),'core-1',loi);
  }
});
test('Ghim B10: quay lui "kho": false → bỏ qua ghim, mạng trước như v.114',async()=>{
  const {w,A}=await ghimV1();
  w.deploy(1,{...F1,__kho:false});(await w.launch('PIK! v.1')).page.close();
  assert.equal(w.ptr().tat,true);
  w.W.files.get('/core.js').body='core-moi';
  assert.equal(await A.get('core.js'),'core-moi','kho tắt: không trả từ kho');
  const B=await w.openPage();assert.match(B.html,/v\.1/);w.W.net.length=0;await B.get('su.glb');assert.deepEqual(w.W.net,['/su.glb']);
});
test('Ghim B11: không có Web Locks → không dọn gì, tab ghim bản cũ luôn còn nội dung',async()=>{
  const {w,A}=await ghimV1({locks:false});await capNhat(w,2,F2,{locks:false});
  A.close();w.W.tua+=61000;(await w.launch('PIK! v.2',{locks:false})).page.close();
  assert.equal(w.kho().ban.filter(u=>u.startsWith('/__kho/ban/')).length,2,'không dọn');
});
test('Ghim B12: tab khác đã chuyển con trỏ → tab đang ghim bản cũ biết khi được xem lại, chỉ tải lại khi ở trang chủ',async()=>{
  const {w,A}=await ghimV1();A.load();await w.settle(A);w.W.reloads.length=0;
  await capNhat(w,2,F2);w.W.reloads.length=0; // tab cập nhật tự tải lại (B3); xét riêng A
  A.inMatch(true);A.visible();await new Promise(r=>setTimeout(r,60));
  assert.deepEqual(w.W.reloads,[],'đang trong trận: chưa tải lại');assert.equal(await A.get('core.js'),'core-1');
  A.inMatch(false);await new Promise(r=>setTimeout(r,60));
  assert.deepEqual(w.W.reloads,[A.id]);
});

// ==== Kiểm cuối Codex 9078d14 (PR #120): C1–C4, nguyên văn ===========================================================
test('C1 no resultingClientId: use network for both',async()=>{
 const {w}=await ghimV1();w.deploy(2,F2);
 const html=await (await w.viaSw('/',{},'navigate',{resultingClientId:''})).text();
 const js=await w.body('core.js');console.log('C1',html,js);
 assert.match(html,/v\.2/);assert.equal(js,'core-2');
});
test('C2 quota writing pin then worker restart',async()=>{
 const {w}=await ghimV1();w.deploy(2,F2);
 w.W.quota=(u,n)=>u.includes('/__kho/trang/');
 const b=await w.openPage();w.W.quota=()=>false;
 const before=await b.get('core.js');w.installSw(SRC);
 const after=await b.get('core.js');console.log('C2',b.html,before,after);
 assert.equal(after,before);assert.equal(after,b.html.includes('v.1')?'core-1':'core-2');
});
test('C3 missing pinned file must not return next version',async()=>{
 const {w,A}=await ghimV1();await capNhat(w,2,F2);
 const tep=await w.caches.open('kho-pik-tep');
 assert.ok(await tep.delete(ORIGIN+'/__kho/'+bam('core-1')));
 const js=await A.get('core.js').catch(()=>null);console.log('C3',A.html,js);
 assert.notEqual(js,'core-2');
});
test('C4 offline missing pinned file must not return next version',async()=>{
 const {w,A}=await ghimV1();await capNhat(w,2,F2);
 const tep=await w.caches.open('kho-pik-tep');
 assert.ok(await tep.delete(ORIGIN+'/__kho/'+bam('core-1')));
 w.W.up=false;const js=await A.get('core.js').catch(()=>null);console.log('C4',A.html,js);
 assert.notEqual(js,'core-2');
});

// ---- Claude: phục hồi sau C1–C4 (không dùng dữ liệu sai, không tải lại giữa trận)
const nBan=w=>w.kho().ban.filter(u=>u.startsWith('/__kho/ban/')).length;
const nghi=ms=>new Promise(r=>setTimeout(r,ms));
test('C1b không có resultingClientId, mất mạng → trang chính và tệp cùng lấy từ bản đang dùng của kho',async()=>{
  const {w}=await ghimV1();w.deploy(2,F2);w.W.up=false;
  const html=await (await w.viaSw('/',{},'navigate',{resultingClientId:''})).text();
  assert.match(html,/v\.1/);assert.equal(await w.body('core.js'),'core-1');
});
test('C2b ghim lại sau bfcache lỗi ghi do thiếu dung lượng → ok:false, không nhớ ghim chỉ trong RAM, trước/sau khởi động lại như nhau',async()=>{
  const {w,A}=await ghimV1();A.load();await w.settle(A);w.W.reloads.length=0;
  await (await w.caches.open('kho-pik-ban')).delete(ORIGIN+'/__kho/trang/'+A.id);w.installSw(SRC); // ghim đã mất
  w.W.quota=u=>u.includes('/__kho/trang/');A.pageshow();await nghi(60);w.W.quota=()=>false;
  assert.ok(!w.store.get('kho-pik-ban').has(ORIGIN+'/__kho/trang/'+A.id),'không có ghim');
  assert.deepEqual(w.W.reloads,[A.id],'không ghim được: tải lại ở trang chủ');
  w.deploy(2,F2);const before=await A.get('core.js');w.installSw(SRC);const after=await A.get('core.js');
  assert.equal(after,before);
});
test('C3b tệp ghim bị mất nhưng mạng vẫn phục vụ đúng mã băm → trả đúng và cất lại vào kho',async()=>{
  const {w,A}=await ghimV1();
  const tep=await w.caches.open('kho-pik-tep');await tep.delete(ORIGIN+'/__kho/'+bam('core-1'));
  assert.equal(await A.get('core.js'),'core-1');
  assert.ok(w.store.get('kho-pik-tep').has(ORIGIN+'/__kho/'+bam('core-1')),'đã cất lại');
  w.W.up=false;assert.equal(await A.get('core.js'),'core-1');
});
test('C3c tệp ghim bị mất, bản ghim là bản đang dùng, mạng đã sang bản khác → 503, trang chạy lại bước kiểm; không tải lại',async()=>{
  const {w,A}=await ghimV1();A.load();await w.settle(A);w.W.reloads.length=0;
  w.deploy(2,F2); // máy chủ đã sang bản 2 nhưng kho vẫn bản 1
  const tep=await w.caches.open('kho-pik-tep');await tep.delete(ORIGIN+'/__kho/'+bam('core-1'));
  A.inMatch(true);
  assert.equal(await A.get('core.js'),'(503)','không trả core-2');
  await nghi(30);await w.settle(A);
  assert.deepEqual(w.W.reloads,[],'không tải lại giữa trận');
  assert.equal(await A.get('su.glb'),'su-1');assert.notEqual(await A.get('core.js'),'core-2');
});
test('C3d tệp ghim bị mất, bản ghim là bản đang dùng, máy chủ vẫn bản đó → trang tải bù vào kho, hết lỗi',async()=>{
  const {w,A}=await ghimV1();A.load();await w.settle(A);w.W.reloads.length=0;
  const tep=await w.caches.open('kho-pik-tep');await tep.delete(ORIGIN+'/__kho/'+bam('su-1'));
  w.W.up=false;assert.equal(await A.get('su.glb'),'(503)','mất mạng: không có đúng bản thì báo lỗi');
  w.W.up=true;await nghi(30);await w.settle(A);
  assert.ok(w.store.get('kho-pik-tep').has(ORIGIN+'/__kho/'+bam('su-1')),'đã tải bù');
  w.W.up=false;assert.equal(await A.get('su.glb'),'su-1');assert.deepEqual(w.W.reloads,[]);
});
test('C4b tệp của bản ghim cũ bị mất → 503 giữa trận, không tải lại; về trang chủ mới chuyển sang bản đang dùng',async()=>{
  for(const up of [true,false]){
    const {w,A}=await ghimV1();A.load();await w.settle(A);
    await capNhat(w,2,F2);w.W.reloads.length=0;A.inMatch(true);
    const tep=await w.caches.open('kho-pik-tep');await tep.delete(ORIGIN+'/__kho/'+bam('core-1'));
    w.W.up=up;assert.equal(await A.get('core.js'),'(503)');await nghi(60);
    assert.deepEqual(w.W.reloads,[],'giữa trận');
    A.inMatch(false);await nghi(60);assert.deepEqual(w.W.reloads,[A.id],'trang chủ: tải lại một lần');
    const A2=await w.openPage();assert.match(A2.html,/v\.2/);assert.equal(await A2.get('core.js'),'core-2');
  }
});
test('C5 bfcache: bảng bản ghim đã bị dọn, trang quay lại giữa trận → không nhận bản mới, về trang chủ mới tải lại',async()=>{
  for(const up of [true,false]){
    const {w,A}=await ghimV1();A.load();await w.settle(A);
    A.inMatch(true);w.live.delete(A.id);w.W.tua+=61000;          // A vào bfcache giữa trận
    await capNhat(w,2,F2);w.W.tua+=61000;(await w.launch('PIK! v.2')).page.close(); // dọn: bỏ ghim A, xóa bản 1
    w.W.tua+=61000;(await w.launch('PIK! v.2')).page.close();
    assert.equal(nBan(w),1,'bản 1 đã bị dọn');w.W.reloads.length=0;
    w.live.add(A.id);A.pageshow();w.W.up=up;
    for(const p of ['core.js','su.glb','san/a.webp'])assert.equal(await A.get(p),'(503)',p+(up?' có mạng':' mất mạng'));
    await nghi(60);assert.deepEqual(w.W.reloads,[],'giữa trận: không tải lại');
    A.inMatch(false);await nghi(60);assert.deepEqual(w.W.reloads,[A.id]);
  }
});
test('C5b bfcache: ghim đã thành "bỏ" nhưng bảng còn → trang quay lại vẫn nhận bản của mình và được ghim lại',async()=>{
  const {w,A}=await ghimV1();A.load();await w.settle(A);
  await capNhat(w,2,F2);w.live.delete(A.id);w.W.tua+=61000;
  await w.viaSw('/',{},'navigate',{resultingClientId:'khac'});const P=w.page('PIK! v.2',{id:'khac'});
  await new Promise(r=>{P.load();r()});await w.settle(P);P.close();          // dọn chạy khi A vắng: ghim A thành "bỏ"
  const g=JSON.parse(new TextDecoder().decode(w.store.get('kho-pik-ban').get(ORIGIN+'/__kho/trang/'+A.id).body));
  w.live.add(A.id);
  if(nBan(w)===2){assert.equal(g.bo,true);assert.equal(await A.get('core.js'),'core-1');
    const g2=JSON.parse(new TextDecoder().decode(w.store.get('kho-pik-ban').get(ORIGIN+'/__kho/trang/'+A.id).body));
    assert.ok(!g2.bo,'đã ghim lại')}
  else assert.notEqual(await A.get('core.js'),'core-2');
});
test('C6 ghim "bỏ" không giữ bản khi dọn và bị xóa sau 24 giờ',async()=>{
  const {w,A}=await ghimV1();A.close();
  await capNhat(w,2,F2);
  for(let i=0;i<2;i++){w.W.tua+=61000;(await w.launch('PIK! v.2')).page.close()}
  assert.equal(nBan(w),1);
  const k=ORIGIN+'/__kho/trang/'+A.id;assert.ok(w.store.get('kho-pik-ban').has(k),'còn ghim bỏ');
  w.W.tua+=86400000+1000;(await w.launch('PIK! v.2')).page.close();
  assert.ok(!w.store.get('kho-pik-ban').has(k),'quá 24 giờ: xóa');
});

// ---- H3 (FIX-197): tải sân từng phần, mặc định tắt
const SAN3={'core.js':'core-1','moon.glb':'moon-1',...Object.fromEntries(['cong-vien','cipu','hall'].flatMap(x=>['back-doc.webp','back-doc-dong.png','back-ngang.webp'].map(y=>[`san/${x}-${y}`,`${x}-${y}-1`])))};
const chonSan=(w,san)=>san?w.W.ls.set('pik_san_goi',JSON.stringify({che:'chon',san})):w.W.ls.delete('pik_san_goi');
const NEW_SW=fs.readFileSync(new URL('sw.js',SITE),'utf8');
test('H3: không bật thì tải đủ mọi sân như cũ, bảng không có tệp được phép thiếu',async()=>{
  const w=world();w.installSw(NEW_SW);w.deploy(1,SAN3);const k=await w.launch();assert.equal(k.trang_thai,'san-sang');assert.equal(w.kho().tep,12);
  assert.ok([...w.store.get('kho-pik-ban').entries()].filter(([u])=>u.includes('/ban/')).every(([,e])=>JSON.parse(new TextDecoder().decode(e.body)).tuy.length===0));
});
test('H3: cài mới, chọn một sân → chỉ tải sân đó và Công viên; sẵn sàng; sân chưa tải: có mạng tải đúng bản rồi giữ lại, mất mạng 503 mà không báo hỏng',async()=>{
  const w=world();w.installSw(NEW_SW);w.deploy(1,SAN3);chonSan(w,['cipu']);let k=await w.launch();
  assert.equal(k.trang_thai,'san-sang');assert.equal(k.tong,9);assert.equal(w.W.net.filter(x=>/hall/.test(x)).length,0);
  assert.equal(k.san.map(x=>x.ten+':'+x.co).join(),'cong-vien:true,cipu:true,hall:false');
  const p=await w.openPage();p.load();k=await w.settle(p);assert.equal(k.trang_thai,'san-sang');
  w.W.up=false;assert.equal(await p.get('san/hall-back-doc.webp'),'(503)');assert.equal(await p.get('san/cipu-back-doc.webp'),'cipu-back-doc.webp-1');assert.equal(await p.get('moon.glb'),'moon-1');
  w.W.up=true;assert.equal(await p.get('san/hall-back-doc.webp'),'hall-back-doc.webp-1');w.W.up=false;assert.equal(await p.get('san/hall-back-doc.webp'),'hall-back-doc.webp-1');
  assert.equal(w.W.reloads.length<=1,true);
});
test('H3: tải thêm sân, rồi tải tất cả; quay về chế độ đủ sân',async()=>{
  const w=world();w.installSw(NEW_SW);w.deploy(1,SAN3);chonSan(w,[]);let k=await w.launch();assert.equal(k.tong,6);
  chonSan(w,['hall']);k=await w.launch();assert.equal(k.trang_thai,'san-sang');assert.equal(k.san.filter(x=>x.co).length,2);
  chonSan(w,null);w.W.net.length=0;k=await w.launch();assert.equal(k.san.filter(x=>x.co).length,3);assert.equal(w.W.net.filter(x=>/san\//.test(x)).length,3,'chỉ tải sân còn thiếu');
});
test('H3: cập nhật bản mới giữ sân đã tải; tệp bắt buộc thiếu thì không chuyển bản',async()=>{
  const w=world();w.installSw(NEW_SW);w.deploy(1,SAN3);let k=await w.launch();assert.equal(k.trang_thai,'san-sang');
  chonSan(w,[]);w.deploy(2,{...SAN3,'core.js':'core-2','san/hall-back-doc.webp':'hall-2'});k=await w.launch();
  assert.equal(k.san.filter(x=>x.co).length,3,'sân đã có trọn ở bản cũ được cập nhật theo');const cu=w.ptr().id;
  w.deploy(3,{...SAN3,'core.js':'core-3'});w.W.files.delete('/core.js');k=await w.launch();assert.equal(k.trang_thai,'loi');assert.equal(w.ptr().id,cu);
});
test('H3: hết chỗ, mất mạng giữa lúc tải, mở lại thì làm tiếp; dữ liệu chọn hỏng thì coi như đủ sân',async()=>{
  const w=world();w.installSw(NEW_SW);w.deploy(1,SAN3);chonSan(w,['cipu']);w.W.quota=u=>false;w.W.dropAfter=6;let k=await w.launch();assert.notEqual(k.trang_thai,'san-sang');assert.equal(w.ptr(),null);
  w.W.dropAfter=Infinity;w.W.quota=(u,n)=>n==='kho-pik-tep'&&w.kho().tep>=7;k=await w.launch();assert.equal(k.ly_do,'thieu-dung-luong');assert.equal(w.ptr(),null);
  w.W.quota=()=>false;k=await w.launch();assert.equal(k.trang_thai,'san-sang');assert.equal(k.tong,9);
  w.W.ls.set('pik_san_goi','{hỏng');k=await w.launch();assert.equal(k.tong,12);
});
test('H3: hai tab, tab bản cũ còn mở vẫn nhận đúng tranh của bản mình',async()=>{
  const w=world();w.installSw(NEW_SW);w.deploy(1,SAN3);chonSan(w,['cipu']);await w.launch();const a=await w.openPage();a.load();await w.settle(a);a.inMatch(true);
  w.deploy(2,{...SAN3,'san/cipu-back-doc.webp':'cipu-2'});const b=await w.launch();assert.equal(b.trang_thai,'san-sang');
  assert.equal(await a.get('san/cipu-back-doc.webp'),'cipu-back-doc.webp-1');const c=await w.openPage();assert.equal(await c.get('san/cipu-back-doc.webp'),'cipu-2');
  assert.equal(await a.get('san/hall-back-doc.webp'),'hall-back-doc.webp-1');
});

function taiGD1(connection){
 const ctx={N:{connection},Promise};
 vm.runInNewContext(NTJS.slice(NTJS.indexOf('function pool('),NTJS.indexOf('function each(')),ctx);
 return ctx;
}
test('Tải nền: mạng di động cần đồng ý, tiết kiệm và 2G luôn dừng',()=>{
 const c={type:'cellular'},x=taiGD1(c);
 assert.equal(x.blocked(),'di-dong');x.allowMobile=true;assert.equal(x.blocked(),'');
 c.saveData=true;assert.equal(x.blocked(),'tiet-kiem');
 c.saveData=false;c.effectiveType='slow-2g';assert.equal(x.blocked(),'tiet-kiem');
 assert.equal(x.lanes(c),2);assert.equal(x.lanes({type:'wifi'}),6);
 assert.equal(x.lanes({effectiveType:'4g'}),4);assert.equal(x.lanes(),2);
});
test('Tải nền: giới hạn đồng thời, không trùng và chờ luồng còn lại khi lỗi',async()=>{
 const {pool}=taiGD1();let active=0,peak=0;const seen=[];
 await pool(Array.from({length:25},(_,i)=>i),async i=>{
  seen.push(i);peak=Math.max(peak,++active);await new Promise(r=>setImmediate(r));active--;
 },4);
 assert.equal(peak,4);assert.equal(new Set(seen).size,25);assert.equal(seen.length,25);
 const done=[];
 await assert.rejects(pool([1,2,3],async i=>{
  if(i===1)throw Error('stop');await new Promise(r=>setImmediate(r));done.push(i);
 },2),/stop/);assert.deepEqual(done,[2]);
});
test('Sảnh: giới hạn dung lượng gốc trang và kiểm đường dẫn nạp sớm',()=>{
 const html=fs.readFileSync(new URL('index.html',SITE),'utf8');
 assert.ok(Buffer.byteLength(html)<800000);
 const links=[...html.matchAll(/rel="modulepreload" href="([^"]+)"/g)];
 assert.ok(links.length>0&&links.length<=8);
 assert.ok(links.reduce((n,m)=>n+fs.statSync(new URL(m[1],SITE)).size,0)<900000);
});

test('Sảnh: phông bên ngoài không chặn hiển thị, nạp trước đúng mã ảnh đại diện',()=>{
 const html=fs.readFileSync(new URL('index.html',SITE),'utf8');
 assert.match(html,/<link href="https:\/\/fonts[.]googleapis[.]com[^>]+media="print" onload="this.media='all'"/);
 assert.ok(html.includes('<link rel="preload" as="script" href="avatar-art.js">'));
 assert.ok(html.includes('<script defer src="avatar-art.js"></script>'));
});
test('Kho: tiến độ cuối khớp cả byte lẫn số tệp khi chọn sân',async()=>{
 const w=world();w.installSw(NEW_SW);w.deploy(1,SAN3);chonSan(w,['cipu']);
 const k=await w.launch();assert.equal(k.tong,9);assert.equal(k.xong,k.tong);
 assert.equal(k.byte_xong,k.byte_tong);assert.equal(k.can_them,0);
 assert.equal(k.san.filter(x=>x.co).length,2);
});
