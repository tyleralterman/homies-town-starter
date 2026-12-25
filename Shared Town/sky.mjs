// New York's real weather. The town's server asks the US National Weather Service
// what it is like in Central Park and shares one small answer with everyone, so
// no visitor's browser ever contacts the service. Nothing about the town or its
// people is sent. Only the numbers below leave this file, never the service's text.
//
// If the service is slow, down or talking nonsense, the last good answer is kept
// for a few hours. After that current() is null and the town shows a calm sky.
const host='https://api.weather.gov',agent='town-map-weather/1.0'
const minute=60000,hour=60*minute
const lasts=4*hour
const clamp=v=>Math.max(0,Math.min(1,v))
const cloudy={CLR:0,SKC:0,NSC:0,NCD:0,FEW:.15,SCT:.4,BKN:.75,OVC:1,VV:1}
const weatherCode=/^(\+|-|VC)?(?:MI|PR|BC|DR|BL|SH|TS|FZ)*((?:DZ|RA|SN|SG|IC|PL|GR|GS|UP|BR|FG|FU|HZ|DU|SA|SQ)*)$/
// One station report, such as "KNYC 241951Z AUTO 1SM -RA BR OVC013 18/17 A2964 RMK ...".
export function readStation(raw){
 if(typeof raw!=='string'||raw.length>600)return null
 const [body,rest='']=raw.split(/\sRMK\b/),out={temp:null,cloud:null,wind:null,rain:0,snow:0,mist:0,liquid:0}
 let sight=null,whole=0
 for(const w of body.trim().split(/\s+/).slice(1)){
  let m
  if(m=w.match(/^(?:\d{3}|VRB)(\d{2,3})(?:G(\d{2,3}))?KT$/))out.wind=clamp(Math.max(+m[1],.7*(+m[2]||0))/24)
  else if(/^\d$/.test(w))whole=+w
  else if(m=w.match(/^[MP]?(\d+)(?:\/(\d+))?SM$/)){sight=whole+m[1]/(m[2]||1);whole=0}
  else if(m=w.match(/^(CLR|SKC|NSC|NCD|FEW|SCT|BKN|OVC|VV)(?:\d{3})?/))out.cloud=Math.max(out.cloud??0,cloudy[m[1]])
  else if(m=w.match(/^(M?\d{2})\/(M?\d{2})?$/))out.temp=+m[1].replace('M','-')
  else if((m=w.match(weatherCode))&&w.length>1&&m[1]!=='VC'){
   const kinds=m[2].match(/../g)||[],hard=m[1]==='-'?.35:m[1]==='+'?1:.68,has=(...k)=>k.some(x=>kinds.includes(x))
   const white=has('SN','SG','GS'),wet=has('RA','PL','GR','UP')
   if(white)out.snow=Math.max(out.snow,wet?hard*.6:hard)
   if(wet)out.rain=Math.max(out.rain,white?hard*.5:hard)
   if(has('DZ'))out.rain=Math.max(out.rain,.18)
   if(has('FG'))out.mist=.9
   else if(has('BR'))out.mist=Math.max(out.mist,sight!=null&&sight<=2?.55:.35)
   else if(has('HZ','FU'))out.mist=Math.max(out.mist,.2)
  }
 }
 // The remarks carry tenths of a degree, and the hour's rain or melted snow in inches.
 const fine=rest.match(/\bT([01])(\d{3})[01]\d{3}\b/),fell=rest.match(/\bP(\d{4})\b/)
 if(fine)out.temp=(fine[1]==='1'?-1:1)*fine[2]/10
 if(fell)out.liquid=fell[1]/100
 if(out.temp!=null&&Math.abs(out.temp)>50)out.temp=null
 if((out.rain||out.snow)&&out.cloud==null)out.cloud=1
 return out
}
// Snow on the ground in inches, from the daily report. T is a trace, M is unknown.
export function readDepth(text){
 const m=typeof text==='string'&&text.match(/SNOW DEPTH\s+(T|M+|\d{1,2})\b/)
 return !m||m[1][0]==='M'?null:m[1]==='T'?.2:+m[1]
}
// Everything at once: newest first reports, and the last measured depth.
export function readSky(reports,measured,now){
 const list=(Array.isArray(reports)?reports:[]).map(f=>({at:Date.parse(f?.properties?.timestamp),is:readStation(f?.properties?.rawMessage)}))
  .filter(r=>r.is&&r.at<=now+10*minute).sort((a,b)=>b.at-a.at)
 const top=list[0];if(!top)return null
 // A report can leave something out. The one before it, up to two hours back, fills in.
 const last=k=>list.find(r=>r.at>top.at-2*hour&&r.is[k]!=null)?.is[k]??null
 const temp=last('temp');if(temp==null)return null
 const rained=list.find(r=>r.is.rain>.1)
 let depth=measured?.depth||0
 // Between daily measurements: add what fell as snow, take off what melts.
 if(measured?.at)for(const r of [...list].reverse())if(r.at>measured.at&&new Date(r.at).getUTCMinutes()>=50&&new Date(r.at).getUTCMinutes()<=54){
  if(r.is.snow)depth+=r.is.liquid*10
  if(r.is.temp>0)depth=Math.max(0,depth-r.is.temp*(r.is.rain?.12:.05))
 }
 const two=v=>Math.round(v*100)/100
 return {at:top.at,temp,cloud:two(last('cloud')??.3),wind:two(last('wind')??.15),rain:two(top.is.rain),snow:two(top.is.snow),mist:two(top.is.mist),
  dry:rained?Math.round((top.at-rained.at)/minute):null,depth:two(Math.min(40,depth))}
}
export function watchSky({ask=fetch,now=Date.now,every=12*minute,warn=console.warn}={}){
 let sky=null,measured=null,asked=0,quiet=false,busy=false
 const get=async path=>{
  const r=await ask(host+path,{headers:{'User-Agent':agent,Accept:'application/geo+json'},redirect:'error',signal:AbortSignal.timeout(9000)})
  if(!r.ok)throw Error('status '+r.status)
  // Counted as it arrives, so a huge answer is dropped before it can fill the server's memory.
  let size=0;const parts=[]
  for await(const part of r.body){if((size+=part.length)>1e6)throw Error('too long');parts.push(part)}
  return JSON.parse(Buffer.concat(parts).toString())
 }
 async function look(){
  if(busy)return;busy=true
  try{
   // The measured depth changes twice a day, so an hourly look is plenty.
   if(now()-asked>hour){asked=now();try{
    const list=(await get('/products/types/CLI/locations/NYC'))['@graph']
    for(const {id,issuanceTime} of list.slice(0,3)){
     if(!/^[\w-]{8,64}$/.test(id))continue
     const depth=readDepth((await get('/products/'+id)).productText)
     if(depth!=null){measured={depth,at:Date.parse(issuanceTime)||0};break}
    }
   }catch{}}
   const next=readSky((await get('/stations/KNYC/observations?limit=80')).features,measured,now())
   if(!next)throw Error('nothing readable')
   sky=next;quiet=false
  }catch{if(!quiet)warn('New York weather unavailable. The town keeps the last sky for now.');quiet=true}
  finally{busy=false}
 }
 const timer=setInterval(look,every);timer.unref?.()
 return {look,first:look(),current:()=>sky&&now()-sky.at<lasts?sky:null,stop:()=>clearInterval(timer)}
}
