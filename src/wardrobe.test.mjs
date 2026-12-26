import test from 'node:test';
import assert from 'node:assert/strict';
import {createWardrobe,outfits,wearables,slotOf,SLOTS} from '../site/wardrobe.mjs';
import {readFileSync} from 'node:fs';
import {tourWear} from '../site/do-tour.mjs';

function fixture(read){
 const state={tour:new Set(tourWear.map(i=>i.id)),user:'a',time:10,eq:{ao:'ao-doi',pk:['band']},saved:0,rows:[]};
 const w=createWardrobe({uid:()=>state.user,equipment:()=>state.eq,save:()=>state.saved++,
  now:()=>state.time,tour:()=>state.tour,read:read||(()=>({now:1000,inventory:state.rows}))});
 return {w,state};
}
const [first,second]=outfits.map(x=>x.id);
test('27 bộ (6 thường, 8 theo mùa, 13 World Tour) × 9 nhân vật, chỉ ghi lựa chọn, giữ trang bị cũ',async()=>{
 const {w,state}=fixture();
 const keys=['moon','su','truu','lyn','ian','kens','minh','lan','camille'];
 assert.equal(outfits.length,27);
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
 assert.equal(state.saved,27*9+1);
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

const all=wearables.map(({id})=>({id,permanent:true}));
test('Mỗi món trong 82 món (30 thường, 20 bán theo mùa, 3 vệt bóng và 1 bóng tặng, 23 World Tour, 5 vợt đặc biệt) có đúng một ô, ô lạ bị từ chối',async()=>{
 const {w,state}=fixture();state.rows=all;await w.refresh();
 assert.equal(wearables.length,82);
 for(const {id} of wearables)assert.equal(w.put('moon',slotOf(id),id),!['dau','mat'].includes(slotOf(id)),id);
 // bóng vô địch và vệt bóng dùng chung ô Bóng trong khung: mặc bóng sau cùng thì vệt bóng được tháo, chọn lại vệt bóng thì bóng được tháo
 assert.equal(Object.keys(w.active('moon')).length,SLOTS.length-1);assert.equal(w.active('moon').vet,undefined);assert.equal(w.active('moon').bong,'bong-vo-dich');
 assert.ok(w.put('moon','vet','vet-lua'));assert.equal(w.active('moon').bong,undefined);assert.equal(w.active('moon').vet,'vet-lua');
 assert.equal(w.put('moon','dau','vot-la-dua'),false);
 assert.equal(w.put('moon','la','x'),false);
 assert.equal(w.equip('moon','vot-la-dua'),false);
 assert.equal(state.eq.ao,'ao-doi');
});
test('Kho chung, lựa chọn riêng từng nhân vật; hết hạn chỉ trả ô đó về mặc định',async()=>{
 const {w,state}=fixture();
 state.rows=[{id:'vot-la-dua',active:true,expiresAt:1500},{id:'giay-trang-tinh',permanent:true}];await w.refresh();
 w.put('moon','vot','vot-la-dua');w.put('moon','giay','giay-trang-tinh');w.put('su','vot','vot-la-dua');
 assert.deepEqual(await w.matchAll('moon'),{vot:'vot-la-dua',giay:'giay-trang-tinh'});
 assert.deepEqual(await w.matchAll('su'),{vot:'vot-la-dua'});
 state.time+=600;
 assert.deepEqual(await w.matchAll('moon'),{giay:'giay-trang-tinh'});
 assert.equal(w.wearing('moon').vot,'vot-la-dua');
 state.rows[0].expiresAt=9000;await w.refresh(true);
 assert.equal((await w.matchAll('moon')).vot,'vot-la-dua');
});
test('Hoàn tác, bộ đã lưu và món thiếu quyền trong bộ',async()=>{
 const {w,state}=fixture();state.rows=all;await w.refresh();
 w.equip('moon',first);w.put('moon','vot','vot-la-dua');
 assert.ok(w.saveSet('moon',0,'  Đi biển  '));
 assert.equal(w.sets('moon')[0].name,'Đi biển');assert.equal(w.saveSet('moon',3,'x'),false);
 w.clear('moon');assert.deepEqual(w.wearing('moon'),{});
 assert.ok(w.undo('moon'));assert.deepEqual(w.wearing('moon'),{vot:'vot-la-dua',bo:first});
 assert.equal(w.canUndo('su'),false);
 state.rows=all.filter(r=>r.id!==first);await w.refresh(true);
 assert.deepEqual(w.applySet('moon',0),{ok:true,missing:[first]});
 assert.deepEqual(w.wearing('moon'),{vot:'vot-la-dua'});
 assert.equal(w.applySet('moon',2).ok,false);
});
test('Hồ sơ hỏng, tài khoản khác hoặc khách không dùng được đồ',async()=>{
 const {w,state}=fixture();state.rows=all;await w.refresh();
 state.eq.cosmetics={owner:'a',byCharacter:{moon:{vot:'mu-bucket',dau:{},giay:'__proto__',vet:'vet-lua'}},sets:{moon:'x'}};
 assert.deepEqual(w.wearing('moon'),{vet:'vet-lua'});assert.deepEqual(w.sets('moon'),[null,null,null]);
 state.user='b';assert.deepEqual(w.wearing('moon'),{});assert.deepEqual(await w.matchAll('moon'),{});
 state.user=null;assert.equal(w.put('moon','vot','vot-la-dua'),false);assert.equal(w.clear('moon'),false);assert.equal(w.saveSet('moon',0,'x'),false);
});

test('Giá xem trước lấy ưu đãi và giá máy chủ, không trả giá món đã có', async () => {
  const now = 1.8e12, eq = {};
  const w = createWardrobe({ uid: () => 'a', now: () => now, equipment: () => eq, save() {}, read: async () => ({
    now, inventory: [{ id: 'vot-la-dua', permanent: true }], deals: { ids: ['bo-neon-dem'] }, catalog: [{ id: 'bo-neon-dem', week: 500, month: 1000, buy: 3000 }] }) });
  await w.refresh();
  assert.deepEqual(w.price('bo-neon-dem'), { cost: 400, discount: 20, permanent: false });
  assert.equal(w.price('bo-pho-den-long').cost, 350);
  assert.equal(w.price('vot-la-dua'), null);
  assert.equal(w.price('khong-co'), null);
  const khach = createWardrobe({ uid: () => null, now: () => now, equipment: () => eq, save() {}, read: async () => ({}) });
  assert.ok(khach.price('bo-pho-den-long').cost > 0);
});

test('Trang bị thuê ở Cửa hàng có quyền theo kho máy chủ, không lẫn vào Ngoại hình',async()=>{
 const {w,state}=fixture();
 state.rows=[{id:'bang-sao',active:true,expiresAt:1000+86400000*3},{id:'vot-carbon',permanent:true}];
 await w.refresh();
 assert.deepEqual(w.status('bang-sao'),{allowed:true,label:'Còn 3 ngày'});assert.ok(w.status('vot-carbon').allowed);
 assert.equal(w.status('kinh-lua').allowed,false);assert.equal(slotOf('bang-sao'),null);
 state.time+=86400000*3;assert.equal(w.status('bang-sao').allowed,false);
});
