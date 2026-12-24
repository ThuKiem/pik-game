// node tb.mjs <site> <out> [co,..] [states,..] [don|doi] [court]
import {createServer} from 'node:http';import {readFile} from 'node:fs/promises';import path from 'node:path';import {mkdirSync,writeFileSync} from 'node:fs';
import pw from '/opt/node-tools/node_modules/playwright/index.js';
const [SITE,OUT,coS,stS,mdS,court='singapore',tai='']=process.argv.slice(2);
const CO=(coS&&coS!=='all'?coS:'320x640,390x844,430x932,768x1024,568x320,667x375,844x390,942x435,1024x768,1366x768,1920x1080').split(',').map(s=>s.split('x').map(Number));
const L={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.woff2':'font/woff2','.svg':'image/svg+xml'};
const sv=createServer(async(q,r)=>{try{let f=path.join(SITE,decodeURIComponent(new URL(q.url,'http://x').pathname));let b=await readFile(f);if(f.endsWith('/index.html')&&path.dirname(f)===path.resolve(SITE))b=Buffer.from(b.toString().replace('window.__pik={showOver','window.__ev=s=>eval(s);window.__pik={showOver'));r.writeHead(200,{'content-type':L[path.extname(f)]||'application/octet-stream'});r.end(b)}catch{r.writeHead(404);r.end()}});
await new Promise(k=>sv.listen(0,'127.0.0.1',k));const url=`http://127.0.0.1:${sv.address().port}/index.html`;
const br=await pw.chromium.launch({executablePath:'/home/user/cong-cu/chrome-headless-shell/linux-148.0.7778.97/chrome-headless-shell-linux64/chrome-headless-shell',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
mkdirSync(OUT,{recursive:true});
const off=`for(const i of['toast','hint','srvc','sbar','serveHelp','relc','dailyTag','tcard','dh','hand'])if($(i))$(i).hidden=true;$('ptc').className='ptc';$('tourTag').hidden=true;$('pops').innerHTML='';if($('svxNote'))$('svxNote').hidden=true;if($('mpWaveFx'))$('mpWaveFx').hidden=true;$('hud').hidden=false;document.body.classList.remove('drilling','hocchoi');`;
const ST={
 op:`ptCall('op','0 – 1','Quá 10 giây chưa giao');`,
 me:`ptCall('me','10 – 9','Đối thủ không tới kịp',true);`,
 so:`ptCall('so','10 – 10','Ra ngoài',false,'Người giao thứ hai');`,
 win:`ptCall('win','11 – 9','Bóng không qua lưới');`,
 lose:`ptCall('lose','9 – 11','Vô lê trong vùng bếp');`,
 mt:`ptCall('op','8 – 10','x');{const e=$('ptcS');e.textContent='Thả sớm quá, chờ bóng tới gần hơn';e.className='mt m-early';e.hidden=false}`,
 ten:`ptCall('op','10 – 11','Vô lê trong vùng bếp',false,'Nguyễn Hoàng Bảo ghi điểm');`,
 opdu:`$('hint').textContent='Đánh đôi: chỉ người đứng chéo được đỡ giao. Đồng đội nhận giao, bạn đứng sát vạch bếp.';$('hint').hidden=false;ptCall('op','0 – 1','Quá 10 giây chưa giao');`,
 toast:`say('Máy đánh trả hay quá',9);`,
 hint:`hint('Đánh đôi: chỉ người đứng chéo được đỡ giao. Đồng đội nhận giao, bạn đứng sát vạch bếp.');`,
 toasthint:`say('Đồng đội giao bóng',9);hint('Bóng giao phải nảy rồi mới được đánh.');`,
 srvc:`$('srvc').textContent='Giao bóng 5';$('srvc').hidden=false;$('sbar').hidden=false;`,
 serve:`hint('Giao bóng: x');$('serveHelp').hidden=false;`,
 daily:`const e=$('dailyTag');e.textContent='Thử thách: 3/5 cú dink';e.hidden=false;`,
 relc:`$('relc').hidden=false;`,
 tour:`$('tourTag').hidden=false;$('tourTag').textContent='World Tour · Bán kết · chạm 11';ptCall('op','0 – 1','Quá 10 giây chưa giao');`,
 tourhint:`$('tourTag').hidden=false;$('tourTag').textContent='World Tour · Bán kết · chạm 11';say('Đồng đội giao bóng',9);hint('Bóng giao phải nảy rồi mới được đánh.');`,
 opngay:`{const e=$('dailyTag');e.textContent='Pha dài nhất 9/12';e.hidden=false}ptCall('op','0 – 1','Quá 10 giây chưa giao');`,
 svx:`svxNote('Nguyễn Hoàng mất kết nối. Đang chờ vào lại…');`,
 wave:`$('mpWaveFx').textContent='Vẫy tay 👋';$('mpWaveFx').hidden=false;`,
 pop:`pop('Perfect Shot!',P.holder.position.clone().add(new V3(0,2,0)),'cheer');`,
};
const kq=[];
for(const md of (mdS||'don,doi').split(',')){
 const ctx=await br.newContext({viewport:{width:844,height:390},locale:'vi-VN',hasTouch:true}),p=await ctx.newPage();
 p.on('pageerror',e=>console.log('LỖI',e.message));
 await p.route(u=>u.hostname!=='127.0.0.1',r=>r.abort());
 await p.addInitScript(o=>{for(const x in o)localStorage.setItem(x,JSON.stringify(o[x]))},{pik3d:{name:'Trung',sound:false,learned:true,ctl:'shot',court,dbl:md==='doi',notif:'full'}});
 await p.goto(url);await p.waitForFunction(()=>window.__pik&&document.querySelector('#pcRoster button')&&!document.querySelector('#home').hidden,null,{timeout:120000});
 await p.evaluate(()=>document.querySelector('#bQuick').click());
 await p.waitForFunction(()=>!document.querySelector('#hud').hidden&&document.querySelector('#loading')?.hidden!==false,null,{timeout:120000});await p.waitForTimeout(2500);
 if(tai)await p.addStyleTag({content:`html:root{--sl:${tai}px!important;--sr:${tai}px!important}`});
 await p.addStyleTag({content:`.ptc.on,.ptc.on *{animation:none!important}.pop{animation:none!important}#explain,#pause{display:none!important}`});
 for(const [w,h] of CO){
  await p.evaluate(()=>__ev('paused=false'));await p.setViewportSize({width:w,height:h});await p.waitForTimeout(1500);await p.evaluate(()=>__ev('paused=true'));await p.waitForTimeout(150);
  for(const s of (stS&&stS!=='all'?stS.split(','):Object.keys(ST))){
   const r=await p.evaluate(([off,s,name])=>{__ev(off+s);
    const W=innerWidth,H=innerHeight,q=i=>document.getElementById(i),box=e=>{const r=e.getBoundingClientRect();return{l:r.left,r:r.right,t:r.top,b:r.bottom}};
    const txt=e=>{const g=document.createRange();g.selectNodeContents(e);const r=g.getBoundingClientRect();return{l:r.left,r:r.right,t:r.top,b:r.bottom}};
    const vis=e=>e&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden';
    const tb=['toast','hint','srvc','sbar','serveHelp','relc','dailyTag','svxNote','mpWaveFx','tourTag'].map(q).filter(vis).map(e=>[e.id,e.id==='sbar'?box(e):txt(e)]);
    if(vis(q('ptc')))tb.push(['ptc',['ptcT','ptcB','ptcS'].map(q).filter(vis).map(txt).reduce((a,b)=>({l:Math.min(a.l,b.l),r:Math.max(a.r,b.r),t:Math.min(a.t,b.t),b:Math.max(a.b,b.b)}))]);
    document.querySelectorAll('#pops .pop').forEach(e=>tb.push(['pop',box(e)]));
    const can=[...document.querySelectorAll('#hud>.side,#hud>.mid,#meter,#tourTag,#pads button,.camb,#joybase,#bMcmd')].filter(vis).map(e=>[e.id||e.className,box(e)]);
    const ng=__ev('ATH.concat(dbl?[P2,AI2]:[]).filter((a,i,x)=>x.indexOf(a)===i).map(a=>{const o=a.holder.position,f=(x,y)=>{const v=new V3(o.x+x,y,o.z).project(cam);return[(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight]},A=f(-.35,a.H||1.8),B=f(.35,0);return{l:Math.min(A[0],B[0]),r:Math.max(A[0],B[0]),t:A[1],b:B[1]}})').map((b,i)=>['người'+i,b]);
    const san=__ev('[[-W/2,-L/2],[W/2,-L/2]].map(([x,z])=>{const v=new V3(x,0,z).project(cam);return[(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight]})');
    const ov=(a,b)=>a.l<b.r-1&&b.l<a.r-1&&a.t<b.b-1&&b.t<a.b-1;
    window.__ng=[...ng.map(x=>[x[0],...['l','t','r','b'].map(k=>Math.round(x[1][k]))]),...can.filter(c=>/camb|bSet|bCam|bRot|bKsw|bBack|meter|tourTag/.test(c[0])).map(x=>[x[0],...['l','t','r','b'].map(k=>Math.round(x[1][k]))])];return tb.map(([n,b])=>({n,lech:Math.round((b.l+b.r)/2-W/2),box:[b.l,b.t,b.r,b.b].map(Math.round),de:[...can.filter(c=>c[0]!==n),...ng,...tb.filter(c=>c[0]!==n)].filter(c=>ov(b,c[1])).map(c=>c[0]),ra:b.l<0||b.r>W||b.t<0||b.b>H,san:san.map(x=>x.map(Math.round))+''}))},[off,ST[s],s]);
   for(const x of r){kq.push({md,co:`${w}x${h}`,s,...x});console.log(md,`${w}x${h}`,s.padEnd(9),x.n.padEnd(9),'lệch',String(x.lech).padStart(5),x.box.join(','),x.de.length?'ĐÈ '+x.de:'',x.ra?'RA NGOÀI':'','sân',x.san)}
   if(process.env.NG&&s==='toast')console.log('NG',md,`${w}x${h}`,(await p.evaluate(()=>__ng)).join(' | '));
   if(process.env.ANH){await p.waitForTimeout(60);await p.screenshot({path:path.join(OUT,`${md}-${w}x${h}-${s}.png`)})}
  }}
 await ctx.close()}
writeFileSync(path.join(OUT,'kq.json'),JSON.stringify(kq));await br.close();sv.close();
