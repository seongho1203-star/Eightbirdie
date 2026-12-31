// Shared by the inline first-paint shell and the app after its session is ready.
// Keep this bootstrap self-contained: the HTML runs it before loading modules.
export function bootEntrance(win=window,doc=document){
 if(win.__eightbirdieEntrance)return win.__eightbirdieEntrance;
 const key='eightbirdie_entrance',memberKey='eightbirdie_my_member';
 const grades=['불사조','독수리','매','학','참새','병아리','지렁이','번데기'];
 const files=['phoenix','eagle-trophy','falcon','crane','sparrow-folded','chick','weed','compost'];
 const symbols=['🔥','🦅','🦅','🦢','🐦','🐥','🪱','🐛'];
 const themes=[
  ['🔥 불사조의 귀환!','#b3624c','#532c3e'],
  ['✨ 황제 귀환!','#b39135','#57411f'],
  ['⚔️ 맹수의 발톱!','#198c87','#124b56'],
  ['🦢 우아한 날개짓!','#8270b5','#43345f'],
  ['💦 앗!','#8e9b97','#43544e'],
  ['🐥 힘찬 첫걸음!','#b3954b','#5e4d27'],
  ['🪱 작지만 힘찬 도전!','#ad7298','#51334c'],
  ['🐛 다음 비상을 위한 준비!','#ba8c55','#59412d']
 ];
 let overlay=null,timer=null,removal=null,shown=0,dismissed=false,previousFocus=null;
 const valid=p=>p&&/^g[1-8]$/.test(p.id)&&typeof p.name==='string'&&p.name.length>0&&(p.rank===null||Number.isInteger(p.rank)&&p.rank>=1&&p.rank<=8);
 const controller={onShow:()=>{},onDismiss:()=>{},isOpen:()=>!!overlay,remember,show,reset,dismiss};
 win.__eightbirdieEntrance=controller;
 function paint(p){
  const rank=p.rank,i=rank===null?-1:rank-1,g=themes[i]||['우리 여덟, 오래도록 함께','#338d76','#133f36'];
  overlay.style.setProperty('--g1',g[1]);overlay.style.setProperty('--g2',g[2]);
  overlay.dataset.member=p.id;overlay.dataset.rank=rank??'';
  overlay.querySelector('.greet-kick').textContent=g[0];
  overlay.querySelector('.greet-rank').textContent=i>=0?grades[i]:'계급 대기';
  overlay.querySelector('.greet-suffix').textContent=i>=0?'등급':'';
  overlay.querySelector('.greet-who').textContent=p.name;
  const art=overlay.querySelector('.greet-art'),src=files[i]?'/ranks/'+files[i]+'.webp':'';
  if(art.dataset.src===(src||'symbol:'+i))return;
  art.dataset.src=src||'symbol:'+i;art.replaceChildren();
  const symbol=doc.createElement('span');symbol.className='greet-pic greet-symbol';symbol.textContent=symbols[i]||'⛳';symbol.setAttribute('aria-hidden','true');
  if(!src){art.append(symbol);return;}
  const image=doc.createElement('img');image.className='greet-pic wait rank-'+rank;image.alt=grades[i];image.decoding='async';image.draggable=false;
  image.onload=()=>image.classList.remove('wait');image.onerror=()=>art.replaceChildren(symbol);image.src=src;art.append(image);
  if(image.complete&&image.naturalWidth)image.classList.remove('wait');
 }
 function create(p,immediate=false){
  if(overlay)return;
  previousFocus=doc.activeElement;shown=Date.now();
  overlay=doc.createElement('div');overlay.setAttribute('role','button');overlay.tabIndex=0;overlay.className='greet-overlay greet-poster'+(immediate?' early show':'');
  overlay.setAttribute('aria-label','화면을 눌러 입장하기');overlay.setAttribute('aria-describedby','entrance-greeting');
  overlay.innerHTML='<span class="greet-art"></span><span class="greet-text" id="entrance-greeting"><span class="greet-kick"></span><span class="greet-name"><span class="greet-rank"></span><span class="greet-suffix"></span><br><span class="greet-who"></span>님</span><span class="greet-msg">입장하였습니다 · 화면을 누르면 넘어갑니다</span></span>';
  paint(p);overlay.onclick=dismiss;
  overlay.onselectstart=overlay.ondragstart=overlay.oncontextmenu=ev=>ev.preventDefault();
  overlay.onkeydown=ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();dismiss();}};
  doc.body.append(overlay);doc.documentElement.classList.add('entrance-open');
  if(!immediate)win.requestAnimationFrame(()=>win.requestAnimationFrame(()=>overlay?.classList.add('show')));
  overlay.focus({preventScroll:true});controller.onShow();
 }
 function remember(p){
  if(!valid(p))return false;
  try{win.localStorage.setItem(key,JSON.stringify({id:p.id,name:p.name,rank:p.rank}));}catch{}
  if(overlay&&!dismissed)paint(p);return true;
 }
 function show(p){
  if(!remember(p)||dismissed)return;
  create(p);win.clearTimeout(timer);timer=win.setTimeout(dismiss,Math.max(600,3000-(Date.now()-shown)));
 }
 function dismiss(){
  if(!overlay||dismissed)return;dismissed=true;win.clearTimeout(timer);
  overlay.classList.remove('show');overlay.classList.add('hide');
  removal=win.setTimeout(()=>{overlay?.remove();overlay=null;doc.documentElement.classList.remove('entrance-open');controller.onDismiss();if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true});},450);
 }
 function reset(){
  win.clearTimeout(timer);win.clearTimeout(removal);overlay?.remove();overlay=null;dismissed=false;
  doc.documentElement.classList.remove('entrance-open');try{win.localStorage.removeItem(key);}catch{}
 }
 try{const p=JSON.parse(win.localStorage.getItem(key)||'null');if(valid(p)&&p.id===win.localStorage.getItem(memberKey)){create(p,true);timer=win.setTimeout(dismiss,8000);}}catch{}
 return controller;
}

