import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {eventAt,lineup,eventDesk,talents,leads,performs,acts,topics,hour,doors} from '../events.mjs'

const person=(id,{work='',skills=[],interests=[]}={},more={})=>({id,name:'Made Up '+id,work:work?[work]:[],offers:skills,tags:interests,...more})
const kinds=['violinist','painter','stand-up comedian','juggler','potter','tango dancer','filmmaker','poet','yoga teacher','ballet dancer','chef','puppeteer','guitarist','robotics engineer','novelist','magician doing close-up magic','breaking','fencer']
const loves=['music','dance','books','film','theatre','food','art','robots','stars and astronomy','philosophy']
const town=Array.from({length:60},(_,i)=>person('p'+i,{work:i<54?kinds[i%kinds.length]:'',skills:[],interests:[loves[i%loves.length],loves[(i*3+1)%loves.length]]}))
const iso=at=>new Date(at).toISOString()

test('events keep New York hours, through both clock changes',()=>{
 // Nothing on the 24th or 25th of December 2026: the concert has the Green.
 for(const at of ['2026-12-24T20:00Z','2026-12-26T00:55Z','2026-12-26T01:30Z','2026-12-26T04:59Z'])assert.deepEqual([eventAt(Date.parse(at)).kind,iso(eventAt(Date.parse(at)).start)],['talent','2026-12-27T01:00:00.000Z'])
 assert.deepEqual([eventAt(Date.parse('2026-12-28T12:00Z')).kind,iso(eventAt(Date.parse('2026-12-28T12:00Z')).start)],['dance','2027-01-02T01:00:00.000Z'])
 assert.equal(iso(eventAt(Date.parse('2026-12-26T12:00Z')).start),'2026-12-27T01:00:00.000Z')
 assert.equal(iso(eventAt(Date.parse('2026-12-27T12:00Z')).start),'2026-12-27T22:00:00.000Z')
 // Clocks go forward on 14 March 2027 and back on 7 November 2027. Both are Sundays.
 assert.equal(iso(eventAt(Date.parse('2027-03-14T12:00Z')).start),'2027-03-14T21:00:00.000Z')
 assert.equal(iso(eventAt(Date.parse('2027-11-07T12:00Z')).start),'2027-11-07T22:00:00.000Z')
 const e=eventAt(Date.parse('2027-01-02T01:30Z'));assert.equal(e.kind,'dance')
 assert.equal(eventAt(e.end-1).id,e.id);assert.equal(eventAt(e.end).kind,'talent')
})

test('everyone is sent the same cast, however and whenever they look',()=>{
 for(const at of ['2027-01-02T01:10Z','2026-12-27T01:10Z','2026-12-27T22:10Z']){
  const e=eventAt(Date.parse(at)),a=lineup(e,town),b=lineup(e,[...town].reverse())
  assert.deepEqual(a,b);assert.ok(a.acts.length>=3,e.kind);assert.ok(a.crowd.length>=5,e.kind)
  const ids=[...a.acts,...a.crowd].map(x=>x.id);assert.equal(new Set(ids).size,ids.length,'nobody is in two places')
 }
 let clock=Date.parse('2026-12-27T00:55Z');const desk=eventDesk({now:()=>clock}),first=desk.forMember(()=>town)
 clock+=40*60000;assert.deepEqual(desk.forMember(()=>[...town].reverse()).acts,first.acts)
})

test('turns go round before anyone performs twice',()=>{
 const last={},turns=new Map();let e=eventAt(Date.parse('2026-12-27T00:00Z'))
 const able=town.filter(p=>talents(p).length).length,weeks=Math.floor(able/12)
 for(let w=0;w<weeks;w++){for(const a of lineup(e,town,last).acts){last[a.id]=e.start;turns.set(a.id,(turns.get(a.id)||0)+1)}e=eventAt(e.end+6*86400000+1000);while(e.kind!=='talent')e=eventAt(e.end)}
 assert.equal(turns.size,weeks*12,'nobody comes round again while others are waiting');assert.ok(able>=turns.size)
 const show=lineup(e,town,last);assert.ok(new Set(show.acts.map(a=>a.act)).size>=8,'a varied evening')
})

test('children, quiet, hidden and unfinished people never take part',()=>{
 for(const flag of [{child:true},{fixed:true},{quiet:true},{off:true},{out:true},{disabled:true},{name:''}]){
  const p=person('x',{work:'violinist and dancer',interests:['music','dance','philosophy']},flag)
  assert.equal(performs(p),false);assert.deepEqual(talents(p),[]);assert.deepEqual(leads(p),[])
  for(const at of ['2027-01-02T01:10Z','2026-12-27T01:10Z','2026-12-27T22:10Z']){const l=lineup(eventAt(Date.parse(at)),[...town,p]);assert.ok(![...l.acts,...l.crowd].some(q=>q.id==='x'))}
 }
})

test('an act has to be something the person really does',()=>{
 assert.deepEqual(talents(person('a',{work:'accountant'})),[])
 assert.ok(!talents(person('a',{interests:['comedy']})).length,'liking comedy is not being a comedian')
 assert.equal(talents(person('a',{skills:['cello']}))[0].act,'cello')
 for(const t of town.flatMap(talents))assert.ok(acts.includes(t.act))
})

