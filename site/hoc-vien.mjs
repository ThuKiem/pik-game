// Học viện PIK!: nội dung khoa, luật từng bài, chấm huy chương, trình độ và nhận xét.
// Không dùng DOM hay THREE để chạy được trong kiểm thử (src/hoc-vien.test.mjs). Phần nối trận và màn hình ở site/index.html.
// Tọa độ sân (mét): người chơi ở z > 0, HLV ở z < 0, x dương là bên phải người chơi. Sân 6,1 × 13,41 m, bếp 2,13 m mỗi bên.
export const W=6.1,L=13.41,K=2.13,LUOI=.86;
export const CAO=.6; // cú dink "thấp": đỉnh lưới + 60 cm
export const MUC=['easy','mid','hard','pro'];
export const HUY=['','Đã học','Đồng','Bạc','Vàng'];
export const CAN={2:1,3:2,4:3}; // số lượt đạt để có Đồng (Vừa), Bạc (Khó), Vàng (Pro)

// HLV khó dần theo mức: x là độ rộng đưa bóng, T thời gian bay, w xoáy, than tỉ lệ đánh vào thân, loi tỉ lệ HLV tự hỏng trong bài thi, met phần hỏng thêm mỗi mét phải chạy
const HLV={
 easy:{x:.8,T:1.24,w:-8,than:0,loi:.2,met:.16},
 mid:{x:1.2,T:1.1,w:-15,than:0,loi:.12,met:.13},
 hard:{x:1.6,T:.98,w:-20,than:.12,loi:.07,met:.11},
 pro:{x:1.9,T:.92,w:-28,than:.2,loi:.045,met:.095}};

const BEP=[-W/2,W/2,-K,0];
const ben=(s,m)=>s>0?[m,W/2,-K,0]:[-W/2,-m,-K,0];
const trong=(p,z)=>p.x>=z[0]-.03&&p.x<=z[1]+.03&&p.z>=z[2]-.03&&p.z<=z[3]+.03;

export const KHOA={
 dink:{id:'dink',ten:'Dink',vi:'Bỏ nhỏ',hlv:'su',icon:'dink',
  gioi:'Đánh nhẹ cho bóng rơi vào bếp, buộc đối thủ đánh từ dưới lên.',loi:'Giữ bóng thấp trước, rồi hãy nghĩ tới góc.',
  bai:[
   {id:'dink-1',so:1,ten:'Dink thẳng',ngan:'{can} trong 10 bóng rơi vào bếp',kieu:'le',tong:10,can:[7,8,9,10],
    may:'Đưa từng quả dink vào bếp của bạn.',ban:'Đứng sau vạch bếp, đánh Dink {lúc}.',dat:'{can} trong 10 quả rơi vào bếp đối diện.',noi:'Dink nhẹ vào bếp đối diện.'},
   {id:'dink-2',so:2,ten:'Dink chéo sát biên',ngan:'{can} trong 10 bóng rơi vào dải sát biên',kieu:'le',tong:10,can:[6,7,8,9],
    may:'Đưa bóng lần lượt sang hai bên.',ban:'Trượt ngón về phía ô vàng, đánh Dink {lúc}.',dat:'{can} trong 10 quả rơi vào ô vàng sát biên, trong bếp.',noi:'Trượt ngón về phía ô vàng.'},
   {id:'dink-3',so:3,ten:'Giằng bóng',ngan:'Một chuỗi {can} cú, bóng luôn thấp',kieu:'giang',luot:[5,5,4,3],can:[8,12,18,25],
    may:'Dink trả liên tục, càng lâu càng kéo rộng.',ban:'Giữ bóng trong bếp và thấp, chờ nhịp rồi đánh Dink {lúc}.',dat:'Một chuỗi {can} cú liền, không cú nào cao quá 60 cm trên mép lưới. Bạn có {luot} lượt.',noi:'Giữ bóng thấp, không vội.'},
   {id:'dink-4',so:4,ten:'Đổi hướng',ngan:'{can} trong 16 cú vào đúng bên',kieu:'huong',tong:16,can:[9,11,13,15],
    may:'Dink trả liên tục.',ban:'Mỗi cú một ô vàng, trái rồi phải. Trượt ngón theo ô vàng.',dat:'{can} trong 16 cú rơi vào ô vàng.',noi:'Nhìn ô vàng, đổi hướng từng cú.'},
   {id:'dink-5',so:5,ten:'Chờ bóng cao',ngan:'{can} trong 10 lần tấn công đúng lúc',kieu:'cho',tong:10,can:[6,7,8,9],
    may:'Dink thấp, rồi bất ngờ để lộ một quả cao.',ban:'Bóng thấp thì Dink. Bóng cao thì Drive để thành Smash.',dat:'{can} trong 10 lần: giữ dink cho tới khi có bóng cao rồi tấn công vào sân.',noi:'Thấp thì Dink, cao thì Drive.'},
   {id:'dink-6',so:6,ten:'Thi khoa',ngan:'Đấu dink với HLV, chạm {can}',kieu:'thi',can:[5,5,5,5],thi:true,
    may:'Đấu dink thật. HLV chạy càng xa càng dễ hỏng.',ban:'Bóng phải rơi trong bếp. Kéo HLV sang hai bên để ép lỗi.',dat:'Được {can} điểm trước HLV.',noi:'Kéo HLV sang hai bên.'}]}};
