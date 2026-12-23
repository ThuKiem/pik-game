// Injected only by build-v2.cjs --qa
const {audit}=await import('qa');
R.setPixelRatio(1);
R.setSize(440,600,false);
R.debug.onShaderError=(gl,prog,v,f)=>{throw Error(gl.getShaderInfoLog(v)+' '+gl.getShaderInfoLog(f))};
const report=await audit({CH,loadCharacter:async key=>{const c=await loadCharacter(key);applyLook(c);return c},makeAthlete,measure,scene,enable:neon,renderer:R,sha:async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),x=>x.toString(16).padStart(2,'0')).join(''),
 draw(c){
   const parent=c.wrap.parent;
   scene.add(c.wrap);c.wrap.visible=true;
   cam.position.set(0,CH[c.key].h*.5,5);
   R.render(scene,cam);
   if(parent)parent.add(c.wrap);else scene.remove(c.wrap);
   return {calls:R.info.render.calls,triangles:R.info.render.triangles};
 }});
window.report=report;
const sheets=window.shots={};
function sheet(name,w,h){
 const cv=document.createElement('canvas');cv.width=w;cv.height=h;const ctx=cv.getContext('2d');
 ctx.fillStyle='#e4efef';ctx.fillRect(0,0,w,h);ctx.fillStyle='#132f40';ctx.font='bold 20px Arial';ctx.textAlign='center';
 return {ctx,save(){sheets[name]=cv.toDataURL()}};
}
const panel=sheet('all',1760,5160);
for(const result of Object.values(report.neon)){
 if(!result.cycles){report.pass=false;continue;}
 if(result.cycles.some(x=>x.hashOn===x.hashOff)){report.pass=false;report.errors.push('Material unchanged '+result.key)}
}
report.base='49af7f5';report.views=0;report.animation={};report.palettes={};
for(const [j,key] of Object.keys(CH).entries()){
 $('msg').textContent=key;await new Promise(resolve=>setTimeout(resolve,10));
 (await loadCharacter(key)).wrap.visible=true;
 await choose(key);
 const c=actor.C;
 const page=sheet(key,1320,1830);
 for(const [row,clip] of ['','ready','run','forehand','backhand','smash'].entries()){
   setPose(clip);
   time=clip?(data.clips[clip].hit||clips[clip].duration*.35):0;
   for(const [col,rot] of [0,Math.PI,Math.PI/2,-Math.PI/2].entries()){
     yaw=rot;draw();report.views++;
     if(R.getContext().getError())throw Error(key+' '+clip);
     page.ctx.drawImage(canvas,col*330+58,row*305,214,292);
     if(!clip){
       panel.ctx.drawImage(canvas,col*440,j*645);
       panel.ctx.fillText(CH[key].name+'   /   '+['Trước','Sau','Bên trái','Bên phải'][col],col*440+220,j*645+618);
     }
   }
 }
 page.save();
 yaw=0;setPose('forehand');time=clips.forehand.duration*.94;draw();setPose('run');time=.25;draw();
 report.animation[key]=actor.cur.getEffectiveWeight();
 if(actor.cur.getEffectiveWeight()<.99)report.pass=false;
 setPose('');zoom=2;draw();sheets[key+'close']=canvas.toDataURL();zoom=1;draw();
 // Compare a fresh render after applying legacy colors, then restore each legacy outfit.
 R.setSize(220,300,false);draw();
 const expected=canvas.toDataURL();
 neon(c,false);draw();
 if(expected===canvas.toDataURL()){report.pass=false;report.errors.push('No pixel change '+key)}
 const ticks=[];
 let exact=0,restored=0;
 for(const pal of PALS.slice(0,11)){
   neon(c,false);
   applyLook8(c,{shirt:pal.c[0],bottom:pal.c[1],shoes:pal.c[2]});draw();
   const old=canvas.toDataURL();
   const t0=performance.now();neon(c,true);ticks.push(performance.now()-t0);
   draw();if(canvas.toDataURL()===expected)exact++;
   neon(c,false);draw();if(canvas.toDataURL()===old)restored++;
 }
 report.palettes[key]={exact,restored,switchCPUms:Math.max(...ticks)};
 if(exact!==11 || restored!==11 || report.neon[key]?.draw?.delta?.calls!==0){
   report.errors.push(key+' · Kiểm lại phối màu hoặc lượt vẽ');report.pass=false;
 }
 R.setSize(440,600,false);
 actor.holder.remove(c.wrap);actor.C=null;
}
panel.save();
$('msg').textContent='OK';
await new Promise(()=>{});
