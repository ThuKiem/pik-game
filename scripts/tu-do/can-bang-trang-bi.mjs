import { launch, openGame, fakeServer, KEYS } from './gia-lap.mjs';
const env=await launch();
try{
 const {page,errs}=await openGame(env,fakeServer(),{uid:null,hash:'#test,1,human,mid,std,moon,truu,bot',
  init:'{const log=console.log;console.log=(...a)=>{if(a[0]==="POS")window.ready=1;log(...a)}}'});
 await page.waitForFunction(()=>window.ready,null,{timeout:30000});
 await page.evaluate(()=>{window.requestAnimationFrame=()=>0});
 const wins=[0,0],margin=[0,0];
 const count=Number(process.argv[2]||32);
 for(let n=0;n<count;n++){
  const pair=await page.evaluate(async ([keys,n])=>{
   const {sim,items}=window.__pik;
   const me=keys[n%keys.length],ai=keys[(n+1+Math.floor(n/keys.length)%(keys.length-1))%keys.length];
   const o={me,ai,diff:n%4<2?'mid':'hard',giao:n%2,rules:'fast'};
   items.give('vot-carbon');items.give('giay-bam');
   Object.assign(items.S8.equip,{vot:'vot-carbon',giay:'giay-bam',pk:['vo-basic','bang-basic'],kinh:'kinh-basic'});
   await sim({...o,steps:1});
   const pair=[];
   for(const fair of [true,false]){
    items.S8.fair=fair;
    let x=n+773;
    Math.random=()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296);
    const r=await sim(o);
    if(!r.over)throw Error('Chưa hết trận '+n);
    pair.push(r.score[0]-r.score[1]);
   }
   return pair;
  },[KEYS,n]);
  pair.forEach((m,i)=>{wins[i]+=Number(m>0);margin[i]+=m});
  if(n%8===7||n===count-1)console.log({pairs:n+1,wins,margin});
 }
 if(errs.length)throw Error(errs.join());
}finally{await env.close()}
