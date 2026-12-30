// GitHub Pages 화면 ↔ Supabase 함수 사이의 문. 업무 규칙은 v2/src/worker.mjs가 그대로 맡는다.
// 화면과 서버의 주소가 달라 쿠키를 못 쓰므로, 같은 세션 값을 x-eightbirdie-session 헤더로 주고받는다.
import worker from '../../../v2/src/worker.mjs';
import {state} from '../../../v2/src/service.mjs';
import {sendDueNotifications} from '../../../v2/src/league-push.mjs';
import {LIVE_PROJECT} from '../../../v2/src/safety.mjs';
export const INSTANCE='supabase-eightbirdie-'+LIVE_PROJECT;
export function createGateway({db,origins,cronSecret}){
 const env={MODE:'live',PROJECT_TAG:'eightbirdie-v2-live',V2_PROJECT_ID:LIVE_PROJECT,V2_INSTANCE_ID:INSTANCE,V2_DB:db,ASSETS:{fetch:()=>new Response('Not found',{status:404})}};
 return async function(req){
  const origin=req.headers.get('Origin'),allowed=origins.includes(origin),url=new URL(req.url),path=url.pathname;
  const cors=allowed?{'Access-Control-Allow-Origin':origin,'Vary':'Origin','Access-Control-Allow-Headers':'content-type,x-eightbirdie-session','Access-Control-Allow-Methods':'GET,POST,OPTIONS','Access-Control-Max-Age':'86400'}:{};
  const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store',...cors}});
  if(req.method==='OPTIONS')return new Response(null,{status:allowed?204:403,headers:cors});
  if(path==='/api/cron'&&req.method==='POST'){
   if(!cronSecret||req.headers.get('x-cron-secret')!==await cronSecret())return reply({error:'권한이 없습니다.'},403);
   return reply(await sendDueNotifications(db,await state(db,{id:'g3',role:'admin'})));
  }
  if(path==='/api/bootstrap'||path.startsWith('/api/operator/')||!path.startsWith('/api/'))return reply({error:'요청을 찾지 못했습니다.'},404);
  if(!allowed)return reply({error:'허용한 화면에서만 사용할 수 있습니다.'},403);
  const inner=new URL(path+url.search,'https://eightbirdie.internal'),headers={Origin:inner.origin,'Content-Type':'application/json'},session=req.headers.get('x-eightbirdie-session');
  if(session&&/^[A-Za-z0-9-]{20,200}$/.test(session))headers.Cookie='ebv2_session='+session;
  const res=await worker.fetch(new Request(inner,{method:req.method,headers,...(req.method==='GET'?{}:{body:await req.text()})}),env);
  const data=await res.json(),cookie=res.headers.get('Set-Cookie');
  if(cookie&&res.ok)data.session=cookie.match(/ebv2_session=([^;]*)/)?.[1]||'';
  return reply(data,res.status);
 };
}
