import test from 'node:test';
import assert from 'node:assert/strict';
import {callChannel} from '../site/doi/calls.mjs';

function setup(){
 const received=[],sent=[],states=[];
 const channel=callChannel(k=>received.push(k),s=>states.push(s));
 function join(){
  const events={};
  channel.bind({
   onMessage:(k,f)=>events[k]=f,
   onDrop:f=>events.drop=f,onReconnect:f=>events.reconnect=f,onLeave:f=>events.leave=f,
   send:(type,data)=>sent.push([type,data])
  });
  return events;
 }
 return {channel,received,sent,states,join};
}
test('Gửi và nhận ba lời gọi, bỏ qua mã không nhận diện',()=>{
 const {channel,received,sent,join}=setup(),room=join();
 for(const k of ['mine','net','dink']){
  assert.ok(channel.send(k));room.callout({k});
 }
 room.callout({k:'other'});
 assert.deepEqual(received,['mine','net','dink']);
 assert.deepEqual(sent,received.map(k=>['callout',{k}]));
});
test('Mất mạng không gửi, không phát lại tin cũ khi nối lại',()=>{
 const {channel,received,sent,join}=setup(),room=join();
 room.drop();assert.equal(channel.send('mine'),false);room.callout({k:'mine'});
 room.reconnect();assert.equal(sent.length,0);assert.deepEqual(received,[]);
 assert.ok(channel.send('net'));room.end();room.reconnect();assert.equal(channel.send('dink'),false);
});
test('Rời phòng và vào trận mới không nhận tin từ phòng cũ',()=>{
 const {channel,received,states,join}=setup(),old=join();
 channel.clear();old.callout({k:'mine'});assert.equal(channel.send('mine'),false);
 const room=join();old.leave();old.callout({k:'net'});old.reconnect();
 room.callout({k:'dink'});assert.deepEqual(received,['dink']);assert.deepEqual(states,[]);
 room.cancel();assert.equal(channel.send('net'),false);
});
