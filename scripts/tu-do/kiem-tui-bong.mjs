import assert from 'node:assert/strict';
import {launch,openGame,fakeServer,catalog} from './gia-lap.mjs';
import {startMatch} from './phong-chup.mjs';
const env=await launch(),srv=fakeServer();
try{
 for(const id of ['tui-deo-cheo','balo-vot','tui-giai-dau']){
  const uid=id,wear={tui:id,bong:"bong-keo-hong"};srv.give(uid,wear.bong);
  srv.give(uid,id);
  const {page,context,errs}=await openGame(env,srv,{uid,seed:{pik_equip:{vot:'vot-go',pk:[],cosmetics:{owner:uid,v:1,byCharacter:{moon:wear},sets:{}}}}});
  await startMatch(page);
  assert.ok(await page.evaluate(()=>!window.__pik.wear.now().tui&&!window.__pik.items.three().P.C.entryBag&&!window.__pik.wear.fx()?.items().tui));
  console.log(id,'không dựng túi trong trận');
  if(id==='balo-vot'){
    const pics=await page.evaluate(async ids=>{
      const fx=window.__pik.wear.fx(),{ball}=window.__pik.items.three();
      const out=document.createElement('canvas');out.width=1280;out.height=128;
      for(const [i,bong] of ids.entries()){
        fx.set({bong});await new Promise(requestAnimationFrame);
        out.getContext('2d').drawImage(ball.material.map.image,i*256,0);
      }
      fx.set({});if(ball.material.map)throw Error('Không khôi phục bóng');
      return out.toDataURL();
    },catalog.filter(i=>i.group==='Bóng').map(i=>i.id));
    const {writeFileSync}=await import('node:fs');writeFileSync('evidence/bong.png',Buffer.from(pics.split(',')[1],'base64'));
    console.log('5 vật liệu bóng và tháo');
  }
  assert.deepEqual(errs,[]);await context.close();
 }
}finally{await env.close()}
