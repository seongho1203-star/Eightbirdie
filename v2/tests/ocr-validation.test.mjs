import test from 'node:test';import assert from 'node:assert/strict';import {fixture} from './helpers.mjs';import {analyzeCard,mergeCards} from '../public/legacy/scorecard.js';import {blank,PARS} from '../public/legacy/league.js';
test('시작금액 미입력·종료 처리 전에도 사진과 18홀 검토를 저장하고 정산 단계는 유지한다',async()=>{
 const f=await fixture();let r=await f.create();
 r=(await f.card(r,'A')).r;assert.equal((await f.approve(r,'A')).status,200);
 r=await f.latest();assert.equal(r.status,'open');assert.equal(r.scores.length,72);assert.equal(r.groups.find(g=>g.group_id==='A').score_ready,1);
 assert(r.participants.every(p=>p.start_amount===null&&p.end_amount===null));
 assert.equal((await f.act('round.end',{roundId:r.id,revision:r.revision})).status,409);
 assert.equal((await f.act('money.patch',{roundId:r.id,member:'g1',field:'end',value:0,revision:0},'g1')).status,409);
 r=await f.starts(r);r=await f.end(r);r=await f.ends(r);r=(await f.card(r,'B')).r;assert.equal((await f.approve(r,'B')).status,200);
 r=await f.latest();assert.equal((await f.act('round.finalize',{roundId:r.id,revision:r.revision})).status,200);assert.equal((await f.latest()).entries.length,8);
 f.sqlite.close();
});
test('종료 전 사진도 자기 조 또는 관리자만 등록한다',async()=>{
 const f=await fixture();let r=await f.create();const a=r.participants.find(p=>p.group_id==='A').member_id,b=r.participants.find(p=>p.group_id==='B').member_id;
 const payload=()=>({roundId:r.id,group:'B',part:'full',hash:'f'.repeat(64),groupRevision:r.groups.find(g=>g.group_id==='B').revision});
 assert.equal((await f.act('ocr.create',payload(),a)).status,403);
 assert.equal((await f.act('ocr.create',payload(),b)).status,200);
 r=await f.latest();assert.equal((await f.act('ocr.create',{...payload(),group:'A',hash:'a'.repeat(64),groupRevision:r.groups.find(g=>g.group_id==='A').revision})).status,200);
 f.sqlite.close();
});
test('사진 교체와 전체 확정이 겹치면 한쪽만 반영하고 확정 기록을 보호한다',async()=>{
 const f=await fixture(),r=await f.ready(),group=r.groups.find(g=>g.group_id==='A');
 const out=await Promise.all([f.act('round.finalize',{roundId:r.id,revision:r.revision}),f.act('ocr.create',{roundId:r.id,group:'A',part:'full',hash:'c'.repeat(64),groupRevision:group.revision})]);
 assert.equal(out.filter(x=>x.status===200).length,1);assert.equal(out.filter(x=>x.status===409).length,1);
 const fresh=await f.latest();if(fresh.status==='finalized'){assert.equal(fresh.entries.length,8);assert.equal((await f.act('ocr.create',{roundId:r.id,group:'A',part:'full',hash:'d'.repeat(64),groupRevision:fresh.groups.find(g=>g.group_id==='A').revision})).status,409)}else assert.equal(fresh.groups.find(g=>g.group_id==='A').score_ready,0);
 f.sqlite.close();
});
test('저신뢰도·선수 미매칭 행은 검토 사유 없이는 확정하지 않는다',async()=>{const f=await fixture();let r=await f.create();r=await f.starts(r);r=await f.end(r);r=(await f.card(r,'A','full',{confidence:0})).r;assert.equal((await f.approve(r,'A')).status,400);assert.equal((await f.approve(r,'A',jobs=>{jobs[0].rows.forEach(row=>row.note='합성 사진과 18홀 대조');return jobs})).status,200);f.sqlite.close()});
test('OCR 원문이 비어도 4개 검토 행을 사유와 함께 구성할 수 있다',async()=>{const f=await fixture();let r=await f.create();r=await f.starts(r);r=await f.end(r);const c=await f.card(r,'A');r=c.r;const j=r.jobs[0];const clear=await f.act('ocr.result',{jobId:j.id,revision:j.revision,rows:[]},c.who);assert.equal(clear.status,200);r=await f.latest();const out=await f.approve(r,'A',jobs=>{jobs[0].rows=c.rows.map(row=>({...row,note:'원본 사진 대조 수동 보완'}));return jobs});assert.equal(out.status,200,JSON.stringify(out.data));f.sqlite.close()});
test('상대타수 전후반·재업로드 중복 홀 및 불완전 카드 파싱',()=>{const text='HOLE 1 2 3 4 5 6 7 8 9 T\nPAR '+PARS.slice(0,9).join(' ')+'\n이관교 0 0 0 0 0 0 0 0 0 36\nPAR '+PARS.slice(9).join(' ')+'\n이관교 1 0 0 0 0 0 0 0 0 37';const parsed=analyzeCard(text,'18');assert.equal(parsed.rows.length,1);assert.equal(parsed.rows[0].values.length,18);assert.equal(parsed.rows[0].values.reduce((a,b)=>a+b,0),73);const scores={g1:blank()},card={rows:parsed.rows,offset:'18'};assert.throws(()=>mergeCards(scores,[card,card],['g1']),/중복/);const incomplete=analyzeCard('이관교 4 4 3 5 4 4 3 4 5 36','18');assert.equal(incomplete.rows.length,0)});
test('승인 카드 만료 후 재시도는 검토를 해제하고 같은 사진으로 안전하게 다시 판독한다',async()=>{const f=await fixture();let r=await f.ready(),j=r.jobs.find(j=>j.group_id==='A');f.sqlite.prepare('UPDATE ocr_jobs SET expires_at=? WHERE id=?').run(Date.now()-1000,j.id);const retry=await f.act('ocr.retry',{jobId:j.id,revision:j.revision},'g1');assert.equal(retry.status,200);r=await f.latest();assert.equal(r.groups.find(g=>g.group_id==='A').score_ready,0);assert.equal(r.jobs.find(x=>x.id===j.id).status,'processing');f.sqlite.close()});
