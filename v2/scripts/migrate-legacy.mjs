import {IDS,RULES,GRADES,PARS,teamsValid,fail} from '../src/rules.mjs';
import {hash,stmt,one} from '../src/db.mjs';
import {normalizeClub,missionWallet,badgeCollection} from '../public/legacy/club-features.js';
import {NAMES} from './fixture.mjs';
function bulk(db,table,columns,rows){const out=[],size=Math.floor(90/columns.length);for(let i=0;i<rows.length;i+=size){const chunk=rows.slice(i,i+size);out.push(stmt(db,`INSERT INTO ${table}(${columns.join(',')}) VALUES ${chunk.map(()=>`(${columns.map(()=>'?').join(',')})`).join(',')}`,...chunk.flat()))}return out}
// The input is explicitly supplied. This module never reads the production DB,
// never connects to Sites, never imports push endpoint/auth data.
export async function migrateLegacy(db,envelope,{codes={},targetInstance='local-synthetic-v2',liveMigration=false,inPlaceAuthorized=false,beforeStatements=[],afterStatements=[]}={}){
 const tables=(await db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all()).results.map(x=>x.name);if(tables.some(x=>['club_state','push_subscriptions'].includes(x))&&!(liveMigration&&inPlaceAuthorized&&envelope.approval?.inPlaceAuthorized===true))throw Error('Production/legacy target detected: STOP');const marker=await one(db,'SELECT * FROM safety_guard WHERE id=1');if(marker?.mode!==(liveMigration?'live':'test')||marker?.instance_id!==targetInstance)throw Error('Unverified migration target: STOP');
 if(envelope.synthetic!==true&&envelope.approval?.anonymizedApproved!==true&&!(liveMigration&&envelope.approval?.liveMigrationAuthorized===true))throw Error('Only synthetic or explicitly approved anonymized input is accepted');
 const c=envelope.club;if(!c||!Array.isArray(c.rounds))throw Error('Complete legacy JSON required; projected/truncated rows are not accepted');
 if(!c.rounds.length)throw Error('Historical round 1 is required');
 const pending=c.rounds.filter(r=>!r.result);if(pending.length&&(!liveMigration||pending.some(r=>r.seq!==2||r.attendees?.length!==8||IDS.some(id=>!r.attendees.includes(id))||Object.values(r.scores||{}).some(v=>v.total!=null||v.holes?.some(n=>n!==null)))))throw Error('Pending rounds require reviewed empty round-2 mapping');
 const first=c.rounds.find(r=>r.seq===1);if(!first)throw Error('Protected round 1 is required');teamsValid(envelope.round1_groups);
 const sourceHash=await hash(JSON.stringify(envelope));if(await one(db,'SELECT source_hash FROM import_runs WHERE source_hash=?',sourceHash))return {replayed:true,sourceHash};
 if(await one(db,'SELECT id FROM rounds LIMIT 1'))throw Error('Nonempty target: compare instead of merging unknown snapshots');
 const q=[...beforeStatements,stmt(db,'INSERT OR IGNORE INTO rule_versions(id,definition_json) VALUES(?,?)',RULES.version,JSON.stringify(RULES))],memberRows=[],archives=[];for(const [i,id]of IDS.entries())memberRows.push([id,NAMES[i],id==='g3'?'admin':'member',await hash(codes[id]||crypto.randomUUID()),crypto.randomUUID()]);q.push(...bulk(db,'members',['id','name','role','enrollment_hash','salt'],memberRows));
 for(const r of c.rounds.slice().sort((a,b)=>a.seq-b.seq)){
  const mapping=r.seq===1?envelope.round1_groups:envelope.round_groups?.[r.id];teamsValid(mapping);
  if(r.attendees?.length!==8||!IDS.every(id=>r.attendees.includes(id)))throw Error('Historical absent members need a reviewed migration exception');
  q.push(stmt(db,'INSERT INTO rounds(id,seq,course,played_on,status,rules_json,pars_json) VALUES(?,?,?,?,?,?,?)',r.id,r.seq,r.course,r.date,'assembling',JSON.stringify({legacy:true,...RULES}),JSON.stringify(r.pars||PARS)));
  q.push(...bulk(db,'round_groups',['round_id','group_id','score_ready'],['A','B'].map(g=>[r.id,g,r.result?1:0])),...bulk(db,'participants',['round_id','member_id','group_id','seat'],['A','B'].flatMap(g=>mapping[g].map((id,i)=>[r.id,id,g,i+1]))));archives.push(['round:'+r.id,JSON.stringify(r),sourceHash]);
  if(!r.result){const amounts=[],targets=[];for(const id of IDS){const old=c.roundMoney?.[r.id]?.[id]||{};if(old.end!=null||old.donate)throw Error('Pending monetary exception');amounts.push([r.id,id,Number.isInteger(old.start)?old.start:null,null]);targets.push([r.id,id,0,'pre-handicap','[]'])}q.push(...bulk(db,'amounts',['round_id','member_id','start_amount','end_amount'],amounts),...bulk(db,'target_snapshots',['round_id','member_id','target','method','sources_json'],targets),stmt(db,"UPDATE rounds SET status='open' WHERE id=?",r.id));continue}
  let records=IDS.map(id=>{const v=r.scores[id];if(!v)throw Error('Historical player score missing');const h=v.holes,full=h?.length===18&&h.every(n=>Number.isInteger(n)&&n>0),total=full?h.reduce((a,b)=>a+b,0):v.total;if(!Number.isInteger(total)||total<18||total>540)throw Error('Historical total missing');if(full&&v.total!==null&&v.total!==undefined&&total!==v.total)throw Error('Historical holes/total mismatch');return {id,total,group:mapping.A.includes(id)?'A':'B'}}).sort((a,b)=>a.total-b.total||IDS.indexOf(a.id)-IDS.indexOf(b.id));
  if(!Array.isArray(r.result.standings)||r.result.standings.length!==8||new Set(r.result.standings.map(p=>p.id)).size!==8)throw Error('Exact historical standings are required');
  records=r.result.standings.map(p=>{const row=records.find(x=>x.id===p.id);if(!row)throw Error('Historical player missing');if(p.total!==undefined&&p.total!==row.total)throw Error('Historical result/score mismatch');return row});
  q.push(stmt(db,'INSERT INTO result_versions(round_id,version,source_revision,tie_decisions_json,legacy_json,created_by) VALUES(?,1,0,?,?,?)',r.id,JSON.stringify({historical:true,order:'original legacy result preserved; display totals only'}),JSON.stringify(r.result),'g3'));
  const amounts=[],targets=[],scoreRows=[],entryRows=[];
  for(const [i,p]of records.entries()){
   const old=c.roundMoney?.[r.id]?.[p.id]||{},start=Number.isInteger(old.start)?old.start:null,end=Number.isInteger(old.end)?old.end:null;
   amounts.push([r.id,p.id,start,end]);targets.push([r.id,p.id,0,'legacy-preserved','[]']);if(r.scores[p.id].holes?.length===18)for(const [h,v]of r.scores[p.id].holes.entries())if(Number.isInteger(v)&&v>0)scoreRows.push([r.id,p.id,h+1,v]);
   const gr=records.filter(x=>x.group===p.group).findIndex(x=>x.id===p.id)+1;entryRows.push([r.id,1,p.id,p.group,i+1,gr,p.total,0,p.total,r.seq===1?'기존 기록':GRADES[i],start!==null&&end!==null?end-start:null]);
  }
  q.push(...bulk(db,'amounts',['round_id','member_id','start_amount','end_amount'],amounts),...bulk(db,'target_snapshots',['round_id','member_id','target','method','sources_json'],targets),...bulk(db,'scores',['round_id','member_id','hole','strokes'],scoreRows),...bulk(db,'result_entries',['round_id','version','member_id','group_id','rank','group_rank','total','target','metric','grade','net'],entryRows),stmt(db,"UPDATE rounds SET status='finalized',result_version=1,legacy_locked=1 WHERE id=?",r.id));
 }
 for(const key of ['missions','missionDraws','mulliganUses','awards','ledger','roundMoney','diffReasons','photos','rules','audit'])archives.push([key,JSON.stringify(c[key]??(key.endsWith('s')?[]:{})),sourceHash]);
 const baseline=normalizeClub(c),badgeSnapshots=Object.fromEntries(IDS.map(id=>[id,badgeCollection(baseline,id)])),missionWalletSnapshots=Object.fromEntries(IDS.map(id=>[id,missionWallet(baseline,id)]));
 for(const [key,value] of [['club-envelope',c],['badgeSnapshots',badgeSnapshots],['missionWalletSnapshots',missionWalletSnapshots]])archives.push([key,JSON.stringify(value),sourceHash]);
 q.push(...bulk(db,'legacy_records',['source_key','payload_json','source_hash'],archives));
 const counts={members:8,rounds:c.rounds.length,legacyKeys:13,pushCopied:0,imagesCopied:0};q.push(stmt(db,'INSERT INTO import_runs(source_hash,source_kind,counts_json) VALUES(?,?,?)',sourceHash,envelope.synthetic?'synthetic':liveMigration?'approved-live-copy':'approved-anonymized',JSON.stringify(counts)));
 q.push(...afterStatements);await db.batch(q);return {sourceHash,counts};
}