export const BAI=Object.fromEntries(Object.values(KHOA).flatMap(k=>k.bai.map(b=>[b.id,{...b,khoa:k.id}])));

// mục tiêu tăng theo mức: can và luot là mảng [Dễ, Vừa, Khó, Pro]; chu() điền số vào câu mô tả
export const muc=(b,lv,k='can')=>b[k]&&b[k][Math.max(0,MUC.indexOf(lv))];
export const chu=(b,k,lv)=>b[k].replace('{can}',muc(b,lv)).replace('{luot}',muc(b,lv,'luot'));

// ---------- một lượt tập ----------
// dua(px): quả HLV mở bóng; tra(px,xa): quả HLV đánh trả (px chỗ người chơi đứng, xa quãng HLV vừa chạy); vung(): ô vàng hiện tại
// cu({x,z,trong,kind,net,grade}): cú của người chơi vừa rơi xuống sân bên kia. Trả {tiep,ok,why}
// hong(why): người chơi mất bóng; hlvHong(): HLV mất bóng. Trả {ok,why}
export function taoLuot(bai,lv='mid',rng=Math.random){
 const b=typeof bai==='string'?BAI[bai]:bai,H=HLV[lv]||HLV.mid,r=()=>rng()*2-1;
 const s={bai:b,can:muc(b,lv),luotCan:muc(b,lv,'luot'),lv,n:0,dat:0,chuoi:0,dai:0,luot:0,ta:0,hlv:0,cham:[],ket:[],log:[],xong:false,qua:false,phia:rng()<.5?-1:1,nhip:0,cao:0,laCao:false};
 const dink=(tx,k=1)=>({tx,tz:K*(.45+.35*rng()),T:H.T*k*(.95+.1*rng()),w:H.w});
 const rong=px=>{const m=b.kieu==='giang'?Math.min(1,.45+s.chuoi*.045):b.kieu==='cho'?.6:1;
  return H.than&&rng()<H.than?px+r()*.2:r()*H.x*m};
 const het=()=>{
  if(b.kieu==='le'||b.kieu==='huong'||b.kieu==='cho'){if(s.n>=b.tong){s.xong=true;s.qua=s.dat>=s.can}}
  else if(b.kieu==='giang'){if(s.dai>=s.can)s.xong=s.qua=true;else if(s.luot>=s.luotCan)s.xong=true}
  else if(s.ta>=s.can||s.hlv>=s.can){s.xong=true;s.qua=s.ta>s.hlv}};
 const dem=ok=>{s.n++;if(ok)s.dat++;s.ket.push(ok)};
 const doiPhia=()=>{s.phia=b.kieu==='huong'&&s.nhip%4===3?s.phia:-s.phia;s.nhip++}; // thỉnh thoảng lặp lại một bên để không đoán trước được
 s.vung=()=>b.id==='dink-2'?ben(s.phia,1.25):b.kieu==='huong'?ben(s.phia,.85):b.kieu==='cho'&&s.laCao?[-W/2,W/2,-L/2,0]:BEP;
 s.dua=px=>{s.laCao=false;
  if(b.kieu==='cho'){s.cao=2+Math.floor(rng()*4);return dink(r()*H.x*.5,1.05)}
  if(b.id==='dink-2')return dink(-s.phia*(.35+rng()*.5)*Math.min(1,H.x),1);
  if(b.id==='dink-1')return dink(r()*H.x,1);
  return dink(r()*H.x*.5,1.05)};
 s.tra=(px=0,xa=0)=>{
  if(b.kieu==='cho'){if(--s.cao<=0){s.laCao=true;return{tx:r()*.9,tz:K+1.5+rng()*.8,T:({easy:1.75,mid:1.6,hard:1.5,pro:1.42})[lv]||1.6,w:0,cao:true}}return dink(rong(px))}
  if(b.kieu==='thi'&&rng()<H.loi+Math.max(0,xa-.8)*H.met)return rng()<.55?{hong:'dai',tx:r()*1.2,tz:K+.55+rng()*.9,T:H.T*1.12,w:0}:{hong:'luoi'};
  return dink(rong(px))};
 s.cu=c=>{
  const ghi=(ok,why,tiep)=>{s.log.push({...c,ok,why});return{ok,why,tiep}};
  const bep=c.trong&&Math.abs(c.z)<=K+.03,ngoai=!c.trong?'Ra ngoài':'Dài quá vùng bếp';
  if(c.trong)s.cham.push({x:c.x,z:c.z,ok:true});
  if(b.kieu==='le'){const ok=bep&&trong(c,s.vung()),why=ok?'':!bep?ngoai:'Chưa sát biên';if(s.cham.length&&c.trong)s.cham.at(-1).ok=ok;dem(ok);if(b.id==='dink-2')doiPhia();het();return ghi(ok,why,false)}
  if(b.kieu==='giang'){
   const thap=c.net==null||c.net<=LUOI+CAO,ok=bep&&thap,why=ok?'':!bep?ngoai:'Bóng cao quá';if(!ok&&c.trong)s.cham.at(-1).ok=false;
   if(ok){s.chuoi++;s.dai=Math.max(s.dai,s.chuoi);het();return ghi(true,'',!s.xong)}
   s.luot++;s.chuoi=0;het();return ghi(false,why,false)}
  if(b.kieu==='huong'){const ok=bep&&trong(c,s.vung()),why=ok?'':!bep?ngoai:'Sai bên';if(!ok&&c.trong)s.cham.at(-1).ok=false;dem(ok);doiPhia();het();return ghi(ok,why,bep&&!s.xong)}
  if(b.kieu==='cho'){const danh=c.kind==='drive'||c.kind==='smash';
   if(s.laCao){const ok=danh&&c.trong,why=ok?'':!danh?'Bỏ lỡ bóng cao':'Ra ngoài';if(!ok&&c.trong)s.cham.at(-1).ok=false;dem(ok);het();return ghi(ok,why,false)}
   if(danh||!bep){if(c.trong)s.cham.at(-1).ok=false;dem(false);het();return ghi(false,danh?'Tấn công quá sớm':ngoai,false)}
   return ghi(true,'',true)}
  // thi: dink phải rơi trong bếp
  if(!bep){if(c.trong)s.cham.at(-1).ok=false;s.hlv++;s.ket.push(false);het();return ghi(false,ngoai,false)}
  return ghi(true,'',true)};
 s.hong=(why,g)=>{s.log.push({ok:false,why,grade:g,mat:true});
  if(b.kieu==='giang'){s.luot++;s.chuoi=0}else if(b.kieu==='thi'){s.hlv++;s.ket.push(false)}else{dem(false);if(b.id==='dink-2'||b.kieu==='huong')doiPhia()}
  het();return{ok:false,why}};
 s.hlvHong=()=>{if(b.kieu==='thi'){s.ta++;s.ket.push(true);het();return{ok:true,why:'HLV đánh hỏng'}}return{ok:null,why:'HLV đánh hỏng'}};
 s.dong=()=>{ // chữ và dãy chấm trên khung bài
  if(b.kieu==='giang')return{dem:'Lượt '+Math.min(s.luot+1,s.luotCan)+'/'+s.luotCan,phu:'Chuỗi '+s.chuoi+' · dài nhất '+s.dai,cham:Array.from({length:s.can},(_,i)=>i<s.chuoi?'ok':i===s.chuoi?'now':'')};
  if(b.kieu==='thi')return{dem:s.ta+' – '+s.hlv,phu:'Chạm '+s.can+' trước là đạt',cham:Array.from({length:s.can},(_,i)=>i<s.ta?'ok':i<s.hlv?'no':'')};
  return{dem:(b.kieu==='huong'?'Cú ':'Bóng ')+Math.min(s.n+1,b.tong)+'/'+b.tong,phu:'Đúng '+s.dat+' · cần '+s.can,cham:Array.from({length:b.tong},(_,i)=>i<s.ket.length?(s.ket[i]?'ok':'no'):i===s.n?'now':'')}};
 s.diem=()=>b.kieu==='giang'?s.dai:b.kieu==='thi'?s.ta:s.dat;
 return s}

