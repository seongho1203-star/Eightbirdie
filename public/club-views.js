import {MEMBERS,names,rounds} from './league.js';
import {roundMoney} from './club-features.js';
import {renderJtfagMoney,renderJtfagMissions,renderJtfagBadges,badgeTabs} from './jtfag-views.js';
import {achievementArt} from './achievement-art.js';
export const renderMoney=renderJtfagMoney;
export const renderMissions=renderJtfagMissions;
const trophyTitles=['평균 타수상','라베상','버디왕','미션왕','인생경기상','헌신왕','기부왕','공로상'];
export function renderHall(c){
 if(c.sub!=='awards')return renderJtfagBadges(c);
 const {club:s,admin,e,btn,sel,icon}=c,award=s.awards.find(a=>a.season===s.season),rr=rounds(s),ready=rr.length>0&&rr.every(r=>r.result&&r.attendees.every(id=>roundMoney(s,r,id).settled)),merit=s.merit?.[s.season];
 let html=`<div class="jt-screen jt-trophy-page">${badgeTabs(c)}<section class="jt-trophy-heading"><span>${s.season} SEASON</span><h1>${award?'시즌의 주인공':'우리의 시즌 트로피'}</h1><p>${award?'한 시즌 함께 쌓아 온 기록입니다.':'모든 라운드와 정산을 마치면 신성호님이 발표합니다.'}</p>${admin&&!award?btn('시즌 시상 발표','confirm',`data-action="awards.publish" data-text="시즌 기록으로 8개 부문의 수상자를 발표합니다. 동률은 공동 수상입니다." ${ready?'':'disabled'}`,'primary'):''}</section><div class="jt-trophy-grid">${(award?award.awards.filter(a=>trophyTitles.includes(a.title)):trophyTitles.map(title=>({title,winners:[],value:'발표 전'}))).map(a=>`<article class="jt-trophy ${award?'announced':'waiting'}">${achievementArt('trophy',a.title)||icon('trophy',54)}<h2>${e(a.title)}</h2><strong>${a.winners.length?a.winners.map(names).join(' · '):award?'해당 없음':'발표 전'}</strong><p>${e(a.value)}</p></article>`).join('')}</div>`;
 if(admin&&!award)html+=`<section class="msn-card"><form data-form="merit"><div class="msn-head"><span>공로상 지정</span></div><div class="form-grid"><label class="field"><span>수상자</span>${sel('member',merit?.member||'',[['','이름 선택'],...MEMBERS.map(m=>[m.id,m.name])],'required')}</label><label class="field"><span>수상 사유</span><input name="note" maxlength="300" value="${e(merit?.note||'')}"></label></div><button class="btn" type="submit">공로상 저장</button></form></section>`;
 if(admin&&award)html+=btn('발표 취소','confirm',`data-action="awards.cancel" data-id="${e(s.season)}" data-text="시상 발표를 취소하고 기록을 다시 수정할 수 있게 합니다."`,'sm');
 return html+'</div>';
}
