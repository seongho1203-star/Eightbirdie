import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,existsSync} from 'node:fs';
import {passportData,stampKey,upcomingClubs,validatePastVisit} from '../public/passports.js';
import {clubKey} from '../public/round-schedule.js';import {clubKoName} from '../public/club-ko.js';import {CLUB_MARKS} from '../public/club-marks.js';
import {renderPassport,renderStampDetail} from '../public/passport-view.js';import {IDS} from '../public/legacy/league.js';
const round=(seq,course,date,base=90,status='finalized')=>({id:'r'+seq,seq,course,played_on:date,status,participants:IDS.map(id=>({member_id:id})),entries:base===null?[]:IDS.map((id,i)=>({member_id:id,total:base+i})),scores:[],pars:[]});
const state=(rounds,features={})=>({rounds,features,schedule:{r1:{out_course:'동',in_course:'서'}}});
const past=(id,name,date,country='JP',ko='')=>({['feature:passport-past:'+id]:{kind:'passport-past',id,name,ko,date,country,deleted:false,revision:1}});
test('같은 골프장은 표기가 달라도 한 도장이고 최고 타수를 계산한다',()=>{
 const s=state([round(1,'JNJ골프리조트','2026-11-01',95),round(2,'JNJ CC','2026-12-01',88),round(3,'화순','2026-12-10',null,'open')]);
 const d=passportData(s,(_,r,id)=>r.entries.find(x=>x.member_id===id)?.total??null);
 assert.equal(d.groups.length,1);assert.equal(d.groups[0].key,'jnj');assert.equal(d.groups[0].visits.length,2);assert.equal(d.groups[0].best.g1,88);assert.equal(d.groups[0].visits[0].sub,'동-서');
 assert.notEqual(stampKey('화순'),stampKey('화순엘리체'));assert.deepEqual(upcomingClubs([{course:'JNJ',date:'2027-01-01'},{course:'화순',date:'2027-01-02'},{course:'광주CC',date:'2020-01-01'}],d.groups,'2026-12-31').map(x=>x.name),['화순']);
});
test('지난 방문은 타수 없이 도장만 찍고 한글 이름을 붙인다',()=>{
 const s=state([],{...past('a','北九州カントリー倶楽部','2025-03-02'),...past('b','<b>x</b>','','OTHER')}),html=renderPassport(s,new Set([stampKey('北九州カントリー倶楽部')]));
 assert.match(html,/기타큐슈 컨트리클럽/);assert.match(html,/JAPAN/);assert.match(html,/NEW/);assert.match(html,/OVERSEAS/);assert.doesNotMatch(html,/<b>x<\/b>/);
 const detail=renderStampDetail(s,stampKey('北九州カントリー倶楽部'));assert.match(detail,/타수 기록은 없습니다/);assert.match(detail,/stamp-delete/);assert.equal(clubKoName('무등산'),'');
});
test('지난 방문 입력을 검사한다',()=>{
 const s=state([],past('a','아사히CC','2025-03-02')),ok={name:'우베72',country:'JP',date:''};assert.equal(validatePastVisit(ok,s,'2026-12-31').name,'우베72');
 for(const bad of [{name:' '},{country:'constructor'},{date:'2027-01-01'},{date:'2025-02-30'},{name:'가'.repeat(41)},{name:'아사히 CC',date:'2025-03-02'}])assert.throws(()=>validatePastVisit({...ok,...bad},s,'2026-12-31'));
});
test('마크 파일이 모두 있고 열쇠 규칙이 일정과 같으며 오프라인 목록에 든다',()=>{
 const art=readFileSync(new URL('../public/achievement-assets.js',import.meta.url),'utf8');
 for(const [key,m]of Object.entries(CLUB_MARKS)){assert.ok(existsSync(new URL('../public/club-marks/v1/'+m.file,import.meta.url)),m.file);assert.ok(art.includes('/club-marks/v1/'+m.file));assert.equal(stampKey(key+'CC'),key);}
 for(const n of ['JNJ골프리조트','광주 CC','어등산컨트리클럽'])assert.equal(stampKey(n),clubKey(n));
});
