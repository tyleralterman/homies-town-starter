// The town has New York's real weather: sky.mjs on the server reads it, and
// realWeather below turns that answer into what the map draws. With no answer the
// town gets calmWeather. Someone trying on another season sees townWeather, which
// is make-believe and worked out from the date and time alone.
const hour=3600000,day=24*hour,year=365.2425*day
const clamp=v=>Math.max(0,Math.min(1,v)),step=(a,b,v)=>{v=clamp((v-a)/(b-a));return v*v*(3-2*v)}
function hash(n,lane){let h=Math.imul(n|0,374761393)+Math.imul(lane,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296}
// Wandering value from 0 to 1 that takes about span to change its mind.
function drift(ms,span,lane){const x=ms/span,i=Math.floor(x),f=x-i,u=f*f*(3-2*f);return hash(i,lane)*(1-u)+hash(i+1,lane)*u}
const january=Date.UTC(2026,0,1,5)
// Where we are in the year, 0 on January 1 in New York.
export const yearDay=ms=>(((ms-january)%year+year)%year)/day
const hourOf=ms=>(((ms-january)%day+day)%day)/hour
// Degrees Celsius, a touch colder in winter than the real city, for the snow.
export function warmth(ms){
 return 11.5-14.5*Math.cos((yearDay(ms)-20)/365.2425*2*Math.PI)+3*Math.cos((hourOf(ms)-15)/24*2*Math.PI)+9*(drift(ms,3.2*day,1)-.5)
}
// How hard it is raining or snowing, 0 to 1, and how grey the sky is.
function wet(ms){
 const v=.56*drift(ms,17*hour,2)+.44*drift(ms,5.5*hour,3)
 return {fall:step(.665,.82,v),cloud:step(.5,.7,v)}
}
// Snow on the ground: what fell over the last few days, less what melted.
function lying(ms){
 let pack=0
 // Counted on the hour, so the answer doesn't depend on the minute you look.
 const top=Math.floor(ms/hour)*hour
 for(let h=132;h>=0;h--){
  const t=top-h*hour,c=warmth(t)
  if(c<1.2)pack=Math.min(1.25,pack+wet(t).fall*.21)
  if(c>0)pack=Math.max(0,pack-c*.0055)
 }
 // The heart of winter always keeps some snow on the ground.
 const d=yearDay(ms),heart=step(338,352,d)+step(66,46,d)
 return clamp(Math.max(pack,.85*heart))
}
let kept=null
export function townWeather(now=Date.now()){
 const ms=Math.floor(+now/20000)*20000
 if(kept?.ms===ms)return kept
 const c=warmth(ms),{fall,cloud}=wet(ms),snow=step(1.6,.4,c)
 const before=Math.max(wet(ms-hour).fall,wet(ms-2*hour).fall),h=hourOf(ms),d=yearDay(ms)
 const damp=step(.35,.75,drift(ms,2.3*day,5))*(d<140||d>240?1:.35)
 kept={ms,warmth:c,day:d,
  rain:fall*(1-snow),snow:fall*snow,cloud,
  wind:drift(ms,7*hour,4)**1.6,
  // Mist gathers before breakfast on still, dry mornings.
  mist:damp*step(4,6,h)*step(9.6,7.6,h)*(1-fall),
  // A rainbow follows the rain for a while.
  rainbow:step(.08,.25,before)*(1-step(.0,.05,fall))*(1-snow),
  pack:lying(ms)}
 return kept
}
// What the server read in Central Park, as the map needs it. night is 0 to 1.
export function realWeather(sky,now=Date.now()){
 const c=sky.temp,rain=clamp(sky.rain),snow=clamp(sky.snow),wet=Math.max(rain,snow)
 return {ms:+now,warmth:c,day:yearDay(+now),rain,snow,cloud:Math.max(clamp(sky.cloud),wet>.1?.7:0),
  wind:clamp(sky.wind),mist:clamp(sky.mist)*(1-.6*wet),
  // Up to an hour and a half after rain, if there are gaps for the sun.
  rainbow:sky.dry!=null&&sky.dry>0&&wet<.02?step(95,60,sky.dry)*step(.9,.6,sky.cloud):0,
  // A dusting shows a little, one inch whitens the grass, three inches covers everything.
  pack:sky.depth>0?clamp(.12+.88*Math.min(1,sky.depth/3)**.6):0}
}
// An ordinary quiet day at this time of year.
export const calmWeather=(now=Date.now())=>({ms:+now,warmth:warmth(+now),day:yearDay(+now),rain:0,snow:0,cloud:.25,wind:.2,mist:0,rainbow:0,pack:0})
// The snow stays for the holidays, just until January 2. Until then
// the town has its own gentle winter: snow on the ground, light snowfall now and
// then, never rain. At midnight in New York the real weather takes over by itself.
export const snowKeptUntil=Date.UTC(2027,0,2,5)
export const keptSnow=(now=Date.now())=>{
 const ms=+now,snow=.28*step(.38,.72,drift(ms,2.6*hour,6))
 return {ms,warmth:-1,day:yearDay(ms),rain:0,snow,cloud:.2+1.6*snow,wind:.12+.2*drift(ms,7*hour,4),mist:0,rainbow:0,pack:.9}
}
export const weatherWord=w=>w.snow>.05?'snow':w.rain>.05?'rain':w.mist>.3?'mist':w.rainbow>.3?'rainbow':w.cloud>.6?'cloud':w.wind>.6?'wind':'clear'
