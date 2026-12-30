export function swipeTab({dx,dy,elapsed,index,count,width=390,velocity=0}){
 if(Math.abs(dx)<Math.abs(dy)*1.3)return null;
 const direction=dx<0?1:-1,next=index+direction;
 const committed=Math.abs(dx)>=Math.min(110,width*.25)||(Math.abs(dx)>=35&&Math.abs(velocity)>.45);
 return committed&&next>=0&&next<count?{index:next,direction}:null;
}
export function installTabSwipe(root,{enabled,getIndex,count,onChange,renderPage,onBusy=()=>{}}){
 let start=null,stage=null,main=null,track=null,neighbour=null,timer=null,settling=false;
 const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 function clean(){clearTimeout(timer);stage?.remove();if(main)main.style.visibility='';stage=main=track=neighbour=null;start=null;settling=false;onBusy(false)}
 function blocked(el){
  if(el.closest('input,textarea,select,button,a,label,.topbar,.sidebar,.mobile-nav,.modal,[contenteditable="true"],.score-chart'))return true;
  for(let n=el;n&&n!==root;n=n.parentElement)if(n.scrollWidth>n.clientWidth+2&&/auto|scroll/.test(getComputedStyle(n).overflowX))return true;
  return false;
 }
 function begin(){
  main=root.querySelector('.main-content');if(!main)return false;
  const r=main.getBoundingClientRect(),top=Math.max(0,root.querySelector('.topbar')?.getBoundingClientRect().bottom||0),bottom=Math.min(innerHeight,root.querySelector('.mobile-nav')?.getBoundingClientRect().top||innerHeight);
  start.width=r.width;stage=document.createElement('div');stage.className='tab-swipe-stage';stage.setAttribute('aria-hidden','true');stage.inert=true;
  Object.assign(stage.style,{left:r.left+'px',top:top+'px',width:r.width+'px',height:Math.max(1,bottom-top)+'px'});
  track=document.createElement('div');track.className='tab-swipe-track';const current=main.cloneNode(true);current.removeAttribute('id');current.classList.add('tab-swipe-page');Object.assign(current.style,{top:r.top-top+'px',left:'0px',width:r.width+'px'});
  track.append(current);stage.append(track);document.body.append(stage);main.style.visibility='hidden';onBusy(true);return true;
 }
 function paint(dx){
  const direction=dx<0?1:-1,index=start.index+direction,valid=index>=0&&index<count;
  if(valid&&start.neighbour!==index){neighbour?.remove();neighbour=document.createElement('main');neighbour.className='main-content tab-swipe-page';neighbour.innerHTML=renderPage(index);Object.assign(neighbour.style,{top:'0',left:direction*start.width+'px',width:start.width+'px'});track.append(neighbour);start.neighbour=index}
  start.dx=dx;track.style.transform=`translate3d(${valid?dx:dx*.22}px,0,0)`;
 }
 function finish(cancel=false){
  if(!start)return;if(!stage){clean();return}
  settling=true;const s=start,next=cancel?null:swipeTab({dx:s.dx,dy:0,elapsed:performance.now()-s.time,index:s.index,count,width:s.width,velocity:s.velocity});
  const done=()=>{if(!settling)return;try{if(next)onChange(next.index,next.direction)}finally{clean()}};
  if(reduced()){done();return}
  track.style.transition='transform 260ms cubic-bezier(.22,.61,.36,1)';track.style.transform=`translate3d(${next?-next.direction*s.width:0}px,0,0)`;
  track.addEventListener('transitionend',done,{once:true});timer=setTimeout(done,320);
 }
 root.addEventListener('touchstart',ev=>{
  if(settling)return;clean();if(!enabled()||ev.touches.length!==1||blocked(ev.target))return;
  const p=ev.touches[0];if(p.clientX<24||p.clientX>innerWidth-24)return;
  start={x:p.clientX,y:p.clientY,time:performance.now(),lastX:p.clientX,lastTime:performance.now(),index:getIndex(),dx:0,velocity:0};
 },{passive:true});
 root.addEventListener('touchmove',ev=>{
  if(!start||settling)return;if(ev.touches.length!==1){finish(true);return}
  const p=ev.touches[0],dx=p.clientX-start.x,dy=p.clientY-start.y,now=performance.now();
  if(!stage){if(Math.abs(dy)>10&&Math.abs(dy)>Math.abs(dx)){clean();return}if(Math.abs(dx)<10||Math.abs(dx)<Math.abs(dy)*1.3)return;if(!begin()){clean();return}}
  if(ev.cancelable)ev.preventDefault();start.velocity=(p.clientX-start.lastX)/Math.max(1,now-start.lastTime);start.lastX=p.clientX;start.lastTime=now;paint(dx);
 },{passive:false});
 root.addEventListener('touchcancel',()=>finish(true),{passive:true});
 root.addEventListener('touchend',()=>{if(start&&!settling){if(performance.now()-start.lastTime>100)start.velocity=0;finish(!enabled()||getIndex()!==start.index)}},{passive:true});
 window.addEventListener('resize',clean);window.addEventListener('blur',clean);
 return {cancel:clean};
}
