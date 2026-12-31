// 공금 장부. JTFAG 장부와 같은 짜임이다(모양은 league-interface.css의 .fl-*).
// 원장은 지우거나 고치지 않는다. 취소·복구는 서버에 새 줄로 쌓이고, 화면은 그 줄들을 원래 거래 한 줄로 합쳐 보여 준다.
import {e,feature} from './league-model.js';
const num=n=>Number(n||0).toLocaleString('ko-KR'),parse=v=>Number(String(v).replace(/[^0-9]/g,''))||0,sign=n=>(n>0?'+':'−')+num(Math.abs(n));
export const FUND_KINDS={add:['회비','타수정산','벌금','찬조','기타'],use:['간식','식사','예약금·카트비','여행 경비','교통비','기타'],direct:[]};
const FIX='잔액 정정',PLAIN=['적립','사용'],KINDS=[...FUND_KINDS.add,...FUND_KINDS.use];
const QUICK=[[10000,'+1만'],[50000,'+5만'],[100000,'+10만']];
const MODES={add:{tab:'➕ 적립',label:'적립할 금액',memo:'예) 6월 회비 8명',sign:1},use:{tab:'➖ 사용',label:'사용한 금액',memo:'예) 5차 그늘집 결제',sign:-1},direct:{tab:'✏️ 직접',label:'정정할 잔액',memo:'예) 잔액 정정',sign:0}};
const seoul=iso=>Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Seoul',year:'numeric',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(iso)).map(p=>[p.type,p.value]));
const monthKey=iso=>{const p=seoul(iso);return p.year+'-'+p.month.padStart(2,'0')},stamp=iso=>{const p=seoul(iso);return `${p.month}/${p.day} ${p.hour}:${p.minute}`};
const monthLabel=(key,now=monthKey(new Date()))=>(key.slice(0,4)===now.slice(0,4)?'':key.slice(2,4)+'년 ')+Number(key.slice(5))+'월';
function kindOf(x){
 if(KINDS.includes(x.item))return x.item;const m=(x.item+x.memo).replace(/\s/g,'');
 if(x.amount>0)return /회비/.test(m)?'회비':/타수/.test(m)?'타수정산':/벌금/.test(m)?'벌금':/찬조/.test(m)?'찬조':'기타';
 return /간식|음료|편의점|김밥|과자/.test(m)?'간식':/점심|저녁|식당|식사|회식/.test(m)?'식사':/예약금|카트/.test(m)?'예약금·카트비':/여행/.test(m)?'여행 경비':/톨비|기름|교통|주유/.test(m)?'교통비':'기타';
}
// 원장 줄 → 거래 한 줄씩(최신순). tail은 취소·복구를 걸어야 할 마지막 줄의 id다.
export function fundEntries(state){
 const ledger=state.ledger,byId=new Map(ledger.map(l=>[l.id,l])),cancel=new Map(ledger.filter(l=>l.cancels_id).map(l=>[l.cancels_id,l])),restored=new Map();
 for(const f of Object.values(state.features||{}))if(f.kind==='fund-restore')restored.set(f.entryId,f.restoredId);
 const again=new Set(restored.values()),rows=[];
 for(const l of ledger){
  if(l.cancels_id||again.has(l.id))continue;let tail=l;while(cancel.has(tail.id)&&byId.has(restored.get(tail.id)))tail=byId.get(restored.get(tail.id));
  const c=cancel.get(tail.id);rows.push({id:l.id,tail:tail.id,amount:l.amount,item:l.item,memo:feature(state,'fund-memo:'+l.id)?.memo??l.memo,at:l.created_at,name:l.registrant,by:l.registered_by,fix:l.item===FIX,void:c?{at:c.created_at,name:c.registrant}:null});
 }
 let balance=state.balance;for(const x of rows){if(x.void)x.balance=null;else{x.balance=balance;balance-=x.amount}}
 return rows;
}
export function fundStats(rows){
 const months=new Map();for(const x of rows){if(x.void||x.fix)continue;const m=monthKey(x.at),b=months.get(m)||{in:0,out:0,inK:{},outK:{}},k=kindOf(x),side=x.amount>0?'in':'out',v=Math.abs(x.amount);b[side]+=v;b[side+'K'][k]=(b[side+'K'][k]||0)+v;months.set(m,b)}
 return months;
}
// 일반 계산기처럼 왼쪽부터 차례로 셈한다. 끝의 연산자는 무시하고 0으로 나누면 null이다.
const isOp=x=>x==='+'||x==='−'||x==='×'||x==='÷';
export function fundCalc(tokens){const t=tokens.slice();while(t.length&&isOp(t.at(-1)))t.pop();if(!t.length||isOp(t[0]))return null;let r=Number(t[0]);for(let i=1;i+1<t.length;i+=2){const n=Number(t[i+1]);if(t[i]==='+')r+=n;else if(t[i]==='−')r-=n;else if(t[i]==='×')r*=n;else{if(!n)return null;r/=n}}return Math.round(r)}
const ui={filter:'all',view:'list',month:'all',open:false,expr:[]};
export function resetFundView(){Object.assign(ui,{filter:'all',view:'list',month:'all'})}
function statsHtml(rows){
 const months=fundStats(rows);if(!months.size)return '<div class="fl-empty">통계를 낼 내역이 없습니다.</div>';
 const all=[...months.keys()],sel=months.has(ui.month)?ui.month:'all',sum={in:0,out:0,inK:{},outK:{}};
 for(const m of sel==='all'?all:[sel]){const b=months.get(m);for(const s of ['in','out']){sum[s]+=b[s];for(const[k,v]of Object.entries(b[s+'K']))sum[s+'K'][k]=(sum[s+'K'][k]||0)+v}}
 const net=sum.in-sum.out,bars=(o,total,cls)=>Object.keys(o).sort((a,b)=>o[b]-o[a]).map(k=>`<div class="fl-bar"><div class="fl-bar-h"><span>${e(k)}</span><b>${num(o[k])}<i>${Math.round(o[k]/total*100)}%</i></b></div><div class="fl-bar-t"><div class="${cls}" style="width:${Math.max(2,o[k]/total*100)}%"></div></div></div>`).join('')||'<div class="fl-st-none">내역 없음</div>';
 const max=Math.max(1,...all.map(m=>Math.max(months.get(m).in,months.get(m).out))),chip=(k,label)=>`<button type="button" class="fl-chip${sel===k?' sel':''}" data-fl="month" data-k="${k}">${label}</button>`;
 return `<div class="fl-chips fl-mchips">${chip('all','전체')}${all.map(m=>chip(m,monthLabel(m))).join('')}</div><div class="fl-st-sum"><div><small>적립</small><b class="in">+${num(sum.in)}</b></div><div><small>사용</small><b class="out">−${num(sum.out)}</b></div><div><small>순증감</small><b class="${net>=0?'in':'out'}">${net>=0?'+':'−'}${num(Math.abs(net))}</b></div></div>${sel==='all'?`<div class="fl-st-card"><div class="fl-st-h">월별 적립 · 사용</div>${all.map(m=>{const b=months.get(m);return `<div class="fl-mrow"><div class="fl-mrow-n">${monthLabel(m)}</div><div class="fl-mrow-b"><div class="fl-bar-t"><div class="in" style="width:${b.in/max*100}%"></div></div><div class="fl-bar-t"><div class="out" style="width:${b.out/max*100}%"></div></div></div><div class="fl-mrow-v"><span class="in">+${num(b.in)}</span><span class="out">−${num(b.out)}</span></div></div>`}).join('')}</div>`:''}<div class="fl-st-card"><div class="fl-st-h">사용 항목별</div>${bars(sum.outK,sum.out,'out')}</div><div class="fl-st-card"><div class="fl-st-h">적립 항목별</div>${bars(sum.inK,sum.in,'in')}</div><div class="fl-foot">취소한 기록·정정은 뺀 값입니다</div>`;
}
// access: 'open' 입력 가능 · 'locked' 비밀번호 필요 · 'view' 보기 전용
export function renderFundBody(state,access){
 const rows=fundEntries(state),open=access==='open',now=monthKey(new Date()),month=fundStats(rows).get(now)||{in:0,out:0},voids=rows.filter(x=>x.void).length;
 const shown=rows.filter(x=>ui.filter==='all'||!x.fix&&(ui.filter==='in'?x.amount>0:x.amount<0));let last='';
 const list=shown.map(x=>{const m=monthKey(x.at),head=m===last?'':`<div class="fl-month">${monthLabel(m)}</div>`,plus=x.amount>0,cls=plus?'in':'out';last=m;
  const text=x.memo||(PLAIN.includes(x.item)&&!x.fix?(plus?'적립':'사용'):x.item);
  return `${head}<div class="fl-row${x.void?' void':''}"><div class="fl-what">${x.fix?'<span class="fl-tag fix">정정</span>':`<span class="fl-tag ${cls}">${plus?'적립':'사용'}</span>`}${x.void?'<span class="fl-tag void">취소됨</span>':''}<span class="fl-memo">${e(text)}</span></div>${x.void?`<div class="fl-amt ${cls}">${sign(x.amount)}</div>`:`<button type="button" class="fl-amt tap ${cls}" data-fl="amt" data-v="${Math.abs(x.amount)}" aria-label="${num(Math.abs(x.amount))}원 계산기에 담기">${sign(x.amount)}</button>`}<div class="fl-sub">${stamp(x.at)} · ${e(x.name)}${x.void?` · ${stamp(x.void.at)} ${e(x.void.name)} 취소`:''}</div><div class="fl-bal">${x.void?'':'잔액 '+num(x.balance)}</div>${open?`<div class="fl-ctl">${x.void?`<button type="button" data-fl="restore" data-id="${e(x.id)}">복구</button>`:`<button type="button" data-fl="memo" data-id="${e(x.id)}">내역 수정</button><button type="button" data-fl="void" data-id="${e(x.id)}">취소</button>`}</div>`:''}</div>`}).join('');
 const chip=(k,label)=>`<button type="button" class="fl-chip${ui.filter===k?' sel':''}" data-fl="filter" data-k="${k}">${label}</button>`,view=(k,label)=>`<button type="button" class="${ui.view===k?'sel':''}" data-fl="view" data-k="${k}">${label}</button>`,acts=mini=>`<div class="fl-acts${mini}"><button type="button" class="a-in" data-fl="add">+ 적립</button><button type="button" class="a-out" data-fl="use">− 사용</button><button type="button" class="a-fix" data-fl="direct">정정</button></div>`;
 return `<div class="fl-top">${ui.open?`<div class="fl-card mini"><div class="fl-mini-bal"><small>공금 잔액</small><b>${num(state.balance)}</b></div>${open?acts(' mini'):access==='locked'?'<button type="button" class="fl-unlock mini" data-fl="unlock">🔒 인증</button>':''}</div>`:`<div class="fl-card"><div class="fl-lockrow"><small>현재 공금 잔액</small><span class="fl-lock${open?' open':''}">${open?'관리자 인증됨':'보기 전용'}</span></div><div class="fl-big">${num(state.balance)}<span>원</span></div><div class="fl-month2"><div><small>${monthLabel(now)} 적립</small><b class="in">+${num(month.in)}</b></div><div><small>${monthLabel(now)} 사용</small><b class="out">${month.out?'−':''}${num(month.out)}</b></div></div>${open?acts(''):access==='locked'?'<button type="button" class="fl-unlock" data-fl="unlock">🔒 관리자 인증 (적립 · 사용 입력)</button>':''}</div>`}<div class="fl-calc${ui.open?' open':''}"><button type="button" class="fl-calc-head" data-fl="calc" aria-expanded="${ui.open}">🧮 계산기 <em>목록의 금액을 누르면 담깁니다</em><span>${ui.open?'접기 ▴':'펼치기 ▾'}</span></button>${ui.open?`<div class="fl-calc-body"><div class="fl-calc-expr" id="flCalcExpr"> </div><div class="fl-calc-res" id="flCalcRes" aria-live="polite">= 0</div><div class="fl-keys">${['7','8','9','÷','4','5','6','×','1','2','3','−','0','00','⌫','+'].map(k=>`<button type="button" class="${isOp(k)?'op':''}" data-fl="key" data-k="${k}"${k==='⌫'?' aria-label="한 글자 지우기"':''}>${k}</button>`).join('')}</div><div class="fl-calc-foot${open?'':' solo'}"><button type="button" data-fl="key" data-k="C">지우기</button><button type="button" class="eq" data-fl="key" data-k="=">=</button>${open?'<button type="button" class="use" data-fl="calcTo" data-m="use">사용 입력</button><button type="button" class="add" data-fl="calcTo" data-m="add">적립 입력</button>':''}</div></div>`:''}</div><div class="fl-ctrl"><div class="fl-views">${view('list','내역')}${view('stats','통계')}</div>${ui.view==='list'?`<div class="fl-chips">${chip('all','전체')}${chip('in','적립')}${chip('out','사용')}</div>`:''}</div></div><div class="fl-scroll" id="fundLedgerScroll">${ui.view==='stats'?statsHtml(rows):`${!rows.length?'<div class="fl-empty">기록된 내역이 없습니다.</div>':shown.length?`<div class="fl-list">${list}</div>`:'<div class="fl-empty">해당하는 내역이 없습니다.</div>'}<div class="fl-foot">기록 ${rows.length}건${voids?` · 취소 ${voids}건`:''} · 취소한 기록도 남아 있습니다</div>`}</div>`;
}
export function renderFundModal(state,access){return `<div class="modal-overlay active modal-shade fund-overlay"><section class="modal-content modal" style="max-width:420px" role="dialog" aria-modal="true" aria-labelledby="fund-title"><header class="modal-header"><h3 id="fund-title">공금 장부</h3><button type="button" class="close-btn" data-act="close" aria-label="닫기">✕</button></header><div class="modal-body fund-ledger" id="fundLedgerBody">${renderFundBody(state,access)}</div></section></div>`}
export function paintCalc(){
 const ex=document.getElementById('flCalcExpr'),rs=document.getElementById('flCalcRes');if(!ex||!rs)return;const v=fundCalc(ui.expr);
 ex.textContent=ui.expr.map(x=>isOp(x)?` ${x} `:num(x)).join('').trim()||' ';rs.textContent='= '+num(v||0);
 document.querySelectorAll('[data-fl=calcTo]').forEach(b=>{b.disabled=!(v>0);b.style.opacity=v>0?'1':'.45'});
}
export function calcKey(k){
 const t=ui.expr,last=t.at(-1);
 if(k==='C')ui.expr=[];
 else if(k==='='){const v=fundCalc(t);if(v!==null)ui.expr=[String(Math.max(0,v))]}
 else if(k==='⌫'){if(last!==undefined){if(isOp(last)||last.length<=1)t.pop();else t[t.length-1]=last.slice(0,-1)}}
 else if(isOp(k)){if(t.length){if(isOp(last))t[t.length-1]=k;else t.push(k)}}
 else if(last===undefined||isOp(last))t.push(k==='00'?'0':k);
 else if(last==='0')t[t.length-1]=k==='00'?'0':k;
 else if(last.length+k.length<=12)t[t.length-1]=last+k;
 return ui.expr;
}
// 화면 안에서만 바뀌는 것(거르기·통계·계산기)을 처리하고 true를 돌려준다. 저장이 필요한 것은 app.js가 맡는다.
export function fundUiAction(el,paint){
 const act=el.dataset.fl,k=el.dataset.k;
 if(act==='filter')ui.filter=k;else if(act==='view')ui.view=k;else if(act==='month')ui.month=k;else if(act==='calc')ui.open=!ui.open;
 else if(act==='key'){calcKey(k);paintCalc();return true}
 else if(act==='amt'){if(ui.expr.length&&!isOp(ui.expr.at(-1)))ui.expr.push('+');ui.expr.push(el.dataset.v);if(ui.open){paintCalc();return true}ui.open=true}
 else return false;
 paint(act==='view'||act==='filter');return true;
}
export const calcResult=()=>fundCalc(ui.expr);

