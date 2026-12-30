// 확정된 계급 그림(public/ranks)으로 계급 뱃지·트로피 그림을 만든다.
// 실행: PLAYWRIGHT=<playwright 폴더> node scripts/make-rank-badges.mjs
import {readFileSync,writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT||'playwright');
const root=new URL('../public/',import.meta.url),pic=n=>'data:image/webp;base64,'+readFileSync(new URL('ranks/'+n+'.webp',root)).toString('base64');
const METAL={bronze:['#f3c9a0','#b06a3a','#6b3516','#e0a070'],silver:['#ffffff','#a9b4c2','#5b6675','#dfe6ee'],gold:['#fff3b8','#e0a92e','#8a5a10','#ffd86b'],legend:['#fff3b8','#e0a92e','#7a4a10','#ffd86b'],clay:['#f0b294','#b5553a','#6e2a1a','#d98a6b']};
const ENAMEL={green:['#1f7a4b','#07341f'],blue:['#2b57b8','#0a1b4d'],purple:['#7b35b5','#2a0a4d'],clay:['#a5583f','#4f1f14']};
const SHIELD='M210 18C246 46 300 58 358 52C380 100 392 170 378 236C362 312 296 368 210 404C124 368 58 312 42 236C28 170 40 100 62 52C120 58 174 46 210 18Z',ROUND='M210 20A188 188 0 1 1 209.9 20Z';
const leaf=(x,y,r,s=1)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M0 0C10-14 30-18 46-10C36 6 16 12 0 0Z" fill="url(#m)" stroke="#0004" stroke-width="1.5"/><path d="M4-1L38-8" stroke="#0004" stroke-width="1.5"/></g>`;
const laurel=Array.from({length:6},(_,i)=>{const a=(118+i*17)*Math.PI/180,x=210+168*Math.cos(a),y=212+168*Math.sin(a),d=118+i*17+68;return leaf(x,y,d,.95)+`<g transform="translate(420 0) scale(-1 1)">${leaf(x,y,d,.95)}</g>`}).join('');
const star=(x,y,s)=>`<path transform="translate(${x} ${y}) scale(${s})" d="M0-12L3.4-3.8 12-3.2 5.4 2.6 7.4 11 0 6.4-7.4 11-5.4 2.6-12-3.2-3.4-3.8Z" fill="url(#m)" stroke="#0005" stroke-width="1"/>`;
const stars=n=>Array.from({length:n},(_,i)=>{const k=i-(n-1)/2;return star(210+k*42,72+Math.abs(k)*7,1.5)}).join('');
const plate=n=>`<path d="M130 336Q210 362 290 336L298 384Q210 412 122 384Z" fill="url(#e)" stroke="url(#m)" stroke-width="9"/><text x="210" y="391" text-anchor="middle" font-family="Georgia,'Times New Roman',serif" font-weight="700" font-size="54" fill="#fff4d6" stroke="#0009" stroke-width="1.5" paint-order="stroke">${n}</text>`;
function medal({metal,enamel,shape='shield',count=0,number='',art}){const [a,b,c,d]=METAL[metal],[e1,e2]=ENAMEL[enamel],path=shape==='round'?ROUND:SHIELD;return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 420" width="420" height="420"><defs><linearGradient id="m" x1="0" y1="0" x2=".7" y2="1"><stop stop-color="${a}"/><stop offset=".38" stop-color="${b}"/><stop offset=".62" stop-color="${c}"/><stop offset="1" stop-color="${d}"/></linearGradient><radialGradient id="e" cx=".5" cy=".35" r=".75"><stop stop-color="${e1}"/><stop offset="1" stop-color="${e2}"/></radialGradient></defs><path d="${path}" fill="url(#m)" stroke="#0007" stroke-width="3"/><path d="${path}" transform="translate(210 210) scale(.885) translate(-210 -210)" fill="url(#e)" stroke="#0006" stroke-width="4"/>${laurel}${stars(count)}${art}${number?plate(number):''}<path d="M210 4l15 17-15 19-15-19z" fill="${enamel==='green'?'#1fae63':enamel==='blue'?'#2f6bea':enamel==='purple'?'#9a43e0':'#d8583a'}" stroke="url(#m)" stroke-width="5"/></svg>`;}
const img=(n,x,y,s,extra='')=>`<image href="${pic(n)}" x="${x}" y="${y}" width="${s}" height="${s}" ${extra}/>`,fire=(y=86,s=262)=>img('phoenix',210-s/2,y,s),heap=(x,y,s)=>img('compost',x,y,s);
const trophy=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 420" width="420" height="420"><defs><linearGradient id="g" x2=".6" y2="1"><stop stop-color="#fff3b8"/><stop offset=".45" stop-color="#e0a92e"/><stop offset="1" stop-color="#8a5a10"/></linearGradient><linearGradient id="k" x2="0" y2="1"><stop stop-color="#3b3b44"/><stop offset="1" stop-color="#0b0b10"/></linearGradient></defs><path d="M150 300H270L284 344H136Z" fill="url(#g)" stroke="#0006" stroke-width="2"/><path d="M112 342H308L326 404H94Z" fill="url(#k)" stroke="url(#g)" stroke-width="6"/><rect x="146" y="358" width="128" height="32" rx="6" fill="url(#g)"/><text x="210" y="381" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="17" fill="#3a2405">EIGHTBIRDIE</text>${img('phoenix',52,4,316)}</svg>`;
const out={
 'badge-phoenix2':medal({metal:'silver',enamel:'blue',count:2,number:2,art:fire()}),
 'badge-phoenix3':medal({metal:'gold',enamel:'green',count:3,number:3,art:fire()}),
 'badge-phoenix5':medal({metal:'legend',enamel:'purple',count:5,number:5,art:fire()}),
 'badge-phoenixes-1':medal({metal:'bronze',enamel:'green',shape:'round',count:1,number:3,art:fire(92,250)}),
 'badge-phoenixes-2':medal({metal:'silver',enamel:'blue',shape:'round',count:2,number:5,art:fire(92,250)}),
 'badge-phoenixes-3':medal({metal:'gold',enamel:'green',shape:'round',count:3,number:10,art:fire(92,250)}),
 'badge-upset':medal({metal:'gold',enamel:'blue',shape:'round',art:img('eagle-trophy',176,150,196,'opacity=".62"')+`<path d="M96 250V150H66L112 88L158 150H128V250Z" fill="url(#m)" stroke="#0006" stroke-width="3"/>`+img('chick',92,142,216)}),
 'badge-compost1':medal({metal:'clay',enamel:'clay',shape:'round',art:`<path d="M128 74v52M168 62v40M252 62v40M292 74v52" stroke="#f0b294" stroke-width="7" stroke-linecap="round" opacity=".75"/>`+heap(88,96,246)}),
 'badge-compost2':medal({metal:'clay',enamel:'clay',number:2,art:heap(50,104,186)+heap(184,104,186)}),
 'trophy-phoenix':trophy,
};
const b=await chromium.launch(),p=await b.newPage();
for(const [name,svg] of Object.entries(out)){const data=await p.evaluate(async svg=>{const i=new Image();i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);await i.decode();const c=document.createElement('canvas');c.width=c.height=420;c.getContext('2d').drawImage(i,0,0,420,420);return c.toDataURL('image/webp',.86)},svg);const bytes=Buffer.from(data.split(',')[1],'base64');writeFileSync(new URL('achievements/'+name+'.webp',root),bytes);console.log(name,Math.round(bytes.length/1024)+'KB');}
await b.close();
