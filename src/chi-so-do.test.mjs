import {boMau,BO_VO_DICH,demBo,duBo,quaTour} from '../site/do-tour.mjs';
import {VOT_DB} from '../site/vot-dac-biet.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {seasonCatalog} from '../site/do-mua.mjs';
import { itemStats, matchStats, lookBonus, lookStats, gearParts, bonusText, THUONG_BO } from '../site/chi-so-do.mjs';
import { catalog } from '../site/shop-catalog.mjs';
import { slotOf } from '../site/wardrobe.mjs';

const moved = catalog.filter(i => ['Vợt', 'Giày'].includes(i.group));
const sum = st => Object.values(st).reduce((a, b) => a + b, 0);

test('Không có lợi thế vì quần áo, đấu người, xem máy hoặc đấu công bằng',()=>{
 for(const i of catalog.filter(i=>slotOf(i.id)==='bo'))assert.deepEqual(lookBonus(i.id,'bo'),{});
 const parts=gearParts([],{vot:'vot-dai-ngan-ha',giay:'giay-de-neon'});
 for(const flags of [[false,false,false],[true,true,false],[true,false,true]])
   assert.deepEqual(matchStats(parts,...flags),{});
 assert.deepEqual(matchStats(parts,true,false,false),{power:.02,win:.01,speed:.01});
});
test('Sáu vợt và bốn đôi giày: mỗi món 2 điểm, chia hai chỉ số, không trùng cặp',()=>{
 assert.equal(moved.length,10);
 // vợt theo mùa cũng 2 điểm; sáu cặp chỉ số của vợt đã dùng hết nên được trùng cặp với vợt thường
 const mua=seasonCatalog.filter(i=>slotOf(i.id)==='vot');
 assert.deepEqual(Object.keys(lookStats).sort(),[...[...moved,...mua,...seasonCatalog.filter(i=>['giay','mu'].includes(slotOf(i.id)))].map(i=>i.id),...VOT_DB.map(v=>v.id),...Object.values(BO_VO_DICH),...Object.values(boMau('muc'))].sort());
 for(const i of mua)assert.deepEqual(Object.values(lookBonus(i.id,'vot')),[1,1],i.id);
 const pairs=new Set();
 for(const i of moved){
  const st=lookBonus(i.id,slotOf(i.id));
  assert.deepEqual(Object.values(st),[1,1],i.id);
  assert.equal('speed' in st,i.group==='Giày',i.id);
  pairs.add(Object.keys(st).sort().join());
 }
 assert.equal(pairs.size,10);
 assert.equal(bonusText(lookBonus('vot-la-dua','vot')),'Tầm với +1% · Phản xạ vô lê +1%');
 assert.deepEqual(lookBonus('vot-chua-co-trong-bang','vot'),{});
});
test('Mỗi ô chỉ tính một lần, món Cửa hàng thay món bên dưới',()=>{
 const items=[{t:'vot',st:{power:2}},{t:'giay',st:{speed:2}},{t:'tay',st:{vreflex:2}},{t:'bong',st:{win:1}}];
 assert.deepEqual(itemStats(gearParts(items)),{power:.0142,speed:.0142,vreflex:.0142,win:.0071});
 const two=items.slice(0,2);
 assert.deepEqual(itemStats(gearParts(two,{vot:'vot-la-dua'})),{reach:.01,vreflex:.01,speed:.02});
 assert.deepEqual(itemStats(gearParts(two,{vot:'vot-la-dua',giay:'giay-trang-tinh'})),{reach:.01,vreflex:.01,speed:.01,win:.01});
 assert.deepEqual(itemStats(gearParts(two,{})),{power:.02,speed:.02}); // tháo hoặc hết hạn
 assert.deepEqual(itemStats(gearParts([items[3]],{vet:'vet-lua'})),{win:.01});
 assert.deepEqual(itemStats(gearParts([],{vet:'vet-lua',bong:'bong-dua-hau'})),{win:.01});
 // món không nằm trong ô trang bị không che gì
 assert.deepEqual(itemStats(gearParts(two,{bo:'bo-cipu',mung:'an-mung-xoay-vot'})),{power:.02,speed:.02});
});
test('Mọi cách phối vợt và giày của Cửa hàng với món khác đều nằm trong trần',()=>{
 const rest=[{t:'bong',st:{win:1}},{t:'tay',st:{vreflex:2}},{t:'vo',st:{speed:1}},{t:'kinh',st:{win:1}}];
 for(const v of moved.filter(i=>i.group==='Vợt'))for(const g of moved.filter(i=>i.group==='Giày')){
  const out=itemStats(gearParts([{t:'vot',st:{power:2}},{t:'giay',st:{speed:2}},...rest],{vot:v.id,giay:g.id,cham:'pock'}));
  assert.ok(Object.values(out).every(x=>x<=.02));assert.ok(sum(out)<=.05000001);
 }
});
test('Mọi tổ hợp 0–4 điểm ở năm chỉ số đều nằm trong trần',()=>{
 const keys=['speed','reach','power','win','vreflex'];
 for(let i=0;i<5**5;i++){
  const a=Object.fromEntries(keys.map((k,n)=>[k,Math.floor(i/5**n)%5]));
  const capped=Object.values(a).reduce((s,x)=>s+Math.min(2,x),0);
  const out=itemStats([a]);
  let total=0;
  for(const k of keys){
    const v=out[k]||0;
    assert.ok(v>=0&&v<=.02);
    if(capped<=5)assert.equal(v,Math.min(2,a[k])/100);
    total+=v;
  }
  assert.ok(total<=.05000001);
  if(capped>5)assert.ok(total>=.0495);
 }
});
test('Đồ World Tour không cộng chỉ số, trừ tám món vô địch; mặc đủ tám món thì mỗi chỉ số cộng thêm 5%',()=>{
 for(const x of quaTour)assert.equal(Object.hasOwn(lookStats,x.id),Object.values(BO_VO_DICH).includes(x.id),x.id);
 const {tay,vo,kinh,...look}=BO_VO_DICH,ids=[tay,vo,kinh],items=ids.map((id,i)=>({t:['tay','vo','kinh'][i],st:lookStats[id]})),mot={power:.01,win:.01,speed:.01,reach:.01,vreflex:.01},sau=Object.fromEntries(Object.keys(mot).map(k=>[k,.06]));
 assert.equal(THUONG_BO,.05);assert.deepEqual(itemStats(gearParts(items,look)),mot);
 assert.ok(duBo(ids,look));assert.deepEqual(itemStats(gearParts(items,look),true),sau);
 // thiếu một món bất kỳ, hoặc vệt bóng chiếm ô Bóng: chưa đủ bộ
 for(const o of Object.keys(look)){const {[o]:_,...thieu}=look;assert.equal(demBo(ids,thieu),7,o);assert.equal(duBo(ids,thieu),false,o)}
 for(const id of ids)assert.equal(duBo(ids.filter(x=>x!==id),look),false,id);
 assert.equal(duBo(ids,{...look,vet:'vet-lua'}),false);
 // đấu người, đấu công bằng, xem máy đấu: không có thưởng
 for(const f of [[false,false,false],[true,true,false],[true,false,true]])assert.deepEqual(matchStats(gearParts(items,look),...f,true),{});
 assert.deepEqual(matchStats(gearParts(items,look),true,false,false,true),sau);
});
