// 비어 있는 새 DB를 한 번만 준비한다. 이미 준비된 DB에는 아무것도 하지 않는다.
import {IDS,RULES} from '../../../v2/src/rules.mjs';
import {INSTANCE} from './gateway.mjs';
export const NAMES=['이관교','서승진','신성호','박승수','심영선','김지수','김지명','김영란'];
// one(sql): 여러 문장을 한 트랜잭션으로 실행한다.
export function setupSql(schema){
 const q=v=>"'"+String(v).replaceAll("'","''")+"'";
 return schema+`
insert into eightbirdie.safety_guard(id,instance_id,mode) values(1,${q(INSTANCE)},'live') on conflict do nothing;
insert into eightbirdie.rule_versions(id,definition_json) values(${q(RULES.version)},${q(JSON.stringify(RULES))}) on conflict do nothing;
insert into eightbirdie.members(id,name,role,salt) values ${IDS.map((id,i)=>`(${q(id)},${q(NAMES[i])},${q(id==='g3'?'admin':'member')},gen_random_uuid()::text)`).join(',')} on conflict do nothing;
`;
}
