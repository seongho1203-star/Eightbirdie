export const IDS=Array.from({length:8},(_,i)=>'g'+(i+1));
export const GRADES=['불사조','독수리','매','학','참새','병아리','지렁이','번데기'];
export const PARS=[4,4,3,5,4,4,3,4,5,4,4,3,5,4,4,3,4,5];
export const RULES={version:'eightbirdie-v2-2026-12',handicap:'floor; seq4:1-3; seq5:1-4; seq6:1-5; seq7+:previous5',tie:'metric,lower-target; pre4:total,countback9,6,3,1; complete-tie:audited-admin',promotion:'A3,A4 exchange B1,B2 from completed seq2; next round only',rankMoney:0};
export function fail(message,status=400,details){throw Object.assign(Error(message),{status,details})}
export function int(v,min=0,max=1e9){return Number.isInteger(v)&&v>=min&&v<=max}
export function teamsValid(teams){if(!teams||!Array.isArray(teams.A)||!Array.isArray(teams.B)||teams.A.length!==4||teams.B.length!==4||new Set([...teams.A,...teams.B]).size!==8||[...teams.A,...teams.B].some(id=>!IDS.includes(id)))fail('각 조 4명, 전체 8명을 중복 없이 배정해야 합니다.');return teams}
export function targetWindow(seq){return seq<4?[]:Array.from({length:seq<7?seq-1:5},(_,i)=>(seq<7?1:seq-5)+i)}
export function makeTargets(seq,history){return IDS.map(id=>{const wanted=targetWindow(seq),sources=wanted.map(n=>{const r=history.find(r=>r.seq===n&&r.status==='finalized'),p=r?.entries.find(p=>p.member_id===id);if(!r||!p||!int(p.total,18,540))fail('핸디캡 기준 경기의 완료 기록이 누락됐습니다.',409);return {roundId:r.id,seq:n,resultVersion:r.result_version,total:p.total}});return {id,target:sources.length?Math.floor(sources.reduce((a,p)=>a+p.total,0)/sources.length):0,method:sources.length?'floor(sum(totals)/count)':'pre-handicap',sources}})}
export function comparePlayers(a,b,seq){let d=seq>=4?(a.total-a.target)-(b.total-b.target)||a.target-b.target:a.total-b.total;if(d)return d;if(seq<4)for(const n of [9,6,3,1]){if(a.holes?.length!==18||b.holes?.length!==18)break;d=a.holes.slice(-n).reduce((x,y)=>x+y,0)-b.holes.slice(-n).reduce((x,y)=>x+y,0);if(d)return d}return 0}
export function rankRound(seq,players,tie){
 if(players.length!==8||new Set(players.map(p=>p.member_id)).size!==8)fail('8명 기록이 필요합니다.');
 const cmp=(a,b)=>{const d=comparePlayers(a,b,seq);if(d)return d;if(!tie?.confirmed||!tie.reason||tie.reason.trim().length<4||!Array.isArray(tie.order)||tie.order.length!==8||new Set(tie.order).size!==8||IDS.some(id=>!tie.order.includes(id)))fail('완전 동점은 관리자 확인 순서와 사유가 필요합니다.',409,{tie:true});return tie.order.indexOf(a.member_id)-tie.order.indexOf(b.member_id)};
 const sorted=players.slice().sort(cmp),groups=Object.fromEntries(['A','B'].map(g=>[g,players.filter(p=>p.group_id===g).sort(cmp)]));
 teamsValid(Object.fromEntries(Object.entries(groups).map(([g,p])=>[g,p.map(p=>p.member_id)])));
 return sorted.map((p,i)=>({...p,rank:i+1,group_rank:groups[p.group_id].findIndex(x=>x.member_id===p.member_id)+1,metric:seq>=4?p.total-p.target:p.total,grade:GRADES[i]}));
}
export function nextTeams(seq,entries){const current=Object.fromEntries(['A','B'].map(g=>[g,entries.filter(p=>p.group_id===g).sort((a,b)=>a.group_rank-b.group_rank).map(p=>p.member_id)]));teamsValid(current);return seq<2?current:{A:[...current.A.slice(0,2),...current.B.slice(0,2)],B:[...current.A.slice(2),...current.B.slice(2)]}}
