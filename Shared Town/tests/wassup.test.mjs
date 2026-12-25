// Say wassup: one tap, no yes first, one thread, sensible limits, and blocking that stops everything.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {newTown,enrol,newPeople,introsEach,change,snapshot,message,unanswered,phoneDemo} from '../town.mjs'
import {dueText,compose,limits} from '../texts.mjs'
const town=()=>{const s=newTown(true),[a,b,c]=s.members;return {s,a,b,c,see:(x,y)=>snapshot(s,x).people.find(p=>p.id===y.id)}}
const fails=(f,status,words)=>assert.throws(f,e=>e.status===status&&(!words||words.test(e.message)))
test('A wassup lands without a yes, once until it is answered, and a wassup back ends it',()=>{
 const {s,a,b,see}=town();change(s,a,{op:'wassup',to:b.id})
 assert.equal(see(a,b).talk,'sent');assert.equal(see(b,a).talk,'received')
 assert.deepEqual(snapshot(s,b).events.map(e=>[e.type,e.body,e.variant]),[['wassup','','']])
 fails(()=>change(s,a,{op:'wassup',to:b.id}),409,/hasn’t answered/)
 change(s,b,{op:'wassup',to:a.id,body:'Hey you'});assert.equal(see(a,b).talk,'open');assert.equal(see(b,a).talk,'open')
 assert.equal(snapshot(s,a).events[0].variant,'back');change(s,a,{op:'wassup',to:b.id});assert.equal(see(b,a).talk,'received')
})
test('Anyone can write first, a few times, and writing back opens it up',()=>{
 const {s,a,b,see}=town();for(let i=0;i<unanswered;i++)change(s,a,{op:'chat',to:b.id,body:'Hello '+i})
 for(const op of ['chat','doorNote','prank','gift','wassup'])fails(()=>change(s,a,{op,to:b.id,body:'More'}),429,/write back first/)
 change(s,a,{op:'prank',to:b.id,variant:'ducks'})
 fails(()=>change(s,a,{op:'chat',to:b.id,body:'  '}),400)
 change(s,b,{op:'chat',to:a.id,body:'Hi!'});change(s,a,{op:'chat',to:b.id,body:'<b>See</b> https://example.com'})
 assert.equal(see(b,a).thread.at(-1).body,'<b>See</b> https://example.com');assert.equal(see(a,b).thread.length,unanswered+2)
})
test('Links and numbers wait for an answer, and no phone number ever goes out',()=>{
 const {s,a,b}=town();for(const body of ['Call 202 555 0199 now','www.example.com'])for(const op of ['wassup','chat','doorNote','prank'])fails(()=>change(s,a,{op,to:b.id,body}),400)
 change(s,a,{op:'wassup',to:b.id});change(s,b,{op:'wassup',to:a.id})
 for(const m of [a,b]){const v=JSON.stringify(snapshot(s,m));for(const p of s.members)assert(!v.includes(p.phone));assert(!/"number"/.test(v))}
})
test('Presents and pranks carry a message, and a present keeps its note a surprise',()=>{
 const {s,a,b,see}=town();change(s,a,{op:'gift',to:b.id,variant:'cake',body:'Happy birthday'})
 assert.equal(see(a,b).thread[0].body,'Happy birthday');assert.equal(see(b,a).thread.length,0)
 change(s,b,{op:'open'});assert.deepEqual(see(b,a).thread.map(m=>[m.kind,m.body]),[['gift','Happy birthday']]);assert(!('event' in see(b,a).thread[0]))
 change(s,b,{op:'prank',to:a.id,variant:'rain',body:'Gotcha'});assert.equal(snapshot(s,a).events[0].body,'Gotcha')
})
test('Requests and messages from before still read, and can be answered',()=>{
 const {s,a,b,c,see}=town(),pair=(x,y,v)=>s.pairs[[x.id,y.id].sort().join(':')]=v
 pair(a,b,{state:'pending',from:a.id,note:'Lunch?',messages:[{from:a.id,body:'Lunch?',at:1}]});assert.equal(see(b,a).talk,'received');assert.equal(see(b,a).thread[0].body,'Lunch?')
 change(s,b,{op:'talk',to:a.id,consent:true,body:'Yes!'});assert.equal(see(a,b).talk,'open');assert.equal(see(a,b).thread.length,2)
 pair(a,c,{state:'connected',from:a.id,messages:[{from:c.id,body:'Old hello',at:1}]});assert.equal(see(a,c).thread.length,1);assert(!('number' in see(a,c)));change(s,a,{op:'chat',to:c.id,body:'Still here'})
 pair(b,c,{state:'closed',from:b.id});assert.equal(see(b,c).talk,'')
 // An earlier no still counts, quietly, until the one who said it writes first.
 for(const op of ['wassup','talk','chat','gift','prank','doorNote','help'])fails(()=>change(s,b,{op,to:c.id,body:'x'}),403,/can’t be reached right now/)
 // Nor with an introduction, whichever of the two is named first. Someone else can still introduce them.
 const held=s.events.length;for(const [to,other] of [[c,a],[a,c]])fails(()=>change(s,b,{op:'intro',to:to.id,other:other.id,body:'please talk to me'}),403)
 assert.equal(s.events.length,held);assert.equal(change(s,a,{op:'intro',to:b.id,other:c.id}).length>=0,true);assert.equal(s.events.length,held+2)
 change(s,c,{op:'wassup',to:b.id});assert.equal(see(b,c).talk,'received');change(s,b,{op:'wassup',to:c.id})
})
test('Blocking stops everything both ways, is private, and can be undone',()=>{
 const {s,a,b,c,see}=town();a.prefs.talk=b.prefs.talk=true
 change(s,a,{op:'gift',to:b.id,variant:'cake',body:'Hi'});const [e]=change(s,a,{op:'wassup',to:b.id,body:'Hello'});change(s,b,{op:'block',to:a.id,on:true})
 assert.equal(message(s,e,'https://x'),undefined);assert.equal(b.gift,false)
 for(const op of ['wassup','talk','chat','gift','prank','doorNote','help','intro']){fails(()=>change(s,a,{op,to:b.id,body:'x',other:c.id}),403,/can’t be reached right now/);fails(()=>change(s,b,{op,to:a.id,body:'x',other:c.id}),403,/You blocked/)}
 fails(()=>change(s,c,{op:'intro',to:a.id,other:b.id}),403);assert.deepEqual(change(s,a,{op:'moment',viewer:a.id,to:b.id,kind:'tea'}),[])
 assert.equal(snapshot(s,b).events.length,0);assert.equal(see(b,a).blocked,true);assert.deepEqual(see(b,a).thread,[])
 assert(!JSON.stringify(snapshot(s,a)).includes('blocked'));assert(!JSON.stringify(snapshot(s,c)).includes('blocked'))
 change(s,b,{op:'block',to:a.id,on:false});assert.equal(see(b,a).thread.length,2);change(s,b,{op:'chat',to:a.id,body:'Sorry!'})
})
test('A text says someone reached out, never the words, and not once it is answered or blocked',()=>{
 const {s,a,b}=town();a.prefs.talk=b.prefs.talk=true;const now=Date.parse('2026-12-24T18:00:00Z')
 const [e]=change(s,a,{op:'wassup',to:b.id,body:'Secret words'},now);assert(!message(s,e,'https://x').body.includes('Secret'))
 const t={on:true,at:0,kinds:['talk'],zone:'America/New_York'},later=now+limits.settle+1000,due=()=>dueText(s,b,t,later)?.events.length
 assert.equal(due(),1);assert(!compose(dueText(s,b,t,later).events,()=>'Juniper','https://x').includes('Secret'))
 b.blocked=[a.id];assert.equal(due(),0);b.blocked=[];change(s,b,{op:'wassup',to:a.id},now+1000);assert.equal(due(),0)
 b.prefs.talk=false;assert.equal(change(s,a,{op:'wassup',to:b.id},now+2000).length,0);assert(phoneDemo(1))
})
test('One person can greet a whole party in a day, and no more, and each friend gets one alert',()=>{
 const s=newTown(false),m=enrol(s,'+12025550000');m.profile.name='Host';let now=1e12,alerts=0
 const crowd=Array.from({length:newPeople+5},(_,i)=>{const p=enrol(s,'+1202555'+(1000+i));p.profile.name='Guest '+i;p.prefs={talk:true,chat:true,gift:true,prank:true,intro:true};return p})
 const send=(b,t=now)=>{const out=change(s,m,b,t);alerts+=out.length;return out}
 for(const [i,p] of crowd.slice(0,newPeople).entries()){send({op:['wassup','chat','gift','prank','doorNote'][i%5],to:p.id,body:'Hi'});send({op:'chat',to:p.id,body:'Again'})}
 assert.equal(alerts,newPeople)
 const late=crowd[newPeople];for(const op of ['wassup','chat','gift','prank','doorNote','help'])fails(()=>send({op,to:late.id,body:'x'}),429,/tomorrow/)
 fails(()=>send({op:'intro',to:late.id,other:crowd[0].id}),429,/tomorrow/)
 // Someone already greeted, or who writes back, is never shut out.
 send({op:'chat',to:crowd[0].id,body:'Third'});change(s,crowd[1],{op:'chat',to:m.id,body:'Hey!'},now);send({op:'wassup',to:late.id})
 assert.equal(send({op:'chat',to:crowd[1].id,body:'Hey you'}).length,1)
 fails(()=>send({op:'chat',to:crowd[newPeople+1].id,body:'x'}),429);now+=864e5+1;send({op:'chat',to:crowd[newPeople+1].id,body:'New day'})
})
test('The most alerts one person can set off in a day stays well under the town’s 180 emails',()=>{
 const s=newTown(false),m=enrol(s,'+12025550000');m.profile.name='Host';let now=1e12,alerts=0
 const crowd=Array.from({length:newPeople},(_,i)=>{const p=enrol(s,'+1202555'+(1000+i));p.profile.name='Guest '+i;p.prefs={talk:true,chat:true,gift:true,prank:true,intro:true};return p})
 const send=b=>{try{alerts+=change(s,m,b,now+=20000).length}catch(e){if(!(e.status===409||e.status===429||/already a present/.test(e.message)))throw e}}
 for(let round=0;round<5;round++)for(const [i,p] of crowd.entries())for(const op of ['prank','chat','gift','wassup','doorNote','help','intro'])send({op,to:p.id,other:crowd[(i+1)%newPeople].id,body:'Hi'})
 assert(now-1e12<864e5);assert(alerts>=newPeople*2&&alerts<=newPeople*3,alerts+' alerts')
})
test('Introductions follow the message rules, and pranks wait for an answer',()=>{
 const {s,a,b,c}=town();let now=1e12
 for(const body of ['See https://x.example','evil.example/win','call 202 555 0199'])fails(()=>change(s,a,{op:'intro',to:b.id,other:c.id,body},now),400,/numbers and links/)
 for(let i=0;i<introsEach;i++)change(s,a,{op:'intro',to:b.id,other:c.id,body:'You both paint'},now+=61000)
 fails(()=>change(s,a,{op:'intro',to:b.id,other:c.id},now+=61000),429,/enough introductions/);fails(()=>change(s,a,{op:'intro',to:c.id,other:b.id},now+=61000),429,/enough introductions/)
 for(let i=0;i<unanswered;i++)change(s,a,{op:'prank',to:b.id,variant:'rain'},now+=61000)
 const held=s.events.length;fails(()=>change(s,a,{op:'prank',to:b.id,variant:'rain'},now+=61000),429,/get you back/);assert.equal(s.events.length,held)
 change(s,b,{op:'prank',to:a.id,variant:'ducks'},now);change(s,a,{op:'prank',to:b.id,variant:'rain'},now+=61000)
 for(const fine of ['See you at 7.30 tonight.','Ok.Thanks for tea','Jazz etc. and more'])change(s,c,{op:'chat',to:b.id,body:fine},now)
})
test('A blocked person can’t show the person who blocked them as a housemate',()=>{
 const {s,a,b,c,see}=town();a.profile.homes=[{main:true,with:[{id:b.id,name:b.profile.name}]}];const mates=()=>(see(c,a).homes||[]).flatMap(h=>h.with.map(w=>w.id))
 assert.deepEqual(mates(),[b.id]);change(s,b,{op:'block',to:a.id,on:true});assert.deepEqual(mates(),[]);assert(!see(b,a).meOnList)
})
