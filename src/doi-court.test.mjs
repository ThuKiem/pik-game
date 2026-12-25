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

// ---- Màn kết quả Online 2v2 (lỗi: hiện tên nhân vật "Moon" thay cho tên đồng đội "Bình" sau khi BOT thay người)
import {overLabels} from '../site/doi/court.mjs';
import fs from 'node:fs';
import vm from 'node:vm';
const ROWS=[{seat:'A1',conn:'on',controller:'human',name:'An',char:'kens'},
 {seat:'A2',conn:'gone',controller:'bot',name:'Bình',char:'moon'},
 {seat:'B1',conn:'on',controller:'human',name:'Chi',char:'truu'},
 {seat:'B2',conn:'off',controller:'bot',name:'Dũng',char:'cipu'}];
const NAME={A1:'An',A2:'Bình',B1:'Chi',B2:'Dũng'},CHAR={A1:'kens',A2:'moon',B1:'truu',B2:'cipu'};
const MATE={A1:'A2',A2:'A1',B1:'B2',B2:'B1'};
test('overLabels: bốn ghế, đồng đội thật và ghế BOT thay đều giữ tên người theo roster',()=>{
 const players=roster(ROWS,Object.values(CHAR));
 for(const me of ['A1','A2','B1','B2']){
  const c={me,order:viewFor(me).order,players},L=overLabels(c),opp=viewFor(me).order[1];
  assert.deepEqual(L.me,{name:NAME[me],char:CHAR[me]},me);
  assert.deepEqual(L.mate,{name:NAME[MATE[me]],char:CHAR[MATE[me]]},me);
  assert.deepEqual(L.opp,{name:NAME[opp],char:CHAR[opp]},me);
  assert.notEqual(L.opp.name[0],me[0]);
 }
});
test('overLabels: thiếu roster thì nhãn trung tính, không có nhân vật',()=>{
 assert.deepEqual(overLabels(null).mate,{name:'Đồng đội',char:null});
 assert.deepEqual(overLabels({me:'A1',order:viewFor('A1').order,players:{A1:{name:'An',char:'kens'}}}),
  {me:{name:'An',char:'kens'},mate:{name:'Đồng đội',char:null},opp:{name:'Đối thủ',char:null},opp2:{name:'Đối thủ',char:null}});
});

