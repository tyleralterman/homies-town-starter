import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {readStation,readDepth,readSky,watchSky} from '../sky.mjs'
import {realWeather,calmWeather,weatherWord} from '../skins/weather.mjs'
// Saved answers from Central Park, plus made-up storms in the same code. Nothing here goes online.
const min=60000,noon=Date.UTC(2026,11,24,20,20)
const report=(raw,ago)=>({properties:{timestamp:new Date(noon-ago*min).toISOString(),rawMessage:raw}})
const wetDay=[report('KNYC 242015Z AUTO VRB03KT 8SM -RA BKN008 OVC014 18/17 A2964 RMK AO2 P0002 T01780167',5),report('KNYC 241951Z AUTO 1SM -RA BR OVC013 18/17 A2964 RMK AO2 SLP027 P0014 T01780172',29)]
const daily='SNOWFALL (IN)\n  YESTERDAY        0.0           6.0  1963\n  SNOW DEPTH       0   \n\nDEGREE DAYS'
test('Reads a station report',()=>{
 const a=readStation(wetDay[1].properties.rawMessage)
 assert.equal(a.temp,17.8);assert.equal(a.cloud,1);assert(a.rain>.2&&a.rain<.5);assert.equal(a.snow,0);assert(a.mist>.5);assert.equal(a.liquid,.14)
 const b=readStation('KNYC 031751Z AUTO 04012G25KT 1/2SM +SN FZFG VV007 M03/M04 A2990 RMK AO2 P0009 T10281044')
 assert.equal(b.snow,1);assert.equal(b.rain,0);assert.equal(b.temp,-2.8);assert(b.wind>.5)
 const c=readStation('KNYC 031751Z AUTO 00000KT 10SM CLR 21/10 A3012 RMK AO2 T02110100')
 assert.deepEqual([c.rain,c.snow,c.mist,c.cloud,c.wind],[0,0,0,0,0])
 assert(readStation('KNYC 031751Z AUTO 1 3/4SM -RASN BR OVC010 01/00 A2990').snow>0)
 // Rain somewhere near is not rain here, and the runway sight number is not a cloud.
 assert.equal(readStation('KNYC 031751Z AUTO 10SM VCSH FEW040 21/10 A3012').rain,0)
 for(const bad of [null,undefined,7,'','x'.repeat(5000)])assert.doesNotThrow(()=>readStation(bad))
})
test('Reads the measured snow depth',()=>{
 assert.equal(readDepth(daily),0);assert.equal(readDepth('SNOW DEPTH       T'),.2);assert.equal(readDepth('SNOW DEPTH       11   '),11)
 assert.equal(readDepth('SNOW DEPTH       MM'),null);assert.equal(readDepth('nothing'),null)
})
test('A rainy, snowless Christmas Eve looks like one',()=>{
 const w=realWeather(readSky(wetDay,{depth:0,at:noon-800*min},noon),noon)
 assert.equal(weatherWord(w),'rain');assert.equal(w.pack,0);assert.equal(w.snow,0);assert(w.warmth>17)
})
test('Snow builds on the ground between measurements and melts again',()=>{
 const storm=[1,2,3,4].map(i=>report('KNYC 2418'+'51Z AUTO 05010KT 1/2SM SN OVC007 M02/M03 A2990 RMK AO2 P0010 T10221033',29+60*i))
 const sky=readSky(storm,{depth:1,at:noon-900*min},noon);assert.equal(sky.depth,5)
 const w=realWeather(sky,noon);assert(w.snow>.5&&w.pack>.95)
 const thaw=[1,2,3,4].map(i=>report('KNYC 241851Z AUTO 10SM CLR 10/03 A2990 RMK AO2 T01000033',29+60*i))
 assert(readSky(thaw,{depth:3,at:noon-900*min},noon).depth<1.5)
})
test('A rainbow can follow the rain, then goes',()=>{
 const dry=ago=>realWeather(readSky([report('KNYC 242015Z AUTO 10SM FEW040 18/10 A2990',5),report('KNYC 241951Z AUTO 5SM RA BKN040 18/17 A2990',5+ago)],null,noon),noon).rainbow
 assert(dry(20)>.5);assert.equal(dry(120),0)
})
const answer=body=>({ok:true,status:200,body:[Buffer.from(JSON.stringify(body))]})
const service=(seen=[])=>async(u,o)=>{seen.push([u,o]);return answer(u.endsWith('/NYC')?{'@graph':[{id:'ecdd690b-abc0-4265',issuanceTime:'2026-12-24T06:44:00Z'}]}:u.includes('/products/')?{productText:daily}:{features:wetDay})}
test('Asks only the weather service, says nothing about the town, and shares only numbers',async()=>{
 const seen=[],w=watchSky({ask:service(seen),now:()=>noon});await w.first;w.stop()
 assert.equal(seen.length,3)
 for(const [u,o] of seen){assert(u.startsWith('https://api.weather.gov/'));assert.doesNotMatch(JSON.stringify([u,o]),/homies|@/i);assert.equal(o.redirect,'error')}
 const sky=w.current();assert.deepEqual(Object.keys(sky).sort(),['at','cloud','depth','dry','mist','rain','snow','temp','wind'])
 for(const v of Object.values(sky))assert.equal(typeof v,'number')
})
test('If the service fails, the last sky stays a few hours and then a calm one takes over',async()=>{
 let t=noon,mode='ok',said=0;const good=service()
 const w=watchSky({now:()=>t,warn:()=>said++,ask:async(...a)=>{if(mode==='down')throw Error('down');if(mode==='junk')return {ok:true,body:[Buffer.from('<html>')]};if(mode==='odd')return answer({features:[{properties:{rawMessage:'🙂'}}, null]});return good(...a)}})
 await w.first;assert(w.current())
 for(mode of ['down','junk','odd']){t+=30*min;await w.look();assert(w.current())}
 assert.equal(said,1)
 t+=4*60*min;await w.look();assert.equal(w.current(),null);w.stop()
 const calm=calmWeather(t);for(const k of ['rain','snow','mist','pack'])assert.equal(calm[k],0)
})
test('A huge answer is dropped as soon as it is too big',async()=>{
 let sent=0;async function* endless(){for(;;){sent++;yield Buffer.alloc(1e5)}}
 const w=watchSky({warn(){},ask:async()=>({ok:true,body:endless()})});await w.first;w.stop()
 assert.equal(w.current(),null);assert(sent<30)
})
test('The town hands out the weather without a sign-in, and works with none',async()=>{
 const {createTown}=await import('../server.mjs')
 const ask=async sky=>{const town=createTown({demo:true,port:4687,sky});await new Promise(r=>town.listen(4687,'127.0.0.1',r))
  try{const r=await fetch('http://127.0.0.1:4687/sky.json');return [r.status,r.headers.get('set-cookie'),await r.json()]}finally{town.closeAllConnections();await new Promise(r=>town.close(r))}}
 let stopped=0
 assert.deepEqual(await ask({current:()=>({temp:4}),stop:()=>stopped++}),[200,null,{sky:{temp:4}}]);assert.equal(stopped,1)
 assert.deepEqual(await ask(undefined),[200,null,{sky:null}])
})
