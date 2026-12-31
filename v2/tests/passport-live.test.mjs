import test from 'node:test';import assert from 'node:assert/strict';
import {fixture} from './helpers.mjs';import {pastVisits} from '../../public/passports.js';
const check=(r,n=200)=>assert.equal(r.status,n,JSON.stringify(r.data));
test('지난 방문은 회원 누구나 등록·삭제하고 다시 등록할 수 있다',async()=>{
 const f=await fixture(),d={name:'아사히 컨트리클럽',ko:'',date:'2025-03-02',country:'JP'};
 check(await f.act('passport.add',d,'g1'));check(await f.act('passport.add',{...d,name:'아사히CC'},'g2'),400);check(await f.act('passport.add',{...d,country:'XX'},'g2'),400);
 let [v]=pastVisits(await f.get());assert.equal(v.name,'아사히 컨트리클럽');
 check(await f.act('passport.delete',{id:v.id,revision:0},'g2'),409);check(await f.act('passport.delete',{id:v.id,revision:v.revision},'g2'));assert.equal(pastVisits(await f.get()).length,0);
 check(await f.act('passport.delete',{id:v.id,revision:v.revision+1},'g2'),409);check(await f.act('passport.add',d,'g2'));assert.equal(pastVisits(await f.get()).length,1);
 const out=await Promise.all([f.act('passport.add',{...d,date:'2025-04-01'},'g1'),f.act('passport.add',{...d,date:'2025-04-01'},'g3')]);assert.equal(out.filter(x=>x.status===200).length,1);assert.equal(pastVisits(await f.get()).length,2);f.sqlite.close();
});
