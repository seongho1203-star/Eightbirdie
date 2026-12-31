import {IDS,names,rounds,complete,total,compare,holes,stats,balance} from './league.js';
import {MISSION_DEFS,MISSION_BY_ID,SPECIAL_MISSION_DEFS} from './mission-pool.js';
export {MISSION_DEFS,SPECIAL_MISSION_DEFS};
import {collectClubBadges,badgeTitleHolders} from './badge-engine.js';
export function normalizeClub(s){const clean=r=>({dues:r?.dues||0,stroke:r?.stroke||0,hole:r?.hole||0});return {...s,rules:clean(s.rules),rounds:s.rounds.map(r=>({...r,...(r.moneyRules?{moneyRules:clean(r.moneyRules)}:{})})),awards:s.awards,roundMoney:s.roundMoney||{},diffReasons:s.diffReasons||{},missionDraws:s.missionDraws||{},mulliganUses:s.mulliganUses||{},merit:s.merit||{}}}
export const roundScored=r=>r.attendees.length>0&&r.attendees.every(id=>total(r.scores[id])!==null);
export function roundMoney(s,r,id){
 const m=s.roundMoney?.[r.id]?.[id]||{},settled=roundScored(r)&&Number.isInteger(m.start)&&Number.isInteger(m.end),stroke=settled?m.end-m.start:0,donate=Number(m.donate)||0;
 return {start:m.start??null,end:m.end??null,donate,note:m.note||'',stroke,settled,net:stroke-donate};
}
export function moneySummary(s,id,season=s.season){return rounds(s,season).filter(r=>r.attendees.includes(id)).reduce((a,r)=>{const m=roundMoney(s,r,id);a.stroke+=Math.min(0,m.stroke);a.donate+=m.donate;a.net+=Math.min(0,m.stroke)-m.donate;return a},{stroke:0,donate:0,net:0})}
export function fundBalance(s){return balance(s)}
export function moneyCheck(s,r){const values=r.attendees.map(id=>roundMoney(s,r,id)),done=values.filter(m=>m.settled).length,sum=values.reduce((a,m)=>a+m.stroke,0),reason=s.diffReasons?.[r.id]||{},explained=sum<0?['tip','near','other'].reduce((a,k)=>a+(Number(reason[k])||0),0):0;return {done,total:values.length,sum,explained,rest:sum+explained,ready:roundScored(r)&&done===values.length,scored:roundScored(r)}}
export function personalBestUpdates(s,r){return r.attendees.flatMap(id=>{const score=total(r.scores[id]),prior=s.rounds.filter(x=>x.id!==r.id&&(x.date<r.date||x.date===r.date&&x.seq<r.seq)&&x.attendees.includes(id)).map(x=>total(x.scores[id])).filter(x=>x!==null);if(score===null||!prior.length)return [];const previous=Math.min(...prior);return score<previous?[{id,previous,score}]:[]})}
export const holeData=(r,id)=>r?.scores[id]?.holes?.length===18&&r.scores[id].holes.every(n=>Number.isInteger(n)&&n>0)?{par:r.pars,rel:r.scores[id].holes.map((n,i)=>n-r.pars[i])}:null;
const missionText=(text,who)=>{if(!who)return text;let name=names(who),last=name.charCodeAt(name.length-1),withWord=(last-44032)%28?'과':'와';return text.replaceAll('{T}와',name+withWord).replaceAll('{T}',name)};
export const missionKind=d=>d.team?'조':!d.who?'개인':d.id.startsWith('vs')?'경쟁':d.id.startsWith('duo')?'협동':'응원';
const teamsOf=(r,id)=>{const a=r.teams?.a||[],b=r.teams?.b||[];return a.includes(id)?[a,b]:b.includes(id)?[b,a]:[[],[]]};
function teamRecord(r,id){const [mine,other]=teamsOf(r,id),h=Object.fromEntries([...mine,...other].map(m=>[m,holeData(r,m)]));return {id,mine,other,h,targets:r.targets||{},rank:r.result?.standings?.find(x=>x.id===id)?.rank??null,ready:mine.length===4&&other.length===4&&Object.values(h).every(Boolean)}}
export function missionResults(s,r,id){
 const rec=s.missionDraws?.[r.id]?.[id];if(!rec)return [];
 return rec.slots.map(slot=>{let def=MISSION_BY_ID[slot.id],h=holeData(r,id),o=slot.who?holeData(r,slot.who):null,ready=!!h&&(!slot.who||!!o),result=null;
 if(def.team){const t=teamRecord(r,id);ready=def.final?t.rank!==null:t.ready;if(ready)result=def.judge(t,slot)}else if(ready)result=def.judge(h,o,slot);
 return {...slot,title:missionText(def.title?.(slot)??def.text,slot.who),how:def.how,kind:missionKind(def),ready,ok:result?.ok??null,got:missionText(result?.got||(def.final&&h?'결과 확정을 기다립니다.':def.team?'8명의 18홀 기록을 기다립니다.':'18홀 기록을 기다립니다.'),slot.who)};});
}
export function specialPoints(r,id){let h=holeData(r,id);if(!h||!r.attendees.includes(id))return [];return SPECIAL_MISSION_DEFS.map(m=>({...m,count:m.count(h)})).filter(m=>m.count>0).map(m=>({id:m.id,text:m.text,points:m.count*m.pts,count:m.count}))}
// 페어 매치: 직전 차수 순위로 1+8위, 2+7위, 3+6위, 4+5위가 한 팀. 목표 대비 타수의 합이 가장 낮은 팀이 우승(동점이면 공동 우승).
export const PAIR_POINTS=3,PAIR_FROM=4;
export function pairUp(standings){const ids=[...standings].sort((a,b)=>a.rank-b.rank).map(x=>x.id??x.member_id);if(ids.length!==8||new Set(ids).size!==8)throw Error('직전 차수 8명의 순위가 필요합니다.');return [0,1,2,3].map(i=>[ids[i],ids[7-i]])}
export function pairResults(s,r){
 const ev=s.pairEvents?.[r.id];if(!ev?.active)return null;
 const teams=ev.pairs.map((ids,i)=>{const members=ids.map((id,n)=>{const score=r.scores[id]?total(r.scores[id]):null,target=r.targets?.[id];return {id,rank:n?8-i:i+1,score,target,net:score===null||!target?null:score-target}});return {members,sum:members.some(m=>m.net===null)?null:members[0].net+members[1].net}});
 const ready=teams.every(t=>t.sum!==null),best=ready?Math.min(...teams.map(t=>t.sum)):null;
 for(const t of teams)t.win=ready&&t.sum===best;
 return {teams,ready,best,winners:teams.filter(t=>t.win).flatMap(t=>t.members.map(m=>m.id))};
}
export function missionWallet(s,id,season=null){let gained=0,spent=0,successes=0;for(let r of s.rounds){if(season&&r.season!==season)continue;let rec=s.missionDraws?.[r.id]?.[id];for(let m of missionResults(s,r,id))if(m.ok){gained+=m.lv;successes++}gained+=specialPoints(r,id).reduce((a,m)=>a+m.points,0);if(pairResults(s,r)?.winners.includes(id))gained+=PAIR_POINTS;if(rec?.redrawn)spent+=2;spent+=5*(s.mulliganUses?.[r.id]?.includes(id)?1:0)}return {gained,spent,points:Math.max(0,gained-spent),tickets:Math.floor(Math.max(0,gained-spent)/5),successes}}
const randomPick=list=>{if(!list.length)throw Error('미션 후보가 없습니다.');let n=crypto.getRandomValues(new Uint32Array(1))[0]/4294967296,total=list.reduce((a,x)=>a+(x.w||1),0),sum=0;return list.find(x=>(sum+=x.w||1)>n*total)||list.at(-1)};
// 실력 기준: 확정된 최근 5경기까지의 평균(기록이 하나만 있어도 사용). 시즌이 바뀌어도 이어진다.
function baselines(s,r){
 const prior=s.rounds.filter(x=>x.result&&x.seq<r.seq).sort((a,b)=>a.seq-b.seq),mean=list=>list.reduce((a,b)=>a+b,0)/list.length;
 return Object.fromEntries(IDS.map(m=>{const rr=prior.filter(x=>x.attendees.includes(m)&&total(x.scores[m])!==null).slice(-5);if(!rr.length)return [m,null];
 const hs=rr.map(x=>holeData(x,m)).filter(Boolean),count=pred=>hs.length?mean(hs.map(h=>h.rel.filter(pred).length)):null;
 return [m,{games:rr.length,gross:mean(rr.map(x=>total(x.scores[m]))),par:count(v=>v<=0),dbl:count(v=>v>=2),tri:count(v=>v>=3)}]}));
}
// 별 보정: 타수 차가 4타 이상이면 한 단계, 12타 이상이면 두 단계. 별과 목표 숫자는 받는 순간 기록에 고정된다.
const starStep=x=>Math.sign(x)*(Math.abs(x)>=12?2:Math.abs(x)>=4?1:0),starOf=(lv,x)=>Math.max(1,Math.min(3,lv+starStep(x)));
// 보정한 별이 ★1~★3을 벗어나면 그 사람에게 너무 쉽거나 어려운 미션이라 드물게 나온다.
const rare=(lv,x)=>{const n=lv+starStep(x);return n<1||n>3?.25:1};
const TEAM_SHARE=1/3; // 둘째 미션이 조 미션일 비율
function candidates(s,r,id){
 const base=baselines(s,r),skill=Object.fromEntries(IDS.map(m=>[m,base[m]?Math.floor(base[m].gross):null])),valid=IDS.filter(m=>skill[m]!==null),avg=valid.length?valid.reduce((a,m)=>a+skill[m],0)/valid.length:null;
 const out=MISSION_DEFS.filter(d=>!d.team).flatMap(def=>(def.who?r.attendees.filter(m=>m!==id):[null]).flatMap(who=>{
 if(def.average&&(base[id]?.games||0)<5)return [];let lv=def.lv,w=def.w,extra=def.average?{avg:skill[id]}:{};
 if(def.goal){if(!base[id]||!base[who||id])return [];extra=def.goal(base[who||id],base[id]);if(!extra)return [];}
 if(!def.fair&&avg!==null&&skill[id]!==null&&(!who||skill[who]!==null)){const x=!who?(skill[id]-avg)*2:def.id.startsWith('vs')?skill[id]-skill[who]:def.id.startsWith('duo')?((skill[id]+skill[who])/2-avg)*2:(skill[who]-avg)*2;w*=rare(lv,x);lv=starOf(lv,x)}
 return [{id:def.id,who,lv,w,...extra}]}));
 const [mine,other]=teamsOf(r,id);if(mine.length!==4||other.length!==4)return out;
 const last=s.rounds.filter(x=>x.result?.standings?.length&&x.seq<r.seq).sort((a,b)=>a.seq-b.seq).at(-1),ctx={id,mine,other,base,skill,seq:r.seq,lastRank:last?.result.standings.find(x=>x.id===id)?.rank??null};
 const teams=MISSION_DEFS.filter(d=>d.team).flatMap(def=>{const extra=def.goal?def.goal(ctx):{};if(!extra)return [];const x=def.edge&&valid.length===IDS.length?def.edge(ctx):0;return [{id:def.id,who:null,team:true,lv:starOf(def.lv,x),w:def.w*rare(def.lv,x),...extra}]});
 const sum=list=>list.reduce((n,x)=>n+x.w,0),scale=sum(out.filter(x=>x.who))*TEAM_SHARE/(1-TEAM_SHARE)/sum(teams);
 return [...out,...teams.map(x=>({...x,w:x.w*scale}))];
}
const second=x=>!!(x.who||x.team);
export function drawMissions(s,r,id){let choices=candidates(s,r,id),pairs=choices.filter(second).flatMap(b=>choices.filter(a=>!second(a)&&a.lv+b.lv>=3&&a.lv+b.lv<=4).map(a=>({a,b,w:a.w*b.w})));let pair=randomPick(pairs);return {at:new Date().toISOString(),slots:[pair.a,pair.b],redrawn:false}}
export function redrawMission(s,r,id,index){let rec=s.missionDraws?.[r.id]?.[id];if(!rec||rec.redrawn)throw Error('다시 뽑기는 라운드당 한 번 가능합니다.');if(missionWallet(s,id).points<2)throw Error('다시 뽑기에는 포인트 2점이 필요합니다.');if(![0,1].includes(index))throw Error('다시 뽑을 미션을 선택해 주세요.');let keep=rec.slots[1-index],old=rec.slots[index],options=candidates(s,r,id).filter(c=>second(c)===second(old)&&c.id!==old.id&&c.lv+keep.lv>=3&&c.lv+keep.lv<=4);rec.slots[index]=randomPick(options);rec.redrawn=true;rec.redrawnAt=new Date().toISOString();}
export function seasonTitles(s){return badgeTitleHolders(s).map(t=>({title:t.title,ids:t.holders,icon:t.icon}))}
export function badgeCollection(s,id){return collectClubBadges(s,id)}
export function computeSeasonAwards(s){
 if(!complete(s).length)throw Error('확정된 라운드가 필요합니다.');if(rounds(s).some(r=>!r.result))throw Error('모든 라운드를 먼저 확정해 주세요.');if(rounds(s).some(r=>r.attendees.some(id=>!roundMoney(s,r,id).settled)))throw Error('시즌 참석자 전원의 정산 입력을 마무리해 주세요.');
 const players=IDS.map(id=>{let p=stats(s,id),rr=complete(s).filter(r=>r.attendees.includes(id)),m=moneySummary(s,id);return {id,...p,mission:missionWallet(s,id,s.season).gained,donation:m.donate,lost:-m.stroke,peak:p.n>=2?Math.round((p.average-p.best)*100)/100:null}}).filter(p=>p.n);
 const awards=[],add=(title,key,low,unit)=>{let eligible=players.filter(p=>p[key]!==null&&(low||p[key]>0)),value=eligible.length?(low?Math.min:Math.max)(...eligible.map(p=>p[key])):null;awards.push({title,winners:eligible.filter(p=>p[key]===value).map(p=>p.id),value:value===null?'해당 기록 없음':(Number.isInteger(value)?value:value.toFixed(1))+unit})};
 add('평균 타수상','average',true,'타');add('라베상','best',true,'타');add('버디왕','birdie',false,'개');add('미션왕','mission',false,'점');add('인생경기상','peak',false,'타 개선');add('헌신왕','donation',false,'원');add('기부왕','lost',false,'원');
 const rankScores=players.map(p=>({...p,points:rrFor(p.id).reduce((n,r)=>n+8-(r.result.standings?.find(x=>x.id===p.id)?.rank||8),0),firsts:rrFor(p.id).filter(r=>r.result.standings?.find(x=>x.id===p.id)?.rank===1).length}));
 function rrFor(id){return complete(s).filter(r=>r.attendees.includes(id))}
 const bestFirsts=Math.max(0,...rankScores.map(p=>p.firsts));awards.push({title:'불사조왕',winners:rankScores.filter(p=>bestFirsts>0&&p.firsts===bestFirsts).map(p=>p.id),value:bestFirsts?'불사조 '+bestFirsts+'회':'해당 기록 없음'});
 const cmp=(a,b)=>b.points-a.points||b.firsts-a.firsts||Math.round(a.average*100)-Math.round(b.average*100),ranked=rankScores.slice().sort(cmp);awards.push({title:'올해의 골퍼',winners:ranked[0]?.points>0?ranked.filter(p=>cmp(p,ranked[0])===0).map(p=>p.id):[],value:ranked.length?'계급 점수 '+ranked[0].points+'점':'해당 기록 없음'});
 const merit=s.merit?.[s.season];awards.push({title:'공로상',winners:merit?.member?[merit.member]:[],value:merit?.note||'관리자 지정 전'});

 return {season:s.season,at:new Date().toISOString(),awards};
}

export function applyMoneyField(s,d){
 const r=s.rounds.find(r=>r.id===d.id);if(!r||!r.attendees.includes(d.member))throw Error('참석자 이름을 확인해 주세요.');if(s.awards.some(a=>a.season===r.season))throw Error('시상 발표를 취소한 뒤 정산을 수정해 주세요.');
 if(!['start','end','donate'].includes(d.key))throw Error('금액 항목을 확인해 주세요.');const valid=Number.isInteger(d.value)&&d.value>=0&&d.value<=1e9;if(!valid&&!(d.key!=='donate'&&d.value===null))throw Error('0원 이상의 금액을 입력해 주세요.');s.roundMoney??={};s.roundMoney[r.id]??={};const old=s.roundMoney[r.id][d.member]||{},current=old[d.key]??(d.key==='donate'?0:null);
 if(d.expected!==current)throw Object.assign(Error('다른 기기에서 같은 금액을 수정했습니다. 최신 금액을 확인해 주세요.'),{status:409});s.roundMoney[r.id][d.member]={...old,[d.key]:d.value,at:new Date().toISOString()};return s.roundMoney[r.id][d.member];
}
