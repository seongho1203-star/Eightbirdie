import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {IDS,initial,newRound} from '../public/league.js';
import {normalizeClub} from '../public/club-features.js';
import {saveMoneyField} from '../lib/money-store.mjs';
import {canAct} from '../lib/permissions.mjs';
import {renderJtfagMoney} from '../public/jtfag-views.js';

function fixture(){
 const sql=new DatabaseSync(':memory:');
 sql.exec('CREATE TABLE club_state(id TEXT PRIMARY KEY,data TEXT NOT NULL,version INTEGER NOT NULL,updated_at TEXT NOT NULL)');
 const s=normalizeClub(initial()),r=newRound(s,{course:'동시 입력 CC'});s.rounds.push(r);
 s.roundMoney[r.id]={g1:{note:'기존 메모'}};
 sql.prepare('INSERT INTO club_state VALUES(?,?,?,?)').run('eightbirdie',JSON.stringify(s),0,'');
 // Async D1-shaped adapter: overlapping calls all reach the database before
 // returning their snapshots, just as concurrent Worker requests do.
 const db={prepare(query){return {bind(...args){return {async run(){await Promise.resolve();return {meta:{changes:sql.prepare(query).run(...args).changes}}},async first(){await Promise.resolve();return sql.prepare(query).get(...args)}}}}}};
 const read=()=>{const row=sql.prepare('SELECT * FROM club_state').get();return {...JSON.parse(row.data),version:row.version}};
 const patch=(member,key,value,expected=key==='donate'?0:null)=>saveMoneyField(db,{member,admin:member==='g3'},{id:r.id,member,key,value,expected});
 return {sql,db,s,r,read,patch};
}

test('동일한 버전에서 8명이 시작·남은·찬조 24칸을 동시에 저장해도 모두 보존한다',async()=>{
 const f=fixture();
 const writes=IDS.flatMap((id,i)=>[['start',100000+i],['end',i===0?0:50000+i],['donate',1000+i]].map(([k,v])=>f.patch(id,k,v)));
 await Promise.all(writes);
 const s=f.read();assert.equal(s.version,24);assert.equal(s.roundMoney[f.r.id].g1.note,'기존 메모');
 for(const [i,id] of IDS.entries())assert.deepEqual(['start','end','donate'].map(k=>s.roundMoney[f.r.id][id][k]),[100000+i,i===0?0:50000+i,1000+i]);
 assert.equal(JSON.parse(f.sql.prepare('SELECT data FROM club_state').get().data).version,24);
 // A non-financial whole-state action based on version 0 must never overwrite
 // any of these commits.
 assert.equal(f.sql.prepare('UPDATE club_state SET data=? WHERE version=?').run(JSON.stringify(f.s),0).changes,0);
 f.sql.close();
});

test('서로 다른 칸의 오래된 스냅샷은 허용하고 같은 칸 충돌만 거절한다',async()=>{
 const f=fixture();await f.patch('g1','start',10000);await f.patch('g2','end',0);await f.patch('g1','end',5000);
 await assert.rejects(f.patch('g1','start',20000),e=>e.status===409);
 assert.equal(f.read().roundMoney[f.r.id].g1.start,10000);
 // A lost-response retry is idempotent, and clearing a field preserves its
 // neighbour and distinguishes an empty value from an actual zero.
 await f.patch('g1','start',10000);await f.patch('g1','start',null,10000);
 await f.patch('g1','start',0);assert.equal(f.read().roundMoney[f.r.id].g1.end,5000);
 await assert.rejects(f.patch('g1','start',50,null),e=>e.status===409);
 f.sql.close();
});

test('관리자를 포함해 본인 칸만 서버에서 수정하고 구 장부·통째 저장 우회는 차단한다',async()=>{
 const f=fixture();
 for(const actor of [{member:'g3',admin:true},{member:'g2',admin:false}])await assert.rejects(saveMoneyField(f.db,actor,{id:f.r.id,member:'g1',key:'start',value:50,expected:null}),e=>e.status===403);
 for(const action of ['money.save','entry.add','entry.batch','entry.paid','entry.delete','rules.save','round.delete'])for(const member of IDS)assert(!canAct({member,admin:true},action,{member}));
 for(const [key,value] of [['start',-1],['start',1.5],['start',1e9+1],['start','500'],['donate',null],['note',100]])await assert.rejects(f.patch('g1',key,value));
 await assert.rejects(saveMoneyField(f.db,{member:'g1'},{id:f.r.id,member:'g1',key:'start',value:5}),e=>e.status===400);
 assert.equal(f.read().version,0);f.sql.close();
});

test('저장 시점에 참석 여부·시상 잠금을 확인하고 존재하지 않는 라운드는 생성하지 않는다',async()=>{
 const f=fixture();
 const set=s=>f.sql.prepare('UPDATE club_state SET data=?').run(JSON.stringify(s));
 let s=f.read();s.rounds[0].attendees=['g2'];set(s);await assert.rejects(f.patch('g1','start',5),/참석/);
 s.rounds[0].attendees=IDS;s.awards=[{season:s.season,awards:[]}];set(s);await assert.rejects(f.patch('g1','start',5),/시상/);
 s.awards=[];s.rounds=[];set(s);await assert.rejects(f.patch('g1','start',5),/참석/);
 assert.equal(f.read().version,0);assert.equal(f.read().roundMoney[f.r.id].g1.start,undefined);f.sql.close();
});

test('이전 저장 구조에 roundMoney가 없어도 특정 셀만 추가한다',async()=>{
 const f=fixture();const s=f.read();delete s.roundMoney;f.sql.prepare('UPDATE club_state SET data=?').run(JSON.stringify(s));
 await f.patch('g1','donate',0);await f.patch('g3','end',0);
 assert.equal(f.read().roundMoney[f.r.id].g3.end,0);f.sql.close();
});

test('관리자 정산 화면에서도 8명 중 본인 3칸만 입력 가능하며 공금 장부를 노출하지 않는다',()=>{
 const f=fixture(),c={club:f.s,me:'g3',admin:true,e:String,icon:()=>'',btn:(label)=>`<button>${label}</button>`,sel:()=>''};
 const html=renderJtfagMoney(c);assert.equal((html.match(/readonly/g)||[]).length,21);assert(!html.includes('공금 장부'));
 f.s.awards=[{season:f.s.season,awards:[]}];assert.equal((renderJtfagMoney(c).match(/readonly/g)||[]).length,24);f.sql.close();
});
