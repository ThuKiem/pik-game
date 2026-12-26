// node xem.mjs màn WxH[,WxH] "sel1;sel2" [out-prefix] [site]
import {moSite,moBr,trang} from './lib.mjs';import {M} from './man.mjs';
const [,,ks,cs,sel='',out='x/',site='/home/user/sua/site']=process.argv;import {mkdirSync} from 'node:fs';mkdirSync(out,{recursive:true});
const s=await moSite(site),br=await moBr();
for(const k of ks.split(',')){const m=M[k];const p=await trang(br,s.url,{hash:m.hash||'',ls:m.ls||{},qs:m.qs||'',khach:m.khach,ua:m.ua});
if(m.ls2)await p.evaluate(o=>{for(const k in o)window.__E('(v=>LS.set('+JSON.stringify(k)+',v))')(o[k])},m.ls2);
for(const f of m.vao)await f(p);
for(const c of cs.split(',')){const[w,h]=c.split('x').map(Number);await p.setViewportSize({width:w,height:h});await p.waitForTimeout(350);
if(m.truoc)await p.evaluate(m.truoc);
await p.screenshot({path:`${out}${k}@${c}.jpg`,type:'jpeg',quality:80});
const n=m.khung?p.frames().find(f=>m.khung.test(f.url())):p;
if(sel)console.log(k,c,await n.evaluate(ss=>ss.map(q=>q+': '+[...document.querySelectorAll(q)].slice(0,6).map(e=>{const r=e.getBoundingClientRect(),g=getComputedStyle(e);return [r.x,r.y,r.width,r.height].map(Math.round).join(' ')+' fs'+g.fontSize+(e.scrollHeight>e.clientHeight+1?' sh'+e.scrollHeight+'/'+e.clientHeight:'')}).join(' | ')).join('\n'),sel.split(';').map(x=>x.trim())))}
await p.context().close()}
await br.close();s.dong();
