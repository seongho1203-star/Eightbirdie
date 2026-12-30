import {IDS,names,total,compare} from './league.js';
import {holeData,missionResults,missionWallet,moneySummary} from './club-features.js';
import {BADGE_GROUPS} from './badge-pool.js';

const sum=a=>a.reduce((n,v)=>n+v,0);
const ordered=s=>s.rounds.slice().sort((a,b)=>(a.date||a.season).localeCompare(b.date||b.season)||a.seq-b.seq);
const played=(s,id,season=null)=>ordered(s).filter(r=>(!season||r.season===season)&&r.attendees.includes(id)&&total(r.scores[id])!==null);
const run=(values,pred)=>{let n=0,b=0;for(const v of values){n=pred(v)?n+1:0;b=Math.max(n,b)}return b};
const audi=h=>{let n=0,c=0;for(const v of h.rel){n=v===0?n+1:0;if(n===4)c++}return c};
const count=(h,pred)=>h.rel.filter((v,i)=>pred(v,i,h)).length;
const roundKey=r=>({round:r.seq,roundId:r.id,season:r.season,date:r.date});
// 그 라운드의 우리 조. 조 정보가 없는 기록은 올클리어로 세지 않는다.
const teamOf=(r,id)=>Object.values(r.teams||r.result?.after||{}).find(team=>Array.isArray(team)&&team.includes(id));
const missionAll=(s,r,id,ok)=>{const m=missionResults(s,r,id);return m.length===2&&m.every(x=>x.ok===ok)};

