export function forecastWeather(data,date){
 const d=data?.daily,i=d?.time?.indexOf(date);if(i===undefined||i<0)return {icon:'☁️',text:'해당 날짜 예보를 준비하고 있습니다.'};
 const code=d.weather_code?.[i],high=d.temperature_2m_max?.[i],low=d.temperature_2m_min?.[i],rain=d.precipitation_probability_max?.[i];if(![code,high,low].every(Number.isFinite))return {icon:'☁️',text:'해당 날짜 예보를 준비하고 있습니다.'};
 return {icon:code===0?'☀️':code<=3?'⛅':code>=71&&code<=77?'❄️':code>=95?'⛈️':code>=51?'🌧️':'☁️',text:`${Math.round(low)}° ~ ${Math.round(high)}°${Number.isFinite(rain)?' · 강수 '+rain+'%':''}`,date,source:'Open-Meteo'};
}
export async function completeForecast(info,send=fetch){
 if(!info.forecastUrl)return info;const url=new URL(info.forecastUrl);if(url.origin!=='https://api.open-meteo.com'||url.pathname!=='/v1/forecast'||url.username||url.password)throw Error('날씨 정보 주소를 확인해 주세요.');
 const response=await send(url,{signal:AbortSignal.timeout(8000)});if(!response.ok)throw Error('날씨 예보 연결 실패');return forecastWeather(await response.json(),info.date);
}
