import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './helpers.mjs';
import {IDS} from '../src/rules.mjs';
import {toClubState} from '../../public/club-state.js';
import {missionWallet,missionResults} from '../../public/legacy/club-features.js';
import {renderTrophies,renderCeremony} from '../../public/trophy-view.js';
import {MEMBER_KEY,rememberedMember,forgetMember,restoreMemberSession} from '../../public/member-session.js';
const check=(r,n=200)=>assert.equal(r.status,n,JSON.stringify(r.data));
const storage=()=>{const data=new Map();return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)}};
async function credit(f){const draws={'synthetic-round-1':{g1:{slots:[{id:'par3',lv:3},{id:'par3',lv:3}]}}};f.sqlite.prepare("UPDATE legacy_records SET payload_json=? WHERE source_key='missionDraws'").run(JSON.stringify(draws));}
test('세션 재접속과 만료 후 이름 복원, 이름 변경 후 자동 재선택 중단',async()=>{
 const local=storage(),calls=[],state={member:{id:'g3'}};
 const first=await restoreMemberSession(async path=>{calls.push(path);return state},local);assert.equal(first.member.id,'g3');assert.deepEqual(calls,['state']);assert.equal(rememberedMember(local),'g3');
 calls.length=0;let expired=true;
 const resumed=await restoreMemberSession(async(path,body)=>{calls.push([path,body]);if(path==='state'&&expired)throw Object.assign(Error('expired'),{status:401});if(path==='login'){assert.equal(body.member,'g3');expired=false;return {}}return state},local);
 assert.equal(resumed.member.id,'g3');assert.deepEqual(calls.map(x=>x[0]),['state','login','state']);forgetMember(local);assert.equal(rememberedMember(local),null);
 await assert.rejects(restoreMemberSession(async()=>{throw Object.assign(Error('choose'),{status:401})},local),e=>e.status===401);local.setItem(MEMBER_KEY,'g9');assert.equal(rememberedMember(local),null);
 const f=await fixture();const {cookie}=await f.req('login',{member:'g1'},'g1');assert(cookie);assert(f.sqlite.prepare('SELECT MAX(expires_at) AS t FROM sessions').get().t>Date.now()+300*86400000);f.sqlite.close();
});
test('8명 미션 수령을 각각 저장하고 재접속 시 원본 기록과 함께 복원',async()=>{
 const f=await fixture(),r=await f.create(),original=f.sqlite.prepare("SELECT payload_json FROM legacy_records WHERE source_key='club-envelope'").get().payload_json;
 const out=await Promise.all(IDS.map(id=>f.act('mission.draw',{roundId:r.id},id)));out.forEach(x=>check(x));
 const s=toClubState(await f.get());for(const id of IDS){const rec=s.missionDraws[r.id][id];assert.equal(rec.slots.length,2);assert(!rec.slots[0].who&&!rec.slots[0].team);assert(rec.slots[1].team||rec.slots[1].who&&rec.slots[1].who!==id);assert(rec.slots.reduce((n,m)=>n+m.lv,0)>=3);assert(rec.slots.reduce((n,m)=>n+m.lv,0)<=4);assert.equal(missionResults(s,s.rounds.at(-1),id).length,2)}
 assert.equal(f.sqlite.prepare("SELECT payload_json FROM legacy_records WHERE source_key='club-envelope'").get().payload_json,original);
 check(await f.act('mission.draw',{roundId:r.id},'g1'),409);check(await f.act('mission.draw',{roundId:r.id,member:'g2'},'g1'),403);f.sqlite.close();
});
test('동일 회원 동시 미션 수령은 한 번, 동일 요청 재전송은 같은 결과',async()=>{
 const f=await fixture(),r=await f.create(),requestId=crypto.randomUUID(),out=await Promise.all([f.act('mission.draw',{roundId:r.id},'g1',requestId),f.act('mission.draw',{roundId:r.id},'g1',requestId)]);out.forEach(x=>check(x));
 const rec=JSON.stringify(toClubState(await f.get()).missionDraws[r.id].g1);check(await f.act('mission.draw',{roundId:r.id},'g1'),409);assert.equal(JSON.stringify(toClubState(await f.get()).missionDraws[r.id].g1),rec);assert.equal(f.sqlite.prepare("SELECT COUNT(*) AS n FROM audit_events WHERE action='mission.draw'").get().n,1);f.sqlite.close();
});
test('재뽑기 2점·회당 1번, 멀리건 5점·라운드당 1번과 동시 지출 검사',async()=>{
 const f=await fixture();await credit(f);const r=await f.create();check(await f.act('mission.draw',{roundId:r.id},'g1'));
 assert.equal(missionWallet(toClubState(await f.get()),'g1').points,6);
 const out=await Promise.all([f.act('mission.redraw',{roundId:r.id,index:0},'g1'),f.act('mulligan.use',{roundId:r.id},'g1')]);assert.equal(out.filter(x=>x.status===200).length,1);assert.equal(out.filter(x=>x.status===409).length,1);
 const s=toClubState(await f.get()),w=missionWallet(s,'g1');assert(w.points===4||w.points===1);assert(w.spent===2||w.spent===5);
 if(s.missionDraws[r.id].g1.redrawn)check(await f.act('mission.redraw',{roundId:r.id,index:1},'g1'),400);else check(await f.act('mulligan.use',{roundId:r.id},'g1'),409);f.sqlite.close();
});
test('경기 종료와 미션 수령이 겹치면 종료 후 미션을 생성하지 않는다',async()=>{
 const f=await fixture();let r=await f.create();r=await f.starts(r);const original=f.db.batch;let ended=false;
 f.db.batch=async queries=>{if(!ended&&queries.some(q=>q.sql.startsWith('INSERT INTO legacy_records'))){ended=true;await f.end(r)}return original.call(f.db,queries)};
 check(await f.act('mission.draw',{roundId:r.id},'g1'),409);assert.equal(f.sqlite.prepare("SELECT COUNT(*) AS n FROM legacy_records WHERE source_key LIKE 'feature:mission:%'").get().n,0);f.sqlite.close();
});
test('시즌 시상은 관리자만 발표·취소하고 공로상과 실제 스코어를 표시',async()=>{
 const f=await fixture();const r=await f.ready();check(await f.act('round.finalize',{roundId:r.id,revision:r.revision}));
 check(await f.act('awards.publish',{season:'2027'},'g1'),403);check(await f.act('merit.set',{season:'2027',member:'g3',note:'모임 운영'}));check(await f.act('awards.publish',{season:'2027'}));
 const club=toClubState(await f.get()),award=club.awards.find(a=>a.season==='2027');assert.equal(award.awards.length,10);assert.deepEqual(award.awards.find(a=>a.title==='공로상').winners,['g3']);assert.deepEqual(award.awards.find(a=>a.title==='평균 타수상').winners,['g1']);
 const c={club,me:'g3',e:String,admin:false,btn:t=>`<button>${t}</button>`,trophySeason:'2027'};assert.match(renderTrophies(c),/tc-cell got/);assert.match(renderCeremony(c,1),/이관교/);
 check(await f.act('merit.set',{season:'2027',member:'g1',note:'변경'}),409);check(await f.act('awards.cancel',{season:'2027'}));assert(!toClubState(await f.get()).awards.some(a=>a.season==='2027'));f.sqlite.close();
});