// Print media lets the inline entrance run without waiting for external CSS.
// The app waits for this promise before drawing its normal screens.
export function loadAppStyles(urls,win=window,doc=document){
 return Promise.all(urls.map(href=>new Promise(resolve=>{
  const link=doc.createElement('link');link.rel='stylesheet';link.media='print';link.href=href;
  const ready=()=>{link.onload=link.onerror=null;link.media='all';resolve();};
  link.onload=link.onerror=ready;doc.head.append(link);
 })));
}

export const ENTRANCE_STYLE=`
html.entrance-open,html.entrance-open body{overflow:hidden;overscroll-behavior:none}
html.entrance-open #app{visibility:hidden}
.greet-poster,.greet-poster *{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;-webkit-user-drag:none;box-sizing:border-box;font-family:Pretendard,-apple-system,BlinkMacSystemFont,system-ui,'Apple SD Gothic Neo',sans-serif}
.greet-poster{position:fixed;inset:0;z-index:9999;width:100%;height:100vh;height:100dvh;margin:0;border:0;border-radius:0;outline:none;appearance:none;overflow:hidden;color:#fff;background:linear-gradient(160deg,var(--g1),var(--g2));display:flex;flex-direction:column;align-items:stretch;justify-content:flex-end;padding:32px max(26px,env(safe-area-inset-right)) calc(56px + env(safe-area-inset-bottom)) max(26px,env(safe-area-inset-left));text-align:left;cursor:pointer;opacity:0;transition:opacity .35s ease;touch-action:manipulation}
.greet-poster.show{opacity:1}.greet-poster.hide{opacity:0;transition-duration:.4s}
.greet-poster.early{transition:none}.greet-poster.early.hide{transition:opacity .4s ease}
.greet-poster.early .greet-kick,.greet-poster.early .greet-name,.greet-poster.early .greet-msg{transform:none;opacity:1;transition:none}
.greet-pic{position:absolute;right:4vw;top:calc(10vh + env(safe-area-inset-top));width:min(70vw,320px);height:auto;object-fit:contain;transform:translateX(70px) scale(.92);opacity:0;transition:transform .9s cubic-bezier(.2,.8,.2,1),opacity .5s ease;pointer-events:none}
.greet-poster.show .greet-pic{transform:none;opacity:1}.greet-poster.show .greet-pic.wait{transform:translateX(70px) scale(.92);opacity:0}
.greet-symbol{font-size:min(54vw,230px);line-height:1.2;text-align:center}
.greet-text{position:relative;display:block}.greet-kick,.greet-name,.greet-msg{display:block;transform:translateY(16px);opacity:0;transition:transform .5s ease,opacity .5s ease}
.greet-kick{font-size:clamp(.85rem,3.6vw,.98rem);font-weight:700}.greet-name{margin-top:8px;font-size:clamp(2.4rem,11vw,3.4rem);font-weight:900;line-height:1.06;letter-spacing:-.03em;word-break:keep-all}.greet-msg{margin-top:14px;font-size:clamp(.8rem,3.4vw,.9rem);font-weight:500}
.greet-poster.show .greet-kick{transform:none;opacity:.88;transition-delay:.2s}.greet-poster.show .greet-name{transform:none;opacity:1;transition-delay:.3s}.greet-poster.show .greet-msg{transform:none;opacity:.85;transition-delay:.4s}
@media(max-height:550px){.greet-poster{padding-bottom:calc(26px + env(safe-area-inset-bottom))}.greet-pic{top:calc(4vh + env(safe-area-inset-top));width:min(42vw,48vh,250px)}}
@media(prefers-reduced-motion:reduce){.greet-poster,.greet-pic,.greet-kick,.greet-name,.greet-msg{transition:none!important;transform:none!important}}
`;
