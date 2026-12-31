// JTFAG's roulette motion and procedural UI clicks, using server-saved mission results.
export const ROLL_EASE='cubic-bezier(0.2, 0.6, 0.4, 1)',ROLL_MS=4200,ROLL_STAGGER=700,ROLL_ITEMS=72;
let audioContext;
export function armMissionAudio(){try{const AC=window.AudioContext||window.webkitAudioContext;if(AC){audioContext??=new AC();if(audioContext.state==='suspended')audioContext.resume().catch(()=>{})}}catch{}}
export function rollBezierTimes(n){const bez=(s,a,b)=>3*(1-s)*(1-s)*s*a+3*(1-s)*s*s*b+s*s*s,out=[];for(let k=1;k<=n;k++){const p=k/n;let lo=0,hi=1;for(let i=0;i<30;i++){const mid=(lo+hi)/2;if(bez(mid,.6,1)<p)lo=mid;else hi=mid}out.push(bez((lo+hi)/2,.2,.4))}return out}
function playRollSound(durations,landing=true){
 let nodes=[];
 try{if(document.hidden||!audioContext)return;const ctx=audioContext,t0=ctx.currentTime+.05,times=rollBezierTimes(ROLL_ITEMS-1);
 const tone=(at,freq,len,vol,type)=>{const oscillator=ctx.createOscillator(),gain=ctx.createGain();oscillator.type=type;oscillator.frequency.setValueAtTime(freq,at);oscillator.frequency.exponentialRampToValueAtTime(freq*.7,at+len);gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(vol,at+.003);gain.gain.exponentialRampToValueAtTime(.0001,at+len);oscillator.connect(gain);gain.connect(ctx.destination);oscillator.start(at);oscillator.stop(at+len+.02);nodes.push(oscillator)};
 durations.forEach((d,k)=>{const base=k===0?1500:1150;times.forEach((tf,i)=>{const last=i>=times.length-6;tone(t0+tf*d/1000,base*(.96+Math.random()*.08),last?0.035:0.02,last?0.16:0.09,'square')});if(landing){const end=t0+d/1000;tone(end,k===0?880:740,.5,.2,'sine');tone(end,k===0?1320:1110,.35,.1,'sine')}});
 }catch{}
 return ()=>nodes.forEach(node=>{try{node.stop()}catch{}});
}
function playMissionLanding(){try{if(document.hidden||!audioContext)return;const ctx=audioContext;for(const freq of [880,1320]){const osc=ctx.createOscillator(),gain=ctx.createGain();osc.type='sine';osc.frequency.value=freq;gain.gain.setValueAtTime(.0001,ctx.currentTime);gain.gain.exponentialRampToValueAtTime(.12,ctx.currentTime+.01);gain.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+.35);osc.connect(gain);gain.connect(ctx.destination);osc.start();osc.stop(ctx.currentTime+.4);}}catch{}}
export function reelItems(finalText,pool,random=Math.random){const candidates=pool.length?pool:[finalText],items=[];let last='';for(let j=0;j<ROLL_ITEMS-1;j++){let choices=candidates.filter(x=>x!==last);if(!choices.length)choices=candidates;const text=choices[Math.floor(random()*choices.length)];items.push(text);last=text}items.push(finalText,candidates[Math.floor(random()*candidates.length)]);return items}
export async function rollMission({boxes,finals,loadFinals,who=finals?.map(x=>!!x.who)||[],definitions,button,duration=ROLL_MS}){
 const load=()=>loadFinals?loadFinals():Promise.resolve(finals);
 if(button){button.disabled=true;button.textContent=who.length===1?'다시 뽑는 중':'미션 뽑는 중';button.setAttribute('aria-busy','true');}
 const reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 if(reduce||!boxes.length||boxes.some(x=>!x)||boxes.length!==who.length){try{return await load();}finally{button?.removeAttribute('aria-busy');}}
 let confirmed=!loadFinals,frame1,frame2,timer,finished=false;
 const strips=boxes.map((box,k)=>{
  const height=Math.max(28,Math.round(box.getBoundingClientRect().height)),win=Math.round(height*1.5),pad=Math.round((win-height)/2),pool=definitions.filter(d=>!!(d.who||d.team)===!!who[k]).map(d=>d.text.replaceAll('{T}','○○')),strip=document.createElement('span');
  strip.className='reel-strip';strip.style.lineHeight=height+'px';strip.style.transform='translateY('+pad+'px)';
  for(const text of reelItems(finals?.[k]?.text||'미션 확인 중…',pool)){const item=document.createElement('span');item.className='reel-it';item.style.height=height+'px';item.textContent=text;strip.append(item);}
  box.classList.add('reel-host');box.setAttribute('aria-busy','true');box.replaceChildren(strip);box.style.height=win+'px';box.style.margin=-pad+'px 0';
  return {box,strip,height,pad,duration:duration+k*ROLL_STAGGER};
 });
 // Start painting the roulette before the first server request or state refresh.
 const stopSound=playRollSound(strips.map(x=>x.duration),!loadFinals);
 frame1=requestAnimationFrame(()=>{frame2=requestAnimationFrame(()=>{for(const item of strips){item.strip.style.transition='transform '+item.duration+'ms '+ROLL_EASE;item.strip.style.transform='translateY('+(item.pad-(ROLL_ITEMS-1)*item.height)+'px)';}});});
 const vibrations=strips.map(item=>setTimeout(()=>{if(confirmed)try{navigator.vibrate?.(30)}catch{}},item.duration));
 const motionDone=new Promise(resolve=>{timer=setTimeout(resolve,Math.max(...strips.map(x=>x.duration))+500);});
 try{
  const saved=await load();
  if(!Array.isArray(saved)||saved.length!==strips.length||saved.some(x=>!x||typeof x.text!=='string'))throw Error('저장된 미션을 다시 확인해 주세요.');
  // Only the server-confirmed assignment replaces the pending landing row.
  strips.forEach((item,k)=>{item.strip.children[ROLL_ITEMS-1].textContent=saved[k].text;});confirmed=true;
  await motionDone;finished=true;if(loadFinals)playMissionLanding();return saved;
 }finally{
  clearTimeout(timer);vibrations.forEach(clearTimeout);cancelAnimationFrame(frame1);if(frame2)cancelAnimationFrame(frame2);
  if(!finished)stopSound?.();button?.removeAttribute('aria-busy');strips.forEach(item=>item.box.removeAttribute('aria-busy'));
 }
}
