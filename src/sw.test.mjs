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
    return {
      async put(req,res){
        ctl.puts++;
        const err=ctl.fail(req.url,name);
        if(err){if(ctl.nonAtomic)m.delete(req.url);throw err}
        m.delete(req.url);m.set(req.url,res);
      },
      async delete(req){return m.delete(typeof req==='string'?req:req.url)},
      async keys(){return [...m.keys()].map(u=>new Request(u))},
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

test('kích hoạt: chép tối đa 200 mục; ghi lỗi khi chép vẫn xóa bản cũ và claim', async()=>{
  const s=load(async()=>basic('x'));
  const v1=await s.caches.open('pik-v1');
  for(let i=0;i<250;i++)await v1.put(new Request(ORIGIN+'/f'+i+'.png'),basic('x'));
  let p;s.on.activate({waitUntil:x=>p=x});await p;
  assert.equal((await s.keys()).length,200);
  const t=load(async()=>basic('x'));
  await (await t.caches.open('pik-v1')).put(new Request(ORIGIN+'/'),basic('x'));
  t.caches.ctl.fail=(u,name)=>name==='pik-v2'?quota():null;
  let q;t.on.activate({waitUntil:x=>q=x});await q;
  assert.deepEqual(await t.caches.keys(),['pik-v2']);
});