// ---------- tiến độ và huy chương ----------
// {v:1, b:{<mã bài>:{h:huy chương 0..4, d:{mid,hard,pro: số lượt đạt}, ng:[ngày có lượt đạt Pro], tot:{mức:điểm cao nhất}, n:số lượt tập}}}
export const rong=()=>({v:1,b:{}});
export function chuanHoa(d){const o=rong();if(!d||typeof d!=='object'||!d.b||typeof d.b!=='object')return o;
 for(const id of Object.keys(BAI)){const x=d.b[id];if(!x||typeof x!=='object')continue;const so=v=>Math.max(0,Math.floor(+v||0));
  o.b[id]={h:Math.min(4,so(x.h)),d:{mid:so(x.d?.mid),hard:so(x.d?.hard),pro:so(x.d?.pro)},ng:(Array.isArray(x.ng)?x.ng:[]).map(String).slice(0,3),tot:Object.fromEntries(MUC.filter(m=>x.tot?.[m]!=null).map(m=>[m,so(x.tot[m])])),n:so(x.n)}}
 return o}
// Đạt ở mức cao thì tính luôn cho các mức thấp hơn. Vàng cần 3 lượt, có ít nhất 2 ngày khác nhau.
export function ghiLuot(data,id,lv,qua,diem,ngay){
 const o=chuanHoa(data),x=o.b[id]||(o.b[id]={h:0,d:{mid:0,hard:0,pro:0},ng:[],tot:{},n:0}),truoc=x.h,m=MUC.indexOf(lv);
 x.n++;x.tot[lv]=Math.max(x.tot[lv]||0,diem);
 if(qua){for(const k of['mid','hard','pro'])if(MUC.indexOf(k)<=m)x.d[k]++;
  if(lv==='pro'&&!x.ng.includes(ngay))x.ng=[...x.ng,ngay].slice(-3);
  const h=x.d.pro>=CAN[4]&&x.ng.length>=2?4:x.d.hard>=CAN[3]?3:x.d.mid>=CAN[2]?2:1;x.h=Math.max(x.h,h)}
 return{data:o,truoc,sau:x.h}}
