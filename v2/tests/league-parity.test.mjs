import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './helpers.mjs';
import {toClubState} from '../../public/club-state.js';
import {scheduledRounds} from '../../public/schedules.js';
import {PARS} from '../src/rules.mjs';
import {dueNotifications,validPushSubscription,sendDueNotifications} from '../src/league-push.mjs';
import {roundWeather} from '../src/league-weather.mjs';
const check=(r,n=200)=>assert.equal(r.status,n,JSON.stringify(r.data));
test('JTFAG 입력 흐름: 본인 시작금액 이후 즉시 남은금액, 0원과 미입력 구별',async()=>{
 const f=await fixture(),r=await f.create();check(await f.act('money.patch',{roundId:r.id,member:'g1',field:'end',value:0,revision:0},'g1'),409);
 check(await f.act('money.patch',{roundId:r.id,member:'g1',field:'start',value:100000,revision:0},'g1'));check(await f.act('money.patch',{roundId:r.id,member:'g1',field:'end',value:0,revision:1},'g1'));
 let fresh=await f.latest();assert.equal(fresh.status,'open');assert.equal(fresh.participants.find(p=>p.member_id==='g1').end_amount,0);assert.equal(fresh.participants.filter(p=>p.start_amount===null).length,7);
 check(await f.act('money.patch',{roundId:r.id,member:'g1',field:'start',value:null,revision:2},'g1'),409);f.sqlite.close();
});
test('찬조는 본인만 입력·충돌 검출·원본 정산과 공금을 유지한다',async()=>{
 const f=await fixture(),r=await f.create(),before=(await f.get()).legacy;
 check(await f.act('donation.set',{roundId:r.id,member:'g1',value:30000,revision:0},'g2'),403);
 check(await f.act('donation.set',{roundId:r.id,member:'g1',value:30000,revision:0},'g1'));check(await f.act('donation.set',{roundId:r.id,member:'g1',value:10000,revision:0},'g1'),409);
 const state=await f.get();assert.equal(toClubState(state).roundMoney[r.id].g1.donate,30000);assert.equal(state.balance,0);assert.equal(state.rounds.at(-1).participants[0].start_amount,null);assert.deepEqual(state.legacy,before);f.sqlite.close();
});
test('동일 회원의 서로 다른 칸은 동시에 저장하고 같은 칸의 오래된 입력은 거절한다',async()=>{
 const f=await fixture(),r=await f.create();check(await f.act('money.patch',{roundId:r.id,member:'g1',field:'start',value:100000,revision:0,expected:null},'g1'));
 const writes=await Promise.all([f.act('money.patch',{roundId:r.id,member:'g1',field:'start',value:120000,revision:1,expected:100000},'g1'),f.act('money.patch',{roundId:r.id,member:'g1',field:'end',value:90000,revision:1,expected:null},'g1')]);writes.forEach(x=>check(x));const p=(await f.latest()).participants.find(p=>p.member_id==='g1');assert.equal(p.start_amount,120000);assert.equal(p.end_amount,90000);
 check(await f.act('money.patch',{roundId:r.id,member:'g1',field:'start',value:777,revision:1,expected:100000},'g1'),409);f.sqlite.close();
});
test('임시 총타는 같은 조만, 18홀 직접 입력은 네 명과 확인·사유가 필수',async()=>{
 const f=await fixture(),r=await f.create();check(await f.act('score.total',{roundId:r.id,member:'g1',value:80,revision:0},'g5'),403);check(await f.act('score.total',{roundId:r.id,member:'g1',value:80,revision:0},'g1'));
 const rows=r.participants.filter(p=>p.group_id==='A').map((p,i)=>({member:p.member_id,values:PARS.map((v,h)=>v+(h<i+1?1:0))})),data={roundId:r.id,group:'A',groupRevision:0,rows,reason:'원본 카드 대조 입력',confirmed:true};
 check(await f.act('score.manual',{...data,rows:rows.slice(0,3)},'g1'),400);check(await f.act('score.manual',data,'g5'),403);check(await f.act('score.manual',data,'g1'));
 const fresh=await f.latest();assert.equal(fresh.scores.length,72);assert.equal(fresh.groups.find(g=>g.group_id==='A').score_ready,1);assert(fresh.participants.every(p=>p.start_amount===null));check(await f.act('score.total',{roundId:r.id,member:'g1',value:81,revision:1},'g1'),409);f.sqlite.close();
});
test('예정 일정 수정·삭제·동시 수정은 기존 경기와 별도로 처리한다',async()=>{
 const f=await fixture();await f.create();const saved=await f.act('schedule.add',{course:'예정 CC',date:'2027-02-10',time:'08:00'});check(saved);const id=saved.data.scheduleId,d={id,course:'바뀐 CC',date:'2027-02-11',time:'13:07',out:'동',into:'서',revision:0};
 check(await f.act('schedule.edit',d,'g1'),403);check(await f.act('schedule.edit',d));check(await f.act('schedule.edit',d),409);assert.equal(scheduledRounds(await f.get())[0].time,'13:07');
 check(await f.act('schedule.cancel',{id,revision:1}));assert.equal(scheduledRounds(await f.get()).length,0);check(await f.act('round.create',{scheduleId:id}),409);assert.equal((await f.get()).rounds.length,2);f.sqlite.close();
});
test('빈 최근 차수 취소·복원은 조 편성과 목표 스냅샷을 보존한다',async()=>{
 const f=await fixture(),r=await f.create(),before=r.participants.map(p=>[p.member_id,p.group_id,p.target,p.sources_json]);
 check(await f.act('round.cancel',{roundId:r.id,revision:0,confirmed:true}));let state=await f.get();assert.equal(state.rounds.length,1);assert.equal(state.cancelledRounds[0].id,r.id);
 check(await f.act('money.patch',{roundId:r.id,member:'g1',field:'start',value:1000,revision:0},'g1'),409);
 check(await f.act('round.restore',{roundId:r.id,revision:1,confirmed:true}));state=await f.get();assert.equal(state.rounds.length,2);assert.deepEqual(state.rounds.at(-1).participants.map(p=>[p.member_id,p.group_id,p.target,p.sources_json]),before);f.sqlite.close();
});
test('관리자 일정 수정은 경기 기록 등록 전만 허용하고 조·목표는 유지한다',async()=>{
 const f=await fixture(),r=await f.create(),d={roundId:r.id,roundRevision:r.revision,revision:0,course:'새로운 CC',date:'2027-01-15',time:'09:17',out:'동',into:'서'};check(await f.act('round.schedule',d,'g1'),403);check(await f.act('round.schedule',d));let fresh=await f.latest();assert.equal(fresh.course,'새로운 CC');assert.equal((await f.get()).schedule[r.id].time,'09:17');assert.deepEqual(fresh.participants,r.participants);
 fresh=(await f.card(fresh,'A')).r;check(await f.approve(fresh,'A'));fresh=await f.latest();check(await f.act('round.schedule',{...d,roundRevision:fresh.revision,revision:1}),409);f.sqlite.close();
});
test('공금 메모는 원장 금액·잔액·원본을 변경하지 않고 별도로 저장한다',async()=>{
 const f=await fixture(),posted=await f.act('fund.post',{amount:10000,item:'회비',memo:'원본'});check(posted);const s=await f.get(),entry=s.ledger[0];check(await f.act('fund.memo',{id:entry.id,memo:'메모 보완',revision:0},'g1'),403);check(await f.act('fund.memo',{id:entry.id,memo:'메모 보완',revision:0}));const after=await f.get();assert.equal(after.balance,10000);assert.equal(after.ledger[0].memo,'원본');assert.equal(after.features['feature:fund-memo:'+entry.id].memo,'메모 보완');f.sqlite.close();
});
test('미션 초기화 후 복원은 이전 미션을 되살리며 새 뽑기 이후 복원을 거절한다',async()=>{
 const f=await fixture(),r=await f.create();check(await f.act('mission.draw',{roundId:r.id},'g1'));const old=toClubState(await f.get()).missionDraws[r.id].g1;
 check(await f.act('mission.reset',{roundId:r.id,revision:0}));assert.equal(toClubState(await f.get()).missionDraws[r.id].g1,undefined);
 check(await f.act('mission.restore',{roundId:r.id,revision:1}));assert.deepEqual(toClubState(await f.get()).missionDraws[r.id].g1,old);check(await f.act('mission.reset',{roundId:r.id,revision:2}));check(await f.act('mission.draw',{roundId:r.id},'g1'));assert(toClubState(await f.get()).missionDraws[r.id].g1);check(await f.act('mission.restore',{roundId:r.id,revision:3}),409);f.sqlite.close();
});
test('개인별 알림 설정과 한국 시각의 당일·1시간 전, 지연 중복 판정',async()=>{
 const f=await fixture(),r=await f.create();check(await f.act('notify.settings',{revision:0,days:[1,0],hour:7,minute:0,oneHour:true},'g1'));const s=await f.get();s.schedule[r.id]={time:'08:00'};const prefs=s.features['feature:notify:g1'],now=Date.parse('2027-01-01T07:00:00+09:00'),due=dueNotifications(s,prefs,now);assert.equal(due.length,2);assert(due.some(x=>x.kind==='mission'));assert.equal(dueNotifications(s,prefs,now+16*60e3).length,0);check(await f.act('notify.settings',{revision:1,days:[-1],hour:7,minute:0},'g1'),400);f.sqlite.close();
});
test('구독 허용 출처·비밀정보 분리·알림 중복 발송 방지',async()=>{
 const f=await fixture(),r=await f.create(),key=await f.req('push/key');check(key);assert(key.data.publicKey);const pub=key.data.publicKey,sub={endpoint:'https://fcm.googleapis.com/fcm/send/synthetic-device',keys:{p256dh:pub,auth:'AAAAAAAAAAAAAAAAAAAAAA'}};
 assert(validPushSubscription(sub));assert(!validPushSubscription({...sub,endpoint:'http://127.0.0.1/private'}));assert(!validPushSubscription({...sub,endpoint:'https://example.com/proxy'}));check(await f.req('push/subscribe',{subscription:sub,label:'합성 기기'},'g1'));
 let state=await f.get();assert(!JSON.stringify(state).includes('push:vapid'));assert(!JSON.stringify(state).includes('synthetic-device'));check(await f.req('push/devices',null,'g1'),403);check(await f.req('push/devices'));state.schedule[r.id]={time:'08:00'};let sends=0;const send=async()=>{sends++;return new Response('',{status:201})},timestamp=Date.parse('2027-01-01T07:00:00+09:00');const first=await sendDueNotifications(f.db,state,{timestamp,send}),second=await sendDueNotifications(f.db,state,{timestamp,send});assert.equal(first.sent,1);assert.equal(second.sent,0);assert.equal(sends,1);f.sqlite.close();
});
test('날씨는 저장된 골프장만 조회하며 예보 범위와 재조회 캐시를 지킨다',async()=>{
 const f=await fixture(),r=await f.create();r.course='해피니스CC';r.played_on='2027-01-01';const s=await f.get();s.rounds[s.rounds.length-1]=r;let calls=0;const send=async()=>{calls++;return Response.json({daily:{time:['2027-01-01'],weather_code:[0],temperature_2m_min:[-1],temperature_2m_max:[8],precipitation_probability_max:[10]}})},now=Date.parse('2026-12-30T09:00:00+09:00');const a=await roundWeather(s,r.id,send,now);assert.equal(a.text,'-1° ~ 8° · 강수 10%');await roundWeather(s,r.id,send,now+1000);assert.equal(calls,1);await assert.rejects(()=>roundWeather(s,'missing',send,now));f.sqlite.close();
});

test('공금 취소 후 복원은 한 번만 추가하고 원장 이력을 그대로 보존한다',async()=>{
 const f=await fixture();check(await f.act('fund.post',{amount:12000,item:'모임 회비',memo:'합성 원본'}));let s=await f.get();const id=s.ledger[0].id;check(await f.act('fund.cancel',{id,reason:'잘못 취소한 합성 기록'}));assert.equal((await f.get()).balance,0);
 check(await f.act('fund.restore',{id,revision:0,confirmed:true,reason:'취소한 기록 복원'},'g1'),403);check(await f.act('fund.restore',{id,revision:0,confirmed:true,reason:'취소한 기록 복원'}));s=await f.get();assert.equal(s.balance,12000);assert.equal(s.ledger.length,3);check(await f.act('fund.restore',{id,revision:0,confirmed:true,reason:'중복 복원 시도'}),409);f.sqlite.close();
});
