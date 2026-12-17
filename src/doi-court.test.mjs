import test from 'node:test';
import assert from 'node:assert/strict';
import {court,viewFor} from '../site/doi/court.mjs';
const all=['A1','B1','A2','B2'];
test('Mỗi ghế ở phía gần và thấy đúng đồng đội, tỷ số và ô giao',()=>{
 for(const me of all){
  const v=viewFor(me);
  assert.equal(v.order[0],me);
  assert.equal(v.order[2][0],me[0]);
  assert.equal(new Set(v.order).size,4);
  assert.equal(v.local({x:1,z:me[0]==='A'?6:-6}).z,6);
  assert.deepEqual(v.pair([7,4]),me[0]==='A'?[7,4]:[4,7]);
 }
});
test('B2 nhận đúng người giao, bóng, điểm, sự kiện lặp và giao lại sau khi nối lại',t=>{
 const h={},sent=[],seen=[];
 const room={reconnection:{},onMessage:(k,f)=>h[k]=f,onStateChange:f=>h.state=f,onLeave:f=>h.leave=f,onDrop:f=>h.drop=f,onReconnect:f=>h.back=f,send:(k,m)=>sent.push([k,m])};
 const events=new Proxy({},{get:(_,k)=>()=>seen.push(k)});
 const c=court(room,class {constructor(p,v){this.p=p;this.v=v}},events);
 t.after(()=>c.stop());
 const snapshot={phase:'waiting',seq:0,serverTime:0,score:[0,0],seats:[]};
 h.welcome({mySeat:'B2',matchId:'m',snapshot});c.start();
 h.result({mySeat:'A1',matchId:'m'});h.result({mySeat:'B2',matchId:'old'});
 assert.equal(c.result,undefined);
 h.result({mySeat:'B2',matchId:'m',stars:20});h.result({mySeat:'B2',matchId:'m',stars:0});
 assert.equal(c.result.stars,20);assert.equal(seen.filter(k=>k==='result').length,1);
 const turn={seq:1,score:[3,4],serverSeat:'B2',servingSide:1,serverNumber:2,right:['A1','B2']};
 h.serve(turn);assert.deepEqual(c.score,[4,3]);assert.equal(c.server,0);
 c.serve('giu',.5);assert.deepEqual(sent.at(-1),['serve',{k:'giu',aim:-.5}]);
 h.launch({seq:2,team:1,by:'B2',p:{x:1,y:1,z:-7},v:{x:1,y:2,z:9}});
 assert.equal(c.launch.actor,0);assert.equal(c.tr.v.z,-9);
 h.assign({seq:3,seat:'A1'});assert.equal(c.assigned,'A1');
 h.point({...turn,seq:4,score:[3,5]});h.point({...turn,seq:4,score:[9,9]});
 assert.deepEqual(c.score,[5,3]);assert.equal(seen.filter(k=>k==='point').length,1);
 h.drop();assert.equal(c.move(1,4),false);h.back();
 h.welcome({mySeat:'B2',snapshot:{...snapshot,...turn,seq:5,phase:'serve',score:[3,5]}});
 assert.equal(c.phase,'serve');assert.deepEqual(c.score,[5,3]);
 h.control({seq:6,seat:'B2',controller:'bot'});assert.equal(c.serve('giu',0),false);
 h.control({seq:7,seat:'B2',controller:'human'});assert.ok(c.serve('giu',0));
 h.end({seq:8,score:[3,11],winner:1});assert.equal(c.move(1,4),false);
});
import {roster} from '../site/doi/court.mjs';
test('Hai ghế trùng nhân vật vẫn giữ riêng tên và bỏ ghế chưa vào',()=>{
 const rows=[{seat:'A1',conn:'on',name:' Nguyễn Hoàng A ',char:'moon'},
  {seat:'A2',conn:'on',name:'Linh',char:'moon'},{seat:'B1',conn:'wait',name:'B1',char:'kens'}];
 assert.deepEqual(roster(rows,['moon','kens']),{A1:{name:'Nguyễn Hoàng A',char:'moon'},A2:{name:'Linh',char:'moon'}});
});
test('Ghế BOT đã thay (rớt tạm hoặc bỏ trận) tính là đủ, ghế chờ người thật vẫn chờ',()=>{
 const rows=[{seat:'A1',conn:'on',controller:'human',name:'An',char:'moon'},
  {seat:'A2',conn:'off',controller:'bot',name:'Bình',char:'moon'},
  {seat:'B1',conn:'gone',controller:'bot',name:'Chưa',char:'kens'},
  {seat:'B2',conn:'off',controller:'human',name:'Dũng',char:'kens'}];
 assert.deepEqual(Object.keys(roster(rows,['moon','kens'])),['A1','A2','B1']);
 rows[3].controller='bot';assert.equal(Object.keys(roster(rows,['moon','kens'])).length,4);
 // trạng thái đồng bộ (onStateChange) không có controller thì ghế rớt không được tính
 assert.deepEqual(Object.keys(roster([{seat:'A2',conn:'off',name:'x',char:'moon'}],['moon'])),[]);
});
test('Tên trống và nhân vật không có trong bản game dùng thông tin dự phòng',()=>{
 assert.deepEqual(roster([{seat:'B2',conn:'on',name:'\n',char:'missing'}],['kens']),{B2:{name:'B2',char:'kens'}});
});

test('Tải lại giữa trận giữ ghế có bot thay người ngắt mạng, vẫn chờ ghế chưa có người',()=>{
 const seats=['A1','A2','B1','B2'].map(seat=>({seat,name:seat,char:'moon',conn:'on',controller:'human'}));
 for(const conn of ['off','gone']){
  Object.assign(seats[1],{conn,controller:'bot'});
  assert.equal(Object.keys(roster(seats,['moon'])).length,4);
 }
 Object.assign(seats[1],{conn:'off',controller:'human'});
 assert.equal(Object.keys(roster(seats,['moon'])).length,3);
});
