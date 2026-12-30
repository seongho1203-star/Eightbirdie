importScripts('/achievement-assets.js?v=41aa7c13c5788bf107dc');
const PREFIX='eightbirdie-v2-live-shell-',CACHE=PREFIX+'7c506262e5976692',ART_CACHE='eightbirdie-art-v1';
const SHELL=["/","/releases/7c506262e5976692/app.js","/releases/7c506262e5976692/club-state.js","/releases/7c506262e5976692/course-catalog.js","/releases/7c506262e5976692/eagle-celebration.js","/releases/7c506262e5976692/entrance.js","/releases/7c506262e5976692/extra-trophy-art.js","/releases/7c506262e5976692/league-model.js","/releases/7c506262e5976692/league-rules.js","/releases/7c506262e5976692/league-views.js","/releases/7c506262e5976692/league.js","/releases/7c506262e5976692/legacy/achievement-art.js","/releases/7c506262e5976692/legacy/badge-engine.js","/releases/7c506262e5976692/legacy/badge-pool.js","/releases/7c506262e5976692/legacy/club-features.js","/releases/7c506262e5976692/legacy/icons.js","/releases/7c506262e5976692/legacy/jtfag-views.js","/releases/7c506262e5976692/legacy/league.js","/releases/7c506262e5976692/legacy/mission-pool.js","/releases/7c506262e5976692/legacy/score-ocr.js","/releases/7c506262e5976692/legacy/scorecard.js","/releases/7c506262e5976692/legacy/table-ocr.js","/releases/7c506262e5976692/member-grade.js","/releases/7c506262e5976692/member-session.js","/releases/7c506262e5976692/mission-effects.js","/releases/7c506262e5976692/modal-scroll.js","/releases/7c506262e5976692/ocr-client.js","/releases/7c506262e5976692/rank-badge-art.js","/releases/7c506262e5976692/round-completion.js","/releases/7c506262e5976692/round-schedule.js","/releases/7c506262e5976692/round-weather.js","/releases/7c506262e5976692/save-queue.js","/releases/7c506262e5976692/schedule-dialog.js","/releases/7c506262e5976692/schedules.js","/releases/7c506262e5976692/tab-swipe.js","/releases/7c506262e5976692/trophy-view.js","/releases/7c506262e5976692/league-interface.css","/releases/7c506262e5976692/jtfag.css","/releases/7c506262e5976692/schedule-dialog.css","/releases/7c506262e5976692/eightbirdie-theme.css","/achievement-assets.js","/manifest.json","/fonts/PretendardVariable.woff2"];
const artworks=new Map(self.EIGHTBIRDIE_ART.files.map(file=>[file.url,file])),artworkKey=file=>file.url+'?art_rev='+file.revision,downloading=new Map();
let warming;
async function artworkResponse(file){const cache=await caches.open(ART_CACHE),key=artworkKey(file),saved=await cache.match(key);if(saved)return saved;if(!downloading.has(key))downloading.set(key,(async()=>{try{const response=await fetch(file.url,{cache:'reload'});if(response.ok)await cache.put(key,response.clone());return response}finally{downloading.delete(key)}})());return (await downloading.get(key)).clone()}
async function warmArtwork(){if(warming)return warming;warming=(async()=>{const files=[...artworks.values()];let index=0;await Promise.all(Array.from({length:4},async()=>{while(index<files.length){const file=files[index++];try{await artworkResponse(file)}catch{}}}))})();try{await warming}finally{warming=null}}
async function tidyArtwork(){const cache=await caches.open(ART_CACHE),files=[...artworks.values()];if(!(await Promise.all(files.map(file=>cache.match(artworkKey(file))))).every(Boolean))return;const keep=new Set(files.map(file=>new URL(artworkKey(file),self.location.origin).href));await Promise.all((await cache.keys()).filter(request=>!keep.has(request.url)).map(request=>cache.delete(request)))}
self.addEventListener('install',event=>event.waitUntil((async()=>{await (await caches.open(CACHE)).addAll(SHELL.map(path=>new Request(new URL(path,self.location.origin),{cache:'reload'})));await warmArtwork();await self.skipWaiting()})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{await Promise.all((await caches.keys()).filter(key=>key.startsWith(PREFIX)&&key!==CACHE).map(key=>caches.delete(key)));await warmArtwork();await tidyArtwork();await self.clients.claim()})()));
self.addEventListener('message',event=>{if(event.data?.type==='CACHE_ACHIEVEMENTS')event.waitUntil(warmArtwork())});
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url);
 if(url.origin!==self.location.origin||event.request.method!=='GET'||url.pathname.startsWith('/api/')||url.pathname.startsWith('/fixtures/'))return;
 const file=artworks.get(url.pathname);
 if(file){event.respondWith(artworkResponse(file).catch(()=>new Response('그림을 다시 연결한 뒤 불러와 주세요.',{status:503})));return;}
 let refresh=Promise.resolve();
 const response=(async()=>{
  const cache=await caches.open(CACHE),navigation=event.request.mode==='navigate'&&url.pathname==='/',key=navigation?'/':event.request;
  const saved=await cache.match(key);
  // Content-addressed modules are immutable. A cached entry shell paints now,
  // while its replacement is fetched for the next entry in the background.
  if(saved&&(navigation||/^\/releases\/[a-f0-9]{16}\//.test(url.pathname)||url.pathname.startsWith('/fonts/'))){
   if(navigation)refresh=(async()=>{try{const response=await fetch(event.request,{cache:'reload'});if(response.ok)await cache.put('/',response.clone());}catch{}})();
   return saved;
  }
  try{const response=await fetch(event.request,{cache:'reload'});if(response.ok)await cache.put(key,response.clone()).catch(()=>{});return response;}
  catch{return saved||new Response('오프라인에서 아직 저장되지 않은 화면입니다.',{status:503});}
 })();
 event.respondWith(response);event.waitUntil(response.then(()=>refresh).catch(()=>{}));
});

self.addEventListener('push',event=>{let data={};try{data=event.data?.json()||{}}catch{}event.waitUntil(self.registration.showNotification(data.title||'에잇버디',{body:data.body||'라운드 일정을 확인해 주세요.',icon:'/icons/eightbirdie-golf-v2-192.png',badge:'/icons/eightbirdie-golf-v2-32.png',tag:data.tag||'eightbirdie-round',renotify:false,data:{url:data.url||'/'}}));});
self.addEventListener('notificationclick',event=>{event.notification.close();event.waitUntil((async()=>{let url=new URL(event.notification.data?.url||'/',self.location.origin);if(url.origin!==self.location.origin)url=new URL('/',self.location.origin);const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});for(const client of windows){if(new URL(client.url).origin===url.origin){await client.navigate(url.href);return client.focus();}}return self.clients.openWindow(url.href);})());});