function titleStates(s){
 const ids=IDS,season=s.season,ss=Object.fromEntries(ids.map(id=>{const rr=played(s,id,season),all=played(s,id),ts=rr.map(r=>total(r.scores[id])),hh=rr.map(r=>holeData(r,id)).filter(Boolean);return [id,{rr,all,ts,hh,avg:ts.length?sum(ts)/ts.length:null,best:all.length?Math.min(...all.map(r=>total(r.scores[id]))):null,birdie:hh.reduce((n,h)=>n+count(h,v=>v===-1),0),par:hh.reduce((n,h)=>n+count(h,v=>v===0),0),onion:hh.reduce((n,h)=>n+count(h,(v,i)=>h.par[i]+v>=h.par[i]*2),0)}]}));
 const holders={},metrics={},lead=(key,low=false,minimum=null)=>{const eligible=ids.filter(id=>ss[id][key]!==null&&(minimum===null?true:ss[id][key]>minimum));if(!eligible.length)return [];const best=(low?Math.min:Math.max)(...eligible.map(id=>ss[id][key]));return eligible.filter(id=>ss[id][key]===best)};
 holders.avg1=lead('avg',true);holders.best=lead('best',true);holders.birdie1=lead('birdie',false,0);holders.par1=lead('par',false,0);holders.bombSquad=lead('onion',false,0);
 for(const par of [3,4,5]){const values=ids.map(id=>{const rel=ss[id].hh.flatMap(h=>h.rel.filter((v,i)=>h.par[i]===par));return {id,n:rel.length,avg:rel.length?sum(rel)/rel.length:0}}).filter(x=>x.n>=6);const best=values.length>=2?Math.min(...values.map(x=>x.avg)):null;holders['par'+par]=best===null?[]:values.filter(x=>x.avg===best).map(x=>x.id)}
 holders.uptrend=[];holders.downtrend=[];
 for(const id of ids){const ts=ss[id].all.map(r=>total(r.scores[id])),a=ts.at(-3),b=ts.at(-2),c=ts.at(-1);if(ts.length>=3){if(a>b&&b>c)holders.uptrend.push(id);if(a<b&&b<c)holders.downtrend.push(id)}else if(ts.length===2){if(b>c+2)holders.uptrend.push(id);if(b<c-2)holders.downtrend.push(id)}}
 const upset=Object.fromEntries(ids.map(id=>[id,0])),sr=ordered(s).filter(r=>r.season===season&&r.result);for(let i=1;i<sr.length;i++){const prev=sr[i-1].result.standings||[],now=sr[i].result.standings||[];for(const id of ids){const myPrev=prev.find(p=>p.id===id)?.rank,myNow=now.find(p=>p.id===id)?.rank;if(myPrev===undefined||myNow===undefined)continue;for(const other of ids)if(other!==id&&prev.find(p=>p.id===other)?.rank<myPrev&&now.find(p=>p.id===other)?.rank>myNow)upset[id]++;}}const upsetBest=Math.max(0,...Object.values(upset));holders.upset=ids.filter(id=>upsetBest>0&&upset[id]===upsetBest);
 const seasonRounds=ordered(s).filter(r=>r.season===season),latest=seasonRounds.findLastIndex(r=>ids.every(id=>r.attendees.includes(id)&&total(r.scores[id])!==null));holders.rebound=[];
 if(latest>0){const r=seasonRounds[latest],p=seasonRounds[latest-1],d=ids.map(id=>({id,n:total(p.scores[id])===null?null:total(p.scores[id])-total(r.scores[id])})),best=Math.max(0,...d.map(x=>x.n||0));holders.rebound=d.filter(x=>best>0&&x.n===best).map(x=>x.id);d.forEach(x=>metrics['rebound:'+x.id]=x.n===null?'비교 기록 없음':x.n>0?x.n+'타 줄임':x.n<0?-x.n+'타 늘림':'변동 없음')}
 const fluct=ids.map(id=>({id,n:ss[id].ts.length>=2?Math.max(...ss[id].ts)-Math.min(...ss[id].ts):0})).sort((a,b)=>b.n-a.n);holders.swing=fluct[0]?.n>=6?[fluct[0].id]:[];
 const pairs=[];ids.forEach((a,i)=>ids.slice(i+1).forEach(b=>{let w=0,l=0,t=0;for(const r of seasonRounds){if(!r.attendees.includes(a)||!r.attendees.includes(b))continue;const x=total(r.scores[a]),y=total(r.scores[b]);if(x===null||y===null)continue;if(x<y)w++;else if(x>y)l++;else t++}const n=w+l+t;if(n>=4)pairs.push({a,b,w,l,t,gap:Math.abs(w-l)/n})}));const gap=pairs.length?Math.min(...pairs.map(p=>p.gap)):null;holders.rival=[...new Set(pairs.filter(p=>p.gap===gap).flatMap(p=>[p.a,p.b]))];
 const money=ids.map(id=>({id,n:moneySummary(s,id).stroke})).sort((a,b)=>a.n-b.n);holders.donor=money[0]?.n<0?[money[0].id]:[];
 const points=ids.map(id=>({id,n:missionWallet(s,id,season).gained})),best=Math.max(0,...points.map(x=>x.n));holders.mKing=points.filter(x=>best>0&&x.n===best).map(x=>x.id);points.forEach(x=>metrics['mKing:'+x.id]=x.n+'점');
 return {holders,metrics};
}

const lifeChecks={
 firstBirdie:(h,g)=>!!h&&count(h,v=>v===-1)>0,
 multiBirdie:h=>!!h&&count(h,v=>v<0)>=2,
 tripleBirdie:h=>!!h&&count(h,v=>v<0)>=3,
 audiPar:h=>!!h&&run(h.rel,v=>v===0)>=4,
 olympicPar:h=>!!h&&run(h.rel,v=>v===0)>=5,
 backToBack:h=>!!h&&run(h.rel,v=>v<0)>=2,
 birdieRush:h=>!!h&&run(h.rel,v=>v<0)>=3,
 half39:h=>!!h&&[0,9].some(k=>sum(h.par.slice(k,k+9).map((p,i)=>p+h.rel[k+i]))<=39),
 noBogeyHalf:h=>!!h&&[0,9].some(k=>h.rel.slice(k,k+9).every(v=>v<=0)),
 cycleBirdie:h=>!!h&&[3,4,5].every(p=>h.rel.some((v,i)=>h.par[i]===p&&v<0)),
 break89:(h,g)=>g<=89,
 noOnion:h=>!!h&&h.rel.every((v,i)=>h.par[i]+v<h.par[i]*2),
 parTen:h=>!!h&&count(h,v=>v===0)>=10,
 single:(h,g)=>g<=79,
 eagleShot:h=>!!h&&count(h,v=>v<=-2)>0,
 holeInOne:h=>!!h&&count(h,(v,i)=>h.par[i]+v===1)>0,
 club100:(h,g)=>g>=100,
 birdieTax:h=>!!h&&h.rel.some((v,i)=>i>0&&h.rel[i-1]<0&&v>=2),
 coaster:h=>!!h&&Math.abs(sum(h.par.slice(0,9).map((p,i)=>p+h.rel[i]))-sum(h.par.slice(9).map((p,i)=>p+h.rel[i+9])))>=7,
 tripleSet:h=>!!h&&count(h,v=>v>=3)>=3,
 onionHat:h=>!!h&&count(h,(v,i)=>h.par[i]+v>=h.par[i]*2)>=3,
};

