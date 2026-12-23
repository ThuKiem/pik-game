import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const rows=readFileSync(process.argv[2]||'docs/mr-pick.jsonl','utf8').trim().split(/\r?\n/).map(x=>JSON.parse(x));
const names={moon:'Moon',truu:'Trung',lyn:'Hân',su:'Su',ian:'Lynh',kens:'Hưng',minh:'Minh',lan:'Lan'};
const seen=new Map();
for(const r of rows){
 const key=[r.stage,r.v,r.level,r.seed,r.me].join('/');
 assert(!seen.has(key),key);seen.set(key,r);
 assert(r.over&&r.points[0]+r.points[1]===r.rallies&&r.score[0]!==r.score[1]&&Math.max(...r.score)>=11,key);
 assert(r.resetWins<=r.resetRallies&&r.resetRallies<=r.activations&&r.activations<=r.chances,key);
 if(!r.level)assert.equal(r.activations,0);
 if(r.stage==='double')assert.equal(new Set([r.me,r.ai,r.mate,r.ai2]).size,4);
 if(r.stage!=='base')assert([r.me,r.ai].includes('mrpick'));
}
let missing=0;
for(const r of rows){
 const b=seen.get([r.stage,r.v,r.level,r.seed,r.ai].join('/'));
 if(!b){missing++;continue}
 for(const k of ['mate','ai2','giao','rules'])assert.equal(b[k],r[k]);
 assert.equal(r.me,b.ai);
 if(r.stage==='on'&&rows.length===2000)assert(seen.has(['off',r.v,0,r.seed,r.me].join('/')));
}
const group=(key,val)=>rows.filter(r=>r[key]===val);
if(rows.length===2000){
 assert.equal(missing,0);
 for(const [k,n] of Object.entries({base:336,off:480,on:480,double:320,verify:384}))assert.equal(group('stage',k).length,n);
 for(const s of ['on','off'])for(const v of 'ABC')assert.equal(group('stage',s).filter(r=>r.v===v).length,160);
}
const pct=(x,n)=>n?(100*x/n).toFixed(1)+'%':'—';
function line(title,a,id='mrpick'){
 if(!a.length)return;
 const side=r=>r.me===id?0:1;
 const sum=f=>a.reduce((n,r)=>n+f(r),0),n=a.length,w=sum(r=>+(r.score[side(r)]>r.score[1-side(r)])),p=sum(r=>r.points[side(r)]),t=sum(r=>r.rallies);
 const hits=sum(r=>Object.values(r.kinds).reduce((x,y)=>x+y,0)),avg=f=>(sum(f)/n).toFixed(1);
 console.log('| '+[title,n,w,pct(w,n),pct(p,t),(hits/t).toFixed(2),avg(r=>r.giay),avg(r=>r.miss),avg(r=>r.activations),pct(sum(r=>r.resetWins),sum(r=>r.resetRallies)),pct(sum(r=>r.saved),sum(r=>r.underPressure))].join(' | ')+' |');
}
function head(s){console.log('\n## '+s+'\n\n| Nhóm | Trận | Thắng | % trận | % pha | Cú/pha | Giây/trận | Hụt/trận | Chiêu/trận | % pha có chiêu | % pha chịu ép |\n|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|')}
console.log('# Kết quả thử Mr.Pick\n\n'+rows.length+' trận hoàn thành, '+missing+' trận đang thiếu chiều ngược lại. Thời gian tính theo đồng hồ mô phỏng. Hụt là số lần vung vợt không tới bóng của cả hai bên. Cột chiêu chỉ tính Soft Reset. Pha chịu ép có ít nhất một Drive hoặc Smash bên kia. Hai cột cuối tính tỷ lệ thắng pha, không thể hiện quan hệ nhân quả.');
const base=group('stage','base');
if(base.length){
console.log('\n## Đối chứng 8 nhân vật\n\n| Nhân vật | Trận | % trận thắng | % pha thắng |\n|---|---:|---:|---:|');
for(const [id,name] of Object.entries(names)){
 const a=base.filter(r=>[r.me,r.ai].includes(id)),sum=f=>a.reduce((n,r)=>n+f(r),0),s=r=>r.me===id?0:1;
 console.log('| '+[name,a.length,pct(sum(r=>+(r.score[s(r)]>r.score[1-s(r)])),a.length),pct(sum(r=>r.points[s(r)]),sum(r=>r.rallies))].join(' | ')+' |');
}}
if(base.length)head('Sàng lọc');
for(const v of 'ABC'){
 const a=group('stage','on').filter(r=>r.v===v);
 line(v+' tắt',group('stage','off').filter(r=>r.v===v));line(v+' bật',a);
 for(const l of [20,30,40])line(v+' mức '+l,a.filter(r=>r.level===l));
}
for(const s of ['double','verify']){
 const a=group('stage',s);if(!a.length)continue;
 head((s==='double'?'Đôi':'Đơn xác nhận')+' · '+a[0].v+' mức '+a[0].level);
 line('Tất cả',a);
 for(const [id,name] of Object.entries(names))line(name,a.filter(r=>[r.me,r.ai].includes(id)));
 for(const rule of ['std','fast'])line(rule==='std'?'Chuẩn':'Nhanh',a.filter(r=>r.rules===rule));
 line('Ghế gần',a.filter(r=>r.me==='mrpick'));line('Ghế xa',a.filter(r=>r.ai==='mrpick'));
 console.log('\nTổng '+a.reduce((n,r)=>n+r.activations,0)+' lần kích hoạt trong '+a.reduce((n,r)=>n+r.resetRallies,0)+' pha.');
}
const fresh=rows.length===832&&rows.every(r=>r.seed>=60000);
if(fresh){
 assert.equal(missing,0);
 assert.equal(new Set(rows.map(r=>r.seed)).size,416);
 assert(rows.every(r=>r.v==='D'&&r.level===20));
 for(const id of Object.keys(names))for(const stage of ['verify','double']){
  const a=group('stage',stage).filter(r=>[r.me,r.ai].includes(id));
  assert.equal(a.length,stage==='verify'?48:56);
  for(const rule of ['std','fast'])for(const first of [0,1]){
   const part=a.filter(r=>r.rules===rule&&r.giao===first);
   assert.equal(part.length,a.length/4);
   if(stage==='double')for(const partner of Object.keys(names).filter(t=>t!==id))
    assert.equal(part.filter(r=>(r.me==='mrpick'?r.mate:r.ai2)===partner).length,2);
  }
 }
 console.log('\nĐã kiểm 416 cặp đổi vai. Với từng đối thủ chính, mỗi đồng đội của Mr.Pick xuất hiện 2 lần trong mỗi tổ hợp luật và bên giao trước.');
}
if(rows.length===2000||rows.length===704||fresh){
 console.log('\n## Độ bất định\n\nKhoảng Wilson 95% tham khảo cho tỷ lệ thắng trận. Các trận đổi ghế dùng chung seed nên giả định độc lập chỉ gần đúng.\n');
 for(const stage of ['verify','double']){
 const a=group('stage',stage),n=a.length,z=1.96,p=a.filter(r=>(r.me==='mrpick')===(r.score[0]>r.score[1])).length/n;
 const mid=(p+z*z/(2*n))/(1+z*z/n),rad=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/(1+z*z/n);
 console.log('- '+(stage==='verify'?'Đơn':'Đôi')+' từ '+pct(mid-rad,1)+' đến '+pct(mid+rad,1)+'.');
 }
 const full=process.argv[3];
 if(full){
 const f=readFileSync(full,'utf8').trim().split(/\r?\n/).map(x=>JSON.parse(x));
 assert.equal(f.length,16);assert.equal(new Set(f.map(r=>r.me+'/'+r.seed)).size,16);
 const small=f.map(r=>seen.get([r.stage,r.v,r.level,r.seed,r.me].join('/')));
 assert(small.every((r,i)=>r&&r.ai===f[i].ai&&r.rules===f[i].rules&&r.giao===f[i].giao));
 head('Kiểm tra riêng cùng 16 lượt, không cộng thêm vào 2.000 trận');
 line('Nhanh',small);line('Đủ hoạt ảnh',f);
 console.log('\nCó '+f.filter((r,i)=>(r.score[0]>r.score[1])===(small[i].score[0]>small[i].score[1])).length+'/16 trận cùng bên thắng. Mẫu này chỉ để phát hiện sai khác giữa hai cách chạy.');
 }
}
if(rows.length===704&&rows.every(r=>r.v==='D')){
 assert.equal(missing,0);
 const c=readFileSync('docs/mr-pick.jsonl','utf8').trim().split(/\r?\n/).map(x=>JSON.parse(x));
 const win=r=>Number((r.me==='mrpick')===(r.score[0]>r.score[1]));
 console.log('\n## So với C trên cùng lịch đấu\n\n| Thể thức | Trận | C thắng | D thắng | C thua → D thắng | C thắng → D thua |\n|---|---:|---:|---:|---:|---:|');
 for(const s of ['verify','double']){
 const a=group('stage',s);assert.equal(a.length,s==='verify'?384:320);
 let up=0,down=0,cw=0,dw=0;
 for(const r of a){
 const old=c.find(t=>t.stage===r.stage&&t.me===r.me&&t.seed===r.seed);
 assert(old&&old.v==='C'&&old.level===20&&r.level===20);
 for(const k of ['ai','mate','ai2','rules','giao'])assert.equal(old[k],r[k]);
 cw+=win(old);dw+=win(r);up+=+(win(r)>win(old));down+=+(win(r)<win(old));
 }
 console.log('| '+[s==='verify'?'Đơn':'Đôi',a.length,cw,dw,up,down].join(' | ')+' |');
 }
 console.log('\nĐã kiểm tra lịch đấu, bên giao trước, luật, đồng đội và seed. Mỗi trận có thể rẽ sang chuỗi ngẫu nhiên khác. Hai thông số thay đổi cùng lúc nên chưa tách được tác động riêng của tốc độ và lực đánh.');
}
