import {MEMBERS,IDS,names,rounds,complete,groups,total,stats,holes} from './league.js';
import {missionWallet,missionResults,missionKind,MISSION_DEFS,SPECIAL_MISSION_DEFS,badgeCollection,moneySummary,fundBalance} from './club-features.js';
import {achievementArt} from './achievement-art.js';

const hallTabs=[['badges','뱃지'],['awards','트로피']];
export {hallTabs};

export function renderCompactHome(c){
 const {club:s,me,e,icon,btn,avatar,sh,date,weather}=c,next=rounds(s).find(r=>!r.result),g=groups(s),my=stats(s,me),done=complete(s);
 const team=(key,ids)=>`<section class="home-team ${key}"><header>${icon(key==='a'?'crown':'sprout',18)}<h2>${key==='a'?'어벤져스조':'어쩌냐조'}</h2><span>4명</span></header>${ids.map(id=>`<div class="home-team-member">${avatar(id,true)}<span>${names(id)}${id===me?'<i class="me-tag">나</i>':''}</span><small>${stats(s,id).average===null?'기록 대기':Math.round(stats(s,id).average)+'타'}</small></div>`).join('')}<footer>${key==='a'?'3·4위 강등':'1·2위 승격'}</footer></section>`;
 return `<div class="home-greeting"><div><h1>${names(me)}님, 반갑습니다.</h1><span>${e(s.season)} 시즌 · 우리 여덟의 골프리그</span></div>${btn('리그 안내','rules','','sm')}</div><section class="next-round-compact"><span class="next-round-icon">${icon('flag',26)}</span><div><small>${next?next.seq+'차 · 다음 라운드':'에잇버디 리그'}</small><h2>${next?e(next.course):'다음 만남을 기다려요'}</h2><p>${next?date(next.date)+' · '+e(next.time)+' · '+next.attendees.length+'명':'라운드를 등록하고 함께 기록해요.'}</p>${next?.lat!=null?`<small class="home-weather">${weather?.high!=null?'예보 '+weather.low+'°~'+weather.high+'° · 강수 '+weather.rain+'%':e(weather?.reason||'날씨 예보 확인 중')}</small>`:''}</div>${next?btn('확인','view-round',`data-id="${next.id}"`,'sm'):btn('일정 등록','schedule','','sm')}</section><div class="home-overview"><div><span>나의 소속</span><strong>${g?.a.includes(me)?'어벤져스':g?.b.includes(me)?'어쩌냐':'선발전 대기'}</strong></div><div><span>나의 최저타</span><strong>${my.best===null?'—':my.best+'<small>타</small>'}</strong></div><div><span>나의 뱃지</span><strong>${badgeCollection(s,me).flatMap(g=>g.items).filter(b=>b.earned).length}<small>개</small></strong></div></div>${sh('현재 조 편성',`<span class="muted">${g?'최근 확정 결과 기준':'첫 경기 상위 4명 · 어벤져스'}</span>`)}${g?`<div class="home-teams">${team('a',g.a)}${team('b',g.b)}</div>`:`<section class="selection-compact"><p>${icon('crown',18)}첫 경기 실타수 상위 4명은 어벤져스조로!</p><div>${MEMBERS.map(m=>`<div class="home-member-static">${avatar(m.id,true)}${m.name}</div>`).join('')}</div><small>나머지 4명은 어쩌냐조 · 매 경기 2명씩 승강</small></section>`}${renderRecentRound(c)}`;
}


export {renderJtfagMoney as renderCompactMoney,renderJtfagMissions as renderCompactMissions,renderJtfagBadges as renderCompactBadges,renderJtfagBadgeDetail as renderBadgeDetail} from './jtfag-views.js';

export function renderRecentRound(c){
 const {club:s,me,e,icon,btn,date}=c;
 const r=[...rounds(s)].reverse().find(r=>r.result||r.attendees.some(id=>total(r.scores[id])!==null||r.scores[id].holes.some(n=>n!==null)));
 if(!r)return `<section class="home-recent"><header><h2>최근 라운드 요약</h2></header><p class="recent-empty">첫 스코어를 등록하면 8명의 라운드 기록이 여기에 표시됩니다.</p></section>`;
 const order=r.attendees.slice().sort((a,b)=>(total(r.scores[a])??Infinity)-(total(r.scores[b])??Infinity));
 const valid=order.map(id=>total(r.scores[id])).filter(n=>n!==null),best=valid.length?Math.min(...valid):null,birdies=order.reduce((sum,id)=>sum+holes(r,id).birdie,0),mine=r.attendees.includes(me)?total(r.scores[me]):null;
 return `<section class="home-recent"><header><div><h2>최근 라운드 요약</h2><p>${r.seq}차 · ${e(r.course)}</p><small>${date(r.date)} · ${r.result?'결과 확정':'기록 중'}</small></div>${btn('상세 보기','report',`data-id="${r.id}"`,'sm')}</header><div class="recent-metrics"><div><span>라운드 최저</span><b>${best===null?'—':best+'타'}</b></div><div><span>전체 버디</span><b>${birdies}개</b></div><div><span>내 스코어</span><b>${mine===null?(r.attendees.includes(me)?'입력 대기':'불참'):mine+'타'}</b></div></div><table class="recent-table"><thead><tr><th>이름</th><th>합계</th><th>버디</th><th>파</th><th>승강</th></tr></thead><tbody>${order.map(id=>{const h=holes(r,id),move=r.result?.standings.find(p=>p.id===id)?.move;return `<tr class="${id===me?'is-me':''}"><th scope="row">${names(id)}${id===me?'<small>나</small>':''}</th><td><b>${total(r.scores[id])??'—'}</b></td><td>${h.count?h.birdie:'—'}</td><td>${h.count?h.par:'—'}</td><td><span class="recent-move ${move==='승격'?'up':move==='강등'?'down':''}">${move||'대기'}</span></td></tr>`}).join('')}</tbody></table><p class="recent-footnote">버디·파는 입력된 홀 기록 기준입니다.</p></section>`;
}
