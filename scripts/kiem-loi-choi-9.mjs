import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {TRAIT} from '../site/nhan-vat.mjs';
import {normalizeBuild,PLAYSTYLES,PADDLE_MODELS,applyBuild,isFairShift} from '../site/shared/pik-shared.js';
const html=readFileSync(new URL('../site/index.html',import.meta.url),'utf8');
for(const [,input] of html.matchAll(/<script type="module">([\s\S]*?)<\/script>/g)){
 const r=spawnSync(process.execPath,['--input-type=module','--check'],{input,encoding:'utf8'}); assert.equal(r.status,0,r.stderr);
}
const legacy={playstyle:'banger',paddle:'power'};
let data=legacy;
const LS={get:()=>data,set:(k,v)=>{assert.equal(k,'pik_build');data=v}};
const {lcTips,lcBuild,lcSave}=Function('LS','normalizeBuild',html.slice(html.indexOf('const lcTips='),html.indexOf('const lcLocal='))+';return {lcTips,lcBuild,lcSave}')(LS,normalizeBuild);
const roster={...TRAIT,mrpick:{reach:1.08,speed:1,power:1,win:1.35}};
let n=0;
for(const [key,t] of Object.entries(roster)){
 assert.deepEqual(lcBuild(key),legacy);
 const [style,core]=lcTips[key];assert(PLAYSTYLES[style]&&PADDLE_MODELS[core]);
 for(const playstyle in PLAYSTYLES)for(const paddle in PADDLE_MODELS){
 const b={playstyle,paddle};lcSave(b,key);assert.deepEqual(lcBuild(key),b);
 const result=applyBuild(t,b);assert(isFairShift(result.shift));assert.equal(result.reach,t.reach);n++;
 }
 lcSave({playstyle:style,paddle:core},key);
}
for(const key in roster)assert.deepEqual(Object.values(lcBuild(key)),lcTips[key].slice(0,2));
assert.equal(n,108);console.log(n,'tổ hợp đạt, giữ riêng 9 nhân vật');
