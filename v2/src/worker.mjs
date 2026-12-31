import {inplaceBootstrap,inplaceExport,inplaceVerify} from './inplace.mjs';
import {bootstrap} from './bootstrap.mjs';
import {assertIsolated,resolveRuntime,isInPlace} from './safety.mjs';
import {actor,login,cookie,tokenHash} from './auth.mjs';
import {lockAdmin,unlockAdmin,setAdminPassword} from './admin-lock.mjs';
import {state,action} from './service.mjs';
import {all,stmt,hash} from './db.mjs';
import {roundWeather} from './league-weather.mjs';
import {pushKey,subscribePush,unsubscribePush,pushDevices,revokePush} from './league-push.mjs';
const readBody=async req=>{const raw=await req.text();if(raw.length>200000)throw Object.assign(Error('요청 크기 제한 초과'),{status:413});return JSON.parse(raw)};
const reply=(data,status=200,extra={})=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...extra}});
export default {async fetch(req,env){
 try{
  env=resolveRuntime(env);const url=new URL(req.url),path=url.pathname;
  if(path==='/api/bootstrap'&&req.method==='POST')return reply(await (isInPlace(env)?inplaceBootstrap(req,env):bootstrap(req,env)));
  if(path==='/api/operator/export'&&req.method==='GET')return reply(await inplaceExport(req,env));
  if(path==='/api/operator/verify'&&req.method==='POST')return reply(await inplaceVerify(req,env));
  await assertIsolated(env);
  if(!path.startsWith('/api/'))return env.ASSETS.fetch(req);
  if(req.method!=='GET'&&req.headers.get('Origin')!==url.origin)return reply({error:'동일 출처 요청만 허용합니다.'},403);
  if(Number(req.headers.get('Content-Length')||0)>200000)return reply({error:'요청 크기 제한 초과'},413);
  if(path==='/api/members'&&req.method==='GET')return reply({members:await all(env.V2_DB,'SELECT id,name FROM members ORDER BY id')});
  if(path==='/api/login'&&req.method==='POST'){const data=await readBody(req),r=await login(req,env.V2_DB,data);return reply({member:r.member},200,{'Set-Cookie':cookie(req,r.token)})}
  const a=await actor(req,env.V2_DB);
  if(path==='/api/admin/unlock'&&req.method==='POST')return reply(await unlockAdmin(env.V2_DB,a,await tokenHash(req),await readBody(req)));
  if(path==='/api/admin/lock'&&req.method==='POST')return reply(await lockAdmin(env.V2_DB,a,await tokenHash(req)));
  if(path==='/api/admin/password'&&req.method==='POST')return reply(await setAdminPassword(env.V2_DB,a,await tokenHash(req),await readBody(req)));
  if(path==='/api/weather'&&req.method==='GET')return reply(await roundWeather(await state(env.V2_DB,a),url.searchParams.get('roundId')));
  if(path==='/api/push/key'&&req.method==='GET')return reply(await pushKey(env.V2_DB));
  if(path==='/api/push/devices'&&req.method==='GET')return reply(await pushDevices(env.V2_DB,a));
  if(path==='/api/push/subscribe'&&req.method==='POST'){const data=await readBody(req);return reply(await subscribePush(env.V2_DB,a,data.subscription,data.label));}
  if(path==='/api/push/unsubscribe'&&req.method==='POST'){const data=await readBody(req);return reply(await unsubscribePush(env.V2_DB,a,data.endpoint));}
  if(path==='/api/push/revoke'&&req.method==='POST'){const data=await readBody(req);return reply(await revokePush(env.V2_DB,a,data.id));}
  if(path==='/api/state'&&req.method==='GET')return reply({...await state(env.V2_DB,a),mode:env.MODE==='live'||isInPlace(env)?'live':'isolated-synthetic-test'});
  if(path==='/api/action'&&req.method==='POST')return reply(await action(env.V2_DB,a,await readBody(req)));
  if(path==='/api/logout'&&req.method==='POST'){const token=req.headers.get('cookie')?.match(/(?:^|;\s*)ebv2_session=([^;]+)/)?.[1];if(token)await stmt(env.V2_DB,'DELETE FROM sessions WHERE token_hash=?',await hash(token)).run();return reply({ok:true},200,{'Set-Cookie':cookie(req,'',true)})}
  return reply({error:'요청을 찾지 못했습니다.'},404);
 }catch(e){return reply({error:e.message,status:e.status||400,details:e.details},e.status||400)}
}};
