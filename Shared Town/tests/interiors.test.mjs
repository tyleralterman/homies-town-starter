import test from 'node:test'
import assert from 'node:assert/strict'
import {change,newTown,snapshot} from '../town.mjs'
import {cleanRoom,onWall,planRoom,roomExtras,roomKinds,roomMost,roomShelf,roomSpots,roomThing,roomWalls} from '../interiors.mjs'
const shown=JSON.stringify

test('a home is furnished from public interests, always the same way',()=>{
 const p={plot:12,tags:['Music','Chess','Gardening'],interests:[],offers:[]}
 const room=planRoom(p)
 assert.deepEqual(planRoom(p),room)
 for(const [k,kind] of Object.entries(roomSpots))assert.ok(roomKinds[kind][room.pieces[k]],k+' is furnished')
 assert.equal(new Set(Object.values(room.pieces)).size,8)
 assert.ok(planRoom({plot:3}).pieces.a,'someone with an empty profile still has a home')
})
test('private or sensitive words never change what is in a home',()=>{
 const plain=shown(planRoom({plot:7,tags:['Chess']}).pieces)
 for(const w of ['Therapy','Dating','Anxiety','Recovery','Psychedelics','Wine tasting','Church','Dating coach','Sober parties','Psychedelic research','Health tech founder'])
  assert.equal(shown(planRoom({plot:7,tags:['Chess',w]}).pieces),plain,w)
 for(const k of ['notes','bio','dating','homes','places','phone','email','asks'])
  assert.equal(shown(planRoom({plot:7,tags:['Chess'],[k]:['Piano and drums']}).pieces),plain,k)
})
test('a word only counts as itself, not as part of another one',()=>{
 const plain=shown(planRoom({plot:7}).pieces)
 for(const w of ['Advertising','Fundraising','Single parents','Rapid response','Growing up','Adolescent years','Electricity','Capacity','Holding space','Early-stage','Investigations','Ravens'])
  assert.equal(shown(planRoom({plot:7,tags:[w]}).pieces),plain,w)
 for(const [w,id] of [['Singing','piano'],['Rowing','boat'],['Cities','model'],['Songwriting','piano'],['Baking','kitchen']])
  assert.ok(Array.from({length:12},(_,plot)=>Object.values(planRoom({plot,tags:[w]}).pieces)).flat().includes(id),w)
})
test('a child has a neutral home',()=>{
 assert.equal(shown(planRoom({plot:7,fixed:true,tags:['Music'],work:['Chef']})),shown(planRoom({plot:7,fixed:true})))
})
test('only known furniture and colours can be saved',()=>{
 assert.deepEqual(cleanRoom({wall:'red;}',floor:'lava',light:'constructor',extra:1,pieces:{a:'toString',b:'fish',e:'fish',zz:'fish',g:'none',__proto__:{c:'fish'}}}),{pieces:{b:'fish',g:'none'}})
 for(const v of [null,undefined,'x',4,[],{pieces:'x'},{pieces:null}])assert.deepEqual(cleanRoom(v),{})
 assert.deepEqual(cleanRoom({wall:roomWalls[2],floor:'tile',light:'moon'}),{wall:roomWalls[2],floor:'tile',light:'moon'})
})
test('an arranged room is checked thing by thing',()=>{
 const {things}=cleanRoom({pieces:{a:'piano'},things:[['sofa',0,120.4,-30,9],['artSea',1,-9999,50,3],['corgi',7,NaN,'x',-1],['constructor',0,0,0,0],['__proto__',0,0,0,0],[['sofa'],0,0,0,0],{0:'sofa'},null,'sofa',['sofa']]})
 assert.deepEqual(things,[['sofa',0,120,-30,1],['artSea',1,-440,50,0],['corgi',0,0,0,7],['sofa',0,0,0,0]])
 assert.equal(cleanRoom({things:Array(500).fill(['stool',0,0,0,0])}).things.length,roomMost)
 assert.deepEqual(cleanRoom({things:[]}),{things:[]},'an empty house stays empty')
 assert.ok(shown(cleanRoom({things:Array(500).fill(['sunflowers',1,-440,-250,7])})).length<1500,'a full house stays small to send')
 assert.deepEqual(cleanRoom(cleanRoom({things})),{things})
})
test('homes saved before things could be dragged keep every piece',()=>{
 const p={plot:9,tags:['Chess'],room:{wall:roomWalls[3],pieces:{a:'piano',b:'none',g:'map'}}},plan=planRoom(p)
 assert.deepEqual(plan.things.filter(v=>v[0]==='piano'),[['piano',0,-250,-95,0]]);assert.ok(plan.things.some(v=>v[0]==='map'))
 assert.equal(plan.things.length,9,'seven things and two rugs');assert.deepEqual(cleanRoom(p.room),p.room)
 assert.deepEqual(planRoom({...p,room:{things:[['stool',0,0,0,0]]}}).things,[['stool',0,0,0,0]])
})
test('everything is on the shelf once, with a name',()=>{
 const all=[...Object.values(roomKinds).flatMap(Object.keys),...Object.keys(roomExtras)],shelf=roomShelf.flatMap(s=>s[2])
 assert.deepEqual([...shelf].sort(),[...all].sort());assert.equal(new Set(all).size,all.length)
 for(const id of all)assert.ok(roomThing(id)[1]);assert.ok(onWall('artSea')&&onWall('window')&&!onWall('sofa')&&!onWall('arcade'))
})
test('an owner’s choice wins and the rest stays automatic',()=>{
 const p={plot:5,tags:['Chess','Dance']},plain=planRoom(p),mine=planRoom({...p,room:{pieces:{b:'none'},wall:roomWalls[1]}})
 assert.equal(mine.pieces.b,'none');assert.equal(mine.wall,roomWalls[1]);assert.equal(mine.pieces.a,plain.pieces.a)
})
test('members change only their own home, and older saves open untouched',()=>{
 const s=newTown(true),[a,b]=s.members,before=structuredClone(b)
 assert.equal('room' in a,false)
 assert.equal('room' in snapshot(s,b).people.find(p=>p.id===a.id),false)
 // Naming someone else has no effect: the session decides whose home it is.
 change(s,a,{op:'room',to:b.id,id:b.id,room:{floor:'tile',pieces:{a:'piano'}}})
 assert.deepEqual(a.room,{floor:'tile',pieces:{a:'piano'}});assert.deepEqual(b,before)
 assert.deepEqual(snapshot(s,b).people.find(p=>p.id===a.id).room,a.room)
 change(s,a,{op:'profile',profile:{...a.profile,name:a.profile.name}})
 assert.equal(a.room.floor,'tile','saving a profile keeps the room')
 change(s,a,{op:'room',room:{}});assert.equal('room' in a,false)
})
test('someone without a name cannot save a home or see inside one',()=>{
 const s=newTown(true),[a,b]=s.members
 change(s,a,{op:'room',room:{floor:'tile'}})
 b.profile.name=''
 assert.throws(()=>change(s,b,{op:'room',room:{floor:'tile'}}))
 assert(!shown(snapshot(s,b)).includes('"room"'))
})
test('a damaged save still opens',()=>{
 for(const room of [null,7,'x',[],{things:[null,['nope'],['sofa','a',{},[],NaN]]},{things:'x',pieces:[]},{pieces:{a:'nope',b:{}},wall:{},floor:'__proto__',light:4}]){
  const plan=planRoom({plot:3,tags:[],room});assert.ok(plan.things.every(v=>roomThing(v[0])&&v.slice(1).every(Number.isInteger)));assert.ok(roomWalls.includes(plan.wall)&&plan.floor!=='__proto__'&&plan.light==='warm')
 }
})
