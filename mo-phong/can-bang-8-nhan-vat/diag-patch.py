import sys
p=sys.argv[1]
s=open(p).read()
old="window.__pik.sim=async o=>{"
assert s.count(old)==1
inj=old+"""if(!window.__dg){window.__dg=1;onHook('hit',(A,kind,n,gr,sp)=>{const d=window.__dgs;if(!d)return;const t=d.s[A.idx];t.k[kind]=(t.k[kind]||0)+1;if(sp)t.sp++;d.last={i:A.idx,kind:kind+(sp?'*':'')}});
onHook('point',(w,why)=>{const d=window.__dgs;if(!d)return;const L=d.last,key=L?(L.i===w?'mine:':'theirErr:')+L.kind:'none:'+why;d.s[w].won[key]=(d.s[w].won[key]||0)+1;d.last=null})}
window.__dgs={s:[{k:{},sp:0,won:{}},{k:{},sp:0,won:{}}],last:null};"""
s=s.replace(old,inj)
old2="return{score:score.slice(),over:state==='over',"
assert s.count(old2)==1
s=s.replace(old2,"return{dg:window.__dgs,score:score.slice(),over:state==='over',")
open(p,'w').write(s)
