import webpush from 'web-push';
import {one,all,stmt,hash} from './db.mjs';
import {fail} from './rules.mjs';
import {admin} from './auth.mjs';
const origin='https://eightbirdie-league.shinseongho.chatgpt.site',decode=row=>row&&JSON.parse(row.payload_json);
async function put(db,key,value){const text=JSON.stringify(value);return stmt(db,'INSERT INTO legacy_records(source_key,payload_json,source_hash) VALUES(?,?,?) ON CONFLICT(source_key) DO UPDATE SET payload_json=excluded.payload_json,source_hash=excluded.source_hash',key,text,await hash(text)).run();}
async function vapid(db){let row=await one(db,"SELECT payload_json FROM legacy_records WHERE source_key='push:vapid'");if(!row){const keys=webpush.generateVAPIDKeys(),text=JSON.stringify(keys);await stmt(db,"INSERT OR IGNORE INTO legacy_records(source_key,payload_json,source_hash) VALUES('push:vapid',?,?)",text,await hash(text)).run();row=await one(db,"SELECT payload_json FROM legacy_records WHERE source_key='push:vapid'");}return decode(row);}
export function validPushSubscription(sub){try{const url=new URL(sub.endpoint),allowed=url.hostname==='fcm.googleapis.com'||url.hostname==='web.push.apple.com'||url.hostname.endsWith('.push.apple.com')||url.hostname==='updates.push.services.mozilla.com'||url.hostname.endsWith('.notify.windows.com');return url.protocol==='https:'&&url.port===''&&!url.username&&!url.password&&allowed&&/^[A-Za-z0-9_-]{87}=?$/.test(sub.keys?.p256dh||'')&&/^[A-Za-z0-9_-]{22}={0,2}$/.test(sub.keys?.auth||'');}catch{return false;}}
export async function pushKey(db){return {publicKey:(await vapid(db)).publicKey};}
export async function subscribePush(db,a,sub,label){if(!validPushSubscription(sub))fail('기기 알림 구독 정보가 올바르지 않습니다.');const id=await hash(sub.endpoint),key='push:sub:'+id,old=decode(await one(db,'SELECT payload_json FROM legacy_records WHERE source_key=?',key));await put(db,key,{id,member:a.id,subscription:sub,label:String(label||'브라우저').slice(0,80),active:true,createdAt:old?.createdAt||new Date().toISOString()});return {ok:true,id};}
export async function unsubscribePush(db,a,endpoint){const id=await hash(String(endpoint)),key='push:sub:'+id,old=decode(await one(db,'SELECT payload_json FROM legacy_records WHERE source_key=?',key));if(old&&old.member!==a.id)fail('본인 기기만 해제할 수 있습니다.',403);if(old)await put(db,key,{...old,active:false});return {ok:true};}
export async function pushDevices(db,a){admin(a);const rows=(await all(db,"SELECT payload_json FROM legacy_records WHERE source_key LIKE 'push:sub:%'")).map(decode).filter(x=>x.active);return {devices:rows.map(({id,member,label,createdAt})=>({id,member,label,createdAt}))};}
export async function revokePush(db,a,id){admin(a);const key='push:sub:'+id,old=decode(await one(db,'SELECT payload_json FROM legacy_records WHERE source_key=?',key));if(old)await put(db,key,{...old,active:false});return {ok:true};}
export function dueNotifications(current,prefs,timestamp){
 const events=[...current.rounds.filter(r=>r.status==='open').map(r=>({...r,date:r.played_on,time:current.schedule[r.id]?.time||'08:00'})),...Object.values(current.features).filter(r=>r.kind==='schedule'&&!r.roundId&&!r.cancelled)],due=[];
 for(const r of events){const tee=Date.parse(r.date+'T'+(r.time||'08:00')+':00+09:00');if(!Number.isFinite(tee)||tee<timestamp)continue;const reminders=(prefs.days||[1,0]).map(days=>({kind:'day-'+days,at:Date.parse(r.date+'T'+String(prefs.hour??9).padStart(2,'0')+':'+String(prefs.minute??0).padStart(2,'0')+':00+09:00')-days*864e5}));if(prefs.oneHour!==false)reminders.push({kind:'mission',at:tee-3600e3});
  for(const reminder of reminders)if(reminder.at<=timestamp&&timestamp-reminder.at<15*60e3)due.push({event:r,kind:reminder.kind,key:[r.id,r.date,r.time,reminder.kind].join(':'),title:reminder.kind==='mission'?'티오프 1시간 전 · 미션을 받아 주세요':'에잇버디 라운드 안내',body:`${r.seq?r.seq+'차 · ':''}${r.course} · ${r.date} ${r.time}`,url:reminder.kind==='mission'?'/?tab=missions':'/?tab=round'});
 }
 return due;
}
export async function sendDueNotifications(db,current,{timestamp=Date.now(),send=fetch}={}){
 const subs=(await all(db,"SELECT payload_json FROM legacy_records WHERE source_key LIKE 'push:sub:%'")).map(decode).filter(x=>x.active),result={activeDevices:subs.length,due:0,sent:0,expired:0,failed:0};if(!subs.length)return result;const keys=await vapid(db);
 for(const sub of subs.slice(0,40)){
  if(!validPushSubscription(sub.subscription))continue;const prefs=current.features['feature:notify:'+sub.member]||{days:[1,0],hour:9,minute:0,oneHour:true};
  for(const item of dueNotifications(current,prefs,timestamp)){
   result.due++;const tag=await hash(sub.id+':'+item.key),key='push:sent:'+tag,existing=decode(await one(db,'SELECT payload_json FROM legacy_records WHERE source_key=?',key));if(existing&&existing.status!=='retry')continue;if(existing?.attempts>=3)continue;
   const claim={status:'sending',at:timestamp,attempts:(existing?.attempts||0)+1},json=JSON.stringify(claim),claimResult=existing?await stmt(db,'UPDATE legacy_records SET payload_json=?,source_hash=? WHERE source_key=? AND payload_json=?',json,await hash(json),key,JSON.stringify(existing)).run():await stmt(db,'INSERT OR IGNORE INTO legacy_records(source_key,payload_json,source_hash) VALUES(?,?,?)',key,json,await hash(json)).run();if(!claimResult.meta?.changes)continue;
   try{const payload=JSON.stringify({title:item.title,body:item.body,url:item.url,tag}),details=webpush.generateRequestDetails(sub.subscription,payload,{TTL:3600,urgency:'normal',contentEncoding:'aes128gcm',vapidDetails:{subject:origin,publicKey:keys.publicKey,privateKey:keys.privateKey}}),response=await send(details.endpoint,{method:'POST',headers:details.headers,body:details.body,signal:AbortSignal.timeout(10000)});
    if(response.ok){result.sent++;await put(db,key,{...claim,status:'sent'});}else if(response.status===404||response.status===410){result.expired++;await put(db,'push:sub:'+sub.id,{...sub,active:false});await put(db,key,{...claim,status:'expired'});}else{result.failed++;await put(db,key,{...claim,status:response.status>=500||response.status===429?'retry':'failed'});}
   }catch{result.failed++;await put(db,key,{...claim,status:'retry'});}
  }
 }
 return result;
}
