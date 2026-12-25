import {test} from 'node:test'
import assert from 'node:assert/strict'
import {change, snapshot, newTown, spontaneous, message} from '../town.mjs'
import {validatePlaces, places, homePlot, freePlots, clubPlots} from '../places/index.mjs'
import {validate} from '../workshop/validate.mjs'
import {designs} from '../workshop/designs.mjs'
import {readFileSync} from 'node:fs'
import * as T from 'three'
test('Phone numbers never go out, whatever two people send each other',()=>{
 const s=newTown(true),[a,b,c]=s.members
 a.prefs.talk=b.prefs.talk=true
 const view=(a,b)=>snapshot(s,a).people.find(p=>p.id===b.id)
 const events=[...change(s,a,{op:'wassup',to:b.id}),...change(s,b,{op:'wassup',to:a.id})]
 assert.equal(events.length,2)
 for(const e of events)for(const p of s.members)assert(!message(s,e,'https://example.org').body.includes(p.phone))
 for(const m of [a,b,c])for(const p of s.members)assert(!JSON.stringify(snapshot(s,m)).includes(p.phone))
 assert.equal(view(a,b).dating,undefined)
 assert(view(b,b).dating)
})
test('Introductions do not grant contact access',()=>{
 const s=newTown(true),[a,b,c]=s.members
 change(s,c,{op:'intro',to:a.id,other:b.id})
 assert.equal(snapshot(s,b).events.length,1)
 assert(!JSON.stringify(snapshot(s,b)).includes(a.phone))
})
test('Gift, help, prank, spontaneous events and opt-in text routing',()=>{
 const s=newTown(true),[a,b]=s.members
 for(const op of ['gift','help','prank'])assert.equal(change(s,a,{op,to:b.id,body:'Hello'}).length,0)
 assert(b.gift);change(s,b,{op:'open'});assert(!b.gift)
 change(s,b,{op:'prefs',prefs:{life:true}})
 assert.equal(spontaneous(s,100000000).length,1)
 assert.equal(spontaneous(s,100000001).length,0)
 assert.equal(snapshot(s,b).events.length,4)
 assert.match(message(s,s.events.find(e=>e.type==='life'&&e.to===b.id),'https://example.invalid').body,/^Homies Town · Your avatars: .+ with .+\. /)
})
test('Fresh plots only, private identities stay server-side',()=>{
 const s=newTown(true),[a,b]=s.members
 const req={op:'place',name:'Gallery',plot:freePlots[0],owner:b.id}
 change(s,a,req)
 const id=s.venues[0].id
 assert.throws(()=>change(s,b,req))
 assert.throws(()=>change(s,a,{...req,plot:places[0].plot}))
 assert.throws(()=>change(s,a,{...req,plot:clubPlots[0]}),/taken/,'plots kept for clubhouses are not for building')
 assert(!snapshot(s,a).plots.some(n=>clubPlots.includes(n)))
 assert.throws(()=>change(s,b,{op:'remove',id}))
 change(s,a,{op:'remove',id});assert(!s.venues.length)
 const plots=Function('T',readFileSync('engine/lanes.js','utf8')+';return survey().plots')(T)
 const reserved=[...places.map(p=>p.plot),...freePlots,...Array.from({length:172},(_,i)=>homePlot(i))]
 assert.equal(new Set(reserved).size,reserved.length)
 assert(reserved.every(n=>plots[n]))
 assert.throws(()=>validatePlaces([...places,places[0]]))
 assert.throws(()=>validate([...designs,designs[0]]))
})

test('Avatar observations are private, deduplicated and never count as consent',()=>{
 const s=newTown(true),[a,b,c]=s.members
 const log={op:'moment',kind:'dance',to:b.id,viewer:a.id}
 assert.deepEqual(change(s,a,log),[])
 change(s,a,log)
 assert.equal(snapshot(s,a).moments.length,1)
 assert.deepEqual(snapshot(s,b).moments,[])
 assert.throws(()=>change(s,c,log))
 assert.throws(()=>change(s,a,{...log,kind:'talk'}))
 assert.equal(snapshot(s,b).events.length,0)
 assert(!JSON.stringify(snapshot(s,a)).includes(b.phone))
 change(s,a,{op:'gift',to:b.id})
 assert.equal(snapshot(s,b).moments[0].other,a.id)
 assert.equal(snapshot(s,a).moments.length,2)
 assert.deepEqual(snapshot(s,c).moments,[])
 b.disabled=true
 assert.deepEqual(snapshot(s,a).moments,[])
})

