// Reskin the whole town. A skin is one file. It repaints the land, dresses
// homes and adds decorations. It never sees members, saves or private data.
// Automatic skins follow the New York calendar. Dates are MM-DD, inclusive,
// and may run across the new year. See skins/README.md.
import holiday from './holiday.mjs'
import seasons from './seasons.mjs'
// First match wins, so a holiday goes ahead of its season.
export const skins=[holiday,...seasons]
const inside=(day,{from,to})=>from<=to?day>=from&&day<=to:day>=from||day<=to
const calendar=new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',month:'2-digit',day:'2-digit'})
const newYorkDay=now=>{const day=calendar.formatToParts(now),get=t=>day.find(p=>p.type===t).value;return get('month')+'-'+get('day')}
export function skinToday(now=new Date()){
 const key=newYorkDay(now)
 return skins.find(s=>s.dates&&inside(key,s.dates))||null
}
export function validateSkins(items){
 const ids=new Set(['classic'])
 for(const s of items){
  if(!/^[a-z][a-z0-9-]+$/.test(s.id)||ids.has(s.id)||!s.name)throw Error('Invalid skin id')
  ids.add(s.id)
  if(s.dates&&![s.dates.from,s.dates.to].every(d=>/^\d\d-\d\d$/.test(d)))throw Error('Skin dates are MM-DD')
  for(const k of ['land','leaf','settle'])if(s[k]&&s[k].tones.length!==6)throw Error('Give six tones, sunrise to night')
 }
}
skinToday.day=newYorkDay;skinToday.inside=inside
