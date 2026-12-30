import {fail} from './rules.mjs';
export const all=async(db,sql,...v)=>(await db.prepare(sql).bind(...v).all()).results;
export const one=(db,sql,...v)=>db.prepare(sql).bind(...v).first();
export const stmt=(db,sql,...v)=>db.prepare(sql).bind(...v);
export const hash=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)))).map(x=>x.toString(16).padStart(2,'0')).join('');
export function asserted(db,statement,n=1){return [statement,stmt(db,'INSERT INTO transaction_assertions(ok) VALUES(CASE WHEN changes()=? THEN 1 ELSE 0 END)',n)]}
export const audit=(db,actor,action,entity,before,after,reason='')=>stmt(db,'INSERT INTO audit_events(id,actor,action,entity,before_json,after_json,reason) VALUES(?,?,?,?,?,?,?)',crypto.randomUUID(),actor.id,action,entity,JSON.stringify(before),JSON.stringify(after),reason);
export async function receipt(db,actor,requestId,body){
 if(typeof requestId!=='string'||!/^[A-Za-z0-9_-]{12,100}$/.test(requestId))fail('멱등 요청 ID가 필요합니다.');
 const bodyHash=await hash(JSON.stringify(body)),old=await one(db,'SELECT * FROM request_receipts WHERE actor=? AND request_id=?',actor.id,requestId);
 if(old){if(old.body_hash!==bodyHash)fail('같은 요청 ID의 내용을 바꿀 수 없습니다.',409);return {cached:{...JSON.parse(old.response_json),replayed:true}}}return {bodyHash};
}
export async function commit(db,actor,requestId,body,build){
 const existing=await receipt(db,actor,requestId,body);if(existing.cached)return existing.cached;
 const {statements,response={ok:true}}=await build();
 const queries=[...statements,stmt(db,'DELETE FROM transaction_assertions'),stmt(db,'INSERT INTO request_receipts(actor,request_id,body_hash,response_json) VALUES(?,?,?,?)',actor.id,requestId,existing.bodyHash,JSON.stringify(response))];
 try{await db.batch(queries);return response}catch(error){const again=await receipt(db,actor,requestId,body);if(again.cached)return again.cached;fail('다른 기기에서 변경됐습니다. 최신값을 확인하고 다시 적용해 주세요.',409)}
}
