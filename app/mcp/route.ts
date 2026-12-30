import {env} from 'cloudflare:workers';
import {resolveRuntime,assertIsolated} from '@/v2/src/safety.mjs';
import {state} from '@/v2/src/service.mjs';
import {sendDueNotifications,pushDevices} from '@/v2/src/league-push.mjs';
export const dynamic='force-dynamic';
const tools=[{name:'notification_status',description:'Read EightBirdie reminder readiness and the number of active opted-in devices. Does not send notifications.',inputSchema:{type:'object',properties:{},additionalProperties:false}},{name:'send_due_round_notifications',description:'Deliver only due EightBirdie round and one-hour mission reminders to opted-in devices. Deduplicates each device and event. No arbitrary messages or destinations are accepted.',inputSchema:{type:'object',properties:{},additionalProperties:false}}];
export async function POST(req:Request){let id:any=null;try{const body=await req.json();id=body.id??null;let result:any;
 if(body.method==='server/discover')result={supportedVersions:['2026-07-28'],capabilities:{tools:{}}};
 else if(body.method==='initialize')result={protocolVersion:'2025-03-26',capabilities:{tools:{}},serverInfo:{name:'EightBirdie Reminders',version:'1.0.0'}};
 else if(body.method==='tools/list')result={tools};
 else if(body.method==='notifications/initialized')return new Response(null,{status:202});
 else if(body.method==='tools/call'){
  if(!req.headers.get('oai-authenticated-user-id'))return Response.json({jsonrpc:'2.0',id,error:{code:-32001,message:'Sign in with ChatGPT is required.'}},{status:401});
  if(body.params?.arguments&&Object.keys(body.params.arguments).length)throw Error('This tool takes no arguments.');const runtime=resolveRuntime(env);await assertIsolated(runtime);const db=runtime.V2_DB,actor={id:'g3',role:'admin'},name=body.params?.name;let output;
  if(name==='notification_status'){const devices=await pushDevices(db,actor);output={ready:true,activeDevices:devices.devices.length};}
  else if(name==='send_due_round_notifications')output=await sendDueNotifications(db,await state(db,actor));else throw Error('Unknown tool');
  result={content:[{type:'text',text:JSON.stringify(output)}]};
 }else return Response.json({jsonrpc:'2.0',id,error:{code:-32601,message:'Method not found'}});
 return Response.json({jsonrpc:'2.0',id,result},{headers:{'Cache-Control':'no-store'}});
 }catch{return Response.json({jsonrpc:'2.0',id,error:{code:-32603,message:'Reminder service is temporarily unavailable.'}});}}
