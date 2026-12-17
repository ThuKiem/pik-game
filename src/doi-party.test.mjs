import test from 'node:test';
import assert from 'node:assert/strict';
import {CODE_RE,cleanCode,inviteLink,codeFromHash,joinError,findError,closeText,openParty} from '../site/doi/party.mjs';

test('mã nhóm: chuẩn hóa chữ thường, khoảng trắng, dấu gạch; chỉ nhận 6 ký tự dễ đọc', () => {
 assert.equal(cleanCode(' qz6-x2x '),'QZ6X2X');
 assert.ok(CODE_RE.test('QZ6X2X'));
 for(const bad of ['QZ6X2','QZ6X2X1','O0I1LA','qz6x2x'])assert.ok(!CODE_RE.test(bad),bad);
});

test('đường dẫn mời giữ cờ thử của trang, thay mã cũ; đọc lại được mã', () => {
 const loc={origin:'http://localhost:8770',pathname:'/',hash:'#acclocal,xhlocal,doi,nhom=AAAAAA'};
 const link=inviteLink('QZ6X2X',loc);
 assert.equal(link,'http://localhost:8770/#acclocal,xhlocal,doi,nhom=QZ6X2X');
 assert.equal(codeFromHash(new URL(link).hash),'QZ6X2X');
 assert.equal(codeFromHash('#doi'),'');
 assert.equal(codeFromHash('#xnhom=QZ6X2X'),'');
});

test('lời báo lỗi tiếng Việt cho vào nhóm, tìm trận và đóng nhóm', () => {
 assert.match(joinError(new Error('[party-full] nhóm đã đủ người')),/đủ người/);
 assert.match(joinError(new Error('[busy] x')),/tab khác/);
 assert.match(joinError(new Error('room "QZ6X2X" is locked')),/đủ người/);
 assert.match(joinError(new Error('[locked] x')),/tạm khóa/);
 assert.match(joinError(new Error('room "ABCDEF" not found')),/hết hạn/);
 assert.match(findError('[pair-gap] x'),/400/);
 assert.match(findError('[not-ready] x'),/chưa sẵn sàng/);
 assert.match(findError('[offline] x'),/mất kết nối/);
 assert.match(closeText(4007),/mời bạn ra/);
 assert.match(closeText(4008),/hủy/);
});

function fakeRoom(id){
 const h={},sent=[];
 return {roomId:id,h,sent,left:0,onMessage(k,f){h[k]=f},onDrop(f){h.drop=f},onReconnect(f){h.back=f},onLeave(f){h.leave=f},send(t,d){sent.push([t,d])},async leave(){this.left++}};
}

test('openParty: tạo nhóm khi không có mã, vào bằng mã khi có; tự lấy vé mới khi nhóm đổi chế độ; đóng thì không gửi nữa', async () => {
 const room=fakeRoom('QZ6X2X'),calls=[],seen=[];
 const net={ticket:async m=>{calls.push(m);return 't-'+m},client:{
  async create(k,o){assert.equal(k,'pik_doi_nhom');assert.equal(o.ticket,'t-doi_hang');return room},
  async joinById(){throw Error('không gọi')}}};
 const p=await openParty({net,mode:'doi_hang',code:'',profile:{name:'An',char:'kens'},on:{party:m=>seen.push(m),closed:(c,t)=>seen.push([c,t])}});
 assert.equal(p.code,'QZ6X2X');
 room.h.party({code:'QZ6X2X'});
 await room.h['party-need-ticket']({mode:'doi_thuong'});
 assert.deepEqual(calls,['doi_hang','doi_thuong']);
 assert.deepEqual(room.sent.at(-1),['ticket',{ticket:'t-doi_thuong'}]);
 room.h.cancel({reason:'Nhóm đã hết hạn'});
 room.h.leave(4000);
 assert.deepEqual(seen.at(-1),[4000,'Nhóm đã hết hạn']);
 assert.equal(p.send('find'),false);
 const r2=fakeRoom('ABCDEF');
 const p2=await openParty({net:{ticket:async()=>'t',client:{async joinById(id,o){assert.equal(id,'ABCDEF');assert.equal(o.name,'Bình');return r2}}},mode:'doi_thuong',code:'ABCDEF',profile:{name:'Bình',char:'lyn'},on:{}});
 p2.close();p2.close();
 assert.equal(r2.left,1);
});

test('openParty: hủy giữa chừng thì rời phòng vừa vào', async () => {
 const ab=new AbortController(),room=fakeRoom('QZ6X2X');
 const net={ticket:async()=>'t',client:{async create(){ab.abort();return room}}};
 await assert.rejects(openParty({net,mode:'doi_hang',code:'',profile:{name:'A',char:'kens'},signal:ab.signal,on:{}}));
 assert.equal(room.left,1);
});
