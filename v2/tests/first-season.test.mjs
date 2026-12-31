import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './helpers.mjs';
import {toClubState} from '../../public/club-state.js';
import {seasonOf} from '../../public/league-model.js';
import {renderTrophies} from '../../public/trophy-view.js';

test('2026년 12월에 치른 1차도 첫 시즌인 2027 시즌에 들어가고 2026 시즌은 보이지 않는다',async()=>{
 const f=await fixture();try{
  await f.db.prepare("UPDATE legacy_records SET payload_json=? WHERE source_key='club-envelope'").bind(JSON.stringify({season:'2026',seasons:['2026'],merit:{}})).run();
  await f.db.prepare("DELETE FROM legacy_records WHERE source_key LIKE 'round:%'").run();
  const made=await f.act('round.create',{course:'합성 CC',date:'2026-12-20'});assert.equal(made.status,200,JSON.stringify(made.data));
  const s=await f.get(),r=s.rounds.at(-1),club=toClubState(s);
  assert.equal(r.played_on,'2026-12-20');assert.equal(seasonOf(s,r),'2027');assert(!club.seasons.includes('2026'));assert.equal(club.rounds.at(-1).season,'2027');assert(Number(club.season)>=2027);
  const html=renderTrophies({club,me:'g3',e:String,admin:false,btn:t=>t,trophySeason:'2026'});assert(!/2026/.test(html));assert.match(html,/2027/);
 }finally{f.sqlite.close()}
});
