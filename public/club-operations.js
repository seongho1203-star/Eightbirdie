import {total} from './league.js';

export function scheduleDeleteReason(s,r){
 if(r.result)return '결과가 확정된 라운드입니다.';
 if(s.awards.some(a=>a.season===r.season))return '시상이 발표된 시즌입니다.';
 if(Object.values(r.scores).some(v=>total(v)!==null||v.holes.some(n=>n!==null)||['back','last6','last3','last1','tie'].some(k=>v[k]!=null)||v.mulligans>0))return '스코어 기록이 있어 삭제할 수 없습니다.';
 if(Object.values(s.roundMoney?.[r.id]||{}).some(v=>v.start!=null||v.end!=null||v.donate>0||v.note)||Object.values(s.diffReasons?.[r.id]||{}).some(n=>n>0))return '정산 기록이 있어 삭제할 수 없습니다.';
 if(Object.keys(s.missionDraws?.[r.id]||{}).length||s.mulliganUses?.[r.id]?.length)return '미션 기록이 있습니다. 미션 초기화 후 삭제해 주세요.';
 if(s.photos.some(p=>p.round===r.id)||s.ledger.some(e=>e.round===r.id))return '연결된 사진이나 보관 기록이 있어 삭제할 수 없습니다.';
 return '';
}

export function deleteSchedule(s,d){
 const r=s.rounds.find(r=>r.id===d.id);
 if(!r)throw Error('삭제할 일정을 찾을 수 없습니다.');
 const reason=scheduleDeleteReason(s,r);if(reason)throw Error(reason);
 s.rounds=s.rounds.filter(x=>x.id!==r.id);
 for(const key of ['roundMoney','diffReasons','missionDraws','mulliganUses'])if(s[key])delete s[key][r.id];
 return r;
}

export function resetMissions(s,d){
 if(!['season','round'].includes(d.scope))throw Error('초기화 범위를 선택해 주세요.');
 const list=d.scope==='season'?s.rounds.filter(r=>r.season===s.season):s.rounds.filter(r=>r.id===d.id&&r.season===s.season);
 if(!list.length)throw Error('초기화할 라운드를 선택해 주세요.');
 if(list.some(r=>s.awards.some(a=>a.season===r.season)))throw Error('시상 발표를 취소한 뒤 미션을 초기화해 주세요.');
 for(const r of list){delete s.missionDraws[r.id];delete s.mulliganUses[r.id]}
 return list.length;
}
