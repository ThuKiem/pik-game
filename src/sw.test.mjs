// Kiểm service worker (site/sw.js) trong node: dựng self, caches, fetch giả rồi bắn sự kiện fetch/activate.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const SRC=fs.readFileSync(new URL('../site/sw.js',import.meta.url),'utf8');
const ORIGIN='https://pik-game.pages.dev';

function fakeCaches(){
  const store=new Map();
  const open=async name=>{
    if(!store.has(name))store.set(name,new Map());
    const m=store.get(name);
    return {
      async put(req,res){m.set(req.url,res)},
      async delete(req){return m.delete(typeof req==='string'?req:req.url)},
      async keys(){return [...m.keys()].map(u=>new Request(u))},
      async match(req){return m.get(req.url)?.clone()},
    };
  };
  return {store,open,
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

test('kích hoạt xóa bộ nhớ của bản cũ', async()=>{
  const s=load(async()=>basic('x'));
  await (await s.caches.open('pik-v1')).put(new Request(ORIGIN+'/'),basic('cu'));
  await s.go(ORIGIN+'/a.js');
  let p;s.on.activate({waitUntil:x=>p=x});await p;
  assert.deepEqual(await s.caches.keys(),['pik-v2']);
});
