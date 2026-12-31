import test from 'node:test';import assert from 'node:assert/strict';
import {IDS,PARS,initial,newRound} from '../public/legacy/league.js';
import {normalizeClub,badgeCollection,computeSeasonAwards,drawMissions,MISSION_DEFS} from '../public/legacy/club-features.js';
// order: 1위부터 8위까지의 멤버. totals: 멤버별 총타수.
function finished(s,order,totals={}){const r=newRound(s,{date:s.season+'-01-'+String(s.rounds.length+1).padStart(2,'0'),course:'시험 CC'});for(const id of IDS){let extra=(totals[id]??90)-PARS.reduce((a,b)=>a+b);r.scores[id].holes=PARS.map((p,i)=>p+Math.floor(extra/18)+(i<extra%18?1:0));}r.teams={a:IDS.slice(0,4),b:IDS.slice(4)};r.result={after:r.teams,before:null,up:[],down:[],standings:order.map((id,i)=>({id,rank:i+1}))};s.rounds.push(r);return r}
const club=()=>normalizeClub(initial()),badge=(s,id,key)=>badgeCollection(s,id).flatMap(g=>g.items).find(x=>x.id===key),rot=n=>[...IDS.slice(n),...IDS.slice(0,n)];
test('1위는 불사조, 8위는 번데기 뱃지를 받고 기존 획득 식별자를 유지한다',()=>{const s=club();finished(s,IDS);finished(s,IDS);
 assert(badge(s,'g1','phoenix1').earned&&badge(s,'g1','phoenix2').earned);assert(!badge(s,'g1','phoenix3').earned);assert(!badge(s,'g2','phoenix1').earned);assert.equal(badge(s,'g1','phoenixes').value,2);
 assert(badge(s,'g8','compost1').earned&&badge(s,'g8','compost2').earned);assert.equal(badge(s,'g8','compost1').name,'번데기 추락');assert.equal(badge(s,'g8','compost2').name,'번데기 2연속');assert(!badge(s,'g5','compost1').earned);finished(s,IDS);assert(badge(s,'g1','phoenix3').earned);assert.equal(badge(s,'g1','phoenixes').level,1)});
test('하극상은 직전 차수 상위 계급을 가장 많이 이긴 멤버다',()=>{const s=club();finished(s,IDS);finished(s,['g8',...IDS.slice(0,7)]);assert(badge(s,'g8','upset').earned);assert(!badge(s,'g1','upset').earned)});
test('불사조왕은 1위 횟수로 정하고 올해의 골퍼 동점도 1위 횟수로 가린다',()=>{const s=club();finished(s,IDS);finished(s,['g2','g3','g1',...IDS.slice(3)]);finished(s,['g1','g3','g4','g2',...IDS.slice(4)]);for(const r of s.rounds)s.roundMoney[r.id]=Object.fromEntries(IDS.map(id=>[id,{start:0,end:0,donate:0}]));const a=computeSeasonAwards(s).awards;assert.deepEqual(a.find(x=>x.title==='불사조왕').winners,['g1']);assert(!a.some(x=>x.title==='독수리왕'))});
const levels=(s,r,id,mission,who)=>{const seen=new Set();for(let i=0;i<4000;i++)for(const m of drawMissions(s,r,id).slots)if(m.id===mission&&(!who||m.who===who))seen.add(m.lv);return [...seen]};
test('실력 보정은 한 경기부터 작동하고 큰 차이는 별 두 단계를 조정한다',()=>{const s=club(),totals={g1:84,g2:86,g3:95,g4:98,g5:102,g6:105,g7:107,g8:109};const empty=newRound(s,{date:s.season+'-01-01',course:'빈 기록'});assert.deepEqual(levels(s,empty,'g1','vsGross','g8'),[2]);
 finished(s,IDS,totals);const r=newRound(s,{date:s.season+'-02-01',course:'다음'});s.rounds.push(r);
 const base=MISSION_DEFS.find(m=>m.id==='vsBy5').lv;assert.equal(base,3);assert.deepEqual(levels(s,r,'g1','vsBy5','g8'),[1]);assert.deepEqual(levels(s,r,'g1','vsBy5','g2'),[3]);assert.deepEqual(levels(s,r,'g5','vsBy5','g6'),[3]);assert.deepEqual(levels(s,r,'g8','vsBack','g1'),[3]);
 assert.deepEqual(levels(s,r,'g1','averageBreak'),[]);
 for(const id of IDS)for(let i=0;i<200;i++){const sum=drawMissions(s,r,id).slots.reduce((n,m)=>n+m.lv,0);assert(sum>=3&&sum<=4)}});
