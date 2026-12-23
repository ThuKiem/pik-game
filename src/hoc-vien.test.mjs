// Học viện mới (site/hoc-vien.mjs): nội dung khoa, luật từng kiểu bài, huy chương, trình độ, nhận xét.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import * as H from '../site/hoc-vien.mjs';
const gieo=(n=1)=>()=>{n=(n*1664525+1013904223)%4294967296;return n/4294967296}; // chuỗi ngẫu nhiên lặp lại được
const cu=(o={})=>({x:0,z:-1.2,trong:true,kind:'dink',net:1,grade:'ok',...o});

test('mục tiêu tăng theo mức và câu mô tả ghi đúng số',()=>{for(const b of Object.values(H.BAI)){for(let i=1;i<4;i++)assert.ok(b.can[i]>=b.can[i-1]);for(const lv of H.MUC)for(const k of['ngan','dat']){if(!b[k].includes('{can}'))continue;const t=H.chu(b,k,lv);assert.ok(!/[{}]|undefined/.test(t),t);assert.ok(t.includes(String(H.muc(b,lv))),t)}}
 assert.equal(H.taoLuot('dink-3','pro',gieo()).can,25)});
test('khoa Dink có đủ 6 bài theo thứ tự, bài cuối là thi khoa',()=>{
 const b=H.KHOA.dink.bai;assert.deepEqual(b.map(x=>x.so),[1,2,3,4,5,6]);assert.ok(b[5].thi);
 for(const x of b){assert.ok(H.BAI[x.id].khoa==='dink');for(const k of['ten','ngan','may','ban','dat','noi'])assert.ok(x[k],x.id+' '+k)}});
test('bóng HLV đưa và đánh trả luôn rơi trong sân của người chơi',()=>{
 for(const lv of H.MUC)for(const b of Object.keys(H.BAI)){const s=H.taoLuot(b,lv,gieo(7));
  for(let i=0;i<200;i++){const f=i%5?s.tra(.5,1):s.dua(.5);if(f.hong)continue;assert.ok(Math.abs(f.tx)<=H.W/2+.4&&f.tz>0&&f.tz<H.L/2&&f.T>.5,lv+b+JSON.stringify(f));if(!f.cao&&b.startsWith('dink'))assert.ok(f.tz<H.K)}}});
test('HLV mức cao đánh nhanh hơn và rộng hơn',()=>{
 const do_=lv=>{const s=H.taoLuot('dink-1',lv,gieo(3));let T=0,x=0;for(let i=0;i<300;i++){const f=s.dua(0);T+=f.T;x+=Math.abs(f.tx)}return[T,x]};
 const m=H.MUC.map(do_);for(let i=1;i<4;i++){assert.ok(m[i][0]<m[i-1][0]);assert.ok(m[i][1]>m[i-1][1])}});
test('Dink thẳng: đủ 10 bóng thì xong, 8 quả vào bếp là đạt',()=>{
 for(const[n,q]of[[8,true],[7,false]]){const s=H.taoLuot('dink-1','mid',gieo());for(let i=0;i<10;i++){assert.ok(!s.xong);const r=s.cu(cu({z:i<n?-1.2:-3}));assert.equal(r.tiep,false)}assert.ok(s.xong);assert.equal(s.qua,q);assert.equal(s.diem(),n)}});
test('Dink chéo: phải rơi vào dải sát biên đang sáng, mỗi quả đổi bên',()=>{
 const s=H.taoLuot('dink-2','mid',gieo()),z=s.vung(),x=(z[0]+z[1])/2;assert.equal(s.cu(cu({x:0})).why,'Chưa sát biên');assert.notEqual(Math.sign((s.vung()[0]+s.vung()[1])/2),Math.sign(x));
 assert.equal(s.cu(cu({x:-x})).ok,true)});
