// Shared adapter: the live, per-field records are the source of truth.
// Archived records remain intact; new club features use separate keys.
export function toClubState(state){
 const archived=state.legacy||{},features=state.features||{},schedule=state.schedule||{};
 const missionDraws=structuredClone(archived.missionDraws||{}),mulliganUses=structuredClone(archived.mulliganUses||{}),merit=structuredClone(state.clubInfo?.merit||{}),awards=structuredClone(archived.awards||[]),pairEvents={};
 for(const record of Object.values(features)){
  if(record.kind==='mission'){missionDraws[record.roundId]??={};missionDraws[record.roundId][record.member]=record.value}
  if(record.kind==='mulligan'){mulliganUses[record.roundId]??=[];if(!mulliganUses[record.roundId].includes(record.member))mulliganUses[record.roundId].push(record.member)}
  if(record.kind==='pair-event')pairEvents[record.roundId]={active:record.active,pairs:record.pairs};
  if(record.kind==='merit')merit[record.season]=record.value;
  if(record.kind==='awards'){const at=awards.findIndex(a=>a.season===record.season);if(at>=0)awards.splice(at,1);if(record.value)awards.push(record.value)}
 }
 const rounds=state.rounds.map(r=>({id:r.id,seq:r.seq,season:schedule[r.id]?.season||r.played_on.slice(0,4),date:r.played_on,time:schedule[r.id]?.time||'',course:r.course,out:schedule[r.id]?.out_course||'',into:schedule[r.id]?.in_course||'',pars:r.pars,attendees:r.participants.map(p=>p.member_id),teams:{a:r.participants.filter(p=>p.group_id==='A').map(p=>p.member_id),b:r.participants.filter(p=>p.group_id==='B').map(p=>p.member_id)},targets:Object.fromEntries(r.participants.map(p=>[p.member_id,p.target??null])),scores:Object.fromEntries(r.participants.map(p=>{
  const holes=Array(18).fill(null);for(const h of r.scores.filter(h=>h.member_id===p.member_id))holes[h.hole-1]=h.strokes;
  return [p.member_id,{holes,total:holes.every(v=>v!==null)?holes.reduce((n,v)=>n+v,0):r.entries.find(x=>x.member_id===p.member_id)?.total??null,mulligans:mulliganUses[r.id]?.includes(p.member_id)?1:0}];
 })),result:r.status==='finalized'?{after:{a:r.participants.filter(p=>p.group_id==='A').map(p=>p.member_id),b:r.participants.filter(p=>p.group_id==='B').map(p=>p.member_id)},standings:r.entries.map(p=>({id:p.member_id,rank:p.rank,group:p.group_id.toLowerCase(),move:'잔류'})),up:[],down:[]}:null}));
 let season=state.clubInfo?.season||rounds.findLast(r=>r.result)?.season||rounds.at(-1)?.season||new Intl.DateTimeFormat('en',{timeZone:'Asia/Seoul',year:'numeric'}).format(new Date());
 for(const record of Object.values(features).filter(f=>f.kind==='mission-reset'&&f.active)){const drawn=features;missionDraws[record.roundId]={};for(const [key,f] of Object.entries(drawn))if(f.kind==='mission'&&f.roundId===record.roundId&&(f.value.resetRevision===record.revision||f.value.at>record.updatedAt))missionDraws[f.roundId][f.member]=f.value;}
 if(/^\d{4}$/.test(season)){season=String(Math.max(Number(season),Number(new Intl.DateTimeFormat('en',{timeZone:'Asia/Seoul',year:'numeric'}).format(new Date()))));for(const f of Object.values(features).filter(f=>f.kind==='season-final')){const r=state.rounds.find(r=>r.id===f.roundId);if(r?.status==='finalized'&&Number(f.season)>=Number(season))season=String(Number(f.season)+1);}}
 const roundMoney=Object.fromEntries(state.rounds.map(r=>[r.id,Object.fromEntries(r.participants.map(p=>[p.member_id,{...(archived.roundMoney?.[r.id]?.[p.member_id]||{}),start:p.start_amount,end:p.end_amount}]))]));
 for(const f of Object.values(features))if(f.kind==='donation'&&roundMoney[f.roundId]?.[f.member])roundMoney[f.roundId][f.member].donate=f.value;
 return {season,seasons:[...new Set([season,...(state.clubInfo?.seasons||[]),...rounds.map(r=>r.season)])].sort(),rounds,roundMoney,missionDraws,mulliganUses,pairEvents,merit,awards,missions:archived.missions||[],diffReasons:archived.diffReasons||{},rules:{dues:0,stroke:0,hole:0},ledger:[],photos:[]};
}
