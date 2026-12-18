import {readFileSync,writeFileSync,mkdtempSync,rmSync,unlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

import {execFileSync} from 'node:child_process';

function checkLobby(){
  const get = s => document.querySelector(s);
  const errors = [];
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
  document.body.textContent='QA='+JSON.stringify(errors);
}
const dir=mkdtempSync(join(tmpdir(),'pik-sport-'));
const file=new URL('./.check-'+process.pid+'.html',import.meta.url);
try {
  const html=readFileSync(new URL('./index.html',import.meta.url),'utf8').replace(/<link[^>]*https:[^>]*>/g,'');
  writeFileSync(file,html.replace('</body>','<script>('+checkLobby.toString()+')()</script></body>'));
  const output=execFileSync(process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    ['--headless=new','--disable-background-networking','--no-first-run','--user-data-dir='+dir,'--dump-dom',file.href],
    {encoding:'utf8',windowsHide:true,timeout:20000,stdio:['ignore','pipe','ignore']});
  const result=output.match(/<body[^>]*>QA=([^<]+)/)?.[1];
  if(result?.trim()!=='[]') throw Error(result || 'Không chạy được bản thử');
  console.log('10/10 trạng thái sảnh đạt');
} finally {
  unlinkSync(file);
  rmSync(dir,{recursive:true,force:true,maxRetries:3});
}