test('Giằng 12 cú: bóng cao hay ra ngoài thì mất chuỗi, lỗi của HLV thì giữ chuỗi',()=>{
 const s=H.taoLuot('dink-3','mid',gieo());for(let i=0;i<5;i++)assert.ok(s.cu(cu()).tiep);
 assert.equal(s.hlvHong().ok,null);assert.equal(s.chuoi,5);
 assert.equal(s.cu(cu({net:H.LUOI+H.CAO+.1})).why,'Bóng cao quá');assert.equal(s.chuoi,0);assert.equal(s.luot,1);
 for(let i=0;i<11;i++)assert.ok(s.cu(cu()).tiep);assert.equal(s.cu(cu()).tiep,false);assert.ok(s.xong&&s.qua);
 const t=H.taoLuot('dink-3','mid',gieo());for(let i=0;i<5;i++)t.hong('Chưa bấm');assert.ok(t.xong&&!t.qua)});
test('Đổi hướng: sai bên vẫn đánh tiếp, ra ngoài bếp thì dừng pha',()=>{
 const s=H.taoLuot('dink-4','mid',gieo()),z=s.vung(),x=(z[0]+z[1])/2,r=s.cu(cu({x:-x}));assert.deepEqual([r.ok,r.why,r.tiep],[false,'Sai bên',true]);assert.equal(s.cu(cu({z:-3})).tiep,false);
 while(!s.xong){const v=s.vung();s.cu(cu({x:(v[0]+v[1])/2}))}assert.equal(s.n,16);assert.equal(s.dat,14);assert.ok(s.qua)});
test('Chờ bóng cao: dink khi thấp, tấn công khi cao',()=>{
 const s=H.taoLuot('dink-5','mid',gieo());s.dua(0);assert.equal(s.cu(cu({kind:'drive',z:-5})).why,'Tấn công quá sớm');
 s.dua(0);let f;do{assert.ok(s.cu(cu()).tiep);f=s.tra(0,0)}while(!f.cao);assert.ok(f.tz>H.K);assert.equal(s.cu(cu()).why,'Bỏ lỡ bóng cao');
 s.dua(0);while(!s.tra(0,0).cao);assert.equal(s.cu(cu({kind:'smash',z:-5})).ok,true);assert.equal(s.dat,1);assert.equal(s.n,3)});
test('Thi khoa: chạm 5, dink ra ngoài bếp mất điểm, HLV hỏng được điểm',()=>{
 const s=H.taoLuot('dink-6','mid',gieo());assert.ok(s.cu(cu()).tiep);assert.equal(s.cu(cu({z:-3})).tiep,false);assert.equal(s.hlv,1);
 for(let i=0;i<5;i++)assert.equal(s.hlvHong().ok,true);assert.ok(s.xong&&s.qua);
 const t=H.taoLuot('dink-6','mid',gieo());for(let i=0;i<5;i++)t.hong('Chưa bấm');assert.ok(t.xong&&!t.qua)});
test('Thi khoa: HLV chạy xa thì dễ hỏng hơn',()=>{const s=H.taoLuot('dink-6','mid',gieo(9));const d=xa=>{let n=0;for(let i=0;i<2000;i++)if(s.tra(0,xa).hong)n++;return n};assert.ok(d(2.5)>d(0)*1.8)});
test('huy chương: Dễ là Đã học, Vừa là Đồng, Khó 2 lượt là Bạc, Pro 3 lượt trong 2 ngày là Vàng',()=>{
 let d=null;const g=(lv,q=true,ng='2026-12-22')=>{const r=H.ghiLuot(d,'dink-1',lv,q,9,ng);d=r.data;return r.sau};
 assert.equal(g('mid',false),0);assert.equal(g('easy'),1);assert.equal(g('mid'),2);assert.equal(g('hard'),2);assert.equal(g('hard'),3);
 assert.equal(g('pro'),3);assert.equal(g('pro'),3);assert.equal(g('pro'),3);assert.match(H.buocToi(d,'dink-1').noi,/ngày khác/);assert.equal(g('pro',true,'2026-12-23'),4);assert.equal(H.buocToi(d,'dink-1'),null);
 assert.equal(g('easy',false),4,'không tụt huy chương')});
