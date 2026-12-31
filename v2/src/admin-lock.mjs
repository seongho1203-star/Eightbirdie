import {one,stmt,hash} from './db.mjs';
import {fail} from './rules.mjs';
// 이름만 고르는 입장은 그대로 두고, 신성호 관리자 작업에만 비밀번호를 더한다.
// 비밀번호를 정하기 전에는 예전처럼 열려 있고, 정한 뒤에는 기기마다 30분 동안만 풀린다.
export const UNLOCK_MS=30*60e3;
const ITERATIONS=100000,TRIES=5,WAIT_MS=5*60e3,unlockKey=tokenHash=>'unlock:'+tokenHash;
async function derive(password,salt){
 const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits']);
 const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode(salt),iterations:ITERATIONS},key,256);
 return Array.from(new Uint8Array(bits),x=>x.toString(16).padStart(2,'0')).join('');
}
const valid=p=>typeof p==='string'&&p.length>=4&&p.length<=50;
const isOwner=a=>a.id==='g3'&&a.role==='admin';
export async function lockState(db,member,tokenHash){
 if(!isOwner(member))return {};
 const row=await one(db,"SELECT m.password_hash,(SELECT until_at FROM auth_limits WHERE id=?) AS until_at FROM members m WHERE m.id='g3'",unlockKey(tokenHash)),set=!!row?.password_hash;
 const until=set&&row.until_at>Date.now()?Number(row.until_at):0;
 return {passwordSet:set,locked:set&&!until,unlockedUntil:until};
}
const openSession=(db,tokenHash)=>stmt(db,'INSERT INTO auth_limits(id,attempts,until_at) VALUES(?,0,?) ON CONFLICT(id) DO UPDATE SET until_at=excluded.until_at',unlockKey(tokenHash),Date.now()+UNLOCK_MS);
export async function unlockAdmin(db,a,tokenHash,data){
 if(!isOwner(a))fail('신성호님 메뉴입니다.',403);
 const m=await one(db,"SELECT password_hash,salt FROM members WHERE id='g3'");if(!m.password_hash)fail('먼저 비밀번호를 정해 주세요.',409);
 const now=Date.now(),limit=await one(db,"SELECT attempts,until_at FROM auth_limits WHERE id='admin-password'"),recent=limit&&limit.until_at>now;
 if(recent&&limit.attempts>=TRIES)fail('여러 번 틀렸습니다. 5분 뒤에 다시 입력해 주세요.',429);
 // 확인하기 전에 먼저 센다. 동시에 여러 번 찔러도 횟수 제한을 넘지 못한다.
 await stmt(db,"INSERT INTO auth_limits(id,attempts,until_at) VALUES('admin-password',1,?) ON CONFLICT(id) DO UPDATE SET attempts=CASE WHEN auth_limits.until_at>? THEN auth_limits.attempts+1 ELSE 1 END,until_at=excluded.until_at",now+WAIT_MS,now).run();
 if((await one(db,"SELECT attempts FROM auth_limits WHERE id='admin-password'")).attempts>TRIES)fail('여러 번 틀렸습니다. 5분 뒤에 다시 입력해 주세요.',429);
 if(!valid(data.password)||await derive(data.password,m.salt)!==m.password_hash)fail('비밀번호가 맞지 않습니다.',400);
 await db.batch([stmt(db,"DELETE FROM auth_limits WHERE id='admin-password' OR (id LIKE 'unlock:%' AND until_at<=?)",now),openSession(db,tokenHash)]);
 return {ok:true};
}
export async function lockAdmin(db,a,tokenHash){if(!isOwner(a))fail('신성호님 메뉴입니다.',403);await stmt(db,'DELETE FROM auth_limits WHERE id=?',unlockKey(tokenHash)).run();return {ok:true};}
export async function setAdminPassword(db,a,tokenHash,data){
 if(!isOwner(a))fail('신성호님 메뉴입니다.',403);if(a.locked)fail('관리자 비밀번호를 입력해 주세요.',423);
 if(!valid(data.password))fail('비밀번호는 4자 이상 50자 이하로 정해 주세요.');
 const m=await one(db,"SELECT password_hash FROM members WHERE id='g3'"),salt=crypto.randomUUID(),next=await derive(data.password,salt);
 // 바꾸면 다른 기기에서 풀어 둔 것도 모두 다시 잠근다.
 const [changed]=await db.batch([stmt(db,m.password_hash?"UPDATE members SET password_hash=?,salt=?,revision=revision+1 WHERE id='g3' AND password_hash=?":"UPDATE members SET password_hash=?,salt=?,revision=revision+1 WHERE id='g3' AND password_hash IS NULL",next,salt,...(m.password_hash?[m.password_hash]:[])),stmt(db,"DELETE FROM auth_limits WHERE id LIKE 'unlock:%'")]);
 if(changed.meta.changes!==1)fail('다른 기기에서 먼저 비밀번호를 정했습니다.',409);
 await openSession(db,tokenHash).run();return {ok:true};
}
