// Supabase Edge Function 시작점(Deno). SUPABASE_DB_URL은 Supabase가 자동으로 넣어 준다.
import postgres from 'npm:postgres@3.4.7';
import {postgresD1} from './db.mjs';
import {createGateway} from './gateway.mjs';
import {setupSql} from './setup.mjs';
import schema from '../../schema.sql';
const number={to:0,from:[20,1700],serialize:String,parse:Number};
const sql=postgres(Deno.env.get('SUPABASE_DB_URL'),{max:3,idle_timeout:20,prepare:false,types:{number},connection:{search_path:'eightbirdie'}});
const run=target=>async(text,args=[])=>{const r=await target.unsafe(text,args.map(v=>v===undefined?null:v));return {rows:[...r],count:r.count};};
const db=postgresD1({query:run(sql),transaction:fn=>sql.begin(tx=>fn(run(tx)))});
const cronSecret=async()=>(await sql`select value from eightbirdie.server_settings where name='cron_secret'`)[0]?.value;
// 빈 DB라면 첫 요청에서 스키마와 멤버 8명을 만든다. 동시에 여럿이 와도 한 번만 한다.
let ready;
const prepare=()=>ready??=sql.begin(async tx=>{
 await tx`select pg_advisory_xact_lock(820261231)`;
 const [{found}]=await tx`select to_regclass('eightbirdie.safety_guard') is not null as found`;
 if(!found)await tx.unsafe(setupSql(schema));
}).catch(error=>{ready=null;throw error;});
const handle=createGateway({db,cronSecret,origins:['https://seongho1203-star.github.io']});
Deno.serve(async req=>{
 try{if(req.method!=='OPTIONS')await prepare();return await handle(req);}
 catch(error){console.error(error);return Response.json({error:'서버를 준비하지 못했습니다. 잠시 후 다시 시도해 주세요.'},{status:503});}
});