test('trình độ từ 2.0 tới 5.5 và chỉ tăng',()=>{
 let d=H.rong(),t=H.trinhDo(d,'dink');assert.equal(t,2);
 for(const ng of['a','b','c'])for(const b of H.KHOA.dink.bai){d=H.ghiLuot(d,b.id,'pro',true,9,ng).data;const u=H.trinhDo(d,'dink');assert.ok(u>=t);t=u}assert.equal(t,5.5)});
test('dữ liệu hỏng hay lạ không làm vỡ tiến độ',()=>{
 for(const x of[null,1,'x',{},{b:5},{b:{la:{h:4}}},{b:{'dink-1':null}}])assert.deepEqual(H.chuanHoa(x),{v:1,cap:1,b:{}});
 const o=H.chuanHoa({b:{'dink-1':{h:99,d:{hard:'x'},ng:5,tot:{pro:-3}}}}).b['dink-1'];assert.equal(o.h,4);assert.equal(o.d.hard,0);assert.deepEqual(o.ng,[]);assert.equal(o.tot.pro,0)});
test('bài nên tập: đi lần lượt, lấy đủ Đồng rồi tới Bạc',()=>{
 let d=H.rong();assert.equal(H.baiKe(d,'dink'),'dink-1');d=H.ghiLuot(d,'dink-1','mid',true,9,'a').data;assert.equal(H.baiKe(d,'dink'),'dink-2');
 for(const b of H.KHOA.dink.bai)d=H.ghiLuot(d,b.id,'mid',true,9,'a').data;assert.equal(H.baiKe(d,'dink'),'dink-1')});
test('nhận xét nêu đúng lỗi chính và hướng rơi',()=>{
 const s=H.taoLuot('dink-1','mid',gieo());for(let i=0;i<4;i++)s.hong('Chưa bấm');assert.match(H.nhanXet(s),/chưa bấm/);
 const t=H.taoLuot('dink-3','mid',gieo());for(let i=0;i<12;i++)t.cu(cu({x:i<9?1.4:-1.2}));assert.match(H.nhanXet(t),/9 trong 12 cú rơi về bên phải.*sang trái/);
 assert.equal(H.soLieu(t)[0].v,'12')});
test('số đo sân khớp sân pickleball và lõi vật lý',async()=>{const P=await import('../site/shared/pik-shared.js');const ph=P.PHYS||{};assert.equal(H.W,6.1);assert.equal(H.K,2.13);assert.ok(Math.abs(H.L-13.41)<.02);if(ph.NETH)assert.ok(Math.abs(ph.NETH-H.LUOI)<.06,'lưới '+ph.NETH)});
test('trang game: hình, khóa lưu và mục Cú đánh trong Hướng dẫn',()=>{
 const t=readFileSync(new URL('../site/index.html',import.meta.url),'utf8');
 for(const f of['drills/slice.webp','drills/dink.webp','hoc-vien/huy-dong.webp','hoc-vien/huy-bac.webp','hoc-vien/huy-vang.webp'])assert.ok(existsSync(new URL('../site/'+f,import.meta.url)),f);
 assert.match(t,/ACC_KEYS=\[[^\]]*'pik_hoc_vien'/);assert.match(t,/id="how-tab-shot"/);assert.doesNotMatch(t,/0,40 giây ở mức Vừa/)});
// ---------- khoa khai báo bằng dữ liệu ----------
const giua=z=>({x:(z[0]+z[1])/2,z:(z[2]+z[3])/2});
test('mỗi khoa 6 bài, có HLV, hình, và bài cuối là thi khoa',()=>{
 const hlv=new Set();for(const k of Object.values(H.KHOA)){assert.deepEqual(k.bai.map(b=>b.so),[1,2,3,4,5,6],k.id);assert.ok(k.bai[5].thi,k.id);assert.ok(existsSync(new URL(`../site/drills/${k.icon}.webp`,import.meta.url)),k.icon);hlv.add(k.hlv);
  for(const b of k.bai)for(const f of['ten','ngan','may','ban','dat','noi','kieu'])assert.ok(b[f],b.id+' '+f)}assert.equal(hlv.size,8,'dùng đủ 8 nhân vật làm HLV')});
