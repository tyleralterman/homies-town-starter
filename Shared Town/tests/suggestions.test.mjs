import test from 'node:test'
import assert from 'node:assert/strict'
import {newTown,enrol,change,snapshot,phoneDemo} from '../town.mjs'
import {suggestPeople,meetList,hiddenPeople,sharedInterests} from '../suggestions.mjs'
import {subjects,about} from '../common-ground.mjs'
const person=(id,v={})=>({id,name:id,tags:[],...v})
const why=(me,...others)=>suggestPeople(me,others)
test('Reasons are specific, and rarer things in common come first',()=>{
 const me=person('Me',{tags:['Music','Tango'],dream:'Find a drummer for a sunset concert.'})
 const out=why(me,person('Ana',{tags:['Tango','Dance']}),person('Bo Reed',{tags:['Drums']}),...['C','D','E','F'].map(n=>person(n,{tags:['Music']})),person('Zed',{tags:['Chess']}))
 assert.equal(out.length,6);assert(!out.some(x=>x.id==='Zed'))
 assert.deepEqual(new Set(out.slice(0,2).map(x=>x.id)),new Set(['Ana','Bo Reed']))
 assert.deepEqual(out.find(x=>x.id==='Bo Reed').why[0],'Bo is into Drums, and your dream mentions “drummer”.')
 assert.equal(out.find(x=>x.id==='Ana').why[0],'You’re both into Tango.')
})
test('Someone offering what another person is after, both ways round',()=>{
 const me=person('Me',{tags:['Poetry'],dream:'Make a short film'})
 assert.match(why(me,person('Ida',{local:true,offers:['Filmmaking']}))[0].why[0],/^Ida is good at Filmmaking, and your dream mentions “film”\.$/)
 assert.match(why(me,person('Ola',{dream:'Publish my poems'}))[0].why[0],/^You’re into Poetry, and Ola’s dream mentions “poems”\.$/)
 assert.equal(why(me,person('Ulf',{bio:'I don’t write poems.'})).length,0)
 assert.equal(why(person('Me',{tags:['Dance']}),person('Ivy',{bio:'I never want to dance.'})).length,0)
})
test('A word inside another phrase is not a match',()=>{
 assert.equal(why(person('Me',{dream:'Run a science lab'}),person('Bo',{tags:['Science fiction']})).length,0)
 assert.equal(why(person('Me',{dream:'Build an app'}),person('Bo',{local:true,offers:['Curriculum development']})).length,0)
})
test('Turns of phrase, tender lines and dislikes never become a reason',()=>{
 for(const [dream,tag] of [['Walk my daughter down the aisle','Birding'],['I want to walk again after my surgery','Hiking'],['Protect artists from AI','AI'],['Stop acting out of fear','Theater'],['Draw closer to my mother','Painting'],['Design a life I love','Graphic design'],['Publish a novel about my late father','Poetry']]){
  assert.deepEqual(why(person('Me',{dream}),person('Bo',{local:true,tags:[tag],offers:[tag]})),[],dream)
  assert.deepEqual(why(person('Me',{tags:[tag]}),person('Bo',{dream})),[],dream)
 }
 const club=person('Bo',{local:true,communities:['Oak Club','Reserve']})
 for(const bio of ['I left Oak Club.','Reserve a table.','I reserve judgement.'])assert.deepEqual(why(person('Me',{bio}),club),[],bio)
 assert.equal(why(person('Me',{bio:'I met them at Oak Club.'}),club)[0].why[0],'You both mention Oak Club.')
 assert.deepEqual(why(person('Me',{tags:['Cooking']}),person('Bo',{service:'Looking for someone to cook with'})),[])
 assert.deepEqual(why(person('Me',{tags:['Dance']}),person('Bo',{tags:['Not dancing']})),[])
 assert.match(why(person('Me',{tags:['Film','Tea']}),person('Dr. Bo',{tags:['Movie nights']}))[0].why[0],/^You’re into Film, and Dr\. Bo is into Movie nights/)
 assert(!why(person('Me',{tags:['Poetry']}),person('Bo',{dream:'Publish a novel about the sea'}))[0].why[0].includes('sea'))
})
test('Love counts only when both chose it, and is never the only reason',()=>{
 const a=(seeking,more)=>person('A',{seeking,tags:['Tea'],...more}),b=(seeking,more)=>person('B',{seeking,tags:['Tea'],...more})
 const says=(x,y)=>JSON.stringify(why(x,y))
 assert(!/love/i.test(says(a(['Love']),b([]))));assert(!/love/i.test(says(a([]),b(['Love']))));assert(!/love/i.test(says(a(['Love','Friends']),b(['Friends']))))
 assert.equal(says(a(['Love']),b([])),says(a([]),b([])));assert.equal(says(a([]),b(['Love'])),says(a([]),b([])))
 assert.match(says(a(['Love']),b(['Love'])),/both looking for love/)
 assert.equal(why(person('A',{seeking:['Love']}),person('B',{seeking:['Love']})).length,0)
 assert.equal(why(person('A',{seeking:['Friends']}),person('B',{seeking:['Friends']}))[0].why[0],'You’re both looking for friends.')
})
test('Private and personal fields change nothing',()=>{
 const me=person('Me',{tags:['Tea'],bio:'I dance.'}),plain=person('B',{tags:['Tea']})
 const loaded={...plain,know:'Dance partner',places:['Brooklyn'],status:'Single',dating:true,qualities:['Kind'],closeness:'dance',matchmaking:'dance',notes:'dance',summary:'dance',homes:[{main:true,with:[{name:'Dance'}]}]}
 assert.deepEqual(why(me,plain),why(me,loaded))
})
test('Children’s records, housemates, people in touch and hidden people are left out',()=>{
 const t={tags:['Tea']},me=person('Me',{...t,homes:[{main:true,with:[{id:'Mate',name:'Mate'}]}]})
 const all=[person('Kid',{...t,fixed:true,local:true}),person('Mate',t),person('Pal',{...t,talk:'connected'}),person('Asked',{...t,talk:'closed'}),person('Lists me',{...t,meOnList:'on'}),person('Gone',t),person('New',t),me]
 assert.deepEqual(suggestPeople(me,all,{hidden:['Gone']}).map(x=>x.id),['New'])
})
test('Hiding, undoing, and staying hidden after someone moves in',()=>{
 const s=newTown(true),[a,b]=s.members,record={sourceKey:'secret-key',name:'Wren',tags:['Tea']}
 const scenery={records:[record],recordOf:id=>id==='local-0'?record:undefined,idOf:k=>k==='secret-key'?'local-0':'',record:k=>k==='secret-key'?record:undefined,holder:()=>''}
 const locals=[{id:'local-0',name:'Wren',tags:['Tea'],local:true}],see=(m=a)=>meetList(s,m,snapshot(s,m,{scenery}),locals,scenery)
 assert(see().people.some(x=>x.id==='local-0')&&see().people.some(x=>x.id===b.id))
 assert.equal(see(),see())
 change(s,a,{op:'notNow',to:b.id},1,scenery);change(s,a,{op:'notNow',to:'local-0'},1,scenery)
 assert.deepEqual(see().notNow,[b.id,'local-0']);assert(!see().people.some(x=>[b.id,'local-0'].includes(x.id)))
 // Nobody else can tell, and the source key never leaves.
 assert(!JSON.stringify([snapshot(s,b,{scenery}),snapshot(s,a,{scenery}),see(),see(b)]).includes('secret-key'));assert.deepEqual(see(b).notNow,[])
 assert(!JSON.stringify(snapshot(s,b,{scenery})).includes('notNow'))
 const w=enrol(s,phoneDemo(6));change(s,w,{op:'profile',profile:{name:'Wren',tags:['Tea']}},2,scenery);w.character='secret-key';s.version++
 assert.deepEqual(hiddenPeople(s,a,scenery),[b.id,w.id])
 change(s,a,{op:'profile',profile:{...a.profile,news:'Hi'}},3,scenery);assert.equal(see().notNow.length,2)
 change(s,a,{op:'notNow',to:w.id,off:true},3,scenery);assert.deepEqual(see().notNow,[b.id])
 change(s,a,{op:'notNow',all:true},3,scenery);assert.deepEqual(see().notNow,[])
 assert.throws(()=>change(s,a,{op:'notNow',to:'nobody'},3,scenery));assert.throws(()=>change(s,a,{op:'notNow',to:a.id},3,scenery))
})
test('Suggestions follow profile changes',()=>{
 const s=newTown(true),a=s.members[0],kit=s.members[4],ids=()=>meetList(s,a,snapshot(s,a),[]).people
 const before=JSON.stringify(ids())
 change(s,kit,{op:'profile',profile:{...kit.profile,tags:['Tea','Meditation']}},9)
 assert.notEqual(JSON.stringify(ids()),before);assert(ids().find(x=>x.id===kit.id).why[0].includes('Tea'))
})
test('A full town is quick to work out',()=>{
 const tags=['Tea','Tango','Poetry','Chess','Film','Yoga','Drums'],people=Array.from({length:180},(_,i)=>person('P'+i,{tags:[tags[i%7],tags[(i*3+1)%7]],dream:'Find a '+tags[i%5]+' partner. '+'word '.repeat(100),bio:'word '.repeat(80)}))
 suggestPeople(people[0],people)
 // Profiles are read once, so the next visitor is much quicker than the first.
 const t=performance.now();for(const p of people.slice(1,11))suggestPeople(p,people);const each=(performance.now()-t)/10
 assert(each<60,each+' ms')
})

