import { createServer } from 'node:http'; import { readFile, mkdir } from 'node:fs/promises'; import { extname, join, resolve } from 'node:path';
const { chromium } = await import('/opt/node-tools/node_modules/playwright/index.mjs');
const SITE=resolve(process.argv[2]),OUT=resolve(process.argv[3]);await mkdir(OUT,{recursive:true});
const COURTS=process.argv[4].split(','),SZ=(process.argv[5]||'1280x720').split(',').map(s=>s.split('x').map(Number));
const M={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.jpg':'image/jpeg','.glb':'model/gltf-binary','.vrm':'application/octet-stream'};
const srv=createServer(async(q,r)=>{try{const p=join(SITE,decodeURIComponent(new URL(q.url,'http://x').pathname));r.writeHead(200,{'content-type':M[extname(p)]||'application/octet-stream'});r.end(await readFile(p))}catch{r.writeHead(404);r.end()}}).listen(0);
const b=await chromium.launch({executablePath:'/tmp/chromium',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const res={};
for(const c of COURTS)for(const[w,h]of SZ){const page=await b.newPage({viewport:{width:w,height:h},isMobile:w<1000,hasTouch:w<1000});
 await page.route(/peerjs|supabase\.co|accounts\.google|fonts\.g|workers\.dev|fly\.dev|onrender|localhost:2567/,r=>r.abort());
 const errs=[];page.on('pageerror',e=>errs.push(e.message));
 await page.addInitScript(()=>{localStorage.setItem('pik3d',JSON.stringify({name:'Thử',sound:false,assist:true,me:'moon'}))});
 await page.goto(`http://localhost:${srv.address().port}/index.html#test,1,human,easy,std,moon,truu,court=${c}`);
 try{await page.waitForFunction(()=>document.getElementById('loading')?.hidden&&!document.getElementById('hud')?.hidden,null,{timeout:120000})}catch(e){errs.push('timeout')}
 await page.waitForTimeout(+process.env.WAIT||2500);
 await page.screenshot({path:`${OUT}/${c}-${w}x${h}.png`});
 res[`${c}-${w}x${h}`]=errs.slice(0,3);await page.close()}
console.log(JSON.stringify(res));await b.close();srv.close();