test('đánh đúng cú vào giữa ô vàng thì qua được mọi bài ở mọi mức',()=>{
 for(const id of Object.keys(H.BAI))for(const lv of H.MUC){const s=H.taoLuot(id,lv,gieo(11));let i=0;s.dua(0);
  while(!s.xong&&i++<900){if(s.ke&&s.ke.nhuong){s.nhuong(false);if(!s.xong)s.dua(0);continue}const r=s.cu(cu({...giua(s.dich()),kind:s.kind(),net:H.LUOI+.2,vole:s.choVole()}));if(r.tiep){const f=s.tra(0,0);if(f.hong){s.hlvHong();if(!s.xong)s.dua(0)}}else if(!s.xong)s.dua(0)}
  assert.ok(s.xong&&s.qua,id+' '+lv+' '+JSON.stringify(s.log.find(x=>!x.ok)))}});
test('không bấm gì thì không qua được bài nào',()=>{
 for(const id of Object.keys(H.BAI)){const s=H.taoLuot(id,'easy',gieo(5));let i=0;while(!s.xong&&i++<100)s.hong('Chưa bấm');assert.ok(s.xong&&!s.qua,id)}});
test('chọn cú: đánh sai cú thì báo lý do',()=>{
 for(const id of['drive-4','slice-4','lob-6']){const s=H.taoLuot(id,'mid',gieo(3)),sai=s.bai.nut.find(k=>!s.ke.nut.includes(k)),r=s.cu(cu({...giua(s.dich()),kind:sai}));assert.equal(r.ok,false);assert.equal(r.why,s.log[0].why);assert.match(r.why,/nên|Lệnh/)}});
test('phối hợp: phải đủ các cú, HLV không đỡ được cú trước thì vẫn tính',()=>{
 const s=H.taoLuot('drop-5','mid',gieo());s.dua(0);assert.equal(s.cu(cu({kind:'drop'})).tiep,true);assert.deepEqual(s.nut(),['dink']);assert.equal(s.dat,0);assert.equal(s.cu(cu()).tiep,false);assert.equal(s.dat,1);
 s.dua(0);s.cu(cu({kind:'drop'}));assert.equal(s.hlvHong().ok,true);assert.equal(s.dat,2);s.dua(0);assert.equal(s.hlvHong().ok,null);assert.equal(s.n,2);
 assert.equal(s.cu(cu({kind:'drop',z:-4})).why,'Dài quá vùng bếp');assert.equal(s.b,0)});
test('bài đánh sau khi nảy thì chờ nảy, bóng bổng thì được đập ngay',()=>{
 const s=H.taoLuot('drive-5','mid',gieo());s.dua(0);assert.equal(s.choNay(),true);s.cu(cu({kind:'drive',z:-5}));s.tra(0,0);assert.equal(s.choNay(),false)});

test('bài mở theo cấp, bài đã có huy chương thì vẫn mở',()=>{
 let d=H.rong();for(const k of Object.values(H.KHOA))assert.deepEqual(k.bai.map(b=>H.moBai(d,b.id)),[true,true,false,false,false,false]);
 assert.equal(H.moBai(H.lenCap(d,2),'drop-3'),true);assert.equal(H.moBai(H.lenCap(d,2),'drop-4'),false);assert.equal(H.moBai(H.lenCap(d,4),'drop-6'),true);
 d=H.ghiLuot(d,'dink-6','easy',true,5,'a').data;assert.equal(H.moBai(d,'dink-6'),true)});
