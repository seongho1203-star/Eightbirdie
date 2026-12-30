// Supabase 함수 코드를 한 파일로 묶는다: supabase/functions/api/bundle.js
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const {build}=createRequire(new URL('../v2/package.json',import.meta.url))('esbuild');
const at=p=>fileURLToPath(new URL(p,import.meta.url));
await build({entryPoints:[at('../supabase/functions/api/server.mjs')],outfile:at('../supabase/functions/api/bundle.js'),bundle:true,format:'esm',platform:'neutral',target:'esnext',minify:true,charset:'utf8',loader:{'.sql':'text'},
 plugins:[{name:'npm',setup(b){b.onResolve({filter:/^npm:/},a=>({path:a.path,external:true}));b.onResolve({filter:/^web-push$/},()=>({path:'npm:web-push@3.6.7',external:true}));}}]});
