import {readdirSync,readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const root=new URL('../public/',import.meta.url),art=readdirSync(new URL('achievements/',root)).filter(name=>/\.(webp|png|svg)$/.test(name)).sort().map(name=>'/achievements/'+name),icons=['32','180','192','512','maskable-512'].map(size=>'/icons/eightbirdie-golf-v2-'+size+'.png');
const ranks=readdirSync(new URL('ranks/',root)).filter(name=>/\.(webp|png|svg)$/.test(name)).map(name=>'/ranks/'+name);
const marks=readdirSync(new URL('club-marks/v1/',root)).filter(name=>/\.(webp|png|svg|jpe?g)$/.test(name)).sort().map(name=>'/club-marks/v1/'+name);
const files=[...art,...icons,...ranks,...marks].map(url=>({url,revision:createHash('sha256').update(readFileSync(new URL('.'+url,root))).digest('hex').slice(0,20)})),version=createHash('sha256').update(JSON.stringify(files)).digest('hex').slice(0,20);
writeFileSync(new URL('achievement-assets.js',root),'// Generated from the artwork shipped with this app.\nself.EIGHTBIRDIE_ART='+JSON.stringify({version,files})+';\n');
const sw=new URL('sw.js',root);writeFileSync(sw,readFileSync(sw,'utf8').replace(/importScripts\('\/achievement-assets\.js(?:\?v=[a-f0-9]+)?'\);/,"importScripts('/achievement-assets.js?v="+version+"');"));
console.log('Artwork manifest:',files.length,'local images');
