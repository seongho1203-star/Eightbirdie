import {readFileSync,writeFileSync,existsSync,mkdirSync,rmSync,readdirSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const defaultRoot=fileURLToPath(new URL('../',import.meta.url));
export function buildBrowserRelease(root=defaultRoot){
 const pub=path.join(root,'public'),files=new Map();
 function visit(name){if(files.has(name))return;const source=readFileSync(path.join(pub,name),'utf8');files.set(name,source);for(const match of source.matchAll(/\bfrom\s*['"](\.[^'"]+)['"]/g)){const dep=path.posix.normalize(path.posix.join(path.posix.dirname(name),match[1].split('?')[0]));if(!dep.startsWith('..')&&existsSync(path.join(pub,dep)))visit(dep);}}
 visit('app.js');const styles=['league-interface.css','jtfag.css','schedule-dialog.css','eightbirdie-theme.css'];
 const revision=createHash('sha256').update('physical-release-v1\n'+[...files].sort().map(([name,source])=>name+'\n'+source).join('\n')+styles.map(name=>readFileSync(path.join(pub,name),'utf8')).join('\n')).digest('hex').slice(0,16),prefix='/releases/'+revision+'/';
 // Physical addresses keep the complete dependency graph together even when an
 // import map or a query-string cache key is lost on the delivery path.
 const releases=path.join(pub,'releases');mkdirSync(releases,{recursive:true});
 for(const [name,source] of [...files,...styles.map(name=>[name,readFileSync(path.join(pub,name),'utf8')])]){const target=path.join(pub,'releases',revision,name);mkdirSync(path.dirname(target),{recursive:true});writeFileSync(target,source);}
 for(const name of readdirSync(releases).filter(name=>/^[a-f0-9]{16}$/.test(name)&&name!==revision).sort((a,b)=>statSync(path.join(releases,b)).mtimeMs-statSync(path.join(releases,a)).mtimeMs).slice(2))rmSync(path.join(releases,name),{recursive:true,force:true});
 const entry=prefix+'app.js',styleFiles=styles.map(name=>prefix+name);
 writeFileSync(path.join(root,'app/module-map.ts'),'// Generated from the complete browser module graph.\nexport const APP_VERSION='+JSON.stringify(revision)+';\nexport const ENTRY_FILE='+JSON.stringify(entry)+';\nexport const STYLE_FILES='+JSON.stringify(styleFiles)+';\n');
 const shell=['/',...[...files.keys()].sort().map(name=>prefix+name),...styleFiles,'/achievement-assets.js','/manifest.json','/fonts/PretendardVariable.woff2'];
 const sw=path.join(pub,'sw.js');let source=readFileSync(sw,'utf8');source=source.replace(/CACHE=PREFIX\+'[^']*'/,"CACHE=PREFIX+'"+revision+"'").replace(/const RELEASE='[^']*';\n/,'').replace(/const SHELL=\[.*?;\n/, 'const SHELL='+JSON.stringify(shell)+';\n');writeFileSync(sw,source);
 console.log('Browser release:',revision,'·',files.size,'modules');return {revision,entry,styleFiles,modules:[...files.keys()]};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))buildBrowserRelease();