test('the map card and profiles share the same matching',()=>{
 const a={id:'a',name:'A',tags:['Tango','Tea','Chess']}
 assert.deepEqual(sharedInterests(a,{id:'b',name:'B',tags:['tea','Ballet','Maps']}),['tea','Dance'])
 assert.deepEqual(sharedInterests(a,{id:'b',name:'B',tags:['Tango','Ballet']}),['Tango'])
 assert.deepEqual(sharedInterests(a,{id:'b',name:'B',tags:[]}),[])
 const both={id:'c',name:'C',tags:['Dance','Butoh']};assert.deepEqual(sharedInterests(both,{...both,id:'d'}),['Butoh'])
})
test('Suggestions follow the owner’s live edits to people who haven’t joined',()=>{
 const s=newTown(true),a=s.members[0],see=tags=>{const scenery={records:[],recordOf(){},idOf:()=>'',record(){},holder:()=>''};return JSON.stringify(meetList(s,a,snapshot(s,a,{scenery}),[{id:'local-0',name:'Wren',tags,local:true}],scenery).people.find(p=>p.id==='local-0')||'')}
 change(s,a,{op:'profile',profile:{...a.profile,tags:['Tea','Chess']}},9)
 assert(see(['Chess']).includes('Chess'));assert(!see(['Tea']).includes('Chess'))
})

