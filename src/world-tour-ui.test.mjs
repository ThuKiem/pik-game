import {readFileSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {mountTour} from '../site/world-tour-ui.mjs';

function harness() {
  const events=Array.from({length:8},(_,i)=>({
    id:'event'+i,tier:i+1,city:'Sân '+i,name:'Giải '+i,pointsTable:[40,70,100],
    max:100,best:0,unlocked:i===0,unlockReason:'Chưa đủ điểm',roundName:null
  }));
  const initial={points:0,titles:0,events,nextEventId:'event0'};
  let listener;
  const root={addEventListener:(_,fn)=>listener=fn,removeEventListener:()=>listener=null,
    querySelectorAll:()=>[],replaceChildren(){this.innerHTML=''}};
  const close=mountTour(root,initial,{exit(){},reset:()=>initial});
  const click=dataset=>listener({target:{closest:()=>({dataset})}});
  return {root,close,click,initial};
}
test('Hai vùng có đúng bốn ghim, chuyển vùng không đổi tiến trình',()=>{
  const {root,click,initial}=harness();
  const before=JSON.stringify(initial);
  assert.equal(root.innerHTML.match(/class="pin /g).length,4);
  click({action:'world'});
  assert.match(root.innerHTML,/Sân 7/);
  assert.doesNotMatch(root.innerHTML,/Sân 0/);
  click({event:'event7'});
  assert.match(root.innerHTML,/Chưa đủ điểm/);
  assert.equal(JSON.stringify(initial),before);
});
test('Hộ chiếu và danh sách có đủ tám chặng, quay lại đúng màn',()=>{
  const {root,click,close}=harness();
  for(const action of ['passport','list']){
    click({action});
    assert.equal(root.innerHTML.match(/data-event=/g).length,8);
    click({event:'event1'});
    assert.match(root.innerHTML,/wt-table/);
    click({action:'back'});
    assert.ok(root.innerHTML.includes('data-action="'+action+'" aria-pressed="true"'));
  }
  close();
  assert.equal(root.innerHTML,'');
});

test('Bản đồ Việt Nam giữ tên và ký hiệu của cả hai quần đảo',()=>{
  const svg=readFileSync(new URL('../site/san/world-tour-vn.svg',import.meta.url),'utf8');
  for(const name of ['Hoàng Sa','Trường Sa']){
    assert.ok(svg.includes('>'+name+'</text>'));
    assert.ok(svg.includes('aria-label="'+name+'"><circle'));
  }
  assert.equal(svg.split('>Quần đảo</text>').length,3);
  const {root}=harness();
  assert.match(root.innerHTML,/Quần đảo Hoàng Sa và Quần đảo Trường Sa/);
});
