import {PGlite} from '@electric-sql/pglite';
import {readFileSync} from 'node:fs';
import {postgresD1} from '../functions/api/db.mjs';
const schema=readFileSync(new URL('../schema.sql',import.meta.url),'utf8');
const shape=r=>({rows:r.rows,count:r.rows.length||r.affectedRows||0});
export async function pgDb(){
 const pg=new PGlite();await pg.exec(schema);await pg.exec(schema);await pg.exec('set search_path=eightbirdie');
 const parsers={20:Number,1700:Number},run=target=>async(sql,args=[])=>shape(await target.query(sql,args,{parsers}));
 const db=postgresD1({query:run(pg),transaction:fn=>pg.transaction(tx=>fn(run(tx)))}),prepare=db.prepare;
 // 공용 fixture가 넣는 SQLite 스키마 문장은 건너뛴다. 위에서 이미 만들었다.
 const nothing={run:async()=>({meta:{changes:0}})};
 db.prepare=sql=>/^(PRAGMA|CREATE )/.test(sql)?nothing:prepare(sql.replace('INTO safety_guard VALUES','INTO safety_guard(id,instance_id,mode) VALUES'));
 // 테스트가 직접 부르는 f.sqlite 자리. PGlite는 순서대로 처리하므로 쓰기는 다음 요청보다 먼저 반영된다.
 db.pg=pg;db.sqlite={close(){},exec:sql=>pg.exec(sql),prepare:sql=>{const s=prepare(sql);return {run:(...a)=>s.bind(...a).run(),get:(...a)=>s.bind(...a).first(),all:(...a)=>s.bind(...a).all().then(r=>r.results)}}};return db;
}
