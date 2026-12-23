import {launch,openGame,fakeServer,KEYS} from './gia-lap.mjs';
import assert from 'node:assert/strict';
const env=await launch();
try{
 const {page,errs}=await openGame(env,fakeServer());
 const checks=await page.evaluate(async keys=>{
   const {wearables,createWardrobe,slotOf,hiddenHead}=await import('/wardrobe.mjs');
   const results=[];
   for(const {id} of wearables){
     const slot=slotOf(id);
     let owner='A',clock=100,copy={},state={};
     const options=()=>({uid:()=>owner,now:()=>clock,equipment:()=>state,save:()=>{copy=structuredClone(state)},
       read:async()=>({now:clock,inventory:[{id,expiresAt:200,active:clock<200}]})});
     const w=createWardrobe(options());await w.refresh();
     if(hiddenHead(id)){
       state.cosmetics={owner,byCharacter:{moon:{[slot]:id}},sets:{}};
       if(w.put('moon',slot,id)||!w.status(id).allowed||w.active('moon')[slot])throw Error(id);
       w.clear('moon');if(state.cosmetics.byCharacter.moon[slot]!==id)throw Error('Mất '+id);
       results.push([id,'ẩn, giữ quyền']);continue;
     }
     for(const k of keys)if(!w.put(k,slot,id)||w.active(k)[slot]!==id)throw Error(id+' '+k);
     state=structuredClone(copy);
     const other=createWardrobe(options());
     if((await other.matchAll('moon'))[slot]!==id)throw Error('Đổi máy '+id);
     clock=200;
     if((await other.matchAll('moon'))[slot]||other.wearing('moon')[slot]!==id)throw Error('Hết hạn '+id);
     owner='B';if(other.wearing('moon')[slot])throw Error('Đổi tài khoản '+id);
     results.push([id,'8 nhân vật, bản sao, hạn, đổi chủ']);
   }
   return results;
 },KEYS);
 assert.equal(checks.length,69);assert.deepEqual(errs,[]);
 for(const row of checks)console.log(...row);
}finally{await env.close()}