// Chạy đúng showOver gốc + svxDuoOver + bản bọc showOver của trận máy chủ trong site/index.html, với DOM giả.
const HTML=fs.readFileSync(new URL('../site/index.html',import.meta.url),'utf8');
const cut=(from,to)=>{const i=HTML.indexOf(from);assert.ok(i>=0,from);return HTML.slice(i,HTML.indexOf(to,i))};
const BASE=cut('function showOver(w){','\nfunction missRow(');
const DUO=cut('let svxOverLabels=null;','\n{const f=showOver;showOver=w=>{if(SVX.on)');
const WRAP=cut('{const f=showOver;showOver=w=>{if(SVX.on)','\n{const f=pauseGame');
// meAv: hình của chính người chơi (site/index.html); mặc định là ảnh nhân vật như khách
function page(hinh){
 const els={},sets=[];
 const $=id=>els[id]??=(()=>{const e={id,hidden:false,style:{visibility:''},_src:'',_html:'',textContent:'',
  get src(){return this._src},set src(v){sets.push(id);this._src=v},getAttribute(k){return k==='src'?this._src:null},
  get innerHTML(){return this._html},set innerHTML(v){this._html=v;this._b=[...v.matchAll(/<b>(.*?)<\/b>/g)].map(m=>({textContent:m[1]}))},
  querySelectorAll(){return this._b||[]}};return e})();
 const CH={kens:{name:'Kens'},moon:{name:'Moon'},truu:{name:'Trửu'},cipu:{name:'Cipu'}};
 const ctx={$,CH,chonDuoc:k=>typeof k==='string'&&Object.prototype.propertyIsEnumerable.call(CH,k),AV:k=>'av/'+k+'.png',meAv:hinh||((k=ctx.pick.me)=>'av/'+k+'.png'),pick:{me:'kens',mate:'moon',ai:'truu',ai2:'cipu'},score:[0,11],stats:{by:[7,5],won:[2,1],winners:[1,1],grades:{ok:3},pFaults:{},mc:{}},
  rallyMax:4,dbl:true,autoP:false,RULES:{std:{name:'Chuẩn'}},DIFF:{mid:{name:'Vừa'}},rules:'std',diff:'mid',myName:()=>'An',
  missRow(){},tip:()=>'',fire(){},SVX:{on:false},svxOpp:()=>'',xhShowResult(){},svxOverLabels:null,overLabels,els,sets};
 vm.runInNewContext(BASE+';'+DUO+';'+WRAP+';svxOverLabels=overLabels;this.go=w=>showOver(w);this.set=f=>f({SVX,pick,stats,get dbl(){return dbl},set dbl(v){dbl=v}})',ctx);
 return ctx;
}
function online(P,me,players){
 P.set(g=>{Object.assign(g.SVX,{on:true,ended:{winner:1},shown:false,ranked:false,c:{duo:true,kind:'hang',me,order:viewFor(me).order,players,summary:'MMR đôi 1000 (-12)'}});
  const o=viewFor(me).order;[g.pick.me,g.pick.ai,g.pick.mate,g.pick.ai2]=o.map(k=>players[k]?.char||'kens')}); // như dòng gán duoRoster
}
test('Màn kết quả 2v2 ở bốn ghế: ẩn thống kê từng người, tên hai đội theo người chơi (cả BOT thay), giữ tỷ số và kết quả máy chủ',()=>{
 const players=roster(ROWS,Object.values(CHAR));
 for(const me of ['A1','A2','B1','B2']){
  const P=page(),o=viewFor(me).order;online(P,me,players);P.go(1);const $=P.$;
  for(const id of ['oStats','oMiss','oDbl'])assert.equal($(id).hidden,true,me+' '+id);
  assert.equal($('oSub').textContent,NAME[me]+' & '+NAME[MATE[me]]+' đấu '+NAME[o[1]]+' & '+NAME[o[3]]+' · Xếp hạng 2v2 · Luật Chuẩn',me);
  assert.ok(!$('oSub').textContent.includes('Moon')||NAME[MATE[me]]==='Moon');
  assert.equal($('oS').textContent,'0 – 11');assert.equal($('oTip').textContent,'MMR đôi 1000 (-12)');
  assert.equal($('oMe').src,'av/'+CHAR[me]+'.png');assert.equal($('oAi').src,'av/'+CHAR[o[1]]+'.png');
  assert.equal($('oMe2').src,'av/'+CHAR[o[2]]+'.png');
  assert.equal($('oAi2').src,'av/'+CHAR[o[3]]+'.png');
  for(const id of ['oMe2','oAi2'])assert.equal($(id).hidden,false);
  assert.deepEqual(P.sets,['oMe','oAi','oMe2','oAi2'],'ảnh không bị gán lại khi roster đã đúng');
  assert.equal($('oMe').style.visibility+$('oAi').style.visibility,'');
 }
});
test('Màn kết quả: có hình đại diện thì chỉ ô của mình đổi, 2v2 và đấu với máy; xem máy đấu vẫn là nhân vật',()=>{
 const players=roster(ROWS,Object.values(CHAR));
 for(const me of ['A1','B2']){
  const P=page(()=>'data:hinh'),o=viewFor(me).order;online(P,me,players);P.go(1);
  assert.deepEqual(['oMe','oAi','oMe2','oAi2'].map(k=>P.$(k).src),['data:hinh',...[1,2,3].map(i=>'av/'+CHAR[o[i]]+'.png')]);
 }
 const Q=page(()=>'data:hinh');Q.go(0);
 assert.equal(Q.$('oMe').src,'data:hinh');assert.equal(Q.$('oAi').src,'av/truu.png');assert.equal(Q.$('oMe2').src,'av/moon.png');
});
test('Màn kết quả 2v2 thiếu roster: không tên nhân vật, ẩn ảnh, vẫn ẩn thống kê',()=>{
 for(const players of [{},{A1:{name:'An',char:'kens'}}]){
  const P=page();online(P,'A1',players);P.go(1);
  for(const id of ['oStats','oMiss','oDbl'])assert.equal(P.$(id).hidden,true,id);
  assert.ok(!/Moon|Trửu|Cipu|Kens/.test(P.$('oSub').textContent),P.$('oSub').textContent);
  assert.equal(P.$('oAi').style.visibility,'hidden');
  for(const id of ['oMe2','oAi2'])assert.equal(P.$(id).hidden,true);
 }
});
test('Từ Online 2v2 sang offline: thống kê từng người và ảnh hiện lại như cũ',()=>{
 const P=page();online(P,'A1',{});P.go(1); // trận online thiếu roster: ảnh ẩn, thống kê ẩn
 P.set(g=>{g.SVX.on=false;g.SVX.c=null;Object.assign(g.pick,{me:'kens',mate:'moon',ai:'truu',ai2:'cipu'})});
 P.go(0);const $=P.$;
 assert.equal($('oDbl').hidden,false);
 assert.deepEqual($('oDbl').querySelectorAll('b').map(b=>b.textContent),['Bạn','Moon']);
 assert.match($('oDbl').innerHTML,/7 cú · 1 pha thắng trực tiếp · 2 điểm.*5 cú · 1 pha thắng trực tiếp · 1 điểm/);
 assert.equal($('oSub').textContent,'An & Moon đấu Trửu & Cipu · Đôi · Mức Vừa · Luật chuẩn');
 assert.equal($('oMe').style.visibility+$('oAi').style.visibility,'');
 assert.equal($('oMe').src,'av/kens.png');
 // offline đơn: #oDbl ẩn như trước
 P.set(g=>{g.dbl=false});P.go(0);assert.equal($('oDbl').hidden,true);
 for(const id of ['oMe2','oAi2'])assert.equal($(id).hidden,true);
});
test('Online 1v1 không qua svxDuoOver: thống kê không bị ẩn thêm, tên đối thủ như cũ',()=>{
 const P=page();P.set(g=>{g.dbl=false;Object.assign(g.SVX,{on:true,ended:{winner:0},shown:false,c:{duo:false},ranked:false})});
 P.go(0);assert.equal(P.$('oMe').style.visibility,'');assert.match(P.$('oTip').textContent,/không tính MMR/);
 assert.equal((WRAP.match(/svxDuoOver\(/g)||[]).length,1);
});

test('Chuyển chế độ liên tiếp: Online 2v2 ẩn thống kê; offline đôi, offline đơn, Online 1v1 hiện lại đúng trạng thái',()=>{
 const P=page(),$=P.$,players=roster(ROWS,Object.values(CHAR));
 const offline=(dblOn,mc={})=>{P.set(g=>{g.SVX.on=false;g.SVX.c=null;g.dbl=dblOn;g.stats.mc=mc;Object.assign(g.pick,{me:'kens',mate:'moon',ai:'truu',ai2:'cipu'})});P.go(0)};
 const shown=()=>({stats:!$('oStats').hidden,miss:!$('oMiss').hidden,dbl:!$('oDbl').hidden});
 // missRow thật cần cho #oMiss: dùng hàm trong index.html
 vm.runInNewContext(cut('function missRow(','\nfunction missTip(')+';this.missRow=missRow',Object.assign(P,{MLAB:{late:'Muộn',early:'Sớm',wide:'Lệch'}}));
 offline(true,{late:2});assert.deepEqual(shown(),{stats:true,miss:true,dbl:true});
 online(P,'B2',players);P.set(g=>{g.stats.mc={late:2}});P.go(1);assert.deepEqual(shown(),{stats:false,miss:false,dbl:false});
 assert.equal($('oS').textContent,'0 – 11');assert.match($('oSub').textContent,/^Dũng & Chi đấu/);assert.equal($('oTip').textContent,'MMR đôi 1000 (-12)');
 offline(true,{late:2});assert.deepEqual(shown(),{stats:true,miss:true,dbl:true});
 assert.equal($('oR').textContent,4);assert.equal($('oOk').textContent,3);
 online(P,'A1',players);P.go(1);assert.deepEqual(shown(),{stats:false,miss:false,dbl:false});
 offline(false);assert.deepEqual(shown(),{stats:true,miss:false,dbl:false},'offline đơn, không có quả hỏng');
 online(P,'A2',players);P.go(1);
 P.set(g=>{g.dbl=false;g.stats.mc={wide:1};Object.assign(g.SVX,{on:true,ended:{winner:0},shown:false,c:{duo:false},ranked:false})});P.go(0);
 assert.deepEqual(shown(),{stats:true,miss:true,dbl:false},'Online 1v1 sau 2v2');
});

// Phòng riêng: chạy thêm bản bọc showOver của privMatch() lấy từ index.html (định nghĩa sau bản bọc trận máy chủ)
const PRIV=cut(' const privMatch=','\n\n}');
function privPage(){
 const P=page();
 Object.assign(P,{ui:{inRoom:()=>true,back(){}},show(){},svxQuit(){}});
 vm.runInNewContext(PRIV,P);
 return P;
}
test('Phòng riêng 2v2: tên hai đội còn sau bản bọc privMatch (kể cả BOT thay), giữ Đấu lại, Về phòng, lời báo phần thưởng',()=>{
 for(const me of ['A1','A2','B1','B2']){
  const P=privPage(),$=P.$,o=viewFor(me).order;
  online(P,me,roster(ROWS,Object.values(CHAR)));P.set(g=>{g.SVX.c.kind='ban';g.SVX.c.summary=''});P.go(1);
  assert.equal($('oSub').textContent,NAME[me]+' & '+NAME[MATE[me]]+' đấu '+NAME[o[1]]+' & '+NAME[o[3]]+' · Phòng riêng 2v2 · Luật Chuẩn',me);
  assert.equal($('oTip').textContent,'Phòng riêng không cộng Sao, MMR, nhiệm vụ hay XP Pass.');
  assert.equal($('bAgain').hidden,false);assert.equal($('bChange').textContent,'Về phòng');
  assert.equal($('oS').textContent,'0 – 11');
 }
 assert.ok(!PRIV.includes("$('oSub')"),'bản bọc phòng riêng không ghi oSub');
});
test('Nút gọi đồng đội #duoPing ẩn khi màn kết quả mở (mọi kiểu 2v2), hiện lại khi sân trận sau bắt đầu',()=>{
 for(const kind of ['ban','hang','thuong']){
  const P=privPage(),$=P.$;$('duoPing').hidden=false;
  online(P,'A1',roster(ROWS,Object.values(CHAR)));P.set(g=>{g.SVX.c.kind=kind});P.go(1);
  assert.equal($('duoPing').hidden,true,kind);
  assert.match($('oSub').textContent,kind==='ban'?/Phòng riêng 2v2/:kind==='hang'?/Xếp hạng 2v2/:/Đấu thường 2v2/);
 }
 // sân trận bắt đầu (preview.mjs) là chỗ duy nhất hiện lại nút; #duoPing[hidden] là display:none nên không nhận thao tác
 const PV=fs.readFileSync(new URL('../site/doi/preview.mjs',import.meta.url),'utf8'),CSS=fs.readFileSync(new URL('../site/doi/preview.css',import.meta.url),'utf8');
 assert.match(PV,/classList\.add\('duoCourt'\);resetCall\(\);pings\.hidden=false;room\.send\('ready3d'/);
 assert.match(CSS,/#duoPing\[hidden\][^{]*\{display:none!important\}/);
 // offline không có #duoPing: không lỗi, không đụng
 const P=page();P.go(0);assert.equal(P.$('duoPing').hidden,false);
});
test('Phòng riêng chuyển trận: BOT thay ở trận 1, trận 2 roster mới; tên theo trận đang kết thúc',()=>{
 const P=privPage(),$=P.$;
 online(P,'A1',roster(ROWS,Object.values(CHAR)));P.set(g=>{g.SVX.c.kind='ban'});P.go(1);
 assert.match($('oSub').textContent,/^An & Bình đấu Chi & Dũng · Phòng riêng/);
 const rows2=ROWS.map(r=>({...r,conn:'on',controller:'human'}));rows2[1]={...rows2[1],name:'Bảo'};
 online(P,'A1',roster(rows2,Object.values(CHAR)));P.set(g=>{g.SVX.c.kind='ban'});$('duoPing').hidden=false;P.go(0);
 assert.match($('oSub').textContent,/^An & Bảo đấu Chi & Dũng · Phòng riêng/);
 assert.equal($('duoPing').hidden,true);
 for(const id of ['oStats','oMiss','oDbl'])assert.equal($(id).hidden,true,id);
});
