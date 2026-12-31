import test from 'node:test';import assert from 'node:assert/strict';import {fixture} from './helpers.mjs';
const check=(r,n=200)=>assert.equal(r.status,n,JSON.stringify(r.data)),post=f=>f.act('fund.post',{amount:1000,item:'잠금 시험',memo:''});
test('비밀번호를 정하면 관리자 작업은 풀린 기기에서만 되고 회원 기능은 그대로다',async()=>{
 const f=await fixture();check(await post(f));check(await f.req('admin/password',{password:'abcd'},'g1'),403);check(await f.req('admin/password',{password:'123'}),400);
 check(await f.req('admin/password',{password:'golf-1234'}));check(await post(f));
 const other=await f.req('login',{member:'g3'},'g3','');f.cookies.g3=other.cookie;
 let s=await f.get();assert.equal(s.member.locked,true);assert.equal(s.member.passwordSet,true);assert(!JSON.stringify(s).includes('password_hash'));
 check(await post(f),423);check(await f.req('admin/password',{password:'hijack-1'}),423);check(await f.req('push/devices'),423);
 check(await f.req('admin/unlock',{password:'wrong-1'}),400);check(await f.req('admin/unlock',{password:'golf-1234'}));check(await post(f));check(await f.req('state',null,'g1'));
});
test('총무 심영선·김지수는 비밀번호 없이 공금만 입력·취소·복구한다',async()=>{const f=await fixture();check(await f.req('admin/password',{password:'golf-1234'}));check(await f.req('admin/lock',{}));
 for(const who of ['g5','g6']){check(await f.act('fund.post',{amount:5000,item:'회비',memo:''},who));let l=(await f.get()).ledger[0];assert.equal(l.registered_by,who);check(await f.act('fund.memo',{id:l.id,memo:'내역',revision:0},who));check(await f.act('fund.cancel',{id:l.id,reason:'장부에서 거래 취소'},who));check(await f.act('fund.restore',{id:l.id,revision:0,confirmed:true,reason:'장부에서 거래 복구'},who));check(await f.req('admin/unlock',{password:'golf-1234'},who),403);check(await f.act('season.final',{season:'2026',lastRoundId:'x',revision:0},who),403);check(await f.act('schedule.add',{course:'CC',date:'2027-03-01',time:'08:00'},who),403);}
 assert.equal((await f.get()).balance,10000);check(await f.act('fund.post',{amount:1,item:'회비',memo:''},'g4'),403);check(await post(f),423);});
test('5번 틀리면 맞는 비밀번호도 잠시 막는다',async()=>{const f=await fixture();check(await f.req('admin/password',{password:'golf-1234'}));for(let i=0;i<5;i++)check(await f.req('admin/unlock',{password:'nope-'+i}),400);check(await f.req('admin/unlock',{password:'golf-1234'}),429)});
test('비밀번호를 바꾸면 다른 기기의 풀림도 닫힌다',async()=>{const f=await fixture();check(await f.req('admin/password',{password:'golf-1234'}));const first=f.cookies.g3,second=(await f.req('login',{member:'g3'},'g3','')).cookie;
 check(await f.req('admin/unlock',{password:'golf-1234'},'g3',second));check(await f.req('admin/password',{password:'golf-5678'},'g3',second));check(await f.req('push/devices',null,'g3',first),423);check(await f.req('push/devices',null,'g3',second));});

test('잠금을 누르면 이 기기만 바로 잠긴다',async()=>{const f=await fixture();check(await f.req('admin/password',{password:'golf-1234'}));check(await post(f));check(await f.req('admin/lock',{},'g1'),403);check(await post(f));check(await f.req('admin/lock',{}));check(await post(f),423);check(await f.req('admin/unlock',{password:'golf-1234'}));check(await post(f));});
