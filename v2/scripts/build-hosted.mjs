import {readFileSync,mkdirSync,rmSync,cpSync,writeFileSync,readdirSync} from 'node:fs';import path from 'node:path';import {build} from 'esbuild';
const root=process.cwd(),hosting=JSON.parse(readFileSync('.openai/hosting.json','utf8'));
if(hosting.project_id!=='REPLACE_WITH_NEW_ISOLATED_SITE_PROJECT_ID'||hosting.d1!=='V2_DB'||hosting.r2!==null||hosting.static)throw Error('Only the separately registered V2 project is an approved build target');
rmSync('dist',{recursive:true,force:true});mkdirSync('dist/server',{recursive:true});mkdirSync('dist/.openai',{recursive:true});cpSync('public','dist/client',{recursive:true,filter:file=>!file.includes(path.sep+'fixtures')&&!file.endsWith('mobile-review.html')&&!file.endsWith('ocr-lab.html')});
for(const file of ['app.js','index.html']){const p='dist/client/'+file;writeFileSync(p,readFileSync(p,'utf8').replaceAll('분리 테스트','에잇버디 V2'))}
const manifest=JSON.parse(readFileSync('dist/client/manifest.json','utf8'));manifest.id='/eightbirdie-v2';manifest.name='에잇버디 V2';writeFileSync('dist/client/manifest.json',JSON.stringify(manifest));
const queue='dist/client/save-queue.js';writeFileSync(queue,readFileSync(queue,'utf8').replace('eightbirdie-v2-local-queue','eightbirdie-v2-live-queue'));
const sw='dist/client/sw.js';writeFileSync(sw,readFileSync(sw,'utf8').replace('eightbirdie-v2-test-shell-','eightbirdie-v2-live-shell-'));
await build({entryPoints:['src/worker.mjs'],bundle:true,format:'esm',platform:'browser',target:'es2022',outfile:'dist/server/index.js'});
writeFileSync('dist/server/wrangler.json',JSON.stringify({name:'eightbirdie-v2',main:'index.js',compatibility_date:'2026-05-15',assets:{directory:'../client',binding:'ASSETS'}}));
writeFileSync('dist/.openai/hosting.json',JSON.stringify(hosting));
for(const name of readdirSync('dist/client'))if(['.local','.env','test-access.json'].includes(name))throw Error('Private runtime files must never be hosted');
console.log('Separate V2 server build ready; no remote database or deployment changed');
