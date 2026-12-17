import test from 'node:test';
import assert from 'node:assert/strict';
import {roomLink,roomFromHash,roomJoinError,startError,roomCloseText,LEVEL_NAMES,openRoom} from '../site/doi/room.mjs';

test('đường dẫn phòng riêng giữ cờ thử của trang, bỏ mã nhóm hay mã phòng cũ; đọc lại được mã', () => {
 const loc={origin:'http://localhost:8770',pathname:'/',hash:'#acclocal,xhlocal,doi,nhom=AAAAAA'};
 const link=roomLink('QZ6X2X',loc);
 assert.equal(link,'http://localhost:8770/#acclocal,xhlocal,doi,phong=QZ6X2X');
 assert.equal(roomFromHash(new URL(link).hash),'QZ6X2X');
 assert.equal(roomFromHash('#doi,phong=qz6x2x'),'QZ6X2X');
 assert.equal(roomFromHash('#doi'),'');
 assert.equal(roomFromHash('#xphong=QZ6X2X'),'');
});

test('lời báo tiếng Việt cho vào phòng, bắt đầu và đóng phòng', () => {
 assert.match(roomJoinError(new Error('[room-busy] x')),/đang đấu/);
 assert.match(roomJoinError(new Error('[room-full] x')),/đủ 4 người/);
 assert.match(roomJoinError(new Error('room "ABCDEF" not found')),/không đúng/);
 assert.match(roomJoinError(new Error('[busy] x')),/phòng khác/);
 assert.match(roomJoinError(new Error('room "QZ6X2X" is locked')),/đủ 4 người hoặc đang đấu/);
 assert.match(startError('[slots] x'),/chỗ trống/);
 assert.match(startError('[offline] x'),/mất kết nối/);
 assert.match(startError('[not-ready] x'),/Sẵn sàng/);
 assert.match(roomCloseText(4007),/mời bạn ra/);
 assert.match(roomCloseText(4008),/hủy/);
 assert.match(roomCloseText(1000),/rời phòng/);
 assert.equal(LEVEL_NAMES.mid,'Vừa');
});

function fakeRoom(id){
 const h={},sent=[];
 return {roomId:id,h,sent,left:0,onMessage(k,f){h[k]=f},onDrop(f){h.drop=f},onReconnect(f){h.back=f},onLeave(f){h.leave=f},send(t,d){sent.push([t,d])},async leave(){this.left++}};
}

test('openRoom: lấy vé doi_ban, tạo phòng khi không có mã, vào bằng mã khi có; đóng thì không gửi nữa', async () => {
 const made=fakeRoom('QZ6X2X'),seen=[],tickets=[];
 const net={ticket:async m=>{tickets.push(m);return 't-'+m},client:{
  async create(k,o){assert.equal(k,'pik_doi_phong');assert.equal(o.ticket,'t-doi_ban');return made},
  async joinById(){throw Error('không gọi')}}};
 const r=await openRoom({net,code:'',profile:{name:'An',char:'kens'},on:{room:m=>seen.push(m),reject:t=>seen.push(t),closed:(c,t)=>seen.push([c,t])}});
 assert.deepEqual(tickets,['doi_ban']);
 assert.equal(r.code,'QZ6X2X');
 made.h.room({code:'QZ6X2X'});
 made.h.reject({type:'start',reason:'[slots] x'});
 made.h.reject({type:'seat',reason:'[x] khác'});
 assert.equal(r.send('bot',{slot:1,on:true}),true);
 made.h.leave(4008);
 assert.deepEqual(seen,[{code:'QZ6X2X'},'Còn chỗ trống. Mời thêm bạn hoặc thêm BOT.',[4008,'Phòng đã được hủy.']]);
 assert.equal(r.send('ready',{ready:true}),false);
 assert.deepEqual(made.sent,[['bot',{slot:1,on:true}]]);

 const joined=fakeRoom('ABCDEF');
 const net2={ticket:async()=>'t',client:{async create(){throw Error('không gọi')},async joinById(code,o){assert.equal(code,'ABCDEF');assert.equal(o.ticket,'t');return joined}}};
 const r2=await openRoom({net:net2,code:'ABCDEF',profile:{name:'Bình',char:'lyn'},on:{}});
 r2.close();r2.close();
 assert.equal(joined.left,1);
});

test('openRoom: hủy giữa chừng thì rời phòng vừa vào', async () => {
 const ctl=new AbortController(),room=fakeRoom('QZ6X2X');
 const net={ticket:async()=>'t',client:{async create(){ctl.abort();return room}}};
 await assert.rejects(openRoom({net,code:'',profile:{name:'An',char:'kens'},signal:ctl.signal,on:{}}));
 assert.equal(room.left,1);
});

test('tải lại trang: openRoom và openParty nối lại bằng mã nối lại, không xin vé mới', async () => {
 const {openParty}=await import('../site/doi/party.mjs');
 const room=fakeRoom('QZ6X2X'),used=[];
 const net={ticket:async()=>{throw Error('không xin vé khi nối lại')},client:{
  async reconnect(t){used.push(t);return room},
  async create(){throw Error('không gọi')},async joinById(){throw Error('không gọi')}}};
 const r=await openRoom({net,code:'',rejoin:'QZ6X2X:abc',profile:{name:'An',char:'kens'},on:{}});
 assert.equal(r.code,'QZ6X2X');
 const p=await openParty({net,mode:'doi_hang',code:'',rejoin:'QZ6X2X:def',profile:{name:'An',char:'kens'},on:{}});
 assert.equal(p.code,'QZ6X2X');
 assert.deepEqual(used,['QZ6X2X:abc','QZ6X2X:def']);
});
