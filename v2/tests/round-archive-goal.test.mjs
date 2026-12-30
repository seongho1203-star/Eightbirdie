import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './helpers.mjs';
import {renderGoalCard} from '../../public/league-views.js';
import {nextTarget,strokes} from '../../public/league-model.js';

test('미션 초기화와 금액 입력 후에도 미확정 일정은 원본을 보관하며 삭제·복원한다',async()=>{
 const f=await fixture();try{
  let r=await f.create();assert.equal((await f.act('mission.draw',{roundId:r.id},'g1')).status,200);assert.equal((await f.act('mission.reset',{roundId:r.id,revision:0})).status,200);
  assert.equal((await f.act('money.patch',{roundId:r.id,member:'g1',field:'start',value:10000,revision:0},'g1')).status,200);
  assert.equal((await f.act('money.patch',{roundId:r.id,member:'g1',field:'end',value:0,revision:1},'g1')).status,200);
  assert.equal((await f.act('donation.set',{roundId:r.id,member:'g1',value:1000,revision:0},'g1')).status,200);
  const before=await f.get(),d={roundId:r.id,revision:0,confirmed:true};
  assert.equal((await f.act('round.cancel',d,'g1')).status,403);assert.equal((await f.act('round.cancel',{...d,confirmed:false})).status,400);
  assert.equal((await f.act('round.cancel',d)).status,200);let s=await f.get();assert.equal(s.rounds.length,1);assert.equal(s.cancelledRounds[0].id,r.id);
  assert.deepEqual(s.cancelledRounds[0].participants,before.rounds.at(-1).participants);assert.deepEqual(s.features['feature:mission:'+r.id+':g1'],before.features['feature:mission:'+r.id+':g1']);
  assert.equal((await f.act('money.patch',{roundId:r.id,member:'g1',field:'end',value:1000,revision:2},'g1')).status,409);
  assert.equal((await f.act('round.restore',{roundId:r.id,revision:1,confirmed:true})).status,200);s=await f.get();assert.deepEqual(s.rounds.at(-1).participants,before.rounds.at(-1).participants);assert.equal(s.features['feature:donation:'+r.id+':g1'].value,1000);assert.deepEqual(s.rounds[0],before.rounds[0]);
 }finally{f.sqlite.close();}
});
test('확정된 1차 기록과 재확정 중인 과거 결과는 일정 삭제로 숨길 수 없다',async()=>{
 const f=await fixture();try{
  const original=(await f.get()).rounds[0];assert.equal((await f.act('round.cancel',{roundId:original.id,revision:0,confirmed:true})).status,409);
  let r=await f.ready();assert.equal((await f.act('round.finalize',{roundId:r.id,revision:r.revision})).status,200);r=await f.latest();assert.equal((await f.act('round.reopen',{roundId:r.id,revision:r.revision,confirmed:true,reason:'보존 검증을 위한 재확인'})).status,200);
  assert.equal((await f.act('round.cancel',{roundId:r.id,revision:0,confirmed:true})).status,409);assert.equal((await f.get()).rounds.length,2);
 }finally{f.sqlite.close();}
});
test('목표 미적용인 1차도 시즌과 관계없이 홈 기록과 스코어카드로 표시한다',async()=>{
 const f=await fixture();try{await f.create();const s=await f.get(),r=s.rounds[0],score=strokes(s,r,'g3'),html=renderGoalCard({state:s,me:'g3',season:'2099'});assert.equal(nextTarget(s,'g3'),null);assert.match(html,/현재 기록 평균/);assert.match(html,/4차부터 목표 적용/);assert.match(html,/목표 미적용/);assert(html.includes('data-round="'+r.id+'"'));assert(html.includes('<strong>'+score+'</strong>'));assert.match(html,/data-act="my-scorecards"/);assert(!html.includes('goal-chip tap ok'));}finally{f.sqlite.close();}
});
test('4차 목표와 달성 판정은 기존 확정 스냅샷으로 계산한다',async()=>{
 const f=await fixture();try{for(let i=0;i<2;i++){const r=await f.ready();assert.equal((await f.act('round.finalize',{roundId:r.id,revision:r.revision})).status,200);}const r=await f.ready(),s=await f.get(),target=r.participants.find(p=>p.member_id==='g3').target;assert.equal(r.seq,4);assert.equal(nextTarget(s,'g3'),target);const html=renderGoalCard({state:s,me:'g3'});assert(html.includes('<b>'+target+'</b>'));assert.match(html,/1~3차 평균/);assert.match(html,/목표 달성/);assert.match(html,/goal-chip tap ok/);}finally{f.sqlite.close();}
});
