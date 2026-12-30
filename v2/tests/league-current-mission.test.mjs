import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './helpers.mjs';
import {toClubState} from '../../public/club-state.js';
import {renderJtfagMissions} from '../../public/legacy/jtfag-views.js';
test('지난 시즌을 보는 중에도 진행 중인 라운드의 미션을 받을 수 있다',async()=>{
 const f=await fixture();try{const r=await f.create(),club=toClubState(await f.get());assert.notEqual(club.season,club.rounds.at(-1).season);const html=renderJtfagMissions({club,me:'g3',e:String,icon:()=>'',btn:(label,act,attrs='')=>`<button data-act="${act}" ${attrs}>${label}</button>`});assert.match(html,/data-act="mission-draw"/);assert.ok(html.includes(`data-id="${r.id}"`));}finally{f.sqlite.close();}
});
