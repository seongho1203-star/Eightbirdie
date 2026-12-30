// 기존 서버 코드가 쓰는 D1 모양(prepare·bind·batch)을 Postgres 위에 그대로 제공한다.
const cache=new Map();
export function translate(sql){
 if(cache.has(sql))return cache.get(sql);
 let ignore=/^\s*INSERT OR IGNORE/i.test(sql),n=0;
 let text=sql.replace(/^\s*INSERT OR IGNORE/i,'INSERT').replace(/COALESCE\((json_extract\([^)]*\)),0\)=0/g,"COALESCE($1,'0')='0'");
 // 따옴표 안은 건드리지 않는다.
 text=text.split(/('(?:[^']|'')*')/).map((part,i)=>i%2?part:part.replace(/\bIS \?/g,'IS NOT DISTINCT FROM ?').replace(/\?/g,()=>'$'+(++n))).join('');
 if(ignore)text=text.replace(/;\s*$/,'')+' ON CONFLICT DO NOTHING';
 if(cache.size>500)cache.clear();cache.set(sql,text);return text;
}
// driver: {query(sql,args)=>{rows,count}, transaction(fn(query))}
export function postgresD1(driver){
 const statement=(sql,args=[])=>({sql,args,bind:(...values)=>statement(sql,values),
  run:async()=>({meta:{changes:(await driver.query(translate(sql),args)).count}}),
  first:async()=>(await driver.query(translate(sql),args)).rows[0]??null,
  all:async()=>({results:(await driver.query(translate(sql),args)).rows})});
 return {prepare:sql=>statement(sql),
  batch:statements=>driver.transaction(async query=>{
   // SQLite처럼 쓰기 묶음을 하나씩 처리한다. changes()는 바로 앞 문장의 변경 행 수다.
   await query('SELECT pg_advisory_xact_lock(820261230)',[]);
   const out=[];let changes=0;
   for(const s of statements){const r=await query(translate(s.sql).replaceAll('changes()',String(changes)),s.args||[]);changes=r.count;out.push({results:r.rows,meta:{changes:r.count}});}
   return out;
  })};
}