export function buocToi(data,id){const x=chuanHoa(data).b[id]||{h:0,d:{mid:0,hard:0,pro:0},ng:[]};
 if(x.h>=4)return null;
 if(x.h>=3)return{huy:'Vàng',co:Math.min(x.d.pro,CAN[4]),can:CAN[4],noi:x.d.pro>=CAN[4]?'Đủ lượt rồi. Đạt thêm một lượt mức Pro vào ngày khác.':'Đạt ở mức Pro 3 lượt, có ít nhất 2 ngày khác nhau.'};
 if(x.h>=2)return{huy:'Bạc',co:Math.min(x.d.hard,CAN[3]),can:CAN[3],noi:'Đạt ở mức Khó trong 2 lượt khác nhau.'};
 return{huy:'Đồng',co:0,can:1,noi:'Đạt bài này ở mức Vừa.'}}
const NANG=[0,.12,.38,.68,1];
export function trinhDo(data,khoa){const b=KHOA[khoa].bai,o=chuanHoa(data);return Math.round((2+3.5*b.reduce((a,x)=>a+NANG[o.b[x.id]?.h||0],0)/b.length)*10)/10}
export const baiKe=(data,khoa)=>{const o=chuanHoa(data),b=KHOA[khoa].bai;for(const h of[2,3,4]){const x=b.find(y=>(o.b[y.id]?.h||0)<h);if(x)return x.id}return b[0].id};

