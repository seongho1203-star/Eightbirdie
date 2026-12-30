import {MEMBERS,IDS,names} from './legacy/league.js';
import {GRADES,makeTargets,rankRound,comparePlayers,nextTeams} from './league-rules.js';
export {MEMBERS,IDS,names,GRADES};
export const e=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
export const amount=v=>v==null?'미입력':Number(v).toLocaleString('ko-KR')+'원';
export const signed=v=>(v>0?'+':'')+v;
export const feature=(s,key)=>s.features?.['feature:'+key];
export const seasonOf=(s,r)=>s.schedule?.[r.id]?.season||r.played_on.slice(0,4);
export const inSeason=(s,year)=>s.rounds.filter(r=>seasonOf(s,r)===String(year));
export function strokes(s,r,id){const h=r.scores.filter(x=>x.member_id===id);return h.length===18?h.reduce((n,x)=>n+x.strokes,0):r.entries.find(x=>x.member_id===id)?.total??null;}
export function holesOf(r,id){const h=r.scores.filter(x=>x.member_id===id).sort((a,b)=>a.hole-b.hole);return h.length===18?h.map(x=>x.strokes):null;}
export function orderedEntries(s,r){
 if(r.entries.length===8)return r.entries;
 const players=r.participants.map(p=>({...p,total:strokes(s,r,p.member_id),holes:holesOf(r,p.member_id)}));if(players.some(p=>p.total===null))return null;
 try{return rankRound(r.seq,players)}catch{return null;}
}
export function holeCounts(r,id){const h=holesOf(r,id),counts={holeInOne:0,eagle:0,birdie:0,par:0,bogey:0,double:0,triple:0,doublePar:0};if(!h)return null;h.forEach((v,i)=>{const rel=v-r.pars[i];if(v===1)counts.holeInOne++;else if(rel<=-2)counts.eagle++;else if(rel===-1)counts.birdie++;else if(rel===0)counts.par++;else if(rel===1)counts.bogey++;else if(rel===2)counts.double++;else counts.triple++;if(v>=r.pars[i]*2)counts.doublePar++;});return counts;}
export function donation(s,r,id){return feature(s,'donation:'+r.id+':'+id)?.value??Number(s.legacy?.roundMoney?.[r.id]?.[id]?.donate||0);}
// The displayed roster follows the saved round snapshot. After a final result,
// the same promotion rule used by round.create supplies the next roster.
export function homeLineup(s){
 const rounds=s.rounds.slice().sort((a,b)=>a.seq-b.seq),current=rounds.at(-1);if(!current)return null;
 const scored=rounds.findLast(r=>r.participants.some(p=>strokes(s,r,p.member_id)!==null)),graded=rounds.findLast(r=>orderedEntries(s,r)),ranks=graded?orderedEntries(s,graded):[];
 const upcoming=current.status==='finalized',teams=upcoming&&current.entries.length===8?nextTeams(current.seq,current.entries):Object.fromEntries(['A','B'].map(g=>[g,current.participants.filter(p=>p.group_id===g).map(p=>p.member_id)]));
 const groups=['A','B'].map(group=>({id:group,members:teams[group].map((id,seat)=>{const p=scored?.participants.find(p=>p.member_id===id);return {member_id:id,seat,total:scored?strokes(s,scored,id):null,target:p?.target??0,holes:scored?holesOf(scored,id):null,rank:ranks?.find(p=>p.member_id===id)?.rank??null};}).sort((a,b)=>{
  if(a.total===null||b.total===null)return a.total===b.total?a.seat-b.seat:a.total===null?1:-1;
  return comparePlayers(a,b,scored.seq)||(scored.entries.find(p=>p.member_id===a.member_id)?.rank??9)-(scored.entries.find(p=>p.member_id===b.member_id)?.rank??9)||a.seat-b.seat;
 })}));
 return {round:current,seq:current.seq+(upcoming?1:0),upcoming,scored,groups};
}

