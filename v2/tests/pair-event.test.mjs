import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './helpers.mjs';
import {IDS,PARS} from '../src/rules.mjs';
import {toClubState} from '../../public/club-state.js';
import {missionWallet,pairResults,PAIR_POINTS} from '../../public/legacy/club-features.js';
import {renderPairMatch} from '../../public/league-views.js';
import {renderJtfagMissions} from '../../public/legacy/jtfag-views.js';
const ok=(r,n=200)=>assert.equal(r.status,n,JSON.stringify(r.data));
async function scores(f,extra){for(const g of ['A','B']){const r=await f.latest();ok(await f.act('score.manual',{roundId:r.id,group:g,groupRevision:r.groups.find(x=>x.group_id===g).revision,confirmed:true,reason:'페어 매치 합성 입력',rows:r.participants.filter(p=>p.group_id===g).map(p=>({member:p.member_id,values:PARS.map((n,i)=>n+(i<extra(p)?1:0))}))}));}return f.latest()}
async function finish(f){let r=await f.latest();r=await f.starts(r);r=await f.end(r);r=await f.ends(r);ok(await f.act('round.finalize',{roundId:r.id,revision:r.revision,tie:{confirmed:true,order:IDS,reason:'합성 동점 순서'}}));}
async function toFour(f){for(let n=2;n<4;n++){await f.create();await scores(f,p=>IDS.indexOf(p.member_id)*2);await finish(f)}return f.create()}

test('페어 매치는 관리자가 4차부터 스코어 등록 전에만 켜고 끈다',async()=>{
 const f=await fixture();try{
  let r=await f.create();ok(await f.act('pair.set',{roundId:r.id,active:true,revision:0}),409);await scores(f,p=>IDS.indexOf(p.member_id)*2);await finish(f);
  await f.create();await scores(f,p=>IDS.indexOf(p.member_id)*2);await finish(f);r=await f.create();assert.equal(r.seq,4);
  const set=(active,revision,who='g3')=>f.act('pair.set',{roundId:r.id,active,revision},who);
  ok(await set(true,0,'g1'),403);ok(await set(true,0));ok(await set(false,0),409);ok(await set(false,1));assert.equal(renderPairMatch({state:await f.get(),me:'g1'}),'');ok(await set(true,2));
  const s=await f.get(),rank=n=>s.rounds.at(-2).entries.find(e=>e.rank===n).member_id;
  assert.deepEqual(toClubState(s).pairEvents[r.id].pairs,[[1,8],[2,7],[3,6],[4,5]].map(p=>p.map(rank)));
  assert.match(renderPairMatch({state:s,me:'g1'}),/페어 매치/);
  await scores(f,()=>0);ok(await set(false,3),409);
 }finally{f.sqlite.close()}
});

test('목표 대비 합이 가장 낮은 팀 각자에게 3점, 같으면 공동 우승이며 순위·승강은 그대로다',async()=>{
 const f=await fixture();try{
  const r=await toFour(f);ok(await f.act('pair.set',{roundId:r.id,active:true,revision:0}));
  let club=toClubState(await f.get());const pairs=club.pairEvents[r.id].pairs,at=x=>club.rounds.find(q=>q.id===r.id)&&pairResults(club,club.rounds.find(q=>q.id===r.id)),before=Object.fromEntries(IDS.map(id=>[id,missionWallet(club,id).points]));
  assert.equal(at().ready,false);assert.deepEqual(at().winners,[]);
  const par=72,win=pairs[1];
  // 두 번째 팀은 각각 목표 -2·+0, 나머지는 +1씩
  const total=p=>p.target+(win[0]===p.member_id?-2:win[1]===p.member_id?0:1);
  await scores(f,p=>total(p)-par);club=toClubState(await f.get());assert.equal(at().ready,true);assert.equal(at().best,-2);assert.deepEqual(at().winners,win);
  for(const id of IDS)assert.equal(missionWallet(club,id).points-before[id],win.includes(id)?PAIR_POINTS:0,id);
  const state=await f.get(),html=renderPairMatch({state,me:'g3'});assert.equal([...html.matchAll(/pair-row win/g)].length,1);assert.match(html,/>우승</);
  assert.match(renderJtfagMissions({club,me:'g3',e:String,icon:()=>'',btn:()=>''}),/우승 \+3/);
  // 세 번째 팀도 -2로 맞추면 공동 우승
  const copy=structuredClone(club),round=copy.rounds.find(q=>q.id===r.id);pairs[2].forEach((id,i)=>{round.scores[id]={holes:Array(18).fill(null),total:round.targets[id]-1}});
  assert.deepEqual(pairResults(copy,round).winners,[...win,...pairs[2]]);
 }finally{f.sqlite.close()}
});
