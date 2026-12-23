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

// ---- chơi thật (Claude, tiếp #139): dữ liệu WT1 qua world-tour-app.mjs ----
import {createWorldTour} from '../site/world-tour.mjs';
import {tourModel} from '../site/world-tour-app.mjs';
const CHARS=['moon','truu','lyn','su','ian','kens'];
function live(seed,prep){
  const m=new Map(seed?[['pik_wt_v1:guest',JSON.stringify(seed)]]:[]);
  const st={getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v))};
  const wt=createWorldTour({storage:st,chars:CHARS});
  const calls=[];let listener;
  const root={addEventListener:(_,fn)=>listener=fn,removeEventListener:()=>listener=null,querySelectorAll:()=>[],replaceChildren(){this.innerHTML=''}};
  if(prep)prep(wt);
  const sum=()=>tourModel(wt.wtGetSummary());
  const actions={chars:CHARS.map(k=>({key:k,name:k.toUpperCase()})),defaultChar:'lyn',
    start:(id,c,mt)=>{calls.push(['start',id,c,mt]);const x=wt.wtStartEvent(id,c,mt);return{ok:!!x.ok,why:x.why,summary:sum()}},
    abandon:id=>{calls.push(['abandon',id]);wt.wtAbandonEvent(id);return sum()},
    play:id=>calls.push(['play',id]),exit:()=>calls.push(['exit'])};
  const close=mountTour(root,sum(),actions);
  const click=dataset=>listener({target:{closest:()=>({dataset})}});
  return {wt,root,calls,click,close,sum,actions};
}
test('Dữ liệu thật: tên thành phố, mức, bảng điểm, ảnh sân theo chặng',()=>{
  const s=tourModel(createWorldTour({storage:null,chars:CHARS}).wtGetSummary());
  const [hn,,ha,,sg]=s.events;
  assert.equal(hn.city,'Hà Nội');assert.equal(hn.level,'Vừa');assert.deepEqual(hn.pointsTable,[40,70,100]);assert.equal(hn.court,'hanoi');
  assert.equal(ha.dbl,true);assert.equal(sg.level,'Khó');assert.equal(sg.court,'singapore');
});
test('Chơi thật: chọn tay vợt, bắt đầu rồi vào trận; không có nút kết quả mẫu',()=>{
  const {root,calls,click}=live();
  click({event:'cipu-open'});click({action:'room'});
  assert.doesNotMatch(root.innerHTML,/data-action="sample"|Dữ liệu mẫu/);
  assert.match(root.innerHTML,/data-char="lyn" aria-pressed="true"/,'mặc định nhân vật đang chọn ở sảnh');
  click({char:'moon'});
  assert.match(root.innerHTML,/data-char="moon" aria-pressed="true"/);
  click({action:'start'});
  assert.deepEqual(calls,[['start','cipu-open','moon',undefined],['play','cipu-open']]);
});
const OPEN_HA={v:2,season:'mua-1',ev:{},run:{},mas:{},last:null,used:[],open:['lantern-masters'],mates:{}};
test('Giải đôi: chọn đồng đội khác tay vợt rồi vào trận',()=>{
  const {root,calls,click}=live(OPEN_HA);
  click({event:'lantern-masters'});click({action:'room'});
  assert.match(root.innerHTML,/Chọn đồng đội/);
  assert.doesNotMatch(root.innerHTML,/data-mate="lyn"/,'không chọn trùng tay vợt');
  click({mate:'su'});click({action:'start'});
  assert.deepEqual(calls,[['start','lantern-masters','lyn','su'],['play','lantern-masters']]);
});
test('Giải đang dở: hiện đội hình đã chốt, Vào trận đúng vòng; bỏ giải phải bấm hai lần',()=>{
  const {root,calls,click}=live(OPEN_HA,wt=>{wt.wtStartEvent('lantern-masters','moon','ian')});
  click({event:'lantern-masters'});click({action:'room'});
  assert.match(root.innerHTML,/MOON &#38; IAN/);assert.doesNotMatch(root.innerHTML,/data-char=/,'đã chốt thì không chọn lại');
  assert.match(root.innerHTML,/Vào trận · Tứ kết/);
  click({action:'abandon'});
  assert.equal(calls.length,0);assert.match(root.innerHTML,/Bấm lần nữa để bỏ giải/);
  click({action:'abandon'});
  assert.deepEqual(calls,[['abandon','lantern-masters']]);
  assert.match(root.innerHTML,/Đã bỏ giải/);assert.match(root.innerHTML,/Bắt đầu giải/);
  click({action:'play'});
});
test('Mở sau trận: vào thẳng trang kết quả của chặng',()=>{
  const m=new Map(),st={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};
  const wt=createWorldTour({storage:st,chars:CHARS});wt.wtStartEvent('cipu-open','moon');
  const x=wt.wtPlayNextMatch('cipu-open'),r=wt.wtFinishMatch(x.token,{won:true,sa:11,sb:6});
  let html='';const root={addEventListener(){},removeEventListener(){},querySelectorAll:()=>[],replaceChildren(){},set innerHTML(v){html=v},get innerHTML(){return html}};
  mountTour(root,tourModel(wt.wtGetSummary()),{chars:[],play(){},start(){},abandon(){},exit(){}},{result:r});
  assert.match(html,/wt-finish/);assert.match(html.replace(/<[^>]+>/g,''),/11 – 6/);assert.match(html,/\+70 điểm mùa · \+10 XP/);assert.match(html,/Xem vòng tiếp theo/);
});

// ---- rà soát giao diện 24/12 ----
test('Vào phòng giải bằng nút Phòng giải ở Danh sách thì Quay lại về Danh sách, không nhảy sang Bản đồ',()=>{
  const {root,click}=harness();
  click({action:'list'});click({action:'room'});click({action:'back'});
  assert.match(root.innerHTML,/data-action="list" aria-pressed="true"/);
});
test('CSS chỉ có đúng bốn khuôn màn không chồng nhau, không áp bố cục máy tính theo bề ngang',()=>{
  const css=readFileSync(new URL('../site/world-tour-ui.css',import.meta.url),'utf8').replace(/\/\*[\s\S]*?\*\//g,'');
  const mq=[...css.matchAll(/@media\s*([^{]+)\{/g)].map(m=>m[1].trim());
  for(const q of mq){assert.match(q,/orientation:(portrait|landscape)/,q);assert.doesNotMatch(q,/orientation:landscape\).*min-width/,'điện thoại ngang rộng tới 1000 px: '+q)}
  for(const k of ['(orientation:portrait) and (max-width:599.98px)','(orientation:portrait) and (min-width:600px)','(orientation:landscape) and (max-height:540.98px)','(orientation:landscape) and (min-height:541px)'])assert.ok(mq.includes(k),k);
  // mốc phải trùng tiLe() trong index.html, nếu không khung phóng to và bố cục sẽ lệch nhau
  const html=readFileSync(new URL('../site/index.html',import.meta.url),'utf8');
  assert.match(html,/if\(h>=w\)return w<600\?1:/);assert.match(html,/if\(h<541\)return/);
  // vh, vw viết thẳng sẽ sai khi khung đang phóng: phải đi qua --vh, --vw
  assert.doesNotMatch(css.replace(/var\(--v[hw],1d?v[hw]\)/g,''),/\d(d?vh|vw)\b/);
  assert.match(css,/--sl,env\(safe-area-inset-left/,'chừa tai thỏ bên trái');
});
test('Nút Quay lại của máy lùi trong World Tour trước, không thoát game',()=>{
  const html=readFileSync(new URL('../site/index.html',import.meta.url),'utf8');
  const nav=html.slice(html.indexOf('function navStep(){'),html.indexOf('let navArmed'));
  assert.ok(nav.indexOf("navVis('wtScreen')")>0&&nav.indexOf("navVis('wtScreen')")<nav.indexOf('const cur=SCR.find'));
});
