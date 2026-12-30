export const ADMIN_ACTIONS=new Set(['schedule.delete','mission.reset','round.reopen','round.finalize','mission.delete','notice.delete','photo.delete','season.create','season.select','awards.publish','awards.cancel','merit.save','money.reasons']);
export function canAct(actor,action,data={}){
 if(!actor.member)return false;
 const admin=actor.admin===true&&actor.member==='g3';
 if(ADMIN_ACTIONS.has(action))return admin;
 // Financial cells belong to their signed-in member, including for admins.
 if(action==='money.field')return data.member===actor.member;
 if(['mission.draw','mission.redraw','mulligan.use','mission.toggle'].includes(action))return admin||data.member===actor.member;
 return ['round.create','round.edit','score.save','mission.save','notice.add'].includes(action);
}
