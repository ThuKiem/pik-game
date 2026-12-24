import test from 'node:test';
import assert from 'node:assert/strict';
import { itemStats, matchStats, slotBonus } from '../site/chi-so-do.mjs';
test('Không có lợi thế vì quần áo, đấu người, xem máy hoặc đấu công bằng',()=>{
 assert.deepEqual(slotBonus('bo'),{});
 const parts=[slotBonus('vot'),slotBonus('giay')];
 for(const flags of [[false,false,false],[true,true,false],[true,false,true]])
   assert.deepEqual(matchStats(parts,...flags),{});
 assert.deepEqual(matchStats(parts,true,false,false),{power:.01,speed:.01});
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
