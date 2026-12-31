importScripts('/achievement-assets.js?v=ec70f912a241050ae620');
const PREFIX='eightbirdie-v2-live-shell-',CACHE=PREFIX+'da45f3e94b902aee',ART_CACHE='eightbirdie-art-v1';
const SHELL=["/","/releases/da45f3e94b902aee/app.js","/releases/da45f3e94b902aee/club-ko.js","/releases/da45f3e94b902aee/club-marks.js","/releases/da45f3e94b902aee/club-state.js","/releases/da45f3e94b902aee/course-catalog.js","/releases/da45f3e94b902aee/eagle-celebration.js","/releases/da45f3e94b902aee/entrance.js","/releases/da45f3e94b902aee/extra-trophy-art.js","/releases/da45f3e94b902aee/league-model.js","/releases/da45f3e94b902aee/league-rules.js","/releases/da45f3e94b902aee/league-views.js","/releases/da45f3e94b902aee/league.js","/releases/da45f3e94b902aee/legacy/achievement-art.js","/releases/da45f3e94b902aee/legacy/badge-engine.js","/releases/da45f3e94b902aee/legacy/badge-pool.js","/releases/da45f3e94b902aee/legacy/club-features.js","/releases/da45f3e94b902aee/legacy/icons.js","/releases/da45f3e94b902aee/legacy/jtfag-views.js","/releases/da45f3e94b902aee/legacy/league.js","/releases/da45f3e94b902aee/legacy/mission-pool.js","/releases/da45f3e94b902aee/legacy/score-ocr.js","/releases/da45f3e94b902aee/legacy/scorecard.js","/releases/da45f3e94b902aee/legacy/table-ocr.js","/releases/da45f3e94b902aee/member-grade.js","/releases/da45f3e94b902aee/member-session.js","/releases/da45f3e94b902aee/mission-effects.js","/releases/da45f3e94b902aee/modal-scroll.js","/releases/da45f3e94b902aee/ocr-client.js","/releases/da45f3e94b902aee/passport-view.js","/releases/da45f3e94b902aee/passports.js","/releases/da45f3e94b902aee/rank-badge-art.js","/releases/da45f3e94b902aee/round-completion.js","/releases/da45f3e94b902aee/round-schedule.js","/releases/da45f3e94b902aee/round-weather.js","/releases/da45f3e94b902aee/save-queue.js","/releases/da45f3e94b902aee/schedule-dialog.js","/releases/da45f3e94b902aee/schedules.js","/releases/da45f3e94b902aee/tab-swipe.js","/releases/da45f3e94b902aee/trophy-view.js","/releases/da45f3e94b902aee/league-interface.css","/releases/da45f3e94b902aee/jtfag.css","/releases/da45f3e94b902aee/schedule-dialog.css","/releases/da45f3e94b902aee/eightbirdie-theme.css","/achievement-assets.js","/manifest.json","/fonts/PretendardVariable.woff2"];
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
