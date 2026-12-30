const PAGE_GAP=16,EASE_MS=320;
export function swipeTab({dx,dy=0,index,count,width=390,velocity=0}){
 if(Math.abs(dx)<Math.abs(dy)*1.2)return null;
 const direction=dx<0?1:-1,next=index+direction,distance=Math.abs(dx);
 const committed=distance>(width+PAGE_GAP)*.3||(distance>20&&velocity*(dx<0?-1:1)>.5);
 return committed&&next>=0&&next<count?{index:next,direction}:null;
}
// The real pages move together. No fixed screenshot overlay or height inferred
// from a former bottom navigation bar is involved.
export function installTabSwipe(root,{enabled,getIndex,count,onChange,onBusy=()=>{}}){
 let gesture=null,motion=null,timer=null,suppressClickUntil=0;
 const reduced=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 function taken(target){if(!target?.closest||target.closest('input,textarea,select,[contenteditable="true"],.top-bar,.modal-overlay'))return true;for(let el=target;el&&el!==root;el=el.parentElement)if(el.scrollWidth>el.clientWidth+1&&/auto|scroll/.test(getComputedStyle(el).overflowX))return true;return false;}
 function open(from,to){
  const box=root.querySelector('#appContainer'),clip=root.querySelector('#pagerClip'),pager=root.querySelector('#pager'),bar=root.querySelector('#topBar'),pages=[...pager?.children||[]];if(!box||!clip||!pager||!pages.length)return null;
  const width=clip.clientWidth+PAGE_GAP,position=clip.getBoundingClientRect().top+window.scrollY,header=bar?.offsetHeight||0,offset=Math.max(0,window.scrollY+header-position),incoming=to!==from?pages[to]:null;
  box.classList.add('swiping');if(incoming&&offset)incoming.style.transform=`translateY(${offset}px)`;pager.style.transform=`translate3d(${-from*width}px,0,0)`;
  motion={box,clip,pager,incoming,from,to,width,position,header,offset,done:false};onBusy(true);return motion;
 }
 function paint(s,dx){s.pager.style.transform=`translate3d(${-s.from*s.width+dx}px,0,0)`;root.querySelector('#pageSwitch')?.style.setProperty('--seg',Math.min(count-1,Math.max(0,s.from-dx/s.width)));}
 function complete(s,commit){if(s.done)return;s.done=true;clearTimeout(timer);s.pager.removeEventListener('transitionend',s.end);const keep=window.scrollY;s.pager.classList.remove('anim');s.pager.style.transform='';if(s.incoming)s.incoming.style.transform='';s.box.classList.remove('swiping');root.querySelector('#pageSwitch')?.classList.remove('drag');root.querySelector('#pageSwitch')?.style.setProperty('--seg',commit?s.to:s.from);motion=null;gesture=null;
  try{if(commit)onChange(s.to,Math.sign(s.to-s.from),s.offset?Math.max(0,s.position-s.header):keep);}finally{onBusy(false);}
 }
 function settle(s,commit){if(!s)return;root.querySelector('#pageSwitch')?.classList.remove('drag');root.querySelector('#pageSwitch')?.style.setProperty('--seg',commit?s.to:s.from);if(reduced()){complete(s,commit);return}s.pager.classList.add('anim');void s.pager.offsetWidth;s.end=ev=>{if(ev.target===s.pager&&ev.propertyName==='transform')complete(s,commit)};s.pager.addEventListener('transitionend',s.end);s.pager.style.transform=`translate3d(${-(commit?s.to:s.from)*s.width}px,0,0)`;timer=setTimeout(()=>complete(s,commit),EASE_MS+120);}
 function cancel(){gesture=null;if(motion)complete(motion,false);}
 function start(x,y,target,kind){if(motion||!enabled()||taken(target))return;gesture={x,y,kind,own:false,dx:0,index:getIndex(),history:[[x,performance.now()]]};}
 function move(x,y,ev){if(!gesture)return;const g=gesture,dx=x-g.x,dy=y-g.y;if(!g.own){if(Math.abs(dx)<10&&Math.abs(dy)<10)return;if(Math.abs(dx)<Math.abs(dy)*1.2){gesture=null;return}g.step=dx<0?1:-1;const to=g.index+g.step;g.edge=to<0||to>=count;g.s=open(g.index,g.edge?g.index:to);if(!g.s){gesture=null;return}g.own=true;g.x=x;g.history=[[x,performance.now()]];root.querySelector('#pageSwitch')?.classList.add('drag');}
  if(ev.cancelable)ev.preventDefault();let distance=x-g.x;if(g.edge||distance*g.step>0)distance*=.2;g.dx=Math.max(-g.s.width,Math.min(g.s.width,distance));g.history.push([x,performance.now()]);if(g.history.length>5)g.history.shift();paint(g.s,g.dx);
 }
 function end(cancelled=false){const g=gesture;gesture=null;if(!g?.own)return;suppressClickUntil=performance.now()+450;const a=g.history[0],b=g.history.at(-1),velocity=b[1]>a[1]&&performance.now()-b[1]<120?(b[0]-a[0])/(b[1]-a[1]):0;const next=!cancelled&&!g.edge&&getIndex()===g.index?swipeTab({dx:g.dx,index:g.index,count,width:g.s.width-PAGE_GAP,velocity}):null;settle(g.s,!!next&&next.index===g.s.to);}
 root.addEventListener('touchstart',ev=>{if(ev.touches.length!==1){cancel();return}const p=ev.touches[0];start(p.clientX,p.clientY,ev.target,'touch')},{passive:true});
 root.addEventListener('touchmove',ev=>{if(ev.touches.length!==1){end(true);return}if(gesture?.kind==='touch'){const p=ev.touches[0];move(p.clientX,p.clientY,ev)}},{passive:false});
 root.addEventListener('touchend',()=>{if(gesture?.kind==='touch')end()},{passive:true});root.addEventListener('touchcancel',()=>end(true),{passive:true});
 root.addEventListener('pointerdown',ev=>{if(ev.pointerType==='touch'||ev.button!==0)return;start(ev.clientX,ev.clientY,ev.target,'pointer')});
 window.addEventListener('pointermove',ev=>{if(gesture?.kind==='pointer')move(ev.clientX,ev.clientY,ev)});window.addEventListener('pointerup',()=>{if(gesture?.kind==='pointer')end()});window.addEventListener('pointercancel',()=>{if(gesture?.kind==='pointer')end(true)});
 root.addEventListener('click',ev=>{if(performance.now()<suppressClickUntil){ev.preventDefault();ev.stopImmediatePropagation()}},true);root.addEventListener('dragstart',ev=>{if(gesture)ev.preventDefault()});window.addEventListener('resize',cancel);window.addEventListener('blur',cancel);
 return {cancel,slideTo(index){if(motion||gesture||index<0||index>=count||!enabled())return false;const from=getIndex();if(index===from)return false;const s=open(from,index);if(!s)return false;void s.pager.offsetWidth;settle(s,true);return true;}};
}
