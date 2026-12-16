import test from 'node:test';
import assert from 'node:assert/strict';
import {joinDoubles,resultText} from '../site/doi/queue.mjs';

function setup(){
 const ab=new AbortController(),handlers={},queue={left:0,onMessage(k,f){handlers[k]=f},onLeave(f){handlers.leave=f},async leave(){this.left++}};
 const opts={signal:ab.signal,mode:'doi_hang',profile:{name:'An',char:'moon'},status(){},
  ticket:async mode=>{assert.equal(mode,'doi_hang');return 'signed'},
  client:{async joinOrCreate(k,m){assert.equal(k,'pik_doi_cho');assert.equal(m.ticket,'signed');return queue}}};
 return {ab,handlers,queue,opts};
}
const tick=()=>new Promise(r=>setImmediate(r));
test('Hủy trong lúc lấy vé không vào hàng đôi',async()=>{
 const {ab,opts}=setup();
 opts.client.joinOrCreate=()=>assert.fail();
 const task=joinDoubles(opts);ab.abort();
 await assert.rejects(task,{name:'AbortError'});
});
test('Hủy khi hàng chờ trả về muộn đóng lượt vừa tạo',async()=>{
 const {ab,opts,queue}=setup();
 opts.client.joinOrCreate=async()=>{ab.abort();return queue};
 await assert.rejects(joinDoubles(opts),{name:'AbortError'});
 assert.equal(queue.left,1);
});
test('Hủy khi đã xếp hàng bỏ qua tin ghép đến sau',async()=>{
 const {ab,opts,handlers,queue}=setup();
 const task=joinDoubles(opts);await tick();ab.abort();handlers.matched({});
 await assert.rejects(task,{name:'AbortError'});assert.equal(queue.left,1);
});
test('Ghép đôi chỉ nhận đúng một chỗ và dọn phòng trả về sau hủy',async()=>{
 const {ab,opts,handlers,queue}=setup();
 let closed=0,joined=0;
 opts.client.consumeSeatReservation=async id=>{assert.equal(id,7);joined++;ab.abort();return {async leave(){closed++}}};
 const task=joinDoubles(opts);await tick();handlers.matched({reservation:7});handlers.matched({reservation:8});
 await assert.rejects(task,{name:'AbortError'});
 assert.deepEqual([joined,closed,queue.left],[1,1,1]);
});
test('Hiện đúng MMR, Sao thực nhận và trần ngày',()=>{
 assert.match(resultText({stars:5,starsWant:20,mmr:{after:1016,delta:16}}),/1016 .*\+16.*\+5 ★.*trần/);
 assert.match(resultText({stars:0,starsWant:0,starsReason:'short'}),/Không tính MMR.*quá ngắn/);
});
