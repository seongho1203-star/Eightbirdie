import test from 'node:test';
import assert from 'node:assert/strict';
import {canConsumeScroll,createModalScrollLock} from '../public/modal-scroll.js';

test('팝업 내부는 스크롤하고 상단·하단 끝에서는 배경으로 스크롤을 넘기지 않는다',()=>{
 const box={scrollTop:0,scrollHeight:500,clientHeight:200};
 assert(!canConsumeScroll(box,20));assert(canConsumeScroll(box,-20));
 box.scrollTop=300;assert(canConsumeScroll(box,20));assert(!canConsumeScroll(box,-20));
 box.scrollTop=150;assert(canConsumeScroll(box,20));assert(canConsumeScroll(box,-20));
 assert(!canConsumeScroll({scrollTop:0,scrollHeight:200,clientHeight:200},-20));
});
test('팝업 교체·재렌더 중에도 최초 위치를 유지하며 닫을 때 스타일과 스크롤을 복구한다',()=>{
 const events={},classes=new Set(),calls=[];
 const style={position:'relative',top:'',left:'',right:'',width:'',overflow:'',paddingRight:'4px'};
 const doc={body:{style},documentElement:{clientWidth:390,style:{overflow:'auto'},classList:{add:v=>classes.add(v),remove:v=>classes.delete(v)}},addEventListener:(key,fn)=>events[key]=fn};
 const win={innerWidth:390,scrollX:0,scrollY:723,getComputedStyle:el=>({paddingRight:el.style?.paddingRight||'0px',overflowY:el.overflowY||'visible'}),scrollTo:v=>calls.push(v)};
 const sync=createModalScrollLock(win,doc);sync(true);assert.equal(style.position,'fixed');assert.equal(style.top,'-723px');assert(classes.has('modal-open'));
 win.scrollY=0;sync(true);assert.equal(style.top,'-723px');assert.equal(calls.length,0);
 let prevented=false;const backdrop={nodeType:1,closest:()=>null};
 events.touchstart({touches:[{clientX:10,clientY:100}]});events.touchmove({target:backdrop,touches:[{clientX:10,clientY:140}],cancelable:true,preventDefault:()=>prevented=true});assert(prevented);
 const dialog={nodeType:1,overflowY:'auto',scrollTop:80,scrollHeight:600,clientHeight:200,closest(){return this}};
 prevented=false;events.touchmove({target:dialog,touches:[{clientX:10,clientY:160}],cancelable:true,preventDefault:()=>prevented=true});assert(!prevented);
 dialog.scrollTop=0;events.touchmove({target:dialog,touches:[{clientX:10,clientY:180}],cancelable:true,preventDefault:()=>prevented=true});assert(prevented);
 sync(false);assert.equal(style.position,'relative');assert.equal(style.top,'');assert.equal(style.paddingRight,'4px');assert.equal(doc.documentElement.style.overflow,'auto');assert(!classes.has('modal-open'));assert.deepEqual(calls,[{left:0,top:723,behavior:'instant'}]);
 sync(false);assert.equal(calls.length,1);
});
