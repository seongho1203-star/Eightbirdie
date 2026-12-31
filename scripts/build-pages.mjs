// GitHub Pages용 화면을 site/에 만든다. 주소가 /Eightbirdie/ 아래라 '/icons/…' 같은 경로에 앞머리를 붙인다.
import {cpSync,rmSync,readFileSync,writeFileSync,readdirSync,statSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import './build-achievement-assets.mjs';
import {buildBrowserRelease} from './build-module-map.mjs';
import {bootEntrance,loadAppStyles,ENTRANCE_STYLE} from '../public/entrance.js';
const root=fileURLToPath(new URL('../',import.meta.url)),out=path.join(root,process.env.SITE_DIR||'site');
const base=process.env.PAGES_BASE??'/Eightbirdie',api=process.env.EIGHTBIRDIE_API??'https://ayqgsgjpbcziwpdeufpw.supabase.co/functions/v1';
const release=buildBrowserRelease(root);
rmSync(out,{recursive:true,force:true});cpSync(path.join(root,'public'),out,{recursive:true});
for(const old of readdirSync(path.join(out,'releases')))if(old!==release.revision)rmSync(path.join(out,'releases',old),{recursive:true});
const prefix=text=>text.replace(/(["'`(])\/(achievements|club-marks|icons|fonts|ranks|releases|ocr|manifest\.json|sw\.js|achievement-assets\.js|favicon)(?=[\/."'`?)]|$)/g,(_,q,name)=>q+base+'/'+name);
function visit(dir){for(const name of readdirSync(dir)){const file=path.join(dir,name);if(statSync(file).isDirectory()){if(!file.startsWith(path.join(out,'ocr')))visit(file);}else if(/\.(js|css|json)$/.test(name)){const before=readFileSync(file,'utf8'),after=prefix(before);if(after!==before)writeFileSync(file,after);}}}
visit(out);
// 서비스워커: 첫 화면 주소와 알림 이동을 이 앱 주소 안으로 한정한다(같은 github.io에 다른 앱도 있다).
const swFile=path.join(out,'sw.js');let sw=readFileSync(swFile,'utf8');
for(const [from,to]of [
 ['SHELL=["/",',`SHELL=["${base}/",`],["url.pathname==='/',key=navigation?'/':event.request",`url.pathname==='${base}/',key=navigation?'${base}/':event.request`],["cache.put('/',",`cache.put('${base}/',`],
 ['/^\\/releases\\/',`/^${base.replaceAll('/','\\/')}\\/releases\\/`],
 ["new URL(event.notification.data?.url||'/',self.location.origin)",`new URL((event.notification.data?.url||'/').replace(/^\\//,''),self.registration.scope)`],
 ["if(url.origin!==self.location.origin)url=new URL('/',self.location.origin);","if(!url.href.startsWith(self.registration.scope))url=new URL(self.registration.scope);"],
 ['if(new URL(client.url).origin===url.origin)','if(client.url.startsWith(self.registration.scope))'],
]){if(!sw.includes(from))throw Error('서비스워커에서 찾지 못한 줄: '+from);sw=sw.replace(from,to);}
writeFileSync(swFile,sw);
const manifest=JSON.parse(readFileSync(path.join(out,'manifest.json'),'utf8'));manifest.id=manifest.start_url=manifest.scope=base+'/';writeFileSync(path.join(out,'manifest.json'),JSON.stringify(manifest));
const html=`<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#087f6b"><meta name="robots" content="noindex"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="에잇버디"><link rel="icon" href="/icons/eightbirdie-golf-v2-32.png"><link rel="apple-touch-icon" href="/icons/eightbirdie-golf-v2-180.png"><link rel="manifest" href="/manifest.json"><title>에잇버디</title><style id="greetingStyle">${ENTRANCE_STYLE}</style><link rel="preload" href="/fonts/PretendardVariable.woff2" as="font" type="font/woff2" crossorigin><script>window.EIGHTBIRDIE_API=${JSON.stringify(api)};window.eightbirdieStylesReady=(${loadAppStyles.toString()})(${JSON.stringify(release.styleFiles)});</script></head><body><script>(${bootEntrance.toString()})();</script><div id="app"><p class="loading">이름을 불러오고 있습니다.</p></div><script type="module" src="${release.entry}"></script></body></html>`;
writeFileSync(path.join(out,'index.html'),prefix(html));writeFileSync(path.join(out,'.nojekyll'),'');
console.log('GitHub Pages 화면:',path.relative(root,out),base+'/','→',api);
