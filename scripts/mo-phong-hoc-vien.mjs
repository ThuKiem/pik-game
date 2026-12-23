// Mô phỏng Học viện: người giả lập 3 mức tay nghề tập từng bài trong Chromium, đo tỉ lệ đạt, thời gian một lượt và lý do hỏng.
// Chạy: node scripts/mo-phong-hoc-vien.mjs [số lượt] [mức,mức] [bài,bài]   (CHROME=<Chrome>, PLAYWRIGHT=<thư mục gói playwright>)
import {createServer} from 'node:http';import {readFile} from 'node:fs/promises';import {extname,join} from 'node:path';import {fileURLToPath} from 'node:url';
const pw=await import(process.env.PLAYWRIGHT?join(process.env.PLAYWRIGHT,'index.mjs'):'playwright'),chromium=pw.chromium||pw.default.chromium;
const SITE=fileURLToPath(new URL('../site',import.meta.url)),M={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.css':'text/css'};
const srv=createServer(async(q,r)=>{try{const p=join(SITE,decodeURIComponent(new URL(q.url,'http://x').pathname)),b=await readFile(p);r.writeHead(200,{'content-type':M[extname(p)]||'application/octet-stream'});r.end(b)}catch{r.writeHead(404);r.end()}});
await new Promise(k=>srv.listen(0,k));
const N=+process.argv[2]||10,LV=(process.argv[3]||'easy,mid,hard,pro').split(','),BAI=(process.argv[4]||['dink','drop','drive','slice','lob','serve','ret','volley','smash','doi'].flatMap(k=>[1,2,3,4,5,6].map(i=>k+'-'+i)).join(',')).split(',');
const TAY={moi:{s:.17,bo:.06,ngam:.35,doc:.72,keo:.2},kha:{s:.1,bo:.02,ngam:.2,doc:.88,keo:.5},gioi:{s:.055,bo:.005,ngam:.1,doc:.97,keo:.85}};
if(process.env.TAY)for(const k in TAY)if(!process.env.TAY.split(',').includes(k))delete TAY[k];
const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:320,height:240}});p.on('pageerror',e=>console.log('LỖI TRANG',e.message));
await p.route(/peerjs|supabase\.co|accounts\.google|fonts\.googleapis/,r=>r.abort());
await p.goto(`http://localhost:${srv.address().port}/index.html#test,5,drill:dink,mid`);await p.waitForFunction(()=>window.__pik&&window.__pik.hvSim,null,{timeout:180000});await p.waitForTimeout(3000);
console.log('bài     mức   tay   đạt    điểm TB  giây  lỗi hay gặp');
for(const bai of BAI)for(const lv of LV)for(const t in TAY){
 const r=await p.evaluate(async([bai,lv,tay,N])=>{const o=[];for(let i=0;i<N;i++)o.push(await window.__pik.hvSim({bai,lv,tay}));return o},[bai,lv,TAY[t],N]);
 const w={};r.flatMap(x=>x.why).forEach(x=>{x=x.replace(/ \d,\d\d s/,'');w[x]=(w[x]||0)+1});const tb=f=>r.reduce((a,x)=>a+f(x),0)/r.length;
 if(r[0].muc!==lv)throw new Error('sai mức '+r[0].muc);console.log(bai.padEnd(8)+lv.padEnd(6)+t.padEnd(6)+(Math.round(tb(x=>x.qua?1:0)*100)+'%').padEnd(7)+tb(x=>x.diem).toFixed(1).padEnd(9)+tb(x=>x.giay).toFixed(0).padEnd(6)+Object.entries(w).sort((a,b)=>b[1]-a[1]).slice(0,4).map(x=>x[0]+' '+x[1]).join(', ')+(r.some(x=>!x.xong)?'  CHƯA XONG':'')+(process.env.NET?' net '+JSON.stringify(r[0].net.slice(0,14)):''))}
await b.close();srv.close();
