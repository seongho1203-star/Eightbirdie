import {env} from 'cloudflare:workers';
import api from '@/v2/src/worker.mjs';
export const dynamic='force-dynamic';
async function handle(req:Request){const path=new URL(req.url).pathname;if(path==='/api/bootstrap'||path.startsWith('/api/operator/'))return Response.json({error:'요청을 찾지 못했습니다.'},{status:404,headers:{'Cache-Control':'no-store'}});if(new URL(req.url).pathname==='/api/manifest'&&req.method==='GET')return Response.json({id:'/',name:'에잇버디',short_name:'에잇버디',start_url:'/',scope:'/',display:'standalone',theme_color:'#124e3d',icons:[{src:'/icons/eightbirdie-golf-v2-192.png',sizes:'192x192',type:'image/png'},{src:'/icons/eightbirdie-golf-v2-512.png',sizes:'512x512',type:'image/png'}]},{headers:{'Cache-Control':'no-store'}});return api.fetch(req,env)}
export const GET=handle;export const POST=handle;export const DELETE=handle;
