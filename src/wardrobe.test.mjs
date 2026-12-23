import test from 'node:test';
import assert from 'node:assert/strict';
import {createWardrobe,outfits} from '../site/wardrobe.mjs';
import {readFileSync} from 'node:fs';

function fixture(read){
 const state={user:'a',time:10,eq:{ao:'ao-doi',pk:['band']},saved:0,rows:[]};
 const w=createWardrobe({uid:()=>state.user,equipment:()=>state.eq,save:()=>state.saved++,
  now:()=>state.time,read:read||(()=>({now:1000,inventory:state.rows}))});
 return {w,state};
}
const [first,second]=outfits.map(x=>x.id);
test('6 bộ × 8 nhân vật, chỉ ghi lựa chọn, giữ trang bị cũ',async()=>{
 const {w,state}=fixture();
 const keys=['moon','su','truu','lyn','ian','kens','minh','lan'];
 assert.equal(outfits.length,6);
 state.rows=outfits.map(({id})=>({id,permanent:true}));
 await w.refresh();
 for(const key of keys){
  const mask=readFileSync(new URL('../site/neon/'+key+'.mask.png',import.meta.url));
  assert.equal(mask.toString('ascii',1,4),'PNG');
  for(const {id} of outfits){
   assert.ok(w.equip(key,id));assert.equal(await w.match(key),id);
  }
 }
 w.equip('su',null);
 assert.equal(await w.match('su'),null);
 assert.equal(w.selected('moon'),outfits.at(-1).id);
 assert.equal(state.eq.ao,'ao-doi');assert.deepEqual(state.eq.pk,['band']);
 assert.equal(state.saved,49);
});
test('Thuê dùng giờ máy chủ, hết hạn, gia hạn và mua đứt',async()=>{
 const {w,state}=fixture();
 state.rows=[{id:first,active:true,expiresAt:1500}];
 await w.refresh();assert.ok(w.equip('moon',first));
 state.time+=499;assert.equal(await w.match('moon'),first);
 state.time++;assert.equal(await w.match('moon'),null);
 assert.equal(w.equip('su',first),false);
 state.rows=[{id:first,active:true,expiresAt:5000}];
 await w.refresh(true);assert.equal(await w.match('moon'),first);
 state.rows=[{id:first,permanent:true}];
 await w.refresh(true);state.time+=999999;assert.equal(await w.match('moon'),first);
});
test('Không cấp quyền từ hồ sơ, tài khoản khác, khách hay mã lạ',async()=>{
 const {w,state}=fixture();
 state.eq.outfits={owner:'a',byCharacter:{moon:first}};
 assert.equal(await w.match('moon'),null);
 state.rows=[{id:first,permanent:true},{id:'other',permanent:true},{id:second,active:false,expiresAt:9000}];
 await w.refresh(true);assert.equal(w.equip('su','other'),false);assert.equal(w.equip('su',second),false);
 state.user='b';assert.equal(await w.match('moon'),null);assert.equal(w.equip('su',first),false);
 state.user=null;assert.equal(w.equip('moon',first),false);
});
test('Bỏ phản hồi cũ sau khi mở cửa hàng, khi mất mạng dùng đồ gốc',async()=>{
 let finish,n=0;
 const {w}=fixture(()=>{n++;if(n===1)return new Promise(r=>finish=r);if(n===2)return {now:1000,inventory:[{id:first,permanent:true}]};throw Error('offline')});
 const old=w.refresh();await Promise.resolve();w.invalidate();await w.refresh();
 finish({now:0,inventory:[]});assert.equal(await old,false);assert.ok(w.equip('moon',first));
 assert.equal(await w.refresh(true),false);assert.equal(await w.match('moon'),null);
});
