import {readFileSync,writeFileSync,mkdirSync,existsSync,chmodSync} from 'node:fs';
import {openLocal} from './local-db.mjs';import {syntheticLegacy} from './fixture.mjs';import {migrateLegacy} from './migrate-legacy.mjs';import {action,state} from '../src/service.mjs';import {IDS} from '../src/rules.mjs';
if(process.argv.includes('--remote')||process.env.PRODUCTION_DB_ID)throw Error('Remote/production setup forbidden');
const db=openLocal();for(const line of readFileSync('migrations/001_normalized.sql','utf8').split('\n').filter(x=>x.trim()))db.sqlite.exec(line);
db.sqlite.prepare("INSERT OR IGNORE INTO safety_guard VALUES(1,'local-synthetic-v2','test')").run();
mkdirSync('.local',{recursive:true,mode:0o700});const file='.local/test-access.json';let codes;if(existsSync(file))codes=JSON.parse(readFileSync(file,'utf8'));else{codes=Object.fromEntries(IDS.map(id=>[id,crypto.randomUUID()]));writeFileSync(file,JSON.stringify(codes,null,2),{mode:0o600})}
await migrateLegacy(db,syntheticLegacy(),{codes});
if(!db.sqlite.prepare('SELECT id FROM rounds WHERE seq=2').get())await action(db,{id:'g3',role:'admin'},{requestId:'setup-synthetic-round2',action:'round.create',data:{course:'V2 리벤지 테스트 CC',date:'2026-12-29'}});
if(!db.sqlite.prepare('SELECT id FROM fund_ledger LIMIT 1').get()){
 await action(db,{id:'g3',role:'admin'},{requestId:'setup-test-fund-in',action:'fund.post',data:{amount:100000,item:'합성 회비 입금',memo:'실제 입금 아님'}});
 await action(db,{id:'g3',role:'admin'},{requestId:'setup-test-fund-out',action:'fund.post',data:{amount:-20000,item:'합성 지출 예시',memo:'실제 출금 아님'}});
}
const preview=await state(db,{id:'g3',name:'신성호',role:'admin'});
const demonstration=preview.rounds.find(r=>r.seq===2);if(demonstration){demonstration.status='ended';for(const p of demonstration.participants){p.start_amount=100000;p.end_amount=p.member_id==='g3'?null:100000}demonstration.groups[0].score_ready=1;demonstration.jobs=[{id:'synthetic-preview-job',round_id:demonstration.id,group_id:'A',part:'full',status:'approved',revision:2,photo_hash:'0'.repeat(64),attempts:1,rows:demonstration.participants.filter(p=>p.group_id==='A').map((p,i)=>{const values=preview.rounds[0].scores.filter(h=>h.member_id===p.member_id).sort((a,b)=>a.hole-b.hole).map(h=>h.strokes);return {row_no:i,member_id:p.member_id,confidence:0,values_json:JSON.stringify(values),printed_total:values.reduce((a,b)=>a+b,0),review_note:'합성 사진 대조 검토 예시'}})}];demonstration.scores=preview.rounds[0].scores.filter(h=>['g1','g2','g3','g4'].includes(h.member_id)).map(h=>({...h,round_id:demonstration.id}))}
writeFileSync('public/fixtures/preview-state.json',JSON.stringify({...preview,preview:true},null,2));
console.log('Isolated synthetic database ready. Choose your name to enter. No password or enrollment code is required.');db.sqlite.close();
