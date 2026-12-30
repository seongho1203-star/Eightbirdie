import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './helpers.mjs';
import {homeLineup} from '../../public/league-model.js';
import {renderHomeLineup} from '../../public/league-views.js';

const members=(lineup,g)=>lineup.groups.find(x=>x.id===g).members.map(p=>p.member_id);
function setScore(r,id,total){r.scores=r.scores.filter(h=>h.member_id!==id);const values=Array(18).fill(Math.floor(total/18));values[0]+=total-values.reduce((n,v)=>n+v,0);r.scores.push(...values.map((strokes,i)=>({member_id:id,hole:i+1,strokes})));}

test('1차 뒤의 조편성은 기존 조를 유지하며 조별 성적순으로 표시한다',async()=>{
 const f=await fixture();try{const s=await f.get(),r=s.rounds[0],lineup=homeLineup(s);assert.equal(lineup.seq,2);assert.equal(lineup.upcoming,true);
 for(const g of ['A','B']){assert.deepEqual(new Set(members(lineup,g)),new Set(r.participants.filter(p=>p.group_id===g).map(p=>p.member_id)));const people=lineup.groups.find(x=>x.id===g).members;assert(people.every((p,i)=>!i||people[i-1].total<=p.total));}
 const html=renderHomeLineup({state:s,me:'g3'});assert.match(html,/>조편성<\/h2>/);assert.match(html,/어벤져스조/);assert.match(html,/어쩌냐조/);assert.match(html,/다음 2차/);assert(!/통합 정산 요약|찬조|원<\//.test(html));assert.equal([...html.matchAll(/data-lineup-member=/g)].length,8);
 }finally{f.sqlite.close();}
});

test('스코어가 바뀌면 해당 조 안의 위치가 바뀌며 미입력은 뒤에서 기다린다',async()=>{
 const f=await fixture();try{await f.create();const s=await f.get(),r=s.rounds.at(-1),group=r.participants.find(p=>p.member_id==='g3').group_id,ids=r.participants.filter(p=>p.group_id===group).map(p=>p.member_id),before=structuredClone(r.participants);
 setScore(r,ids[0],90);setScore(r,ids[1],80);let lineup=homeLineup(s);assert.equal(lineup.scored.id,r.id);assert.deepEqual(members(lineup,group).slice(0,2),[ids[1],ids[0]]);assert(lineup.groups.find(g=>g.id===group).members.slice(2).every(p=>p.total===null));
 setScore(r,ids[0],75);lineup=homeLineup(s);assert.deepEqual(members(lineup,group).slice(0,2),[ids[0],ids[1]]);assert.deepEqual(r.participants,before);assert.match(renderHomeLineup({state:s,me:'g3'}),/스코어 대기/);
 }finally{f.sqlite.close();}
});

test('4차부터는 목표 대비 타수와 동점 시 낮은 목표 타수 순서를 따른다',async()=>{
 const f=await fixture();try{await f.create();const s=await f.get(),r=s.rounds.at(-1);r.seq=4;const ids=r.participants.filter(p=>p.group_id==='A').map(p=>p.member_id);
 const totals=[90,85,88,80],targets=[100,90,100,90];ids.forEach((id,i)=>{r.participants.find(p=>p.member_id===id).target=targets[i];setScore(r,id,totals[i]);});
 assert.deepEqual(members(homeLineup(s),'A'),[ids[2],ids[3],ids[0],ids[1]]);assert.match(renderHomeLineup({state:s,me:'g3'}),/목표 대비 타수순/);
 }finally{f.sqlite.close();}
});

test('결과 확정 후 다음 조편성이 실제 다음 라운드의 승강 스냅샷과 일치한다',async()=>{
 const f=await fixture();try{let r=await f.ready();assert.equal((await f.act('round.finalize',{roundId:r.id,revision:r.revision})).status,200);let s=await f.get(),lineup=homeLineup(s);r=s.rounds.at(-1);assert.equal(lineup.seq,3);
 const a=r.entries.filter(p=>p.group_id==='A').sort((a,b)=>a.group_rank-b.group_rank),b=r.entries.filter(p=>p.group_id==='B').sort((a,b)=>a.group_rank-b.group_rank);
 assert.deepEqual(new Set(members(lineup,'A')),new Set([...a.slice(0,2),...b.slice(0,2)].map(p=>p.member_id)));assert.deepEqual(new Set(members(lineup,'B')),new Set([...a.slice(2),...b.slice(2)].map(p=>p.member_id)));
 const next=await f.create();for(const g of ['A','B'])assert.deepEqual(new Set(members(lineup,g)),new Set(next.participants.filter(p=>p.group_id===g).map(p=>p.member_id)));
 }finally{f.sqlite.close();}
});
