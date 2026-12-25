// The Tea's catch-up stories: the same for everyone, and inside the town's rules.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const source=f=>{const s=readFileSync(new URL('../original/'+f,import.meta.url),'utf8'),a=s.indexOf('function teaDays('),b=s.indexOf('\n}\n',a);assert(a>0&&b>a);return s.slice(a,b+3)}
const teaDays=new Function(source('adapter.js')+';return teaDays')()
const day=86400000,now=Date.UTC(2026,11,24,23,30)
const cast=(n=60)=>Array.from({length:n},(_,i)=>({key:'local-'+i,lot:1000+i,duetOK:i%3!==0,playful:i%2===0,inHighlights:true,name:'Ann '+['Vale','Reed','Moss','Lund'][i%4]}))
const none=()=>0
test('the engine carries the same code as the adapter',()=>assert.equal(source('engine.js'),source('adapter.js')))
test('everyone gets the same stories for the same days, whatever order the people arrive in',()=>{
 const a=teaDays(cast(),now,none,new Set()),b=teaDays(cast().reverse(),now+3600000,none,new Set())
 const shared=new Set(b.map(e=>Math.floor(e.at/day))),on=l=>l.filter(e=>shared.has(Math.floor(e.at/day))&&e.at<now-7200000)
 assert.deepEqual(on(a),on(b));assert(on(a).length>=8);assert(a.length>=8&&a.length<=18,String(a.length))
 for(const later of [1,2,3,5,9])for(const e of on(teaDays(cast(),now+later*day,none,new Set())))if(a.some(x=>x.at===e.at))assert(a.some(x=>x.finger===e.finger),'a day changed when read '+later+' days later')
 assert.notDeepEqual(teaDays(cast(),now+3*day,none,new Set()).map(e=>e.finger),a.map(e=>e.finger))
})
test('stories follow the pairing rules, and nobody appears twice in one stretch of days',()=>{
 const people=cast(),by=new Map(people.map(p=>[p.key,p])),out=teaDays(people,now,none,new Set()),seen=new Set()
 assert(out.some(e=>e.type==='love'));assert(out.some(e=>e.type!=='love'))
 for(const e of out){
  const [p,q]=e.ids.map(k=>by.get(k));assert(p&&q&&p!==q)
  for(const k of e.ids){const once=Math.floor(Math.floor(e.at/day)/6)+' '+k;assert(!seen.has(once),k+' twice in one stretch');seen.add(once)}
  if(e.type==='love')assert(p.duetOK&&q.duetOK&&p.lot!==q.lot&&p.name!==q.name)
  else{assert(['duck','balloon'].includes(e.type));assert(p.playful&&q.playful)}
  assert(e.seeded&&e.at<now-7200000&&e.at>now-7*day)
  assert.equal(e.finger,e.type+'.'+e.ids.slice().sort().join('.')+'.0')
 }
})
test('opting out of romance takes someone out of the love stories, and housemates are never paired',()=>{
 const people=cast(),first=teaDays(people,now,none,new Set()).filter(e=>e.type==='love')
 const gone=first[0].ids[0],after=teaDays(people.map(p=>p.key===gone?{...p,duetOK:false}:p),now,none,new Set())
 assert(!after.some(e=>e.type==='love'&&e.ids.includes(gone)))
 assert(!teaDays(people.map(p=>({...p,lot:1})),now,none,new Set()).some(e=>e.type==='love'))
 assert(!teaDays(people,now,none,new Set(people.map(p=>p.key))).some(e=>e.type==='love'))
 // What one device saw never changes anyone else's stories, only whether it shows them.
 const rest=e=>e.type!=='love';assert.deepEqual(teaDays(people,now,none,new Set(people.map(p=>p.key))),teaDays(people,now,none,new Set()).filter(rest))
})
test('days this device already has stories for are left alone',()=>{
 const today=Math.floor(now/day),out=teaDays(cast(),now,d=>d===today-1?2:0,new Set())
 assert(!out.some(e=>Math.floor(e.at/day)===today-1));assert(out.length)
 assert.deepEqual(out,teaDays(cast(),now,none,new Set()).filter(e=>Math.floor(e.at/day)!==today-1))
})
test('seeding keeps children and visitors out, and is worked out again each visit',()=>{
 const s=readFileSync(new URL('../original/adapter.js',import.meta.url),'utf8'),a=s.indexOf('function seedTea('),body=s.slice(a,s.indexOf('\n}\n',a))
 assert.match(body,/justLooking\?\[\]/);assert.match(body,/\?\.fixed/);assert.match(body,/filter\(e=>!e\.seeded\)/)
})
