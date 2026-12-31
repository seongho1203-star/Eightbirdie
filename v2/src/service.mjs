import {IDS,PARS,RULES,fail,int,teamsValid,makeTargets,rankRound,nextTeams} from './rules.mjs';
import {one,all,stmt,asserted,audit,commit,hash} from './db.mjs';
import {admin,fundManager} from './auth.mjs';
import {featureAction} from './features.mjs';
import {LEAGUE_ACTIONS,leagueAction} from './league-actions.mjs';
import {validatePlannedRound} from '../../public/schedules.js';
// 첫 시즌은 2027이다. 2026년 12월에 치른 1차도 2027 시즌으로 묶는다(경기 날짜는 그대로 둔다).
const FIRST_SEASON=2027,firstSeason=v=>/^\d{4}$/.test(v||'')?String(Math.max(Number(v),FIRST_SEASON)):v;
const json=JSON.stringify,now=()=>new Date().toISOString(),expect=v=>{if(!int(v,0,1e9))fail('최신 revision이 필요합니다.')};
const round=async(db,id)=>{const r=await one(db,'SELECT * FROM rounds WHERE id=?',id);if(!r)fail('라운드가 없습니다.',404);const cancelled=await one(db,'SELECT payload_json FROM legacy_records WHERE source_key=?','feature:round-cancel:'+id);if(cancelled&&JSON.parse(cancelled.payload_json).cancelled)fail('취소한 차수입니다. 먼저 복원해 주세요.',409);return r};
const writable=r=>{if(r.legacy_locked||r.seq===1||r.status==='finalized')fail('확정 기록은 변경할 수 없습니다. 관리자 재확정 절차가 필요합니다.',409)};
function scoringRound(db,q,r){
 writable(r);if(!['open','ended'].includes(r.status))fail('진행 중인 라운드에서 스코어 사진을 등록해 주세요.',409);
 // Photos and reviewed scores are independent of the money-entry stage.
 // Recheck inside the transaction so a concurrent finalization stays protected.
 q.push(stmt(db,"INSERT INTO transaction_assertions(ok) VALUES(CASE WHEN EXISTS(SELECT 1 FROM rounds WHERE id=? AND status IN ('open','ended') AND legacy_locked=0 AND seq>1) THEN 1 ELSE 0 END)",r.id));
}
const groupActor=async(db,a,id,g)=>{if(a.role==='admin'&&a.id==='g3')return;const p=await one(db,'SELECT group_id FROM participants WHERE round_id=? AND member_id=?',id,a.id);if(p?.group_id!==g)fail('본인 조의 카드만 검토할 수 있습니다.',403)};
async function historical(db){const rr=await all(db,"SELECT * FROM rounds WHERE status='finalized' ORDER BY seq"),entries=await all(db,'SELECT e.* FROM result_entries e JOIN rounds r ON r.id=e.round_id AND r.result_version=e.version');return rr.map(r=>({...r,entries:entries.filter(e=>e.round_id===r.id)}))}
export async function state(db,a){
 const queries=["SELECT * FROM rounds ORDER BY seq", "SELECT * FROM round_groups ORDER BY group_id", "SELECT p.*,m.name,a.start_amount,a.end_amount,a.revision AS money_revision,t.target,t.method,t.sources_json FROM participants p JOIN members m ON m.id=p.member_id JOIN amounts a USING(round_id,member_id) JOIN target_snapshots t USING(round_id,member_id) ORDER BY group_id,seat", "SELECT * FROM scores ORDER BY member_id,hole", "SELECT * FROM settlement_adjustments", "SELECT e.* FROM result_entries e JOIN rounds r ON r.id=e.round_id AND r.result_version=e.version ORDER BY e.rank", "SELECT j.* FROM active_card_slots s JOIN ocr_jobs j ON j.id=s.job_id ORDER BY j.group_id,j.part", "SELECT c.job_id,c.row_no,c.member_id,c.confidence,c.values_json,c.printed_total,c.review_note FROM ocr_candidates c JOIN active_card_slots s ON s.job_id=c.job_id ORDER BY c.row_no", "SELECT l.*,m.name AS registrant,(SELECT COALESCE(SUM(amount),0) FROM fund_ledger x WHERE x.rowid<=l.rowid) AS balance FROM fund_ledger l JOIN members m ON m.id=l.registered_by ORDER BY l.rowid DESC", "SELECT source_key,payload_json FROM legacy_records WHERE source_key IN ('missions','missionDraws','mulliganUses','awards','badgeSnapshots','missionWalletSnapshots','roundMoney','diffReasons') OR source_key LIKE 'feature:%'", "SELECT id,name,role FROM members ORDER BY id"];queries.push("SELECT json_extract(payload_json,'$.season') AS season,json_extract(payload_json,'$.seasons') AS seasons_json,json_extract(payload_json,'$.merit') AS merit_json FROM legacy_records WHERE source_key='club-envelope'","SELECT substr(source_key,7) AS round_id,json_extract(payload_json,'$.season') AS season,json_extract(payload_json,'$.time') AS time,json_extract(payload_json,'$.out') AS out_course,json_extract(payload_json,'$.into') AS in_course,json_extract(payload_json,'$.note') AS note FROM legacy_records WHERE source_key LIKE 'round:%'");queries.push(a.role==='admin'?'SELECT * FROM audit_events ORDER BY rowid DESC LIMIT 50':'SELECT * FROM audit_events WHERE 1=0');
 const [rr,groups,people,scores,adjustments,entries,jobs,candidates,ledger,records,members,info,schedule,events]=(await db.batch(queries.map(sql=>stmt(db,sql)))).map(r=>r.results);
 for(const r of rr){r.pars=JSON.parse(r.pars_json);r.rules=JSON.parse(r.rules_json);delete r.pars_json;delete r.rules_json;r.groups=groups.filter(x=>x.round_id===r.id);r.participants=people.filter(x=>x.round_id===r.id);r.scores=scores.filter(x=>x.round_id===r.id);r.adjustments=adjustments.filter(x=>x.round_id===r.id);r.entries=entries.filter(x=>x.round_id===r.id);r.jobs=jobs.filter(x=>x.round_id===r.id).map(j=>({...j,rows:candidates.filter(x=>x.job_id===j.id)}));}
 const scheduleMap=Object.fromEntries(schedule.map(x=>[x.round_id,x]));for(const record of records.filter(x=>x.source_key.startsWith('feature:'))){const value=JSON.parse(record.payload_json);if(value.roundId&&['schedule','round-meta'].includes(value.kind))scheduleMap[value.roundId]={...scheduleMap[value.roundId],time:value.time,season:value.season??scheduleMap[value.roundId]?.season,lat:value.lat??null,lon:value.lon??null,out_course:value.out??scheduleMap[value.roundId]?.out_course??'',in_course:value.into??scheduleMap[value.roundId]?.in_course??''};}
 const finals=records.filter(x=>x.source_key.startsWith('feature:season-final:')).map(x=>JSON.parse(x.payload_json)).sort((a,b)=>a.seq-b.seq);for(const r of rr){let year=Number(scheduleMap[r.id]?.season||r.played_on.slice(0,4));if(!Number.isFinite(year))continue;for(const f of finals){const y=Number(f.season);year=r.seq<=f.seq?Math.min(year,y):Math.max(year,y+1);}year=Math.max(year,FIRST_SEASON);scheduleMap[r.id]={...scheduleMap[r.id],season:String(year)};}
 return {mode:'isolated-synthetic-test',member:a,members,rounds:rr.filter(r=>!records.some(x=>x.source_key==='feature:round-cancel:'+r.id&&JSON.parse(x.payload_json).cancelled)),cancelledRounds:rr.filter(r=>records.some(x=>x.source_key==='feature:round-cancel:'+r.id&&JSON.parse(x.payload_json).cancelled)),ledger,balance:ledger[0]?.balance||0,legacy:Object.fromEntries(records.filter(x=>!x.source_key.startsWith('feature:')).map(x=>[x.source_key,JSON.parse(x.payload_json)])),features:Object.fromEntries(records.filter(x=>x.source_key.startsWith('feature:')).map(x=>[x.source_key,JSON.parse(x.payload_json)])),clubInfo:{season:firstSeason(info[0]?.season),seasons:[...new Set((info[0]?.seasons_json?JSON.parse(info[0].seasons_json):[]).map(firstSeason))],merit:info[0]?.merit_json?JSON.parse(info[0].merit_json):{}},schedule:scheduleMap,audit:events,serverTime:now()};
}
export async function action(db,a,body){
 const {requestId,action:kind,data:d={}}=body;
 return commit(db,a,requestId,{action:kind,data:d},async()=>{
 if(LEAGUE_ACTIONS.includes(kind))return leagueAction(db,a,kind,d,await state(db,a));
 if(['schedule.add','mission.draw','mission.redraw','mulligan.use','merit.set','awards.publish','awards.cancel'].includes(kind))return featureAction(db,a,kind,d,await state(db,a));
 const q=[],response={ok:true};
 if(kind==='round.create'){
  admin(a);const history=await historical(db),latest=await one(db,'SELECT * FROM rounds ORDER BY seq DESC LIMIT 1');if(!latest||latest.status!=='finalized')fail('이전 라운드를 먼저 확정해 주세요.',409);
  let planned=null,plannedRow=null;
  if(d.scheduleId){plannedRow=await one(db,'SELECT payload_json FROM legacy_records WHERE source_key=?','feature:schedule:'+d.scheduleId);planned=plannedRow&&JSON.parse(plannedRow.payload_json);if(!planned||planned.kind!=='schedule'||planned.roundId||planned.cancelled)fail('이미 등록되었거나 없는 일정입니다.',409);
   q.push(stmt(db,"INSERT INTO transaction_assertions(ok) VALUES(CASE WHEN (SELECT source_key FROM legacy_records WHERE source_key LIKE 'feature:schedule:%' AND json_extract(payload_json,'$.roundId') IS NULL AND COALESCE(json_extract(payload_json,'$.cancelled'),0)=0 ORDER BY json_extract(payload_json,'$.date'),json_extract(payload_json,'$.time'),source_key LIMIT 1)=? THEN 1 ELSE 0 END)",'feature:schedule:'+planned.id));
  }
  const details=validatePlannedRound(planned||d);
  q.push(stmt(db,"INSERT INTO transaction_assertions(ok) VALUES(CASE WHEN EXISTS(SELECT 1 FROM rounds WHERE id=? AND revision=? AND status='finalized') THEN 1 ELSE 0 END)",latest.id,latest.revision),stmt(db,'DELETE FROM transaction_assertions'));
  const seq=latest.seq+1,entries=latest.seq===1?await all(db,'SELECT p.*,p.member_id FROM participants p WHERE round_id=? ORDER BY group_id,seat',latest.id):await all(db,'SELECT member_id,next_group AS group_id FROM promotion_snapshots WHERE round_id=? AND version=?',latest.id,latest.result_version);
  const teams=teamsValid(Object.fromEntries(['A','B'].map(g=>[g,entries.filter(p=>p.group_id===g).map(p=>p.member_id)])));
  if(d.teams&&json(teams)!==json(teamsValid(d.teams)))fail('승강 결과와 다른 조 편성입니다.',409);
  const id=crypto.randomUUID(),targets=makeTargets(seq,history);response.roundId=id;
  q.push(stmt(db,'INSERT INTO rounds(id,seq,course,played_on,status,rules_json,pars_json) VALUES(?,?,?,?,?,?,?)',id,seq,details.course,details.date,'assembling',json(RULES),json(PARS)));
  for(const g of ['A','B']){q.push(stmt(db,'INSERT INTO round_groups(round_id,group_id) VALUES(?,?)',id,g));for(const [i,m]of teams[g].entries()){q.push(stmt(db,'INSERT INTO participants(round_id,member_id,group_id,seat) VALUES(?,?,?,?)',id,m,g,i+1),stmt(db,'INSERT INTO amounts(round_id,member_id) VALUES(?,?)',id,m));const t=targets.find(t=>t.id===m);q.push(stmt(db,'INSERT INTO target_snapshots(round_id,member_id,target,method,sources_json) VALUES(?,?,?,?,?)',id,m,t.target,t.method,json(t.sources)))}}
  if(planned){const payload=json({...planned,roundId:id});q.push(...asserted(db,stmt(db,'UPDATE legacy_records SET payload_json=?,source_hash=? WHERE source_key=? AND payload_json=?',payload,await hash(payload),'feature:schedule:'+planned.id,plannedRow.payload_json)))}
  else{const metadata=json({kind:'round-meta',roundId:id,time:details.time,out:details.out,into:details.into});q.push(stmt(db,'INSERT INTO legacy_records(source_key,payload_json,source_hash) VALUES(?,?,?)','feature:round-meta:'+id,metadata,await hash(metadata)))}
  q.push(...asserted(db,stmt(db,"UPDATE rounds SET status='open' WHERE id=? AND status='assembling'",id)),audit(db,a,kind,id,{}, {seq,teams,targets}));
 }else if(kind==='money.patch'||kind==='money.override'){
  const r=await round(db,d.roundId);writable(r);if(!IDS.includes(d.member)||!['start','end'].includes(d.field))fail('금액 항목이 올바르지 않습니다.');expect(d.revision);
  if(kind==='money.patch'&&a.id!==d.member)fail('다른 회원의 금액을 변경할 수 없습니다.',403);
  if(kind==='money.override'){admin(a);if(d.confirmed!==true||typeof d.reason!=='string'||d.reason.trim().length<4)fail('관리자 수정 재확인과 사유가 필요합니다.')}
  if(d.value!==null&&!int(d.value))fail('금액은 0 이상의 정수 또는 미입력이어야 합니다.');
  if(!['open','ended'].includes(r.status))fail('확정 전 금액만 입력할 수 있습니다.',409);
  const old=await one(db,'SELECT * FROM amounts WHERE round_id=? AND member_id=?',r.id,d.member);if(!old)fail('참가자가 아닙니다.',403);
  if(d.field==='end'&&d.value!==null&&old.start_amount===null)fail('본인 시작금액을 먼저 입력해 주세요.',409);
  if(d.field==='start'&&d.value===null&&old.end_amount!==null)fail('남은금액을 먼저 비워 주세요.',409);
  const column=d.field==='start'?'start_amount':'end_amount';
  const perField=kind==='money.patch'&&Object.hasOwn(d,'expected');if(perField&&d.expected!==null&&!int(d.expected))fail('기존 금액을 확인해 주세요.');
  const guard=perField?`${column} IS ?`:'revision=?',expected=perField?d.expected:d.revision,required=d.field==='end'&&d.value!==null?' AND start_amount IS NOT NULL':d.field==='start'&&d.value===null?' AND end_amount IS NULL':'';
  q.push(...asserted(db,stmt(db,`UPDATE amounts SET ${column}=?,revision=revision+1,updated_by=?,updated_at=? WHERE round_id=? AND member_id=? AND ${guard}${required} AND EXISTS(SELECT 1 FROM rounds x WHERE x.id=amounts.round_id AND x.status IN ('open','ended') AND x.revision=?)`,d.value,a.id,now(),r.id,d.member,expected,r.revision)),audit(db,a,kind,r.id+':'+d.member,{field:d.field,value:old[column]},{field:d.field,value:d.value},d.reason||''));
 }else if(kind==='round.end'){
  admin(a);const r=await round(db,d.roundId);writable(r);expect(d.revision);if(r.status!=='open')fail('종료 가능한 경기가 아닙니다.',409);const missing=await one(db,'SELECT COUNT(*) AS n FROM amounts WHERE round_id=? AND start_amount IS NULL',r.id);if(missing.n)fail('8명 시작금액을 먼저 입력해 주세요.',409);
  q.push(...asserted(db,stmt(db,"UPDATE rounds SET status='ended',revision=revision+1 WHERE id=? AND revision=? AND status='open' AND NOT EXISTS(SELECT 1 FROM amounts a WHERE a.round_id=rounds.id AND a.start_amount IS NULL) AND (SELECT COUNT(*) FROM amounts a WHERE a.round_id=rounds.id)=8",r.id,d.revision)),audit(db,a,kind,r.id,{status:r.status},{status:'ended'}));
 }else if(kind==='ocr.create'){
  const r=await round(db,d.roundId);scoringRound(db,q,r);await groupActor(db,a,r.id,d.group);expect(d.groupRevision);
  if(!['A','B'].includes(d.group)||!['full','front','back'].includes(d.part)||!/[a-f0-9]{64}/.test(d.hash)||d.hash.length!==64)fail('사진 식별값과 카드 범위를 확인해 주세요.');
  const old=await one(db,'SELECT id FROM ocr_jobs WHERE round_id=? AND photo_hash=?',r.id,d.hash);if(old)fail('이미 등록된 사진입니다. 기존 작업을 확인하거나 재시도해 주세요.',409,{jobId:old.id});
  const id=crypto.randomUUID();response.jobId=id;
  q.push(...asserted(db,stmt(db,'UPDATE round_groups SET score_ready=0,revision=revision+1 WHERE round_id=? AND group_id=? AND revision=?',r.id,d.group,d.groupRevision)),stmt(db,'INSERT INTO ocr_jobs(id,round_id,group_id,part,photo_hash,status,created_by,expires_at) VALUES(?,?,?,?,?,?,?,?)',id,r.id,d.group,d.part,d.hash,'processing',a.id,Date.now()+7*86400000));
  q.push(stmt(db,d.part==='full'?"DELETE FROM active_card_slots WHERE round_id=? AND group_id=?":"DELETE FROM active_card_slots WHERE round_id=? AND group_id=? AND part='full'",r.id,d.group));
  q.push(stmt(db,'INSERT INTO active_card_slots(round_id,group_id,part,job_id) VALUES(?,?,?,?) ON CONFLICT(round_id,group_id,part) DO UPDATE SET job_id=excluded.job_id',r.id,d.group,d.part,id),audit(db,a,kind,id,{}, {part:d.part,rawImageStored:false}));
 }else if(['ocr.result','ocr.retry','ocr.fail'].includes(kind)){
  const job=await one(db,'SELECT * FROM ocr_jobs WHERE id=?',d.jobId);if(!job)fail('판독 작업이 없습니다.',404);const r=await round(db,job.round_id);scoringRound(db,q,r);await groupActor(db,a,r.id,job.group_id);expect(d.revision);
  const active=await one(db,'SELECT job_id FROM active_card_slots WHERE job_id=?',job.id);if(!active)fail('새 사진으로 교체된 작업입니다.',409);if(job.status==='approved'&&kind!=='ocr.retry')fail('이미 검토 완료된 작업입니다.',409);
  if(kind==='ocr.retry'){const g=await one(db,'SELECT revision FROM round_groups WHERE round_id=? AND group_id=?',r.id,job.group_id);q.push(...asserted(db,stmt(db,'UPDATE round_groups SET score_ready=0,revision=revision+1 WHERE round_id=? AND group_id=? AND revision=?',r.id,job.group_id,g.revision)))}
  if(kind==='ocr.result'){
   if(job.status!=='processing'&&job.status!=='review')fail('먼저 재시도해 주세요.',409);if(!Array.isArray(d.rows)||d.rows.length>8)fail('판독 행이 올바르지 않습니다.');
   const len=job.part==='full'?18:9;q.push(...asserted(db,stmt(db,"UPDATE ocr_jobs SET status='review',revision=revision+1,error=NULL WHERE id=? AND revision=?",job.id,d.revision)),stmt(db,'DELETE FROM ocr_candidates WHERE job_id=?',job.id));
   for(const [i,row]of d.rows.entries()){
    if(row.member!==null&&!IDS.includes(row.member)||!int(row.confidence,0,100)||!Array.isArray(row.values)||row.values.length!==len||row.values.some(v=>v!==null&&!int(v,1,30))||row.printedTotal!==null&&!int(row.printedTotal,1,540))fail('인식한 이름·신뢰도·홀 수를 확인해 주세요.');
    q.push(stmt(db,'INSERT INTO ocr_candidates(job_id,row_no,member_id,confidence,values_json,printed_total,raw_json) VALUES(?,?,?,?,?,?,?)',job.id,i,row.member,row.confidence,json(row.values),row.printedTotal,json(row)));
   }
  }else{q.push(...asserted(db,stmt(db,'UPDATE ocr_jobs SET status=?,revision=revision+1,attempts=attempts+?,error=?,expires_at=? WHERE id=? AND revision=?',kind==='ocr.retry'?'processing':'failed',kind==='ocr.retry'?1:0,kind==='ocr.fail'?String(d.error||'판독 실패').slice(0,300):null,Date.now()+7*86400000,job.id,d.revision)))}
  q.push(audit(db,a,kind,job.id,{status:job.status},{rows:d.rows?.length,status:kind,attempt:job.attempts}));
 }else if(kind==='ocr.approve'){
  const r=await round(db,d.roundId);scoringRound(db,q,r);await groupActor(db,a,r.id,d.group);expect(d.groupRevision);
  if(d.confirmed!==true)fail('18홀과 선수 매칭을 검토한 뒤 확인해 주세요.');
  const jobs=await all(db,'SELECT j.* FROM active_card_slots s JOIN ocr_jobs j ON j.id=s.job_id WHERE s.round_id=? AND s.group_id=?',r.id,d.group);
  const shape=jobs.map(j=>j.part).sort().join(',');if(!['full','back,front'].includes(shape)||jobs.some(j=>!['review','approved'].includes(j.status)||j.expires_at<Date.now()))fail('전체 카드 1장 또는 전·후반 카드가 모두 판독 완료돼야 합니다.',409);
  if(!Array.isArray(d.jobs)||d.jobs.length!==jobs.length)fail('현재 카드 버전을 확인해 주세요.',409);
  const scoreWrites=[];
  const people=await all(db,'SELECT member_id FROM participants WHERE round_id=? AND group_id=?',r.id,d.group),ids=people.map(p=>p.member_id),merged=new Map(ids.map(id=>[id,Array(18).fill(null)]));
  for(const job of jobs){
   const review=d.jobs.find(x=>x.id===job.id);if(!review||review.revision!==job.revision||!Array.isArray(review.rows)||review.rows.length!==4)fail('네 명의 이름과 최신 판독 버전이 필요합니다.',409);
   if(new Set(review.rows.map(x=>x.member)).size!==4||review.rows.some(x=>!ids.includes(x.member)))fail('같은 이름 중복 또는 조 외 선수 매칭입니다.');
   const raw=await all(db,'SELECT * FROM ocr_candidates WHERE job_id=? ORDER BY row_no',job.id),len=job.part==='full'?18:9;
   for(const [i,row]of review.rows.entries()){
    if(!Array.isArray(row.values)||row.values.length!==len||row.values.some(v=>!int(v,1,30)))fail('누락된 홀 없이 18홀을 확인해 주세요.');
    const sum=row.values.reduce((a,b)=>a+b,0);if(row.printedTotal!==sum)fail('홀 합계와 카드 총타수가 다릅니다.');
    const original=raw.find(x=>x.row_no===i),changed=!original||original.member_id!==row.member||original.confidence<85||json(row.values)!==original.values_json||original.printed_total!==sum;
    if(changed&&(!row.note||row.note.trim().length<4))fail('낮은 신뢰도·이름·합계 수정은 검토 사유를 남겨 주세요.');
    const offset=job.part==='back'?9:0;row.values.forEach((v,h)=>merged.get(row.member)[offset+h]=v);
    q.push(stmt(db,'INSERT INTO ocr_candidates(job_id,row_no,member_id,confidence,values_json,printed_total,raw_json,review_note) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(job_id,row_no) DO UPDATE SET member_id=excluded.member_id,values_json=excluded.values_json,printed_total=excluded.printed_total,review_note=excluded.review_note',job.id,i,row.member,original?.confidence||0,json(row.values),sum,original?.raw_json||'{}',row.note||''));
    for(const [h,value]of row.values.entries())scoreWrites.push([r.id,row.member,offset+h+1,value,job.id]);
   }
   q.push(...asserted(db,stmt(db,"UPDATE ocr_jobs SET status='approved',revision=revision+1,reviewed_by=? WHERE id=? AND revision=?",a.id,job.id,review.revision)));
  }
  for(let i=0;i<scoreWrites.length;i+=18){const rows=scoreWrites.slice(i,i+18);q.push(stmt(db,'INSERT INTO scores(round_id,member_id,hole,strokes,source_job) VALUES '+rows.map(()=>'(?,?,?,?,?)').join(',')+' ON CONFLICT(round_id,member_id,hole) DO UPDATE SET strokes=excluded.strokes,source_job=excluded.source_job,revision=scores.revision+1',...rows.flat()))}
  if([...merged.values()].some(v=>v.some(x=>x===null)))fail('반쪽 카드만으로 확정할 수 없습니다.');
  q.push(...asserted(db,stmt(db,'UPDATE round_groups SET score_ready=1,revision=revision+1 WHERE round_id=? AND group_id=? AND revision=?',r.id,d.group,d.groupRevision)),audit(db,a,kind,r.id+':'+d.group,{}, {members:ids,holes:72}));
 }else if(kind==='adjustment.verify'){
  admin(a);const r=await round(db,d.roundId);writable(r);if(r.status!=='ended'||!['A','B'].includes(d.group)||!Number.isInteger(d.amount)||Math.abs(d.amount)>1e9||d.confirmed!==true||typeof d.reason!=='string'||d.reason.trim().length<4)fail('조별 조정액·검증 사유·재확인이 필요합니다.');expect(d.revision);
  const old=await one(db,'SELECT * FROM settlement_adjustments WHERE round_id=? AND group_id=?',r.id,d.group);
  q.push(...asserted(db,old?stmt(db,'UPDATE settlement_adjustments SET amount=?,reason=?,verified_by=?,revision=revision+1 WHERE round_id=? AND group_id=? AND revision=?',d.amount,d.reason,a.id,r.id,d.group,d.revision):stmt(db,'INSERT INTO settlement_adjustments(round_id,group_id,amount,reason,verified_by,revision) SELECT ?,?,CAST(? AS INTEGER),?,?,0 WHERE CAST(? AS INTEGER)=0',r.id,d.group,d.amount,d.reason,a.id,d.revision)),audit(db,a,kind,r.id+':'+d.group,old||{}, {amount:d.amount},d.reason));
 }else if(kind==='round.finalize'||kind==='round.autocomplete'){
  const automatic=kind==='round.autocomplete',r=await round(db,d.roundId),pending=(reason,details={})=>({statements:[],response:{ok:true,finalized:false,roundId:r.id,reason,...details}});
  if(automatic){if(d.tie)fail('동점 순서는 관리자 확인이 필요합니다.',403);if(!await one(db,'SELECT member_id FROM participants WHERE round_id=? AND member_id=?',r.id,a.id))fail('참가자만 자동 반영할 수 있습니다.',403);if(r.status==='finalized')return {statements:[],response:{ok:true,finalized:true,roundId:r.id,version:r.result_version}};}else admin(a);
  writable(r);expect(d.revision);if(automatic){if(!['open','ended'].includes(r.status))return pending('status');if(await one(db,'SELECT version FROM result_versions WHERE round_id=? LIMIT 1',r.id))return pending('correction');}else if(r.status!=='ended')fail('종료 후 확정할 수 있습니다.',409);
  const gg=await all(db,'SELECT * FROM round_groups WHERE round_id=?',r.id);if(gg.length!==2||gg.some(g=>!g.score_ready)){if(automatic)return pending('scores');fail('두 조 카드 검토를 모두 완료해 주세요.',409);}
  const pp=await all(db,'SELECT p.*,a.start_amount,a.end_amount,a.revision AS moneyrev,t.target FROM participants p JOIN amounts a USING(round_id,member_id) JOIN target_snapshots t USING(round_id,member_id) WHERE p.round_id=?',r.id);
  const allHoles=await all(db,'SELECT member_id,hole,strokes FROM scores WHERE round_id=? ORDER BY member_id,hole',r.id);
  for(const p of pp){if(p.start_amount===null||p.end_amount===null){if(automatic)return pending('amounts');fail('미입력 금액이 있어 확정할 수 없습니다.',409);}p.holes=allHoles.filter(h=>h.member_id===p.member_id).map(h=>h.strokes);if(p.holes.length!==18){if(automatic)return pending('scores');fail('8명 모두 18홀 기록이 필요합니다.',409);}p.total=p.holes.reduce((a,b)=>a+b,0);p.net=p.end_amount-p.start_amount}
  for(const g of ['A','B']){const sum=pp.filter(p=>p.group_id===g).reduce((a,p)=>a+p.net,0),adj=await one(db,'SELECT amount FROM settlement_adjustments WHERE round_id=? AND group_id=?',r.id,g);if(sum+(adj?.amount||0)!==0){if(automatic)return pending('balance',{group:g,difference:sum+(adj?.amount||0)});fail(g+'조 정산 차액을 검증해 주세요.',409,{group:g,difference:sum+(adj?.amount||0)});}q.push(stmt(db,'INSERT INTO transaction_assertions(ok) VALUES(CASE WHEN COALESCE((SELECT amount FROM settlement_adjustments WHERE round_id=? AND group_id=?),0)=? THEN 1 ELSE 0 END)',r.id,g,adj?.amount||0),stmt(db,'DELETE FROM transaction_assertions'))}
  q.push(...asserted(db,stmt(db,'UPDATE amounts SET revision=revision WHERE round_id=? AND ('+pp.map(()=>'(member_id=? AND revision=?)').join(' OR ')+')',r.id,...pp.flatMap(p=>[p.member_id,p.moneyrev])),8));
  q.push(...asserted(db,stmt(db,'UPDATE round_groups SET revision=revision WHERE round_id=? AND ('+gg.map(()=>'(group_id=? AND revision=?)').join(' OR ')+')',r.id,...gg.flatMap(g=>[g.group_id,g.revision])),2));
  let entries;try{entries=rankRound(r.seq,pp,d.tie);}catch(error){if(automatic&&error.details?.tie)return pending('tie');throw error;}const v=(await one(db,'SELECT COALESCE(MAX(version),0)+1 AS n FROM result_versions WHERE round_id=?',r.id)).n,teams=nextTeams(r.seq,entries);
  q.push(...asserted(db,stmt(db,"UPDATE rounds SET status='finalized',result_version=?,revision=revision+1 WHERE id=? AND revision=? AND status=?",v,r.id,d.revision,r.status)),stmt(db,'INSERT INTO result_versions(round_id,version,source_revision,tie_decisions_json,created_by) VALUES(?,?,?,?,?)',r.id,v,r.revision,json(d.tie||{}),a.id));
  q.push(stmt(db,'INSERT INTO result_entries(round_id,version,member_id,group_id,rank,group_rank,total,target,metric,grade,net) VALUES '+entries.map(()=>'(?,?,?,?,?,?,?,?,?,?,?)').join(','),...entries.flatMap(p=>[r.id,v,p.member_id,p.group_id,p.rank,p.group_rank,p.total,p.target,p.metric,p.grade,p.net])));
  const promotions=['A','B'].flatMap(g=>teams[g].map(id=>[r.id,v,id,g]));q.push(stmt(db,'INSERT INTO promotion_snapshots(round_id,version,member_id,next_group) VALUES '+promotions.map(()=>'(?,?,?,?)').join(','),...promotions.flat()));
  q.push(audit(db,a,kind,r.id,{revision:r.revision},{version:v,teams},d.tie?.reason||''));response.version=v;if(automatic){response.finalized=true;response.roundId=r.id;}
 }else if(kind==='round.reopen'){
  admin(a);const r=await round(db,d.roundId);expect(d.revision);if(r.seq===1||r.legacy_locked||r.status!=='finalized')fail('1차 또는 미확정 라운드는 재확정할 수 없습니다.',409);
  if(d.confirmed!==true||typeof d.reason!=='string'||d.reason.trim().length<4)fail('재확정 확인과 사유가 필요합니다.');if(await one(db,'SELECT id FROM rounds WHERE seq>? LIMIT 1',r.seq))fail('후속 라운드 스냅샷이 있습니다. 소급 변경을 중단합니다.',409);
  q.push(...asserted(db,stmt(db,"UPDATE rounds SET status='ended',result_version=NULL,revision=revision+1 WHERE id=? AND revision=? AND status='finalized' AND NOT EXISTS(SELECT 1 FROM rounds x WHERE x.seq>rounds.seq)",r.id,d.revision)),audit(db,a,kind,r.id,{version:r.result_version},{status:'ended'},d.reason));
 }else if(kind==='fund.post'||kind==='fund.cancel'){
  fundManager(a);let amount=d.amount,item=d.item,memo=d.memo||'',cancels=null;
  if(kind==='fund.cancel'){const old=await one(db,'SELECT * FROM fund_ledger WHERE id=?',d.id);if(!old||old.cancels_id)fail('취소할 원 거래가 없습니다.');if(await one(db,'SELECT id FROM fund_ledger WHERE cancels_id=?',old.id))fail('이미 취소한 거래입니다.',409);amount=-old.amount;item='취소 · '+old.item;memo=d.reason;if(typeof memo!=='string'||memo.trim().length<4)fail('취소 사유가 필요합니다.');cancels=old.id}
  if(!Number.isInteger(amount)||!amount||Math.abs(amount)>1e9||typeof item!=='string'||!item.trim()||item.length>100||typeof memo!=='string'||memo.length>500)fail('부호 있는 정수 금액과 항목을 확인해 주세요.');
  const id=crypto.randomUUID();q.push(stmt(db,'INSERT INTO fund_ledger(id,amount,item,memo,registered_by,cancels_id) VALUES(?,?,?,?,?,?)',id,amount,item.trim(),memo,a.id,cancels),audit(db,a,kind,id,{}, {amount,item,cancels}));response.id=id;
 }else if(kind==='ocr.cleanup'){
  admin(a);q.push(stmt(db,'DELETE FROM ocr_candidates WHERE job_id IN (SELECT id FROM ocr_jobs WHERE expires_at<?)',Date.now()-23*86400000),audit(db,a,kind,'expired-candidate-metadata',{},{}));
 }else fail('지원하지 않는 작업입니다.',404);
 return {statements:q,response};
 });
}
