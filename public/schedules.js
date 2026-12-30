export function scheduledRounds(state){return Object.values(state.features||{}).filter(x=>x.kind==='schedule'&&!x.roundId&&!x.cancelled).sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time)||a.id.localeCompare(b.id))}
export function validatePlannedRound(data){
 const course=typeof data.course==='string'?data.course.trim():'',date=String(data.date||''),time=String(data.time||'08:00'),parsed=new Date(date+'T12:00:00Z');
 if(!course||course.length>100||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(parsed.getTime())||parsed.toISOString().slice(0,10)!==date||+date.slice(0,4)<2000||+date.slice(0,4)>2100||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))throw Error('골프장·날짜·티오프 시간을 확인해 주세요.');
 const out=data.out??'',into=data.into??'';
 if(typeof out!=='string'||typeof into!=='string'||out.trim().length>80||into.trim().length>80)throw Error('전반·후반 코스를 확인해 주세요.');
 const lat=data.lat??null,lon=data.lon??null;if((lat===null)!==(lon===null)||lat!==null&&(!Number.isFinite(lat)||Math.abs(lat)>90||!Number.isFinite(lon)||Math.abs(lon)>180))throw Error('골프장 위치를 확인해 주세요.');
 return {course,date,time,out:out.trim(),into:into.trim(),lat,lon};
}
