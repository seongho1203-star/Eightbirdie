export function createRoundCompletion({request,online=()=>true,uuid=()=>crypto.randomUUID()}){
 const autoChecks=new Map();
 return async function completeReadyRound(fresh){
 const r=fresh.rounds.findLast(r=>!r.legacy_locked&&r.seq>1&&['open','ended'].includes(r.status));if(!online()||!r||r.scores.length!==144||r.groups.length!==2||r.groups.some(g=>!g.score_ready)||r.participants.some(p=>p.start_amount===null||p.end_amount===null))return fresh;
 const key=JSON.stringify([r.id,r.revision,r.groups.map(g=>g.revision),r.participants.map(p=>p.money_revision),r.adjustments.map(a=>[a.group_id,a.revision,a.amount])]);
 if(autoChecks.has(key))return {...fresh,autoCompletion:autoChecks.get(key)};
 try{const out=await request('action',{requestId:uuid(),action:'round.autocomplete',data:{roundId:r.id,revision:r.revision}});autoChecks.set(key,out);return out.finalized?await request('state'):{...fresh,autoCompletion:out};}catch(error){if(error.status===409)return await request('state');return fresh;}
};
}
