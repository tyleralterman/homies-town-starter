// The concert on the Green. Everyone and everything here is made up.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import {mkdtempSync,writeFileSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {concertDesk,lineup,performs,sendSong} from '../concert.mjs'
const at=Date.parse('2026-12-24T18:00:00-05:00')
const file=join(mkdtempSync(join(tmpdir(),'concert-')),'song.m4a');writeFileSync(file,Buffer.from(Array.from({length:1000},(_,i)=>i%251)))
const show={id:'made-up',title:'A Made-up Song',lead:'zz1',start:at,end:at+3600000,cycle:240,song:file,score:{length:230,beats:[0,3,6]}}
const person=(id,more={})=>({id,name:'Person '+id,...more})
const town=[person('lead'),person('g1',{work:['Guitarist']}),person('g2',{offers:['Guitar']}),person('d1',{offers:['Drumming']}),person('s1',{offers:['Singing']}),person('s2',{work:['Opera singer']}),person('kid',{child:true,offers:['Singing','Guitar']}),person('shy',{quiet:true,offers:['Drumming']}),person('gone',{off:true,offers:['Piano']}),person('plain',{tags:['Chess']}),person('fan',{tags:['Dance']})]

test('players come from what people say they do, and never children or anyone who opted out',()=>{
 const {band,crowd}=lineup('x',town),of=part=>band.find(b=>b.part===part).ids
 assert.deepEqual(of('guitar').slice(0,2).sort(),['g1','g2']);assert.equal(of('drums')[0],'d1');assert.deepEqual(of('voice').sort(),['s1','s2'])
 const all=[...band.flatMap(b=>b.ids),...crowd]
 for(const id of ['kid','shy','gone'])assert(!all.includes(id),id)
 assert(!band.some(b=>b.ids.includes('plain')),'someone who never mentioned music is not on stage')
 assert(crowd.indexOf('fan')<crowd.indexOf('plain'),'people who like music or dancing come first')
 assert.deepEqual(lineup('x',town),lineup('x',[...town].reverse()),'the same for everyone')
 assert(!performs(person('x',{fixed:true})))
})
test('it is on only between its two times, and only while its headliner is in town',()=>{
 let now=at-1;const desk=concertDesk({concert:show,now:()=>now}),ask=(list=town,lead='lead')=>desk.forMember(()=>list,()=>lead)
 assert.equal(ask(),undefined);assert.equal(desk.song(),null);assert.equal(desk.score(),null)
 now=at;const v=ask();assert.equal(v.lead,'lead');assert.equal(v.title,'A Made-up Song');assert(!v.crowd.includes('lead')&&!v.band.some(b=>b.ids.includes('lead')))
 assert(!JSON.stringify(v).includes('zz1'),'the private key is never sent');assert(!JSON.stringify(v).includes('Guitar'),'nobody’s words are sent')
 now=at+20000;assert.equal(ask(town.filter(p=>p.id!=='lead')),undefined)
 now=at+40000;assert.equal(ask(town,''),undefined)
 now=at+3600000;assert.equal(ask(),undefined);assert.equal(desk.song(),null)
 assert.equal(concertDesk({concert:null}).forMember(()=>{throw Error('not read')},()=>''),undefined)
})
test('the song can be fetched whole or in pieces, as iPhones need',async()=>{
 const server=http.createServer((q,r)=>sendSong(q,r,file)).listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r))
 const url='http://127.0.0.1:'+server.address().port,all=readFileSync(file),get=async range=>{const r=await fetch(url,{headers:range?{range}:{}});return [r.status,Buffer.from(await r.arrayBuffer()),r.headers]}
 try{
  let [s,b,h]=await get();assert.equal(s,200);assert(b.equals(all));assert.equal(h.get('content-type'),'audio/mp4');assert.equal(h.get('accept-ranges'),'bytes')
  ;[s,b,h]=await get('bytes=0-1');assert.equal(s,206);assert(b.equals(all.subarray(0,2)));assert.equal(h.get('content-range'),'bytes 0-1/1000')
  ;[s,b]=await get('bytes=900-');assert.equal(s,206);assert(b.equals(all.subarray(900)))
  ;[s,b]=await get('bytes=-10');assert(b.equals(all.subarray(990)))
  ;[s]=await get('bytes=5000-');assert.equal(s,416)
 }finally{server.close()}
})
test('the server gives none of it to someone who is not signed in',async()=>{
 const {createTown}=await import('../server.mjs'),server=createTown({origin:'https://localhost:4299',invites:new Set(),concerts:concertDesk({concert:show,now:()=>at+1000})})
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 try{for(const path of ['song.m4a','score'])assert.equal((await fetch('http://127.0.0.1:'+server.address().port+'/concert/'+path)).status,404)}finally{server.close?.();server.closeAllConnections?.()}
})
test('no names, keys or lyrics in the page’s own code',()=>{
 const code=readFileSync(new URL('../original/own-concert.js',import.meta.url),'utf8')
 assert(!/\b[pvc]\d{3}\b/.test(code));assert(!/secret agent/i.test(code))
})
