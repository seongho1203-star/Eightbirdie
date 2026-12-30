import {roundMoney,moneyCheck} from './club-features.js';
const fmt=n=>new Intl.NumberFormat('ko-KR').format(n);
const amount=n=>n===0?'0원':(n>0?'+':'−')+fmt(Math.abs(n))+'원';
const tone=n=>n>0?'pos':n<0?'neg':'zero';

export function createMoneySaver({getClub,setClub,onError,rerender,isBusy}){
 let chain=Promise.resolve(),pending=0;
 const status=(text,failed=false,retry=failed)=>{const el=document.querySelector('[data-money-status]');if(!el)return;el.textContent=text;el.classList.toggle('failed',failed);if(retry){const b=document.createElement('button');b.type='button';b.className='btn sm';b.dataset.act='money-retry';b.textContent='다시 저장';el.append(' ',b)}};
 function paint(){
  const page=document.querySelector('.jt-money-page'),s=getClub(),r=s?.rounds.find(r=>r.id===page?.dataset.round);if(!r)return;
  document.querySelectorAll('[data-money-stroke]').forEach(el=>{const m=roundMoney(s,r,el.dataset.moneyStroke);el.textContent=m.settled?amount(m.stroke):'대기';el.className='money-result-badge '+(m.settled?tone(m.stroke):'wait')});
  const donation=document.querySelector('[data-money-donate-total]');if(donation)donation.textContent=fmt(r.attendees.reduce((n,id)=>n+roundMoney(s,r,id).donate,0))+'원';
  const check=moneyCheck(s,r),sum=document.querySelector('[data-money-check-sum]'),state=document.querySelector('[data-money-check]');if(sum){sum.textContent=check.scored?amount(check.sum):'대기';sum.className=tone(check.sum)}if(state){state.className='near-check '+(check.ready&&check.rest===0?'ok':check.ready?'bad':'none');state.textContent=!check.scored?'스코어 입력 대기':!check.ready?'입력 중 · '+check.done+'/'+check.total+'명':check.rest===0?check.explained?'정산 일치 · 사유 반영':'정산 일치':'불일치 · '+amount(check.rest)}
 }
 function save(el){
  if(el.readOnly||el.disabled)return;const raw=el.value.replace(/[\s,]/g,''),key=el.dataset.moneyKey,value=raw===''?(key==='donate'?0:null):Number(raw),expected=el.dataset.moneySaved===''?(key==='donate'?0:null):Number(el.dataset.moneySaved);
  if(raw!==''&&(!/^\d+$/.test(raw)||!Number.isInteger(value)||value>1e9)){onError('0원 이상의 금액을 숫자로 입력해 주세요.');el.dataset.moneyFailed='1';status('금액을 확인한 뒤 다시 저장해 주세요.',true);return}
  if(value===expected){el.value=value===null?'':fmt(value);delete el.dataset.moneyFailed;if(!pending&&!document.querySelector('[data-money-failed]'))status('자동 저장 완료');return}
  const data={id:el.dataset.moneyRound,member:el.dataset.moneyMember,key,value,expected};el.disabled=true;delete el.dataset.moneyFailed;pending++;status('금액을 저장하고 있습니다.');
  let failed=false;chain=chain.then(async()=>{
   for(let attempt=0;attempt<2;attempt++){
    const res=await fetch('/api/action',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({version:getClub().version,action:'money.field',data})}),body=await res.json();
    if(res.ok){setClub(body.club);break}
    if(res.status!==409)throw Error(body.error||'금액을 저장하지 못했습니다.');
    const latest=await fetch('/api/state').then(async r=>{const d=await r.json();if(!r.ok)throw Error(d.error);return d.club});setClub(latest);const current=latest.roundMoney?.[data.id]?.[data.member]?.[key]??(key==='donate'?0:null);
    if(current===value)break;if(current!==expected){el.dataset.moneySaved=current===null?'':String(current);el.value=current===null?'':fmt(current);throw Object.assign(Error('다른 기기에서 같은 금액을 바꿨습니다. 최신 금액을 표시했으니 확인 후 다시 입력해 주세요.'),{sameField:true})}if(attempt===1)throw Error('저장이 겹쳤습니다. 잠시 후 다시 저장해 주세요.');
   }
   el.dataset.moneySaved=value===null?'':String(value);el.value=value===null?'':fmt(value);el.classList.add('just-saved');setTimeout(()=>el.classList.remove('just-saved'),1100);paint();
  }).catch(err=>{failed=true;if(!err.sameField)el.dataset.moneyFailed='1';onError(err.message);status(err.message,true,!err.sameField)}).finally(()=>{
   pending--;el.disabled=false;if(pending)return;paint();if(failed||document.querySelector('[data-money-failed]'))return;status('자동 저장 완료');if(!isBusy()&&!document.activeElement?.matches('input,select,textarea'))rerender();
  });
  return chain;
 }
 return {save,paint,get pending(){return pending}};
}
