import test from 'node:test';
import assert from 'node:assert/strict';
import {bootEntrance,loadAppStyles} from '../public/entrance.js';

function element(tag='div'){
 const classes=new Set(),parts={},attributes={},children=[];
 return {tagName:tag.toUpperCase(),attributes,children,style:{setProperty(){}},dataset:{},classList:{add:x=>classes.add(x),remove:x=>classes.delete(x),contains:x=>classes.has(x)},setAttribute(k,v){attributes[k]=v;},append(...nodes){children.push(...nodes);},replaceChildren(...nodes){children.splice(0,children.length,...nodes);},remove(){this.removed=true;},focus(){},querySelector:key=>parts[key]??=(element())};
}

function startup(member='g3',cached={id:'g3',name:'신성호',rank:4}){
 const data=new Map([['eightbirdie_my_member',member],['eightbirdie_entrance',JSON.stringify(cached)]]),shown=[],links=[],timers=[];
 const win={localStorage:{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)},setTimeout:(fn,ms)=>{timers.push({fn,ms});return timers.length;},clearTimeout(){},requestAnimationFrame:()=>{throw Error('Cached first paint must not wait for a frame');}};
 const doc={head:{append:x=>links.push(x)},body:{append:x=>shown.push(x)},documentElement:element(),createElement:element};
 return {win,doc,shown,links,timers};
}
test('스타일 응답이 오지 않아도 캐시 계급은 즉시 전체 화면으로 표시한다',async()=>{
 const f=startup();let ready=false;
 const styles=loadAppStyles(['/one.css','/two.css'],f.win,f.doc).then(()=>ready=true);
 assert.deepEqual(f.links.map(x=>x.media),['print','print']);
 const entrance=bootEntrance(f.win,f.doc);assert(entrance.isOpen());assert.equal(f.shown.length,1);assert.match(f.shown[0].className,/early show/);
 assert.equal(f.shown[0].querySelector('.greet-rank').textContent,'학');assert.equal(f.shown[0].querySelector('.greet-who').textContent,'신성호');assert.equal(ready,false);
 for(const link of f.links)link.onload();await styles;assert(ready);assert(f.links.every(x=>x.media==='all'));
});
test('다른 멤버의 캐시를 입장 계급으로 노출하지 않는다',()=>{
 const f=startup('g8');assert(!bootEntrance(f.win,f.doc).isOpen());assert.equal(f.shown.length,0);
});

test('캐시에 남은 순위도 최신 계급 이름과 전용 그림으로 즉시 표시한다',()=>{
 for(const [rank,grade,file] of [[1,'불사조','phoenix'],[7,'지렁이','weed'],[8,'번데기','compost']]){
  const f=startup('g2',{id:'g2',name:'서승진',rank});bootEntrance(f.win,f.doc);const poster=f.shown[0],art=poster.querySelector('.greet-art');
  assert.equal(poster.querySelector('.greet-rank').textContent,grade);assert.equal(art.children[0].src,'/ranks/'+file+'.webp');assert.equal(art.children[0].alt,grade);assert.equal(art.children[0].draggable,false);
 }
});
test('입장 포스터는 선택·이미지 끌기·문맥 메뉴를 차단하고 키보드로 한 번만 닫힌다',()=>{
 const f=startup(),entrance=bootEntrance(f.win,f.doc),poster=f.shown[0];assert.equal(poster.tagName,'DIV');assert.equal(poster.attributes.role,'button');assert.equal(poster.tabIndex,0);
 for(const handler of ['onselectstart','ondragstart','oncontextmenu']){let prevented=false;poster[handler]({preventDefault(){prevented=true;}});assert(prevented);}
 let prevented=false;poster.onkeydown({key:' ',preventDefault(){prevented=true;}});assert(prevented);assert(poster.classList.contains('hide'));assert.equal(f.timers.at(-1).ms,450);
 const before=f.timers.length;poster.onclick();assert.equal(f.timers.length,before);f.timers.at(-1).fn();assert.equal(entrance.isOpen(),false);assert.equal(poster.removed,true);
});
