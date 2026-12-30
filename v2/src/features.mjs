import {stmt,asserted,audit,hash} from './db.mjs';
import {admin} from './auth.mjs';
import {IDS,fail} from './rules.mjs';
import {toClubState} from '../../public/club-state.js';
import {scheduledRounds,validatePlannedRound} from '../../public/schedules.js';
import {drawMissions,redrawMission,missionWallet,computeSeasonAwards} from '../../public/legacy/club-features.js';

// These are new records, never replacements of archived mission or award data.
export async function featureAction(db,actor,kind,data,current){
 const club=toClubState(current),queries=[],response={ok:true};
 async function save(key,record){
  const previous=current.features?.[key],payload=JSON.stringify(record);
  queries.push(...asserted(db,stmt(db,'INSERT INTO legacy_records(source_key,payload_json,source_hash) VALUES(?,?,?) ON CONFLICT(source_key) DO UPDATE SET payload_json=excluded.payload_json,source_hash=excluded.source_hash WHERE legacy_records.payload_json=?',key,payload,await hash(payload),previous?JSON.stringify(previous):null)),audit(db,actor,kind,key,previous??null,record));
 }
 if(kind==='schedule.add'){
  admin(actor);const planned=validatePlannedRound(data),latest=current.rounds.at(-1);
  if(latest&&planned.date<latest.played_on)fail('현재 라운드 이후 날짜를 선택해 주세요.');
  if(scheduledRounds(current).some(x=>x.course===planned.course&&x.date===planned.date&&x.time===planned.time))fail('같은 일정이 이미 등록되어 있습니다.',409);
  const id=crypto.randomUUID();response.scheduleId=id;
  queries.push(stmt(db,"INSERT INTO transaction_assertions(ok) VALUES(CASE WHEN NOT EXISTS(SELECT 1 FROM legacy_records WHERE source_key LIKE 'feature:schedule:%' AND json_extract(payload_json,'$.roundId') IS NULL AND json_extract(payload_json,'$.course')=? AND json_extract(payload_json,'$.date')=? AND json_extract(payload_json,'$.time')=?) THEN 1 ELSE 0 END)",planned.course,planned.date,planned.time));
  await save('feature:schedule:'+id,{kind:'schedule',id,...planned,roundId:null,createdAt:new Date().toISOString()});
 }else if(['mission.draw','mission.redraw','mulligan.use'].includes(kind)){
  if(data.member&&data.member!==actor.id)fail('본인 미션과 사용권만 변경할 수 있습니다.',403);
  const r=current.rounds.find(r=>r.id===data.roundId),adapted=club.rounds.find(r=>r.id===data.roundId);
  if(!r||!r.participants.some(p=>p.member_id===actor.id))fail('참여 라운드를 확인해 주세요.',403);
  if(r.status!=='open'||r.legacy_locked||r.scores.length)fail('스코어 등록 전 진행 라운드에서만 사용할 수 있습니다.',409);
  const old=club.missionDraws[r.id]?.[actor.id];
  for(const suffix of ['mission','mulligan']){const key='feature:'+suffix+':'+r.id+':'+actor.id,expected=current.features?.[key];queries.push(stmt(db,'INSERT INTO transaction_assertions(ok) VALUES(CASE WHEN (SELECT payload_json FROM legacy_records WHERE source_key=?) IS ? THEN 1 ELSE 0 END)',key,expected?JSON.stringify(expected):null))}
  // A round end racing a draw must roll back the draw as well.
  queries.push(stmt(db,"INSERT INTO transaction_assertions(ok) VALUES(CASE WHEN EXISTS(SELECT 1 FROM rounds WHERE id=? AND status='open' AND revision=?) AND NOT EXISTS(SELECT 1 FROM scores WHERE round_id=?) THEN 1 ELSE 0 END)",r.id,r.revision,r.id));
  if(kind==='mission.draw'){
   if(old)fail('이미 미션을 받았습니다. 최신 미션을 확인해 주세요.',409);
   await save('feature:mission:'+r.id+':'+actor.id,{kind:'mission',roundId:r.id,member:actor.id,value:{...drawMissions(club,adapted,actor.id),resetRevision:current.features['feature:mission-reset:'+r.id]?.revision||0}});
  }else if(kind==='mission.redraw'){
   if(!old)fail('먼저 미션을 받아 주세요.',409);
   redrawMission(club,adapted,actor.id,data.index);
   await save('feature:mission:'+r.id+':'+actor.id,{kind:'mission',roundId:r.id,member:actor.id,value:club.missionDraws[r.id][actor.id]});
  }else{
   if(club.mulliganUses[r.id]?.includes(actor.id))fail('이번 라운드에서 이미 사용했습니다.',409);
   if(missionWallet(club,actor.id).tickets<1)fail('멀리건 사용권이 부족합니다. 5점마다 1장입니다.',409);
   await save('feature:mulligan:'+r.id+':'+actor.id,{kind:'mulligan',roundId:r.id,member:actor.id,at:new Date().toISOString()});
  }
 }else if(['merit.set','awards.publish','awards.cancel'].includes(kind)){
  admin(actor);const season=String(data.season||club.season);if(!club.seasons.includes(season))fail('시즌을 확인해 주세요.');club.season=season;
  for(const suffix of ['merit','awards']){const key='feature:'+suffix+':'+season,expected=current.features?.[key];queries.push(stmt(db,'INSERT INTO transaction_assertions(ok) VALUES(CASE WHEN (SELECT payload_json FROM legacy_records WHERE source_key=?) IS ? THEN 1 ELSE 0 END)',key,expected?JSON.stringify(expected):null))}
  if(kind==='merit.set'){
   if(club.awards.some(a=>a.season===season))fail('시상 발표를 취소한 뒤 변경해 주세요.',409);
   if(!IDS.includes(data.member)||typeof data.note!=='string'||data.note.length>300)fail('공로상 수상자와 사유를 확인해 주세요.');
   await save('feature:merit:'+season,{kind:'merit',season,value:{member:data.member,note:data.note.trim()}});
  }else if(kind==='awards.publish'){
   if(club.awards.some(a=>a.season===season))fail('이미 발표한 시즌입니다.',409);
   for(const r of club.rounds.filter(r=>r.season===season))for(const member of IDS){const key='feature:donation:'+r.id+':'+member,old=current.features[key];queries.push(stmt(db,'INSERT INTO transaction_assertions(ok) VALUES(CASE WHEN (SELECT payload_json FROM legacy_records WHERE source_key=?) IS ? THEN 1 ELSE 0 END)',key,old?JSON.stringify(old):null));}
   const award=computeSeasonAwards(club);
   // Compare the feature records that contributed to the announcement.
   for(const key of ['feature:merit:'+season]){
    const expected=current.features?.[key];queries.push(stmt(db,'INSERT INTO transaction_assertions(ok) VALUES(CASE WHEN (SELECT payload_json FROM legacy_records WHERE source_key=?) IS ? THEN 1 ELSE 0 END)',key,expected?JSON.stringify(expected):null));
   }
   await save('feature:awards:'+season,{kind:'awards',season,value:award});
  }else{
   if(!club.awards.some(a=>a.season===season))fail('발표된 시상이 없습니다.',409);
   await save('feature:awards:'+season,{kind:'awards',season,value:null});
  }
 }else fail('지원하지 않는 기능입니다.',404);
 return {statements:queries,response};
}
