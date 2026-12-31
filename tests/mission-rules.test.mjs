import test from 'node:test';import assert from 'node:assert/strict';
import {IDS,PARS,initial,newRound} from '../public/legacy/league.js';
import {normalizeClub,drawMissions,redrawMission,missionResults,MISSION_DEFS} from '../public/legacy/club-features.js';
import {MISSION_BY_ID} from '../public/legacy/mission-pool.js';
const PAR=PARS.reduce((a,b)=>a+b),holes=total=>{const x=total-PAR;return PARS.map((p,i)=>p+Math.floor(x/18)+(i<((x%18)+18)%18?1:0))};
const TOTALS={g1:84,g2:86,g3:95,g4:98,g5:102,g6:105,g7:107,g8:109};
function add(s,seq,totals,done=true){const r=newRound(s,{date:'2026-01-'+String(seq).padStart(2,'0'),course:'시험'});r.seq=seq;r.teams={a:IDS.slice(0,4),b:IDS.slice(4)};r.targets=Object.fromEntries(IDS.map(id=>[id,90]));if(totals)for(const id of IDS)r.scores[id].holes=holes(totals[id]);if(done)r.result={standings:[...IDS].sort((a,b)=>totals[a]-totals[b]).map((id,i)=>({id,rank:i+1}))};s.rounds.push(r);return r}
const many=(s,r,id,n=1500)=>Array.from({length:n},()=>drawMissions(s,r,id).slots);
const judge=(s,r,id,slot)=>{s.missionDraws[r.id]={[id]:{slots:[slot]}};return missionResults(s,r,id)[0]};
test('내 평균 기준 미션은 각자의 기록으로 목표를 정해 고정하고 시즌이 바뀌어도 이어진다',()=>{
 const s=normalizeClub(initial());add(s,1,TOTALS);const r=add(s,2,null,false);s.rounds[0].season='2026';r.season='2027';s.season='2027';
 for(const [id,n]of [['g1',82],['g8',107]]){const got=many(s,r,id).map(x=>x[0]).filter(x=>x.id==='myAvg2');assert(got.length);assert(got.every(x=>x.n===n&&x.lv===2));}
 const slot={id:'myAvg2',lv:2,n:107};r.scores.g8.holes=holes(107);let x=judge(s,r,'g8',slot);assert.equal(x.title,'107타 이하');assert.equal(x.ok,true);r.scores.g8.holes=holes(108);assert.equal(judge(s,r,'g8',slot).ok,false);
});
test('고정 숫자 미션은 더 나오지 않지만 예전 기록은 그대로 판정한다',()=>{
 const s=normalizeClub(initial());const r=add(s,1,TOTALS);assert(!MISSION_DEFS.some(d=>d.id==='gross89'));assert.equal(judge(s,r,'g1',{id:'gross89',lv:2}).ok,true);assert.equal(judge(s,r,'g1',{id:'duo95',lv:1,who:'g5'}).ok,false);
 const e=add(s,2,null,false);for(const id of IDS)for(const x of many(s,e,id,200).flat())assert(!MISSION_BY_ID[x.id].retired);
});
test('조 미션은 둘째 자리에 약 3분의 1 비율로 나오고 난이도 합을 지킨다',()=>{
 const s=normalizeClub(initial());add(s,1,TOTALS);const r=add(s,2,null,false);for(const id of ['g1','g5','g8']){const all=many(s,r,id,3000),n=all.filter(x=>x[1].team).length/all.length;assert(n>.2&&n<.55,id+n);assert(all.every(x=>!x[0].team&&!x[0].who&&(x[1].team||x[1].who)));assert(all.every(([a,b])=>a.lv+b.lv>=3&&a.lv+b.lv<=4));}
 assert(!many(s,r,'g1',3000).some(x=>x[1].id==='tmRankUp'||x[1].id==='tmTarget'));assert(many(s,r,'g8',3000).some(x=>x[1].id==='tmRankUp'&&x[1].n===8&&x[1].lv===1));
 r.teams=null;assert(!many(s,r,'g1',300).some(x=>x[1].team));
});
test('조 미션 판정: 우리 조·상대 조·순위·목표 타수',()=>{
 const s=normalizeClub(initial()),r=add(s,4,TOTALS);const ok=(id,m,x={})=>judge(s,r,id,{id:m,lv:1,team:true,...x}).ok;
 assert.equal(ok('g1','tmTop1'),true);assert.equal(ok('g5','tmTop1'),true);assert.equal(ok('g2','tmTop1'),false);assert.equal(ok('g2','tmTop2'),true);assert.equal(ok('g3','tmTop2'),false);
 r.scores.g2.holes=holes(84);assert.equal(ok('g1','tmTop1'),false);assert.equal(ok('g1','tmTop2'),true);
 assert.equal(ok('g1','tmBirdie'),false);r.scores.g2.holes[0]=PARS[0]-1;assert.equal(ok('g1','tmBirdie'),true);assert.equal(ok('g5','tmBirdie'),false);
 assert.equal(ok('g1','tmTarget'),false);for(const id of IDS)r.targets[id]=109;assert.equal(ok('g8','tmTarget'),true);
 assert.equal(ok('g3','tmRankUp',{n:4}),true);assert.equal(ok('g3','tmRankUp',{n:3}),false);r.result=null;assert.equal(ok('g3','tmRankUp',{n:4}),null);assert.equal(ok('g1','tmPar',{n:0}),true);
 r.scores.g8.holes[3]=null;assert.equal(ok('g1','tmPar',{n:0}),null);assert.equal(judge(s,r,'g1',{id:'tmPar',lv:1,team:true,n:20}).title,'우리 조 파 합계 20개 이상');
});
test('다시 뽑아도 둘째 자리는 멤버나 조 미션이다',()=>{
 for(let i=0;i<200;i++){const s=normalizeClub(initial()),p=add(s,1,TOTALS);p.scores.g1.holes[2]=1;const r=add(s,2,null,false);s.missionDraws[r.id]={g1:drawMissions(s,r,'g1')};const old=s.missionDraws[r.id].g1.slots[1].id;redrawMission(s,r,'g1',1);const x=s.missionDraws[r.id].g1.slots[1];assert(x.team||x.who);assert.notEqual(x.id,old);}
});
