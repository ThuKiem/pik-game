import {moSite,moBr,trang} from './lib.mjs';import {M} from './man.mjs';import {them,dau} from './do.mjs';import {doMan} from '/home/user/pik-game/scripts/qa/do-man.mjs';import {mkdirSync,writeFileSync,existsSync} from 'node:fs';
const a=Object.fromEntries(process.argv.slice(2).map(x=>x.replace(/^--/,'').split('=')));
export const CO='280x653 320x568 320x640 360x640 360x780 375x667 390x844 412x915 430x932 480x960 540x720 600x960 712x1138 768x1024 820x1180 1024x1366 1080x1920 384x189 480x236 480x320 568x320 640x315 640x360 667x375 740x360 768x378 844x390 932x430 960x472 1000x540 700x700 800x600 1024x600 1024x768 1097x540 1180x820 1280x630 1280x720 1366x657 1366x768 1536x756 1920x945 2039x980 2400x1181 2560x1440 3440x1440 3840x1890 5818x2864'.split(' ');
const co=(a.co||CO.join()).split(','),RA=a.ra||'ra',SITE=a.site||'/home/user/pik-game/site',[pi,pn]=(a.phan||'0/1').split('/').map(Number),CHI=a.chi&&new RegExp(a.chi),anh=a.anh!=='0',CHU=+(a.chu||1);
mkdirSync(RA,{recursive:true});const s=await moSite(SITE);let br=await moBr();
const ds=Object.keys(M).filter(k=>!CHI||CHI.test(k)).filter((_,i)=>i%pn===pi).filter(k=>!a.tiep||!existsSync(RA+'/'+k+'.json'));
for(const k of ds){const m=M[k],t0=Date.now();let p;const kq={man:k,loi:{},do:{},trang:[]};
 try{
  if(m.trang){const x=await br.newContext();p=await x.newPage();p.loi=[];await p.goto(s.url+m.trang)}
  else p=await trang(br,s.url,{hash:m.hash||'',ls:m.ls||{},qs:m.qs||'',khach:m.khach,ua:m.ua,that:a.that==='1'});
  if(m.ls2){await p.evaluate(o=>{for(const k in o)window.__E('(v=>LS.set('+JSON.stringify(k)+',v))')(o[k])},m.ls2)}
  if(m.w)await p.setViewportSize({width:m.w,height:m.h});
  for(const f of m.vao)await f(p);
  await p.addStyleTag({content:m.tran?'/**/':'*,*::before,*::after{animation-duration:0s!important;animation-delay:0s!important;transition-duration:0s!important}'});
 }catch(e){kq.hong=e.message.split('\n')[0]+' | '+(p?.loi||[]).join(';');console.log('HỎNG',k,kq.hong);if(p)await p.screenshot({path:`${RA}/${k}-HONG.jpg`,type:'jpeg'}).catch(()=>{});writeFileSync(`${RA}/${k}.json`,JSON.stringify(kq));await p?.context().close().catch(()=>{});continue}
 if(m.khung)await p.frames().find(f=>m.khung.test(f.url()))?.evaluate(()=>Promise.allSettled([...document.fonts].map(f=>f.load())));
 for(const c of co){const[w,h]=c.split('x').map(Number);
  try{await p.setViewportSize({width:w,height:h});await p.waitForTimeout(m.tran?260:120);
  if(m.truoc){await p.evaluate(m.truoc);await p.waitForTimeout(150)}
  const n=m.khung?p.frames().find(f=>m.khung.test(f.url())):p;
  if(CHU>1){await n.evaluate(z=>{for(const e of document.querySelectorAll('[data-cz]')){e.style.fontSize=e.dataset.cz;delete e.dataset.cz}
    const L=[];const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode())if(n.data.trim()&&!n.parentElement.closest('svg,script,style'))L.push(n.parentElement);
    const S=[...new Set(L)],F=S.map(e=>parseFloat(getComputedStyle(e).fontSize));S.forEach((e,i)=>{e.dataset.cz=e.style.fontSize;e.style.setProperty('font-size',F[i]*z+'px','important')})},CHU);await p.waitForTimeout(60)}
  await n.evaluate(g=>{for(const e of document.querySelectorAll(g)){e.scrollTop=0;for(const x of e.querySelectorAll('*'))if(x.scrollTop)x.scrollTop=0}},m.goc);
  const d=await n.evaluate(dau,m.goc);
  if(anh)await p.screenshot({path:`${RA}/${k}@${c}.jpg`,type:'jpeg',quality:55,scale:'css'});
  const l=[...d.kq,...await n.evaluate(doMan,m.goc),...await n.evaluate(them,m.goc)];kq.do[c]=d.m;
  for(const x of l){const y=x.loai+' '+x.ai;(kq.loi[y]=kq.loi[y]||{})[c]=x.so}
  }catch(e){(kq.loi['LOI-DO '+e.message.split('\n')[0].slice(0,80)]??={})[c]=1}
 }
 kq.trang=p.loi;writeFileSync(`${RA}/${k}.json`,JSON.stringify(kq));await p.context().close();console.log(k,Object.keys(kq.loi).length,((Date.now()-t0)/1000).toFixed(0)+'s',p.loi.length?'LỖI TRANG '+p.loi[0]:'')}
await br.close();s.dong();
