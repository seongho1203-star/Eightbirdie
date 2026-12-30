const encoder=new TextEncoder();
const MAX_AGE=90*24*60*60;
const enc=bytes=>btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const dec=value=>Uint8Array.from(atob(value.replace(/-/g,'+').replace(/_/g,'/')),char=>char.charCodeAt(0));
const cookieName=req=>new URL(req.url).protocol==='https:'?'__Host-eightbirdie_access':'eightbirdie_access_dev';
async function digest(value){return enc(await crypto.subtle.digest('SHA-256',encoder.encode(value)))}
async function signingKey(config){if(!config.ACCESS_SIGNING_KEY)throw Error('모임 접속 설정이 준비되지 않았습니다.');return crypto.subtle.importKey('raw',encoder.encode(config.ACCESS_SIGNING_KEY),{name:'HMAC',hash:'SHA-256'},false,['sign','verify'])}
const roleKey=(config,role)=>role==='admin'?config.ADMIN_LINK_KEY:config.MEMBER_LINK_KEY;
export async function sameSecret(a,b){if(typeof a!=='string'||typeof b!=='string'||!a||!b)return false;const x=new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(a))),y=new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(b)));let diff=0;for(let i=0;i<x.length;i++)diff|=x[i]^y[i];return diff===0}
export async function roleForToken(token,config){if(typeof token!=='string'||token.length>200)return null;if(await sameSecret(token,config.ADMIN_LINK_KEY))return 'admin';if(await sameSecret(token,config.MEMBER_LINK_KEY))return 'member';return null}
export async function mintSession(role,config,now=Date.now()){if(!['admin','member'].includes(role)||!roleKey(config,role))throw Error('접속 권한을 확인해 주세요.');const data=enc(encoder.encode(JSON.stringify({role,expires:Math.floor(now/1000)+MAX_AGE,version:await digest(roleKey(config,role))})));const signature=enc(await crypto.subtle.sign('HMAC',await signingKey(config),encoder.encode(data)));return data+'.'+signature}
export async function verifySession(value,config,now=Date.now()){try{if(!value||value.length>1000)return null;const [data,signature,extra]=value.split('.');if(!data||!signature||extra)return null;if(!await crypto.subtle.verify('HMAC',await signingKey(config),dec(signature),encoder.encode(data)))return null;const claims=JSON.parse(new TextDecoder().decode(dec(data)));if(!['member','admin'].includes(claims.role)||!Number.isInteger(claims.expires)||claims.expires<=Math.floor(now/1000)||claims.expires>Math.floor(now/1000)+MAX_AGE+60)return null;if(claims.version!==await digest(roleKey(config,claims.role)||''))return null;return {role:claims.role,expires:claims.expires}}catch{return null}}
export function sessionCookie(req,value,remove=false){return cookieName(req)+'='+value+'; Path=/; HttpOnly; SameSite=Lax; Max-Age='+(remove?0:MAX_AGE)+(new URL(req.url).protocol==='https:'?'; Secure':'')}
export async function readSession(req,config){const entries=(req.headers.get('cookie')||'').split(';').map(x=>x.trim());const name=cookieName(req)+'=';const raw=entries.find(x=>x.startsWith(name));return raw?verifySession(raw.slice(name.length),config):null}
const identityName=req=>new URL(req.url).protocol==='https:'?'__Host-eightbirdie_member':'eightbirdie_member_dev';
export async function mintIdentity(member,config,now=Date.now()){
 if(!/^g[1-8]$/.test(member))throw Error('본인 이름을 선택해 주세요.');
 const data=enc(encoder.encode(JSON.stringify({purpose:'identity',member,expires:Math.floor(now/1000)+MAX_AGE,version:await digest(config.MEMBER_LINK_KEY||'')})));
 return data+'.'+enc(await crypto.subtle.sign('HMAC',await signingKey(config),encoder.encode(data)));
}
export async function verifyIdentity(value,config,now=Date.now()){
 try{if(!value||value.length>1000)return null;const [data,signature,extra]=value.split('.');if(!data||!signature||extra)return null;
 if(!await crypto.subtle.verify('HMAC',await signingKey(config),dec(signature),encoder.encode(data)))return null;
 const c=JSON.parse(new TextDecoder().decode(dec(data)));
 if(c.purpose!=='identity'||!/^g[1-8]$/.test(c.member)||!Number.isInteger(c.expires)||c.expires<=Math.floor(now/1000)||c.expires>Math.floor(now/1000)+MAX_AGE+60||c.version!==await digest(config.MEMBER_LINK_KEY||''))return null;
 return c.member}catch{return null}
}
export function identityCookie(req,value){return identityName(req)+'='+value+'; Path=/; HttpOnly; SameSite=Lax; Max-Age='+MAX_AGE+(new URL(req.url).protocol==='https:'?'; Secure':'')}
export async function readIdentity(req,config){let raw=(req.headers.get('cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(identityName(req)+'='));return raw?verifyIdentity(raw.slice(identityName(req).length+1),config):null}
export function inviteUrl(req,config,role='member'){const token=roleKey(config,role);if(!token)return null;return new URL(req.url).origin+'/#join='+encodeURIComponent(token)}
/** @param {'admin'|'member'|null} [role] */
export function manifest(req,config,role=null){const start=role?'/#join='+encodeURIComponent(roleKey(config,role)||''):'/';return {id:'/',name:'에잇버디 · 8인 골프리그',short_name:'에잇버디',lang:'ko',start_url:start,scope:'/',display:'standalone',background_color:'#f5f7f5',theme_color:'#124e3d',icons:[{"src":"/icons/eightbirdie-golf-v2-192.png","sizes":"192x192","type":"image/png","purpose":"any"},{"src":"/icons/eightbirdie-golf-v2-512.png","sizes":"512x512","type":"image/png","purpose":"any"},{"src":"/icons/eightbirdie-golf-v2-maskable-512.png","sizes":"512x512","type":"image/png","purpose":"maskable"}]}}
