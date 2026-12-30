export const MEMBER_KEY='eightbirdie_my_member';
const valid=id=>/^g[1-8]$/.test(id||'');
export function rememberedMember(storage=globalThis.localStorage){try{const id=storage.getItem(MEMBER_KEY);return valid(id)?id:null}catch{return null}}
export function rememberMember(id,storage=globalThis.localStorage){if(!valid(id))return;try{storage.setItem(MEMBER_KEY,id)}catch{}}
export function forgetMember(storage=globalThis.localStorage){try{storage.removeItem(MEMBER_KEY)}catch{}}
export async function restoreMemberSession(request,storage=globalThis.localStorage){
 try{const state=await request('state');rememberMember(state.member.id,storage);return state}
 catch(error){
  const member=rememberedMember(storage);if(error.status!==401||!member)throw error;
  // The club uses name-only entry. Renew an expired session using that same choice.
  await request('login',{member});const state=await request('state');rememberMember(state.member.id,storage);return state;
 }
}
