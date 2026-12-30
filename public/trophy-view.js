import {MEMBERS,names,total,rounds} from './legacy/league.js';
import {achievementArt} from './legacy/achievement-art.js';
export const TROPHIES=[
 {title:'올해의 골퍼',rule:'8개 계급의 점수 합(1위 7점~8위 0점) · 동점은 불사조 횟수, 낮은 시즌 평균 순'},
 {title:'불사조왕',rule:'시즌 불사조 계급을 가장 많이 달성한 멤버'},
 {title:'평균 타수상',rule:'시즌 평균 타수가 가장 낮은 멤버'},
 {title:'라베상',rule:'시즌 한 라운드 최저타를 기록한 멤버'},
 {title:'버디왕',rule:'시즌 버디를 가장 많이 기록한 멤버'},
 {title:'미션왕',rule:'시즌 미션 포인트를 가장 많이 획득한 멤버'},
 {title:'인생경기상',rule:'시즌 평균보다 가장 낮은 베스트 스코어를 기록한 멤버 · 2경기 이상'},
 {title:'헌신왕',rule:'시즌 찬조 금액이 가장 많은 멤버'},
 {title:'기부왕',rule:'시즌 타수정산 손실 금액이 가장 많은 멤버'},
 {title:'공로상',rule:'모임에 기여한 멤버를 관리자가 지정'}
];
export function trophySeason(club,selected){return club.seasons.includes(selected)?selected:club.season}
export function renderTrophies(c){
 const {club,me,e,btn,admin}=c,season=trophySeason(club,c.trophySeason),person=MEMBERS.some(m=>m.id===c.trophyPerson)?c.trophyPerson:me,s={...club,season},award=club.awards.find(a=>a.season===season),rr=rounds(s),ready=rr.length>0&&rr.every(r=>r.result&&r.attendees.every(id=>s.roundMoney[r.id]?.[id]?.start!=null&&s.roundMoney[r.id]?.[id]?.end!=null)),scores=rr.filter(r=>r.result).map(r=>total(r.scores[person])).filter(v=>v!==null),count=id=>(award?.awards||[]).filter(a=>a.winners.includes(id)).length,merit=club.merit[season];
 return `<div class="jt-screen jt-trophy-page"><div class="tc-bar"><div class="tc-years" role="tablist" aria-label="트로피 시즌">${club.seasons.map(y=>`<button type="button" role="tab" aria-selected="${y===season}" data-act="trophy-season" data-id="${e(y)}" class="${y===season?'on':''}">${e(y)}</button>`).join('')}</div>${award?btn('시상식 다시 보기','ceremony','','tc-replay'):''}</div><div class="bdg-people">${MEMBERS.map(m=>`<button type="button" class="bdg-person ${person===m.id?'on':''}" data-act="trophy-person" data-id="${m.id}" aria-pressed="${person===m.id}"><span class="bdg-pname">${m.name}</span><span class="bdg-pcount">수상 ${count(m.id)}</span></button>`).join('')}</div>${award?`<section class="bdg-card tc-stats">${[['평균',scores.length?(scores.reduce((n,v)=>n+v,0)/scores.length).toFixed(1):'—'],['베스트',scores.length?Math.min(...scores):'—'],['수상',count(person)+'개'],['참가',scores.length+'회']].map(([k,v])=>`<div class="tc-stat"><span class="k">${k}</span><b class="v">${v}</b></div>`).join('')}</section>`:`<section class="tc-wait"><div class="tc-wait-t">${e(season)} 시즌 시상식</div><p class="tc-wait-s">시즌 라운드와 정산을 마치면 신성호님이 시상을 발표합니다.</p></section>`}<div class="tc-grid">${TROPHIES.map(def=>{const a=award?.awards.find(a=>a.title===def.title),got=a?.winners.includes(person);return `<button type="button" class="tc-cell ${got?'got':'no'}" data-act="trophy-detail" data-id="${e(def.title)}"><span class="tc-cell-h"><span class="tc-ico">${achievementArt('trophy',def.title)}</span><span>${def.title}</span></span><span class="tc-cell-n">${got?e(a.value):a?.winners.length?'수상자 '+a.winners.map(names).join(' · '):award?'해당 없음':'발표 전'}</span></button>`}).join('')}</div><p class="bdg-foot">획득한 상은 금색으로 표시합니다. 동률은 공동 수상하며 지난 시즌 기록은 시즌 버튼으로 볼 수 있습니다.</p>${admin?`<section class="msn-card trophy-operations"><h2>시즌 시상</h2>${award?btn('발표 취소','awards-cancel'):`<form data-form="merit"><input type="hidden" name="season" value="${e(season)}"><label>공로상 수상자<select name="member" required><option value="">이름 선택</option>${MEMBERS.map(m=>`<option value="${m.id}" ${merit?.member===m.id?'selected':''}>${m.name}</option>`).join('')}</select></label><label>공로 내용<input name="note" maxlength="300" value="${e(merit?.note||'')}"></label><button class="btn">공로상 저장</button></form>${btn('시즌 시상 발표','awards-publish',ready?'':'disabled','primary')}${!ready?'<p class="hint">이 시즌의 모든 라운드와 8명 정산을 확정한 뒤 발표할 수 있습니다.</p>':''}`}</section>`:''}</div>`;
}
export function renderTrophyDetail(c,title){
 const def=TROPHIES.find(t=>t.title===title);if(!def)return '';
 const season=trophySeason(c.club,c.trophySeason),award=c.club.awards.find(a=>a.season===season)?.awards.find(a=>a.title===title);
 return `<div class="jt-screen trophy-detail"><span class="trophy-detail-art">${achievementArt('trophy',title)}</span><h3>${title}</h3><p>${c.e(def.rule)}</p><strong>${award?.winners.length?award.winners.map(names).join(' · '):award?'해당 기록 없음':'발표 전'}</strong><p class="hint">${c.e(award?.value||season+' 시즌 시상을 기다리고 있습니다.')}</p></div>`;
}
export function renderCeremony(c,index=0){
 const season=trophySeason(c.club,c.trophySeason),award=c.club.awards.find(a=>a.season===season),slides=award?.awards.filter(a=>a.winners.length)||[],slide=slides[index-1];
 if(!award)return '<p>발표된 시상이 없습니다.</p>';
 return `<div class="ceremony"><span class="ceremony-season">${c.e(season)} SEASON</span>${index===0?`<span class="ceremony-art">${achievementArt('trophy','평균 타수상')}</span><h3>에잇버디 시즌 시상식</h3><p>우리 여덟이 함께 쌓아 온 기록</p>${c.btn('시상식 입장','ceremony-next')}`:slide?`<span class="ceremony-art">${achievementArt('trophy',slide.title)}</span><h3>${slide.title}</h3><strong>${slide.winners.map(names).join(' · ')}</strong><p>${c.e(slide.value)}</p><small>${index} / ${slides.length}</small>${c.btn(index===slides.length?'시상식 마무리':'다음 부문','ceremony-next')}`:`<h3>모두 수고하셨습니다!</h3><p>다음 시즌에도 함께해요.</p>${c.btn('트로피 보기','close')}`}</div>`;
}