/* ── 입력 창 ── 장부 위에 겹쳐 뜨고, 닫으면 장부가 그대로 남는다. */
function dialog(build){return new Promise(resolve=>{
 const focus=document.activeElement,shade=document.createElement('div');shade.className='fund-dialog';shade.innerHTML='<section class="fund-box modal" role="dialog" aria-modal="true"></section>';const box=shade.firstChild;let done=false;
 const close=value=>{if(done)return;done=true;document.removeEventListener('keydown',key,true);shade.classList.remove('show');setTimeout(()=>{shade.remove();if(focus?.isConnected)focus.focus({preventScroll:true});resolve(value)},180)};
 const key=ev=>{if(ev.key==='Escape'){ev.preventDefault();ev.stopPropagation();close(null)}};document.addEventListener('keydown',key,true);
 shade.addEventListener('click',ev=>{if(ev.target===shade)close(null)});document.body.append(shade);build(box,close);requestAnimationFrame(()=>shade.classList.add('show'));
})}
export const askFund=(html,label,danger=true)=>dialog((box,close)=>{box.classList.add('small');box.innerHTML=`<div class="fund-msg">${html}</div><div class="fund-btns"><button type="button" data-no>취소</button><button type="button" data-yes class="${danger?'danger':'main'}">${e(label)}</button></div>`;box.querySelector('[data-no]').onclick=()=>close(null);box.querySelector('[data-yes]').onclick=()=>close(true);box.querySelector('[data-no]').focus()});
export const askFundMemo=x=>dialog((box,close)=>{box.classList.add('small');box.innerHTML=`<div class="fund-msg">내역 수정<small>${stamp(x.at)} · ${e(x.name)}</small><small class="${x.amount>0?'in':'out'}">${x.amount>0?'적립':'사용'} ${num(Math.abs(x.amount))}원</small></div><input type="text" maxlength="40" aria-label="내역" value="${e(x.memo)}"><div class="fund-btns"><button type="button" data-no>취소</button><button type="button" data-yes class="main">저장</button></div>`;const input=box.querySelector('input'),save=()=>close(input.value.trim());box.querySelector('[data-no]').onclick=()=>close(null);box.querySelector('[data-yes]').onclick=save;input.onkeydown=ev=>{if(ev.key==='Enter'&&!ev.isComposing)save()};input.focus();input.select()});
export const askFundEntry=(balance,start,{saved=0,preset=0}={})=>dialog((box,close)=>{
 let mode=MODES[start]?start:'use',kind='',auto=true;
 box.innerHTML=`<div class="fund-msg">💰 공금 수정<small>현재 ${num(balance)}원${saved?` · 이어서 입력 (${saved}건 저장됨)`:''}</small></div><div class="fund-tabs">${Object.entries(MODES).map(([k,m])=>`<button type="button" data-mode="${k}">${m.tab}</button>`).join('')}</div><label class="fund-label"><span data-amount-label></span><input data-amount type="text" inputmode="numeric" placeholder="0" autocomplete="off"></label><div class="fund-quick">${[...QUICK,[0,'지우기']].map(([v,t])=>`<button type="button" data-quick="${v}">${t}</button>`).join('')}</div><div data-kind-box><div class="fund-label">항목</div><div class="fund-kinds"></div></div><div class="fund-preview" aria-live="polite"></div><label class="fund-label">내역 (선택)<input data-memo type="text" maxlength="40" autocomplete="off"></label><div class="fund-btns"><button type="button" data-no>취소</button><button type="button" data-yes class="main">저장</button></div><button type="button" data-again class="fund-again">저장하고 다음 건 입력</button>`;
 const $=q=>box.querySelector(q),amount=$('[data-amount]'),memo=$('[data-memo]'),yes=$('[data-yes]'),again=$('[data-again]');
 const delta=()=>mode==='direct'?(amount.value===''?0:parse(amount.value)-balance):MODES[mode].sign*parse(amount.value);
 const refresh=()=>{const d=delta(),after=balance+d;yes.disabled=again.disabled=!d||Math.abs(d)>1e9;$('.fund-preview').innerHTML=d?`<span>${num(balance)}원 ${mode==='direct'?'➔':(d>0?'+ ':'− ')+num(Math.abs(d))+'원 ='}</span> <b class="${after<0?'out':'in'}">${after<0?'−':''}${num(Math.abs(after))}원</b>${after<0?'<small>잔액이 0원 미만이 됩니다</small>':''}`:''};
 const kinds=()=>{$('.fund-kinds').innerHTML=FUND_KINDS[mode].map(k=>`<button type="button" aria-pressed="${kind===k}" data-kind="${k}">${k}</button>`).join('');$('[data-kind-box]').hidden=!FUND_KINDS[mode].length};
 const setMode=m=>{mode=m;kind='';auto=true;memo.value='';memo.placeholder=MODES[m].memo;$('[data-amount-label]').textContent=MODES[m].label;amount.value=m==='direct'?num(balance):'';$('.fund-quick').hidden=again.hidden=m==='direct';box.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===m));kinds();refresh();amount.focus()};
 const save=more=>{const d=delta();if(!d||Math.abs(d)>1e9)return amount.focus();const text=memo.value.trim();close({amount:d,item:mode==='direct'?FIX:kind||(d>0?'적립':'사용'),memo:text===kind?'':text,mode,again:more&&mode!=='direct'})};
 box.addEventListener('click',ev=>{const b=ev.target.closest('button');if(!b)return;if(b.dataset.mode)setMode(b.dataset.mode);else if(b.dataset.quick!==undefined){const v=Number(b.dataset.quick);amount.value=v?num(parse(amount.value)+v):'';refresh()}else if(b.dataset.kind){kind=kind===b.dataset.kind?'':b.dataset.kind;if(auto)memo.value=kind;kinds()}else if(b===yes)save(false);else if(b===again)save(true);else close(null)});
 amount.oninput=()=>{const digits=amount.value.replace(/[^0-9]/g,'').slice(0,10);amount.value=digits?num(digits):'';refresh()};memo.oninput=()=>{auto=false};
 amount.onkeydown=ev=>{if(ev.key==='Enter')memo.focus()};memo.onkeydown=ev=>{if(ev.key==='Enter'&&!ev.isComposing)save(false)};
 setMode(mode);if(preset>0&&mode!=='direct'){amount.value=num(preset);refresh()}
});
