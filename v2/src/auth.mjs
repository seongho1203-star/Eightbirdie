import {one,stmt,hash} from './db.mjs';
import {IDS,fail} from './rules.mjs';
import {lockState} from './admin-lock.mjs';
const SESSION_SECONDS=365*24*60*60;
const random=()=>crypto.randomUUID()+crypto.randomUUID();
const sessionToken=req=>req.headers.get('cookie')?.match(/(?:^|;\s*)ebv2_session=([^;]+)/)?.[1];
export async function actor(req,db){const token=sessionToken(req);if(!token)fail('이름을 선택해 주세요.',401);const member=await one(db,'SELECT m.id,m.name,m.role FROM sessions s JOIN members m ON m.id=s.member_id WHERE s.token_hash=? AND s.expires_at>?',await hash(token),Date.now());if(!member)fail('다시 이름을 선택해 주세요.',401);return {...member,...await lockState(db,member,await hash(token))}}
export const tokenHash=req=>hash(sessionToken(req)||'');
import {FUND_MANAGERS} from '../../public/legacy/league.js';
export const fundManager=a=>{if(!FUND_MANAGERS.includes(a.id))admin(a)};
export const admin=a=>{if(a.id!=='g3'||a.role!=='admin')fail('신성호님 메뉴입니다.',403);if(a.locked)fail('관리자 비밀번호를 입력해 주세요.',423)};
// The club explicitly chose name-only entry. This is a session identity, not proof of identity.
// Roles still come from the fixed server member table; payloads cannot supply a role.
export async function login(req,db,data){
 if(!IDS.includes(data.member))fail('등록된 8명 중 본인 이름을 선택해 주세요.',400);
 const m=await one(db,'SELECT id,name,role FROM members WHERE id=?',data.member);if(!m)fail('등록된 이름을 찾을 수 없습니다.',400);
 const token=random(),previous=sessionToken(req),queries=[];
 if(previous)queries.push(stmt(db,'DELETE FROM sessions WHERE token_hash=?',await hash(previous)));
 queries.push(stmt(db,'DELETE FROM sessions WHERE expires_at<=?',Date.now()),stmt(db,'INSERT INTO sessions(token_hash,member_id,expires_at) VALUES(?,?,?)',await hash(token),m.id,Date.now()+SESSION_SECONDS*1000));
 await db.batch(queries);return {token,member:m};
}
export function cookie(req,value,clear=false){return 'ebv2_session='+value+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+(clear?0:SESSION_SECONDS)+(new URL(req.url).protocol==='https:'?'; Secure':'')}
