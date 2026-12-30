import test from 'node:test';import assert from 'node:assert/strict';
import {installTabSwipe} from '../public/tab-swipe.js';
class Surface{
 constructor(){this.events={};this.style={transform:'',setProperty:(k,v)=>{this.style[k]=v}};const classes=new Set();this.classList={add:n=>classes.add(n),remove:n=>classes.delete(n),contains:n=>classes.has(n)};this.clientWidth=390;this.scrollWidth=390;this.offsetWidth=390;this.offsetHeight=96;this.parentElement=null;}
 addEventListener(n,fn){(this.events[n]??=[]).push(fn)}removeEventListener(n,fn){this.events[n]=(this.events[n]||[]).filter(x=>x!==fn)}
 emit(n,ev={}){for(const fn of [...this.events[n]||[]])fn({target:this,cancelable:true,preventDefault(){},...ev})}
 closest(){return null}getBoundingClientRect(){return {top:-404,left:0,width:390,height:1800}}
}
function fixture(){
 const previous={window:global.window,getComputedStyle:global.getComputedStyle};const win=new Surface();win.scrollY=500;win.matchMedia=()=>({matches:false});global.window=win;global.getComputedStyle=()=>({overflowX:'visible'});
 const root=new Surface(),box=new Surface(),clip=new Surface(),pager=new Surface(),bar=new Surface(),switcher=new Surface(),pages=Array.from({length:5},()=>new Surface());pager.children=pages;let index=0,changed=0,busy=false;
 const nodes={'#appContainer':box,'#pagerClip':clip,'#pager':pager,'#topBar':bar,'#pageSwitch':switcher};root.querySelector=s=>nodes[s];
 const controller=installTabSwipe(root,{enabled:()=>true,getIndex:()=>index,count:5,onBusy:v=>{busy=v},onChange:(v,dir,top)=>{index=v;changed++;win.scrollY=top}});
 const transition=()=>pager.emit('transitionend',{propertyName:'transform'});
 return {root,box,clip,pager,bar,switcher,pages,win,controller,transition,get index(){return index},get changed(){return changed},get busy(){return busy},close(){controller.cancel();global.window=previous.window;global.getComputedStyle=previous.getComputedStyle}};
}
test('탭 클릭은 실제 화면을 이동하고 스크롤한 상태에서도 다음 화면을 막대 아래에 놓는다',()=>{
 const f=fixture();try{const actual=f.pages[2];assert.equal(f.controller.slideTo(2),true);assert(f.busy);assert(f.box.classList.contains('swiping'));assert.equal(f.pages[2],actual);assert.equal(actual.style.transform,'translateY(500px)');assert.equal(f.pager.style.transform,'translate3d(-812px,0,0)');f.transition();assert.equal(f.index,2);assert.equal(f.changed,1);assert.equal(f.win.scrollY,0);assert.equal(f.bar.style.transform,'');assert.equal(actual.style.transform,'');assert(!f.busy);assert(!f.box.classList.contains('swiping'));f.transition();assert.equal(f.changed,1);}finally{f.close()}
});
test('세로 스크롤·짧은 끌기·화면 끝 동작은 탭을 바꾸지 않고 다음 동작을 막지 않는다',()=>{
 const f=fixture(),point=(x,y)=>({button:0,pointerType:'mouse',clientX:x,clientY:y});try{
 f.root.emit('pointerdown',point(250,300));f.win.emit('pointermove',point(245,350));f.win.emit('pointerup');assert(!f.busy);assert.equal(f.changed,0);
 f.root.emit('pointerdown',point(250,300));f.win.emit('pointermove',point(230,300));f.win.emit('pointermove',point(220,300));f.win.emit('pointerup');f.transition();assert.equal(f.index,0);assert(!f.busy);
 f.root.emit('pointerdown',point(250,300));f.win.emit('pointermove',point(270,300));f.win.emit('pointermove',point(380,300));f.win.emit('pointerup');f.transition();assert.equal(f.index,0);assert.equal(f.changed,0);assert.equal(f.controller.slideTo(1),true);f.transition();assert.equal(f.index,1);
 }finally{f.close()}
});
test('입력칸과 가로 표에서 시작한 손짓은 페이지 전환이 가로채지 않고 취소 후 다시 이동할 수 있다',()=>{
 const f=fixture();try{const input=new Surface();input.closest=()=>input;f.root.emit('pointerdown',{target:input,button:0,pointerType:'mouse',clientX:300,clientY:300});f.win.emit('pointermove',{clientX:50,clientY:300});f.win.emit('pointerup');assert(!f.busy);assert.equal(f.changed,0);
 const table=new Surface();table.clientWidth=200;table.scrollWidth=800;global.getComputedStyle=()=>({overflowX:'auto'});f.root.emit('pointerdown',{target:table,button:0,pointerType:'mouse',clientX:300,clientY:300});f.win.emit('pointermove',{clientX:50,clientY:300});f.win.emit('pointerup');assert(!f.busy);
 assert(f.controller.slideTo(1));f.win.emit('resize');assert(!f.busy);assert.equal(f.changed,0);assert(f.controller.slideTo(2));f.transition();assert.equal(f.index,2);
 }finally{f.close()}
});
