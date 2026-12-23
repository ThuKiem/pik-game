import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {catalog} from './catalog69.mjs';
const {PGlite}=await import(process.env.PGLITE || '@electric-sql/pglite');
const db=new PGlite();
const ddl=execFileSync('git',['show','c1b60b6:supabase/migrations/20261222100000_cua_hang_mo_rong.sql'],{encoding:'utf8'});
const rows=async sql=>(await db.query(sql)).rows;
const id='00000000-0000-0000-0000-000000000205';
try{
 await db.exec("create role authenticated;create role anon;create role service_role;create schema auth;create table auth.users(id uuid primary key);insert into auth.users values('"+id+"');create function auth.uid() returns uuid language sql as $$select id from auth.users$$");
 for(const file of ['20261215100000_vi_sao_may_chu','20261217100000_cua_hang'])
   await db.exec(readFileSync('supabase/migrations/'+file+'.sql','utf8'));
 await db.exec(`insert into pik_wallet(user_id,stars) values(auth.uid(),5000);
 insert into pik_inventory(user_id,item_id,source,expires_at,rent_paid) values
 (auth.uid(),'mu-bucket','gift',null,0),(auth.uid(),'vot-la-dua','purchase',now()-interval '1 day',250),
 (auth.uid(),'bo-neon-dem','purchase',now()+interval '2 days',350);
 insert into pik_shop_order(user_id,key,item_id,term,cost,discount,result) values(auth.uid(),'retry','vot-la-dua','week',250,0,'{}');`);
 const state=()=>Promise.all(['pik_wallet','pik_inventory','pik_shop_order','pik_star_ledger'].map(t=>rows('select * from '+t+' order by 1,2')));
 const before=await state(),prices=()=>rows('select item_id,price_7d,price_30d,price_buy from pik_shop_catalog order by item_id'),old=await prices();
 assert.equal(old.length,30);
 await db.exec('begin');
 for(let n=1;n<=2;n++){
   await db.exec(ddl);const all=await prices();assert.equal(all.length,69);
   for(const item of old)assert.deepEqual(all.find(i=>i.item_id===item.item_id),item);
   for(const {id,week,month,buy} of catalog)assert.deepEqual(all.find(i=>i.item_id===id),{item_id:id,price_7d:week,price_30d:month,price_buy:buy});
   assert.deepEqual(await state(),before);
   console.log('Lần',n,'đủ 69 mã và giá, ví, quyền, đơn, sổ cái không đổi');
 }
 await db.exec('rollback');assert.deepEqual(await prices(),old);assert.deepEqual(await state(),before);
 console.log('Rollback về 30 đạt');
} catch(e){console.error(e.message,e.detail,e.position);process.exitCode=1}finally{await db.close()}
