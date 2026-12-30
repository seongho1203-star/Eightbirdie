import {assertTarget} from './safety.mjs';
import {hash,stmt,one} from './db.mjs';
import {migrateLegacy} from '../scripts/migrate-legacy.mjs';
import {fail} from './rules.mjs';
export async function bootstrap(req,env){
 if(!env.V2_BOOTSTRAP_SECRET||req.headers.get('Authorization')!=='Bearer '+env.V2_BOOTSTRAP_SECRET)fail('요청을 찾지 못했습니다.',404);
 const expected=await assertTarget(env);if(expected.mode!=='live')fail('V2 live DB만 초기화할 수 있습니다.',503);
 const raw=await req.text();if(raw.length>200000)fail('이관 파일 크기 제한',413);const envelope=JSON.parse(raw);
 if(await hash(JSON.stringify(envelope))!==env.V2_APPROVED_IMPORT_HASH)fail('승인한 이관 자료와 다릅니다.',409);
 const existing=await one(env.V2_DB,'SELECT * FROM safety_guard WHERE id=1');
 if(existing&&(existing.mode!==expected.mode||existing.instance_id!==expected.instance))fail('대상 DB 식별 불일치: 중단',503);
 if(!existing){if(await one(env.V2_DB,'SELECT id FROM members LIMIT 1')||await one(env.V2_DB,'SELECT id FROM rounds LIMIT 1'))fail('확인되지 않은 기존 DB: 중단',503);await stmt(env.V2_DB,'INSERT INTO safety_guard(id,instance_id,mode) VALUES(1,?,?)',expected.instance,expected.mode).run()}
 return migrateLegacy(env.V2_DB,envelope,{liveMigration:true,targetInstance:expected.instance});
}
