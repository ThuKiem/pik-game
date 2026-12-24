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
    items.S8.fair=fair;items.S8.equip.pk=pk;
    await sim({me,ai:me==='truu'?'moon':'truu',steps:2,diff:'mid',rules:'std'});
    const gear=items.dressOf();
    return {speed:items.P().speed,win:items.P().win,arm:gear['bang-song']?.visible,leg:Object.keys(gear).filter(k=>k.startsWith('vo-song-')&&gear[k].visible).length,trail:items.S8.vetSao}
   };
   const pk=['bang-song','vo-song','vet-sao'];
   return [await run(false,pk),await run(true,pk),await run(false,[])];
  },me);
  const [on,fair,off]=results;
  assert.ok(on.arm&&on.leg===6&&on.trail&&!off.arm&&!off.leg&&!off.trail);
  assert.equal(fair.speed,off.speed);
  assert.equal(fair.win,off.win);
  assert.ok(Math.abs(on.speed/off.speed-1.01)<1e-6 && Math.abs(on.win/off.win-1.01)<1e-6);
  console.log(me,'OK');
 }
 assert.deepEqual(errs,[]);
} finally { await env.close(); }
