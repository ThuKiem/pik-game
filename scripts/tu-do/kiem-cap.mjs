import {fakeServer,openGame,launch} from './gia-lap.mjs';
import assert from 'node:assert/strict';
process.env.PIK_PAIR='1';
const env=await launch(),srv=fakeServer(),runs=[];
try{
 for(const [me,ai] of [['moon','truu'],['truu','moon']]){
  const uid='pair-'+me,wear={bong:'bong-dua-hau',vet:'vet-hoa-dao',cham:'pock',sticker:'sticker-tet',mung:'an-mung-cui-chao'};
  if(!runs.length)for(const id of Object.values(wear))srv.give(uid,id);
  const seed=runs.length?{}:{pik_equip:{vot:'vot-go',pk:[],cosmetics:{owner:uid,v:1,byCharacter:{[me]:wear},sets:{}}}};
  const run=await openGame(env,srv,{uid,prefs:{me,ai},seed});
  runs.push(run);await run.page.waitForFunction(()=>window.pair205&&window.__pik.wear);
 }
 const [a,b]=runs.map(x=>x.page);
 for(const [p,other] of [[a,b],[b,a]]){
   await p.exposeFunction('toPeer',d=>other.evaluate(d=>window.pair205.mpOnMsg(d),d).catch(()=>{}));
   await p.evaluate(host=>{
     window.__pik.mp.role=host?'host':'guest';
     window.__pik.mp.room={send:d=>window.toPeer(d)};
   },p===a);
 }
 const cfg=await a.evaluate(()=>({v:1,id:'test205',hc:'moon',gc:'truu',hn:'A',gn:'B',dbl:0,diff:'mid',rules:'std',venue:window.pair205.myCourt()}));
 await Promise.all([a,b].map(p=>p.evaluate(([cfg,host])=>window.pair205.mpBegin(cfg,host),[cfg,p===a])));
 await b.waitForFunction(()=>window.seen205?.vet==='vet-hoa-dao',null,{timeout:10000});
 console.log('B nhận',await b.evaluate(()=>window.seen205));
 await b.waitForFunction(()=>window.__pik.mpdbg().state==='serve'&&window.__pik.mpx.snaps.length>=4);
 await b.evaluate(async()=>{const img=new Image();img.src='./shop/mon-5.webp';await img.decode()});
 await a.evaluate(()=>{document.querySelector('#stk>button').click();document.querySelector('#stk [role=menuitem]').click()});
 await b.waitForFunction(()=>{const e=document.getElementById('stkOther');return e?.offsetWidth>0 && e.getAttribute('aria-label')==='Lì xì'},null,{timeout:5000});
 await b.waitForTimeout(300);
 const rect=await b.evaluate(()=>document.querySelector('#stkOther')?.getBoundingClientRect().toJSON());
 console.log(rect);assert.ok(rect?.width>0 && rect.top>=0);
 await b.screenshot({path:'evidence/peer.png'});
 assert.deepEqual(await b.evaluate(()=>window.__pik.wear.now()),{});
 assert.deepEqual(runs.flatMap(x=>x.errs),[]);
 console.log('Sticker tới đối thủ, không đổi bộ đang mặc');
}finally{console.log(runs.map(r=>r.errs.slice(0,4)));await env.close()}
