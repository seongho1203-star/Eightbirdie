import {IDS} from '../public/league.js';
import {normalizeClub} from '../public/club-features.js';

const fail=(message,status=400)=>{throw Object.assign(Error(message),{status})};
const amount=v=>Number.isInteger(v)&&v>=0&&v<=1e9;
const fallback=key=>key==='donate'?0:null;

// Patch the current database document, never a caller's whole-club snapshot.
// The old value of this ONE cell is the compare-and-swap condition. All other
// members/fields can commit even when their global club versions are identical.
export async function saveMoneyField(db,actor,d){
 if(!IDS.includes(actor?.member)||d.member!==actor.member)fail('본인 금액만 입력할 수 있습니다.',403);
 if(typeof d.id!=='string'||!/^[\w-]{1,100}$/.test(d.id)||!['start','end','donate'].includes(d.key))fail('정산 항목을 확인해 주세요.');
 if(!(amount(d.value)||(d.key!=='donate'&&d.value===null))||!(amount(d.expected)||(d.key!=='donate'&&d.expected===null)))fail('0원 이상의 금액을 입력해 주세요.');
 const roundPath=`$.roundMoney."${d.id}"`,memberPath=`${roundPath}."${actor.member}"`,path=`${memberPath}."${d.key}"`,at=new Date().toISOString();
 const result=await db.prepare(`UPDATE club_state SET
   data=json_set(data,
     '$.roundMoney',json(CASE WHEN json_type(data,'$.roundMoney')='object' THEN json_extract(data,'$.roundMoney') ELSE '{}' END),
     ?,json(CASE WHEN json_type(data,?)='object' THEN json_extract(data,?) ELSE '{}' END),
     ?,json(CASE WHEN json_type(data,?)='object' THEN json_extract(data,?) ELSE '{}' END),
     ?,?, ?,?, '$.version',version+1),
   version=version+1,updated_at=?
   WHERE id='eightbirdie'
     AND COALESCE(json_extract(data,?),?) IS ?
     AND EXISTS (SELECT 1 FROM json_each(club_state.data,'$.rounds') r
       WHERE json_extract(r.value,'$.id')=?
         AND EXISTS (SELECT 1 FROM json_each(r.value,'$.attendees') p WHERE p.value=?)
         AND NOT EXISTS (SELECT 1 FROM json_each(club_state.data,'$.awards') a
           WHERE json_extract(a.value,'$.season')=json_extract(r.value,'$.season')))
 `).bind(roundPath,roundPath,roundPath,memberPath,memberPath,memberPath,path,d.value,memberPath+'.at',at,at,path,fallback(d.key),d.expected,d.id,actor.member).run();
 const row=await db.prepare('SELECT data,version FROM club_state WHERE id=?').bind('eightbirdie').first();
 if(!row)fail('라운드를 불러오지 못했습니다.',404);
 const s=normalizeClub({...JSON.parse(row.data),version:row.version});
 if(result.meta.changes)return s;
 const r=s.rounds.find(r=>r.id===d.id);
 if(!r||!r.attendees.includes(actor.member))fail('참석한 라운드에서 본인 금액을 입력해 주세요.');
 if(s.awards.some(a=>a.season===r.season))fail('시상 발표를 취소한 뒤 정산을 수정해 주세요.');
 // A retry after a lost response is safe if the same value already committed.
 if((s.roundMoney?.[d.id]?.[actor.member]?.[d.key]??fallback(d.key))===d.value)return s;
 fail('다른 기기에서 같은 금액을 수정했습니다. 최신 금액을 확인해 주세요.',409);
}
