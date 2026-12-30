// Supabase Edge Function 시작점(Deno). SUPABASE_DB_URL은 Supabase가 자동으로 넣어 준다.
import postgres from 'npm:postgres@3.4.7';
import {postgresD1} from './db.mjs';
import {createGateway} from './gateway.mjs';
const number={to:0,from:[20,1700],serialize:String,parse:Number};
const sql=postgres(Deno.env.get('SUPABASE_DB_URL'),{max:3,idle_timeout:20,prepare:false,types:{number},connection:{search_path:'eightbirdie'}});
const run=target=>async(text,args=[])=>{const r=await target.unsafe(text,args.map(v=>v===undefined?null:v));return {rows:[...r],count:r.count};};
const db=postgresD1({query:run(sql),transaction:fn=>sql.begin(tx=>fn(run(tx)))});
const cronSecret=async()=>(await sql`select value from eightbirdie.server_settings where name='cron_secret'`)[0]?.value;
Deno.serve(createGateway({db,cronSecret,origins:['https://seongho1203-star.github.io']}));
