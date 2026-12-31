import {one,stmt,asserted,audit,hash} from './db.mjs';
import {admin,fundManager} from './auth.mjs';
import {IDS,fail,int} from './rules.mjs';
import {scheduledRounds,validatePlannedRound} from '../../public/schedules.js';
import {validatePastVisit,stampKey} from '../../public/passports.js';
import {toClubState} from '../../public/club-state.js';
import {pairUp,PAIR_FROM} from '../../public/legacy/club-features.js';

export const LEAGUE_ACTIONS=['donation.set','score.total','score.manual','schedule.edit','schedule.cancel','round.schedule','round.cancel','round.restore','fund.memo','fund.restore','season.final','mission.reset','mission.restore','pair.set','notify.settings','passport.add','passport.delete'];
export async function leagueAction(db,a,kind,d,current){
 const q=[],response={ok:true},now=new Date().toISOString(),club=toClubState(current),r=current.rounds.find(r=>r.id===d.roundId)||current.cancelledRounds?.find(r=>r.id===d.roundId);
 async function save(key,record){
  const previous=current.features[key];if(d.revision!==(previous?.revision||0))fail('다른 기기에서 변경됐습니다. 최신값을 확인해 주세요.',409);
  const next={...record,revision:(previous?.revision||0)+1,updatedAt:now},payload=JSON.stringify(next);
  q.push(...asserted(db,stmt(db,'INSERT INTO legacy_records(source_key,payload_json,source_hash) VALUES(?,?,?) ON CONFLICT(source_key) DO UPDATE SET payload_json=excluded.payload_json,source_hash=excluded.source_hash WHERE legacy_records.payload_json=?',key,payload,await hash(payload),previous?JSON.stringify(previous):null)),audit(db,a,kind,key,previous||null,next));
 }
 const active=()=>{if(!r||r.legacy_locked||r.seq===1||!['open','ended'].includes(r.status))fail('확정되지 않은 라운드에서만 수정할 수 있습니다.',409);q.push(stmt(db,"INSERT INTO transaction_assertions(ok) VALUES(CASE WHEN EXISTS(SELECT 1 FROM rounds WHERE id=? AND revision=? AND status IN ('open','ended') AND legacy_locked=0) THEN 1 ELSE 0 END)",r.id,r.revision));};
 const group=()=>{if(!['A','B'].includes(d.group)||!r?.participants.some(p=>p.group_id===d.group))fail('조를 확인해 주세요.');if(!(a.role==='admin'&&a.id==='g3')&&!r.participants.some(p=>p.member_id===a.id&&p.group_id===d.group))fail('본인 조만 수정할 수 있습니다.',403);};
 if(kind==='donation.set'){
  if(!r||!r.participants.some(p=>p.member_id===a.id)||d.member!==a.id)fail('본인 찬조 금액만 입력할 수 있습니다.',403);
  const season=current.schedule[r.id]?.season||r.played_on.slice(0,4);if(club.awards.some(x=>x.season===season))fail('시상 발표를 취소한 뒤 수정해 주세요.',409);
  if(!int(d.value,0,1e9))fail('찬조는 0원 이상의 정수로 입력해 주세요.');
  const awardKey='feature:awards:'+season,award=current.features[awardKey];q.push(stmt(db,'INSERT INTO transaction_assertions(ok) VALUES(CASE WHEN (SELECT payload_json FROM legacy_records WHERE source_key=?) IS ? THEN 1 ELSE 0 END)',awardKey,award?JSON.stringify(award):null));
  await save('feature:donation:'+r.id+':'+a.id,{kind:'donation',roundId:r.id,member:a.id,value:d.value});
 }else if(kind==='score.total'){
  active();if(!r.participants.some(p=>p.member_id===d.member))fail('멤버를 확인해 주세요.');const p=r.participants.find(p=>p.member_id===d.member);d.group=p.group_id;group();
  if(r.scores.some(s=>s.member_id===d.member))fail('홀 기록이 있는 스코어는 홀별 기록에서 수정해 주세요.',409);
  if(d.value!==null&&!int(d.value,18,540))fail('총타수는 18~540타의 정수로 입력해 주세요.');
  q.push(stmt(db,'INSERT INTO transaction_assertions(ok) VALUES(CASE WHEN NOT EXISTS(SELECT 1 FROM scores WHERE round_id=? AND member_id=?) THEN 1 ELSE 0 END)',r.id,d.member));
  await save('feature:score-total:'+r.id+':'+d.member,{kind:'score-total',roundId:r.id,member:d.member,value:d.value});
 }else if(kind==='score.manual'){
  active();group();const g=r.groups.find(g=>g.group_id===d.group),people=r.participants.filter(p=>p.group_id===d.group).map(p=>p.member_id);
  if(d.groupRevision!==g.revision)fail('다른 기기에서 카드를 수정했습니다. 다시 확인해 주세요.',409);
  if(d.confirmed!==true||typeof d.reason!=='string'||d.reason.trim().length<4)fail('18홀 대조 확인과 수정 사유를 입력해 주세요.');
  if(!Array.isArray(d.rows)||d.rows.length!==4||new Set(d.rows.map(x=>x.member)).size!==4||d.rows.some(x=>!people.includes(x.member)||!Array.isArray(x.values)||x.values.length!==18||x.values.some(v=>!int(v,1,30))))fail('우리 조 4명의 18홀을 빠짐없이 입력해 주세요.');
  q.push(...asserted(db,stmt(db,'UPDATE round_groups SET score_ready=1,revision=revision+1 WHERE round_id=? AND group_id=? AND revision=?',r.id,d.group,g.revision)),stmt(db,'DELETE FROM active_card_slots WHERE round_id=? AND group_id=?',r.id,d.group));
  for(const row of d.rows)for(let i=0;i<18;i++)q.push(stmt(db,'INSERT INTO scores(round_id,member_id,hole,strokes,source_job) VALUES(?,?,?,?,NULL) ON CONFLICT(round_id,member_id,hole) DO UPDATE SET strokes=excluded.strokes,source_job=NULL,revision=scores.revision+1',r.id,row.member,i+1,row.values[i]));
  q.push(audit(db,a,kind,r.id+':'+d.group,{scores:r.scores.filter(s=>people.includes(s.member_id))},{rows:d.rows},d.reason));
 }else if(kind==='schedule.edit'||kind==='schedule.cancel'){
  admin(a);const key='feature:schedule:'+d.id,previous=current.features[key];if(previous?.kind!=='schedule'||previous.roundId)fail('이미 라운드로 등록되었거나 없는 일정입니다.',409);
  const details=kind==='schedule.edit'?validatePlannedRound(d):{};if(kind==='schedule.edit'&&scheduledRounds(current).some(x=>x.id!==d.id&&x.course===details.course&&x.date===details.date&&x.time===details.time))fail('같은 일정이 이미 등록되어 있습니다.',409);if(details.date&&details.date<current.rounds.at(-1)?.played_on)fail('현재 라운드 이후 날짜를 선택해 주세요.');
  await save(key,{...previous,...details,cancelled:kind==='schedule.cancel'});
 }else if(kind==='round.schedule'){
  admin(a);active();if(r.status!=='open'||r.scores.length)fail('스코어 등록 전 일정만 수정할 수 있습니다.',409);const details=validatePlannedRound(d),previous=current.rounds.filter(x=>x.seq<r.seq).at(-1);
  if(previous&&details.date<previous.played_on)fail('이전 경기 이후 날짜를 선택해 주세요.');
  q.push(...asserted(db,stmt(db,"UPDATE rounds SET course=?,played_on=?,revision=revision+1 WHERE id=? AND revision=? AND status='open'",details.course,details.date,r.id,d.roundRevision)));
  const old=current.schedule[r.id]||{};await save('feature:round-meta:'+r.id,{kind:'round-meta',roundId:r.id,...old,...details,season:details.date.slice(0,4)});
 }else if(kind==='round.cancel'||kind==='round.restore'){
  admin(a);active();const last=await one(db,'SELECT id FROM rounds ORDER BY seq DESC LIMIT 1');
  if(last.id!==r.id)fail('최근 차수만 삭제하거나 복원할 수 있습니다.',409);
  if(await one(db,'SELECT version FROM result_versions WHERE round_id=? LIMIT 1',r.id))fail('확정 이력이 있는 라운드는 삭제할 수 없습니다.',409);
  if(d.confirmed!==true)fail('차수와 내용을 확인해 주세요.');
  q.push(...asserted(db,stmt(db,"UPDATE rounds SET revision=revision+1 WHERE id=? AND revision=? AND status IN ('open','ended') AND result_version IS NULL",r.id,r.revision)));
  await save('feature:round-cancel:'+r.id,{kind:'round-cancel',roundId:r.id,cancelled:kind==='round.cancel'});
 }else if(kind==='fund.memo'){
  fundManager(a);const entry=current.ledger.find(l=>l.id===d.id);if(!entry)fail('장부 내역을 확인해 주세요.');if(typeof d.memo!=='string'||d.memo.length>500)fail('메모는 500자 이하로 입력해 주세요.');
  await save('feature:fund-memo:'+d.id,{kind:'fund-memo',entryId:d.id,memo:d.memo.trim()});
 }else if(kind==='fund.restore'){
  fundManager(a);const entry=current.ledger.find(l=>l.id===d.id),reversal=current.ledger.find(l=>l.cancels_id===d.id);if(!entry||!reversal||entry.cancels_id)fail('취소한 원본 장부를 확인해 주세요.',409);
  if(current.features['feature:fund-restore:'+d.id])fail('이미 복원한 내역입니다.',409);if(d.confirmed!==true||typeof d.reason!=='string'||d.reason.trim().length<4)fail('복원 내용과 사유를 확인해 주세요.');
  const id=crypto.randomUUID();await save('feature:fund-restore:'+d.id,{kind:'fund-restore',entryId:d.id,restoredId:id});q.push(stmt(db,'INSERT INTO fund_ledger(id,amount,item,memo,registered_by) VALUES(?,?,?,?,?)',id,entry.amount,'복원 · '+entry.item,d.reason,a.id));
 }else if(kind==='season.final'){
  admin(a);const season=String(d.season),round=current.rounds.find(x=>x.id===d.lastRoundId&&(current.schedule[x.id]?.season||x.played_on.slice(0,4))===season);if(!round)fail('시즌과 마지막 차수를 확인해 주세요.');
  await save('feature:season-final:'+season,{kind:'season-final',season,roundId:round.id,seq:round.seq});
 }else if(kind==='mission.reset'||kind==='mission.restore'){
  admin(a);active();if(r.scores.length)fail('스코어 등록 전 미션만 초기화할 수 있습니다.',409);const key='feature:mission-reset:'+r.id,old=current.features[key];
  if(kind==='mission.restore'&&Object.values(current.features).some(f=>f.kind==='mission'&&f.roundId===r.id&&(f.value?.resetRevision===old?.revision||f.value?.at>old?.updatedAt)))fail('초기화 후 새로 받은 미션이 있습니다. 복원할 수 없습니다.',409);
  await save(key,{kind:'mission-reset',roundId:r.id,active:kind==='mission.reset',previous:old?.previous||Object.fromEntries(r.participants.map(p=>[p.member_id,club.missionDraws[r.id]?.[p.member_id]||null]))});
 }else if(kind==='pair.set'){
  // 켜는 순간의 직전 차수 순위로 짝을 고정한다. 점수를 보고 켜거나 끄지 못하게 스코어 등록 전에만 바꾼다.
  admin(a);active();if(typeof d.active!=='boolean')fail('설정을 확인해 주세요.');if(r.seq<PAIR_FROM)fail('페어 매치는 목표 타수가 있는 '+PAIR_FROM+'차부터 할 수 있습니다.',409);
  if(r.scores.length||club.rounds.find(x=>x.id===r.id).attendees.some(id=>club.rounds.find(x=>x.id===r.id).scores[id].total!==null))fail('스코어 등록 전에만 바꿀 수 있습니다.',409);
  const key='feature:pair-event:'+r.id,previous=current.rounds.find(x=>x.seq===r.seq-1);if(previous?.status!=='finalized')fail('직전 차수 결과를 먼저 확정해 주세요.',409);
  let pairs;try{pairs=pairUp(previous.entries)}catch(error){fail(error.message,409)}
  await save(key,{kind:'pair-event',roundId:r.id,active:d.active,pairs});
 }else if(kind==='passport.add'){
  // 앱을 쓰기 전에 다녀온 골프장. 회원 누구나 등록·삭제한다. 열쇠를 골프장·날짜로 정해 동시에 눌러도 한 줄만 남는다.
  let visit;try{visit=validatePastVisit(d,current)}catch(error){fail(error.message)}
  const id=(await hash(stampKey(visit.name)+'|'+visit.date)).slice(0,20),key='feature:passport-past:'+id;d={revision:current.features[key]?.revision||0};
  await save(key,{kind:'passport-past',id,...visit,by:a.id,deleted:false});
 }else if(kind==='passport.delete'){
  const key='feature:passport-past:'+d.id,previous=current.features[key];if(previous?.kind!=='passport-past'||previous.deleted)fail('이미 삭제했거나 없는 방문 기록입니다.',409);
  await save(key,{...previous,deleted:true,deletedBy:a.id});
 }else if(kind==='notify.settings'){
  if(!Array.isArray(d.days)||!d.days.length||d.days.some(n=>!int(n,0,30))||!int(d.hour,0,23)||!int(d.minute,0,59))fail('알림 날짜와 시간을 확인해 주세요.');
  await save('feature:notify:'+a.id,{kind:'notify',member:a.id,days:[...new Set(d.days)].sort((a,b)=>b-a),hour:d.hour,minute:d.minute,oneHour:d.oneHour===true});
 }
 return {statements:q,response};
}
