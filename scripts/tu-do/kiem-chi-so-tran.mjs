import assert from 'node:assert/strict';
import { launch, openGame, fakeServer, KEYS } from './gia-lap.mjs';
const env=await launch();
try {
 const {page,errs}=await openGame(env,fakeServer(),{uid:null,hash:'#test,1,human,mid,std,moon,truu,bot',
   init:'{const log=console.log;console.log=(...a)=>{if(a[0]==="POS")window.ready=1;log(...a)}}'});
 await page.waitForFunction(()=>window.ready,null,{timeout:30000});
 for(const me of KEYS){
  const results=await page.evaluate(async me=>{
   const {sim,items}=window.__pik;
   const run=async (fair,pk)=>{
    items.S8.fair=fair;items.S8.equip.pk=pk;items.S8.equip.kinh=pk.length?'kinh-basic':null;
    await sim({me,ai:me==='truu'?'moon':'truu',steps:2,diff:'mid',rules:'std'});
    const gear=items.dressOf();
    if(Object.keys(gear).some(k=>k.includes('kinh')))throw Error('Kính không được vẽ trên mặt');
    return {speed:items.P().speed,win:items.P().win,arm:gear['bang-basic']?.visible,leg:Object.keys(gear).filter(k=>k.startsWith('vo-basic-')&&gear[k].visible).length,trail:items.S8.vetSao}
   };
   const pk=['bang-basic','vo-basic'];
   items.S8.equip.bong='vet-sao';await run(false,[]);items.S8.equip.bong=null;
   if(!items.S8.vetSao)throw Error('Thiếu vệt bóng');
   return [await run(false,pk),await run(true,pk),await run(false,[])];
  },me);
  const [on,fair,off]=results;
  assert.ok(on.arm&&on.leg===6&&!on.trail&&!off.arm&&!off.leg&&!off.trail);
  assert.equal(fair.speed,off.speed);
  assert.equal(fair.win,off.win);
  assert.ok(Math.abs(on.speed/off.speed-1.01)<1e-6 && Math.abs(on.win/off.win-1.01)<1e-6);
  console.log(me,'OK');
 }
  const allowed=await page.evaluate(()=>{
   const {lc,mpx,svx}=window.__pik;
   return [mpx,svx].map(mode=>{
    const old=mode.on;
    try{mode.on=true;return lc.local()}finally{mode.on=old}
   });
  });
  assert.deepEqual(allowed,[false,false]);
  const server=fakeServer(),uid='thu-chi-so';
  server.give(uid,'vot-la-dua');server.give(uid,'giay-trang-tinh');
  const gear={owner:uid,byCharacter:{moon:{vot:'vot-la-dua',giay:'giay-trang-tinh',vet:'vet-lua'}}};
  const paid=await openGame(env,server,{uid,
    seed:{pik_equip:{vot:'vot-go',pk:[],cosmetics:gear}},
    init:'{const log=console.log;console.log=(...a)=>{if(a[0]==="POS")window.ready=1;log(...a)}}'});
  await paid.page.goto(env.base+'/index.html?kiem=1#test,1,human,mid,std,moon,truu,bot');
  await paid.page.waitForFunction(()=>window.ready,null,{timeout:30000});
  const pair=await paid.page.evaluate(async gear=>{
   const {sim,items}=window.__pik;
   items.S8.equip.cosmetics=gear;
   const out=[];
   for(const fair of [true,false]){
    items.S8.fair=fair;
    await sim({me:'moon',ai:'truu',diff:'mid',rules:'std',steps:1});
    const {power,speed,win}=items.P();
    out.push({power,speed,win});
   }
   return out;
  },gear);
  console.log(pair);
  for(const k of ['speed','power'])assert.ok(Math.abs(pair[1][k]/pair[0][k]-1.01)<1e-6);
  assert.equal(pair[0].win,pair[1].win);
  assert.deepEqual(paid.errs,[]);
 assert.deepEqual(errs,[]);
} finally { await env.close(); }
