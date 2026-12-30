const DB='eightbirdie-v2-live-queue';
export class SaveQueue{
 constructor({send,changed}){this.send=send;this.changed=changed;this.running=false;this.owner=null}
 async db(){if(!this.opened)this.opened=new Promise((resolve,reject)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>{r.result.createObjectStore('queue',{keyPath:'requestId'});r.result.createObjectStore('cache')};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});return this.opened}
 async transaction(store,mode,fn){const db=await this.db();return new Promise((resolve,reject)=>{const tx=db.transaction(store,mode),value=fn(tx.objectStore(store));tx.oncomplete=()=>resolve(value?.result);tx.onerror=()=>reject(tx.error)})}
 async list(){return (await this.transaction('queue','readonly',s=>s.getAll())).filter(x=>x.owner===this.owner).sort((a,b)=>a.created-b.created)}
 async cache(value){if(value===undefined)return this.transaction('cache','readonly',s=>s.get('state'));return this.transaction('cache','readwrite',s=>s.put(value,'state'))}
 async enqueue(action,data){const r={requestId:crypto.randomUUID(),owner:this.owner,action,data,created:Date.now(),state:'pending'};await this.transaction('queue','readwrite',s=>s.put(r));this.changed();await this.flush();return r.requestId}
 async drop(id){await this.transaction('queue','readwrite',s=>s.delete(id));this.changed()}
 async flush(){if(this.running||!navigator.onLine||!this.owner)return;this.running=true;const attempted=new Set();let stop=false;try{while(!stop){const rows=(await this.list()).filter(row=>!attempted.has(row.requestId)&&!['conflict','blocked'].includes(row.state));if(!rows.length)break;for(const row of rows){
  attempted.add(row.requestId);if(row.owner!==this.owner||!navigator.onLine){stop=true;break;}
  row.state='saving';await this.transaction('queue','readwrite',s=>s.put(row));this.changed();
  try{await this.send(row);await this.transaction('queue','readwrite',s=>s.delete(row.requestId))}catch(error){row.state=error.status===409?'conflict':error.status>=400&&error.status<500?'blocked':'retry';row.error=error.message;await this.transaction('queue','readwrite',s=>s.put(row));if(error.status===401||row.state==='retry'){stop=true;break;}}
 } } }finally{this.running=false;this.changed()}}
}
