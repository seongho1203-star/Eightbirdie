// v2/migrations/001의 SQLite 스키마를 Postgres 스키마로 옮긴다. 결과: supabase/schema.sql
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const at=p=>fileURLToPath(new URL(p,import.meta.url));
const lines=readFileSync(at('../v2/migrations/001_normalized.sql'),'utf8').split('\n').filter(x=>x.trim());
const text="to_char(now() at time zone 'utc','YYYY-MM-DD HH24:MI:SS')",iso="to_char(clock_timestamp() at time zone 'utc','YYYY-MM-DD\"T\"HH24:MI:SS.MS\"Z\"')";
const out=[`-- supabase/generate-schema.mjs가 만든 파일입니다. 직접 고치지 마세요.
-- 앱 전용 스키마이며 브라우저(anon)에는 열지 않습니다. 서버 함수만 접속합니다.
create schema if not exists eightbirdie;
revoke all on schema eightbirdie from public;
do $$ begin if exists(select 1 from pg_roles where rolname='anon') then revoke all on schema eightbirdie from anon,authenticated; end if; end $$;
set search_path=eightbirdie;
create or replace function json_valid(v text) returns boolean language plpgsql immutable set search_path='' as $$ begin perform v::jsonb; return true; exception when others then return false; end $$;
create or replace function json_extract(v text,p text) returns text language sql immutable set search_path='' as $$ select case v::jsonb #>> string_to_array(substr(p,3),'.') when 'true' then '1' when 'false' then '0' else v::jsonb #>> string_to_array(substr(p,3),'.') end $$;
create or replace function guard_abort() returns trigger language plpgsql set search_path='' as $$ begin raise exception '%',tg_argv[0]; end $$;`];
const triggers=[];
for(let line of lines){
 if(line.startsWith('PRAGMA'))continue;
 const t=line.match(/^CREATE TRIGGER IF NOT EXISTS (\w+) BEFORE (\w+) ON (\w+)(?: WHEN (.*?))? BEGIN SELECT RAISE\(ABORT,'([^']+)'\); END;$/);
 if(t){const [,name,event,table,when,message]=t;let fn='guard_abort',arg=`'${message}'`;
  if(when){fn='guard_'+name;arg='';const row=event==='DELETE'?'old':'new';out.push(`create or replace function ${fn}() returns trigger language plpgsql set search_path=eightbirdie as $$ begin if (${when}) then raise exception '${message}'; end if; return ${row}; end $$;`);}
  triggers.push(`create or replace trigger ${name} before ${event.toLowerCase()} on ${table} for each row execute function ${fn}(${arg});`);continue;}
 if(line.startsWith('CREATE TRIGGER'))throw Error('옮기지 못한 트리거: '+line);
 if(/^CREATE TABLE IF NOT EXISTS safety_guard/.test(line))line=line.replace("mode='test'","mode IN ('test','live')");
 line=line.replace(/typeof\((\w+)\)='integer' AND /g,'').replace(/DEFAULT\(strftime\([^)]*\)\)/g,'DEFAULT '+iso).replaceAll('DEFAULT CURRENT_TIMESTAMP','DEFAULT '+text)
  .replace(/\b(expires_at|until_at) INTEGER/g,'$1 BIGINT');
 if(/ (fund_ledger|audit_events)\(id TEXT/.test(line))line=line.replace('(id TEXT PRIMARY KEY','(rowid BIGINT GENERATED ALWAYS AS IDENTITY,id TEXT PRIMARY KEY');
 if(line.startsWith('INSERT OR IGNORE'))line=line.replace('INSERT OR IGNORE','INSERT').replace(/;$/,' ON CONFLICT DO NOTHING;');
 out.push(line);
}
out.push(...triggers,'create table if not exists server_settings(name text primary key,value text not null);',"insert into server_settings values('cron_secret',replace(gen_random_uuid()::text||gen_random_uuid()::text,'-','')) on conflict do nothing;","create or replace view sqlite_master as select 'table'::text as type,tablename::text as name from pg_catalog.pg_tables where schemaname='eightbirdie';",
"do $$ declare t record; begin for t in select tablename from pg_catalog.pg_tables where schemaname='eightbirdie' loop execute format('alter table eightbirdie.%I enable row level security',t.tablename); end loop; end $$;",'reset search_path;');
writeFileSync(at('schema.sql'),out.join('\n')+'\n');console.log('supabase/schema.sql',out.length,'문장');
