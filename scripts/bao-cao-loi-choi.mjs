import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {PLAYSTYLES,PADDLE_MODELS,buildShift} from '../site/shared/pik-shared.js';
import {CH} from '../site/nhan-vat.mjs';
const names={...CH,mrpick:{name:'Mr.Pick'}},ids=Object.keys(names);
const key=r=>r.playstyle+' '+r.paddle;
const base='allcourt balanced',tip=id=>tested.get(id)??base;
const label=k=>{const [a,b]=k.split(' ');return PLAYSTYLES[a].name+' + '+PADDLE_MODELS[b].name};
const combos=Object.keys(PLAYSTYLES).flatMap(a=>Object.keys(PADDLE_MODELS).map(b=>a+' '+b));
function load(file,stage){
 const rows=readFileSync('docs/loi-choi-'+file+'.jsonl','utf8').trim().split(/\r?\n/).map(s=>JSON.parse(s));
 const unique=new Set(),schedule=new Map();
 for(const r of rows){
  assert(r.stage===stage&&r.over&&r.points[0]+r.points[1]===r.rallies&&r.score[0]!==r.score[1]);
  assert(ids.includes(r.me)&&ids.includes(r.ai)&&r.me!==r.ai&&combos.includes(key(r)));
  assert.deepEqual(r.shift,buildShift(r));
  const id=r.seed+' '+key(r);assert(!unique.has(id));unique.add(id);
  const pair=[r.me,r.ai,r.rules,r.giao];if(schedule.has(r.seed))assert.deepEqual(schedule.get(r.seed),pair);
  schedule.set(r.seed,pair);
 }
 return rows;
}
const all=load('9','locker'),extra=load('tips','tips'),out=console.log;
// Suy ra bộ đã thử từ bản ghi, không phụ thuộc gợi ý UI sau khi điều chỉnh.
const tested=new Map();
for(const r of extra)if(key(r)!==base){
 if(tested.has(r.me))assert.equal(tested.get(r.me),key(r));
 tested.set(r.me,key(r));
}
const group=(rows,id,k)=>rows.filter(r=>r.me===id&&key(r)===k);
const sum=(a,f)=>a.reduce((n,r)=>n+f(r),0);
const wins=a=>sum(a,r=>+(r.score[0]>r.score[1]));
const rate=a=>100*sum(a,r=>r.points[0])/sum(a,r=>r.rallies);
const pct=a=>rate(a).toFixed(1)+'%';
const complete=all.length===864&&extra.length===272;
if(!complete){out(all.length,extra.length);for(const id of ids)out(id,group(all,id,base).length,group(extra,id,base).length);process.exit(0)}
for(const id of ids)for(const [rows,list,n] of [[all,combos,8],[extra,[...new Set([base,tip(id)])],16]]){
 for(const k of list){
 const a=group(rows,id,k);assert.equal(a.length,n);
 for(const foe of ids.filter(f=>f!==id))assert.equal(a.filter(r=>r.ai===foe).length,n/8);
 for(const rules of ['std','fast'])for(const giao of [0,1])assert.equal(a.filter(r=>r.rules===rules&&r.giao===giao).length,n/4);
 assert.deepEqual(a.map(r=>r.seed).sort(),group(rows,id,base).map(r=>r.seed).sort());
 }
}
out('# Tủ đồ · 9 nhân vật và 12 cách phối\n');
out('864 trận sàng lọc và 272 trận kiểm tra thêm. Mức Khó, đấu đơn, chia đều luật Chuẩn và Nhanh, luân phiên giao trước. Người giả lập luôn ở ghế gần vì chỉ ghế này dùng lối chơi. Đối thủ dùng bộ chuẩn. So từng nhân vật với chính họ trên cùng lịch. Mr.Pick dùng D-20 và mô hình Minh tạm.\n');
out('## Gợi ý trước điều chỉnh so với Toàn diện + Cân bằng\n');
out('Mỗi bên có 24 trận gồm 8 trận đầu và 16 trận bổ sung. Chênh lệch tính theo điểm phần trăm pha thắng. Mr.Pick dùng chính bộ chuẩn nên chỉ tính một lần.\n');
out('| Nhân vật | Gợi ý | Trận thắng chuẩn → gợi ý | Pha thắng chuẩn → gợi ý | 8 trận đầu | 16 trận sau |\n|---|---|---:|---:|---:|---:|');
for(const id of ids){
 const [a,b]=[base,tip(id)].map(k=>group([...all,...extra],id,k));
 const delta=rows=>(rate(group(rows,id,tip(id)))-rate(group(rows,id,base))).toFixed(1);
 out('| '+[names[id].name,label(tip(id)),wins(a)+' → '+wins(b),pct(a)+' → '+pct(b),delta(all),delta(extra)].join(' | ')+' |');
}
out('\n## Kết quả chi tiết đợt đầu\n\nMỗi ô là tỷ lệ thắng pha trong 8 trận. Mẫu nhỏ, không dùng để xếp hạng tuyệt đối. Mô phỏng nhanh bỏ một phần hoạt ảnh. Máy bấm nút không đánh giá được lợi ích thị giác của vòng nhịp hiện sớm.\n');
out('| Bộ | '+ids.map(id=>names[id].name).join(' | ')+' |\n|---|'+'---:|'.repeat(ids.length));
for(const k of combos)out('| '+[label(k),...ids.map(id=>pct(group(all,id,k)))].join(' | ')+' |');
const repeat=load('repeat','tips');
assert.equal(repeat.length,128);
out('\n## Kiểm tra thêm Su và Lan · 128 trận\n\nMỗi bộ gặp từng đối thủ đủ bốn tổ hợp luật và bên giao trước.\n');
for(const id of ['su','lan']){
 const a=group(repeat,id,base),b=group(repeat,id,tip(id));
 for(const r of [a,b])assert.equal(new Set(r.map(t=>[t.ai,t.giao,t.rules].join('/'))).size,32);
 assert.deepEqual(a.map(r=>r.seed).sort(),b.map(r=>r.seed).sort());
 out('- '+names[id].name+' · '+wins(a)+'/32 → '+wins(b)+'/32, tỷ lệ thắng pha '+pct(a)+' → '+pct(b)+'.');
}
out('\n## Cập nhật Tủ đồ\n\nChuyển Su và Lynh về Toàn diện + Cân bằng. Su thắng 34/56 trận với bộ chuẩn và 22/56 với lõi Thiên kiểm soát. Lynh thắng 18/24 với bộ chuẩn và 9/24 với gợi ý cũ. Lan thắng 30/56 với mỗi bộ, giữ Vua bao sân để hỗ trợ di chuyển. Các gợi ý là điểm bắt đầu để thử, không chứng minh bộ nào tối ưu. Không thay đổi dữ liệu đã lưu hay sức mạnh nhân vật.');
