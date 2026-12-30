import {ENTRY_FILE,STYLE_FILES} from './module-map';
import {bootEntrance,loadAppStyles,ENTRANCE_STYLE} from '../public/entrance.js';
export const dynamic='force-dynamic';
const entranceScript='('+bootEntrance.toString()+')();';
const styleScript='window.eightbirdieStylesReady=('+loadAppStyles.toString()+')('+JSON.stringify(STYLE_FILES)+');';
const html=`<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#087f6b"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="에잇버디"><link rel="icon" href="/icons/eightbirdie-golf-v2-32.png"><link rel="apple-touch-icon" href="/icons/eightbirdie-golf-v2-180.png"><link rel="manifest" href="/manifest.json"><title>에잇버디</title><style id="greetingStyle">${ENTRANCE_STYLE}</style><link rel="preload" href="/fonts/PretendardVariable.woff2" as="font" type="font/woff2" crossorigin><script>${styleScript}</script></head><body><script>${entranceScript}</script><div id="app"><p class="loading">이름을 불러오고 있습니다.</p></div><script type="module" src="${ENTRY_FILE}"></script></body></html>`;
export function GET(){return new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}})}
