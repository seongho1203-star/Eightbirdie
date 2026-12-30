import {DatabaseSync} from 'node:sqlite';
import {mkdirSync,realpathSync,existsSync,lstatSync} from 'node:fs';
import path from 'node:path';
export function openLocal(file=path.resolve('.local/v2.sqlite')){
 const base=path.resolve('.local');mkdirSync(base,{recursive:true,mode:0o700});const parent=realpathSync(path.dirname(file));if(parent!==realpathSync(base))throw Error('DB must stay inside the isolated .local directory');
 if(lstatSync(base).isSymbolicLink()||realpathSync(base)!==base)throw Error('Test DB directory must not be a symlink');
 if(existsSync(file)){if(lstatSync(file).isSymbolicLink()||!realpathSync(file).startsWith(base+path.sep))throw Error('DB symlink/path rejected');const probe=new DatabaseSync(file,{readOnly:true});try{const tables=probe.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all().map(x=>x.name);if(tables.some(t=>['club_state','push_subscriptions'].includes(t)))throw Error('Production/legacy database detected: STOP');if(tables.length){if(!tables.includes('safety_guard'))throw Error('Unknown DB marker: STOP');const marker=probe.prepare('SELECT * FROM safety_guard WHERE id=1').get();if(marker?.mode!=='test'||marker?.instance_id!=='local-synthetic-v2')throw Error('Wrong test DB marker: STOP')}}finally{probe.close()}}
 const sqlite=new DatabaseSync(file);sqlite.exec('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;');
 if(sqlite.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name IN ('club_state','push_subscriptions')").all().length){sqlite.close();throw Error('Production/legacy database detected: STOP')}
 return adapter(sqlite);
}
export function adapter(sqlite){
 return {sqlite,prepare(sql){return {sql,args:[],bind(...args){return {sql,args,run:async()=>({meta:{changes:sqlite.prepare(sql).run(...args).changes}}),first:async()=>sqlite.prepare(sql).get(...args)||null,all:async()=>({results:sqlite.prepare(sql).all(...args)})}},run:async()=>({meta:{changes:sqlite.prepare(sql).run().changes}}),first:async()=>sqlite.prepare(sql).get()||null,all:async()=>({results:sqlite.prepare(sql).all()})}},async batch(statements){sqlite.exec('BEGIN IMMEDIATE');try{const out=statements.map(s=>{const prepared=sqlite.prepare(s.sql);return prepared.columns().length?{results:prepared.all(...(s.args||[])),meta:{changes:0}}:{meta:{changes:prepared.run(...(s.args||[])).changes}}});sqlite.exec('COMMIT');return out}catch(e){sqlite.exec('ROLLBACK');throw e}}};
}
