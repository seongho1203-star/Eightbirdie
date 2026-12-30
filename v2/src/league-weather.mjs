import {findScheduledCourse} from '../../public/round-schedule.js';
import {fail} from './rules.mjs';
import {forecastWeather} from '../../public/round-weather.js';
const cache=new Map();
export async function roundWeather(current,id,send=fetch,timestamp=Date.now()){
 const r=current.rounds.find(r=>r.id===id)||Object.values(current.features).find(r=>r.kind==='schedule'&&r.id===id&&!r.cancelled);if(!r)fail('일정을 확인해 주세요.',404);
 const date=r.played_on||r.date,today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(new Date(timestamp)),days=Math.round((Date.parse(date+'T12:00:00Z')-Date.parse(today+'T12:00:00Z'))/864e5);
 if(days<0)return {icon:'⛳',text:'라운드 기록을 확인해 주세요.'};if(days>15)return {icon:'☁️',text:'라운드 15일 전부터 날씨 예보가 표시됩니다.'};
 const geo=r.lat!=null?r:findScheduledCourse(r.course);if(!geo||geo.lat==null)return {icon:'⛳',text:'골프장을 목록에서 선택하면 날씨가 연결됩니다.'};
 const key=[date,geo.lat,geo.lon].join(':'),saved=cache.get(key);if(saved&&timestamp-saved.at<30*60e3)return saved.value;
 const url=new URL('https://api.open-meteo.com/v1/forecast');url.search=new URLSearchParams({latitude:geo.lat,longitude:geo.lon,daily:'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',forecast_days:'16',timezone:'Asia/Seoul'});
 let value;try{const response=await send(url,{signal:AbortSignal.timeout(8000)});if(!response.ok)throw Error('Forecast unavailable');value=forecastWeather(await response.json(),date);}catch{return {icon:'☁️',text:'날씨 예보를 확인하고 있습니다.',date,forecastUrl:url.href};}
 cache.set(key,{at:timestamp,value});if(cache.size>100)cache.delete(cache.keys().next().value);return value;
}
