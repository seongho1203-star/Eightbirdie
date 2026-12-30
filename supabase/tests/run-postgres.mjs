// v2/tests의 서버 테스트를 Postgres 엔진(PGlite)에서 다시 돌린다: npm run test:postgres
import {readFileSync,writeFileSync,readdirSync,rmSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const dir=fileURLToPath(new URL('../../v2/tests/',import.meta.url));
// restore는 로컬 SQLite 백업 파일을 다루는 시험이라 해당이 없다.
const names=readdirSync(dir).filter(n=>n.endsWith('.test.mjs')&&n!=='restore.test.mjs'),made=[];
const call=/(?<!\(\)=>)\b(\w+)\.sqlite\.prepare\((?:"[^"]*"|'[^']*'|`[^`]*`)\)\.(?:get|all|run)\((?:[^()]|\([^()]*\))*\)/g;
let failed=0,passed=0;
try{
 const jobs=names.filter(n=>/fixture\(/.test(readFileSync(dir+n,'utf8'))).map(n=>{
  const source=readFileSync(dir+n,'utf8').replace(/assert\.throws\(\(\)=>(\w+)\.sqlite/g,'await assert.rejects(async()=>$1.sqlite').replace(call,'(await $&)');
  const file=dir+'postgres-copy-'+n.replace('.test.mjs','.mjs');writeFileSync(file,source);made.push(file);return file;});
 const run=async()=>{for(let file;file=jobs.shift();)await new Promise(done=>{let out='';const p=spawn(process.execPath,['--test-reporter=tap',file],{env:{...process.env,EB_DB:'postgres'}});p.stdout.on('data',d=>out+=d);p.stderr.on('data',d=>out+=d);p.on('close',code=>{const bad=(out.match(/^not ok/gm)||[]).length;passed+=(out.match(/^ok/gm)||[]).length;if(code||bad){failed+=bad||1;console.log(out.split('\n').filter(l=>/^not ok|error:|Error|expected:|actual:|mjs:\d+:\d+/.test(l)).slice(0,40).map(l=>l.slice(0,260)).join('\n'));}done();});});};
 await Promise.all([run(),run(),run(),run()]);
}finally{for(const f of made)rmSync(f,{force:true});}
console.log(`Postgres 서버 테스트: 통과 ${passed} · 실패 ${failed}`);process.exitCode=failed?1:0;