export function financial(s,id,season){return inSeason(s,season).reduce((sum,r)=>{const p=r.participants.find(p=>p.member_id===id),ready=r.participants.every(p=>strokes(s,r,p.member_id)!==null),net=p?.start_amount!=null&&p?.end_amount!=null&&ready?p.end_amount-p.start_amount:null,d=donation(s,r,id);sum.loss+=net===null?0:Math.min(0,net);sum.donate+=d;sum.net=sum.loss-sum.donate;return sum;},{loss:0,donate:0,net:0});}
export function playerStats(s,id,season=null){
 const rr=(season?inSeason(s,season):s.rounds).filter(r=>strokes(s,r,id)!==null),scores=rr.map(r=>strokes(s,r,id)),counts={holeInOne:0,eagle:0,birdie:0,par:0,doublePar:0};
 for(const r of rr){const h=holeCounts(r,id);if(h)for(const k in counts)counts[k]+=h[k];}
 return {rounds:rr,scores,n:scores.length,best:scores.length?Math.min(...scores):null,worst:scores.length?Math.max(...scores):null,average:scores.length?scores.reduce((a,b)=>a+b,0)/scores.length:null,counts};
}
export function nextTarget(s,id){const pending=s.rounds.findLast(r=>r.status!=='finalized');if(pending)return pending.seq>=4?pending.participants.find(p=>p.member_id===id)?.target:null;try{return makeTargets((s.rounds.at(-1)?.seq||0)+1,s.rounds).find(p=>p.id===id)?.target||null}catch{return null;}}
export function groupBalance(r,g){const ps=r.participants.filter(p=>p.group_id===g),ready=ps.length===4&&ps.every(p=>p.start_amount!==null&&p.end_amount!==null),sum=ps.reduce((n,p)=>n+(p.end_amount??0)-(p.start_amount??0),0),adjust=r.adjustments.find(x=>x.group_id===g)?.amount||0;return {ready,sum,adjust,difference:sum+adjust};}
export function courseGroups(s){const map=new Map();for(const r of s.rounds.filter(r=>r.scores.length||r.entries.length)){const key=r.course.replace(/\s/g,'').toLowerCase();if(!map.has(key))map.set(key,{key,name:r.course,visits:[]});map.get(key).visits.push(r);}return [...map.values()].sort((a,b)=>b.visits.at(-1).played_on.localeCompare(a.visits.at(-1).played_on));}
export function headToHead(s,id,other){let win=0,lose=0,draw=0;const rows=[];for(const r of s.rounds){const a=strokes(s,r,id),b=strokes(s,r,other);if(a===null||b===null)continue;const aa=a-(r.seq>=4?r.participants.find(p=>p.member_id===id).target:0),bb=b-(r.seq>=4?r.participants.find(p=>p.member_id===other).target:0),result=aa<bb?'승':aa>bb?'패':'무';if(result==='승')win++;else if(result==='패')lose++;else draw++;rows.push({r,a,b,result});}return {win,lose,draw,rows};}
export function parStrength(s,id){return [3,4,5].map(par=>{const rel=s.rounds.flatMap(r=>{const h=holesOf(r,id);return h?h.flatMap((v,i)=>r.pars[i]===par?[v-par]:[]):[];});return {par,n:rel.length,average:rel.length?rel.reduce((a,b)=>a+b,0)/rel.length:null};});}
export function bestUpdates(s,r){return r.participants.flatMap(p=>{const score=strokes(s,r,p.member_id),prior=s.rounds.filter(x=>x.seq<r.seq).map(x=>strokes(s,x,p.member_id)).filter(x=>x!==null);if(score===null||!prior.length)return [];const previous=Math.min(...prior);return score<previous?[{member:p.member_id,previous,score,improvement:previous-score}]:[];});}
export function calculator(tokens){if(!/^[\d+\-*×÷/().\s]+$/.test(tokens))return null;const pieces=tokens.replaceAll('×','*').replaceAll('÷','/').replaceAll(' ','').match(/\d+(?:\.\d+)?|[+\-*/()]/g)||[];let i=0;function atom(){const v=pieces[i++];if(v==='('){const n=expr();if(pieces[i++]!==')')throw Error();return n}if(v==='-')return -atom();if(v==='+')return atom();if(!/^\d/.test(v||''))throw Error();return Number(v)}function term(){let n=atom();while(['*','/'].includes(pieces[i])){const op=pieces[i++],v=atom();n=op==='*'?n*v:n/v}return n}function expr(){let n=term();while(['+','-'].includes(pieces[i])){const op=pieces[i++],v=term();n=op==='+'?n+v:n-v}return n}try{const n=expr();return i===pieces.length&&Number.isFinite(n)&&Number.isInteger(n)&&Math.abs(n)<=1e9?n:null}catch{return null;}}
