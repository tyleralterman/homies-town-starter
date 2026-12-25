import test from 'node:test'
import assert from 'node:assert/strict'
import {newTown,enrol,change,snapshot} from '../town.mjs'
import {publicLives} from '../households.mjs'
const record=(sourceKey,name,lives)=>({sourceKey,name,...(lives?{lives}:{})})
const nest=(...w)=>({homes:[{name:'Test Nest',with:w}]})
const cast=[record('t0','Ash Test',nest({key:'t1',name:'Birch Test'},{name:'Tiny'})),record('t1','Birch Test'),record('t2','Cedar Test')]
const scenery={records:cast,record:k=>cast.find(r=>r.sourceKey===k),recordOf:id=>cast[Number(id.slice(6))],idOf:k=>{const i=cast.findIndex(r=>r.sourceKey===k);return i<0?'':'local-'+i},holder:()=>''}
const open={visibleTo:'members'}
function town(){
 const s=newTown(false),add=(name,character)=>{const m=enrol(s,'+1202555010'+s.members.length);if(name)change(s,m,{op:'profile',profile:{name,house:name==='Ash'?'Ash Den':''}});if(character)m.character=character;return m}
 const ash=add('Ash','t0'),visitor=add('Visitor'),unnamed=add('')
 const see=(who,p,households=open)=>snapshot(s,who,{scenery,households}).people.find(x=>x.id===p.id)
 return {s,ash,visitor,unnamed,add,see,save:(m,profile)=>change(s,m,{op:'profile',profile:{name:m.profile.name,house:m.profile.house,...profile}},undefined,scenery)}
}
test('two homes and housemates come from the record until someone writes their own',()=>{
 const t=town()
 assert.deepEqual(t.see(t.visitor,t.ash).homes,[{main:true,with:[]},{name:'Test Nest',with:[{id:'local-1',name:'Birch Test'},{name:'Tiny'}]}])
 // A page that doesn't know about homes can't wipe them.
 t.save(t.ash,{bio:'hello'});assert.equal(t.ash.profile.homes,undefined)
 t.save(t.ash,{homes:[{main:true,with:[{id:t.visitor.id,name:'spoof'}]},{name:' Lake  Hut ',with:[{id:'local-2',name:'x'},{id:'local-2',name:'x'},{name:'Someone'},{key:'t1'}]},{name:'',with:[]}]})
 assert.deepEqual(t.see(t.visitor,t.ash).homes,[{main:true,with:[{id:t.visitor.id,name:'Visitor'}]},{name:'Lake Hut',with:[{id:'local-2',name:'Cedar Test'},{name:'Someone'}]}])
 t.save(t.ash,{bio:'again'});assert.equal(t.ash.profile.homes.length,2)
 // Someone who joins later is followed to their new page.
 const cedar=t.add('Cedar Now','t2')
 assert.deepEqual(t.see(t.visitor,t.ash).homes[1].with[0],{id:cedar.id,name:'Cedar Now'})
 assert(!/"key"|"t[0-2]"/.test(JSON.stringify(snapshot(t.s,t.visitor,{scenery,households:open}))))
})
test('only joined members see households, enforced on the server',()=>{
 const t=town()
 assert.equal(t.see(t.unnamed,t.ash).homes,undefined)
 const shut={visibleTo:'me'}
 assert.equal(t.see(t.visitor,t.ash,shut).homes,undefined)
 assert(t.see(t.ash,t.ash,shut).homes)
})
test('a list shows on its owner’s page only, never on the housemates’',()=>{
 const t=town(),birch=t.add('Birch','t1')
 const see=(a,b)=>snapshot(t.s,a,{scenery}).people.find(p=>p.id===b.id)
 assert(see(t.visitor,t.ash).homes)
 assert.equal(see(t.visitor,birch).homes,undefined);assert.equal(see(birch,birch).homes,undefined)
})
test('hiding takes someone off every list but their own',()=>{
 const t=town(),birch=t.add('Birch','t1')
 assert.equal(t.see(t.visitor,t.ash).homes[1].with[0].id,birch.id)
 t.save(birch,{homesHidden:true})
 assert.deepEqual(t.see(t.visitor,t.ash).homes[1].with,[{name:'Tiny'}])
 const seen=t.see(t.visitor,birch);assert.equal(seen.homes,undefined);assert(!('homesHidden' in seen))
 assert(t.see(birch,birch).homesHidden)
 t.save(birch,{bio:'still hidden'});assert.equal(birch.profile.homesHidden,true)
})
test('a housemate can take themselves off a list, and go back',()=>{
 const t=town(),birch=t.add('Birch','t1'),off=v=>change(t.s,birch,{op:'offHome',to:t.ash.id,off:v},undefined,scenery)
 assert.equal(t.see(birch,t.ash).meOnList,'on');assert.equal(t.see(t.visitor,t.ash).meOnList,undefined)
 off(true)
 assert.deepEqual(t.see(t.visitor,t.ash).homes[1].with,[{name:'Tiny'}])
 assert.equal(t.see(birch,t.ash).meOnList,'off')
 assert.equal(t.see(t.ash,t.ash).homes[1].with[0].off,true)
 // Adding them again doesn't undo their choice.
 t.save(t.ash,{homes:[{main:true,with:[{id:birch.id}]}]})
 assert.deepEqual(t.see(t.visitor,t.ash).homes[0].with,[])
 off(false);assert.equal(t.see(t.visitor,t.ash).homes[0].with[0].id,birch.id)
})
test('looking for keeps to the four choices, needs an adult for Love, and is for members',()=>{
 const t=town()
 assert.throws(()=>t.save(t.ash,{seeking:['Love']}),/18/)
 t.save(t.ash,{seeking:['Wildcard','Friends','Nonsense']})
 assert.deepEqual(t.see(t.visitor,t.ash).seeking,['Friends','Wildcard'])
 assert.equal(t.see(t.unnamed,t.ash).seeking,undefined)
 t.save(t.ash,{bio:'x'});assert.equal(t.ash.profile.seeking.length,2)
 t.save(t.ash,{seeking:['Love'],adult:true});t.save(t.ash,{bio:'y'})
 assert.deepEqual([t.ash.profile.seeking,t.ash.profile.dating],[['Love'],false])
 t.save(t.ash,{seeking:[]});assert.deepEqual(t.ash.profile.seeking,[])
})
test('the residents list carries only names and keys for a household',()=>{
 assert.deepEqual(publicLives({secret:1,homes:[{name:'A',lot:3,with:[{name:'B',note:'x'}]}]}),{lives:{homes:[{name:'A',with:[{name:'B'}]}]}})
 assert.deepEqual(publicLives(undefined),{})
})
