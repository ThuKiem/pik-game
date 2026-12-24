// do.mjs <cổng> <ra.json> <số bước> <cặp,...>
import p from 'puppeteer-core';import fs from 'node:fs';
const[,,PORT,OUT,ST,CAP]=process.argv;const b=await p.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'],protocolTimeout:900000});
const all=fs.existsSync(OUT)&&process.env.THEM?JSON.parse(fs.readFileSync(OUT)):{};
for(const c of CAP.split(',')){const[me,ai,dif='hard',rules='std']=c.split(':');const g=await b.newPage();await g.setViewport({width:320,height:180});g.on('console',m=>m.text().startsWith('CHAM')&&console.log(m.text()));g.on('pageerror',e=>console.log('ERR',String(e).slice(0,300)));
 await g.goto(`http://127.0.0.1:${PORT}/index.html#test,1,auto,mid,std,${me},${ai}${process.env.DBL?",dbl":""}`,{waitUntil:'load',timeout:120000});await g.waitForFunction(()=>window.__pik?.sim&&window.__x?.P.C&&window.__x?.AI.C,{timeout:120000});await new Promise(r=>setTimeout(r,1500));
 await g.addScriptTag({content:fs.readFileSync(new URL('./do-trang.js',import.meta.url),'utf8')});const t0=Date.now();
 const r=await g.evaluate(async(me,ai,dif,rules,st)=>{window.__x.R.render=()=>{};batDau();const s=await window.__pik.sim({diff:dif,rules,me,ai,auto:true,steps:st});const g=window.__dbg();window.__do=null;const t1=performance.now();await window.__pik.sim({diff:dif,rules,me,ai,auto:true,steps:3000});const ms=(performance.now()-t1)/3000;return{s:{r:s.rallies,k:s.kinds,cham:g.res,giao:g.serve,miss:g.miss,ms:+ms.toFixed(3)},KQ}},me,ai,dif,rules,+ST);
 for(const k in r.KQ){const S=all[k]=all[k]||{n:0,m:{}};S.n+=r.KQ[k].n;for(const t in r.KQ[k].m)for(const d in r.KQ[k].m[t]){const L=((S.m[t]=S.m[t]||{})[d]=S.m[t][d]||{v:[],x:[]}),q=r.KQ[k].m[t][d];L.v.push(...q.v);L.x.push(...q.x);L.x.sort((a,b)=>/^(tay|vot|khuyuThan|toc|dat|chan)/.test(t)?b.v-a.v:Math.abs(b.v)-Math.abs(a.v));L.x.length=Math.min(2,L.x.length)}}
 console.log(me,ai,JSON.stringify(r.s),((Date.now()-t0)/1000).toFixed(0)+'s');await g.close();fs.writeFileSync(OUT,JSON.stringify(all))}
await b.close();
