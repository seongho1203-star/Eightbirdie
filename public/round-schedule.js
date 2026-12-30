import {MEMBERS,IDS,PARS,rounds} from './league.js';
import {GOLF_COURSES,BASE_COURSES,CLUB_COURSES} from './course-catalog.js';

const pad=n=>String(n).padStart(2,'0');
export const clubKey=name=>String(name||'').replace(/\s+/g,'').replace(/(CC|GC|컨트리클럽|골프클럽|골프장|골프앤리조트|골프리조트|골프링크스|골프클럽스)$/i,'').toLowerCase();
const aliases=new Map(Object.entries(CLUB_COURSES).map(([k,v])=>[clubKey(k),v]));
export const findScheduledCourse=name=>GOLF_COURSES.find(c=>clubKey(c.name)===clubKey(name))||null;
export const daysInMonth=(year,month)=>new Date(Date.UTC(Number(year),Number(month),0)).getUTCDate();
export function validateScheduleWhen(date,time){
 const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(date||''));
 if(!m||+m[1]<2000||+m[1]>2100||+m[2]<1||+m[2]>12||+m[3]<1||+m[3]>daysInMonth(+m[1],+m[2]))throw Error('올바른 라운드 날짜를 선택해 주세요.');
 if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(String(time||'')))throw Error('올바른 티오프 시간을 선택해 주세요.');
}
export function scheduleTimeParts(time){const[h,m]=String(time).split(':').map(Number);return {ampm:h>=12?'오후':'오전',hour:h%12||12,minute:m||0}}
export function scheduleTime(ampm,hour,minute){if(!['오전','오후'].includes(ampm)||!Number.isInteger(+hour)||+hour<1||+hour>12||!Number.isInteger(+minute)||+minute<0||+minute>59)throw Error('티오프 시간을 확인해 주세요.');return pad(+hour%12+(ampm==='오후'?12:0))+':'+pad(+minute)}
export function resolveScheduleDate(month,day,reference){
 let year=+reference.slice(0,4);const before=Date.parse(reference+'T12:00:00Z')-30*864e5,candidate=Date.UTC(year,+month-1,+day,12);
 if(candidate<before)year++;
 return year+'-'+pad(month)+'-'+pad(Math.min(+day,daysInMonth(year,+month)));
}
export function createScheduleDraft(s,r,reference){
 const last=[...s.rounds].sort((a,b)=>b.date.localeCompare(a.date)||b.seq-a.seq)[0],course=r?.course||last?.course||'',geo=findScheduledCourse(course);
 return {date:r?.date||reference,time:r?.time||'08:00',course,out:r?.out||'',into:r?.into||'',subCourse:r?.into?(r.out||'')+'-'+r.into:r?.out||'',lat:r?.lat??geo?.lat??null,lon:r?.lon??geo?.lon??null,attendees:r?.attendees?.slice()||IDS.slice(),pars:r?.pars?.slice()||PARS.slice(),note:r?.note||'',autoYear:!r};
}
export function selectScheduledCourse(d,name){
 if(clubKey(d.course)!==clubKey(name)){d.out='';d.into='';d.subCourse=''}
 d.course=String(name);const geo=findScheduledCourse(name);d.lat=geo?.lat??null;d.lon=geo?.lon??null;return d;
}
export function searchScheduledCourses(s,query='',browse=false){
 const recent=[...s.rounds].sort((a,b)=>b.date.localeCompare(a.date)||b.seq-a.seq).map(r=>r.course),mine=[...recent,...BASE_COURSES],key=clubKey(browse?'':query),seen=new Set(),head=[],tail=[];
 const list=key?[...mine,...GOLF_COURSES.map(c=>c.name)]:mine;
 for(const name of list){const k=clubKey(name);if(!k||seen.has(k))continue;seen.add(k);const at=key?k.indexOf(key):0;if(at===0)head.push(name);else if(at>0)tail.push(name)}
 return {title:key?'검색 결과':'자주 이용하는 골프장',list:[...head,...tail].slice(0,40)};
}
export const splitScheduledSubCourses=text=>String(text||'').split('-').map(x=>x.trim()).filter(Boolean);
export function scheduledSubCourses(s,name){
 const key=clubKey(name),known=aliases.get(key)||[],past=s.rounds.filter(r=>clubKey(r.course)===key).flatMap(r=>[r.out,r.into]).filter(Boolean);
 return [...new Set([...known,...past])];
}
export function toggleScheduledSubCourse(d,name){
 const picked=splitScheduledSubCourses(d.subCourse),at=picked.indexOf(name);if(at>=0)picked.splice(at,1);else{if(picked.length>=2)throw Error('전반·후반 두 코스까지 선택할 수 있습니다.');picked.push(name)}
 d.subCourse=picked.join('-');[d.out,d.into]=[picked[0]||'',picked[1]||''];return d;
}
export function changeScheduleField(d,name,value,reference){
 const[y,m,day]=d.date.split('-').map(Number),p=scheduleTimeParts(d.time);
 if(name==='sch-month'||name==='sch-day'){const month=name==='sch-month'?+value:m,nextDay=name==='sch-day'?+value:day;d.date=d.autoYear?resolveScheduleDate(month,nextDay,reference):y+'-'+pad(month)+'-'+pad(Math.min(nextDay,daysInMonth(y,month)))}
 else if(name==='sch-year'){d.autoYear=false;d.date=+value+'-'+pad(m)+'-'+pad(Math.min(day,daysInMonth(+value,m)))}
 else if(name==='sch-ampm'||name==='sch-hour'||name==='sch-minute'){p[name.slice(4)]=name==='sch-ampm'?value:+value;d.time=scheduleTime(p.ampm,p.hour,p.minute)}
 else if(name==='course')selectScheduledCourse(d,value);
 else if(name==='subCourse'){d.subCourse=value;const parts=value.split('-').map(x=>x.trim());d.out=parts[0]||'';d.into=parts[1]||''}
 else if(name==='lat'||name==='lon')d[name]=value===''?null:Number(value);
 else if(name==='note')d.note=value;
 else if(/^par\d+$/.test(name))d.pars[+name.slice(3)]=Number(value);
 return d;
}
export function schedulePayload(d){
 validateScheduleWhen(d.date,d.time);const course=d.course.trim(),parts=d.subCourse.split('-').map(x=>x.trim());
 if(!course||course.length>120)throw Error('골프장을 선택하거나 직접 입력해 주세요.');
 if(parts.length>2||parts.some(x=>x.length>80))throw Error('코스는 전반·후반 순서로 두 개까지 입력해 주세요.');
 if(!d.attendees.length||new Set(d.attendees).size!==d.attendees.length||d.attendees.some(id=>!IDS.includes(id)))throw Error('참석자를 선택해 주세요.');
 if((d.lat===null)!==(d.lon===null)||d.lat!==null&&(!Number.isFinite(d.lat)||Math.abs(d.lat)>90||!Number.isFinite(d.lon)||Math.abs(d.lon)>180))throw Error('골프장 위도와 경도를 함께 확인해 주세요.');
 return {date:d.date,time:d.time,course,out:parts[0]||'',into:parts[1]||'',lat:d.lat,lon:d.lon,attendees:d.attendees.slice(),pars:d.pars.slice(),note:d.note.trim()};
}
export function scheduleDateLabel(date){return new Date(date+'T12:00:00+09:00').toLocaleDateString('ko-KR',{year:'numeric',month:'long',day:'numeric',weekday:'short',timeZone:'Asia/Seoul'})}
const options=(values,pick,e)=>values.map(([v,t,disabled])=>`<option value="${e(v)}" ${String(pick)===String(v)?'selected':''} ${disabled?'disabled':''}>${e(t)}</option>`).join('');
export function renderScheduleCourseResults(s,d,e,icon,browse=false){
 const {title,list}=searchScheduledCourses(s,d.course,browse);
 return `<div class="course-group">${title}<small>${list.length}곳</small></div>${list.length?list.map(name=>`<button type="button" class="course-item ${clubKey(d.course)===clubKey(name)?'on':''}" data-act="schedule-course" data-name="${e(name)}"><span>${e(name)}</span><span class="course-mark" aria-hidden="true">${clubKey(d.course)===clubKey(name)?icon('check',15):findScheduledCourse(name)?icon('map-pin',13):''}</span></button>`).join(''):'<p class="course-empty">검색 결과가 없습니다. 입력한 이름으로 저장할 수 있습니다.</p>'}`;
}
export function renderScheduleSubCourses(s,d,e){
 const list=scheduledSubCourses(s,d.course),picked=splitScheduledSubCourses(d.subCourse);
 return list.length?list.map(name=>`<button type="button" class="sub-course-chip ${picked.includes(name)?'on':''}" data-act="schedule-subcourse" data-name="${e(name)}" aria-pressed="${picked.includes(name)}" ${picked.length>=2&&!picked.includes(name)?'disabled':''}>${e(name)}${picked.includes(name)?`<span class="chip-no" aria-hidden="true">${picked.indexOf(name)===0?'전반':'후반'}</span>`:''}</button>`).join(''):'<span class="sub-course-hint">코스를 직접 입력하면 다음 라운드부터 목록에 표시됩니다.</span>';
}
export function renderScheduleForm({club:s,round:r,draft:d,busy,e,icon}){
 const rr=rounds(s),next=rr.length?Math.max(...rr.map(r=>r.seq))+1:1,[y,m,day]=d.date.split('-').map(Number),t=scheduleTimeParts(d.time),choice=(name,label,items,value,cls='')=>`<select name="${name}" aria-label="${label}" class="${cls}">${options(items,value,e)}</select>`,nums=(a,b,format=n=>n)=>Array.from({length:b-a+1},(_,i)=>[i+a,format(i+a)]);
 return `<form data-form="schedule" class="modal-body round-schedule"><div class="schedule-form-container">
 <section class="sch-row"><div class="sch-row-label"><span>차수 · 날짜</span><small data-sch-date-label>${y}년</small></div><div class="sch-inputs sch-date-inputs">${choice('schedule-round','라운드 차수',[...rr.map(x=>[x.id,x.seq+'차 · '+x.course+(x.result?' · 확정':''),!!x.result]),['new',next+'차 (예정)']],r?.id||'new','sch-round')}<label class="sch-unit">${choice('sch-month','라운드 월',nums(1,12),m)}<span>월</span></label><label class="sch-unit">${choice('sch-day','라운드 일',nums(1,daysInMonth(y,m)),day)}<span>일</span></label></div></section>
 <section class="sch-row"><span class="sch-row-label">티오프 시간</span><div class="sch-inputs sch-time-inputs">${choice('sch-ampm','오전·오후',[['오전','오전'],['오후','오후']],t.ampm)}<label class="sch-unit">${choice('sch-hour','티오프 시',nums(1,12),t.hour)}<span>시</span></label><label class="sch-unit">${choice('sch-minute','티오프 분',nums(0,59,pad),t.minute)}<span>분</span></label></div></section>
 <div class="sch-when" data-sch-when>${scheduleDateLabel(d.date)} · ${t.ampm} ${t.hour}:${pad(t.minute)}</div>
 <section class="sch-block"><div class="sch-block-title"><label for="sch-course">골프장</label><span>전국 ${GOLF_COURSES.length}곳 검색</span></div><input id="sch-course" name="course" class="course-search" type="text" value="${e(d.course)}" required maxlength="120" placeholder="골프장명 검색 또는 직접 입력" autocomplete="off" aria-controls="schedule-course-results"><div class="course-results" id="schedule-course-results" role="group" aria-label="골프장 검색 결과">${renderScheduleCourseResults(s,d,e,icon,true)}</div></section>
 <section class="sch-block"><div class="sch-block-title"><label for="sch-subcourse">코스</label><span>선택 · 전반 → 후반 순으로 2개</span></div><input id="sch-subcourse" name="subCourse" class="course-search" type="text" value="${e(d.subCourse)}" maxlength="161" placeholder="예: 마제스티-펠리스" autocomplete="off"><div class="sub-course-chips" data-schedule-subcourses>${renderScheduleSubCourses(s,d,e)}</div></section>
 <details class="sch-extra"><summary><span data-sch-attendees>참석자 ${d.attendees.length}명 · 추가 설정</span>${icon('chevron-down',15)}</summary><div class="sch-extra-body"><div class="field"><span>참석자</span><div class="member-checks">${MEMBERS.map(p=>`<label><input type="checkbox" name="attendees" value="${p.id}" ${d.attendees.includes(p.id)?'checked':''}><span>${p.name}</span></label>`).join('')}</div><small>8명 미만이면 스코어를 기록하고 승강을 보류합니다.</small></div><label class="field"><span>라운드 연도</span>${choice('sch-year','라운드 연도',nums(Math.min(y,new Date().getFullYear())-1,Math.max(y,new Date().getFullYear())+3,n=>n+'년'),y)}</label><details class="sch-pars"><summary>홀별 기준 파${icon('chevron-down',14)}</summary><div class="par-editor">${d.pars.map((p,i)=>`<label class="field"><span>${i+1}홀</span>${choice('par'+i,(i+1)+'홀 기준 파',nums(3,6),p)}</label>`).join('')}</div></details><label class="field"><span>안내 메모</span><textarea name="note" rows="2" maxlength="500" placeholder="집합 장소나 전달할 내용을 적어 주세요.">${e(d.note)}</textarea></label><details class="sch-coordinates"><summary>골프장 위치${icon('chevron-down',14)}</summary><div class="form-grid"><label class="field"><span>위도</span><input name="lat" value="${d.lat??''}" type="number" step="any" min="-90" max="90"></label><label class="field"><span>경도</span><input name="lon" value="${d.lon??''}" type="number" step="any" min="-180" max="180"></label></div><p>목록에서 선택한 골프장은 날씨 조회 위치가 자동으로 연결됩니다.</p><small>골프장 위치: <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors · ODbL</a></small></details></div></details>
 </div><div class="schedule-actions"><button type="button" class="btn" data-act="close">취소</button><button type="submit" class="btn primary" ${busy?'disabled':''}>${r?'일정 수정 저장':'일정 저장'}</button></div></form>`;
}
