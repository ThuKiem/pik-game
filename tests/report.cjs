const fs=require('node:fs'),assert=require('node:assert/strict');
const {scenario}=require('./sim.cjs');
const buf=fs.readFileSync(process.argv[2]);
const rows=buf.toString(buf[0]===255?'utf16le':'utf8').replace(/^\uFEFF/,'').trim().split(/\r?\n/).map(JSON.parse);
assert.equal(rows.length,1000);
for(const [i,r] of rows.entries()){
  for(const [k,v] of Object.entries(scenario(i)))assert.equal(r[k],v);
  assert.equal(r.kinds.serve,r.rallies);
  assert.equal(Object.values(r.faults).reduce((a,b)=>a+b,0),r.rallies);
  const points=r.score[0]+r.score[1]-(r.special==='deuce'?20:0);
  assert.ok(r.rules==='fast'?points===r.rallies:points<=r.rallies);
  assert.ok(Math.max(...r.score)>=11&&Math.abs(r.score[0]-r.score[1])>=2);
}
console.log('| Group | Matches | Rallies | First server wins | Dink | Drive | Max hits |');
console.log('|---|---:|---:|---:|---:|---:|---:|');
function report(name,group){
  const sum=f=>group.reduce((a,r)=>a+f(r),0);
  console.log('| '+[name,group.length,sum(r=>r.rallies),sum(r=>+r.firstWon),sum(r=>r.kinds.dink||0),
    sum(r=>r.kinds.drive||0),Math.max(...group.map(r=>r.longest))].join(' | ')+' |');
}
const regular=rows.filter(r=>r.special==='regular');
for(const d of ['easy','mid','hard','pro'])report(d,regular.filter(r=>r.diff===d));
report('Regular',regular);
report('Special',rows.filter(r=>r.special!=='regular'));
