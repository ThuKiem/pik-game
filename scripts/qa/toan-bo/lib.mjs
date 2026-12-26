import {createServer} from 'node:http';import {readFile} from 'node:fs/promises';import {readFileSync} from 'node:fs';import path from 'node:path';
import c from '@sparticuz/chromium';import {chromium} from 'playwright-core';
const T={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.woff2':'font/woff2','.svg':'image/svg+xml','.glb':'model/gltf-binary'};
export async function moSite(SITE){const sv=createServer(async(q,r)=>{try{const u=decodeURIComponent(new URL(q.url,'http://x').pathname),f=path.join(SITE,u.endsWith('/')?u+'index.html':u);let b=await readFile(f);
 if(f===path.join(SITE,'index.html'))b=b.toString().replace('PIK_BAO.xong(); //','window.__E=s=>eval(s);PIK_BAO.xong(); //');
 r.writeHead(200,{'content-type':T[path.extname(f)]||'application/octet-stream','cache-control':'max-age=600'});r.end(b)}catch{r.writeHead(404);r.end()}});
 await new Promise(k=>sv.listen(0,'127.0.0.1',k));return{url:`http://127.0.0.1:${sv.address().port}`,dong:()=>sv.close()}}
export const moBr=async(gl=0)=>chromium.launch({executablePath:await c.executablePath(),ignoreDefaultArgs:['--hide-scrollbars'],args:['--no-sandbox',...(gl?['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']:['--disable-gpu','--disable-gpu-compositing'])]});
const GIA=readFileSync('/home/user/pik-game/scripts/tu-do/xem-dam-may/gia.js','utf8'),GN=readFileSync('/home/user/work/gn-gia.js','utf8');
export async function trang(br,url,{w=390,h=844,hash='',qs='',ls={},khach=false,that=false,cam=false,ua,chan=false}={}){
 const x=await br.newContext({viewport:{width:w,height:h},timezoneId:'Asia/Ho_Chi_Minh',locale:'vi-VN',hasTouch:cam,isMobile:false,userAgent:ua}),p=await x.newPage();
 if(chan)await p.route(/\.glb|clips\.json/,r=>new Promise(()=>{}));
 await p.route(u=>u.hostname!=='127.0.0.1'&&!/supabase/.test(u.hostname),r=>r.abort());
 await p.addInitScript('if(top===self){'+(that?GIA.replace("if(!/^webgl/.test(t))return old.call(this,t,...a);","return old.call(this,t,...a);"):GIA)+'\n'+GN+'}');
 await p.addInitScript(o=>{if(top===self&&!sessionStorage.__ls){sessionStorage.__ls=1;for(const k in o)localStorage.setItem(k,typeof o[k]==='string'&&o[k][0]==='='?o[k].slice(1):JSON.stringify(o[k]))}},ls);
 p.loi=[];p.on('pageerror',e=>p.loi.push(e.message));
 await p.goto(url+'/index.html?x=1'+(khach?'&khach':'')+qs+hash);
 await p.waitForFunction(()=>window.__E&&document.querySelector('#pcRoster button')&&!document.querySelector('#home').hidden,null,{timeout:120000});
 await p.evaluate(()=>Promise.allSettled([...document.fonts].map(f=>f.load())));await p.waitForTimeout(400);return p}
