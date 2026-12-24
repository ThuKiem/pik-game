// Chỉ biến đổi bản trả về localhost, không sửa game phát hành.
// Từ v.246 Mr.Pick có mô hình thật và chiêu Soft Reset nằm trong game (mức 20). Script chỉ còn gắn bộ đếm, không nạp bản sao Minh nữa.
// Dữ liệu mr-pick*.jsonl trước đó chạy với bản sao Minh; muốn chạy lại đúng lịch cũ thì lấy script ở commit 202cc77.
// Đo lại với mô hình thật: THAT=40 PICK=E-20 OUT=<tệp>.jsonl (seed 110000, đổi bằng SEED=), thêm FULL=1 để chạy đủ hoạt ảnh.
import {readFileSync,appendFileSync,existsSync} from 'node:fs';
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {resolve,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../site/',import.meta.url)), env=process.env;
const req=createRequire(env.PLAYWRIGHT?resolve(env.PLAYWRIGHT,'x.js'):import.meta.url);
const {chromium}=req('playwright-core');
const ids='moon truu lyn su ian kens minh lan'.split(' ');
const variants={A:[1.06,.96,.96,1.25],B:[1.04,.99,.94,1.30],C:[1.08,.93,.98,1.35],D:[1.08,1,1,1.35],E:[1.10,1.02,1.01,1.40]};
const jobs=[];
function pair(stage,v,level,a,b,i,seed,dbl=false){
 const others=ids.filter(x=>x!==a&&x!==b), j=(i*2)%others.length;
 for(const [me,ai] of [[a,b],[b,a]])jobs.push({stage,v,level,me,ai,seed,rules:i%2?'fast':'std',giao:(i>>1)%2,
 ...(dbl?{mate:others[j],ai2:others[(j+1)%others.length]}:{})});
}
for(const [x,a] of ids.entries())for(const [y,b] of ids.entries())if(x<y)
 for(let i=0;i<6;i++)pair('base','B',0,a,b,i,10000+100*x+10*y+i);
for(const v of 'ABC')for(const [x,b] of ids.entries())for(let i=0;i<10;i++){
 const seed=20000+x*100+i;
 pair('off',v,0,'mrpick',b,i,seed);
 pair('on',v,20+10*((i+x)%3),'mrpick',b,i,seed);
}
if(env.PICK){
 const [v,l]=env.PICK.split('-');if(!variants[v]||![20,30,40].includes(+l))throw Error('PICK=B-30');
 for(const [x,b] of ids.entries())for(let i=0;i<44;i++)
 pair(i<20?'double':'verify',v,+l,'mrpick',b,i,30000+x*100+i,i<20);
}
if(env.PICK?.startsWith('D-')){
 if(!env.OUT||env.OUT.endsWith('mr-pick.jsonl'))throw Error('D cần OUT riêng');
 const extra=jobs.filter(j=>j.v==='D');
 jobs.splice(0,jobs.length,...extra);
}
if(env.FRESH){
 if(env.PICK!=='D-20'||!env.OUT?.endsWith('mr-pick-fresh.jsonl')||env.CHECK||env.FULL)throw Error('FRESH cần D-20 và mr-pick-fresh.jsonl');
 jobs.length=0;
 for(const [x,b] of ids.entries())for(let i=0;i<52;i++)
  pair(i<28?'double':'verify','D',20,'mrpick',b,i,60000+x*100+i,i<28);
}
if(env.THAT){
 if(!['D-20','E-20'].includes(env.PICK)||env.FRESH||env.CHECK||!env.OUT)throw Error('THAT cần PICK=D-20 hoặc E-20 và OUT riêng');
 jobs.length=0;const n=+env.THAT>1?+env.THAT:20;
 for(let i=0;i<n;i++)for(const [x,b] of ids.entries())pair(i%2?'double':'verify',env.PICK[0],20,'mrpick',b,i>>1,(+env.SEED||110000)+x*100+i,!!(i%2));
}
if(env.CHECK){
 if(!env.FULL||!env.PICK||!env.OUT||env.OUT.includes('docs/mr-pick.jsonl'))throw Error('CHECK cần FULL, PICK và OUT riêng');
 const subset=jobs.filter(j=>j.stage==='verify'&&j.seed%100===20+ids.indexOf(j.me==='mrpick'?j.ai:j.me)%4);
 jobs.splice(0,jobs.length,...subset);
}
if(env.LOCKER){
 if(env.PICK||env.CHECK||env.FULL||env.FRESH||!env.OUT?.endsWith(env.LOCKER==='repeat'?'loi-choi-repeat.jsonl':env.LOCKER==='tips'?'loi-choi-tips.jsonl':'loi-choi-9.jsonl'))throw Error('LOCKER cần OUT riêng');
 jobs.length=0;
 const roster=[...ids,'mrpick'];
 for(const [x,me] of roster.entries()){
 const foes=roster.filter(k=>k!==me);
 if(['tips','repeat'].includes(env.LOCKER)){ const repeat=env.LOCKER==='repeat';if(repeat&&!['su','lan'].includes(me))continue;
  const tips={moon:'allcourt power',truu:'banger control',lyn:'dinker balanced',su:'allcourt control',ian:'speedster power',kens:'banger balanced',minh:'dinker power',lan:'speedster balanced',mrpick:'allcourt balanced'};
  for(let i=0;i<(repeat?32:16);i++)for(const combo of new Set(['allcourt balanced',tips[me]])){
   const [playstyle,paddle]=combo.split(' '),k=repeat?(i+(i>>3))%4:(x+i+(i>=8?3:0))%4;
   jobs.push({stage:'tips',v:'D',level:20,me,ai:foes[i%8],seed:(repeat?95000:90000)+x*100+i,rules:k%2?'fast':'std',giao:k>>1,playstyle,paddle});
  }
  continue;
 }
 for(let i=0;i<8;i++){
 const ai=foes[i],seed=80000+x*100+i;
 for(const playstyle of ['allcourt','banger','dinker','speedster'])for(const paddle of ['balanced','power','control'])
 jobs.push({stage:'locker',v:'D',level:20,me,ai,seed,rules:(i+x)%2?'fast':'std',giao:((i+x)>>1)%2,playstyle,paddle});
 }
 }
}
const file=env.OUT||'mr-pick.jsonl', key=j=>[j.stage,j.v,j.level,j.seed,j.me,j.playstyle,j.paddle].filter(x=>x!==undefined).join('/');
const done=new Set(existsSync(file)?readFileSync(file,'utf8').trim().split(/\r?\n/).filter(Boolean).map(x=>key(JSON.parse(x))):[]);
if(env.PICK&&!env.CHECK)for(const j of jobs)if(['double','verify'].includes(j.stage)){
 for(const prior of done)if(prior.startsWith(j.stage+'/')&&!prior.startsWith([j.stage,j.v,j.level,''].join('/')))throw Error('PICK đã đổi, cần tệp OUT mới');
}
const pending=jobs.filter(j=>!done.has(key(j))&&(!env.STAGE||env.STAGE.split(',').includes(j.stage))).slice(0,+env.LIMIT||jobs.length);
console.error(pending.length,'trận còn lại');
if(!pending.length)process.exit(0);
let html=readFileSync(root+'index.html','utf8');
function edit(a,b){if(html.split(a).length!==2)throw Error(a);html=html.replace(a,()=>b)}
edit("import {CH,TRAIT} from './nhan-vat.mjs';",`import {CH,TRAIT} from './nhan-vat.mjs';
let mpLog,mpSide,mpUsed=false,mpAttack=false;
function mpFast(B){return ['drive','smash'].includes(B.shot?.kind)||B.special==='speedup'}`);
edit("let special=null;",`let special=null;
 if(mpLog&&!serve&&A.C.key==='mrpick'&&mpFast(B)){mpLog.returns++;
 if(A.spReady&&intent==='giu')mpLog.chances++}`);
edit("{special=sp;tx=clamp(tx*.8,","{special=sp;if(mpLog){mpLog.activations++;mpUsed=true}tx=clamp(tx*.8,");
edit("B.special=special;B.tHit",`if(mpLog&&A.idx!==mpSide&&['drive','smash'].includes(kind)){mpLog.attacks++;mpAttack=true}
 B.special=special;B.tHit`);
edit("fire('point',w,why);dlog",`if(mpLog){mpLog.points[w]++;
 if(mpUsed){mpLog.resetRallies++;mpLog.resetWins+=+(w===mpSide)}
 if(mpAttack){mpLog.underPressure++;mpLog.saved+=+(w===mpSide)}
 mpUsed=mpAttack=false}
 fire('point',w,why);dlog`);
edit('window.__pik.sim=async o=>{',`window.__pik.sim=async o=>{
 const [reach,speed,power,win]=o.params;
 Object.assign(TRAIT.mrpick,{reach,speed,power,win});
 mpSide=o.me==='mrpick'?0:1;if(o.level!==20)throw Error('Soft Reset trong game chỉ có mức 20');mpUsed=mpAttack=false;
 mpLog={points:[0,0],returns:0,chances:0,activations:0,resetRallies:0,resetWins:0,attacks:0,underPressure:0,saved:0};`);
edit('return{score:score.slice(),over:state===', 'return{...mpLog,score:score.slice(),over:state===');
edit('(function f(){R.render(scene,cam);requestAnimationFrame(f)})();console.log(\'DBG\'', "window.mpReady=true;console.log('DBG'");
if(env.LOCKER)edit('await startMatch();const t0=now;',`await startMatch();
 const expected=buildShift(o.build);
 if(P.C.key!==o.me||AI.C.key!==o.ai||Object.keys(expected).some(k=>Math.abs(P.T.shift[k]-expected[k])>1e-7||AI.T.shift[k]!==0))throw Error(JSON.stringify([o,P.T.shift,AI.T.shift]));
 mpLog.shift=P.T.shift;const t0=now;`);
if(!env.FULL){
 // Chỉ cập nhật tư thế tại tiếp xúc và nhả bóng. Giữ nhịp di chuyển, va chạm, vật lý 60 Hz.
 edit('A.mixer.update(dt);sync(A);postIK(A);postIK2(A);if(A.C.dau)dauTick(A,dt)',`A.mixer.update(dt);
 if((A.swing&&!A.swing.done&&A.cur.time>=data.clips[A.swing.n].hit)||(A.srv?.started&&!A.srv.hit&&A.srv.t>=A.srv.tc-A.srv.drop-dt*2)){sync(A);postIK(A);postIK2(A)}`);
 edit('stepKitchen();stepCues();stepHudExtras();stepBallFx();stepStandDot();stepMeRing();','');
 edit("update(1/60);stepCam(1/60);if(state==='over')","update(1/60);if(state==='over')");
}
const server=createServer((q,r)=>{
 const p=resolve(root,'.'+decodeURIComponent(new URL(q.url,'http://localhost').pathname));
 if(!p.startsWith(root)||!existsSync(p)){r.writeHead(404);r.end();return}
 r.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json'})[extname(p)]||'application/octet-stream');
 r.end(p===root+'index.html'?html:readFileSync(p));
});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:env.CHROME,args:['--enable-unsafe-swiftshader']});
let count=0;
async function worker(){
 const page=await browser.newPage({viewport:{width:390,height:844}});
 await page.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
 page.on('pageerror',e=>console.error(e.message));
 await page.goto(origin+'/index.html#test,1,human,hard,std,moon,truu,bot');
 await page.waitForFunction(()=>window.mpReady,null,{timeout:150000});
 while(pending.length){
 const j=pending.shift();
 const r=await page.evaluate(async o=>{
 let a=o.seed;Math.random=()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};
 const {dai,...r}=await window.__pik.sim(o);return r;
 },{...j,params:variants[j.v],diff:'hard',dbl:!!j.mate,steps:160000,build:{playstyle:j.playstyle||'allcourt',paddle:j.paddle||'balanced'}});
 if(!r.over||Object.keys(r.kinds).length<2||r.points[0]+r.points[1]!==r.rallies)throw Error(JSON.stringify({j,r}));
 appendFileSync(file,JSON.stringify({...j,...r})+'\n');
 if(++count%20===0)console.error(count,new Date().toISOString());
 }
 await page.close();
}
try{await Promise.all(Array.from({length:Math.min(pending.length,+env.WORKERS||4)},worker))}
finally{await browser.close();server.close()}
