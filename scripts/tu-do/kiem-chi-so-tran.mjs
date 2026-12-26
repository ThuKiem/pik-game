import assert from 'node:assert/strict';
import { launch, openGame, fakeServer, KEYS } from './gia-lap.mjs'; import { coGoc } from '../../site/bo-goc.mjs';
const env=await launch();
try {
 const {page,errs}=await openGame(env,fakeServer(),{uid:null,hash:'#test,1,human,mid,std,moon,truu,bot',
   init:'{const log=console.log;console.log=(...a)=>{if(a[0]==="POS")window.ready=1;log(...a)}}'});
 await page.waitForFunction(()=>window.ready,null,{timeout:30000});
 for(const me of KEYS){
  const results=await page.evaluate(async me=>{
   const {sim,items}=window.__pik;
   const run=async (fair,pk)=>{
    items.S8.equip.giay=pk.length?'giay-basic':null;items.S8.fair=fair;items.S8.equip.pk=pk;items.S8.equip.kinh=pk.length?'kinh-basic':null;items.S8.equip.them=pk.length?{[me]:['tay']}:{};
    await sim({me,ai:me==='truu'?'moon':'truu',steps:2,diff:'mid',rules:'std'});
    const gear=items.dressOf();
    if(Object.keys(gear).some(k=>k.includes('kinh')))throw Error('Kính không được vẽ trên mặt');
    return {traits:items.P(),arm:gear['bang-basic']?.visible,leg:Object.keys(gear).filter(k=>k.startsWith('vo-basic-')&&gear[k].visible).length,glow:items.S8.glow}
   };
   const pk=['bang-basic','vo-basic'];
   return [await run(false,pk),await run(true,pk),await run(false,[])];
  },me);
  const [on,fair,off]=results;
  // Băng tay, vớ Basic là đồ có sẵn trên mô hình nên không dựng thêm lưới; chỉ người không có băng tay trong tranh mới đeo thêm băng trắng.
  assert.ok(!!on.arm===!coGoc('tay',me)&&!on.leg&&on.glow&&!off.arm&&!off.leg&&off.glow,me);
  assert.deepEqual(on.traits,off.traits);
  assert.deepEqual(fair.traits,off.traits);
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
  // Trùng ô: Vợt carbon + Vợt Lá dừa, Giày bám sân + Giày Trắng tinh. Món Cửa hàng còn hạn thay món bên dưới, hết hạn thì trả lại.
  const wear={vot:'vot-la-dua',giay:'giay-trang-tinh'},under={power:.02,speed:.02},over={reach:.01,vreflex:.01,speed:.01,win:.01};
  const day=864e5,now=Date.now();
  const cases=[
   ['còn hạn',{expiresAt:now+5*day,rentPaid:10},wear,over],
   ['mua đứt, thêm Vệt lửa chưa có',{permanent:true},{...wear,vet:'vet-lua'},over],
   ['hết hạn',{expiresAt:now-day,rentPaid:10},wear,under],
   ['đã tháo',{permanent:true},{},under],
   ['chỉ thay vợt',{permanent:true},{vot:'vot-la-dua'},{reach:.01,vreflex:.01,speed:.02}],
   // Vợt carbon và Giày bám sân thuê ở Cửa hàng, không có trong đồ đã đổi, không mặc món ngoại hình nào
   ['trang bị thuê còn hạn',{expiresAt:now+5*day,rentPaid:10},{},under,true],
   ['trang bị thuê hết hạn',{expiresAt:now-day,rentPaid:10},{},{},true]
  ];
  for(const [n,[ten,quyen,look,expected,thue]] of cases.entries()){
   const server=fakeServer(),uid='thu-chi-so-'+n;
   server.give(uid,'vot-la-dua',quyen);server.give(uid,'giay-trang-tinh',quyen);
   if(thue)for(const id of ['vot-carbon','giay-bam'])server.give(uid,id,quyen);
   const gear={owner:uid,v:1,byCharacter:{moon:look},sets:{}};
   const paid=await openGame(env,server,{uid,hash:'#test,1,human,mid,std,moon,truu,bot',
     seed:{pik_items:thue?[]:['vot-carbon','giay-bam'],pik_equip:{vot:'vot-carbon',giay:'giay-bam',pk:[],cosmetics:gear}},
     init:'{const log=console.log;console.log=(...a)=>{if(a[0]==="POS")window.ready=1;log(...a)}}'});
   await paid.page.waitForFunction(()=>window.ready,null,{timeout:30000});
   const got=await paid.page.evaluate(async ([gear,thue])=>{
    const {sim,items}=window.__pik,out=[];
    if(!thue)for(const id of ['vot-carbon','giay-bam'])items.give(id);
    Object.assign(items.S8.equip,{vot:'vot-carbon',giay:'giay-bam',pk:[],kinh:null,bong:null,cosmetics:gear});
    for(const fair of [true,false]){
     items.S8.fair=fair;
     await sim({me:'moon',ai:'truu',diff:'mid',rules:'std',steps:1});
     const {power,speed,win,reach,vreflex=1,shift}=items.P();
     out.push({power,speed,win,reach,vreflex,shift});
    }
    return out;
   },[gear,!!thue]);
   const [fair,on]=got,d={};
   for(const [k,s] of [['power','power'],['speed','speed'],['win','control'],['vreflex','agility']])d[k]=on.shift[s]-fair.shift[s];
   d.reach=on.reach/fair.reach-1;
   for(const k of Object.keys(d))assert.ok(Math.abs(d[k]-(expected[k]||0))<2e-4,ten+' '+k+' '+JSON.stringify([d,expected]));
   assert.deepEqual(paid.errs,[]);
   console.log('Trùng ô, '+ten+': OK');
   await paid.context.close();
  }
 assert.deepEqual(errs,[]);
} finally { await env.close(); }
