import test from 'node:test';import assert from 'node:assert/strict';
import {forecastWeather,completeForecast} from '../public/round-weather.js';
test('날씨 연결 경로가 달라도 같은 날짜를 사용하고 누락 값을 예보로 표시하지 않는다',async()=>{
 const daily={time:['2027-01-14'],weather_code:[0],temperature_2m_max:[8.4],temperature_2m_min:[-1.2],precipitation_probability_max:[20]};const info={date:'2027-01-14',forecastUrl:'https://api.open-meteo.com/v1/forecast?latitude=35&longitude=126'};const result=await completeForecast(info,async()=>Response.json({daily}));assert.equal(result.text,'-1° ~ 8° · 강수 20%');assert.equal(forecastWeather({daily:{...daily,temperature_2m_max:[null]}},info.date).source,undefined);assert.equal(forecastWeather({daily},'2027-01-15').source,undefined);await assert.rejects(()=>completeForecast({...info,forecastUrl:'https://untrusted.invalid'}));
});
