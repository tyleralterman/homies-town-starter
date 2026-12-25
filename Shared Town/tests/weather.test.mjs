import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {townWeather,weatherWord,keptSnow,snowKeptUntil} from '../skins/weather.mjs'

const start=Date.UTC(2027,0,1,5),hour=3600000
const year=Array.from({length:365*8},(_,i)=>({at:new Date(start+i*3*hour),...townWeather(start+i*3*hour)}))
const month=(...m)=>year.filter(w=>m.includes(w.at.getUTCMonth()+1))
const share=(list,k)=>list.filter(w=>w[k]>.05).length/list.length
test('The same moment always has the same weather, whoever asks and in whatever order',()=>{
 const t=start+40*24*hour,first={...townWeather(t)}
 townWeather(t+9*hour);townWeather(t-200*hour)
 assert.deepEqual({...townWeather(t)},first)
 assert.deepEqual({...townWeather(new Date(t))},first)
})
test('Snow keeps to the cold months, and most hours are dry',()=>{
 assert.equal(share(month(5,6,7,8,9),'snow'),0)
 assert(share(month(1,2),'snow')>.08)
 for(let m=1;m<=12;m++){const wet=share(month(m),'rain')+share(month(m),'snow');assert(wet>.05&&wet<.4,'month '+m+' '+wet)}
 assert.equal(Math.max(...month(6,7,8).map(w=>w.pack)),0)
 assert(year.some(w=>w.rainbow>.5)&&year.some(w=>w.mist>.5))
})
test('Weather builds and eases, with no sudden jumps',()=>{
 let last=townWeather(start)
 for(let i=1;i<20000;i++){
  const w=townWeather(start+i*60000)
  for(const k of ['rain','snow','cloud','wind','mist'])assert(Math.abs(w[k]-last[k])<.08,k)
  for(const k of ['rain','snow','cloud','wind','mist','rainbow','pack'])assert(w[k]>=0&&w[k]<=1,k)
  last=w
 }
 assert.equal(typeof weatherWord(last),'string')
})
test('The map asks only the town itself for the weather',()=>{
 for(const f of ['../skins/weather.mjs','../skins/seasons.mjs','../engine/weather-life.js'])assert.doesNotMatch(readFileSync(new URL(f,import.meta.url),'utf8'),/fetch\(|XMLHttpRequest|https?:|localStorage/)
 const map=readFileSync(new URL('../engine/weather.js',import.meta.url),'utf8')
 assert.deepEqual(map.match(/fetch\([^,)]*/g),["fetch('/sky.json'"]);assert.doesNotMatch(map,/https?:|XMLHttpRequest|localStorage/)
})
test('The holiday snow is gentle, never rain, and ends at midnight on January 2 in New York',()=>{
 const say=ms=>new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',dateStyle:'short',timeStyle:'short'}).format(ms).replace(/\s/g,' ')
 assert.equal(say(snowKeptUntil),'1/2/27, 12:00 AM')
 const all=[];for(let t=Date.UTC(2026,11,24,21);t<snowKeptUntil;t+=60000)all.push(keptSnow(t))
 for(const w of all){assert.equal(w.rain,0);assert(w.snow<=.28);assert(w.pack>.85)}
 const falling=all.filter(w=>w.snow>.08).length/all.length;assert(falling>.3&&falling<.75,'falling '+falling)
 for(let i=1;i<all.length;i++)assert(Math.abs(all[i].snow-all[i-1].snow)<.02,'jump')
})