test('Every subject answers to its own name, and wider ones exist',()=>{
 for(const x of subjects.values()){assert(about(x.name).includes(x.name),x.name);for(const w of x.wider)assert(subjects.has(w),w)}
})
const both=(a,b,more={},other={})=>sharedInterests({id:'a',name:'A',tags:a,...more},{id:'b',name:'B',tags:b,...other})
test('Other words for the same thing match',()=>{
 for(const [a,b,out] of [['Perfume making','Scent design','Perfume'],['Tabletop games','Boardgames','Board games'],['Flying kites','Kites','Kites'],['Speculative fiction','Fantasy novels','Science fiction and fantasy'],['Violin','Cello','Strings'],['Intentional communities','Co-living','Living in community']])assert.deepEqual(both([a],[b]),[out],a+' / '+b)
 assert.deepEqual(both(['Butoh','Dance'],['Butoh','Dance']),['Butoh'])
 assert.deepEqual(both([],[],{work:['Restaurant owner']},{work:['Restaurateur']}),['Restaurants'])
})
test('Words that only look alike do not',()=>{
 for(const [a,b] of [['Magic: The Gathering','Close-up magic'],['Open water swimming','Water'],['Science fiction','Science'],['Conducting research','Choir'],['Computational photography','Photography'],['Final Fantasy','Fantasy novels'],['Contact improvisation','Improv'],['Indie music','Indie films'],['Techno','Technology'],['Garden design','Graphic design'],['Trans-Atlantic sailing','Translation'],['Death metal','Metalwork'],['Teaching yoga','Teaching writing']])assert.deepEqual(both([a],[b]),[],a+' / '+b)
 assert.deepEqual(both([],[],{work:['Sales']},{work:['Salesperson']}),[])
 assert.deepEqual(both(['Dance'],[],{},{bio:'Directs Oak Street Theater. Formerly a novelist. I don’t paint.'}),[])
})
test('Health, dating and family are never a link, and belief, politics and money only in people’s own words',()=>{
 for(const t of ['Therapy','Sexuality','Parenting','Psychedelics','Dating','Sobriety','Mental health','Queer','Gay','Trans','Gender','Burlesque','Nude modeling','Weed','Ketamine','Cancer','Depression','HIV','Grief','Divorce'])assert.deepEqual([both([t],[t]),suggestPeople({id:'a',name:'A',tags:[t]},[{id:'b',name:'B',tags:[t]}])],[[],[]],t)
 for(const t of ['Buddhism','Investing','Politics','Tarot','Atheism','Quaker','Marxism','Debt','Zen']){
  assert.deepEqual(both([t],[t]),[t],t);assert.deepEqual(both([t],[t],{},{local:true}),[],t)
  assert.deepEqual(both([t],[],{},{bio:t+' is my life.',spirit:[t],work:[t],offers:[t]}),[],t)
 }
 assert.deepEqual(both(['Meditation'],['Buddhism']),[])
 // Ordinary words that only contain one of those stay.
 for(const t of ['Translation','Seaweed','Transit maps','Hospitality','Birthdays','Mushroom foraging','Stillness','Natural selection','Taxidermy'])assert.equal(both([t],[t]).length,1,t)
})