// ---------- HLV nhận xét: chọn lỗi rõ nhất của lượt ----------
export function nhanXet(s){
 const cu=s.log,n=cu.length;if(!n)return'Chưa có cú nào để nhận xét. Thử lại nhé.';
 const dem=f=>cu.filter(f).length,som=dem(c=>c.grade==='early'),muon=dem(c=>c.grade==='late'),cao=dem(c=>c.why==='Bóng cao quá'),dai=dem(c=>c.why==='Dài quá vùng bếp'||c.why==='Ra ngoài'),
  khong=dem(c=>c.why==='Chưa bấm'),voi=dem(c=>c.why==='Tấn công quá sớm'),lo=dem(c=>c.why==='Bỏ lỡ bóng cao'),sai=dem(c=>c.why==='Sai bên'||c.why==='Chưa sát biên'),
  roi=s.cham,phai=roi.filter(p=>p.x>.3).length,trai=roi.filter(p=>p.x<-.3).length;
 const y=[
  [khong*3,`Có ${khong} quả bạn chưa bấm. Bóng qua lưới là chuẩn bị nút ngay.`],
  [voi*2.5,`${voi} lần bạn tấn công khi bóng còn thấp. Cứ dink tiếp, quả cao sẽ tới.`],
  [lo*2.5,`${lo} lần có bóng cao mà bạn vẫn dink. Thấy bóng bổng thì nhấn Drive.`],
  [sai*2,`${sai} cú chưa vào ô vàng. Trượt ngón xa hơn một chút về phía ô.`],
  [cao*2.5,`${cao} cú bay cao hơn mức cho phép. Dink nhẹ khi đứng sát vạch bếp.`],
  [muon*1.6,`${muon} trong ${n} cú thả muộn, bóng dễ vào lưới. Thả tay sớm hơn một nhịp.`],
  [som*1.6,`${som} trong ${n} cú thả sớm, bóng dễ dài. Chờ thêm một nhịp rồi thả.`],
  [dai*1.8,`${dai} cú rơi quá vùng bếp. Canh đúng nhịp để bóng rơi gần lưới.`]].sort((a,b)=>b[0]-a[0])[0];
 if(y[0]>=3||(!s.qua&&y[0]>0))return y[1];
 if(['giang','thi'].includes(s.bai.kieu)&&roi.length>=8&&Math.max(phai,trai)>=roi.length*.62){const p=phai>trai;return`${p?phai:trai} trong ${roi.length} cú rơi về bên ${p?'phải':'trái'}. Kéo vài cú sang ${p?'trái':'phải'} để HLV phải chạy.`}
 return s.qua?'Nhịp đều, bóng gọn trong bếp. Thử mức khó hơn xem sao.':'Gần được rồi. Giữ nhịp này và tập thêm một lượt.'}
export function soLieu(s){const c=s.log.filter(x=>x.net!=null),nhip=s.log.filter(x=>x.grade),dung=nhip.filter(x=>x.grade==='ok').length;
 const tb=c.length?Math.round(c.reduce((a,x)=>a+Math.max(0,x.net-LUOI),0)/c.length*100):null,b=s.bai;
 return[{v:b.kieu==='giang'?String(s.dai):b.kieu==='thi'?s.ta+' – '+s.hlv:s.dat+' / '+b.tong,t:b.kieu==='giang'?'cú liên tiếp, dài nhất':b.kieu==='thi'?'bạn – HLV':'lần đúng'},{v:tb==null?'–':tb+' cm',t:'cao qua lưới, trung bình'},{v:dung+' / '+nhip.length,t:'cú đúng nhịp'}]}
