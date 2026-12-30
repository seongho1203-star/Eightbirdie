import test from 'node:test';
import assert from 'node:assert/strict';
import {initial,newRound,IDS} from '../public/league.js';
import {normalizeClub} from '../public/club-features.js';
import {renderCompactHome,renderRecentRound} from '../public/club-compact.js';
import {swipeTab,installTabSwipe} from '../public/tab-swipe.js';
const context=club=>({club,me:'g3',e:String,date:v=>v,icon:()=>'',avatar:()=>'',sh:t=>`<h2>${t}</h2>`,btn:(label,action)=>`<button data-act="${action}">${label}</button>`});
test('최근 요약은 빈 일정 대신 실제 기록을 보여주고 이름은 이동 링크가 아니다',()=>{
 const s=normalizeClub(initial()),c=context(s);assert.match(renderRecentRound(c),/첫 스코어/);
 const r=newRound(s,{course:'최근 CC',date:'2027-03-29'});s.rounds.push(r);for(const [i,id] of IDS.entries())r.scores[id].total=80+i;
 s.rounds.push(newRound(s,{course:'미래 CC'}));const html=renderRecentRound(c);assert.match(html,/최근 CC/);assert(!html.includes('미래 CC'));assert.match(html,/82타/);assert.equal((html.match(/scope="row"/g)||[]).length,8);
 const home=renderCompactHome(c);assert(!home.includes('member-record'));assert(!home.includes('hall-person'));assert.match(home,/최근 라운드 요약/);
 r.result={after:{a:IDS.slice(0,4),b:IDS.slice(4)},standings:IDS.map(id=>({id,move:'선발'})),up:[],down:[]};assert(!renderCompactHome(c).includes('member-record'));
});
test('좌우 이동은 인접 탭으로 제한하고 세로·짧은·느린 동작은 무시한다',()=>{
 const base={dx:-140,dy:10,elapsed:200,index:0,count:5};assert.deepEqual(swipeTab(base),{index:1,direction:1});
 assert.deepEqual(swipeTab({...base,dx:140,index:3}),{index:2,direction:-1});
 for(const x of [{dx:100},{index:4},{dy:150},{dx:30},{dx:20,velocity:1}])assert.equal(swipeTab({...base,...x}),null);
});
test('짧게 밀다 놓으면 복귀하고 빠른 플릭이나 충분한 거리에서는 옆 탭으로 이동한다',()=>{
 const base={dy:0,elapsed:500,index:2,count:5,width:390};assert.equal(swipeTab({...base,dx:-60,velocity:0}),null);assert.deepEqual(swipeTab({...base,dx:-40,velocity:-.6}),{index:3,direction:1});assert.deepEqual(swipeTab({...base,dx:140,elapsed:3000}),{index:1,direction:-1});
});