test('điều kiện thi đạt được chỉ với các bài đã mở ở cấp đó',()=>{
 for(const c of[1,2,3,4,5]){const n=Object.keys(H.BAI).filter(id=>H.KHOA[H.BAI[id].khoa]&&H.CAPBAI[H.BAI[id].so]<=c).length;assert.ok(n>=(H.DKTHI[c].dong||H.DKTHI[c].bac),`cấp ${c}: ${n} bài`)}
 let d=H.rong();assert.equal(H.duThi(d).du,false);for(const k of['dink','drop','drive','lob'])for(const i of[1,2])d=H.ghiLuot(d,k+'-'+i,'mid',true,9,'a').data;assert.equal(H.duThi(d).du,true);
 d=H.lenCap(d,2);assert.equal(d.cap,2);assert.equal(H.duThi(d).du,false);assert.equal(H.lenCap(d,1).cap,2,'không tụt cấp');assert.equal(H.duThi(H.totNghiep(H.lenCap(d,5))),null)});
test('kiểm tra đầu vào xếp cấp 1 đến 3; mọi phần thi đều có bài',()=>{
 assert.deepEqual([0,8,9,12,13,15].map(H.xepCap),[1,1,2,2,3,3]);for(const c in H.KYTHI)for(const p of H.KYTHI[c].phan)assert.equal(H.BAI[p].khoa,'cap');
 const d=H.lenCap(H.rong(),3,true);assert.equal(H.chuanHoa(d).xep,1);assert.equal(H.chuanHoa({cap:99,b:{}}).cap,5)});
test('học tiếp: đi đều các khoa, chỉ chọn bài đã mở',()=>{let d=H.rong();const da=new Set();for(let i=0;i<10;i++){const id=H.hocTiep(d);assert.ok(H.moBai(d,id));da.add(H.BAI[id].khoa);d=H.ghiLuot(d,id,'mid',true,9,'a').data}assert.equal(da.size,Object.keys(H.KHOA).length)});
test('giao bóng: ô giao đổi bên, ra ngoài ô là giao hỏng',()=>{
 const s=H.taoLuot('serve-1','mid',gieo());s.hop=-1;assert.equal(s.cu(cu({x:-1.5,z:-5,kind:'dink'})).ok,true);s.hop=1;assert.equal(s.cu(cu({x:-1.5,z:-5,kind:'dink'})).why,'Giao hỏng');assert.equal(s.cu(cu({x:1.5,z:-5,kind:'drive'})).ok,true)});
test('vô lê: để bóng nảy là hỏng; bóng trong bếp thì phải chờ nảy',()=>{
 const s=H.taoLuot('volley-1','mid',gieo());assert.match(s.cu(cu({vole:false,z:-4})).why,/đã nảy/);assert.equal(s.cu(cu({vole:true,z:-4})).ok,true);
 const t=H.taoLuot('volley-5','mid',gieo());while(t.ke.vole!==false)t.hong('x');assert.equal(t.cu(cu({vole:true})).why,'Phải chờ bóng nảy')});

test('giáo án ngày: ba phần theo thứ tự, bài giữa lấy từ khoa nhiều lỗi nhất 3 ngày gần đây',()=>{
 const D='2026-12-22';let d=H.rong();assert.equal(H.phanNgay(H.giaoAn(d,D)),'ngay-kd');assert.equal(H.giaoAn(d,D).bai,H.hocTiep(d));
 d=H.ghiLoi(d,'2026-12-21','lob',4);d=H.ghiLoi(d,'2026-12-18','drive',50);assert.equal(H.giaoAn(d,D).bai,'lob-1');assert.equal(H.khoaLoi(d,'2026-12-20').khoa,'drive');
 d=H.xongPhan(d,D,'ngay-th');assert.equal(H.giaoAn(d,D).p,0,'chưa tới lượt thì không tính');
 d=H.xongPhan(d,D,'ngay-kd');d=H.ghiLoi(d,D,'dink',99);assert.equal(H.phanNgay(H.giaoAn(d,D)),'lob-1','trong ngày không đổi bài');d=H.xongPhan(d,D,'lob-1');d=H.xongPhan(d,D,'ngay-th');
 assert.equal(H.phanNgay(H.giaoAn(d,D)),null);assert.equal(d.nx,1);assert.equal(H.giaoAn(d,'2026-12-23').p,0);assert.equal(H.chuanHoa(d).nx,1)});
