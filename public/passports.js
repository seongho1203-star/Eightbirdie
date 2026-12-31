// 스탬프 자료. 방문 횟수·최고 타수는 저장하지 않고 라운드 기록에서 매번 계산한다. 서버도 이 파일의 검사 규칙을 쓴다.
import {MEMBERS} from './legacy/league.js';
export const COUNTRY=Object.freeze({KR:'한국',JP:'일본',OTHER:'기타 해외'});
export const COUNTRY_TAG=Object.freeze({JP:'JAPAN',OTHER:'OVERSEAS'});
const ALIAS={'골프존카운티무등산':'무등산','함평다이너스티':'함평엘리체','사우스케이프':'사우스케이프오너스클럽'};
const SUFFIX=/(CC|GC|컨트리클럽|골프클럽|골프장|골프앤리조트|골프리조트|골프링크스|골프클럽스)$/i;
const bare=name=>String(name||'').replace(/\s*\([^()]*\)\s*$/,'').trim();
export function stampKey(name){const k=bare(name).replace(/\s+/g,'').replace(SUFFIX,'').toLowerCase();return Object.hasOwn(ALIAS,k)?ALIAS[k]:k;}
export const koreanToday=(now=Date.now())=>new Date(now+9*36e5).toISOString().slice(0,10);
const validDate=v=>/^\d{4}-\d{2}-\d{2}$/.test(v)&&+v.slice(0,4)>=1950&&Number.isFinite(Date.parse(v+'T12:00:00Z'))&&new Date(v+'T12:00:00Z').toISOString().slice(0,10)===v;
export function pastVisits(state){return Object.values(state.features||{}).filter(x=>x.kind==='passport-past'&&!x.deleted).sort((a,b)=>(a.date||'').localeCompare(b.date||'')||a.id.localeCompare(b.id));}
export function validatePastVisit(data,state,today=koreanToday()){
 const name=typeof data.name==='string'?data.name.trim():'',given=typeof data.ko==='string'?data.ko.trim():'',date=typeof data.date==='string'?data.date:'',country=data.country;
 if(!name||name.length>40||!stampKey(name))throw Error('골프장 이름을 40자 이하로 입력해 주세요.');
 if(given.length>40)throw Error('한글 이름은 40자 이하로 입력해 주세요.');
 if(!Object.hasOwn(COUNTRY,country))throw Error('국가를 선택해 주세요.');
 if(date&&(!validDate(date)||date>today))throw Error('방문일은 오늘 이전 날짜로 선택해 주세요.');
 if(pastVisits(state).some(x=>stampKey(x.name)===stampKey(name)&&(x.date||'')===date))throw Error('같은 날짜의 같은 골프장이 이미 등록되어 있습니다.');
 return {name,ko:/[가-힣]/.test(name)?'':given,date,country};
}
export function passportData(state,strokes){
 const groups=new Map();let rounds=0;const add=(key,name,country,visit)=>{if(!groups.has(key))groups.set(key,{key,name,country,ko:'',visits:[],best:{}});const g=groups.get(key);g.visits.push(visit);return g;};
 for(const r of [...state.rounds].sort((a,b)=>a.seq-b.seq)){
  const scores=Object.fromEntries(r.participants.map(p=>[p.member_id,strokes(state,r,p.member_id)]));
  if(!r.participants.length||Object.values(scores).some(v=>v===null||v===undefined))continue;
  const key=stampKey(r.course);if(!key)continue;rounds++;const plan=state.schedule?.[r.id]||{};
  const g=add(key,bare(r.course),'KR',{round:r.seq,date:r.played_on,sub:[plan.out_course,plan.in_course].filter(Boolean).join('-'),scores});
  for(const m of MEMBERS)if(Number.isFinite(scores[m.id]))g.best[m.id]=Math.min(g.best[m.id]??Infinity,scores[m.id]);
 }
 for(const p of pastVisits(state)){const g=add(stampKey(p.name),bare(p.name),p.country,{round:null,id:p.id,date:p.date||'',sub:'',scores:{},revision:p.revision});if(p.ko&&!g.ko)g.ko=p.ko;}
 const last=g=>g.visits.reduce((m,v)=>v.date>m?v.date:m,''),lastRound=g=>Math.max(0,...g.visits.map(v=>v.round||0));
 for(const g of groups.values())g.visits.sort((a,b)=>(a.round?1:0)-(b.round?1:0)||(a.round||0)-(b.round||0)||a.date.localeCompare(b.date));
 return {rounds,groups:[...groups.values()].sort((a,b)=>lastRound(b)-lastRound(a)||last(b).localeCompare(last(a)))};
}
// 아직 가 보지 않은 골프장의 예정 라운드. 예정만으로는 도장을 찍지 않는다.
export function upcomingClubs(plans,groups,today=koreanToday()){
 const seen=new Set(groups.map(g=>g.key)),out=[];
 for(const p of [...plans].sort((a,b)=>a.date.localeCompare(b.date))){const key=stampKey(p.course);if(!key||p.date<today||seen.has(key))continue;seen.add(key);out.push({name:p.course,date:p.date});}
 return out;
}
