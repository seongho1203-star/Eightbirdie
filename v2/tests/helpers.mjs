import {DatabaseSync} from 'node:sqlite';import {readFileSync} from 'node:fs';import assert from 'node:assert/strict';
import {adapter} from '../scripts/local-db.mjs';import {migrateLegacy} from '../scripts/migrate-legacy.mjs';import {syntheticLegacy} from '../scripts/fixture.mjs';import {IDS,PARS} from '../src/rules.mjs';import worker from '../src/worker.mjs';import {hash} from '../src/db.mjs';
export const schema=()=>readFileSync(new URL('../migrations/001_normalized.sql',import.meta.url),'utf8').split('\n').filter(x=>x.trim());
export async function fixture(existingDb,dispatch){
 // EB_DB=postgres 이면 같은 테스트를 Supabase와 같은 Postgres 엔진에서 돌린다.
 if(!existingDb&&process.env.EB_DB==='postgres')existingDb=await (await import('../../supabase/tests/pg.mjs')).pgDb();
 const sqlite=existingDb?(existingDb.pg?existingDb.sqlite:null):new DatabaseSync(':memory:'),db=existingDb||adapter(sqlite);for(const line of schema())await db.prepare(line).run();await db.prepare("INSERT OR IGNORE INTO safety_guard VALUES(1,'local-synthetic-v2','test')").run();
 const codes=Object.fromEntries(IDS.map(id=>[id,crypto.randomUUID()]));await migrateLegacy(db,syntheticLegacy(),{codes});
 const env={MODE:'test',PROJECT_TAG:'eightbirdie-v2-isolated',TEST_DB_TOKEN:'local-synthetic-v2',V2_DB:db,ASSETS:{fetch:()=>new Response('static')}};
 const send=dispatch||((url,options)=>worker.fetch(new Request(url,options),env)),cookies={},passwords=Object.fromEntries(IDS.map(id=>[id,crypto.randomUUID()]));
 async function req(path,body,who='g3',cookieOverride){const url='http://test.local/api/'+path,res=await send(url,{method:body?'POST':'GET',headers:{Origin:'http://test.local',Cookie:cookieOverride??cookies[who]??'',...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})}),data=await res.json();return {status:res.status,data,cookie:res.headers.get('Set-Cookie')?.split(';')[0]}}
 for(const id of IDS){const r=await req('login',{member:id},id);assert.equal(r.status,200,JSON.stringify(r.data));cookies[id]=r.cookie}
 const act=(action,data,who='g3',requestId=crypto.randomUUID())=>req('action',{action,data,requestId},who),get=async()=>{const r=await req('state');assert.equal(r.status,200);return r.data},latest=async()=>(await get()).rounds.at(-1);
 async function create(){const r=await act('round.create',{course:'합성 경쟁 테스트 CC',date:'2027-01-01'});assert.equal(r.status,200,JSON.stringify(r.data));return latest()}
 async function starts(r){const out=await Promise.all(IDS.map(id=>act('money.patch',{roundId:r.id,member:id,field:'start',value:100000,revision:0},id)));out.forEach(x=>assert.equal(x.status,200,JSON.stringify(x.data)));return latest()}
 async function end(r){const x=await act('round.end',{roundId:r.id,revision:r.revision});assert.equal(x.status,200,JSON.stringify(x.data));return latest()}
 async function ends(r,values){const out=await Promise.all(IDS.map((id,i)=>act('money.patch',{roundId:r.id,member:id,field:'end',value:values?.[i]??100000,revision:r.participants.find(p=>p.member_id===id).money_revision},id)));out.forEach(x=>assert.equal(x.status,200,JSON.stringify(x.data)));return latest()}
 async function card(r,g,part='full',overrides={}){
  const who=r.participants.find(p=>p.group_id===g).member_id,create=await act('ocr.create',{roundId:r.id,group:g,part,hash:await hash(crypto.randomUUID()),groupRevision:r.groups.find(x=>x.group_id===g).revision},who);assert.equal(create.status,200,JSON.stringify(create.data));const id=create.data.jobId;
  const rows=r.participants.filter(p=>p.group_id===g).map(p=>{const i=IDS.indexOf(p.member_id),values=PARS.map((n,h)=>n+(h<i+1?1:0)).slice(part==='back'?9:0,part==='full'?18:part==='back'?18:9);return {member:p.member_id,values,printedTotal:values.reduce((a,b)=>a+b,0),confidence:95,...overrides}});
  const result=await act('ocr.result',{jobId:id,revision:0,rows},who);assert.equal(result.status,200,JSON.stringify(result.data));return {id,rows,who,r:await latest()};
 }
 async function approve(r,g,transform=x=>x){const who=r.participants.find(p=>p.group_id===g).member_id;const jobs=r.jobs.filter(j=>j.group_id===g).map(j=>({id:j.id,revision:j.revision,rows:j.rows.map(row=>({member:row.member_id,values:JSON.parse(row.values_json),printedTotal:row.printed_total,note:row.review_note||''}))}));return act('ocr.approve',{roundId:r.id,group:g,groupRevision:r.groups.find(x=>x.group_id===g).revision,jobs:transform(jobs),confirmed:true},who)}
 async function ready(){let r=await create();r=await starts(r);r=await end(r);r=await ends(r);for(const g of ['A','B']){r=(await card(r,g)).r;const x=await approve(r,g);assert.equal(x.status,200,JSON.stringify(x.data));r=await latest()}return r}
 return {sqlite,db,env,codes,passwords,cookies,req,act,get,latest,create,starts,end,ends,card,approve,ready};
}