test('sổ tay: gộp theo tuần, giữ có hạn',()=>{
 assert.equal(H.dauTuan('2026-12-22'),'2026-12-21');assert.equal(H.dauTuan('2026-12-27'),'2026-12-21');
 const s=H.taoLuot('dink-1','mid',gieo());for(let i=0;i<10;i++)s.cu(cu({z:i<7?-1:-4}));let d=H.ghiSo(H.rong(),'2026-12-22',s);const x=d.so['2026-12-21'];assert.equal(x.cu,10);assert.equal(x.dung,7);assert.equal(x.loi['Dài quá vùng bếp'],3);assert.equal(d.loi['2026-12-22'].dink,3);
 for(let i=1;i<29;i++)for(const m of['01','02','03','04'])d=H.ghiSo(d,`2027-${m}-${String(i).padStart(2,'0')}`,s);assert.ok(Object.keys(d.so).length<=12&&Object.keys(d.loi).length<=7);assert.ok(JSON.stringify(d).length<6000)});
test('nhường bóng: không bấm là đúng, bấm là sai',()=>{const s=H.taoLuot('doi-3','mid',gieo());while(!s.ke.nhuong)s.cu(cu({z:-4,kind:'drive'}));const n=s.dat;assert.equal(s.nhuong(false).ok,true);assert.equal(s.dat,n+1);while(!s.ke.nhuong)s.cu(cu({z:-4,kind:'drive'}));assert.match(s.cu(cu()).why,/đồng đội/)});
test('thi tốt nghiệp: thắng 2 trong 3 trận',()=>{
 const s=H.taoLuot('cap-5b','pro',gieo());for(let i=0;i<5;i++)s.hlvHong();assert.deepEqual([s.tr[0],s.ta,s.xong],[1,0,false]);for(let i=0;i<5;i++)s.hong('x');assert.equal(s.xong,false);for(let i=0;i<5;i++)s.hlvHong();assert.ok(s.xong&&s.qua);assert.equal(s.diem(),2)});
test('bài lẻ cũ từ 2 sao được tính Đã học, không hạ huy chương đang có',()=>{
 let d=H.ghiLuot(H.rong(),'dink-1','mid',true,9,'2026-12-22').data;d=H.chuyenCu(d,{dink:3,lob:2,smash:1});assert.equal(d.b['dink-1'].h,2);assert.equal(d.b['lob-1'].h,1);assert.equal(d.b['smash-1'],undefined);
 assert.equal(H.canOn(d,'dink-1','2026-12-30'),false);assert.equal(H.canOn(d,'dink-1','2027-01-20'),true)});

test('thử thách tuần: cùng tuần cùng chuỗi bóng, đổi tuần đổi chủ đề, giữ kỷ lục theo mức',()=>{
 const day=ng=>{const s=H.taoLuot(H.baiTuan(ng).id,'hard',H.gieoTuan(ng,'hard')),o=[];while(!s.xong){o.push(s.ke.lenh,s.dua(0).tx);s.hong('x')}return JSON.stringify(o)};
 assert.equal(day('2026-12-21'),day('2026-12-27'));assert.notEqual(day('2026-12-21'),day('2026-12-28'));assert.notEqual(H.baiTuan('2026-12-22').id,H.baiTuan('2026-12-29').id);
 assert.equal(H.diemChuoi([1,1,0,1]),32);assert.equal(H.diemChuoi(Array(20).fill(true)),370);
 let g=H.ghiTuan(H.rong(),'2026-12-22','mid',120);assert.ok(g.moi);g=H.ghiTuan(g.data,'2026-12-25','mid',90);assert.equal(g.moi,false);assert.equal(H.kyLuc(g.data,'2026-12-27','mid'),120);assert.equal(H.kyLuc(g.data,'2026-12-27','hard'),0);assert.equal(H.kyLuc(g.data,'2026-12-28','mid'),0)});