test('Five passions own their details, including more than 12 searchable terms',()=>{
 const s=newTown(true),[a,b]=s.members
 const passions=['Dance','Film','Music','Art','Books'].map(name=>({name,details:[1,2,3].map(i=>name+' '+i)}))
 const save=groups=>change(s,a,{op:'profile',profile:{name:'Player',tags:['Unselected'],passions:groups}})
 save(passions)
 const view=()=>snapshot(s,b).people.find(p=>p.id===a.id)
 assert.equal(view().tags.length,20)
 assert.deepEqual(view().passions,passions)
 assert(!view().tags.includes('Unselected'))
 assert.throws(()=>save([...passions,{name:'Games',details:[]}]),/five/)
 assert.throws(()=>save([passions[0],{name:'dance',details:[]}]),/each passion/)
 save(passions.slice(1))
 assert(!view().tags.some(t=>t.includes('Dance')))
 save([])
 assert.deepEqual(view().tags,[])
})

test('Introductions use opted-in recipient numbers, letters stay between sender and recipient, asks work without a dream',()=>{
 const s=newTown(true),[host,a,b]=s.members
 a.prefs.intro=b.prefs.intro=true
 const events=change(s,host,{op:'intro',to:a.id,other:b.id,body:'You both like tea.'})
 const sms=events.map(e=>message(s,e,'https://town.example.invalid'))
 assert.deepEqual(sms.map(m=>m.to),[a.phone,b.phone])
 assert(sms[0].body.includes(b.profile.name))
 assert(sms[1].body.includes(a.profile.name))
 for(const r of sms)for(const p of s.members)assert(!r.body.includes(p.phone))
 b.prefs.intro=false
 assert(!message(s,events[1],'https://town.example.invalid'))
 const hasLetter=who=>snapshot(s,who).people.find(p=>p.id===a.id).letter
 change(s,host,{op:'doorNote',to:a.id,body:'Hi there!'})
 assert(hasLetter(host)&&hasLetter(a)&&!hasLetter(b))
 change(s,a,{op:'seen'})
 assert(!hasLetter(host))
 a.profile.dream=''
 change(s,b,{op:'help',to:a.id,variant:'ask',body:'Could I borrow a puzzle?'})
 assert.equal(snapshot(s,a).events[0].variant,'ask')
})
test('Threads are private to the two people in them, and texts never quote them',()=>{
 const s=newTown(true),[a,b,c]=s.members
 a.prefs.chat=b.prefs.chat=b.prefs.talk=true
 const [e]=change(s,a,{op:'wassup',to:b.id,body:'Meet on Friday?'})
 const text=message(s,e,'https://example.org').body
 assert.match(text,/would like to talk\.\n\nView profile and respond\nhttps:/);assert(!text.includes('Friday'))
 const [reply]=change(s,b,{op:'chat',to:a.id,body:'After rehearsal?'})
 assert.equal(reply.type,'chat')
 assert(!message(s,reply,'https://example.org').body.includes('After rehearsal?'))
 assert(!JSON.stringify(snapshot(s,c)).includes('After rehearsal?'))
 change(s,a,{op:'chat',to:b.id,body:'Yes!'})
 assert.equal(snapshot(s,b).people.find(p=>p.id===a.id).thread.length,3)
})
test('An edit saves only the parts it changed, so two devices never undo each other',()=>{
 const s=newTown(true),[a]=s.members,was=structuredClone(a.profile)
 const edit=(profile,changed)=>change(s,a,{op:'profile',profile,...(changed?{changed}:{})})
 // The phone writes a bio while an editor from before that is still open on the computer.
 edit({...was,bio:'From my phone',style:{...was.style,shirt:'#112233'}},['bio','style.shirt'])
 edit({...was,house:'From my computer',style:{...was.style,paint:'#445566'}},['house','style.paint'])
 assert.equal(a.profile.bio,'From my phone');assert.equal(a.profile.house,'From my computer')
 assert.equal(a.profile.style.shirt,'#112233');assert.equal(a.profile.style.paint,'#445566')
 assert.deepEqual(a.profile.tags,was.tags);assert.equal(a.profile.dream,was.dream)
 // Clearing something is a change too, and names are still required.
 edit({...was,bio:''},['bio']);assert.equal(a.profile.bio,'')
 assert.throws(()=>edit({...was,name:''},['name']))
 // Dating stays on through other edits, but switching it on still needs the 18+ answer.
 edit({...a.profile,dating:false},['dating']);assert.equal(a.profile.dating,false)
 edit({...a.profile,dating:true},['dating']);assert.equal(a.profile.dating,false)
 edit({...a.profile,dating:true,adult:true},['dating']);assert.equal(a.profile.dating,true)
 edit({...was,news:'Hello'},['news']);assert.equal(a.profile.dating,true)
 assert.throws(()=>edit({...was,seeking:['Love'],dating:false},['dating','seeking']))
 // Nonsense in the list does no harm, and a page that doesn't send one works as before.
 edit({...was},['id','plot','__proto__','style.__proto__',7,null]);assert.equal(a.profile.bio,'');assert.equal(a.profile.news,'Hello')
 edit(was);assert.equal(a.profile.bio,was.bio)
})
