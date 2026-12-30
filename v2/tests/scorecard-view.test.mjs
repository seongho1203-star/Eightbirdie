import test from 'node:test';
import assert from 'node:assert/strict';
import {renderScorecard,renderScorecardSheet,renderGoalCard} from '../../public/league-views.js';
import {MEMBERS,strokes} from '../../public/league-model.js';
import {fixture} from './helpers.mjs';

const card=(pars,values)=>({id:'card-1',seq:1,course:'합성 스코어카드 CC',played_on:'2099-01-01',pars,scores:values.map((v,i)=>({member_id:'g3',hole:i+1,strokes:v})),entries:[]});
const context={state:{schedule:{'card-1':{out_course:'정',in_course:'남'}}}};

test('합성 스코어 90타를 OUT 45·IN 45와 파 대비 +18로 표시한다',()=>{
 const pars=[4,4,3,5,4,3,4,5,4,4,4,3,5,4,5,4,3,4],values=pars.map(p=>p+1),r=card(pars,values),html=renderScorecardSheet(context,r,'g3');
 assert.match(html,/1차 스코어카드 · 신성호/);assert.match(html,/합성 스코어카드 CC · 정–남/);assert.match(html,/<b>90<\/b>타 <span class="over">\+18<\/span>/);
 assert.match(html,/<b>45<\/b>/);assert.match(html,/<b>45<\/b>/);
 for(const label of ['버디 0','이글 이상 0','파 0','보기 18','더블 이상 0'])assert(html.includes(label));
 assert.equal([...html.matchAll(/<span class="sc-s /g)].length,18);assert.match(html,/aria-modal="true"/);assert.match(html,/data-act="close">닫기/);
});

test('파가 72가 아닌 코스에서도 합계와 다섯 가지 홀 분류가 일치한다',()=>{
 const pars=Array(18).fill(4);pars[0]=3;pars[1]=3;const values=pars.map((p,i)=>i<2?1:i===2?p-1:i===3?p:i===4?p+1:p+2),r=card(pars,values),html=renderScorecard(context,r,'g3'),total=values.reduce((a,b)=>a+b,0),delta=total-70;
 assert(html.includes('<b>'+total+'</b>타 <span class="over">+'+delta+'</span>'));
 for(const label of ['버디 1','이글 이상 2','파 1','보기 1','더블 이상 13'])assert(html.includes(label));
 assert.equal([...html.matchAll(/<span class="sc-s eagle">1/g)].length,2);
 assert.match(html,/<span class="sc-s birdie">3/);assert.match(html,/<span class="sc-s par">4/);assert.match(html,/<span class="sc-s bogey">5/);assert.match(html,/<span class="sc-s double">6/);
 const under=renderScorecard(context,card(pars,pars.map(p=>p-1)),'g3');assert.match(under,/<span class="under">-18/);
 assert.match(renderScorecard(context,card(pars,pars),'g3'),/이븐파/);
});

test('총타수만 있는 라운드에서는 홀별 기록을 만들지 않고 등록 전으로 표시한다',()=>{
 const r=card(Array(18).fill(4),[]);r.entries=[{member_id:'g3',total:90}];const html=renderScorecardSheet(context,r,'g3',{back:true});
 assert.match(html,/<b>90<\/b>/);assert.match(html,/홀별 기록 등록 전/);assert(!html.includes('<table'));assert.match(html,/data-act="my-scorecards"/);
 assert.match(renderScorecardSheet(context,undefined,'g3'),/기록을 찾을 수 없습니다/);
});

test('홈 멤버 카드가 8명의 최근 평균·경기 수와 다음 목표를 구별한다',async()=>{
 const f=await fixture();try{
  const s=await f.get(),base=s.rounds[0],initial=renderGoalCard({state:s,me:'g3'});
  assert.match(initial,/멤버 최근 평균/);assert.match(initial,/신성호 최근 1경기 평균 \d+타 · 본인/);
  for(const m of MEMBERS)assert(initial.includes(m.name+'</span><div class="goal-member-value"><b>'+strokes(s,base,m.id)+'</b>'));
  s.rounds=Array.from({length:6},(_,i)=>({...structuredClone(base),id:'average-'+i,seq:i+1,scores:[],entries:MEMBERS.map((m,j)=>({member_id:m.id,total:80+i+j})),participants:base.participants.map(p=>({...p,target:null}))}));
  const html=renderGoalCard({state:s,me:'g3'}),members=html.split('<div class="goal-members-grid">')[1];
  assert.equal([...members.matchAll(/class="goal-member(?: is-me)?"/g)].length,8);assert.equal([...members.matchAll(/class="goal-member is-me"/g)].length,1);
  for(const m of MEMBERS){const recent=s.rounds.slice(-5),expected=Math.floor(recent.reduce((n,r)=>n+strokes(s,r,m.id),0)/5);assert(members.includes(m.name+'</span><div class="goal-member-value"><b>'+expected+'</b>'));}
  assert.match(html,/멤버 목표 타수/);assert.match(members,/신성호 다음 목표 \d+타 · 본인/);
 }finally{f.sqlite.close();}
});
