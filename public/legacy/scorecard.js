import {MEMBERS,PARS} from './league.js';
const sum=a=>a.reduce((n,v)=>n+v,0);
const normalize=text=>String(text).normalize('NFKC').replace(/[−–—﹣]/g,'-').replace(/-\s+(?=\d)/g,'-');
function jamo(text){return [...text].flatMap(c=>{let n=c.charCodeAt(0)-44032;return n>=0&&n<11172?[Math.floor(n/588),Math.floor(n%588/28)+30,n%28+60]:[c]})}
function distance(a,b){let x=jamo(a),y=jamo(b),p=Array.from({length:y.length+1},(_,i)=>i);for(let i=0;i<x.length;i++){let q=[i+1];for(let j=0;j<y.length;j++)q.push(Math.min(q[j]+1,p[j+1]+1,p[j]+(x[i]===y[j]?0:1)));p=q}return p.at(-1)}
export function matchCardName(label){let clean=label.replace(/[^가-힣]/g,'');let exact=MEMBERS.find(m=>clean.includes(m.name));if(exact)return exact.id;if(clean.length<2||clean.length>4)return '';let ranked=MEMBERS.map(m=>({id:m.id,n:distance(clean,m.name)})).sort((a,b)=>a.n-b.n);return ranked[0].n<=2&&ranked[1].n-ranked[0].n>=2?ranked[0].id:''}
function digits(line){return [...normalize(line).matchAll(/[+-]?\d+/g)].map(m=>({value:Number(m[0]),index:m.index,raw:m[0]}))}
function parLine(line){let d=digits(line).map(x=>x.value);if(d.length<9)return null;let n=d.length>=18?18:9,p=d.slice(0,n);if(!p.every(v=>v>=3&&v<=6))return null;let label=line.slice(0,digits(line)[0].index).trim();return /^(PAR|PR|파|기준)/i.test(label)||!/[가-힣]/.test(label)&&d.length===n+1&&sum(p)===d[n]?p:null}
export function analyzeCard(text,offset='18',options={}){
 const lines=normalize(text).split('\n'),blocks=[],flat=[];let block=null;
 for(let line of lines){line=line.trim();if(!line||/^(HOLE|홀\s*번호|TOTAL|합계)\b/i.test(line))continue;const p=parLine(line);if(p){block={pars:p,rows:[]};blocks.push(block);continue}
  let nums=digits(line);if(nums.length<9)continue;let n=nums.length>=18?18:9;
  if(nums.length>=n+1)nums=nums.slice(-(n+1));else nums=nums.slice(-n);
  const label=line.slice(0,nums[0].index).trim();if(!label||/^(PAR|PR|HOLE|파|홀)$/i.test(label))continue;
  const raw=nums.slice(0,n).map(x=>x.value),printed=nums.length>n?nums[n].value:null,row={id:matchCardName(label),sourceName:label,raw,printed,source:line};
  if(n===18)flat.push({...row,pars:block?.pars?.length===18?block.pars:null});else if(block)block.rows.push(row);else flat.push({...row,pars:null});
 }
 const candidates=flat.concat(blocks.flatMap(b=>b.rows.map(r=>({...r,pars:b.pars}))));
 let mode=options.mode||'auto';if(mode==='auto'){if(candidates.some(r=>r.raw.some(v=>v<=0)||/[+]\d/.test(r.source)))mode='relative';else if(candidates.some(r=>r.pars&&r.printed!==null&&sum(r.raw)+sum(r.pars)===r.printed))mode='relative';else mode='absolute';}
 const base=options.pars||PARS,rows=[],warnings=[];
 const convert=(r,p)=>{let values=r.raw.map((v,i)=>mode==='relative'?v+p[i]:v);return {...r,values,pars:p,mode,checks:r.printed!==null?[{start:0,length:values.length,expected:r.printed}]:[],warning:r.printed!==null&&sum(values)!==r.printed?'사진 합계 '+r.printed+'타와 인식 값 '+sum(values)+'타가 다릅니다.':''}};
 const halves=blocks.filter(b=>b.pars.length===9&&b.rows.length);
 if(offset==='18'&&halves.length>=2){const front=halves[0],back=halves[1];for(let i=0;i<front.rows.length;i++){let a=front.rows[i],b=back.rows.find(x=>a.id&&x.id===a.id)||back.rows.find(x=>x.sourceName===a.sourceName)||back.rows[i];if(!b)continue;if(a.id&&b.id&&a.id!==b.id){warnings.push('전·후반의 이름 순서를 확인해 주세요.');continue}let x=convert(a,front.pars),y=convert(b,back.pars);rows.push({...x,id:a.id||b.id,values:x.values.concat(y.values),pars:front.pars.concat(back.pars),checks:[...x.checks,...y.checks.map(c=>({...c,start:9}))],warning:[x.warning,y.warning].filter(Boolean).join(' '),source:a.source+'\n'+b.source,offset:'18'});}}
 else{const input=halves.length?halves[0].rows.map(r=>({...r,pars:halves[0].pars})):flat;for(let r of input){let n=offset==='18'?18:9;if(r.raw.length!==n)continue;let p=r.pars||base.slice(offset==='back'?9:0,(offset==='back'?9:0)+n);rows.push({...convert(r,p),offset})}}
 return {rows,mode,pars:rows[0]?.pars||null,warnings};
}
export const parseCard=(text,offset='18',options={})=>analyzeCard(text,offset,options).rows;
export function checkCardRows(cards,scores){const issues=[];for(const card of cards)for(const row of card.rows){if(!row.id)continue;for(const c of row.checks||[]){const start=(card.offset==='back'?9:0)+c.start,values=scores[row.id]?.holes.slice(start,start+c.length)||[];if(values.length!==c.length||values.some(n=>n===null)||sum(values)!==c.expected)issues.push((MEMBERS.find(m=>m.id===row.id)?.name||row.sourceName)+' '+(start>=9?'후반':'전반')+' 합계를 확인해 주세요. 사진 '+c.expected+'타 / 입력 '+(values.some(n=>n===null)?'미완료':sum(values))+'타')}}return issues}
export function mergeCards(scores,cards,attendees,basePars=PARS){
 const mapped=cards.flatMap((card,cardIndex)=>card.rows.filter(r=>r.id).map(row=>({...row,offset:card.offset,cardIndex}))),seen=new Set(),pars=basePars.slice(),knownPars=new Map();
 if(!mapped.length)throw Error('사진에서 연결된 이름이 없습니다. 카드의 이름과 표기 방식을 확인해 주세요.');
 for(const row of mapped){if(!attendees.includes(row.id))throw Error('라운드 참석자 이름으로 연결해 주세요.');const start=row.offset==='back'?9:0,n=row.offset==='18'?18:9;if(row.values.length!==n||row.values.some(v=>!Number.isInteger(v)||v<1||v>30))throw Error('인식한 홀별 타수를 확인해 주세요.');for(let i=0;i<n;i++){let key=row.id+':'+(start+i);if(seen.has(key))throw Error('두 카드에서 같은 사람의 같은 홀이 중복됐습니다. 이름 연결을 확인해 주세요.');seen.add(key);let p=row.pars?.[i];if(p!==undefined){if(!Number.isInteger(p)||p<3||p>6)throw Error('카드의 기준 PAR를 확인해 주세요.');if(knownPars.has(start+i)&&knownPars.get(start+i)!==p)throw Error('두 카드의 기준 PAR가 다릅니다. 같은 코스인지 확인해 주세요.');knownPars.set(start+i,p);pars[start+i]=p}}}
 const out=structuredClone(scores);for(const row of mapped){let start=row.offset==='back'?9:0;row.values.forEach((n,i)=>out[row.id].holes[start+i]=n);out[row.id].total=out[row.id].holes.every(n=>n!==null)?sum(out[row.id].holes):null}
 return {scores:out,members:[...new Set(mapped.map(r=>r.id))],pars};
}
