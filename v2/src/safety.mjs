import {fail} from './rules.mjs';
export const TEST_TAG='eightbirdie-v2-isolated';
export const LIVE_PROJECT='REPLACE_WITH_NEW_ISOLATED_SITE_PROJECT_ID';
export const INPLACE_PROJECT='REPLACE_WITH_NEW_SITE_PROJECT_ID';
export const isInPlace=e=>e.MODE==='inplace-v2'&&e.PROJECT_TAG==='eightbirdie-v2-inplace-approved'&&e.V2_PROJECT_ID===INPLACE_PROJECT&&e.DB&&e.V2_DB===e.DB&&typeof e.V2_INSTANCE_ID==='string'&&e.V2_INSTANCE_ID.length>=24;
export function resolveRuntime(e){return e.MODE==='inplace-v2'&&e.PROJECT_TAG==='eightbirdie-v2-inplace-approved'&&e.V2_PROJECT_ID===INPLACE_PROJECT&&e.DB&&!e.V2_DB?{...e,V2_DB:e.DB}:e}
export async function assertTarget(env){
 const test=env.MODE==='test'&&env.PROJECT_TAG===TEST_TAG&&env.TEST_DB_TOKEN;
 const live=env.MODE==='live'&&env.PROJECT_TAG==='eightbirdie-v2-live'&&env.V2_PROJECT_ID===LIVE_PROJECT&&typeof env.V2_INSTANCE_ID==='string'&&env.V2_INSTANCE_ID.length>=24;
 const inplace=isInPlace(env);
 if((!test&&!live&&!inplace)||!env.V2_DB||(!inplace&&(env.DB||env.BUCKET))||env.PRODUCTION_DB_ID)fail('운영 연결 또는 확인되지 않은 DB 바인딩: 실행 중단',503);
 const tables=await env.V2_DB.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name IN ('club_state','push_subscriptions')").all();
 if(tables.results.length&&!inplace)fail('운영/레거시 DB 테이블 발견: 실행 중단',503);
 return {instance:live||inplace?env.V2_INSTANCE_ID:env.TEST_DB_TOKEN,mode:live||inplace?'live':'test'};
}
export async function assertIsolated(env){const expected=await assertTarget(env),marker=await env.V2_DB.prepare('SELECT * FROM safety_guard WHERE id=1').first();if(!marker||marker.instance_id!==expected.instance||marker.mode!==expected.mode)fail('V2 DB 식별 불일치: 실행 중단',503);if(isInPlace(env)){const old=await env.V2_DB.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name IN ('club_state','push_subscriptions')").all();if(old.results.length)fail('V2 전환 중입니다. 잠시 후 다시 접속해 주세요.',503)}}
