import test from 'node:test';
import assert from 'node:assert/strict';
import {initial,newRound} from '../public/league.js';
import {normalizeClub} from '../public/club-features.js';
import {deleteSchedule,resetMissions,scheduleDeleteReason} from '../public/club-operations.js';
import {canAct} from '../lib/permissions.mjs';
const fixture=()=>{const s=normalizeClub(initial()),r=newRound(s,{course:'일정 테스트',date:'2027-03-29'});s.rounds.push(r);return {s,r}};

test('미션 초기화와 일정 삭제는 별도 인증된 신성호님만 실행한다',()=>{
 for(const action of ['mission.reset','schedule.delete']){
  assert(canAct({member:'g3',admin:true},action));assert(!canAct({member:'g3',admin:false},action));
  assert(!canAct({member:'g1',admin:true},action));assert(!canAct({member:null,admin:true},action));
 }
});
test('차수별 미션 초기화는 다른 차수·시즌과 스코어·정산·사진을 보존한다',()=>{
 const {s,r}=fixture(),other=newRound(s),past=newRound(s,{season:'2025'});s.rounds.push(other,past);
 for(const x of s.rounds){s.missionDraws[x.id]={g1:{slots:[],redrawn:true}};s.mulliganUses[x.id]=['g1']}
 r.scores.g1.holes[0]=3;r.scores.g1.mulligans=1;s.roundMoney[r.id]={g1:{start:100,end:0}};s.photos=[{round:r.id,id:'photo'}];
 const scores=JSON.stringify(s.rounds),money=JSON.stringify(s.roundMoney),photos=JSON.stringify(s.photos);
 assert.equal(resetMissions(s,{scope:'round',id:r.id}),1);assert(!s.missionDraws[r.id]);assert(!s.mulliganUses[r.id]);assert(s.missionDraws[other.id]);assert(s.missionDraws[past.id]);
 assert.equal(JSON.stringify(s.rounds),scores);assert.equal(JSON.stringify(s.roundMoney),money);assert.equal(JSON.stringify(s.photos),photos);
 assert.equal(resetMissions(s,{scope:'season'}),2);assert(s.missionDraws[past.id]);
});
test('미션 초기화는 발표된 시즌과 잘못된 범위를 변경하지 않는다',()=>{
 const {s,r}=fixture();s.missionDraws[r.id]={g1:{slots:[]}};s.awards=[{season:s.season,awards:[]}];
 assert.throws(()=>resetMissions(s,{scope:'season'}),/시상/);assert(s.missionDraws[r.id]);
 assert.throws(()=>resetMissions(s,{scope:'round',id:'unknown'}),/선택/);assert.throws(()=>resetMissions(s,{id:r.id}),/범위/);
});
test('빈 예정 일정만 삭제하고 모든 연결 기록과 확정 결과를 보호한다',()=>{
 const changes=[
  (s,r)=>r.scores.g1.holes[3]=5,
  (s,r)=>r.scores.g1.back=40,
  (s,r)=>s.roundMoney[r.id]={g1:{start:0}},
  (s,r)=>s.diffReasons[r.id]={tip:100},
  (s,r)=>s.missionDraws[r.id]={g1:{slots:[]}},
  (s,r)=>s.mulliganUses[r.id]=['g1'],
  (s,r)=>s.photos.push({round:r.id}),
  (s,r)=>s.ledger.push({round:r.id}),
  (s,r)=>r.result={standings:[]},
  (s,r)=>s.awards.push({season:r.season,awards:[]})
 ];
 for(const change of changes){const {s,r}=fixture();change(s,r);const before=JSON.stringify(s);assert(scheduleDeleteReason(s,r));assert.throws(()=>deleteSchedule(s,{id:r.id}));assert.equal(JSON.stringify(s),before)}
 const {s,r}=fixture(),keep=newRound(s);s.rounds.push(keep);assert.equal(deleteSchedule(s,{id:r.id}).id,r.id);assert.deepEqual(s.rounds.map(r=>r.id),[keep.id]);
});
