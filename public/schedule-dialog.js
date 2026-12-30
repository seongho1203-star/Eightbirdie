import {createScheduleDraft,scheduleTimeParts,scheduleDateLabel,daysInMonth,renderScheduleCourseResults,renderScheduleSubCourses} from './round-schedule.js';
import {scheduledRounds,validatePlannedRound} from './schedules.js';
import {GOLF_COURSES} from './course-catalog.js';

export function scheduleClub(state){
 return {rounds:[...state.rounds.map(r=>({date:r.played_on,seq:r.seq,course:r.course,out:state.schedule?.[r.id]?.out_course||'',into:state.schedule?.[r.id]?.in_course||''})),...scheduledRounds(state)]};
}
export function createPlannedScheduleDraft(state,today){
 const after=state.rounds.at(-1)?.played_on||today,draft=createScheduleDraft(scheduleClub(state),null,today>after?today:after);
 return {...draft,reference:today};
}
export function plannedSchedulePayload(draft){
 const parts=draft.subCourse.split('-').map(x=>x.trim());
 if(parts.length>2)throw Error('코스는 전반·후반 순서로 두 개까지 입력해 주세요.');
 return validatePlannedRound({...draft,out:parts[0]||'',into:parts[1]||''});
}
export function renderPlannedScheduleForm({state,draft:d,busy,e,icon}){
 const club=scheduleClub(state),[year,month,day]=d.date.split('-').map(Number),t=scheduleTimeParts(d.time),pad=n=>String(n).padStart(2,'0');
 const nums=(a,b,format=n=>n)=>Array.from({length:b-a+1},(_,i)=>[i+a,format(i+a)]);
 const choice=(name,label,values,pick)=>`<select name="${name}" aria-label="${label}">${values.map(([v,text])=>`<option value="${e(v)}" ${String(v)===String(pick)?'selected':''}>${e(text)}</option>`).join('')}</select>`;
 const seq=(state.rounds.at(-1)?.seq||0)+1+scheduledRounds(state).filter(p=>p.date<d.date||p.date===d.date&&p.time<=d.time).length;
 const targets=[...state.rounds.filter(r=>r.status==='open'&&!r.legacy_locked&&!r.scores.length).map(r=>['round:'+r.id,r.seq+'차 · '+r.course]),...scheduledRounds(state).map((p,i)=>['plan:'+p.id,((state.rounds.at(-1)?.seq||0)+i+1)+'차 · '+p.course]),['new','새 일정 (날짜순 자동 배정)']];
 return `<form data-form="new-schedule" class="round-schedule"><div class="schedule-form-container">
 <section class="sch-row"><span class="sch-row-label">차수 · 날짜</span><div class="sch-inputs">${choice('schedule-target','일정 차수',targets,d.target||'new')}<label class="sch-unit">${choice('sch-month','라운드 월',nums(1,12),month)}<span>월</span></label><label class="sch-unit">${choice('sch-day','라운드 일',nums(1,daysInMonth(year,month)),day)}<span>일</span></label></div></section>
 <section class="sch-row"><span class="sch-row-label">티오프 시간</span><div class="sch-inputs">${choice('sch-ampm','오전·오후',[['오전','오전'],['오후','오후']],t.ampm)}<label class="sch-unit">${choice('sch-hour','티오프 시',nums(1,12),t.hour)}<span>시</span></label><label class="sch-unit">${choice('sch-minute','티오프 분',nums(0,59,pad),t.minute)}<span>분</span></label></div></section>
 <div class="sch-when">${choice('sch-year','라운드 연도',nums(Math.max(2000,year-1),Math.min(2100,year+3),n=>n+'년'),year)}<span>${scheduleDateLabel(d.date)} · ${t.ampm} ${t.hour}:${pad(t.minute)}</span></div>
 <section class="sch-block"><div class="sch-block-title"><label for="sch-course">골프장</label><span>전국 ${GOLF_COURSES.length}곳 검색</span></div><input id="sch-course" name="course" class="course-search" value="${e(d.course)}" required maxlength="100" placeholder="골프장명 검색 또는 직접 입력" autocomplete="off" aria-controls="schedule-course-results"><div id="schedule-course-results" class="course-results" role="group" aria-label="골프장 검색 결과">${renderScheduleCourseResults(club,d,e,icon,true)}</div></section>
 <section class="sch-block"><div class="sch-block-title"><label for="sch-subcourse">코스</label><span>선택 · 전반·후반 순으로 2개</span></div><input id="sch-subcourse" name="subCourse" class="course-search" value="${e(d.subCourse)}" maxlength="161" placeholder="선택 입력 · 예: 동-서" autocomplete="off"><div class="sub-course-chips" data-schedule-subcourses>${renderScheduleSubCourses(club,d,e)}</div></section>
 <p class="hint">일정을 미리 저장할 수 있습니다. 조 편성과 정산은 직전 라운드 확정 후 적용됩니다.</p>
 </div><div class="schedule-actions"><button type="button" class="btn" data-act="close">취소</button>${d.target&&d.target!=='new'?'<button type="button" class="btn" data-act="schedule-delete">일정 삭제</button>':''}<button type="submit" class="btn primary" ${busy?'disabled':''}>일정 저장</button></div></form>`;
}
