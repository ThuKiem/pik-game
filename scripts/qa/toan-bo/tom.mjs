import {readdirSync,readFileSync} from 'node:fs';const [,,RA,CHI,BO]=process.argv,c=CHI&&new RegExp(CHI),b=BO&&new RegExp(BO);const G={};
for(const f of readdirSync(RA).filter(f=>f.endsWith('.json'))){const k=JSON.parse(readFileSync(RA+'/'+f));if(k.hong)console.log('HỎNG',k.man,k.hong);if(k.trang?.length)console.log('TRANG',k.man,k.trang[0]);
 for(const l in k.loi){if(c&&!c.test(l))continue;if(b&&b.test(l))continue;const g=(G[l]??={});for(const s in k.loi[l])(g[k.man]??=[]).push(s+'='+k.loi[l][s])}}
for(const l of Object.keys(G).sort()){const m=Object.keys(G[l]),n=m.reduce((s,x)=>s+G[l][x].length,0);console.log(l,'| '+m.length+' màn, '+n+' lượt |',m.slice(0,4).join(','),'|',G[l][m[0]].slice(0,5).join(' '))}
