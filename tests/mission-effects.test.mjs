import test from 'node:test';import assert from 'node:assert/strict';import {reelItems,rollBezierTimes,rollMission,ROLL_EASE,ROLL_MS,ROLL_STAGGER,ROLL_ITEMS} from '../public/mission-effects.js';
test('JTFAG와 동일한 감속·두 번째 칸 지연·72칸 뒤 서버 결과로 멈춘다',()=>{assert.equal(ROLL_MS,4200);assert.equal(ROLL_STAGGER,700);assert.equal(ROLL_EASE,'cubic-bezier(0.2, 0.6, 0.4, 1)');const items=reelItems('서버에서 정한 미션',['A','B','C'],()=>.5);assert.equal(items.length,ROLL_ITEMS+1);assert.equal(items[ROLL_ITEMS-1],'서버에서 정한 미션');assert(items.slice(0,ROLL_ITEMS-2).every((x,i)=>x!==items[i+1]));const times=rollBezierTimes(71);assert(times.every((x,i)=>x>0&&x<=1&&(!i||x>times[i-1])));assert(times.at(-1)>.999);assert(times.at(-1)-times.at(-2)>times[1]-times[0])});
test('동작 줄이기에서는 소리·진동·룰렛을 실행하지 않고 결과를 바로 표시한다',async()=>{globalThis.window={matchMedia:()=>({matches:true})};try{await rollMission({boxes:[{getBoundingClientRect:()=>{throw Error('motion must not run')}}],finals:[{text:'결과'}],definitions:[]})}finally{delete globalThis.window}});

function reelElement(){return {children:[],style:{},attrs:{},classList:{add(){}},getBoundingClientRect:()=>({height:28}),setAttribute(k,v){this.attrs[k]=v;},removeAttribute(k){delete this.attrs[k];},append(el){this.children.push(el);},replaceChildren(...els){this.children=els;}};}
async function withMotion(run){
 const keys=['window','document','requestAnimationFrame','cancelAnimationFrame','setTimeout','clearTimeout'],saved=Object.fromEntries(keys.map(k=>[k,globalThis[k]])),frames=[],timers=[];
 Object.assign(globalThis,{window:{matchMedia:()=>({matches:false})},document:{hidden:true,createElement:reelElement},requestAnimationFrame:fn=>(frames.push(fn),frames.length),cancelAnimationFrame(){},setTimeout:(fn,ms)=>(timers.push({fn,ms}),timers.length),clearTimeout(){}});
 try{await run({frames,timers});}finally{for(const k of keys)if(saved[k]===undefined)delete globalThis[k];else globalThis[k]=saved[k];}
}
test('서버가 지연되어도 클릭 즉시 룰렛을 그리고, 서버에서 확인한 결과만 표시한다',()=>withMotion(async({frames,timers})=>{
 const boxes=[reelElement(),reelElement()],button=reelElement();let reply,calls=0,done=false;
 const response=new Promise(resolve=>reply=resolve),work=rollMission({boxes,who:[false,true],definitions:[{text:'후보 A'},{text:'후보 B',who:true}],button,loadFinals:()=>{calls++;assert(boxes.every(x=>x.children.length===1));return response;}}).then(()=>done=true);
 assert.equal(calls,1);assert.equal(button.attrs['aria-busy'],'true');assert.equal(button.textContent,'미션 뽑는 중');frames.shift()();frames.shift()();assert.match(boxes[0].children[0].style.transition,/4200ms/);
 timers.forEach(x=>x.fn());await Promise.resolve();assert.equal(done,false);assert.equal(boxes[0].children[0].children[ROLL_ITEMS-1].textContent,'미션 확인 중…');
 reply([{text:'서버 미션 A'},{text:'서버 미션 B',who:true}]);await work;assert.equal(calls,1);assert.equal(boxes[0].children[0].children[ROLL_ITEMS-1].textContent,'서버 미션 A');assert.equal(button.attrs['aria-busy'],undefined);
}));
test('미션 요청 실패는 성공 결과를 발표하지 않고 대기 표시를 해제한다',()=>withMotion(async()=>{
 const button=reelElement(),box=reelElement();await assert.rejects(rollMission({boxes:[box],who:[false],definitions:[],button,loadFinals:async()=>{throw Error('연결 실패');}}),/연결 실패/);assert.equal(button.attrs['aria-busy'],undefined);assert.equal(box.attrs['aria-busy'],undefined);assert.equal(box.children[0].children[ROLL_ITEMS-1].textContent,'미션 확인 중…');
}));
