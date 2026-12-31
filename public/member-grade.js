import {GRADES} from './league-rules.js';
export function memberRank(state,id){
 const r=state.rounds?.findLast(r=>r.status==='finalized'||r.result);if(!r)return null;
 const rank=r.entries?.find(p=>p.member_id===id)?.rank??r.result?.standings?.find(p=>p.id===id)?.rank;
 return Number.isInteger(rank)&&rank>=1&&rank<=8?rank:null;
}
export function memberGrade(state,id){return GRADES[memberRank(state,id)-1]||'계급 대기';}
export function memberGradeArt(state,id){
 const rank=memberRank(state,id),file=['phoenix','eagle-trophy','falcon','crane','sparrow-folded','chick','weed','compost'][rank-1];
 return file?`<img class="eb-rank-art jtfag-rank rank-${rank}" src="/ranks/${file}.webp" width="52" height="52" alt="${GRADES[rank-1]}" decoding="async">`:`<span class="eb-rank-fallback rank-${rank||0}" style="--rank-size:52px" aria-label="${memberGrade(state,id)}">${({6:'🐥',7:'🪱',8:'🐛'})[rank]||'⛳'}</span>`;
}
