import {readFileSync,writeFileSync,mkdtempSync,rmSync,unlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

import {execFileSync} from 'node:child_process';

function checkLobby(){
  const get = s => document.querySelector(s);
  const errors = [];
  if(!document.fonts.check('800 16px "Be Vietnam Pro"','Thiết lập trận')) errors.push('font');
  for(const size of ['320x568','390x844','568x320','844x390','1366x768']){
    const screen = size==='1366x768'?'home-pc':parseInt(size)<500?'home-portrait':'home-landscape';
    get('[data-scr="'+screen+'"]').click();
    get('[data-vp-btn="'+size+'"]').click();
    for(const active of [false,true]){
      const tour=get('[data-pik-id="hTourSlot"]'), cup=get('[data-pik-id="bTour"]');
      const box=tour.getBoundingClientRect(), grid=get('.b-mode-grid').getBoundingClientRect();
      const sub=cup.querySelector('.b-mode-tile-sub');
      if(!tour.disabled || tour.textContent.trim()!=='WORLD TOUR' || !box.height ||
         Math.abs(box.width-grid.width)>2 || sub.scrollWidth>sub.clientWidth+1 ||
         sub.textContent.includes('Tứ kết')!==active || (active && cup.dataset.act!=='go-match'))
        errors.push([size,active,box.width,grid.width,sub.scrollWidth,sub.clientWidth]);
      get('#btnCup').click();
    }
  }
  for (const size of ['320x568','390x844','568x320','844x390','1366x768']) {
    get('[data-scr="setup"]').click();
    get('[data-vp-btn="'+size+'"]').click();
    for (const mode of [0,1]) {
      get('[data-act="set-dbl"][data-val="'+mode+'"]').click();
      const area=get('.b-setup-scroll'), title=get('.b-court-info strong');
      if (area.scrollHeight>area.clientHeight+1 || area.scrollWidth>area.clientWidth+1 ||
          title.scrollWidth>title.clientWidth+1) errors.push([size,mode,area.scrollHeight-area.clientHeight,title.scrollWidth-title.clientWidth]);
    }
    if (size==='1366x768') continue;
    get('[data-scr="match-hud"]').click();
    get('[data-vp-btn="'+size+'"]').click();
    const pads=[...document.querySelectorAll('.b-pad-btn')];
    const joy=get('.b-joy-base').getBoundingClientRect();
    if(pads.length!==5 || pads.some(b=>b.offsetWidth<44 || b.offsetHeight<44 || b.getBoundingClientRect().left<joy.right))
      errors.push([size,'pads']);
  }
  for (const size of ['320x568','390x844','568x320','844x390','1366x768']) {
    get('[data-scr="match-hud"]').click();
    get('[data-vp-btn="'+size+'"]').click();
    const foes = [...document.querySelectorAll('.is-foe .b-actor-img')];
    if (foes.length !== 2 || foes[0].getBoundingClientRect().right > foes[1].getBoundingClientRect().left)
      errors.push([size,'đội hình']);
    get('[data-pik-id="bPause"]').click();
    if (!get('#matchDialog').open) errors.push([size,'pause']);
    get('#matchDialog .resume').click();
    if (!get('.b-match') || get('#matchDialog').open) errors.push([size,'resume']);
    get('[data-pik-id="bBackM"]').click();
    if (!get('.b-result')) errors.push([size,'result']);
    get('[data-pik-id="bResHome"]').click();
    if (!get('[data-pik-id="bVsAI"]')) errors.push([size,'home']);
  }
  document.body.textContent='QA='+JSON.stringify(errors);
}
const dir=mkdtempSync(join(tmpdir(),'pik-sport-'));
const file=new URL('./.check-'+process.pid+'.html',import.meta.url);
try {
  const html=readFileSync(new URL('./index.html',import.meta.url),'utf8').replace(/<link[^>]*https:[^>]*>/g,'');
  writeFileSync(file,html.replace('</body>','<script>document.fonts.ready.then('+checkLobby.toString()+')</script></body>'));
  const output=execFileSync(process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    ['--headless=new','--virtual-time-budget=3000','--disable-background-networking','--no-first-run','--user-data-dir='+dir,'--dump-dom',file.href],
    {encoding:'utf8',windowsHide:true,timeout:20000,stdio:['ignore','pipe','ignore']});
  const result=output.match(/<body[^>]*>QA=([^<]+)/)?.[1];
  if(result?.trim()!=='[]') throw Error(result || 'Không chạy được bản thử');
  console.log('29/29 ca sảnh, thiết lập, điều khiển và kết quả đạt');
} finally {
  unlinkSync(file);
  rmSync(dir,{recursive:true,force:true,maxRetries:3});
}