export function collectClubBadges(s,id){
 const rr=played(s,id),all=ordered(s),titles=titleStates(s);
 const firstFor=key=>{if(['phoenix1','phoenix2','phoenix3','phoenix5','compost1','compost2'].includes(key)){const target=key.startsWith('phoenix')?1:8,needed=Number(key.at(-1));let n=0;for(const r of rr){n=r.result?.standings?.find(p=>p.id===id)?.rank===target?n+1:0;if(n>=needed)return r;}return null;}if(lifeChecks[key])return rr.find(r=>lifeChecks[key](holeData(r,id),total(r.scores[id])));if(key==='mFirst'||key==='mHard')return all.find(r=>missionResults(s,r,id).some(m=>m.ok&&(key!=='mHard'||m.lv===3)));if(key==='mAll')return all.find(r=>{const team=teamOf(r,id);return !!team&&team.every(g=>missionAll(s,r,g,true))});if(key==='mStreak'||key==='mBreak'){let n=0;for(const r of all){const m=missionResults(s,r,id);if(!m.length||m.some(x=>x.ok===null))continue;n=missionAll(s,r,id,key==='mStreak')?n+1:0;if(n>=3)return r}}return null};
 const increments=(key,r)=>{const h=holeData(r,id);if(key==='phoenixes')return r.result?.standings?.find(p=>p.id===id)?.rank===1?1:0;return key==='mCollect'?missionResults(s,r,id).filter(x=>x.ok).length:!h?0:key==='birdies'?count(h,v=>v===-1):key==='pars'?count(h,v=>v===0):audi(h)};
 return BADGE_GROUPS.map(group=>({id:group.id,title:group.title,sub:group.sub,items:group.items.map(def=>{
  const base={...def,title:def.name,icon:def.icon||'medal',condition:def.cond||def.desc};
  if(def.kind==='title'){const holders=titles.holders[def.id]||[];return {...base,earned:holders.includes(id),holders,tier:def.tier==='tease'?'불명예':'시즌 타이틀',metric:titles.metrics[def.id+':'+id]||'',desc:def.desc,holding:holders.map(names).join(' · ')}}
  if(def.kind==='life'){const first=firstFor(def.id);return {...base,earned:!!first,first:first?roundKey(first):null,tier:({bronze:'브론즈',silver:'실버',gold:'골드',legend:'전설',tease:'불명예'})[def.tier]||'',desc:def.desc}}
  let value=0,level=0,reached=[];for(const r of all){if(!r.attendees.includes(id))continue;value+=increments(def.id,r);while(level<def.steps.length&&value>=def.steps[level]){reached.push(roundKey(r));level++}}const next=def.steps[level]||null;
  return {...base,earned:level>0,value,level,next,reached,first:reached.at(-1)||null,tier:level?['브론즈','실버','골드'][level-1]:'미획득',progress:next?Math.min(100,value/next*100):100,desc:def.desc};
 })}));
}

export function badgeTitleHolders(s){const {holders}=titleStates(s);return BADGE_GROUPS.flatMap(g=>g.items.filter(d=>d.kind==='title').map(d=>({id:d.id,title:d.name,icon:d.icon,holders:holders[d.id]||[]})))}
export {BADGE_GROUPS};
