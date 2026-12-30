import http from 'node:http';
import {readFileSync,existsSync,statSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import api from '../v2/src/worker.mjs';
import {openLocal} from '../v2/scripts/local-db.mjs';
import {bootEntrance,loadAppStyles,ENTRANCE_STYLE} from '../public/entrance.js';
import {buildBrowserRelease} from './build-module-map.mjs';
import './build-achievement-assets.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const databaseDir=path.join(root,'v2');
if(!existsSync(path.join(databaseDir,'.local/v2.sqlite'))){
  console.error('먼저 npm run setup:local 을 실행해 합성 테스트 DB를 준비하세요.');
  process.exit(1);
}
const previous=process.cwd();process.chdir(databaseDir);
const db=openLocal();process.chdir(previous);
const release=buildBrowserRelease(root),publicDir=path.join(root,'public');
const html=`<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#087f6b"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="에잇버디"><link rel="icon" href="/icons/eightbirdie-golf-v2-32.png"><link rel="apple-touch-icon" href="/icons/eightbirdie-golf-v2-180.png"><link rel="manifest" href="/manifest.json"><title>에잇버디 · 로컬 합성 데이터</title><style id="greetingStyle">${ENTRANCE_STYLE}</style><link rel="preload" href="/fonts/PretendardVariable.woff2" as="font" type="font/woff2" crossorigin><script>window.eightbirdieStylesReady=(${loadAppStyles.toString()})(${JSON.stringify(release.styleFiles)});</script></head><body><script>(${bootEntrance.toString()})();</script><div id="app"><p class="loading">이름을 불러오고 있습니다.</p></div><script type="module" src="${release.entry}"></script></body></html>`;
const types={'.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.html':'text/html; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.wasm':'application/wasm','.gz':'application/gzip','.txt':'text/plain; charset=utf-8'};
const env={MODE:'test',PROJECT_TAG:'eightbirdie-v2-isolated',TEST_DB_TOKEN:'local-synthetic-v2',V2_DB:db,
  ASSETS:{async fetch(request){
    const pathname=decodeURIComponent(new URL(request.url).pathname);
    if(pathname==='/')return new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
    const file=path.resolve(publicDir,'.'+pathname);
    if(!file.startsWith(publicDir+path.sep)||!existsSync(file)||!statSync(file).isFile())return new Response('Not found',{status:404});
    return new Response(readFileSync(file),{headers:{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'}});
  }},
};
const portIndex=process.argv.indexOf('--port');
const port=Number(portIndex>=0?process.argv[portIndex+1]:process.env.PORT||4182);
if(!Number.isInteger(port)||port<1||port>65535)throw Error('Invalid local port');
const server=http.createServer(async(req,res)=>{
  try{
    if(!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(req.headers.host||'')){res.writeHead(403);res.end('Local host only');return;}
    const chunks=[];for await(const chunk of req)chunks.push(chunk);
    const url='http://'+req.headers.host+req.url;
    const request=new Request(url,{method:req.method,headers:req.headers,...(['GET','HEAD'].includes(req.method)?{}:{body:Buffer.concat(chunks)})});
    const pathname=new URL(url).pathname;
    const response=pathname==='/api/bootstrap'||pathname.startsWith('/api/operator/')
      ?new Response('Not found',{status:404}):await api.fetch(request,env);
    res.writeHead(response.status,Object.fromEntries(response.headers));
    res.end(req.method==='HEAD'?undefined:Buffer.from(await response.arrayBuffer()));
  }catch(error){console.error(error.message);res.writeHead(500);res.end('Local development server error');}
});
server.listen(port,'127.0.0.1',()=>console.log(`에잇버디 로컬: http://127.0.0.1:${port} (합성 데이터만 사용)`));
for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>server.close(()=>{db.sqlite.close();process.exit(0);}));