test('someone who changes their profile or leaves is taken off the bill at once',()=>{
 let clock=Date.parse('2026-12-27T01:05Z'),people=town;const desk=eventDesk({now:()=>clock}),before=desk.forMember(()=>people)
 const gone=before.acts[2].id;people=town.filter(p=>p.id!==gone);clock+=9000
 const after=desk.forMember(()=>people);assert.equal(after.acts[2],null);assert.equal(after.acts.length,before.acts.length,'everyone else keeps their slot')
 assert.ok(!JSON.stringify(after).includes('"'+gone+'"'))
})

test('nothing is sent early, and then only who and what',()=>{
 let clock=Date.parse('2026-12-27T00:40Z');const desk=eventDesk({now:()=>clock});let asked=0
 assert.deepEqual(Object.keys(desk.forMember(()=>{asked++;return town})),['kind','start','end','now']);assert.equal(asked,0)
 clock+=doors+11*60000
 const v=desk.forMember(()=>town);assert.equal(v.end-v.start,hour)
 for(const c of v.crowd)assert.deepEqual(Object.keys(c),['id'])
 for(const a of v.acts)assert.deepEqual(Object.keys(a).sort(),['act','id','theme'])
})

test('a restart keeps the evening and the turns',()=>{
 let saved='{}';const store={read:()=>JSON.parse(saved),write:b=>{saved=JSON.stringify(b)}},now=()=>Date.parse('2026-12-27T01:05Z')
 const a=eventDesk({store,now}).forMember(()=>town),b=eventDesk({store,now}).forMember(()=>[...town].reverse())
 assert.deepEqual(a.acts,b.acts);assert.ok(Object.keys(JSON.parse(saved).last).length>=8)
})

test('a broken cast or a full disk never stops the town',async()=>{
 const now=()=>Date.parse('2026-12-27T01:05Z'),id=eventAt(now()).id
 for(const bad of [{id},{id,acts:null,crowd:[]},{id,acts:[null],crowd:[]},{id,acts:[{id:'p1',act:'nope'}],crowd:'x'}]){
  const v=eventDesk({now,store:{read:()=>({now:bad,last:7}),write(){throw Object.assign(Error('full'),{code:'ENOSPC'})}}}).forMember(()=>town)
  assert.ok(v.acts.length>=8)
 }
 // Whatever goes wrong, a finished member still gets the town, only without the event.
 const {createTown}=await import('../server.mjs'),{once}=await import('node:events'),{createServer}=await import('node:net')
 const spare=createServer().listen(0,'127.0.0.1');await once(spare,'listening');const port=spare.address().port;spare.close();await once(spare,'close')
 let fail=true;const liveEvents={forMember(){if(fail)throw Error('broken cast');return {kind:'talent',start:1,end:2,now:1}}}
 const town_=createTown({demo:true,port,liveEvents});town_.listen(port,'127.0.0.1');await once(town_,'listening')
 try{
  const at='http://127.0.0.1:'+port,{phoneDemo}=await import('../town.mjs'),phone=phoneDemo(0)
  const send=b=>fetch(at+'/api',{method:'POST',headers:{origin:at,'content-type':'application/json'},body:JSON.stringify(b)})
  await send({op:'code',phone});const auth=await send({op:'login',phone,code:'123456'}),cookie=auth.headers.get('set-cookie').split(';')[0]
  await fetch(at+'/api',{method:'POST',headers:{origin:at,cookie,'content-type':'application/json'},body:JSON.stringify({op:'profile',profile:{name:'Puff',tags:['Tea']}})})
  const ask=async()=>{const r=await fetch(at+'/api',{headers:{cookie}});return [r.status,await r.json()]}
  const [code,seen]=await ask();assert.equal(code,200);assert.ok(seen.people?.length);assert.equal('event' in seen,false)
  fail=false;assert.equal((await ask())[1].event.kind,'talent')
 }finally{town_.close()}
})

test('the map can play every act and topic, with scenes the town really has',()=>{
 const engine=readFileSync(new URL('../original/engine.js',import.meta.url),'utf8')
 const read=name=>{const i=engine.indexOf('const '+name+'='),from=engine.indexOf('{',i);let d=0,k=from;for(;;k++){if(engine[k]==='{')d++;if(engine[k]==='}'&&!--d)break}return engine.slice(from,k+1)}
 const book=Function('return '+read('actBook'))(),talk=Function('return '+read('topicBook'))(),scenes=Function('ownParts','return '+read('partsList'))(Function('return '+read('ownParts'))())
 const props=read('stageProps')
 for(const a of acts)assert.ok(book[a],a)
 for(const t of topics)assert.ok(talk[t],t)
 for(const [a,[,,,modes,style]] of Object.entries(book))for(const m of (modes||'').split(' ').filter(Boolean))assert.ok(scenes[m]||props.includes(' '+a+':{')||m==='read'||engine.includes("role==='"+m+"'"),a+' '+m)
})
