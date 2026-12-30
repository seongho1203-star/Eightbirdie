// Finger movement is the opposite direction to the content scroll.
export function canConsumeScroll({scrollTop,scrollHeight,clientHeight},fingerY){
 const max=scrollHeight-clientHeight;
 return max>1&&(fingerY>0?scrollTop>0: fingerY<0?scrollTop<max-1:false);
}

export function createModalScrollLock(win,doc){
 let saved=null,touch=null;
 const bodyKeys=['position','top','left','right','width','overflow','paddingRight'];
 function consumes(target,dy){
  let el=target?.nodeType===1?target:target?.parentElement;
  const dialog=el?.closest('.modal');if(!dialog)return false;
  for(;el;el=el.parentElement){
   if(/^(auto|scroll|overlay)$/.test(win.getComputedStyle(el).overflowY)&&canConsumeScroll(el,dy))return true;
   if(el===dialog)break;
  }
  return false;
 }
 doc.addEventListener('touchstart',ev=>{touch=ev.touches.length===1?{x:ev.touches[0].clientX,y:ev.touches[0].clientY}:null},{passive:true});
 doc.addEventListener('touchmove',ev=>{
  if(!saved||!touch||ev.touches.length!==1)return;
  const p=ev.touches[0],dy=p.clientY-touch.y,dx=p.clientX-touch.x;touch={x:p.clientX,y:p.clientY};
  if(Math.abs(dy)>=Math.abs(dx)&&!consumes(ev.target,dy)&&ev.cancelable)ev.preventDefault();
 },{passive:false});
 doc.addEventListener('wheel',ev=>{if(saved&&Math.abs(ev.deltaY)>=Math.abs(ev.deltaX)&&!consumes(ev.target,-ev.deltaY)&&ev.cancelable)ev.preventDefault()},{passive:false});
 return function sync(open){
  if(open&&!saved){
   const body=doc.body,html=doc.documentElement,gap=Math.max(0,win.innerWidth-html.clientWidth);
   saved={x:win.scrollX,y:win.scrollY,body:Object.fromEntries(bodyKeys.map(k=>[k,body.style[k]])),overflow:html.style.overflow};
   const padding=parseFloat(win.getComputedStyle(body).paddingRight)||0;
   Object.assign(body.style,{position:'fixed',top:`-${saved.y}px`,left:'0',right:'0',width:'auto',overflow:'hidden',paddingRight:`${padding+gap}px`});
   html.style.overflow='hidden';html.classList.add('modal-open');
  }else if(!open&&saved){
   const previous=saved;saved=null;touch=null;
   Object.assign(doc.body.style,previous.body);doc.documentElement.style.overflow=previous.overflow;doc.documentElement.classList.remove('modal-open');
   win.scrollTo({left:previous.x,top:previous.y,behavior:'instant'});
  }
 };
}
