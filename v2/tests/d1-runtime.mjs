import {Miniflare} from 'miniflare';import assert from 'node:assert/strict';import {fixture} from './helpers.mjs';import {writeFileSync,mkdirSync} from 'node:fs';
const results=[];let mf;
try{
 mf=new Miniflare({modules:true,scriptPath:'dist/server/index.js',compatibilityDate:'2026-05-15',d1Databases:{V2_DB:'v2-runtime-in-memory'},bindings:{MODE:'test',PROJECT_TAG:'eightbirdie-v2-isolated',TEST_DB_TOKEN:'local-synthetic-v2'},serviceBindings:{ASSETS:()=>new Response('static test')}});
 const db=await mf.getD1Database('V2_DB'),f=await fixture(db,(url,opt)=>mf.dispatchFetch(url,opt));results.push('Worker 이름 선택 입장 / 8개 독립 세션');
 let r=await f.ready();results.push('실제 D1 8인 동시 시작/종료, 2조 OCR 검토 144홀');
 const old=await f.act('money.patch',{roundId:r.id,member:'g1',field:'end',value:0,revision:0},'g1');assert.equal(old.status,409);results.push('실제 D1 지연 revision 쓰기 차단');
 const out=await Promise.all([f.act('round.finalize',{roundId:r.id,revision:r.revision}),f.act('round.finalize',{roundId:r.id,revision:r.revision})]);assert(out.some(x=>x.status===200),JSON.stringify(out.map(x=>x.data)));assert.equal((await db.prepare('SELECT COUNT(*) n FROM result_versions WHERE round_id=?').bind(r.id).first()).n,1);assert.equal((await db.prepare('SELECT COUNT(*) n FROM promotion_snapshots WHERE round_id=?').bind(r.id).first()).n,8);results.push('실제 D1 동시 결과 확정: 결과 1개 / 승강 8명');
 // Force a mid-batch constraint failure; D1 must roll back the first write.
 const before=(await db.prepare('SELECT COUNT(*) n FROM fund_ledger').first()).n;
 await assert.rejects(db.batch([db.prepare("INSERT INTO fund_ledger(id,amount,item,memo,registered_by) VALUES('rollback-d1',1,'test','','g3')"),db.prepare('INSERT INTO transaction_assertions VALUES(0)')]));assert.equal((await db.prepare('SELECT COUNT(*) n FROM fund_ledger').first()).n,before);results.push('실제 D1 batch 중간 실패 전체 롤백');
 const next=await f.create();assert.equal(next.seq,3);results.push('실제 D1 다음 차수 승강 스냅샷');
 mkdirSync('docs',{recursive:true});writeFileSync('docs/d1-test-results.json',JSON.stringify({runtime:'Miniflare/workerd D1, ephemeral in-memory; no remote binding',passed:results,failed:[]},null,2));console.log(results.map(x=>'PASS '+x).join('\n'));
}finally{await mf?.dispose()}
